"use strict";

const SugorokuLesson = (() => {
  const { title, stages, example, boardNumbers, issueFor } = SugorokuData;
  const storage = "sansu-hitotsuzutsu-sugoroku-v1";
  const fresh = (results = [], keys = false) =>
    ({ results, keys, levels:[], position:null, value:"", level:0, hint:0, open:false, issue:"", modelStep:0, modelClosed:false });
  const prompts = {
    start: "はじめの ばんごうの マスを おそう。",
    land: "こまの したは なんばん？",
    equation: "はじめの かずから しきを かこう。",
  };
  const feedback = {
    choose: "まず はじめの マスを おそう。",
    start: "おはなしの「はじめ」を みよう。",
    short: "すすむ マスが まだ あるよ。",
    extra: "すすみすぎたよ。ひとマス もどって たしかめよう。",
    countedStart: "はじめの マスは 0かい。となりに うごいて 1かいだよ。",
    blank: "こたえを いれよう。",
    number: "マスの ばんごうを かこう。",
    distance: "それは すすんだ かず。ついた マスの ばんごうを みよう。",
    startRead: "それは はじめの ばんごう。いま こまが ある マスを みよう。",
    endRead: "いま こまが ある マスの ばんごうを みよう。",
    format: "かずと きごうで、＝の あとまで かこう。",
    operator: "まえへ すすむと マスの ばんごうは おおきく なるよ。",
    first: "しきの はじめは、うごく まえの マスの ばんごうだよ。",
    second: "＋の あとは、すすんだ マスの かずだよ。",
    retry: "もういちど たしかめよう。",
  };
  const clues = {
    start:["どこから すすむか、おはなしを みよう。", "うごく まえに、こまを はじめの マスに おくよ。", "おはなしの はじめの かずと おなじ マスを おそう。"],
    move:["おはなしの「すすむ」かずを みよう。", feedback.countedStart, "こまの すぐ みぎを おすと、ひとマス すすむよ。"],
    land:["こまを さがそう。", "すすんだ かずと、ついた マスの ばんごうは べつだよ。", "こまの すぐ したに ある ばんごうを よもう。"],
    equation:["はじめ・すすむ・つく。この 3つを さがそう。", "はじめの ばんごう ＋ すすんだ かず ＝ ついた ばんごう。", "「はじめ」の マスの ばんごうを、＋の まえに かこう。"],
  };
  let panel, index, stage, state, say;
  const row = () => stage.rows[state.results.length];
  const phase = () => stage.phases[state.levels.length];
  const examplePhase = (q, kind) => !state.results.length &&
    (index === 0 && kind === "start" || kind === "move" && q[1] === 0);
  const firstMove = kind => kind === "move" && stage.counted === true && !state.results.length;
  const modelRow = q => q[1] === 0 ? [4,0] : example;
  const button = (id, label, css = "quiet-button", attrs = "") =>
    '<button type="button" id="sugoroku-'+id+'" class="'+css+'" '+attrs+'>'+label+'</button>';

  function load() {
    try { return JSON.parse(LessonRuns.storage.getItem(storage)) || {}; } catch { return {}; }
  }
  function save() {
    try { LessonRuns.storage.setItem(storage, JSON.stringify({ ...load(), [index]:state })); } catch {}
  }
  function story([start,moves]) {
    return start+"ばんから "+moves+"マス すすむ。";
  }
  function instruction(kind, q) {
    if (kind !== "move") return prompts[kind] || "できたね。";
    if (q[1] === 0) return "0マス。こまは そのまま。「たしかめる」を おそう。";
    return "こまの みぎどなりか「1マス すすむ」を おそう。";
  }
  function spoken() {
    if (!stage) return title;
    return row() ? story(row())+" "+instruction(phase(), row()) : "れんしゅう おしまい。";
  }
  function board(q, interactive = false, model = false) {
    const cells = boardNumbers(q).map(n => {
      const content = '<span class="sugoroku-token" aria-hidden="true"></span><strong>'+n+'</strong><small></small>';
      return interactive ? button("cell-"+n, content,"sugoroku-cell",'data-cell="'+n+'"') :
        '<span class="sugoroku-cell" data-cell="'+n+'" role="img">'+content+'</span>';
    }).join("");
    return '<div class="sugoroku-board" role="group" aria-label="'+(model ? "べつの れいの マス" : "こまを おく マス")+
      '"'+(model ? " data-model" : "")+'>'+cells+'</div>';
  }
  function drawBoard(board, q, position, kind, count, guide = false) {
    const [start,moves] = q;
    for (const cell of board.children) {
      const n = Number(cell.dataset.cell);
      const here = position === n;
      const origin = kind !== "start" && n === start;
      const step = count && n > start && n <= position ? n-start : 0;
      const guided = guide && (kind === "start" ? n === start :
        kind === "move" ? n === start+1 && position === start && moves > 0 : here);
      cell.toggleAttribute("data-here", here);
      cell.toggleAttribute("data-origin", origin);
      cell.toggleAttribute("data-step", !!step);
      cell.toggleAttribute("data-visited", kind === "move" && n > start && n <= position);
      cell.toggleAttribute("data-guide", guided);
      cell.lastElementChild.textContent = origin ? "はじめ" : step ? step+"かい" : "";
      cell.setAttribute("aria-label",n+"ばん"+(origin ? "、はじめ" : "")+(here ? "、こま" : "")+(step ? "、"+step+"かい" : ""));
      if (kind === "start") cell.setAttribute("aria-pressed",String(here));
      if (kind === "move") cell.setAttribute("aria-disabled",String(n < start || Math.abs(n-position) !== 1));
    }
  }
  function updateBoard(position = state.position) {
    const main = panel.querySelector(".sugoroku-board:not([data-model])");
    if (!main) return;
    const kind = phase();
    const count = firstMove(kind) || (state.open && state.hint >= 2 && kind === "move");
    const numberLineOnly = kind === "move" && row()[1] === 0;
    drawBoard(main,row(),position,numberLineOnly ? "zero" : kind,count,state.open && state.hint === 3);
    if (kind !== "move") return;
    const distance = position-row()[0];
    const [first] = boardNumbers(row());
    const last = first+main.children.length-1;
    panel.querySelector("#sugoroku-forward").setAttribute("aria-disabled",String(position >= last));
    const back = panel.querySelector("#sugoroku-back");
    back.setAttribute("aria-disabled",String(distance <= 0));
    if (numberLineOnly) {
      back.hidden = distance <= 0;
      if (back.hidden && document.activeElement === back) panel.querySelector("#sugoroku-check").focus();
    }
    panel.querySelector("#sugoroku-movement").textContent = count ?
      distance+"マス すすんだ" : position+"ばんに こま";
  }
  function model(q) {
    const sample = modelRow(q);
    const zero = sample[1] === 0;
    const step = state.modelStep;
    const complete = zero ? step > 0 : step === sample[1];
    const status = zero && complete ? "うごかなかった。4ばんの まま。" :
      (zero ? 0 : step) + "マス すすんだ。いま " + (sample[0] + step) + "ばん。";
    return '<section class="sugoroku-example" aria-label="べつの れいの みほん">' +
      '<p><strong>みほん</strong>　'+story(sample)+'</p>' + board(sample,false,true) +
      '<p role="status">'+status+'</p><div class="carry-actions">' +
      (complete ? "" : button("model-step",zero ? "こまは そのまま" : "1マス すすむ →")) +
      button("model-close","もんだいへ",complete ? "primary" : "quiet-button") +
      '</div></section>';
  }
  function form(kind) {
    const equation = kind === "equation";
    const symbols = equation ? [["＋","たす"],["＝","イコール"],["−","ひく"]] : [];
    const keys = [1,2,3,4,5,6,7,8,9,0].map(n => [n,n]).concat(symbols);
    return '<form class="carry-answer"><label for="sugoroku-value">'+(equation ? "しき" : "マスの ばんごう")+'</label>'+
      '<input id="sugoroku-value" type="text" autocomplete="off" maxlength="32"'+
      (equation ? (stage.solo ? "" : ' placeholder="□＋□＝□"') : ' inputmode="numeric"')+'>'+
      button("keypad",state.keys ? "ボタンを とじる" : (equation ? "すうじ・きごう ボタン" : "すうじ ボタン"),"quiet-button",
        'aria-expanded="'+state.keys+'" aria-controls="sugoroku-keys"')+
      '<div class="carry-keys" id="sugoroku-keys" role="group" aria-label="すうじと きごう"'+(state.keys ? "" : " hidden")+'>'+
      keys.map(([value,name],i) => button("key-"+i,value,"quiet-button",'data-key="'+value+'" aria-label="'+name+'"')).join("")+
      button("erase","けす")+'</div><button type="submit" class="primary" id="sugoroku-check">たしかめる</button></form>';
  }
  function help(kind) {
    if (state.hint === 4) {
      return '<aside class="carry-help" id="sugoroku-help" tabindex="-1"><p>べつの れい。'+story(example)+'</p>'+
        board(example,false,true)+'<p>となりへ 1かい、その となりへ もう 1かい。<br>1 ＋ 2 ＝ 3</p></aside>';
    }
    let clue = state.hint === 1 && state.issue && !["blank","choose"].includes(state.issue) ?
      feedback[state.issue] : clues[kind][state.hint-1];
    if (state.hint === 3 && kind === "move") {
      const [start,moves] = row();
      if (state.position-start > moves) clue = "すすみすぎた ぶんは「もどる」で へらせるよ。";
      else if (moves === 0) clue = "0マス すすむ とき、こまは はじめの マスに いるよ。";
      else if (state.position-start === moves) clue = "すすんだ マスの かずを おはなしと くらべよう。";
    }
    const roles = kind === "equation" && state.hint === 2 ?
      '<div class="sugoroku-roles" aria-hidden="true"><span>□<small>はじめ</small></span><b>＋</b>' +
      '<span>□<small>すすんだ</small></span><b>＝</b><span>□<small>ついた</small></span></div>' : "";
    return '<aside class="carry-help" id="sugoroku-help" tabindex="-1"><p>'+clue+'</p>'+roles+
      button("more",state.hint === 3 ? "べつの れい" : "つぎの ヒント")+'</aside>';
  }
  function render(focus) {
    const q = row();
    const kind = phase();
    let body;
    if (!q) {
      const count = state.results.filter(levels => levels.every(level => level === 0)).length;
      body = '<h3 id="sugoroku-prompt" tabindex="-1">れんしゅう おしまい</h3>'+
        '<p>さいしょから じぶんで できた '+count+' / '+state.results.length+'もん</p>'+
        button("restart","もう一度")+
        (stages[index+1] ? ' <a class="back-link" href="#sugoroku/'+(index+2)+'">つぎの れんしゅう</a>' : "");
    } else {
      const manipulating = kind === "start" || kind === "move";
      const zeroMove = kind === "move" && q[1] === 0;
      const demo = examplePhase(q,kind) && !state.open && !state.modelClosed ? model(q) : "";
      const controls = kind === "move" ?
        '<div class="carry-actions sugoroku-move">'+button("back","← もどる","quiet-button")+
        button("forward","1マス すすむ →","primary",zeroMove ? "hidden" : "")+'</div>' +
        (!zeroMove && firstMove(kind) ? '<p class="sugoroku-trace">こまを みぎへ なぞっても すすめるよ。</p>' : "")+
        '<p class="sugoroku-movement" id="sugoroku-movement" role="status"></p>' : "";
      const actions = manipulating ? button("check","たしかめる",kind === "start" || zeroMove ? "primary" : "quiet-button") :
        kind ? form(kind) : '<p class="carry-equation">'+q[0]+" ＋ "+q[1]+" ＝ "+(q[0]+q[1])+'</p>'+
          button("next",state.results.length+1 === stage.rows.length ? "きろくを みる" : "つぎの もんだい","primary");
      body = '<small class="carry-progress">'+(state.results.length+1)+' / '+stage.rows.length+'もん</small>'+
        demo+'<p class="sugoroku-story">'+story(q)+'</p><h3 class="carry-prompt" id="sugoroku-prompt" tabindex="-1">'+
        instruction(kind,q)+'</h3>'+(stage.solo || !kind ? "" : board(q,manipulating && !zeroMove))+controls+actions+
        '<p id="sugoroku-status" role="status" class="carry-status">'+(feedback[state.issue] || "")+'</p>'+
        (kind && !stage.solo ? button("hint",state.open ? "ヒントを とじる" : "ヒント","quiet-button",
          'aria-expanded="'+state.open+'" aria-controls="sugoroku-help"')+(state.open ? help(kind) : '<aside id="sugoroku-help" hidden></aside>') : "");
    }
    panel.innerHTML = '<a class="back-link" href="#sugoroku">れんしゅうを えらぶ</a>'+
      '<h2 id="stage-title" tabindex="-1">'+stage.title+'</h2>'+body;
    const input = panel.querySelector("#sugoroku-value");
    if (input) input.value = state.value;
    updateBoard();
    const modelBoard = panel.querySelector("[data-model]");
    if (modelBoard) {
      const initial = modelBoard.closest(".sugoroku-example");
      const sample = initial ? modelRow(q) : example;
      const steps = initial ? Math.min(sample[1],state.modelStep) : sample[1];
      drawBoard(modelBoard,sample,sample[0]+steps,"example",true);
    }
    if (focus) {
      const target = panel.querySelector("#"+focus);
      target?.focus({ preventScroll:true });
      if (focus !== "stage-title") target?.scrollIntoView({ block:"nearest" });
    }
  }
  function clearError() {
    if (!state.open) {
      state.issue = "";
      panel.querySelector("#sugoroku-status").textContent = "";
    }
  }
  function setPosition(n) {
    state.position = n;
    clearError();
    save();
    updateBoard();
  }
  function moveTo(n) {
    const [start,moves] = row();
    if (phase() !== "move" || (moves === 0 && n >= state.position) || n < start || !boardNumbers(row()).includes(n) || Math.abs(n-state.position) !== 1) return;
    setPosition(n);
  }
  function check() {
    const kind = phase();
    if (!kind || !row()) return;
    const issue = issueFor(row(),kind,state);
    if (issue) {
      const empty = issue === "blank" || issue === "choose";
      if (!empty) state.level = Math.max(1,state.level);
      const message = stage.solo && !empty && issue !== "format" ? "retry" : issue;
      state.issue = message;
      const status = panel.querySelector("#sugoroku-status");
      status.textContent = feedback[message];
      status.scrollIntoView({ block:"nearest" });
      if (state.open && state.hint === 1 && !empty) panel.querySelector("#sugoroku-help p").textContent = feedback[message];
      say(feedback[message]);
      save();
      return;
    }
    state.levels.push(Math.max(state.level, Number(examplePhase(row(),kind) || firstMove(kind))));
    Object.assign(state,{ value:"", level:0, hint:0, open:false, issue:"", modelStep:0, modelClosed:false });
    save();
    render(phase() ? "sugoroku-prompt" : "sugoroku-next");
    say(spoken());
  }
  function edit(value) {
    state.value = value.slice(0,32);
    clearError();
    save();
  }
  function click(event) {
    const control = event.target.closest("button[id^=sugoroku-]");
    if (!control || control.type === "submit") return;
    const id = control.id.slice("sugoroku-".length);
    if (control.hasAttribute("data-cell")) {
      const n = Number(control.dataset.cell);
      if (phase() === "start") setPosition(n);
      else moveTo(n);
      return;
    }
    if (control.hasAttribute("data-key") || id === "erase") {
      const input = panel.querySelector("#sugoroku-value");
      const { selectionStart, selectionEnd } = input;
      const from = id === "erase" && selectionStart === selectionEnd ? Math.max(0,selectionStart-1) : selectionStart;
      const key = control.dataset.key || "";
      edit(input.value.slice(0,from)+key+input.value.slice(selectionEnd));
      input.value = state.value;
      input.setSelectionRange(from+key.length,from+key.length);
      return;
    }
    let focus = control.id;
    switch (id) {
      case "back": moveTo(state.position-1); return;
      case "forward": moveTo(state.position+1); return;
      case "check": check(); return;
      case "model-step":
        state.modelStep++;
        if (state.modelStep >= modelRow(row())[1]) focus = "sugoroku-model-close";
        break;
      case "model-close":
        state.modelClosed = true;
        focus = "sugoroku-prompt";
        break;
      case "keypad": state.keys = !state.keys; break;
      case "hint":
      case "more":
        state.open = id === "more" || !state.open;
        if (state.open) {
          state.hint = id === "more" ? Math.min(4,state.hint+1) : Math.max(1,state.hint);
          state.level = Math.max(state.level,state.hint);
          focus = "sugoroku-help";
        }
        break;
      case "next":
      case "restart":
        if (id === "next" && (phase() || !row())) return;
        state = fresh(id === "next" ? [...state.results,state.levels] : [],state.keys);
        if (row() && phase() === "move") state.position = row()[0];
        focus = "sugoroku-prompt";
        say(spoken());
        break;
      default: return;
    }
    save();
    render(focus);
  }
  function enableTrace(container) {
    let trace;
    const tracing = event => trace?.id === event.pointerId && trace.board.isConnected && phase() === "move";
    container.addEventListener("pointerdown",event => {
      const token = event.target.closest(".sugoroku-token");
      if (trace || phase() !== "move" || row()[1] === 0 || !token || !event.isPrimary || event.button !== 0) return;
      const board = token.closest(".sugoroku-board");
      if (board.hasAttribute("data-model")) return;
      trace = { id:event.pointerId, board, position:state.position, x:event.clientX };
      if (event.pointerType === "mouse") token.setPointerCapture(event.pointerId);
    });
    container.addEventListener("touchmove",event => {
      if (trace && event.cancelable) event.preventDefault();
    },{ passive:false });
    function cellAt(event) {
      const cell = document.elementFromPoint(event.clientX,event.clientY)?.closest(".sugoroku-cell");
      return cell?.parentElement === trace.board ? cell : null;
    }
    container.addEventListener("pointermove",event => {
      if (!tracing(event) || Math.abs(event.clientX-trace.x) < 5) return;
      const cell = cellAt(event);
      if (!cell) return;
      trace.position = Math.max(row()[0],Number(cell.dataset.cell));
      updateBoard(trace.position);
    });
    function finishTrace(event) {
      if (trace?.id !== event.pointerId) return;
      const active = tracing(event);
      const cell = active && event.type === "pointerup" && cellAt(event);
      const preview = trace.position;
      trace = undefined;
      if (cell) setPosition(preview);
      else if (active) updateBoard();
    }
    for (const type of ["pointerup","pointercancel","lostpointercapture"]) container.addEventListener(type,finishTrace);
  }

  function route(app, requested, speak, shouldFocus) {
    say = speak;
    stage = null;
    const saved = load();
    app.innerHTML = '<section class="lesson-panel carry-lesson sugoroku-lesson" aria-label="'+title+'"></section>';
    panel = app.firstElementChild;
    if (requested === undefined) {
      panel.innerHTML = '<a class="back-link" href="#home">もくじへ</a><h2 id="stage-title" tabindex="-1">'+title+'</h2>'+
        '<ul class="group-menu">'+stages.map(({title,rows},i) => '<li><a href="#sugoroku/'+(i+1)+'">'+title+'</a> <small>'+
          (saved[i]?.results.length || 0)+' / '+rows.length+'もん</small></li>').join("")+'</ul>';
      if (shouldFocus) panel.querySelector("#stage-title").focus({ preventScroll:true });
      return null;
    }
    index = Math.max(0,Math.min(stages.length-1,requested));
    stage = LessonRuns.order(stages[index]);
    state = { ...fresh(), ...saved[index] };
    if (row() && phase() === "move" && state.position === null) state.position = row()[0];
    panel.addEventListener("click",click);
    const onInput = event => {
      if (event.target.id === "sugoroku-value" && !event.isComposing) edit(event.target.value);
    };
    panel.addEventListener("input",onInput);
    panel.addEventListener("compositionend",onInput);
    panel.addEventListener("submit",event => {
      event.preventDefault();
      edit(event.target.elements.namedItem("sugoroku-value").value);
      check();
    });
    enableTrace(panel);
    render(shouldFocus ? "stage-title" : "");
    if (shouldFocus) say(spoken());
    return index;
  }
  return { route, spoken };
})();
