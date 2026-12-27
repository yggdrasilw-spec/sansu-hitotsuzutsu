"use strict";

const RulerLesson = (() => {
  const {title, stages, units, label, extent, boardIssue, numberIssue} = RulerData;
  const storage = "sansu-hitotsuzutsu-ruler-v1";
  const trial = "https://yggdrasilw-spec.github.io/shogakusansu-trial/?topic=";
  const notes = {
    endpoint:"右はしの すうじは ばしょ。長さは 左はしから 右はしまでの あいだ。",
    zero:"ものさしの ふちと 0は べつ。青い 線の 左はしに 0を そろえよう。",
    slope:"ものさしの かたむきを かえて、青い 線に そわせよう。",
    short:"青い 線が まだ みじかいよ。右へ のばそう。",
    long:"青い 線が ながいよ。左へ もどそう。",
    traceShort:"右はしまで まだ あいだが あるよ。もう少し たどろう。",
    traceLong:"右はしを こえたよ。ひとつ もどそう。",
    cm:"大きい めもりまでの 1cmの まとまりを みよう。",
    mm:"小さい めもりの あいだを ひとつずつ かぞえよう。",
    ticks:"めもりの 線と 線の あいだを かぞえよう。はじめの 線は かぞえないよ。",
    group:"10mmぶんは 1cmの まとまり。のこりの mmを かこう。",
    unit:"右に ある たんいを たしかめよう。",
    blank:"□に かずを いれよう。", number:"すうじで いれよう。",
    retry:"もういちど たしかめよう。",
  };
  const pointers = {
    align:"線の 左はしに 0を あわせよう。",
    trace:"0から 青い 線の 右はしまでを みよう。",
    angle:"青い 線と おなじ 向きに ものさしを まわそう。",
    draw:"0から、かきたい 長さの めもりまで 線を のばそう。",
  };
  const offsetPractice = {
    cm:{
      title:"とちゅうの めもりから はかる れんしゅう",
      rows:[
        {kind:"trace",unit:"cm",start:10,length:10},
        {kind:"trace",unit:"cm",start:10,length:40},
        {kind:"read",unit:"cm",start:30,length:20},
      ],
    },
    mm:{
      title:"とちゅうの めもりから はかる れんしゅう",
      rows:[
        {kind:"trace",unit:"mm",start:10,length:4},
        {kind:"trace",unit:"mm",start:5,length:11},
        {kind:"read",unit:"mm",start:9,length:7},
      ],
    },
  };
  const practiceFor = q => q.start ? offsetPractice[q.unit] : ({
    title:"0を そろえて はかる れんしゅう",
    rows:[
      {kind:"align", offset:-1, length:12, unit:"mm"},
      q.kind === "draw" ? {kind:"draw", length:23, unit:"both"} : {kind:"trace", length:17, unit:"both"},
      q.kind === "draw" ? {kind:"draw", length:31, unit:"both"} : {kind:"read", length:24, unit:"both"},
    ],
  });
  let panel, stage, index, state, say, original;
  const row = () => stage?.rows[state.results.length];
  const newProblem = () => original && state.results.length === 2;
  const independent = () => stage.solo || newProblem();
  const button = (id,text,attrs="",cls="quiet-button") =>
    '<button type="button" id="ruler-'+id+'" class="'+cls+'"'+attrs+'>'+text+'</button>';
  const guide = on => on ? " data-guide" : "";
  const load = () => {
    try { return JSON.parse(LessonRuns.storage.getItem(storage)) || {}; } catch { return {}; }
  };
  function save() {
    const saved = original ? {...original, practice:state} : state;
    try { LessonRuns.storage.setItem(storage,JSON.stringify({...load(),[index]:saved})); } catch {}
  }
  const fresh = (q,results=[],keys=false) => ({
    results, keys, target:0, values:[], position:q?.offset || 0, hint:0, level:0, levels:[], issue:"",
    phase:q?.kind === "read" ? "answer" : "board",
    first:[], attempts:[],
  });
  function prompt(q) {
    if (state.phase === "done") return "できたね。";
    if (state.phase === "answer") return "青い 線は、"+units(q).map(u => "□"+u).join(" ")+" です。";
    if (q.start) return q.unit === "cm" ? "左はしから、大きい めもりの あいだを たどろう。" :
      "左はしから、小さい めもりの あいだを たどろう。";
    return q.kind === "draw" ? label(q)+"の 線を ひこう。" : pointers[q.kind];
  }
  const demoPlans = {
    0:{q:{kind:"align",unit:"cm",length:10}, positions:[-2,-1,0],
      move:"ものさしを 右へ うごかす", intro:"線の 左はしに 0を 近づけよう。", finish:"線の 左はしと、0の めもりが そろったね。"},
    1:{q:{kind:"trace",unit:"mm",length:4}, positions:[0,1,2,3,4],
      move:"1mm すすむ", intro:"線と 線の あいだを 1つずつ たどろう。", finish:"あいだが 4つ。4mmだね。"},
    2:{q:{kind:"trace",unit:"both",length:14}, positions:[0,10,11,12,13,14],
      move:"1mm すすむ", first:"1cm すすむ", intro:"大きい あいだを 1つ。その先は 小さい あいだを たどろう。",
      finish:"1cmの まとまりと、のこりの 4mmだね。"},
    3:{q:{kind:"angle",unit:"both",length:18,angle:-12}, positions:[0,-12],
      move:"上に まわす", intro:"青い 線に ものさしの 向きを あわせよう。", finish:"0の ばしょは そのまま。線に そろったね。"},
    4:{q:{kind:"draw",unit:"both",length:21}, positions:[0,10,20,21],
      move:"1cm のばす", last:"1mm のばす", intro:"青い 点を はじめに、右へ 線を のばそう。", finish:"0から 2cmと 1mmまで ひけたね。"},
  };
  const demoPosition = () => state.demo ?? 0;
  const showDemo = q => q && !original && demoPlans[index] && !state.results.length &&
    state.phase==="board" && !state.level && !state.hint && state.position===(q.offset||0) &&
    !state.values.some(Boolean) && demoPosition()<demoPlans[index].positions.length;
  const demoText = () => {
    const plan=demoPlans[index];
    return demoPosition()===plan.positions.length-1 ? plan.finish : plan.intro;
  };
  const spoken = () => stage && row() ? (showDemo(row()) ? demoText() : prompt(row())) : title;
  const settings = q => {
    if (q.kind === "align") return {min:-4,max:4,step:1,name:"ものさしの 場所",buttons:["左へ うごかす","右へ うごかす"]};
    if (q.kind === "angle") return {min:-24,max:24,step:12,name:"ものさしの 向き",buttons:["上に まわす","下に まわす"]};
    return {min:0,max:extent(q)-(q.start || 0),step:q.start && q.unit === "cm" ? 10 : 1,name:q.kind === "draw" ? "線の 右はし" : "たどった 場所",
      buttons:["もどす",q.kind === "draw" ? "線を のばす" : "すすむ"]};
  };
  const line = (x1,y1,x2,y2,cls) => '<line x1="'+x1+'" y1="'+y1+'" x2="'+x2+'" y2="'+y2+'" class="'+cls+'"/>';
  const scale = q => extent(q) === 20 ? 14 : 5.6;
  function picture(q, position, hint, labelText, drawSurface = false, alignExample = false) {
    const angle = q.angle || 0;
    const rulerAngle = q.kind === "angle" ? position : 0;
    const offset = q.kind === "align" ? position : 0;
    const start = q.start || 0;
    const end = start+(q.kind === "draw" ? position : q.length);
    const zoom = scale(q);
    const x = n => 48+n*zoom;
    const compactAngle = angle && Math.max(Math.abs(angle),Math.abs(rulerAngle)) <= 12;
    const y = compactAngle ? 75 : angle ? 132 : 40;
    const mk = (a,b,c,d,cls) => line(x(a),b,x(c),d,cls);
    const ticks = Array.from({length:extent(q)+1},(_,n) => {
      const h = n%10 === 0 ? 23 : n%5 === 0 ? 17 : 11;
      return mk(n,0,n,h,"ruler-tick")+(n%10 === 0 ?
        '<text x="'+x(n)+'" y="37" text-anchor="middle">'+(n/10)+'</text>' : "");
    }).join("");
    const mark = (n,cls) => '<circle cx="'+x(n)+'" cy="0" r="4" class="'+cls+'"/>';
    const traced = q.kind === "trace" && position > 0;
    const step = q.start && q.unit === "cm" ? 10 : 1;
    const blocks = traced ? Array.from({length:position/step},(_,i) => {
      const whole = step === 10 || (!q.start && i < Math.floor(position/10)*10);
      return '<rect x="'+x(start+i*step)+'" y="0" width="'+zoom*step+
        '" height="'+(whole ? 23 : 13)+'" class="'+(whole ? "ruler-cm" : "ruler-mm")+'"/>';
    }).join("") : "";
    return '<svg class="ruler-picture'+(drawSurface ? " ruler-interactive-draw" : "")+'" viewBox="0 0 382 '+(compactAngle ? 132 : angle ? 284 : 90)+'" role="img" aria-label="'+labelText+'">'+
      '<g transform="translate('+offset*zoom+' '+y+') rotate('+rulerAngle+' 48 0)">'+
      '<rect x="'+x(0)+'" y="0" width="294" height="41" rx="3" transform="translate(-7)" class="ruler-body"/>'+
      blocks+
      ticks+'<text x="11" y="34">cm</text>'+
      (hint >= 2 ? mk(start,-7,start,23,"ruler-guide-line") : "")+'</g>'+
      '<g transform="translate(0 '+y+') rotate('+angle+' 48 0)">'+
      mk(start,-5,end,-5,"ruler-object")+mark(start,"ruler-origin")+
      (end || drawSurface ? mark(end,"ruler-end") : "")+
      (hint >= 2 && q.kind !== "draw" ? mk(end,-16,end,11,"ruler-guide-line") : "")+
      (alignExample ? mk(0,-2,0,28,"ruler-guide-line") : "")+
      '</g>'+
      (drawSurface ? '<rect x="32" y="9" width="315" height="57" class="ruler-draw-surface" aria-hidden="true"/>' : '')+
      '</svg>';
  }
  function board(q) {
    const description = q.kind === "draw" ? "0から 右へ のばせる 線と ものさし" :
      "青い 線と ものさし。長い めもりに cmの かずが あります";
    const set = settings(q);
    const canDraw = q.kind==="draw" && state.phase==="board";
    return (canDraw ? '<p class="ruler-draw-instruction" data-action-cue="trace">青い 点から 右へ うごかすと 線が のびるよ。下の ボタンでも のばせるよ。</p>' : '')+
      '<div id="ruler-board">'+picture(q,state.position,state.hint,description,canDraw)+'</div>'+
      (state.phase === "board" ?
        '<div class="ruler-actions">'+button("less",set.buttons[0])+
          '<label class="ruler-slider"><span class="visually-hidden">'+set.name+'</span><input id="ruler-position" type="range" min="'+set.min+
          '" max="'+set.max+'" step="'+set.step+'" value="'+state.position+'"></label>'+
          button("more",set.buttons[1])+'</div>' : "");
  }
  function demoBoard() {
    const plan=demoPlans[index], step=demoPosition();
    const last=step===plan.positions.length-1;
    const act=last ? "れんしゅうへ" : step===0 && plan.first ? plan.first :
      step===plan.positions.length-2 && plan.last ? plan.last : plan.move;
    return '<small>べつの お手本</small><h3 id="ruler-prompt" tabindex="-1">'+demoText()+'</h3>'+
      picture(plan.q,plan.positions[step],0,demoText(),false,index===0)+button("demo",act,"","primary");
  }
  function hints(q) {
    if (!state.hint) return "";
    const answer = state.phase === "answer";
    const offsetHelp = [
      notes[state.issue] || "青い 線の 左はしが はじまり。0から では ないよ。",
      "青い 線の はしを、下の めもりと くらべよう。",
      "左はしから 右はしまで、めもりの あいだを 数えよう。",
    ];
    const text = q.start ? offsetHelp[state.hint-1] : [
      notes[state.issue] || (answer ? "大きい めもりと 小さい めもりを 見よう。" : pointers[q.kind]),
      "大きい めもり 1つぶんの あいだは 1cm。小さい あいだ 10こぶんで 1cm。",
      answer ? "はじめに cmの まとまり。その先は mmの あいだを みよう。" :
        q.kind === "draw" ? "0から はじめて、cmの まとまりを とり、のこりの mmだけ のばそう。" :
        "点線の ところを 見て、わくの ついた ボタンを つかおう。",
      "べつの れい。1cmと 小さい あいだ 4こで、1cm 4mm。",
    ][state.hint-1];
    const plan=demoPlans[index];
    const hintText=state.hint===4 && plan ? "べつの れい。"+plan.finish : text;
    const sample=state.hint!==4 ? "" : plan ? picture(plan.q,plan.positions.at(-1),0,plan.finish,false,index===0) :
      picture({kind:"trace",unit:"mm",length:14},14,2,"べつの れい。1cm 4mmの 線");
    return '<div id="ruler-help" class="carry-help" tabindex="-1"><p>'+hintText+'</p>'+
      sample+
      (state.hint < (q.start ? 3 : 4) ? button("hint-more","つぎの ヒント") : "")+'</div>';
  }
  function form(q) {
    return '<form class="ruler-form"><div class="ruler-fields">'+units(q).map((unit,i) =>
      '<label><span class="visually-hidden">'+unit+'の かず</span><input id="ruler-value-'+i+'" inputmode="numeric" maxlength="12" autocomplete="off"'+
      guide(state.hint === 3 && i === 0)+'><span aria-hidden="true">'+unit+'</span></label>').join("")+'</div>'+
      button("keys",state.keys ? "すうじボタンを とじる" : "すうじボタン",' aria-expanded="'+state.keys+'"')+
      (state.keys ? '<div class="ruler-keys">'+[1,2,3,4,5,6,7,8,9,0].map(n=>button("digit-"+n,n)).join("")+button("erase","けす")+'</div>' : "")+
      '<button type="submit" id="ruler-check" class="primary">たしかめる</button></form>';
  }
  function applyGuide(q) {
    if (state.phase !== "board") return;
    const aim = q.kind === "align" ? 0 : q.kind === "angle" ? q.angle : q.length;
    for (const [id,mark] of [["less",state.position > aim],["more",state.position < aim],["check",state.position === aim]]) {
      panel.querySelector("#ruler-"+id).toggleAttribute("data-guide",state.hint === 3 && mark);
    }
  }
  function render(focus) {
    const q = row();
    const demoOn=showDemo(q);
    let body;
    if (!q) {
      const results = state.results.flat();
      body = '<h3 id="ruler-prompt" tabindex="-1">れんしゅう おしまい</h3><p>じぶんで できた ところ '+
        results.filter(level=>level === 0).length+' / '+results.length+'</p>'+button("restart","はじめから");
      if (original) body = '<h3 id="ruler-prompt" tabindex="-1">べつの もんだい おしまい</h3><p>'+
        (state.results.at(-1).every(level => level === 0) ? "はじめの こたえで できたよ。" : "たしかめなおして できたよ。")+'</p>';
    } else if (demoOn) body=demoBoard();
    else {
      const done = state.phase === "done";
      const controls = done ? '<p class="ruler-result">'+label(q)+'</p>'+
        button("next",original && state.results.length === 1 ? "べつの もんだいを じぶんで" :
          state.results.length+1 === stage.rows.length ? "きろくを みる" : "つぎの もんだい","","primary") :
        state.phase === "answer" ? form(q) : button("check","たしかめる","","primary");
      body = '<small class="carry-progress">'+(state.results.length+1)+' / '+stage.rows.length+' もん</small>'+
        (newProblem() ? '<p>じぶんで たしかめる もんだい</p>' : "")+
        '<h3 id="ruler-prompt" class="carry-prompt" tabindex="-1">'+prompt(q)+'</h3>'+board(q)+controls+
        '<p id="ruler-status" class="carry-status" role="status">'+(notes[state.issue] || "")+'</p>'+
        (!done && !independent() ? button("hint",state.hint ? "ヒントを とじる" : "ヒント",' aria-expanded="'+!!state.hint+'"')+hints(q) : "");
    }
    const tools = original ? button("return","もとの もんだいに もどる") :
      stage.solo && q && state.phase !== "done" ? button("practice","べつの もんだいで れんしゅう",' hidden') : "";
    panel.innerHTML = '<a class="back-link" href="#ruler">れんしゅうを えらぶ</a><h2 id="stage-title" tabindex="-1">'+stage.title+'</h2>'+body+tools;
    panel.querySelectorAll(".ruler-fields input").forEach((input,i) => { input.value = state.values[i] || "";
      input.closest("label").toggleAttribute("data-target",state.keys && i === state.target);
    });
    if (q&&!demoOn) applyGuide(q);
    const offer = panel.querySelector("#ruler-practice");
    if (offer && state.first?.some(attempt => !attempt.correct)) offer.hidden = false;
    if (focus) {
      const target = panel.querySelector("#"+focus) || panel.querySelector("#ruler-prompt");
      target.focus({preventScroll:true});
      if (focus !== "stage-title") target.scrollIntoView({block:"nearest"});
    }
  }
  function report(issue) {
    const invalid = issue === "blank" || issue === "number";
    state.issue = independent() && !invalid ? "retry" : issue;
    if (!invalid) {
      state.level = Math.max(1,state.level);
      const offer = panel.querySelector("#ruler-practice");
      if (offer) offer.hidden = false;
    }
    panel.querySelector("#ruler-status").textContent = notes[state.issue];
    if (state.hint === 1) panel.querySelector("#ruler-help p").textContent = notes[state.issue];
    save();
    say(notes[state.issue]);
  }
  function judge() {
    const q = row();
    const onBoard = state.phase === "board";
    let issue = onBoard ? boardIssue(q,state.position) : numberIssue(q,state.values);
    if (q.kind === "trace" && onBoard && issue) issue = issue === "short" ? "traceShort" : "traceLong";
    if (stage.solo && issue !== "blank" && issue !== "number") {
      state.first ??= [];
      state.first[state.levels.length] ??= {
        phase:state.phase, position:state.position, values:[...state.values], correct:!issue,
      };
    }
    if (issue) { report(issue); return; }
    const done = !onBoard || q.kind === "draw";
    state.levels.push(state.level);
    Object.assign(state,{phase:done ? "done" : "answer",issue:"",hint:0,level:0});
    save();
    render(done ? "ruler-next" : "ruler-prompt");
    say(spoken());
  }
  function edit(input) {
    if (input.id === "ruler-position") {
      state.position = Number(input.value);
      const old = panel.querySelector("#ruler-board svg");
      const q=row();
      if (q.kind==="draw" && state.phase==="board") {
        const end=48+state.position*scale(q);
        old.querySelector(".ruler-object").setAttribute("x2",end);
        old.querySelector(".ruler-end").setAttribute("cx",end);
      } else old.outerHTML = picture(q,state.position,state.hint,old.getAttribute("aria-label"));
      applyGuide(row());
    } else {
      state.values[Number(input.id.slice(-1))] = input.value;
    }
    state.issue = "";
    panel.querySelector("#ruler-status").textContent = "";
    save();
  }
  function keypad(action) {
    const input = panel.querySelector("#ruler-value-"+state.target);
    const end = input.selectionEnd;
    const start = action === "erase" && input.selectionStart === end ? Math.max(0,end-1) : input.selectionStart;
    const digit = action === "erase" ? "" : action.slice(6);
    input.value = (input.value.slice(0,start)+digit+input.value.slice(end)).slice(0,input.maxLength);
    input.setSelectionRange(start+digit.length,start+digit.length);
    edit(input);
  }
  function click(event) {
    const control = event.target.closest("button");
    if (!control || control.type === "submit") return;
    const action = control.id.slice(6);
    let focus = control.id;
    if (action.startsWith("digit-") || action === "erase") { keypad(action); return; }
    if (action === "less" || action === "more") {
      const input = panel.querySelector("#ruler-position");
      if (action === "less") input.stepDown();
      else input.stepUp();
      edit(input);
      return;
    }
    switch (action) {
      case "demo":
        if (!showDemo(row())) return;
        state.demo=demoPosition()+1;
        focus="ruler-prompt";
        break;
      case "check": judge(); return;
      case "keys": state.keys = !state.keys; break;
      case "hint":
        state.hint = state.hint ? 0 : 1;
        if (state.hint) focus = "ruler-help";
        break;
      case "hint-more": state.hint++; focus = "ruler-help"; break;
      case "practice":
        original = state;
        stage = practiceFor(LessonRuns.order(stages[index]).rows[original.results.length]);
        state = fresh(stage.rows[0],[],original.keys);
        focus = "ruler-prompt";
        break;
      case "return":
        stage = LessonRuns.order(stages[index]);
        state = original;
        original = null;
        focus = "ruler-prompt";
        break;
      case "restart": state = fresh(stage.rows[0],[],state.keys); state.demo=demoPlans[index]?.positions.length; focus = "ruler-prompt"; break;
      case "next": {
        const results = [...state.results,state.levels];
        const attempts = stage.solo ? [...(state.attempts || []),state.first || []] : [];
        state = fresh(stage.rows[results.length],results,state.keys);
        state.attempts = attempts;
        focus = "ruler-prompt";
        break;
      }
      default: return;
    }
    state.level = Math.max(state.level,state.hint);
    save();
    render(focus);
    if (["demo","next","restart","practice","return"].includes(action)) say(spoken());
  }
  function bindDrawing() {
    let drag;
    function markAt(event, board) {
      const svg=board.querySelector("svg");
      const inverse=svg.getScreenCTM()?.inverse();
      if (!inverse) return null;
      const point=new DOMPoint(event.clientX,event.clientY).matrixTransform(inverse);
      return (point.x-48)/scale(row());
    }
    function updatePosition(pos) {
      const input=panel.querySelector("#ruler-position");
      input.value=Math.max(0,Math.min(extent(row()),Math.round(pos)));
      if (Number(input.value)!==state.position) edit(input);
    }
    panel.addEventListener("pointerdown",event=>{
      if (drag || !event.isPrimary || event.button!==0 || !event.target.matches(".ruler-draw-surface")) return;
      const board=event.target.closest("#ruler-board");
      const mark=markAt(event,board);
      if (mark===null || (Math.abs(mark)>4 && Math.abs(mark-state.position)>4)) return;
      drag={id:event.pointerId,board,start:state.position};
      board.setPointerCapture(event.pointerId);
    });
    panel.addEventListener("pointermove",event=>{
      if (event.pointerId!==drag?.id) return;
      const mark=markAt(event,drag.board);
      if (mark!==null) updatePosition(mark);
    });
    function finish(event) {
      if (event.pointerId!==drag?.id) return;
      const current=drag;
      drag=undefined;
      if (event.type==="pointerup") {
        const mark=markAt(event,current.board);
        if (mark!==null) updatePosition(mark);
      } else updatePosition(current.start);
    }
    panel.addEventListener("pointerup",finish);
    panel.addEventListener("pointercancel",finish);
    panel.addEventListener("lostpointercapture",finish);
  }
  function route(app, requested, speak, shouldFocus) {
    say = speak;
    const saved = load();
    stage = null;
    original = null;
    app.innerHTML = '<section class="lesson-panel carry-lesson ruler-lesson" aria-label="'+title+'"></section>';
    panel = app.firstElementChild;
    if (requested === undefined) {
      panel.innerHTML = '<a class="back-link" href="#home">もくじへ</a><h2 id="stage-title" tabindex="-1">'+title+'</h2>'+
        '<ul class="group-menu">'+stages.map((s,i)=>'<li><a href="#ruler/'+(i+1)+'">'+s.title+'</a> <small>'+
          (saved[i]?.results.length || 0)+' / '+s.rows.length+'もん</small></li>').join("")+'</ul>'+
        '<details><summary>おさらい・もっと れんしゅう</summary>'+
        '<p><a href="#length">ながさくらべ（1年生）</a></p>'+
        '<p><a href="#review/4">0から はじめられない とき（ものさしの 復習）</a></p>'+
        '<p><a href="'+trial+'tb-me2-length-unit">1cmと mm（さんすうステップ）</a></p>'+
        '<p><a href="'+trial+'s2-length">mmに そろえる（さんすうステップ）</a></p></details>';
      if (shouldFocus) panel.querySelector("#stage-title").focus({preventScroll:true});
      return null;
    }
    index = Math.max(0,Math.min(stages.length-1,requested));
    stage = LessonRuns.order(stages[index]);
    state = saved[index] || fresh(stage.rows[0]);
    // A completed three-question record already points at the newly appended questions.
    const current = row();
    if (current?.start && state.phase === "board") {
      state = {...fresh(current,state.results,state.keys),attempts:state.attempts || []};
    }
    if (stage.solo && state.practice) {
      const {practice: savedPractice, ...savedOriginal} = state;
      original = savedOriginal;
      stage = practiceFor(LessonRuns.order(stages[index]).rows[original.results.length]);
      state = savedPractice;
    }
    panel.addEventListener("click",click);
    bindDrawing();
    const onInput = event => { if (event.target.matches("input") && !event.isComposing) edit(event.target); };
    panel.addEventListener("input",onInput);
    panel.addEventListener("compositionend",onInput);
    panel.addEventListener("focusin",event => {
      if (!event.target.matches(".ruler-fields input")) return;
      state.target = Number(event.target.id.slice(-1));
      panel.querySelector(".ruler-fields [data-target]")?.removeAttribute("data-target");
      if (state.keys) event.target.closest("label").setAttribute("data-target","");
      save();
    });
    panel.addEventListener("submit",event => { event.preventDefault(); judge(); });
    render(shouldFocus ? "stage-title" : "");
    if (shouldFocus) say(spoken());
    return index;
  }
  return {route,spoken};
})();
