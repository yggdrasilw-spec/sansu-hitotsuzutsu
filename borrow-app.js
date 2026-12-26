"use strict";

const BorrowLesson = (() => {
  const { parts, numberIssue } = BorrowData;
  const prompts = {
    open: "どちらを ほどく？",
    take: "10の わくから ブロックを えらぼう。",
    rest: "わくに なんこ のこった？",
    carry: "のこった かずを、たしざんの □へ はこぼう。",
    join: "わくの のこりに、もとの ばらを あわせよう。",
    ones: "はじめの かずは、10と いくつ？",
    total: "のこりは ぜんぶで いくつ？",
  };
  const feedback = {
    blank: "こたえを いれよう。",
    source: "ばらだけでは たりないよ。もう ひとつの まとまりを みよう。",
    short: "ひく かずより すくないよ。もう すこし えらぼう。",
    extra: "ひく かずより おおいよ。おしなおすと しるしを けせるよ。",
    removed: "それは とった かず。わくに ある ほうを みよう。",
    combined: "もとの ばらは あとで たすよ。いまは 10から ひいた のこり。",
    rest: "10から ひいて、まだ ある ぶんを かぞえよう。",
    discard: "とった ぶんは もどさないよ。もとの ばらを みよう。",
    carryRemoved: "それは とった かず。わくに のこった かずを おそう。",
    ten: "10の たばが ひとつ。そとに ばらが なんこ あるかな。",
    split: "10と ばらを あわせると、はじめの かずだよ。",
    forgetOnes: "10から のこった ぶんに、もとの ばらも あわせよう。",
    forgetRest: "それは もとの ばら。10から のこった ぶんも あわせよう。",
    added: "ブロックを とる おはなしだよ。はじめの かずから ひこう。",
    total: "とった ぶんを のぞいて、のこった ぶんを かぞえよう。",
    solo: "もういちど かんがえてみよう。",
  };
  const hints = {
    open: ["たばと ばらを みくらべよう。", "ばらだけでは たりない ときは、たばを ばらに するよ。", "10の たばを おして、ばらに しよう。"],
    take: ["しきの ひく かずを みよう。", "ひく かずと おなじ かずだけ、10の わくから えらぶよ。", "わくの ひとつから はじめよう。えらんだ かずを しきと くらべてね。"],
    rest: ["わくの なかを みよう。", "×は とった ところ。ブロックの ある ところを かぞえるよ。", "のこっている ひとつから かぞえよう。"],
    carry: ["10から ひいた しきの こたえを みよう。", "×の かずは つかわないよ。わくに のこった かずを たすよ。", "「のこった」の かずを おそう。たしざんの □に はいるよ。"],
    join: ["のこった ブロックを みよう。", "10から のこった ぶんと、もとの ばらが あるよ。", "「もとの ばら」を おして、わくの となりへ。"],
    ones: ["はじめの かずを みよう。", "10の たばと、ばらに わけられるよ。", "10の つぎから、はじめの かずまで いくつ すすむかな。"],
    total: ["のこった ふたつの ぶんを みよう。", "10から のこった ぶんと、はじめから あった ばらを たすよ。", "10から のこった かずから、ばらの ぶんだけ ひとつずつ すすもう。"],
  };
  let panel, index, state, say, stroke, suppressClick, title, stages, storage, unit;
  const bridge = () => unit === "ten-bridge";
  const row = () => stages[index].rows[state.results.length];
  const phase = () => stages[index].phases[state.levels.length];
  const solo = () => index === stages.length - 1;
  const guided = () => state.hint === 3 && state.open;
  const takeCount = () => state.selected.length;
  const tile = '<span class="unit-glyph shape0" aria-hidden="true"></span>';
  const guide = visible => visible ? " data-guide" : "";
  const button = (id, label, attrs = "", style = "quiet-button") =>
    '<button type="button" id="borrow-'+id+'" class="'+style+'"'+attrs+'>'+label+'</button>';
  const fresh = (results = [], keypad = false) =>
    ({ results, keypad, levels: [], selected: [], value: "", hint: 0, level: 0, open: false, issue: "" });

  function load() {
    try { return JSON.parse(localStorage.getItem(storage)) || {}; } catch { return {}; }
  }

  function save() {
    try { localStorage.setItem(storage, JSON.stringify({ ...load(), [index]: state })); } catch {}
  }

  function instruction(kind) {
    if (!kind) return "できたね。";
    if (bridge() && !solo() && kind === "rest") return "×の ない ブロックを かぞえよう。";
    if (bridge() && solo()) return { rest: "10から ひいた こたえは？", carry: "たしざんの はじめの かずは？", total: "たしざんの こたえは？" }[kind];
    return solo() ? "こたえを いれよう。" : prompts[kind];
  }

  function spoken() {
    if (index === undefined) return title;
    if (!row()) return "この れんしゅうは おわったよ。";
    const { a, b } = parts(row());
    const kind = phase();
    return a+" ひく "+b+"。"+(kind === "take" ? b+"こ えらぼう。" : bridge() ? instruction(kind) : prompts[kind] || "できたね。");
  }

  const cell = (content = tile, attrs = "") => '<span class="carry-cell"'+attrs+'>'+content+'</span>';
  const pile = n => Array.from({ length: n }, () => cell(tile, ' role="img" aria-label="ばらの ブロック"')).join("");
  const frame = (cells, extra = "") => '<div class="carry-grid carry-frame'+extra+'">'+cells+'</div>';

  function board({ b, ones }, kind) {
    if (kind === "open") {
      return '<div class="carry-board">'+
        button("bundle", '<strong>10の たば</strong><span class="carry-grid carry-frame" aria-hidden="true">'+
          Array.from({ length: 10 }, () => cell()).join("")+'</span>',
          ' aria-label="10の たばを ほどく"'+guide(guided()), "quiet-button borrow-bundle")+
        '<div class="borrow-group carry-second">'+button("loose", "もとの ばら")+
          '<div class="carry-grid">'+pile(ones)+'</div></div></div>';
    }
    const removed = i => state.selected.includes(i);
    const first = Array.from({ length: 10 }, (_, i) => i).find(i => !removed(i));
    const cells = Array.from({ length: 10 }, (_, i) => {
      if (kind === "take") {
        return button("piece-"+i, tile, ' data-piece="'+i+'" aria-label="'+(i+1)+'ばんめの ブロック" aria-pressed="'+removed(i)+'"'+
          guide(guided() && takeCount() < b && i === first), "carry-piece");
      }
      return removed(i)
        ? cell("×", ' data-cut role="img" aria-label="とった あと"')
        : cell(tile, ' role="img" aria-label="わくの ブロック"'+guide(guided() && kind === "rest" && i === first));
    }).join("");
    const joined = !kind || kind === "total";
    const original = '<div class="carry-grid">'+pile(ones)+'</div>';
    return '<div class="carry-board"><div class="borrow-group">'+
      '<h4>'+(joined ? "のこった ブロック" : "10を ほどいた わく")+'</h4>'+
      (joined ? '<div class="borrow-joined">'+frame(cells)+
        '<div class="carry-beside carry-second" aria-label="あわせた ばら">'+pile(ones)+'</div></div>' : frame(cells))+'</div>'+
      (joined ? '' : '<div class="borrow-group carry-second">'+
        (kind === "join" ? button("join", "もとの ばらを はこぶ", guide(guided())) : '<h4>もとの ばら</h4>')+original+'</div>')+
      '</div>'+
      (kind === "join" ? button("discard", "とった ぶんを もどす") : "");
  }

  function bridgeBoard(q, kind) {
    const cells = Array.from({ length: 10 }, (_, i) => i < q.b
      ? cell("×", ' data-cut role="img" aria-label="とった あと"')
      : cell(tile, ' role="img" aria-label="のこった ブロック"'+guide(guided() && kind === "rest" && i === q.b))).join("");
    return '<div class="carry-board"><div class="borrow-group"><h4>10の わく</h4>'+frame(cells)+'</div>'+
      '<div class="borrow-group carry-second"><h4>はじめから あった ばら</h4><div class="carry-grid">'+pile(q.ones)+'</div></div></div>'+
      (kind === "carry" ? '<div class="carry-actions">'+
        button("carry-rest", "のこった "+q.rest, guide(guided()), "primary")+
        button("carry-cut", "とった "+q.b)+'</div>' : "");
  }

  function equation(q, kind) {
    const { a, b, ones, rest, total } = q;
    const main = '<div class="carry-equation">'+a+' − '+b+' ＝ '+(kind ? '？' : total)+'</div>';
    if (bridge()) {
      const first = kind === "rest" ? "□" : rest;
      const carried = kind === "rest" || kind === "carry" ? "□" : rest;
      return main+'<p class="borrow-equation-line">10 − '+b+' ＝ '+first+'</p>'+
        (kind === "rest" ? "" : '<p class="borrow-equation-line">'+carried+' ＋ '+ones+' ＝ '+(kind ? "□" : total)+'</p>');
    }
    if (solo()) return main;
    if (kind === "open") return main;
    if (kind === "take") return main+'<p class="borrow-equation-line">'+b+'こ とる</p>';
    const split = '<p class="borrow-equation-line">'+a+' ＝ 10 ＋ '+(kind === "ones" ? '□' : ones)+'</p>';
    if (kind === "ones") return main+split;
    const subtract = '<p class="borrow-equation-line">10 − '+b+' ＝ '+(kind === "rest" ? '□' : rest)+'</p>';
    if (kind === "rest" || kind === "join") return main+(index === 2 ? split : '')+subtract;
    return main+(index === 2 ? split : '')+subtract+
      '<p class="borrow-equation-line">'+rest+' ＋ '+ones+' ＝ '+(kind ? '□' : total)+'</p>';
  }

  function model() {
    const cells = Array.from({ length: 10 }, (_, i) => i < 9 ? cell("×", ' data-cut') : cell()).join("");
    return '<p>べつの れい。14 − 9。</p>'+
      '<div class="borrow-model" role="img" aria-label="10から9こ とって 1こ。もとの ばらは4こ">'+
      frame(cells)+'<div class="carry-beside carry-second">'+pile(4)+'</div></div>'+
      '<p>10 − 9 ＝ 1。もとの 4こも あわせると、1 ＋ 4 ＝ 5。</p>';
  }

  function help(kind, q) {
    if (!state.open) return "";
    let clue = state.hint === 1 && state.issue && state.issue !== "blank" ? feedback[state.issue] : hints[kind][state.hint-1];
    if (bridge() && kind === "rest" && state.hint === 3) clue = "わくの はじめの ブロックから かぞえよう。×は とばすよ。";
    if (state.hint === 3 && kind === "rest" && index === 2) clue = "10から ひく かずの ぶんだけ、ひとつずつ もどってみよう。";
    if (state.hint === 3 && kind === "take" && takeCount() >= q.b) clue = "えらんだ かずと、しきの ひく かずを くらべよう。";
    return '<div id="borrow-help" class="carry-help" tabindex="-1">'+
      (state.hint === 4 ? model() : '<p>'+clue+'</p>')+
      (state.hint < 4 ? button("more", state.hint === 3 ? "べつの れい" : "つぎの ヒント") : '')+'</div>';
  }

  function numberForm(q, kind) {
    const choices = !bridge() && index === 0 && kind === "rest";
    const options = [...new Set([q.rest, q.b, q.total])].sort((a, b) => a - b);
    const entry = choices ?
      '<div class="carry-choices" role="group" aria-label="こたえ">'+options.map(n =>
        button("choice-"+n, n, ' data-choice="'+n+'" aria-pressed="'+(state.value === String(n))+'"')).join("")+'</div>' :
      '<label for="borrow-value">こたえ</label><input id="borrow-value" type="text" inputmode="numeric" autocomplete="off" value="'+state.value+'">'+
      button("keypad", state.keypad ? "すうじボタンを とじる" : "すうじボタン", ' aria-expanded="'+state.keypad+'"')+
      (state.keypad ? '<div class="carry-keys" role="group" aria-label="すうじボタン">'+
        [1,2,3,4,5,6,7,8,9,0].map(n => button("digit-"+n, n, ' data-digit="'+n+'"')).join("")+button("erase", "けす")+'</div>' : "");
    return '<form class="carry-answer">'+entry+'<button type="submit" id="borrow-check" class="primary">たしかめる</button></form>';
  }

  function summary() {
    const levels = state.results.flat();
    const alone = levels.filter(level => level === 0).length;
    const next = stages[index+1];
    return '<h3 id="borrow-prompt" tabindex="-1">れんしゅう おしまい</h3><p>ひとりで できた：'+alone+' / '+levels.length+'</p>'+
      '<p>ヒントや やりなおし：'+(levels.length-alone)+'</p>'+
      (next ? '<a class="back-link" href="#'+unit+'/'+(index+2)+'">'+next.title+'</a>' :
        '<a class="back-link" href="#'+unit+'/'+(bridge() ? 1 : 2)+'">ブロックで もういちど</a>')+
      '<div class="carry-actions">'+button("restart", "はじめから")+'</div>';
  }

  function render(focus) {
    let work = summary;
    if (row()) {
      const q = parts(row());
      const kind = phase();
      const taking = kind === "take";
      const action = taking ?
        '<p id="borrow-selection" aria-live="polite">'+takeCount()+'こ えらんだ</p><div class="carry-actions">'+
        button("check", "えらんだ ぶんを とる", "", "primary")+
        button("undo", "えらびなおす", takeCount() ? "" : " disabled")+'</div>' :
        kind && !["open","join"].includes(kind) && !(bridge() && !solo() && kind === "carry") ? numberForm(q, kind) :
        !kind ? button("next", state.results.length+1 === stages[index].rows.length ? "きろくを みる" : "つぎの もんだい", "", "primary") : "";
      work = () => '<small class="carry-progress">'+(state.results.length+1)+' / '+stages[index].rows.length+' もん</small>'+
        equation(q, kind)+'<h3 id="borrow-prompt" class="carry-prompt" tabindex="-1">'+instruction(kind)+'</h3>'+
        (taking ? '<small>おすか、なぞって えらぶ。</small>' : "")+(bridge() ? (solo() ? "" : bridgeBoard(q, kind)) : (index < 2 ? board(q, kind) : ""))+action+
        '<p id="borrow-status" class="carry-status" role="status">'+(feedback[state.issue] || "")+'</p>'+
        (kind && !solo() ? button("hint", state.open ? "ヒントを とじる" : "ヒント", ' aria-expanded="'+state.open+'"')+help(kind, q) : "");
    }
    panel.innerHTML = '<a class="back-link" href="#'+unit+'">れんしゅうを えらぶ</a>'+
      '<h2 id="stage-title" tabindex="-1">'+stages[index].title+'</h2>'+work();
    if (focus) {
      const target = panel.querySelector("#"+focus) || panel.querySelector("#borrow-prompt");
      target.focus({ preventScroll: true });
      if (focus !== "stage-title") target.scrollIntoView({ block: "nearest" });
    }
  }

  function advance() {
    state.levels.push(state.level);
    Object.assign(state, { value: "", hint: 0, level: 0, open: false, issue: "" });
    say(spoken());
    return phase() ? "borrow-prompt" : "borrow-next";
  }

  function fail(issue, focus) {
    state.issue = solo() && issue !== "blank" ? "solo" : issue;
    if (issue !== "blank") state.level = Math.max(1, state.level);
    return focus;
  }

  function check() {
    const q = parts(row());
    const kind = phase();
    const issue = kind === "take" ? (takeCount() === q.b ? "" : takeCount() < q.b ? "short" : "extra") :
      numberIssue(q, kind, state.value);
    return issue ? fail(issue, "borrow-check") : advance();
  }

  function input(event) {
    if (event.target.id !== "borrow-value" || event.isComposing) return;
    state.value = event.target.value.normalize("NFKC").replace(/[^0-9]/g, "").slice(0, 2);
    event.target.value = state.value;
    state.issue = "";
    panel.querySelector("#borrow-status").textContent = "";
    save();
  }

  function click(event) {
    const control = event.target.closest("button");
    if (!control || (event.detail && suppressClick)) return;
    let focus = control.id;
    const action = control.id.slice(7);
    if (control.hasAttribute("data-piece")) {
      const i = Number(control.dataset.piece);
      state.selected = state.selected.includes(i) ? state.selected.filter(n => n !== i) : [...state.selected, i];
      state.issue = "";
    } else if (control.hasAttribute("data-choice")) {
      state.value = control.dataset.choice;
      state.issue = "";
    } else if (control.hasAttribute("data-digit") || action === "erase") {
      state.value = action === "erase" ? state.value.slice(0,-1) : (state.value+control.dataset.digit).slice(0,2);
      state.issue = "";
    } else {
      switch (action) {
        case "carry-rest":
        case "bundle":
        case "join": focus = advance(); break;
        case "loose": focus = fail("source", focus); break;
        case "carry-cut": focus = fail("carryRemoved", focus); break;
        case "discard": focus = fail("discard", focus); break;
        case "undo": state.selected = []; state.issue = ""; focus = "borrow-piece-0"; break;
        case "keypad": state.keypad = !state.keypad; break;
        case "check":
          if (control.type === "submit") return;
          focus = check();
          break;
        case "hint":
          state.open = !state.open;
          state.hint = Math.max(1,state.hint);
          state.level = Math.max(state.hint,state.level);
          if (state.open) focus = "borrow-help";
          break;
        case "more":
          state.hint = Math.min(4,state.hint+1);
          state.level = Math.max(state.hint,state.level);
          focus = "borrow-help";
          break;
        case "next":
          state = fresh([...state.results, state.levels], state.keypad);
          focus = "borrow-prompt";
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
      suppressClick = false;
      const target = event.target.closest("[data-piece]");
      if (!target || phase() !== "take") return;
      stroke = { id: event.pointerId, target, pieces: new Set() };
      if (event.isTrusted) target.setPointerCapture(event.pointerId);
      return;
    }
    if (!stroke || event.pointerId !== stroke.id) return;
    const piece = document.elementFromPoint(event.clientX, event.clientY)?.closest("[data-piece]");
    if (event.type === "pointermove") {
      if (!piece || !panel.contains(piece) || (piece === stroke.target && !stroke.pieces.size)) return;
      for (const cell of [stroke.target, piece]) {
        stroke.pieces.add(Number(cell.dataset.piece));
        cell.setAttribute("aria-pressed", "true");
      }
      panel.querySelector("#borrow-selection").textContent = new Set([...state.selected, ...stroke.pieces]).size+"こ えらんだ";
      return;
    }
    const { pieces, target } = stroke;
    stroke = null;
    if (!pieces.size) {
      if (event.type === "pointerup" && event.pointerType === "touch" && piece === target) {
        suppressClick = true;
        target.click();
      }
      return;
    }
    suppressClick = true;
    if (event.type === "pointerup") {
      state.selected = [...new Set([...state.selected, ...pieces])];
      state.issue = "";
      save();
    }
    render(target.id);
  }

  function route(app, stageIndex, speak, shouldFocus, routeUnit = "borrow") {
    unit = routeUnit;
    ({title, stages} = bridge() ? BorrowData.bridge : BorrowData);
    storage = "sansu-hitotsuzutsu-"+unit+"-v1";
    index = stageIndex;
    say = speak;
    stroke = null;
    suppressClick = false;
    app.innerHTML = '<section class="lesson-panel carry-lesson borrow-lesson" aria-label="'+title+'"></section>';
    panel = app.firstElementChild;
    const prior = load();
    if (index === undefined) {
      panel.innerHTML = '<a class="back-link" href="#home">もくじへ</a><h2 id="stage-title" tabindex="-1">'+title+'</h2>'+
        '<ul class="group-menu">'+stages.map(({ title, rows }, i) =>
          '<li><a href="#'+unit+'/'+(i+1)+'">'+title+'</a> <small>'+(prior[i]?.results.length || 0)+' / '+rows.length+'もん</small></li>').join("")+'</ul>';
      if (shouldFocus) panel.querySelector("#stage-title").focus({ preventScroll: true });
      return null;
    }
    index = Math.max(0, Math.min(stages.length-1, index));
    state = prior[index] || fresh();
    panel.addEventListener("click", click);
    for (const type of ["pointerdown","pointermove","pointerup","pointercancel"]) panel.addEventListener(type, pointer);
    panel.addEventListener("input", input);
    panel.addEventListener("compositionend", input);
    panel.addEventListener("submit", event => {
      event.preventDefault();
      if (!phase()) return;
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
