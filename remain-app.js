"use strict";

const RemainLesson = (() => {
  const { title, stages, example, answerIssue } = RemainData;
  const storage = "sansu-hitotsuzutsu-remain-v1";
  const prompts = {
    take: "とった ぶんを おそう。",
    mark: "のこりに ○を つけよう。",
    count: "のこりは いくつ？",
    equation: "のこりを しきに しよう。",
  };
  const feedback = {
    blank: "こたえを いれよう。",
    number: "かずを いれよう。",
    short: "とる ぶんが まだ あるよ。おはなしを みよう。",
    extra: "とる ぶんが おおいよ。もういちど おすと もどせるよ。",
    crossed: "×は とった あと。○を はずして、まだ ある ものを みよう。",
    missed: "○が ついていない、まだ ある ものを さがそう。",
    taken: "それは とった かず。きかれたのは のこりだよ。",
    whole: "それは はじめの かず。とった あとの かずを かぞえよう。",
    count: "○の ついた ものを ひとつずつ かぞえよう。",
    format: "かずと きごうを つかって、＝の あとまで かこう。",
    add: "ものが へる おはなしだよ。つかう きごうを みなおそう。",
    start: "しきの はじめは、とる まえの かずだよ。",
    roles: "ひくのは とった かず。のこりは ＝の あとだよ。",
    second: "ひく かずは、なくなった ぶんだよ。",
    calculation: "＝の あとに、まだ ある ぶんの かずを かこう。",
    retry: "もういちど かんがえよう。",
  };
  const clues = {
    take: ["いくつ とったか、おはなしを みよう。", "はじめの まとまりから、とった ぶんだけ へるよ。", "ひとつ おしてみよう。とった かずまで ひとつずつ。"],
    mark: ["×と、まだ ある ものを みくらべよう。", "×は とった あと。○は まだ ある ものに つけるよ。", "まだ ある ものを、ひとつ おしてみよう。"],
    count: ["○を みながら かぞえよう。", "とった ものは、のこりに いれないよ。", "わくの はしから ○を ひとつずつ かぞえよう。"],
    equation: ["はじめ・とった ぶん・のこりを おはなしで さがそう。", "はじめの かずから、とった かずを ひくと、のこりが わかるよ。", "しきの はじめに、とる まえの かずを いれよう。"],
  };
  const glyph = '<span class="unit-glyph shape0" aria-hidden="true"></span>';
  let panel, stageIndex, stage, state, say;
  const row = () => stage.rows[state.results.length];
  const phase = () => stage.phases[state.levels.length];
  const button = (action, label, attrs = "", cls = "quiet-button") =>
    '<button id="remain-'+action+'" type="button" class="'+cls+'"'+attrs+'>'+label+'</button>';
  const fresh = (results = [], keys = false) =>
    ({ results, keys, levels: [], taken: [], marks: [], value: "", hint: 0, open: false, level: 0, issue: "" });

  function load() {
    try { return JSON.parse(LessonRuns.storage.getItem(storage)) || {}; } catch { return {}; }
  }

  function save() {
    try { LessonRuns.storage.setItem(storage, JSON.stringify({ ...load(), [stageIndex]: state })); } catch {}
  }

  function spoken() {
    if (!stage) return title;
    if (!row()) return "れんしゅう おしまい。";
    return row()[2]+" "+(prompts[phase()] || "できたね。");
  }

  function board(problem, kind, taken, marks, guided = false) {
    const [start, , , thing] = problem;
    const positions = Array.from({ length: start }, (_, i) => i);
    const step = kind === "count" ? marks[0] : undefined;
    const interactive = kind === "take" || kind === "mark";
    const pieces = positions.map(i => {
      const gone = kind !== "take" && taken.includes(i);
      const marked = marks.includes(i);
      const selected = kind === "take" ? taken.includes(i) : marked;
      const label = (i+1)+"ばんめ："+(gone ? "とった あと" : thing)+(marked && !interactive ? "、のこりの ○" : "");
      const attrs = ' aria-label="'+label+'"'+(gone ? " data-gone" : "")+(guided && i === step ? " data-guide" : "");
      const content = gone ? '<span aria-hidden="true">×</span>' : glyph;
      if (interactive) return button("piece-"+i, content, attrs+' data-piece="'+i+'" aria-pressed="'+selected+'"', "carry-piece");
      return '<span class="carry-cell" role="img"'+attrs+'>'+
        (marked ? '<span class="remain-ring">'+content+'</span>' : content)+'</span>';
    });
    return '<div class="remain-board carry-grid carry-frame'+(kind === "take" ? " remain-take" : "")+
      '" role="group" aria-label="'+thing+'の え">'+pieces.join("")+'</div>';
  }

  function updateMarks() {
    const taking = phase() === "take";
    const active = taking ? state.taken : state.marks;
    const pieces = [...panel.querySelectorAll("[data-piece]")];
    const canGuide = state.open && state.hint === 3 && (!taking || state.taken.length < row()?.[1]);
    const guide = canGuide && pieces.find(piece => !piece.hasAttribute("data-gone") && !active.includes(Number(piece.dataset.piece)));
    for (const piece of pieces) {
      const i = Number(piece.dataset.piece);
      piece.setAttribute("aria-pressed", String(active.includes(i)));
      piece.toggleAttribute("data-guide", piece === guide);
      if (!taking) piece.firstElementChild.classList.toggle("remain-ring", active.includes(i));
    }
  }

  function help(problem, kind) {
    if (!state.open) return "";
    const noRest = kind === "mark" && problem[0] === problem[1];
    let clue = state.hint === 1 && state.issue && state.issue !== "blank" ? feedback[state.issue] : clues[kind][state.hint-1];
    if (state.hint === 3 && noRest) clue = "×でない ものを さがそう。ひとつも なければ、そのまま たしかめよう。";
    if (state.hint === 3 && kind === "take" && state.taken.length >= problem[1]) clue = "えらんだ かずと、おはなしの とった かずを くらべよう。";
    if (state.hint === 3 && kind === "mark" && state.marks.length && !noRest) clue = "○に ×が まじって いないか みよう。まだ ある ものに ○を つけよう。";
    if (state.hint === 4) {
      return '<div id="remain-help" class="carry-help" tabindex="-1"><p>べつの れい。'+example[2]+'</p>'+
        board(example, "example", [0], [1,2])+'<p>×は 1こ。○の 2こが のこり。3 − 1 ＝ 2。</p></div>';
    }
    const hintBoard = state.hint === 3 && stageIndex === 2
      ? board(problem, "example", Array.from({ length: problem[1] }, (_, i) => i), []) : "";
    return '<div id="remain-help" class="carry-help" tabindex="-1"><p>'+clue+'</p>'+hintBoard+
      button("more", state.hint === 3 ? "べつの れい" : "つぎの ヒント")+'</div>';
  }

  function form(kind, unit) {
    const expression = kind === "equation";
    const symbols = expression ? [["−","−","ひく"], ["＋","＋","たす"], ["＝","＝","イコール"]] : [];
    const keys = [...[1,2,3,4,5,6,7,8,9,0].map(n => [n,n,n]), ...symbols];
    return '<form class="carry-answer"><label for="remain-value">'+(expression ? "しき" : "こたえ")+'</label>'+
      '<div class="remain-entry"><input id="remain-value" class="'+(expression ? "remain-expression" : "")+
      '" type="text" autocomplete="off" maxlength="32"'+(expression ? "" : ' inputmode="numeric"')+'>'+
      (expression ? "" : '<span aria-hidden="true">'+unit+'</span>')+'</div>'+
      button("keypad", state.keys ? "ボタンを とじる" : "すうじボタン", ' aria-expanded="'+state.keys+'"')+
      (state.keys ? '<div class="carry-keys" role="group" aria-label="すうじと きごう">'+keys.map(([value, label, name], i) =>
        button("key-"+i, label, ' data-key="'+value+'" aria-label="'+name+'"')).join("")+button("erase", "けす")+'</div>' : "")+
      '<button type="submit" class="primary" id="remain-check">たしかめる</button></form>';
  }

  function summary() {
    const levels = state.results.flat();
    const alone = levels.filter(level => level === 0).length;
    const next = stages[stageIndex+1];
    return '<h3 id="remain-prompt" tabindex="-1">れんしゅう おしまい</h3>'+
      '<p>ひとりで できた：'+alone+' / '+levels.length+'</p>'+
      '<p>ヒントや やりなおし：'+(levels.length-alone)+'</p>'+
      '<a class="back-link" href="#remain/'+(next ? stageIndex+2 : 2)+'">'+(next?.title || "えで もういちど")+'</a>'+
      '<div class="carry-actions">'+button("restart","はじめから")+'</div>';
  }

  function render(focus) {
    const problem = row();
    const kind = phase();
    let body = summary;
    if (problem) {
      const [start, taken, story, , unit] = problem;
      const picture = stageIndex < 2 ? board(problem, kind, state.taken, state.marks, state.open && state.hint === 3) : "";
      const action = kind === "take" || kind === "mark"
        ? '<div class="carry-actions">'+button("check", kind === "take" ? "えらんだ ぶんを とる" : "たしかめる", "", "primary")+'</div>'
        : kind ? form(kind, unit)
        : '<p class="carry-equation">'+(stageIndex === 0 ? start-taken+unit : start+" − "+taken+" ＝ "+(start-taken))+'</p>'+
          button("next", state.results.length+1 === stage.rows.length ? "きろくを みる" : "つぎの もんだい", "", "primary");
      body = () => '<small class="carry-progress">'+(state.results.length+1)+' / '+stage.rows.length+' もん</small>'+
        '<p class="remain-story">'+story.replace("。", "。<br>")+'</p><h3 class="carry-prompt" id="remain-prompt" tabindex="-1">'+
        (prompts[kind] || "できたね。")+'</h3>'+picture+action+
        '<p id="remain-status" class="carry-status" role="status">'+(feedback[state.issue] || "")+'</p>'+
        (kind && !stage.solo ? button("hint",state.open ? "ヒントを とじる" : "ヒント",' aria-expanded="'+state.open+'"')+help(problem,kind) : "");
    }
    panel.innerHTML = '<a class="back-link" href="#remain">れんしゅうを えらぶ</a>'+
      '<h2 id="stage-title" tabindex="-1">'+stage.title+'</h2>'+body();
    const input = panel.querySelector("#remain-value");
    if (input) input.value = state.value;
    updateMarks();
    if (focus) {
      const target = panel.querySelector("#"+focus) || panel.querySelector("#remain-prompt");
      target.focus({ preventScroll: true });
      if (focus !== "stage-title") target.scrollIntoView({ block: "nearest" });
    }
  }

  function issueFor(problem, kind) {
    const [start, taken] = problem;
    if (kind === "take") {
      if (state.taken.length === taken) return "";
      return state.taken.length < taken ? "short" : "extra";
    }
    if (kind === "mark") {
      if (state.marks.some(i => state.taken.includes(i))) return "crossed";
      return state.marks.length === start-taken ? "" : "missed";
    }
    return answerIssue(problem, kind, state.value);
  }

  function check() {
    const kind = phase();
    if (!kind || !row()) return;
    const issue = issueFor(row(), kind);
    if (issue) {
      state.issue = stage.solo && issue !== "blank" && issue !== "format" ? "retry" : issue;
      if (issue !== "blank") state.level = Math.max(1,state.level);
      say(feedback[state.issue]);
      save();
      const status = panel.querySelector("#remain-status");
      status.textContent = feedback[state.issue];
      if (state.open && state.hint === 1 && !stage.solo) panel.querySelector("#remain-help p").textContent = issue === "blank" ? clues[kind][0] : feedback[state.issue];
      return;
    }
    state.levels.push(state.level);
    Object.assign(state, { value: "", hint: 0, level: 0, open: false, issue: "" });
    save();
    say(spoken());
    render(phase() ? "remain-prompt" : "remain-next");
  }

  function edit(value) {
    state.value = value.slice(0,32);
    state.issue = "";
    panel.querySelector("#remain-status").textContent = "";
    save();
  }

  function click(event) {
    const control = event.target.closest("button");
    if (!control || control.type === "submit") return;
    const action = control.id.slice(7);
    if (control.hasAttribute("data-piece")) {
      const key = phase() === "take" ? "taken" : "marks";
      const i = Number(control.dataset.piece);
      state[key] = state[key].includes(i) ? state[key].filter(n => n !== i) : [...state[key], i];
      updateMarks();
      edit(state.value);
      return;
    }
    if (control.hasAttribute("data-key") || action === "erase") {
      const input = panel.querySelector("#remain-value");
      const { selectionStart, selectionEnd } = input;
      const start = action === "erase" && selectionStart === selectionEnd ? Math.max(0,selectionStart-1) : selectionStart;
      const inserted = control.dataset.key || "";
      edit(input.value.slice(0,start)+inserted+input.value.slice(selectionEnd));
      input.value = state.value;
      input.setSelectionRange(start+inserted.length,start+inserted.length);
      return;
    }
    let focus = control.id;
    switch (action) {
      case "check": check(); return;
      case "keypad": state.keys = !state.keys; break;
      case "hint":
        state.open = !state.open;
        state.hint = Math.max(1,state.hint);
        state.level = Math.max(state.level,state.hint);
        if (state.open) focus = "remain-help";
        break;
      case "more":
        state.hint = Math.min(4,state.hint+1);
        state.level = Math.max(state.level,state.hint);
        focus = "remain-help";
        break;
      case "next":
        if (phase() || !row()) return;
        state = fresh([...state.results,state.levels],state.keys);
        focus = "remain-prompt";
        say(spoken());
        break;
      case "restart": state = fresh([],state.keys); focus = "stage-title"; say(spoken()); break;
      default: return;
    }
    save();
    render(focus);
  }

  function route(app, requested, speak, shouldFocus) {
    say = speak;
    app.innerHTML = '<section class="lesson-panel carry-lesson remain-lesson" aria-label="'+title+'"></section>';
    panel = app.firstElementChild;
    const saved = load();
    stage = null;
    if (requested === undefined) {
      panel.innerHTML = '<a class="back-link" href="#home">もくじへ</a><h2 id="stage-title" tabindex="-1">'+title+'</h2>'+
        '<ul class="group-menu">'+stages.map(({ title, rows }, i) =>
          '<li><a href="#remain/'+(i+1)+'">'+title+'</a> <small>'+(saved[i]?.results.length || 0)+' / '+rows.length+'もん</small></li>').join("")+'</ul>';
      if (shouldFocus) panel.querySelector("#stage-title").focus({ preventScroll: true });
      return null;
    }
    stageIndex = Math.max(0,Math.min(stages.length-1,requested));
    stage = LessonRuns.order(stages[stageIndex]);
    state = saved[stageIndex] || fresh();
    panel.addEventListener("click",click);
    const onInput = event => {
      if (event.target.id === "remain-value" && !event.isComposing) edit(event.target.value);
    };
    panel.addEventListener("input",onInput);
    panel.addEventListener("compositionend",onInput);
    panel.addEventListener("submit",event => { event.preventDefault(); check(); });
    render(shouldFocus ? "stage-title" : "");
    if (shouldFocus) say(spoken());
    return stageIndex;
  }

  return { route, spoken };
})();
