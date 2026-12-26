"use strict";

const BoxLesson = (() => {
  const {title,topic,labels,faces,ids,words,models,stages,view,visible,isMark,phases,prompt,notes,issueFor} = BoxData;
  const storage = "sansu-hitotsuzutsu-box-v1";
  const help = {
    face:["手の ひらを ぺたっと おける ところを 見よう。","色が かわる ふちは、となりの 面との さかいめ。","点線で かこんだ ところを ひとつ おそう。"],
    edge:["面の 中でなく、面の はしを 見よう。","面と 面が つながる ところが 1本の 辺。","点線で かこんだ 線を おそう。"],
    vertex:["線の まんなかでなく、線の はしを 見よう。","3本の 辺が あつまる ところが ちょう点。","点線で かこんだ 点を おそう。"],
    number:["つけた しるしを 見よう。","2つの むきから 見ても、同じ しるしは 1回だけ かぞえよう。","数字で 入れて たしかめよう。"],
    across:["★の 面の ふちを 見よう。","むかい合う 2つの 面は、ふちで つながらないよ。","★から はこの 中を まっすぐ すすむと、うらがわの 面に つくよ。はこを まわそう。"],
    net:["★の 面の ふちに つながる 面を 見よう。","つながった 面は、くみ立てると ★の となりに 立つよ。","よこ4まいは、はこの まわりを ひとまわり。上と 下の まいは、ふたに なるよ。"],
  };
  const examples = {
    face:"べつの はこ。✓は、ぺたっと さわれる 1つの 面。",
    edge:"べつの はこ。太い 線は、面と 面を つなぐ 1本の 辺。",
    vertex:"べつの はこ。●は、3本の 辺が あつまる 1つの ちょう点。",
    number:"べつの れい。アと イの 2つの しるしを 見たよ。はこを まわして アが また 見えても、あわせて 2つ。",
    across:"べつの はこ。★と ✓は、はこを はさんで むかい合うよ。",
    net:"べつの れい。★と ✓は、くみ立てると 上と 下に くるよ。",
  };
  let panel, index, stage, state, say;
  const row = () => stage?.rows[state.results.length];
  const phase = () => row() && phases(row())[state.levels.length];
  const spoken = () => !stage ? title : !row() ? "れんしゅう おしまい。" :
    phase() ? prompt(row(),phase()) : "できたね。";
  const fresh = (q,results = [],keys = false) => ({
    results,keys,levels:[],marks:[],back:!!q?.back,choice:"",value:"",hint:0,level:0,issue:"",fold:false,
  });
  const button = (id,label,attrs = "",cls = "quiet-button") =>
    '<button type="button" id="box-'+id+'" class="'+cls+'"'+attrs+'>'+label+'</button>';
  const pressed = active => ' aria-pressed="'+active+'"';
  const checkButton = () => button("check","たしかめる","","primary");

  function load() {
    try { return JSON.parse(localStorage.getItem(storage)) || {}; } catch { return {}; }
  }

  function save() {
    try { localStorage.setItem(storage,JSON.stringify({...load(),[index]:state})); } catch {}
  }

  const midpoint = points => points.reduce(([x,y],[a,b]) => [x+a/points.length,y+b/points.length],[0,0]);
  const pointLabel = {face:"面",edge:"辺",vertex:"ちょう点"};
  function marker(id,label,pos,caption,active,guide) {
    const [x,y] = pos;
    return button("piece-"+id,caption,' aria-label="'+label+'"'+pressed(active)+
      (guide ? ' data-guide' : '')+' style="--x:'+x/3.2+'%;--y:'+y/2.2+'%"',"box-marker");
  }

  function picture(model, back, {part, marks = [], targets, guide, star, faceNames} = {}) {
    const [w,d,h,s] = models[model];
    const ox = (320-w-d)/2;
    const oy = (220-h-s)/2+s;
    const points = ids.vertex.map((_,i) => {
      const v = back ? i ^ 7 : i;
      return [ox+(v & 1 ? w : 0)+(v & 2 ? d : 0),oy-(v & 2 ? s : 0)+(v & 4 ? h : 0)];
    });
    const visibleFaces = view(back);
    let drawing = visibleFaces.map((id,i) => {
      const selected = part === "face" && marks.includes(String(id));
      const vs = faces[id].map(v => points[v]);
      return '<polygon class="box-side box-side-'+i+(selected ? ' box-marked' : '')+
        (id === star ? ' box-reference' : '')+'" points="'+vs.map(p => p.join(",")).join(" ")+'"/>';
    }).join("");
    if (part === "edge") drawing += marks.filter(id => visible("edge",back).includes(id)).map(([a,b]) =>
      '<line class="box-line" x1="'+points[a][0]+'" y1="'+points[a][1]+'" x2="'+points[b][0]+'" y2="'+points[b][1]+'"/>').join("");
    if (part === "vertex") drawing += marks.filter(id => visible("vertex",back).includes(id)).map(id =>
      '<circle class="box-dot" cx="'+points[id][0]+'" cy="'+points[id][1]+'" r="7"/>').join("");

    const center = id => part === "face" ? midpoint(faces[id].map(v => points[v])) :
      midpoint(Array.from(id, v => points[v]));
    const label = id => (Number(id) === star ? "★" : "")+(faceNames?.[id] ?? labels[id]);
    if (!targets && (faceNames || part === "face")) {
      drawing += visibleFaces.map(id => {
        const pos = midpoint(faces[id].map(v => points[v]));
        const text = faceNames ? label(id) : marks.includes(String(id)) ? "✓" : "";
        return '<text x="'+pos[0]+'" y="'+pos[1]+'">'+text+'</text>';
      }).join("");
    }
    const buttons = targets ? visible(part,back).map((id,i) => {
      const active = marks.includes(id);
      const named = faceNames ? label(id) : "";
      return marker(id,named ? "面 "+named : pointLabel[part]+" "+(i+1),center(id),
        named || (active ? "✓" : part === "edge" ? "━" : "●"),active,id === guide);
    }).join("") : "";
    return '<div class="box-board" role="'+(targets ? "group" : "img")+'" aria-label="はこの 模型">'+
      '<svg viewBox="0 0 320 220" aria-hidden="true">'+drawing+'</svg>'+buttons+'</div>';
  }

  function netPicture(q, marks, interactive) {
    const cells = [[0,1],[1,1],[2,1],[3,1],[q.above,0],[q.below,2]];
    const strip = [2,1,3,0,4,5];
    return '<div class="box-net" role="group" aria-label="ひらいた はこ">'+cells.map(([x,y],i) => {
      const id = strip[i];
      const current = marks.includes(String(id));
      const caption = (id === q.face ? "★" : "")+labels[q.order[id]]+(current && !interactive ? "✓" : "");
      const attr = ' style="grid-column:'+(x+1)+';grid-row:'+(y+1)+'"'+(id === q.face ? ' data-star' : '');
      return interactive ? button("piece-"+id,caption,attr+pressed(current)+' aria-label="面 '+caption+'"',"box-card") :
        '<span class="box-card"'+attr+'>'+caption+'</span>';
    }).join("")+'</div>';
  }

  function example(kind) {
    if (kind === "number") return '<p class="box-example-count" aria-hidden="true">ア ✓　イ ✓　→　2</p>';
    if (kind === "net") return netPicture({face:4,above:0,below:3,order:[3,4,1,0,2,5]},["5"],false);
    if (kind === "across") return '<div class="box-example-pair">'+
      picture(1,false,{part:"face",star:4,faceNames:["","","","","",""]})+
      picture(1,true,{part:"face",faceNames:["","","","","","✓"]})+'</div>';
    return picture(2,false,{part:kind,marks:[{face:"2",edge:"01",vertex:"1"}[kind]]});
  }

  function hintPanel(kind) {
    if (!state.hint) return "";
    const level = state.hint;
    return '<div class="carry-help" id="box-help" tabindex="-1"><p>'+
      (level === 4 ? examples[kind] : level === 1 && notes[state.issue] || help[kind][level-1])+
      '</p>'+(level === 4 ? '<div class="box-example">'+example(kind)+'</div>' :
        button("more",level === 3 ? "べつの れい" : "つぎの ヒント"))+'</div>';
  }

  function numberForm() {
    return '<form class="carry-answer"><label for="box-value">ぜんぶの 数</label>'+
      '<input type="text" id="box-value" inputmode="numeric" autocomplete="off" maxlength="4">'+
      button("keys",state.keys ? "すうじボタンを とじる" : "すうじボタン",' aria-expanded="'+state.keys+'"')+
      (state.keys ? '<div class="carry-keys" role="group" aria-label="すうじボタン">'+
        [1,2,3,4,5,6,7,8,9,0].map(n => button("digit-"+n,n)).join("")+button("erase","けす")+'</div>' : "")+
      '<button type="submit" id="box-check" class="primary">たしかめる</button></form>';
  }

  function diagram(q,kind) {
    if (q.kind === "net") {
      if (state.fold) return picture(q.model,state.back,{
        part:"face",star:q.face,marks:[state.choice],faceNames:q.order.map(i => labels[i]),
      });
      return netPicture(q,[state.choice],kind === "net");
    }
    const part = q.kind === "name" ? q.part : q.kind === "across" ? "face" : q.kind;
    const targets = isMark(kind) || kind === "across";
    const remaining = isMark(kind) ? visible(kind,state.back).find(id => !state.marks.includes(id)) : null;
    return picture(q.model,state.back,{
      part,targets,guide:state.hint === 3 ? remaining : null,
      marks:q.piece ? [q.piece] : q.kind === "across" ? [state.choice] : state.marks,
      star:q.face,faceNames:q.kind === "across" ? labels : null,
    });
  }

  function controls(q,kind) {
    const turn = button("turn","はこを まわす");
    if (kind === "number") return (stage.solo ? "" : turn)+numberForm();
    if (kind === "name") return '<div class="box-actions">'+Object.entries(words).map(([id,label]) =>
      button("choice-"+id,label,pressed(state.choice === id))).join("")+'</div>'+checkButton();
    if (kind) {
      return '<div class="box-actions">'+(kind === "net" ? "" : turn)+
        (isMark(kind) ? button("undo","ひとつ もどす",state.marks.length ? "" : " disabled") : "")+
        '</div>'+checkButton();
    }
    const showModel = q.kind === "net" && !stage.solo ?
      '<div class="box-actions">'+button("fold",state.fold ? "ひらいた 面を みる" : "くみ立てて みる",pressed(state.fold))+
      (state.fold ? turn : "")+'</div>' : "";
    return (q.kind === "across" ? '<div class="box-actions">'+turn+'</div>' : showModel)+button("next",state.results.length+1 === stage.rows.length ? "きろくを みる" : "つぎの もんだい","","primary");
  }

  function render(focus) {
    const q = row();
    const kind = phase();
    let body;
    if (!q) {
      const levels = state.results.flat();
      body = '<h3 id="box-prompt" tabindex="-1">れんしゅう おしまい</h3><p>じぶんで できた ところ '+
        levels.filter(n => n === 0).length+' / '+levels.length+'</p><p>ヒントや やりなおし '+
        levels.filter(n => n > 0).length+'</p>'+button("restart","はじめから");
    } else {
      const unit = {face:"まい",edge:"本",vertex:"こ"};
      const done = isMark(q.kind) ? words[q.kind]+"は "+state.marks.length+unit[q.kind]+"。できたね。" : "できたね。";
      body = '<small class="carry-progress">'+(state.results.length+1)+' / '+stage.rows.length+' もん</small>'+
        '<h3 class="carry-prompt" id="box-prompt" tabindex="-1">'+(kind ? prompt(q,kind) : done)+'</h3>'+
        diagram(q,kind)+
        (isMark(kind) ? '<p class="box-count" role="status">しるし '+state.marks.length+unit[kind]+'</p>' : "")+
        controls(q,kind)+'<p id="box-status" class="carry-status" role="status">'+(notes[state.issue] || "")+'</p>'+
        (kind && !stage.solo ? button("hint",state.hint ? "ヒントを とじる" : "ヒント",
          ' aria-expanded="'+!!state.hint+'"')+hintPanel(kind) : "");
    }
    panel.innerHTML = '<a class="back-link" href="#box">れんしゅうを えらぶ</a>'+
      '<h2 id="stage-title" tabindex="-1">'+stage.title+'</h2>'+body;
    const input = panel.querySelector("#box-value");
    if (input) input.value = state.value;
    if (focus) {
      const target = panel.querySelector("#"+focus);
      const element = target && !target.disabled ? target : panel.querySelector("#box-prompt");
      element.focus({preventScroll:true});
      if (focus !== "stage-title") element.scrollIntoView({block:"nearest"});
    }
  }

  function check() {
    const kind = phase();
    if (!kind) return;
    const issue = issueFor(row(),kind,state);
    if (issue) {
      const correctable = ["blank","number"].includes(issue);
      state.issue = stage.solo && !correctable ? "retry" : issue;
      if (!correctable) state.level = Math.max(1,state.level);
      panel.querySelector("#box-status").textContent = notes[state.issue];
      if (state.hint === 1) panel.querySelector("#box-help p").textContent = notes[state.issue];
      say(notes[state.issue]);
      save();
      return;
    }
    state.levels.push(state.level);
    Object.assign(state,{hint:0,level:0,issue:""});
    save();
    render(phase() ? "box-prompt" : "box-next");
    say(spoken());
  }

  function edit(value) {
    state.value = value.slice(0,4);
    state.issue = "";
    panel.querySelector("#box-status").textContent = "";
    save();
  }

  function click(event) {
    const control = event.target.closest("button");
    if (!control || control.type === "submit") return;
    const action = control.id.slice(4);
    let focus = control.id;
    if (action.startsWith("piece-")) {
      const id = action.slice(6);
      if (isMark(phase())) state.marks = state.marks.includes(id) ? state.marks.filter(v => v !== id) : [...state.marks,id];
      else state.choice = id;
      state.issue = "";
    } else if (action.startsWith("choice-")) {
      state.choice = action.slice(7);
      state.issue = "";
    } else if (action.startsWith("digit-") || action === "erase") {
      const input = panel.querySelector("#box-value");
      const {selectionStart,selectionEnd} = input;
      const start = action === "erase" && selectionStart === selectionEnd ? Math.max(0,selectionStart-1) : selectionStart;
      const digit = action === "erase" ? "" : action.slice(6);
      edit(input.value.slice(0,start)+digit+input.value.slice(selectionEnd));
      input.value = state.value;
      input.setSelectionRange(start+digit.length,start+digit.length);
      return;
    } else {
      switch (action) {
        case "check": check(); return;
        case "turn": state.back = !state.back; state.issue = ""; break;
        case "fold": state.fold = !state.fold; state.back = !view(false).includes(row().face); break;
        case "undo": state.marks.pop(); state.issue = ""; break;
        case "keys": state.keys = !state.keys; break;
        case "hint":
          state.hint = state.hint ? 0 : 1;
          state.level = Math.max(state.level,state.hint);
          if (state.hint) focus = "box-help";
          break;
        case "more":
          state.hint++;
          state.level = Math.max(state.level,state.hint);
          focus = "box-help";
          break;
        case "next": {
          const results = [...state.results,state.levels];
          state = fresh(stage.rows[results.length],results,state.keys);
          focus = "box-prompt";
          say(spoken());
          break;
        }
        case "restart": state = fresh(stage.rows[0],[],state.keys); focus = "box-prompt"; say(spoken()); break;
        default: return;
      }
    }
    save();
    render(focus);
  }

  function route(app, requested, speak, shouldFocus) {
    say = speak;
    const saved = load();
    app.innerHTML = '<section class="lesson-panel carry-lesson box-lesson" aria-label="'+title+'"></section>';
    panel = app.firstElementChild;
    stage = null;
    if (requested === undefined) {
      panel.innerHTML = '<a class="back-link" href="#home">もくじへ</a><h2 id="stage-title" tabindex="-1">'+title+'</h2>'+
        '<ul class="group-menu">'+stages.map((s,i) => '<li><a href="#box/'+(i+1)+'">'+s.title+'</a> <small>'+
          (saved[i]?.results.length || 0)+' / '+s.rows.length+'もん</small></li>').join("")+'</ul>'+
        '<details><summary>おさらい・もっと れんしゅう</summary>'+
        '<p><a class="back-link" href="#solid/2">まわして たいらな ところを みる（1年生）</a></p>'+
        '<p><a class="back-link" href="#rectangle">長方形と 正方形</a></p>'+
        '<p><a class="back-link" href="https://yggdrasilw-spec.github.io/shogakusansu-trial/?topic='+topic+'">面の 数（さんすうステップ）</a></p></details>';
      if (shouldFocus) panel.querySelector("#stage-title").focus({preventScroll:true});
      return null;
    }
    index = Math.max(0,Math.min(stages.length-1,requested));
    stage = stages[index];
    state = saved[index] || fresh(stage.rows[0]);
    panel.addEventListener("click",click);
    const onInput = event => {
      if (event.target.id === "box-value" && !event.isComposing) edit(event.target.value);
    };
    panel.addEventListener("input",onInput);
    panel.addEventListener("compositionend",onInput);
    panel.addEventListener("submit",event => { event.preventDefault(); check(); });
    render(shouldFocus ? "stage-title" : "");
    if (shouldFocus) say(spoken());
    return index;
  }

  return {route,spoken};
})();
