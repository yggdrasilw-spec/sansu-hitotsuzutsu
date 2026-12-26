"use strict";

const TimeLesson = (() => {
  const {title,stages,hour,prompt,expected,units,clockTime,operationIssue,numberIssue,solution} = TimeData;
  const key = "sansu-hitotsuzutsu-time-v1";
  const notes = {
    choose:"どちらか 一つ えらぼう。", pointSpan:"ある ひとところ？ それとも、あいだの 長さかな？",
    blank:"□に 数を 入れよう。", number:"すうじで 入れよう。", unit:"□の となりの たんいを 見よう。",
    direction:"すすむ 向きが 反対だよ。はじめの 点から、まえは 左、あとは 右。",
    short:"あと すこし。動いた ぶんと もんだいを くらべよう。", long:"行きすぎたよ。はじめの 点の ほうに もどそう。",
    group:"60分を 1時間に まとめ、のこりの 分を 見よう。", needSixty:"まだ 60分に とどいて いないよ。",
    interval:"二つの 時こくの あいだを 数えよう。", hour:"長い はりが 12を 通ると、時も かわるよ。",
    minute:"長い はりが 12から 何分の ところか 見よう。", period:"お昼の 12時から 午後に なるよ。",
    retry:"もういちど たしかめよう。",
  };
  const help = {
    classify:["点か、あいだの 長さか 見よう。","時こくは 一つの 点。時間は 二つの 点の あいだ。","二つの ボタンの 説明を くらべよう。","学校に ついた 9時は 点。そこまで 歩いた 20分は あいだの 長さ。"],
    elapsed:["はじめと おわりの 点を 見よう。","次の ちょうどの 時で 分けて、二つの あいだを 数えよう。","はじめから おわりへ、点線の ボタンで たどろう。","6時55分 → 7時 → 7時10分。5分と 10分で 15分。"],
    later:["「あと」と はじめの 時こくを 見よう。","あとに なると、時間の 線では 右へ すすむよ。","点線の ボタンで 5分ずつ すすもう。","1時40分の 25分あと。20分で 2時、さらに 5分で 2時5分。"],
    earlier:["「まえ」と はじめの 時こくを 見よう。","まえに なると、時間の 線では 左へ もどるよ。","点線の ボタンで 5分ずつ もどろう。","6時10分の 15分まえ。10分もどって 6時、あと 5分もどって 5時55分。"],
    bundle:["何分 たどるか 見よう。","長い はりの 1まわりが 60分。これが 1時間だよ。","60分を 一つに まとめよう。","70分なら、60分の まとまりが 一つで、10分が のこるよ。"],
    noon:["お昼の 12時の まえか あとか 見よう。","お昼の 12時を さかいに、午前と 午後が かわるよ。","まえなら 左、あとなら 右へ。お昼の 12時の 点を 通ろう。","午前11時55分の 15分あと。5分で お昼の 12時、さらに 10分で 午後12時10分。"],
  };
  let panel, stage, index, state, say;
  const row = () => stage?.rows[state.results.length];
  const spoken = () => row() ? prompt(row()) : stage ? "れんしゅう おしまい。" : title;
  const button = (id,label,{primary = false,pressed} = {}) =>
    '<button type="button" id="time-'+id+'" class="'+(primary ? "primary" : "quiet-button")+'"'+
    (pressed === undefined ? "" : ' aria-pressed="'+pressed+'"')+'>'+label+'</button>';
  function load() {
    try { return JSON.parse(localStorage.getItem(key)) || {}; } catch { return {}; }
  }
  function save() {
    try { localStorage.setItem(key,JSON.stringify({...load(),[index]:state})); } catch {}
  }
  function fresh(results = [],keys = false) {
    const q = stage.rows[results.length];
    const direct = stage.solo || q?.kind === "classify";
    return {results,keys,phase:direct ? "answer" : "trace",position:0,previous:null,grouped:false,
      hint:0,level:0,issue:"",wrong:false,values:["",""],field:0,selection:"",period:""};
  }
  // The outside arc follows the same five-minute moves as the line.
  function face(minutes,label,start = minutes) {
    const delta = minutes-start;
    const count = Math.abs(delta);
    const arcPoint = offset => {
      const angle = (start+offset)*Math.PI/30;
      return (120+113*Math.sin(angle))+" "+(120-113*Math.cos(angle));
    };
    const whole = count >= 60 ? '<circle class="time-arc" cx="120" cy="120" r="113"/>' : "";
    const rest = delta%60;
    const partial = rest ? '<path class="time-arc" d="M '+arcPoint(0)+' A 113 113 0 '+
      (Math.abs(rest) > 30 ? 1 : 0)+' '+(rest > 0 ? 1 : 0)+' '+arcPoint(rest)+'"/>' : "";
    const svg = clock(hour(minutes),minutes%60).replace("</svg>",whole+partial+"</svg>");
    return '<div class="time-face" role="img" aria-label="'+label+'。'+
      clockDescription(hour(minutes),minutes%60)+'">'+svg+'</div>';
  }
  function comparison(q) {
    if (stage.solo) return "";
    if (q.point) return face(q.amount,"時こくを しめす とけい");
    return '<div class="time-span" role="img" aria-label="二つの 点の あいだを しめす 太い 線"><i></i><b></b><i></i></div>';
  }
  function limits(q) {
    return q.kind === "bundle" ? [0,90] : [-55,55];
  }
  function sliderText(position) {
    return position ? Math.abs(position)+"分 "+(position > 0 ? "すすんだ" : "もどった") : "はじめの 点";
  }
  function diagram(q) {
    const [min,max] = limits(q);
    const percent = n => (n-min)/(max-min)*100+"%";
    const p = state.position;
    const ticks = Array.from({length:(max-min)/5+1},(_,i) => {
      const n = min+5*i;
      const boundary = (q.start+n)%60 === 0 && state.hint >= 2;
      const end = q.kind === "elapsed" && n === q.offset;
      return '<i class="time-mark'+(end || n === 0 ? " endpoint" : boundary ? " boundary" : "")+
        '" style="--at:'+percent(n)+'">'+(n === 0 ? "<b>はじめ</b>" : end ? "<b>おわり</b>" :
          boundary && q.start+n === 720 && q.period ? "<b>お昼</b>" : "")+'</i>';
    }).join("");
    return (q.kind === "bundle" && state.grouped ? '<div class="time-exchange"><strong>1時間</strong>'+ (p > 60 ? '<span>'+(p-60)+'分</span>' : '')+'</div>' :
      face(q.start+p,"動かした とけい",q.start))+
      '<div class="time-line" aria-hidden="true">'+
      '<span class="time-fill" style="left:'+percent(Math.min(0,p))+';width:'+Math.abs(p)/(max-min)*100+'%"></span>'+
      ticks+'<span class="time-pin" style="left:'+percent(p)+'"></span></div>'+
      '<p class="time-readout">'+sliderText(p)+'</p>';
  }
  function model(q) {
    const [min,max] = limits(q);
    return '<div class="time-model"><div id="time-diagram">'+diagram(q)+'</div>'+
      (state.phase === "trace" ?
        '<label class="time-slider"><span>線を 指で なぞろう</span><input id="time-position" type="range" min="'+min+'" max="'+max+
        '" step="5" value="'+state.position+'" aria-label="時間の 線。矢印キーで 5分ずつ 動かす" aria-valuetext="'+sliderText(state.position)+'"></label>'+
        '<div class="time-actions">'+(min < 0 ? button("less","← 5分 もどる") : "")+button("more","5分 すすむ →")+
        (q.kind === "bundle" ? button("group","60分を 1時間に する",{pressed:state.grouped}) : "")+
        button("undo","ひとつ もどす")+'</div>' : '')+'</div>';
  }
  function form(q) {
    const classifying = q.kind === "classify";
    const fields = classifying ? '<div class="time-actions" role="group" aria-label="時こくか 時間か">'+
      button("point","時こく",{pressed:state.selection === "point"})+button("span","時間",{pressed:state.selection === "span"})+'</div>' :
      (q.period ? '<div class="time-actions" role="group" aria-label="午前か 午後か">'+
        button("am","午前",{pressed:state.period === "午前"})+button("pm","午後",{pressed:state.period === "午後"})+'</div>' : "")+
      '<div class="ruler-fields">'+units(q).map((unit,i) =>
        '<label><span class="visually-hidden">'+unit+'の 数</span><input id="time-value-'+i+
        '" type="text" inputmode="numeric" autocomplete="off" maxlength="24"><span aria-hidden="true">'+unit+'</span></label>').join("")+'</div>'+
      (state.keys ? '<div class="ruler-keys" role="group" aria-label="すうじボタン">'+
        [1,2,3,4,5,6,7,8,9,0].map(n => button("digit-"+n,n)).join("")+button("erase","けす")+'</div>' : "");
    return '<form class="ruler-form">'+fields+'<button type="submit" class="primary" id="time-check">たしかめる</button>'+
      (classifying ? "" : '<button id="time-keys" type="button" class="quiet-button" aria-expanded="'+state.keys+'">'+
        (state.keys ? "すうじボタンを とじる" : "すうじボタン")+'</button>')+"</form>";
  }
  function helpText(q) {
    if (!state.hint) return "";
    if (state.hint === 1 && state.issue) return notes[state.issue];
    if (state.hint === 3 && state.phase === "answer" && q.kind !== "classify") {
      return q.period ? "お昼の 12時の まえか あとかを えらび、時と 分を 入れよう。" :
        q.kind === "elapsed" ? "線で たどった あいだの 長さを 分で 入れよう。" :
          "□の となりを 見て、時と 分を 分けて 入れよう。";
    }
    return help[q.period ? "noon" : q.kind][state.hint-1];
  }
  function guide(q) {
    panel.querySelectorAll("[data-guide]").forEach(el => el.removeAttribute("data-guide"));
    if (state.hint !== 3) return;
    if (state.phase === "trace") {
      const action = q.offset === state.position ? (q.kind === "bundle" && !state.grouped ? "group" : "check") :
        q.offset < state.position ? "less" : "more";
      panel.querySelector("#time-"+action)?.setAttribute("data-guide","");
    } else if (q.kind !== "classify") panel.querySelector("#time-value-0")?.setAttribute("data-guide","");
  }
  function render(focus) {
    const q = row();
    let body;
    if (!q) {
      const independent = state.results.filter(result => !result.wrong && result.level === 0).length;
      body = '<h3 id="time-prompt" tabindex="-1">れんしゅう おしまい</h3><p>はじめに じぶんで できた もんだいは '+
        independent+' / '+state.results.length+' もん。</p>'+button("restart","はじめから");
    } else {
      const done = state.phase === "done";
      body = '<small class="carry-progress">'+(state.results.length+1)+" / "+stage.rows.length+" もん</small>"+
        '<h3 id="time-prompt" class="carry-prompt" tabindex="-1">'+prompt(q)+'</h3>'+
        (q.kind === "classify" ? comparison(q) : stage.solo || done ? "" : model(q))+
        (done ? '<p class="ruler-result" role="status">できたね。 '+solution(q)+'</p>'+
          button("next",state.results.length+1 === stage.rows.length ? "きろくを みる" : "つぎの もんだい",{primary:true}) :
          state.phase === "trace" ? button("check","たしかめる",{primary:true}) : form(q))+
        '<p id="time-status" class="carry-status" role="status">'+
        (state.issue && (!state.hint || stage.solo) ? notes[state.issue] : "")+'</p>'+
        (!done && !stage.solo ? '<button id="time-hint" type="button" class="quiet-button" aria-expanded="'+!!state.hint+'">'+
          (state.hint ? "ヒントを とじる" : "ヒント")+'</button>'+
          (state.hint ? '<div class="carry-help" id="time-help" tabindex="-1"><p>'+helpText(q)+'</p>'+
            (state.hint < 4 ? button("hint-more",state.hint === 3 ? "べつの れい" : "つぎの ヒント") : "")+'</div>' : "") : "");
    }
    panel.innerHTML = '<a class="back-link" href="#time">れんしゅうを えらぶ</a><h2 id="stage-title" tabindex="-1">'+stage.title+'</h2>'+body;
    panel.querySelectorAll(".ruler-fields input").forEach((input,i) => {
      input.value = state.values[i];
      input.closest("label").toggleAttribute("data-target",state.keys && i === state.field);
    });
    if (q) {
      guide(q);
      syncUndo();
    }
    if (focus) (panel.querySelector("#"+focus) || panel.querySelector("#time-prompt")).focus({preventScroll:focus !== "time-help"});
  }
  function syncUndo() {
    const undo = panel.querySelector("#time-undo");
    if (undo) undo.setAttribute("aria-disabled",String(!state.previous));
  }
  function recordChange() {
    state.previous = {position:state.position,grouped:state.grouped};
  }
  function moveTo(position) {
    if (position === state.position) return;
    state.position = position;
    if (position < 60) state.grouped = false;
    state.issue = "";
    refreshTrace();
  }
  function refreshTrace() {
    const q = row();
    const slider = panel.querySelector("#time-position");
    slider.value = state.position;
    slider.setAttribute("aria-valuetext",sliderText(state.position));
    panel.querySelector("#time-diagram").innerHTML = diagram(q);
    panel.querySelector("#time-status").textContent = "";
    panel.querySelector("#time-group")?.setAttribute("aria-pressed",String(state.grouped));
    if (state.hint) panel.querySelector("#time-help p").textContent = helpText(q);
    guide(q);
    syncUndo();
    save();
  }
  function report(issue) {
    state.wrong = true;
    state.issue = stage.solo ? "retry" : issue;
    if (!stage.solo) {
      state.hint = 1;
      state.level = Math.max(state.level,1);
    }
    save();
    render(stage.solo ? "time-check" : "time-help");
    say(notes[state.issue]);
  }
  function judge() {
    const q = row();
    if (!q || state.phase === "done") return;
    const tracing = state.phase === "trace";
    const issue = tracing ? operationIssue(q,state.position,state.grouped) :
      q.kind === "classify" ? !state.selection ? "choose" : state.selection !== expected(q) ? "pointSpan" : "" :
        numberIssue(q,state.values,state.period);
    if (issue) { report(issue); return; }
    Object.assign(state,{phase:tracing ? "answer" : "done",hint:0,issue:""});
    save();
    render(tracing ? "time-prompt" : "time-next");
    say(tracing ? spoken() : "できたね。 "+solution(q));
  }
  function edit(input) {
    state.values[Number(input.id.slice(-1))] = input.value;
    state.issue = "";
    panel.querySelector("#time-status").textContent = "";
    if (state.hint) panel.querySelector("#time-help p").textContent = helpText(row());
    save();
  }
  function digit(action) {
    const input = panel.querySelector("#time-value-"+state.field);
    const {selectionStart,selectionEnd} = input;
    const erase = action === "erase";
    const start = erase && selectionStart === selectionEnd ? Math.max(0,selectionStart-1) : selectionStart;
    const value = erase ? "" : action.slice(-1);
    input.value = (input.value.slice(0,start)+value+input.value.slice(selectionEnd)).slice(0,input.maxLength);
    input.setSelectionRange(start+value.length,start+value.length);
    edit(input);
  }
  function click(event) {
    const target = event.target.closest("button[id^=time-]");
    if (!target || target.type === "submit") return;
    const action = target.id.slice(5);
    let focus = target.id;
    if (action.startsWith("digit-") || action === "erase") { digit(action); return; }
    switch (action) {
      case "check": judge(); return;
      case "less":
      case "more": {
        const slider = panel.querySelector("#time-position");
        if (action === "less") slider.stepDown();
        else slider.stepUp();
        if (Number(slider.value) === state.position) return;
        recordChange();
        moveTo(Number(slider.value));
        return;
      }
      case "group":
        if (state.grouped) return;
        if (state.position < 60) { report("needSixty"); return; }
        recordChange();
        state.grouped = true;
        state.issue = "";
        refreshTrace();
        return;
      case "undo":
        if (!state.previous) return;
        Object.assign(state,state.previous,{previous:null,issue:""});
        refreshTrace();
        return;
      case "am":
      case "pm":
        state.period = action === "am" ? "午前" : "午後";
        state.issue = "";
        break;
      case "point":
      case "span":
        state.selection = action;
        state.issue = "";
        break;
      case "keys": state.keys = !state.keys; break;
      case "hint":
        state.hint = state.hint ? 0 : 1;
        if (state.hint) focus = "time-help";
        break;
      case "hint-more": state.hint++; focus = "time-help"; break;
      case "next":
        state = fresh([...state.results,{level:state.level,wrong:state.wrong}],state.keys);
        focus = "time-prompt";
        break;
      case "restart": state = fresh([],state.keys); focus = "time-prompt"; break;
      default: return;
    }
    state.level = Math.max(state.level,state.hint);
    save();
    render(focus);
    if (action === "next" || action === "restart") {
      panel.querySelector("#time-prompt").scrollIntoView({block:"nearest"});
      say(spoken());
    }
  }
  function route(app,requested,speak,shouldFocus) {
    say = speak;
    stage = null;
    app.innerHTML = '<section class="lesson-panel carry-lesson ruler-lesson time-lesson" aria-label="'+title+'"></section>';
    panel = app.firstElementChild;
    const saved = load();
    if (requested === undefined) {
      panel.innerHTML = '<a class="back-link" href="#home">もくじへ</a><h2 id="stage-title" tabindex="-1">'+title+'</h2>'+
        '<ul class="group-menu">'+stages.map((s,i) => '<li><a href="#time/'+(i+1)+'">'+s.title+'</a> <small>'+
          (saved[i]?.results.length || 0)+' / '+s.rows.length+'もん</small></li>').join("")+'</ul>'+
        '<details><summary>おさらい</summary><p><a href="#half">なんじ なんじはん</a></p>'+
        '<p><a href="#minutes">なんじ なんぷん</a></p><p><a href="#review/5">同じ 時の 中の あいだ</a></p></details>';
      if (shouldFocus) panel.querySelector("#stage-title").focus({preventScroll:true});
      return null;
    }
    index = Math.max(0,Math.min(stages.length-1,requested));
    stage = stages[index];
    state = saved[index] || fresh();
    panel.addEventListener("click",click);
    const onEdit = event => {
      const input = event.target;
      if (input.matches(".ruler-fields input") && !event.isComposing) edit(input);
    };
    panel.addEventListener("compositionend",onEdit);
    panel.addEventListener("input",event => {
      if (event.target.id === "time-position") {
        if (!dragging) recordChange();
        moveTo(Number(event.target.value));
      } else onEdit(event);
    });
    let dragging = false;
    panel.addEventListener("pointerdown",event => {
      if (event.target.id !== "time-position") return;
      dragging = true;
      recordChange();
      event.target.setPointerCapture(event.pointerId);
    });
    panel.addEventListener("lostpointercapture",() => { dragging = false; });
    panel.addEventListener("focusin",event => {
      if (!event.target.matches(".ruler-fields input")) return;
      state.field = Number(event.target.id.slice(-1));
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
