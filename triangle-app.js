"use strict";

const TriangleLesson = (() => {
  const {title,stages,names,labels,distance,polar,corner,readAnswer,error,triangle} = TriangleData;
  const key = "sansu-hitotsuzutsu-triangle-v1";
  const prompts = {
    edges:"太い 辺と 同じ 長さの 辺に しるしを つけよう。",
    name:"辺の 長さを 見て、三角形の 名前を えらぼう。",
    angle:"アと イでは、どちらの 角が 大きいかな。",
    corners:"同じ 大きさの 角に しるしを つけよう。",
    draw:"左と 右の 点から 線を のばそう。どこで 出会うかな。",
  };
  const actions = {
    edges:"辺を なぞるか、辺の 名前を おそう。",
    name:"辺を なぞるか、辺の 名前を おすと、帯に うつせるよ。",
    angle:"アと イの 角を かさねて、開きを くらべよう。",
    corners:"角の 名前を おすと、しるしが つくよ。",
    draw:"点を おすか、下の はしから 点まで 線を ひこう。",
  };
  const errors = {
    blank:"答えを えらんでから、たしかめよう。",
    format:"図の 名前や、答えの 番号を 入れてみよう。",
    reference:"太い 辺は ものさしの かわり。同じ 長さの べつの 辺を さがそう。",
    end:"うつした 帯の 左はしを そろえて、右はしが 合うか 見よう。",
    missing:"しるしを つけていない ところも、もう一度 見てみよう。",
    opening:"角の かどと 片方の 線を そろえて、もう片方の 線を 見よう。",
    three:"3本とも 同じ 長さか、1本ずつ くらべよう。",
    two:"長さが 同じ 辺が 何本 あるか しらべよう。",
    arm:"線の 長さを いったん おいて、2本の 線の 開きを 見よう。",
    spread:"2つの 角の 開きが ぴったり 同じか、かさねて 見よう。",
    oneRadius:"片方の 長さは 合っているよ。もう片方も しらべよう。",
    radii:"左の はしと 右の はしから、きめた 長さで のばせる 点を さがそう。",
    retry:"もう一度 たしかめよう。",
  };
  const hints = {
    edges:["太い 辺が、くらべる もとだよ。","帯の 左はしは そろっているよ。右はしに 注目。","点線は 太い 辺の 帯の 右はし。ここまで とどく 帯を さがそう。"],
    name:["同じ 長さの 辺を さがそう。","2本が 同じなら 二等辺、3本とも 同じなら 正三角形。","3本を 帯に うつしたよ。右はしが そろう 本数を 数えよう。"],
    angle:["角の かどは 2本の 線が 出会う ところ。","かどと 片方の 線を そろえよう。","かさねた 線のうち、上に 開く ほうを 見よう。"],
    corners:["角の 2本の 線の 開きを 見よう。","どの 角も 向きを そろえると くらべやすいよ。","角を おして、かさねた 線の 開きを 見よう。3つめも 見てみよう。"],
    draw:["下の 2つの はしから 線を のばすよ。","左の 長さと 右の 長さの 両方が 合う 点を さがそう。","2本の 弧を 出したよ。どちらの 弧にも のっている 点を 見よう。"],
  };
  let panel, stage, index, state, say, trace, ignoreClick;
  const row = () => stage?.rows[state.results.length];
  const fresh = (results = [], keyboard = false) =>
    ({results, keyboard, marks:[], choice:null, text:"", hint:0, level:0, issue:"", done:false, overlap:false, turn:38, arcs:[]});
  const button = (id,label,attrs = "",cls = "quiet-button") =>
    '<button type="button" class="'+cls+'" id="tri-'+id+'"'+attrs+'>'+label+'</button>';
  const pressed = value => ' aria-pressed="'+value+'"';
  const spoken = () => !stage ? title : row() && !state.done ? prompt(row()) : row() ? "できたね。" : "れんしゅう おしまい。";
  function load() {
    try { return JSON.parse(LessonRuns.storage.getItem(key)) || {}; } catch { return {}; }
  }
  function save() {
    try { LessonRuns.storage.setItem(key,JSON.stringify({...load(),[index]:state})); } catch {}
  }
  function prompt(p) {
    if (p.kind==="draw") {
      const [base,left,right] = p.sizes;
      return "下の 辺は "+base+"cm。左・右の 辺が "+(left===right ? "どちらも "+left : left+"・"+right)+"cmに なるように かこう。";
    }
    return prompts[p.kind];
  }
  const line = (a,b,cls = "") => '<line class="'+cls+'" x1="'+a[0]+'" y1="'+a[1]+'" x2="'+b[0]+'" y2="'+b[1]+'"/>';
  const dot = ([x,y],r = 5) => '<circle cx="'+x+'" cy="'+y+'" r="'+r+'"/>';
  const textAt = ([x,y],label) => '<text x="'+x+'" y="'+y+'">'+label+'</text>';
  const svg = (children,description) =>
    '<svg viewBox="0 0 320 226" role="img" aria-label="'+description+'">'+children+'</svg>';
  const marker = (id,label,[x,y],active,caption) =>
    button(id,'<span>'+(active ? "✓ " : "")+caption+'</span>',' aria-label="'+label+'"'+pressed(active)+
      ' style="--x:'+x/3.2+'%;--y:'+y/2.26+'%"',"tri-marker");
  const midpoint = (a,b) => a.map((n,i) => (n+b[i])/2);

  function wedge(origin,size,turn,length,cls) {
    const a = polar(origin,length,turn);
    const b = polar(origin,length,turn+size);
    const arcA = polar(origin,21,turn);
    const arcB = polar(origin,21,turn+size);
    return '<g class="'+cls+'">'+line(origin,a)+line(origin,b)+dot(origin,3)+
      '<path d="M '+arcA.join(' ')+' A 21 21 0 0 1 '+arcB.join(' ')+'"/></g>';
  }

  function triangleBoard(p) {
    const vs = p.vertices;
    const cl = p.kind==="corners";
    const center = vs[0].map((_,i) => vs.reduce((sum,v) => sum+v[i]/3,0));
    const marks = state.marks;
    const shape = vs.map((a,i) => {
      const b = vs[(i+1)%3];
      const cls = p.kind==="edges" && i===p.reference ? "tri-reference" : !cl && marks.includes(i) ? "tri-selected" : "";
      if (!cl) return line(a,b,cls);
      const c = corner(vs,i);
      return line(a,b)+(marks.includes(i) ? wedge(c.center,c.size,c.turn,22,"tri-wedge") : "");
    }).join("");
    const numbers = p.kind==="name" ? vs.map((a,i) => {
      const mid = midpoint(a,vs[(i+1)%3]);
      const factor = 14/distance(mid,center);
      return textAt(mid.map((x,j) => x+(center[j]-x)*factor),p.sides[i]+" cm");
    }).join("") : "";
    const markers = vs.map((a,i) => {
      const anchor = cl ? a : midpoint(a,vs[(i+1)%3]);
      const len = distance(anchor,center);
      const gap = cl ? 27 : 24;
      const point = anchor.map((x,j) => Math.max(27,Math.min(j===0?293:199,x+(x-center[j])*gap/len)));
      return marker("mark-"+i,(cl ? "角 " : "辺 ")+names[i]+
        (p.kind==="name" ? " "+p.sides[i]+"cm" : p.kind==="edges" && p.reference===i ? " 太い 辺" : ""),
        point,marks.includes(i),names[i]);
    }).join("");
    const descriptions = p.kind==="name" ? "辺の 長さは 順に "+p.sides.join("cm、")+"cm" :
      p.kind==="edges" ? "三角形。太い 辺は "+names[p.reference] : "角が 3つ ある 三角形";
    return '<div class="tri-board" data-trace>'+svg(shape+numbers,descriptions)+markers+'</div>';
  }

  function angleBoard(p) {
    const origins = [[89,139],[227,139]];
    return '<div class="tri-board">'+svg(p.size.map((size,i) =>
      wedge(origins[i],size,p.turn[i],p.length[i],"tri-angle-"+i)+textAt([origins[i][0],180],names[i])
    ).join(""),"アと イの 2つの 角")+'</div>';
  }

  function arc(center,r,i) {
    const a = polar(center,r,-167);
    const b = polar(center,r,-13);
    return '<path class="tri-arc tri-angle-'+i+'" d="M '+a.join(" ")+' A '+r+' '+r+' 0 0 1 '+b.join(" ")+'"/>';
  }

  function drawing(p) {
    const arcs = state.arcs.map(i => arc(p.ends[i],p.radii[i],i)).join("");
    const point = state.choice === null ? null : p.points[state.choice];
    const segments = p.ends.map((end,i) => point ? line(end,point,"tri-angle-"+i) : "").join("");
    const caption = p.points.map((a,i) => marker("mark-"+i,"点 "+names[i],a,state.choice===i,names[i])).join("");
    return '<div class="tri-board tri-construction" data-trace>'+
      svg(line(...p.ends)+arcs+segments+p.ends.map(a => dot(a)).join("")+p.points.map(a => dot(a,3)).join(""),
      "下の 辺 "+p.sizes[0]+"cm。上に 4つの 点。")+caption+'</div>';
  }

  function bars(p,marks,guide = false) {
    if (!marks.length) return "";
    const unit = 196/Math.max(...p.sides);
    return '<div class="tri-bars" role="group" aria-label="左はしを そろえた 辺">'+
      marks.map(i => '<div'+(i===p.reference && p.kind==="edges" ? ' class="tri-bar-ref"' : "")+
        '><span>'+names[i]+'</span><i style="width:'+p.sides[i]*unit/2+'%"></i></div>').join("")+
      (guide ? '<b style="--end:'+p.sides[p.reference]*unit/2+'%"></b>' : "")+'</div>';
  }

  function overlay(entries,turn = 0) {
    return '<div class="tri-overlay"><div class="tri-angle-key">'+entries.map(({index}) =>
      '<span class="tri-angle-'+index+'">'+names[index]+'</span>').join("")+'</div>'+
      svg(entries.map(({size,index},i) =>
        wedge([133,144],size,-size+(i===1 ? turn : 0),89-8*i,"tri-angle-"+index)
      ).join(""),"同じ かどに うつした 角")+'</div>';
  }

  function toolsFor(p) {
    if (stage.solo) return "";
    switch (p.kind) {
      case "edges": return bars(p,[p.reference,...state.marks.filter(i => i!==p.reference)],state.hint===3);
      case "name": return bars(p,state.marks);
      case "corners": return state.marks.length ? overlay(state.marks.map(i => ({size:corner(p.vertices,i).size,index:i}))) : "";
      case "angle": return '<div class="tri-controls">'+button("overlap",state.overlap ? "角を はなす" : "角を かさねる",pressed(state.overlap))+'</div>'+
        (state.overlap ? overlay(p.size.map((size,index) => ({size,index})),state.turn)+
        '<div class="tri-controls">'+button("align","下の 線を そろえる")+'</div>'+
        '<label class="tri-rotate" for="tri-turn">イの 角を まわす <input type="range" id="tri-turn" min="-45" max="45" value="'+state.turn+'"></label>' : "");
      case "draw": return '<div class="tri-controls">'+p.radii.map((_,i) =>
        button("arc-"+i,(i ? "右" : "左")+"に 弧を かく",pressed(state.arcs.includes(i)))).join("")+'</div>';
    }
  }

  function answerButtons(p) {
    const ids = p.kind==="name" ? ["iso","equi","other"] : p.kind==="angle" ? ["first","second","same"] : [];
    return ids.length ? '<div class="tri-controls" role="group" aria-label="答えを えらぶ">'+
      ids.map(id => button("choice-"+id,labels[id],pressed(state.choice===id))).join("")+'</div>' : "";
  }

  function model(kind,slot) {
    if(kind==="edges"||kind==="name")return bars(triangle("name",[6,4,6],12),[0,2]);
    if(kind==="angle")return overlay([{size:32,index:0},{size:102,index:1}]);
    if(kind==="corners"){
      const example=triangle("name",[6,4,6],12);
      const [a,b,c]=example.vertices;
      return '<div class="tri-overlay">'+svg(line(a,b)+line(b,c)+line(c,a),"辺の 長さを くらべる 三角形")+'</div>'+
        bars(example,[0,2]);
    }
    const centerLeft=[100,174],centerRight=[220,174];
    const radius=slot===5?120:95;
    const summit=[160,174-Math.sqrt(radius**2-60**2)];
    return '<div class="tri-overlay">'+svg(line(centerLeft,centerRight)+
      arc(centerLeft,radius,0)+arc(centerRight,radius,1)+dot(summit),
      "同じ 半径の 二本の 弧が 出会う 点")+'</div>';
  }

  function firstExample(p) {
    const captions={
      0:["太い 辺を ものさしの 代わりに する。","端を そろえた 帯の もう 一方の 端が 同じ ところを 選ぶ。"],
      1:["６cm・４cm・６cmの 三つの 辺を くらべる。","同じ 長さが 二つ。二等辺三角形と よぶ。"],
      2:["角の 先と 下の 辺を かさねる。","辺を 長く しても、見るのは 二つの 辺の 開き。"],
      3:["同じ 長さの 二辺を さがす。","それぞれの 辺と 向かい合う 二つの 頂点の 角を くらべる。"],
      4:["両はしに 同じ はばの コンパスの 針を おき直す。","弧が 出会う 点を 頂点に すると、左右の 辺が 同じ 長さ。"],
      5:["下の 辺の 長さに コンパスを 開く。","左右から 同じ はばで 弧を かく。下の 辺も ふくめて 三辺が 同じ。"],
    }[index];
    return captions&&[[SansuG3Examples.mark(index>=4?"同じ はばを 二つの はしから うつす":"どこを そろえる？"),captions[0]],
      [()=>model(p.kind,index),captions[1]]];
  }

  function guidePicture(p) {
    if (p.kind==="name") return bars(p,[0,1,2]);
    if (p.kind==="draw") return model("draw",index);
    if (p.kind==="angle") return overlay(p.size.map((size,index)=>({size,index})));
    return "";
  }

  function help(p) {
    if (stage.solo || state.done) return "";
    return button("hint",state.hint ? "ヒントを とじる" : "ヒント",' aria-expanded="'+!!state.hint+'"')+
      (state.hint ? '<div id="tri-help" class="carry-help" tabindex="-1">'+(state.hint===4 ? "<p>べつの れいで、同じ 手順を 見よう。</p>"+model(p.kind,index) :
      '<p>'+(state.hint===1 && errors[state.issue] || hints[p.kind][state.hint-1])+'</p>'+
      (state.hint===3 ? guidePicture(p) : "")+
      button("more",state.hint===3 ? "べつの れい" : "つぎの ヒント"))+'</div>' : "");
  }

  function render(focus) {
    const p = row();
    const done = state.done;
    const progress = state.results.length;
    const check = button("check","たしかめる","","primary");
    let body;
    if (!p) {
      const independent = state.results.filter(n => n===0).length;
      body = '<h3 id="tri-prompt" tabindex="-1">れんしゅう おしまい</h3><p>一人で できた 問題 '+independent+' / '+progress+
        '</p>'+button("restart","はじめから");
    } else {
      const picture = p.kind==="draw" ? drawing(p) : p.kind==="angle" ? angleBoard(p) : triangleBoard(p);
      const note = state.keyboard && !done ? '<label class="tri-answer" for="tri-text">文字で 答える <input type="text" id="tri-text" maxlength="28" autocomplete="off"></label>' : "";
      body = '<small class="carry-progress">'+(progress+1)+' / '+stage.rows.length+' もん</small>'+
        '<h3 class="carry-prompt" id="tri-prompt" tabindex="-1">'+(done ? "できたね。" : prompt(p))+'</h3>'+
        (!done && !stage.solo ? '<p class="tri-instruction">'+actions[p.kind]+'</p>' : "")+picture+
        (!done ? toolsFor(p)+answerButtons(p)+
          button("text-mode",state.keyboard ? "文字入力を とじる" : "文字で 答える",' aria-expanded="'+state.keyboard+'"')+note+
          '<div class="tri-controls">'+check+button("undo","えらび直す",(state.marks.length || state.choice!==null || state.text) ? "" : " disabled")+'</div>' :
          button("next",progress+1===stage.rows.length ? "きろくを みる" : "つぎの もんだい","","primary"))+
        '<p id="tri-status" class="carry-status" role="status">'+(errors[state.issue] || "")+'</p>'+help(p);
    }
    panel.innerHTML = '<a class="back-link" href="#triangle">れんしゅうを えらぶ</a><h2 id="stage-title" tabindex="-1">'+stage.title+'</h2>'+body;
    if(p && !stage.solo && !done && !progress){
      SansuG3Examples.attach(panel.querySelector("#tri-prompt"),firstExample(p),()=>{state.level=Math.max(1,state.level);save();});
    }
    const input = panel.querySelector("#tri-text");
    if (input) input.value = state.text;
    if (done) panel.querySelectorAll(".tri-marker").forEach(el => { el.disabled = true; });
    if (focus) {
      const target = panel.querySelector("#"+focus);
      (target && !target.disabled ? target : panel.querySelector("#tri-prompt"))?.focus({preventScroll:true});
      if (focus!=="stage-title") document.activeElement.scrollIntoView({block:"nearest"});
    }
  }

  function check() {
    const p = row();
    if (!p || state.done) return;
    const text = state.text.trim();
    const multi = ["edges","corners"].includes(p.kind);
    const selected = text ? readAnswer(p,text) : multi ? state.marks : state.choice;
    const code = text && selected===null ? "format" : error(p,selected);
    if (code) {
      const retry = !["blank","format"].includes(code);
      state.issue = stage.solo && retry ? "retry" : code;
      if (retry) state.level = Math.max(1,state.level);
      panel.querySelector("#tri-status").textContent = errors[state.issue];
      if (state.hint===1) panel.querySelector("#tri-help p").textContent = errors[state.issue];
      say(errors[state.issue]);
      save();
      return;
    }
    if (multi) state.marks = selected;
    else state.choice = selected;
    state.done = true;
    state.issue = "";
    save();
    say(spoken());
    render("tri-next");
  }

  function mark(i) {
    state.text = "";
    state.issue = "";
    if (row().kind==="draw") state.choice = state.choice===i ? null : i;
    else state.marks = state.marks.includes(i) ? state.marks.filter(n => n!==i) : [...state.marks,i];
  }

  function hint(level) {
    state.hint = level;
    state.level = Math.max(state.level,level);
  }

  function click(event) {
    if (ignoreClick && event.detail>0) { ignoreClick = false; return; }
    const control = event.target.closest("button");
    if (!control) return;
    const action = control.id.slice(4);
    let focus = control.id;
    if (action.startsWith("mark-")) mark(Number(action.slice(5)));
    else if (action.startsWith("choice-")) {
      Object.assign(state,{choice:action.slice(7),text:"",issue:""});
    } else if (action.startsWith("arc-")) {
      const id = Number(action.slice(4));
      state.arcs = state.arcs.includes(id) ? state.arcs.filter(i => i!==id) : [...state.arcs,id];
    } else {
      switch (action) {
        case "check": check(); return;
        case "undo": Object.assign(state,{marks:[],choice:null,text:"",issue:""}); focus = "tri-prompt"; break;
        case "overlap": state.overlap = !state.overlap; break;
        case "align": state.turn = 0; break;
        case "text-mode":
          state.keyboard = !state.keyboard;
          if (!state.keyboard) { state.text = ""; state.issue = ""; }
          if (state.keyboard) focus = "tri-text";
          break;
        case "hint": hint(state.hint ? 0 : 1); if (state.hint) focus = "tri-help"; break;
        case "more": hint(state.hint+1); focus = "tri-help"; break;
        case "next": state = fresh([...state.results,state.level],state.keyboard); focus = "tri-prompt"; say(spoken()); break;
        case "restart": state = fresh([],state.keyboard); focus = "tri-prompt"; say(spoken()); break;
        default: return;
      }
    }
    save();
    render(focus);
  }

  function boardPoint(event,board) {
    const rect = board.getBoundingClientRect();
    return [(event.clientX-rect.left)*320/rect.width,(event.clientY-rect.top)*226/rect.height];
  }

  function traceStart(event) {
    ignoreClick = false;
    const p = row();
    const board = event.target.closest("[data-trace]");
    if (!board || event.button!==0 || event.target.closest("button") || !p || state.done ||
        (stage.solo && p.kind!=="draw") || p.kind==="corners") return;
    const picture = board.querySelector("svg");
    const start = boardPoint(event,picture);
    const points = p.ends || p.vertices;
    const from = points.findIndex(point => distance(point,start)<24);
    if (from<0) return;
    trace = {id:event.pointerId,picture,from,last:start};
    panel.setPointerCapture(event.pointerId);
  }

  function traceMove(event) {
    if (!trace || trace.id!==event.pointerId) return;
    const point = boardPoint(event,trace.picture);
    const p = row();
    const draft = trace.picture.querySelector(".tri-draft");
    const draw = line((p.ends || p.vertices)[trace.from],point,"tri-draft");
    if (draft) draft.outerHTML = draw;
    else trace.picture.insertAdjacentHTML("beforeend",draw);
    trace.last = point;
  }

  function traceEnd(event) {
    if (!trace || trace.id!==event.pointerId) return;
    const {picture,from,last} = trace;
    trace = null;
    picture.querySelector(".tri-draft")?.remove();
    if (event.type==="pointercancel") return;
    const p = row();
    const points = p.points || p.vertices;
    const to = points.findIndex((point,i) => (p.points || i!==from) && distance(point,last)<24);
    if (to<0) return;
    if (p.kind==="draw") {
      mark(to);
      state.choice = to;
    } else {
      const edge = (from+1)%3===to ? from : to;
      mark(edge);
    }
    ignoreClick = true;
    save();
    render();
  }

  function update(event) {
    const input = event.target;
    if (input.id==="tri-text" && !event.isComposing) {
      state.text = input.value;
      state.issue = "";
      panel.querySelector("#tri-status").textContent = "";
      save();
    } else if (input.id==="tri-turn") {
      state.turn = Number(input.value);
      panel.querySelector(".tri-overlay").outerHTML = overlay(row().size.map((size,index) => ({size,index})),state.turn);
      save();
    }
  }

  function route(app,requested,speak,shouldFocus) {
    say = speak;
    trace = null;
    ignoreClick = false;
    const saved = load();
    app.innerHTML = '<section class="lesson-panel carry-lesson tri-lesson" aria-label="'+title+'"></section>';
    panel = app.firstElementChild;
    stage = null;
    if (requested===undefined) {
      panel.innerHTML = '<a class="back-link" href="#home">もくじへ</a><h2 id="stage-title" tabindex="-1">'+title+'</h2>'+
        '<ul class="group-menu">'+stages.map((s,i) => '<li><a href="#triangle/'+(i+1)+'">'+s.title+'</a> <small>'+
        (saved[i]?.results.length || 0)+' / '+s.rows.length+'もん</small></li>').join("")+'</ul>';
      if (shouldFocus) panel.querySelector("#stage-title").focus({preventScroll:true});
      return null;
    }
    index = Math.max(0,Math.min(stages.length-1,requested));
    stage = LessonRuns.order(stages[index]);
    state = saved[index] || fresh();
    panel.addEventListener("click",click);
    panel.addEventListener("input",update);
    panel.addEventListener("compositionend",update);
    panel.addEventListener("keydown",event => {
      if (event.key==="Enter" && event.target.id==="tri-text" && !event.isComposing && event.keyCode!==229) {
        event.preventDefault();
        check();
      }
    });
    panel.addEventListener("pointerdown",traceStart);
    panel.addEventListener("pointermove",traceMove);
    panel.addEventListener("pointerup",traceEnd);
    panel.addEventListener("pointercancel",traceEnd);
    render(shouldFocus ? "stage-title" : "");
    if (shouldFocus) say(spoken());
    return index;
  }

  return {route,spoken};
})();
