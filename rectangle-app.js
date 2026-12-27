"use strict";

const RectangleLesson = (() => {
  const {title, topic, trial, shapes, stages, practiceFor, phases, prompts, notes, issueFor, aligned, total, corners} = RectangleData;
  const storage = "sansu-hitotsuzutsu-rectangle-v1";
  const names = ["ア","イ","ウ","エ"];
  const helpText = {
    gauge:["カードの かどと、図の かどを かさねよう。","まず、カードの 実線を 図の 太い 実線に 合わせよう。","実線が 合ったら、点線の ほうも かさなるか 見よう。"],
    corners:["かどに 集まる 2本の 辺を 見よう。","直角カードの 2本とも かさなった かどが 直角。","しるしを おすと、その かどに カードを あてて 見られるよ。"],
    edges:["太い 辺を 見よう。","辺を おすと、長さを 下へ うつせるよ。","左はしを そろえた おびの、右はしを くらべよう。"],
    trace:["●が 今 いる ところ。","●に つながる、まだ たどっていない 辺を おそう。","点線の 辺を おして、つぎの かどまで すすもう。"],
    name:["辺は 3本かな、4本かな。","かどの しるしは 直角だよ。","辺が 4本なら、辺の 長さも くらべよう。"],
    total:["まわりは、ふちを ひとまわり した 長さ。","1本ずつ、辺の 長さを たしていこう。","図の 数を ●から じゅんに たそう。"],
  };
  const examples = {
    gauge:"べつの れい。カードの 2本が 角の 2本に かさなる。ここは 直角。",
    corners:"べつの れい。3つの かどの うち、カードが 合う かどは 1つ。",
    edges:"べつの れい。はしを そろえると、2本の おびは 同じ 長さ。",
    trace:"べつの れい。●から 3本を たどると、●に もどるよ。",
    name:"べつの れい。辺が 3本で、直角が 1つ ある 形。",
    total:"べつの れい。辺が 3cm、4cm、5cm。3 + 4 + 5 で、まわりは 12cm。",
  };
  let panel, index, stage, state, say, original;
  const row = () => stage.rows[state.results.length];
  const newProblem = () => original && (row()?.kind === "total" || row()?.solo);
  const independent = () => stage.solo || newProblem();
  const phase = () => row() && phases(row())[state.levels.length];
  const fresh = (p, results = [], keys = false) => ({
    results, keys, levels:[], marks:[], end:0, placed:false, turn:p?.turn || 0,
    choice:"", value:"", hint:0, level:0, issue:"", first:null, attempts:[],
  });
  const button = (id, label, attr = "", cls = "quiet-button") =>
    '<button type="button" id="rect-'+id+'" class="'+cls+'"'+attr+'>'+label+'</button>';
  const checkButton = () => button("check","たしかめる","","primary");
  const pressed = value => ' aria-pressed="'+value+'"';
  const segment = (a,b,cls = "") =>
    '<line class="'+cls+'" x1="'+a[0]+'" y1="'+a[1]+'" x2="'+b[0]+'" y2="'+b[1]+'"/>';
  const midpoint = ([x,y],[u,v]) => [(x+u)/2,(y+v)/2];
  const spoken = () => !stage ? title : state.preview !== undefined ? previewWords() : row() ? prompts[phase()] || "できたね。" : "れんしゅう おしまい。";

  function load() {
    try { return JSON.parse(LessonRuns.storage.getItem(storage)) || {}; } catch { return {}; }
  }

  function save() {
    const saved = original ? {...original, practice:state} : state;
    try { LessonRuns.storage.setItem(storage, JSON.stringify({...load(), [index]:saved})); } catch {}
  }

  function gauge(vertices, i, turn) {
    const a = vertices[i];
    const b = vertices[(i+1)%vertices.length];
    const c = vertices.at(i-1);
    const sign = Math.sign((b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]));
    const angle = Math.atan2(b[1]-a[1],b[0]-a[0]) * 180 / Math.PI + turn*90;
    return '<g transform="translate('+a.join(' ')+') rotate('+angle+')">'+
      '<path class="rect-tool" d="M 53 0 H 0 V '+(53*sign)+'"/>'+
      '<path class="rect-tool-dash" d="M 0 0 V '+(53*sign)+'"/></g>';
  }

  function marker(id, label, [x,y], active, caption, guide = false) {
    return button(id,caption,' aria-label="'+label+'"'+pressed(active)+
      (guide ? ' data-guide' : '')+' style="--x:'+x/2.8+'%;--y:'+y/2.08+'%"',"rect-marker");
  }

  function drawing(p, kind) {
    const vs = p.vertices;
    const pointHelp = state.hint === 3;
    const trace = kind === "trace";
    const edges = kind === "edges";
    const edgeButtons = trace || edges;
    const showWalk = trace || (original && p.kind === "trace" && (kind === "total" || !kind));
    const guide = state.marks.length && state.marks.at(-1) === state.end ? vs.findIndex((_,i) => (i+1)%vs.length === state.end) : state.end;
    const canTrace = trace && state.marks.length < vs.length;
    const inspect = state.marks.at(-1);
    const lines = vs.map((a,i) => {
      const b = vs[(i+1)%vs.length];
      let cls = "";
      if ((edges && i === p.base) || (kind === "gauge" && i === 0)) cls = "rect-reference";
      if (kind === "gauge" && i === vs.length-1) cls = "rect-dashed";
      if ((edges || showWalk) && state.marks.includes(i)) cls = "rect-marked";
      return segment(a,b,cls);
    });
    const showLengths = kind === "total" || trace;
    const compare = kind === "name" && p.kind === "classify";
    const right = compare ? corners(vs) : [];
    const showSideLabels = showLengths || (compare && p.lengths);
    const center = vs.reduce(([x,y],[a,b]) => [x+a/vs.length,y+b/vs.length],[0,0]);
    const lengths = showSideLabels ? vs.map((a,i) => {
      const [mx,my] = midpoint(a,vs[(i+1)%vs.length]);
      const dx = center[0]-mx, dy = center[1]-my;
      const s = (trace ? 24 : 15)/Math.hypot(dx,dy);
      return '<text x="'+(mx+dx*s)+'" y="'+(my+dy*s)+'">'+p.lengths[i]+'</text>';
    }).join("") : "";
    const tracePoint = showWalk && !newProblem() ? vs[state.end] : showLengths && !independent() ? vs[0] : null;
    const dot = tracePoint ? '<circle class="rect-start" cx="'+tracePoint[0]+'" cy="'+tracePoint[1]+'" r="6"/>' : "";
    const point = kind === "gauge" ? '<circle class="rect-start" cx="'+vs[0][0]+'" cy="'+vs[0][1]+'" r="6"/>' : "";
    const overlay = kind === "gauge" && state.placed ? gauge(vs,0,state.turn) :
      kind === "corners" && pointHelp ? gauge(vs,inspect ?? 0,0) : "";
    const rightMarks = right.map(i => {
      const a = vs[i];
      const b = vs[(i+1)%vs.length];
      const c = vs.at(i-1);
      const inset = end => {
        const ratio = 12/Math.hypot(end[0]-a[0],end[1]-a[1]);
        return [a[0]+(end[0]-a[0])*ratio,a[1]+(end[1]-a[1])*ratio];
      };
      const near = inset(b), far = inset(c);
      const corner = [near[0]+far[0]-a[0],near[1]+far[1]-a[1]];
      return '<polyline class="rect-right-mark" points="'+[near,corner,far].map(pair=>pair.join(",")).join(" ")+'"/>';
    }).join("");
    const picture = '<svg viewBox="0 0 280 208" aria-hidden="true">'+lines.join("")+overlay+dot+point+lengths+rightMarks+'</svg>';
    const buttons = kind === "corners" ? vs.map((p,i) =>
      marker("point-"+i,"かど "+names[i],p,state.marks.includes(i),state.marks.includes(i) ? "✓" : names[i])) :
      edgeButtons ? vs.map((a,i) => {
        if (edges && i === p.base) return "";
        const b = vs[(i+1)%vs.length];
        const selected = state.marks.includes(i);
        return marker("edge-"+i,"辺 "+names[i]+(showLengths ? "、"+p.lengths[i]+"cm" : ""),
          midpoint(a,b),selected,selected ? "✓" : names[i], canTrace && pointHelp && i === guide);
      }) : [];
    const description = (showSideLabels ? "辺の 長さは 順に "+p.lengths.join("、")+"cm" :
      vs.length+"つの かどが ある 図")+(compare ? "。直角は "+right.length+"つ" : "");
    return '<div class="rect-board" role="'+(buttons.length ? "group" : "img")+'" aria-label="'+description+'">'+
      picture+buttons.join("")+'</div>';
  }

  function bars(a,b) {
    return '<div class="rect-bars" role="group" aria-label="左はしを そろえた おび">'+
      '<div><span>太い 辺</span><i style="--length:'+a+'"></i></div>'+
      '<div><span>うつした 辺</span>'+(b ? '<i style="--length:'+b+'"></i>' : '')+'</div></div>';
  }

  function options(choices) {
    return '<div class="rect-options'+(phase() === "gauge" ? " rect-binary" : "")+'" role="group" aria-label="答え">'+
      Object.entries(choices).map(([id,label]) => button("choice-"+id,label,pressed(state.choice === id))).join("")+'</div>';
  }

  function gaugeControls() {
    const firstStep = row().kind === "classify" && !state.placed;
    return '<div class="rect-actions">'+button("place",state.placed ? "はずす" : "カードを おく",pressed(state.placed),
      firstStep ? "primary" : "quiet-button")+
      (state.placed ? button("turn","カードを まわす") : "")+'</div>'+
      (firstStep ? "" : options({yes:"ぴったり 合う",no:"ずれている"}));
  }

  function form() {
    return '<form class="carry-answer"><label for="rect-value">まわりの 長さ</label>'+
      '<div><input type="text" id="rect-value" inputmode="numeric" autocomplete="off" maxlength="4"> cm</div>'+
      button("keys",state.keys ? "すうじボタンを とじる" : "すうじボタン",' aria-expanded="'+state.keys+'"')+
      (state.keys ? '<div class="carry-keys" role="group" aria-label="すうじボタン">'+
        [1,2,3,4,5,6,7,8,9,0].map(n => button("digit-"+n,n)).join("")+button("erase","けす")+'</div>' : "")+
      '<button type="submit" id="rect-check" class="primary">たしかめる</button></form>';
  }

  function help(kind) {
    if (!state.hint) return "";
    const tri = [[90,128],[160,128],[90,72]];
    const sample = state.hint === 4 ?
      (kind === "edges" ? bars(4,4) : '<svg viewBox="65 56 120 91" class="rect-example" aria-hidden="true">'+
        tri.map((p,i) => segment(p,tri[(i+1)%3],"rect-reference")).join("")+
        (["gauge","corners","name"].includes(kind) ? gauge(tri,0,0) : '<circle class="rect-start" cx="90" cy="128" r="5"/>')+
        '</svg>') : "";
    return '<div class="carry-help" id="rect-help" tabindex="-1"><p>'+
      (state.hint === 4 ? examples[kind] : state.hint === 1 && notes[state.issue] || helpText[kind][state.hint-1])+
      '</p>'+sample+(state.hint < 4 ? button("more",state.hint === 3 ? "べつの れい" : "つぎの ヒント") : "")+'</div>';
  }

  function walk(p) {
    if (!original || !state.marks.length) return "";
    const steps = state.marks.map(i => p.lengths[i]);
    return '<p>たどった 辺の 長さ '+steps.join(" + ")+' cm</p>';
  }

  function classify(p) {
    const facts = p.kind === "classify" ? '<p>'+p.vertices.length+'本の 辺。直角は '+corners(p.vertices).length+'つ。'+
      (p.lengths ? "辺の 長さも くらべよう。" : "")+'</p>' : "";
    return facts+options(shapes)+checkButton();
  }

  const previewWords = () => [
    ["カードの かどを、図の かどに おこう。","カードの 2本が かさなった。ここは 直角。"],
    ["かどの 2本の 辺を 見よう。","カードが 合った かどに しるし。ほかの かどには 合わない。"],
    ["2本の 辺の 長さを うつそう。","左を そろえると、右の はしも おなじ。長さは おなじ。"],
    ["●から、ふちを ひとまわり しよう。","となりの かどを たどり、はじめの ●に もどる。2 ＋ 5 ＋ 2 ＋ 5 ＝ 14cm。"],
  ][index][state.preview];

  function preview() {
    const tried = state.preview === 1;
    const points = index === 3 ? [[84,142],[84,95],[203,95],[203,142]] : [[88,145],[188,145],[88,82]];
    const outline = points.map((p,i)=>segment(p,points[(i+1)%points.length],
      tried && index === 3 ? "rect-reference" : "")).join("");
    const label = index === 3 ? "はじめと おわりが おなじ 四角。たて 2cm、よこ 5cm。" :
      "別の 三角形。下の ひだりに 直角。";
    const marker = index === 3 ? '<circle class="rect-start" cx="84" cy="142" r="5"/>'+
      (tried ? '<g><text x="58" y="119">2</text><text x="140" y="89">5</text><text x="211" y="119">2</text><text x="140" y="162">5</text></g>' : "") :
      (tried ? gauge(points,0,0) : "");
    const chart = index === 2 ? bars(4,tried ? 4 : undefined) :
      '<svg viewBox="52 66 185 107" class="rect-preview-model" role="img" aria-label="'+label+'">'+outline+marker+'</svg>';
    return '<small>べつの みほん</small><h3 id="rect-prompt" tabindex="-1">'+previewWords()+'</h3>'+chart+
      (tried ? button("begin","れんしゅうへ","","primary") :
        button("preview",["カードを おく","直角に しるし","辺の 長さを うつす","ふちを たどる"][index]," data-guide"));
  }

  function render(focus) {
    const p = row();
    const kind = phase();
    let body;
    if (state.preview !== undefined) body = preview();
    else if (!p) {
      const levels = state.results.flat();
      body = '<h3 id="rect-prompt" tabindex="-1">れんしゅう おしまい</h3><p>じぶんで できた ところ '+
        levels.filter(n => n === 0).length+' / '+levels.length+'</p><p>ヒントや やりなおし '+
        levels.filter(n => n > 0).length+'</p>'+button("restart","はじめから");
      if (original) body = '<h3 id="rect-prompt" tabindex="-1">べつの もんだい おしまい</h3><p>'+
        (state.results.at(-1).every(level => level === 0) ? "はじめの こたえで できたよ。" : "たしかめなおして できたよ。")+'</p>';
    } else {
      const actions = {
        gauge:() => gaugeControls()+(p.kind === "classify" && !state.placed ? "" : checkButton()),
        corners:checkButton,
        edges:() => bars(p.lengths[p.base],p.lengths[state.marks.at(-1)])+checkButton(),
        trace:() => '<div class="rect-actions">'+button("undo","ひとつ もどす",state.marks.length ? "" : " disabled")+
          checkButton()+'</div>'+walk(p),
        total:() => walk(p)+form(),
        name:() => classify(p),
      };
      const verdict = p.lengths && (p.kind === "trace" || p.kind === "total") ? "まわりは "+total(p)+"cm。" : "できたね。";
      body = '<small class="carry-progress">'+(state.results.length+1)+' / '+stage.rows.length+' もん</small>'+
        (newProblem() ? '<p>じぶんで たしかめる もんだい</p>' : "")+
        '<h3 class="carry-prompt" id="rect-prompt" tabindex="-1">'+(prompts[kind] || verdict)+'</h3>'+
        drawing(p,kind || (p.lengths && p.kind !== "edges" ? "total" : ""))+
        (kind ? actions[kind]() : button("next",original && state.results.length === 1 ? "べつの 形を じぶんで" :
          state.results.length+1 === stage.rows.length ?
          "きろくを みる" : "つぎの もんだい","","primary"))+
        '<p id="rect-status" class="carry-status" role="status">'+(notes[state.issue] || "")+'</p>'+
        (kind && !independent() ? button("hint",state.hint ? "ヒントを とじる" : "ヒント",
          ' aria-expanded="'+!!state.hint+'"')+help(kind) : "");
    }
    const tools = original ? button("return","もとの もんだいに もどる") :
      stage.solo && (kind === "total" || kind === "name") ? button("practice","べつの 形で れんしゅう",state.first?.correct === false ? "" : " hidden") : "";
    panel.innerHTML = '<a class="back-link" href="#rectangle">れんしゅうを えらぶ</a>'+
      '<h2 id="stage-title" tabindex="-1">'+stage.title+'</h2>'+body+tools;
    const input = panel.querySelector("#rect-value");
    if (input) input.value = state.value;
    if (focus) {
      const target = panel.querySelector("#"+focus);
      const element = target && !target.disabled ? target : panel.querySelector("#rect-prompt");
      element.focus({preventScroll:true});
      if (focus !== "stage-title") element.scrollIntoView({block:"nearest"});
    }
  }

  function issue(code) {
    state.issue = code;
    if (code !== "blank" && code !== "pick") state.level = Math.max(1,state.level);
    panel.querySelector("#rect-status").textContent = notes[code];
    if (state.hint === 1) panel.querySelector("#rect-help p").textContent = notes[code];
    say(notes[code]);
    save();
  }

  function check() {
    const kind = phase();
    if (!kind) return;
    const input = panel.querySelector("#rect-value");
    if (input) state.value = input.value;
    const problem = issueFor(row(),kind,state);
    if (stage.solo && !["blank","number","pick"].includes(problem)) {
      state.first ??= {value:state.value, choice:state.choice, correct:!problem};
      const offer = panel.querySelector("#rect-practice");
      if (offer && problem) offer.hidden = false;
    }
    if (problem) {
      issue(independent() && !["blank","number","pick"].includes(problem) ? "retry" : problem);
      return;
    }
    state.levels.push(state.level);
    Object.assign(state,{hint:0,level:0,issue:""});
    if (kind === "gauge" && row().kind === "classify") state.choice = "";
    save();
    say(spoken());
    render(phase() ? "rect-prompt" : "rect-next");
  }

  function mark(i) {
    const p = row();
    if (phase() === "trace") {
      if (state.marks.includes(i)) return false;
      const end = (i+1)%p.vertices.length;
      if (i !== state.end && end !== state.end) { issue("skip"); return false; }
      state.marks.push(i);
      state.end = i === state.end ? end : i;
    } else {
      state.marks = state.marks.includes(i) ? state.marks.filter(n => n !== i) : [...state.marks,i];
    }
    return true;
  }

  function edit(value) {
    state.value = value.slice(0,4);
    state.issue = "";
    panel.querySelector("#rect-status").textContent = "";
    save();
  }

  function click(event) {
    const control = event.target.closest("button");
    if (!control || control.type === "submit") return;
    const action = control.id.slice(5);
    let focus = control.id;
    if (/^(point|edge)-/.test(action)) {
      if (!mark(Number(action.split("-")[1]))) return;
      state.issue = "";
    } else if (action.startsWith("choice-")) {
      state.choice = action.slice(7);
      state.issue = "";
    } else if (action.startsWith("digit-") || action === "erase") {
      const input = panel.querySelector("#rect-value");
      const {selectionStart,selectionEnd} = input;
      const start = action === "erase" && selectionStart === selectionEnd ? Math.max(0,selectionStart-1) : selectionStart;
      const digit = action === "erase" ? "" : action.slice(6);
      edit(input.value.slice(0,start)+digit+input.value.slice(selectionEnd));
      input.value = state.value;
      input.setSelectionRange(start+digit.length,start+digit.length);
      return;
    } else {
      switch (action) {
        case "preview":
          state.preview = 1; focus = "rect-begin"; say(spoken()); break;
        case "begin":
          delete state.preview; focus = "rect-prompt"; say(spoken()); break;
        case "check": check(); return;
        case "place":
          state.placed = !state.placed;
          state.choice = "";
          state.issue = "";
          break;
        case "turn":
          state.turn = (state.turn+1)%4;
          state.choice = "";
          state.issue = "";
          break;
        case "undo": {
          const edge = state.marks.pop();
          state.end = state.end === edge ? (edge+1)%row().vertices.length : edge;
          state.issue = "";
          break;
        }
        case "keys": state.keys = !state.keys; break;
        case "hint":
          state.hint = state.hint ? 0 : 1;
          state.level = Math.max(state.level,state.hint);
          if (state.hint) focus = "rect-help";
          break;
        case "more":
          state.hint = Math.min(4,state.hint+1);
          state.level = Math.max(state.level,state.hint);
          focus = "rect-help";
          break;
        case "practice":
          original = state;
          stage = practiceFor(LessonRuns.order(stages[index]).rows[original.results.length]);
          state = fresh(stage.rows[0],[],original.keys);
          focus = "rect-prompt";
          break;
        case "return":
          stage = LessonRuns.order(stages[index]);
          state = original;
          original = null;
          focus = "rect-prompt";
          break;
        case "next": {
          const results = [...state.results,state.levels];
          const attempts = stage.solo ? [...(state.attempts || []),state.first || null] : [];
          state = fresh(stage.rows[results.length],results,state.keys);
          state.attempts = attempts;
          focus = "rect-prompt";
          say(spoken());
          break;
        }
        case "restart": state = fresh(stage.rows[0],[],state.keys); focus = "rect-prompt"; say(spoken()); break;
        default: return;
      }
    }
    save();
    render(focus);
    if (action === "practice" || action === "return") say(spoken());
  }

  function route(app, requested, speak, shouldFocus) {
    say = speak;
    const saved = load();
    app.innerHTML = '<section class="lesson-panel carry-lesson rect-lesson" aria-label="'+title+'"></section>';
    panel = app.firstElementChild;
    stage = null;
    original = null;
    if (requested === stages.length) {
      RectangleGridLesson.route(panel, say, shouldFocus);
      return requested;
    }
    if (requested === undefined) {
      panel.innerHTML = '<a class="back-link" href="#home">もくじへ</a><h2 id="stage-title" tabindex="-1">'+title+'</h2>'+
        '<ul class="group-menu">'+stages.map((s,i) => '<li><a href="#rectangle/'+(i+1)+'">'+s.title+'</a> <small>'+
          (saved[i]?.results.length || 0)+' / '+s.rows.length+'もん</small></li>').join("")+
        '<li><a href="#rectangle/'+(stages.length+1)+'">'+RectangleGridLesson.title+'</a></li></ul>'+
        '<details><summary>もっと れんしゅう（さんすうステップ）</summary>'+
        '<p><a class="back-link" href="'+trial+'?topic='+topic+'">形の 名前</a></p>'+
        '<p><a class="back-link" href="'+trial+'">方眼に かく（図形をかいて確かめる）</a></p></details>';
      if (shouldFocus) panel.querySelector("#stage-title").focus({preventScroll:true});
      return null;
    }
    index = Math.max(0,Math.min(stages.length-1,requested));
    stage = LessonRuns.order(stages[index]);
    state = saved[index] || fresh(stage.rows[0]);
    if (!LessonRuns.ordinal && !saved[index] && !stage.solo) state.preview = 0;
    if (stage.solo && state.practice) {
      const {practice: savedPractice, ...savedOriginal} = state;
      original = savedOriginal;
      stage = practiceFor(LessonRuns.order(stages[index]).rows[original.results.length]);
      state = savedPractice;
    }
    panel.addEventListener("click",click);
    const onInput = event => {
      if (event.target.id === "rect-value" && !event.isComposing) edit(event.target.value);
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
