"use strict";

const CarryLesson = (() => {
  const { title, stages, parts, numberIssue } = CarryData;
  const storage = "sansu-hitotsuzutsu-carry-v1";
  const examples = [[9,2],[6,6],[8,6]];
  const prompts = {
    gap: "10まで あと いくつ？",
    select: "あきの ぶんを えらぼう。",
    ring: "わくが いっぱい。10こを ひとまとまりに しよう。",
    move: "のこりを 10の となりへ。",
    rest: "10に いれなかった ぶんは いくつ？",
    total: "あわせて いくつ？",
  };
  const feedback = {
    blank: "こたえを いれよう。",
    filled: "うまっている ところで なく、あいている ぶんを かぞえよう。",
    gap: "さいしょの かずに いくつ たすと 10に なるかな。",
    short: "えらんだ ぶんでは、あきが のこるよ。",
    extra: "えらんだ ぶんが、あきより おおいよ。",
    left: "まだ はこんでいない ブロックが あるよ。",
    taken: "それは 10に いれた ぶん。のこった ぶんを みよう。",
    allB: "うしろの かずから、10に いれた ぶんを のぞこう。",
    rest: "10に いれた ぶんと のこりで、うしろの かずに なるよ。",
    onesOnly: "それは のこりの かず。まとまりの 10も あわせよう。",
    tenOnly: "10に、のこりの ブロックも たそう。",
    total: "10と のこりを、もういちど あわせよう。",
    solo: "もういちど たしかめよう。",
  };
  const hints = {
    gap: ["さいしょの かずを みよう。", "さいしょの かずと あきで 10に なるよ。", "1つめの あきから かぞえよう。"],
    select: ["10の わくの あきを みよう。", "あき 1つに ブロック 1こを いれるよ。", "てんせんから あきを かぞえて、おなじ かずだけ えらぼう。"],
    ring: ["わくの なかだけ みよう。", "わくが ぜんぶ うまると 10こだよ。", "『10を ひとまとまりに』を おそう。"],
    move: ["まだ みぎの はこに ある ブロックを みよう。", "わくの 10こを そのままにして、のこりだけ となりに おくよ。", "てんせんの ブロックから おして はこぼう。"],
    rest: ["うしろの かずを ふたつに わけたよ。", "10に いれた ぶんと のこりを あわせると、もとの かずだよ。", "10に いれた ぶんを とって、のこりを かぞえよう。"],
    total: ["10と、のこりの ふたつを みよう。", "わくの なかの まとまりは 10こだよ。のこりも いっしょに かぞえるよ。", "10から はじめて、のこりを ひとつずつ たそう。"],
  };
  let panel, index, state, say, stroke, swallowClick, connectFrame, single, rehearsal;
  const current = () => stages[index];
  const row = () => current().rows[state.results.length];
  const phase = () => current().phases[state.levels.length];
  const solo = () => index === stages.length - 1;
  const boardShown = () => index < 2;
  const warmup = () => state.warmup !== undefined;
  const choice = () => index === 0 && phase() === "gap";
  const showGuide = () => state.open && state.level === 3;
  const guide = value => value ? " data-guide" : "";
  const pressed = value => ' aria-pressed="'+Boolean(value)+'"';
  const tile = '<span class="unit-glyph shape0" aria-hidden="true"></span>';
  const button = (id, label, options = "", style = "quiet-button") =>
    '<button type="button" id="carry-'+id+'" class="'+style+'"'+options+'>'+label+'</button>';

  function fresh(results = [], keypad = false) {
    return { results, keypad, levels: [], selected: [], moved: [], value: "", level: 0, open: false, issue: "" };
  }

  function load() {
    try { return JSON.parse(LessonRuns.storage.getItem(storage)) || {}; } catch { return {}; }
  }

  function save() {
    try { LessonRuns.storage.setItem(storage, JSON.stringify({ ...load(), [index]: state })); } catch {}
  }

  function warmupPrompt() {
    if (!connectFrame) {
      const q = parts(examples[index]);
      if (state.warmup < q.gap) return "あきに ブロックを 1こ いれよう。";
      if (state.warmup === q.gap) return "わくが いっぱい。10を ひとまとまりに しよう。";
      if (state.warmup === q.gap+1) return "のこりだけを 10の となりへ はこぼう。";
      return "10と のこり "+q.rest+"こで、"+q.total+"こ。";
    }
    if (index === 2) return state.warmup ? "10に いれた 2こ と、のこりの 4こ。" : "8の あきに、6こから 2こ いれよう。";
    return state.warmup === 0 ? "てんせんの ブロックを おして、あきに いれよう。" :
      "10の わくが うまったね。となりに ブロックが のこったよ。";
  }

  function spoken() {
    if (index === undefined) return title;
    if (warmup()) return warmupPrompt();
    if (!row()) return "この れんしゅうは おわったよ。";
    const { a, b } = parts(row());
    return a+" たす "+b+"。"+(prompts[phase()] || "できたね。");
  }

  function frame(a, filled, ring, pending = 0) {
    const cells = Array.from({ length: 10 }, (_, i) => {
      if (i < a) return '<span class="carry-cell">'+tile+'</span>';
      if (i < filled) return '<span class="carry-cell carry-second">'+tile+'</span>';
      return '<span class="carry-cell" data-empty'+(i < filled+pending ? ' data-preview' : '')+
        guide(showGuide() && i === a)+'></span>';
    }).join("");
    return '<div role="img" aria-label="10の わく。'+filled+'こ。あき '+(10-filled)+'こ'+
      (pending ? '。えらんだ ぶんを かさねて ひょうじ' : '')+'" class="carry-grid carry-frame"'+
      (ring ? ' data-ring' : '')+'>'+cells+'</div>';
  }

  function nativeWarmup(focus) {
    const {a,b,gap,rest,total} = parts(examples[index]);
    const step = state.warmup;
    const grouped = step > gap;
    const complete = step > gap+1;
    const taken = Math.min(step,gap);
    const pile = n => ('<span class="carry-cell" aria-hidden="true">'+tile+'</span>').repeat(n);
    const diagram = complete && index === 2 ? BridgeHint.carryModel(parts(examples[index])) : "";
    const titleLine = complete ? diagram+'<p class="carry-model-equation">'+b+'を '+gap+'と '+rest+'に わけたよ。</p>'+
      '<p class="carry-model-equation">'+a+' ＋ '+gap+' ＝ 10。10 ＋ '+rest+' ＝ '+total+'。</p>' : "";
    let action;
    if (complete) action = button("begin","れんしゅうへ","","primary");
    else if (step === gap) action = button("model-ring","10を ひとまとまりに","","primary");
    else if (grouped) action = button("model-move","のこりを 10の となりへ","","primary");
    else action = "";
    panel.innerHTML = '<a class="back-link" href="#carry">れんしゅうを えらぶ</a><h2 id="stage-title" tabindex="-1">'+
      current().title+'</h2><small>べつの みほん</small><h3 id="carry-prompt" class="carry-prompt" tabindex="-1">'+warmupPrompt()+'</h3>'+
      '<p class="carry-equation">'+a+' ＋ '+b+'</p><div class="carry-board carry-preview carry-native-model"><div class="carry-tray">'+
      '<strong>'+(grouped ? "10の まとまり" : "10の わく")+'</strong>'+frame(a,a+taken,grouped)+
      (complete ? '<strong>10の となり</strong><div class="carry-beside carry-second" aria-label="はこんだ ブロック">'+pile(rest)+'</div>' : "")+
      '</div>'+(complete ? "" : '<div class="carry-tray"><strong>あとからの ブロック</strong><div class="carry-grid carry-second">'+
      (step < gap ? button("try",tile,' aria-label="ブロックを ひとつ いれる" data-guide',"carry-piece") : "")+
      pile(b-taken-Number(step < gap))+'</div></div>')+'</div>'+titleLine+action;
    if (focus) panel.querySelector("#"+focus)?.focus();
  }

  function renderWarmup(focus) {
    if (!connectFrame) return nativeWarmup(focus);
    const tried = state.warmup >= 1;
    if (index === 2) {
      const pile = n => '<div class="carry-grid carry-second">'+('<span class="carry-cell">'+tile+'</span>').repeat(n)+'</div>';
      panel.innerHTML = '<a class="back-link" href="#carry">れんしゅうを えらぶ</a><h2 id="stage-title" tabindex="-1">'+
        current().title+'</h2><small>べつの みほん</small><h3 id="carry-prompt" tabindex="-1">'+warmupPrompt()+'</h3>'+
        '<div class="carry-board">'+frame(8,tried ? 10 : 8,tried)+pile(tried ? 4 : 6)+'</div>'+
        (tried ? BridgeHint.carryModel(parts([8, 6]))+'<p>8 ＋ 2 ＝ 10、10 ＋ 4 ＝ 14。</p>'+button("begin","れんしゅうへ","","primary") :
          button("try","あきに 2こ いれる"," data-guide"));
      if (focus) panel.querySelector("#"+focus)?.focus();
      return;
    }
    panel.innerHTML = '<a class="back-link" href="#carry">れんしゅうを えらぶ</a>'+
      '<h2 id="stage-title" tabindex="-1">'+current().title+'</h2>'+
      '<h3 id="carry-prompt" class="carry-prompt" tabindex="-1">'+warmupPrompt()+'</h3><p>おためし</p>'+
      '<div class="carry-board carry-preview"><div>'+frame(9,tried ? 10 : 9,tried)+'</div>'+
      '<div class="carry-grid carry-second">'+
        (tried ? "" : button("try", tile, ' aria-label="ブロックを ひとつ いれる" data-guide', "carry-piece"))+
        '<span class="carry-cell" role="img" aria-label="のこりの ブロック">'+tile+'</span></div></div>'+
      (tried ? button("begin", "れんしゅうへ", "", "primary") : "");
    if (focus) panel.querySelector("#"+focus)?.focus();
  }

  function board(q, kind) {
    const { a, b } = q;
    const hasTransfer = state.levels.length > current().phases.indexOf("select");
    const ring = state.levels.length > current().phases.indexOf("ring");
    const available = Array.from({ length: b }, (_, i) => i);
    const selectable = kind === "select" || kind === "move";
    const movedIntoFrame = i => hasTransfer && state.selected.includes(i);
    const firstRemaining = available.find(i => !movedIntoFrame(i) && !state.moved.includes(i));
    const pieces = available.map(i => {
      if (movedIntoFrame(i) || state.moved.includes(i)) {
        return '<span class="carry-cell" data-moved aria-hidden="true">✓</span>';
      }
      if (!selectable) return '<span class="carry-cell" aria-hidden="true">'+tile+'</span>';
      return button("piece-"+i, tile, ' data-piece="'+i+'" aria-label="'+(i+1)+'ばんめの ブロック"'+
        (kind === "select" ? pressed(state.selected.includes(i)) : "")+
        guide(showGuide() && kind === "move" && i === firstRemaining), "carry-piece");
    }).join("");
    const preview = !connectFrame && kind === "select" && state.open && state.level >= 2 ?
      Math.min(state.selected.length,q.gap) : 0;
    const beside = state.moved.map(() => '<span class="carry-cell" aria-hidden="true">'+tile+'</span>').join("");
    return '<div class="carry-board"><div class="carry-tray"><strong>'+(ring ? '10の まとまり' : '10の わく')+'</strong>'+
      frame(a, hasTransfer ? 10 : a, ring, preview)+
      (preview ? '<small>てんせんは、えらんだ ぶんが はいる ところ。</small>' : "")+
      (ring ? '<strong>10の となり</strong><div class="carry-beside carry-second" role="img" aria-label="はこんだ ブロック '+state.moved.length+'こ"'+guide(showGuide() && kind === "total")+'>'+beside+'</div>' : '')+
      '</div>'+(kind && kind !== "rest" && kind !== "total" ?
        '<div class="carry-tray"><strong>あとからの ブロック</strong><div class="carry-grid carry-second">'+pieces+'</div></div>' :
        '')+'</div>';
  }

  function equation({ a, b, gap, rest, total }, kind) {
    const base = '<div class="carry-equation">'+a+' ＋ '+b+' ＝ '+(kind ? '？' : total)+'</div>';
    if (connectFrame && index < 2 && ["ring","move","rest","total",undefined].includes(kind)) {
      const tail = !kind || kind==="total" ? rest : "□";
      return '<div class="carry-equation">'+a+' ＋ '+b+' ＝ 10 ＋ '+tail+'</div>'+
        '<small>'+a+' に '+gap+'こ いれて 10。'+b+'この うち のこりは '+tail+'こ。</small>'+
        (!kind ? '<p>10 ＋ '+rest+' ＝ '+total+'</p>' : "");
    }
    if (index !== 2) return base;
    if (kind === "gap") return base+'<p data-read-question>'+a+' ＋ □ ＝ 10</p>';
    if (kind === "rest") return base+'<p>'+b+' を '+gap+' と □ に わける</p>';
    return base+'<p>'+b+' を '+gap+' と '+rest+' に わける。10 ＋ '+rest+' ＝ '+(kind ? '？' : total)+'</p>';
  }

  function help(q, kind) {
    if (!state.open) return "";
    let clue = hints[kind][state.level-1];
    if (state.level === 1 && state.issue && !["blank","solo"].includes(state.issue)) clue = feedback[state.issue];
    if (state.level === 3 && kind === "gap" && !boardShown()) clue = q.a+"から 1つずつ ふやして、10まで なんかいか かぞえよう。";
    if (state.level === 3 && kind === "rest") clue = q.b+"から、10に いれた "+q.gap+"を とってみよう。";
    const filled = state.level === 3 && kind !== "gap";
    const dots = n => '<div class="carry-grid carry-second" role="img" aria-label="ばらの ブロック">'+
      Array.from({length:n},()=>'<span class="carry-cell">'+tile+'</span>').join("")+'</div>';
    const diagram = state.level === 2 && !boardShown() ? BridgeHint.carryClue(q, kind) : "";
    const aid = diagram || (boardShown() ? "" : '<div class="carry-board">'+frame(q.a,filled ? 10 : q.a,filled)+
      dots(filled ? q.rest : q.b)+'</div>');
    return '<div id="carry-help" class="carry-help" tabindex="-1">'+
      (state.level === 4 ? BridgeHint.example("carry", q, kind, state.exampleStep || 0, Boolean(state.alternateExample), button) : '<p>'+clue+'</p>'+aid)+
      (state.level < 4 ? button("more", state.level === 3 ? "べつの れい" : "つぎの ヒント") : "")+'</div>';
  }

  function answer(q) {
    const options = [...new Set([q.gap, q.a, q.gap+1])].sort((a, b) => a-b);
    const values = choice() ?
      '<div class="carry-choices" role="group" aria-label="こたえ">'+options.map(n =>
        button("choice-"+n, n, ' data-choice="'+n+'"'+pressed(state.value === String(n)))).join("")+'</div>' :
      '<label for="carry-value">こたえ</label><input id="carry-value" type="text" inputmode="numeric" autocomplete="off" value="'+state.value+'">'+
      button("keypad", state.keypad ? "すうじボタンを とじる" : "すうじボタン", ' aria-expanded="'+state.keypad+'"')+
      (state.keypad ? '<div class="carry-keys" role="group" aria-label="すうじボタン">'+
        [1,2,3,4,5,6,7,8,9,0].map(n => button("digit-"+n, n, ' data-digit="'+n+'"')).join("")+
        button("erase", "けす")+'</div>' : '');
    return '<form class="carry-answer">'+values+'<button type="submit" id="carry-check" class="primary">たしかめる</button></form>';
  }

  function summary() {
    const all = state.results.flat();
    const alone = all.filter(level => level === 0).length;
    const next = stages[index+1];
    return '<h3 id="carry-prompt" tabindex="-1">れんしゅう おしまい</h3><p>ひとりで できた：'+alone+' / '+all.length+'</p>'+
      '<p>ヒントや やりなおし：'+(all.length-alone)+'</p>'+
      (next ? '<a class="back-link" href="#carry/'+(index+2)+'">'+next.title+'</a>' :
        '<a class="back-link" href="#carry/2">ブロックで もういちど</a>')+
      '<div class="carry-actions">'+button("restart", "はじめから")+'</div>';
  }

  function render(focus) {
    if (warmup()) return renderWarmup(focus);
    const active = row();
    const kind = phase();
    let work = "";
    if (active) {
      const q = parts(active);
      const action = kind === "select" ? '<div class="carry-actions">'+button("check", "わくに いれる", "", "primary")+
        button("undo", "えらびなおす", state.selected.length ? "" : " disabled")+'</div>' :
        kind === "ring" ? button("check", "10を ひとまとまりに", guide(showGuide()), "primary") :
        kind === "move" ? '<div class="carry-actions">'+button("check", "はこべた", "", "primary")+
          button("undo", "ひとつ もどす", state.moved.length ? "" : " disabled")+'</div>' :
        kind ? answer(q) : button("next", state.results.length+1 < current().rows.length ? "つぎの もんだい" : "きろくを みる", "", "primary");
      work = '<small class="carry-progress">'+(state.results.length+1)+' / '+current().rows.length+' もん'+
        (connectFrame && index < 2 ? (!single && !state.results.length ? "　みほんと いっしょ" : state.level || state.levels.some(Boolean) ? "　てだすけ あり" : rehearsal ? "　おさらい" : "　じぶんで ためそう") : "")+'</small>'+
        equation(q, kind)+'<h3 id="carry-prompt" class="carry-prompt" tabindex="-1">'+(prompts[kind] || "できたね。")+'</h3>'+
        (kind === "select" ? '<small>おすか、なぞって えらぶ。</small>' : '')+
        (kind === "move" ? '<small>ブロックを おすと うごくよ。</small>' : '')+
        (connectFrame && kind === "ring" && !single && !state.results.length && !state.open ?
          '<figure class="carry-help carry-ring-example"><figcaption>みほん。9こに 1こ いれて、いっぱい。10こが ひとまとまり。</figcaption>'+frame(9,10,true)+'</figure>' : '')+
        (boardShown() ? board(q, kind) : '')+
        (kind === "select" ? '<p id="carry-selection" aria-live="polite">'+state.selected.length+'こ えらんだ</p>' : '')+
        action+'<p id="carry-status" class="carry-status" role="status">'+(feedback[state.issue] || "")+'</p>'+
        (kind ? button("hint", state.open ? "ヒントを とじる" : "ヒント", ' aria-expanded="'+state.open+'"')+
          help(q, kind) : '');
    }
    panel.innerHTML = '<a class="back-link" href="#carry">れんしゅうを えらぶ</a>'+
      '<h2 id="stage-title" tabindex="-1">'+current().title+'</h2>'+(active ? work : summary());
    if (focus) {
      const target = panel.querySelector("#"+focus) || panel.querySelector("#carry-prompt");
      target?.focus({ preventScroll: true });
      if (target && focus !== "stage-title") target.scrollIntoView({ block: "nearest" });
    }
  }

  function advance() {
    delete state.exampleStep;
    delete state.alternateExample;
    state.levels.push(connectFrame && phase()==="ring" && !single && !state.results.length ? Math.max(1,state.level) : state.level);
    Object.assign(state, { value: "", level: 0, open: false, issue: "" });
    say(spoken());
    return phase() ? "carry-prompt" : "carry-next";
  }

  function check() {
    const q = parts(row());
    const kind = phase();
    if (!kind) return "carry-next";
    let issue = "";
    if (kind === "select" && state.selected.length !== q.gap) issue = state.selected.length < q.gap ? "short" : "extra";
    if (kind === "move" && state.moved.length !== q.rest) issue = "left";
    if (["gap", "rest", "total"].includes(kind)) issue = numberIssue(q, kind, state.value);
    if (!issue) return advance();
    state.issue = solo() && issue !== "blank" ? "solo" : issue;
    if (issue !== "blank") state.level = Math.max(1, state.level);
    return "carry-check";
  }

  function input(event) {
    if (event.target.id !== "carry-value" || event.isComposing) return;
    state.value = event.target.value.normalize("NFKC").replace(/[^0-9]/g, "").slice(0, 2);
    if (state.value !== event.target.value) event.target.value = state.value;
    state.issue = "";
    panel.querySelector("#carry-status").textContent = "";
    save();
  }

  function click(event) {
    const control = event.target.closest("button");
    if (!control || (event.detail && swallowClick)) return;
    let focus = control.id;
    const action = control.id.slice(6);
    if (control.hasAttribute("data-piece")) {
      const n = Number(control.dataset.piece);
      if (phase() === "move") {
        state.moved.push(n);
        const next = Array.from(panel.querySelectorAll("[data-piece]")).find(piece => piece !== control);
        focus = next?.id || "carry-check";
      } else {
        state.selected = state.selected.includes(n) ? state.selected.filter(i => i !== n) : [...state.selected, n];
      }
      state.issue = "";
    } else if (control.hasAttribute("data-choice")) {
      state.value = control.dataset.choice;
      state.issue = "";
    } else if (control.hasAttribute("data-digit") || action === "erase") {
      state.value = action === "erase" ? state.value.slice(0, -1) : (state.value+control.dataset.digit).slice(0, 2);
      state.issue = "";
    } else {
      switch (action) {
        case "try":
          state.warmup = connectFrame ? 1 : state.warmup+1;
          focus = connectFrame ? "carry-begin" : state.warmup === parts(examples[index]).gap ? "carry-model-ring" : "carry-try";
          say(spoken());
          break;
        case "model-ring": state.warmup++; focus = "carry-model-move"; say(spoken()); break;
        case "model-move": state.warmup++; focus = "carry-begin"; say(spoken()); break;
        case "begin": delete state.warmup; focus = "carry-prompt"; say(spoken()); break;
        case "keypad": state.keypad = !state.keypad; break;
        case "undo":
          if (phase() === "select") state.selected = [];
          else state.moved.pop();
          state.issue = "";
          focus = panel.querySelector("[data-piece]")?.id || "carry-check";
          break;
        case "check":
          if (control.type === "submit") return;
          focus = check();
          break;
        case "hint":
          state.open = !state.open;
          state.level = Math.max(1, state.level);
          if (state.open) focus = "carry-help";
          break;
        case "more": state.level = Math.min(4, state.level+1); focus = "carry-help"; break;
        case "example-step":
          state.exampleStep = ((state.exampleStep || 0)+1)%4;
          break;
        case "example-method":
          state.alternateExample = !state.alternateExample;
          state.exampleStep = 0;
          break;
        case "next":
          state = fresh([...state.results, state.levels], state.keypad);
          focus = "carry-prompt";
          say(spoken());
          break;
        case "restart": state = fresh([], state.keypad); focus = "stage-title"; say(spoken()); break;
        default: return;
      }
    }
    save();
    render(focus);
  }

  function pointer(event) {
    if (event.type === "pointerdown") {
      if (!event.isPrimary || event.button !== 0) return;
      swallowClick = false;
      const target = event.target.closest("[data-piece]");
      if (phase() !== "select" || !target) return;
      stroke = { target, id: event.pointerId, pieces: new Set() };
      if (event.isTrusted) target.setPointerCapture(event.pointerId);
      return;
    }
    if (!stroke || event.pointerId !== stroke.id) return;
    const target = document.elementFromPoint(event.clientX, event.clientY)?.closest("[data-piece]");
    if (event.type === "pointermove") {
      if (!target || !panel.contains(target) || (target === stroke.target && !stroke.pieces.size)) return;
      for (const piece of [stroke.target, target]) {
        stroke.pieces.add(Number(piece.dataset.piece));
        piece.setAttribute("aria-pressed", "true");
      }
      panel.querySelector("#carry-selection").textContent = new Set([...state.selected, ...stroke.pieces]).size+"こ えらんだ";
      return;
    }
    const { pieces, target: start } = stroke;
    stroke = null;
    swallowClick = pieces.size > 0;
    if (!swallowClick) {
      if (event.type === "pointerup" && event.pointerType === "touch" && target === start) {
        swallowClick = true;
        start.click();
      }
      return;
    }
    if (event.type === "pointerup") {
      state.selected = [...new Set([...state.selected, ...pieces])];
      state.issue = "";
      save();
    }
    render("carry-prompt");
  }

  function route(app, stageIndex, speak, shouldFocus, connect = false, singlePractice = false, replay = false) {
    connectFrame = connect;
    single = singlePractice;
    rehearsal = replay;
    index = stageIndex;
    say = speak;
    stroke = null;
    swallowClick = false;
    app.innerHTML = '<section class="lesson-panel carry-lesson" aria-label="'+title+'"></section>';
    panel = app.firstElementChild;
    const prior = load();
    if (index === undefined) {
      panel.innerHTML = '<a class="back-link" href="#home">もくじへ</a><h2 id="stage-title" tabindex="-1">'+title+'</h2>'+
        '<ul class="group-menu">'+stages.map(({ title, rows }, i) =>
          '<li><a href="#carry/'+(i+1)+'">'+title+'</a> <small>'+(prior[i]?.results.length || 0)+' / '+rows.length+'もん</small></li>').join("")+'</ul>';
      if (shouldFocus) panel.querySelector("#stage-title").focus({ preventScroll: true });
      return null;
    }
    index = Math.max(0, Math.min(stages.length-1, index));
    state = prior[index] || fresh();
    if (!single && !LessonRuns.ordinal && !prior[index] && (connectFrame ? index === 0 || index === 2 : index < 3)) state.warmup = 0;
    panel.addEventListener("click", click);
    for (const type of ["pointerdown", "pointermove", "pointerup", "pointercancel"]) panel.addEventListener(type, pointer);
    panel.addEventListener("input", input);
    panel.addEventListener("compositionend", input);
    panel.addEventListener("submit", event => {
      event.preventDefault();
      const focus = check();
      save();
      render(focus);
    });
    render(shouldFocus ? "stage-title" : "");
    if (shouldFocus) say(spoken());
    return index;
  }

  return { route, spoken };
})();
