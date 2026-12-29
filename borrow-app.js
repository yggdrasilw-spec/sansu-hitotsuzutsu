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
    carry: ["うえの ひきざんの さいごを みよう。", "10から のこった かずが、たしざんの はじめの かずだよ。", "てんせんの □を おすと、うえの かずが うつるよ。"],
    join: ["のこった ブロックを みよう。", "10から のこった ぶんと、もとの ばらが あるよ。", "「もとの ばら」を おして、わくの となりへ。"],
    ones: ["はじめの かずを みよう。", "10の たばと、ばらに わけられるよ。", "10の つぎから、はじめの かずまで いくつ すすむかな。"],
    total: ["のこった ふたつの ぶんを みよう。", "10から のこった ぶんと、はじめから あった ばらを たすよ。", "10から のこった かずから、ばらの ぶんだけ ひとつずつ すすもう。"],
  };
  let panel, index, state, say, stroke, suppressClick, title, stages, storage, unit;
  const bridge = () => unit === "ten-bridge";
  const bridgeSample = parts([12, 8]);
  const warmup = () => state.warmup !== undefined;
  const row = () => stages[index].rows[state.results.length];
  const phase = () => stages[index].phases[state.levels.length];
  const solo = () => index === stages.length - 1;
  const guided = () => state.hint === 3 && state.open;
  const takeCount = () => state.selected.length;
  const firstCount = () => index === 0 && !state.results.length;
  const countTool = kind => kind === "rest" && !bridge() && index < 2 &&
    (state.counting || firstCount() || state.open && state.hint >= 2);
  const tile = '<span class="unit-glyph shape0" aria-hidden="true"></span>';
  const guide = visible => visible ? " data-guide" : "";
  const button = (id, label, attrs = "", style = "quiet-button") =>
    '<button type="button" id="borrow-'+id+'" class="'+style+'"'+attrs+'>'+label+'</button>';
  const fresh = (results = [], keypad = false) =>
    ({ results, keypad, levels: [], selected: [], countMarks: [], counting: false, value: "", hint: 0, level: 0, open: false, issue: "" });

  function load() {
    try { return JSON.parse(LessonRuns.storage.getItem(storage)) || {}; } catch { return {}; }
  }

  function save() {
    try { LessonRuns.storage.setItem(storage, JSON.stringify({ ...load(), [index]: state })); } catch {}
  }

  function instruction(kind) {
    if (!kind) return "できたね。";
    if (bridge() && !solo() && kind === "rest") return "×の ない ブロックを かぞえよう。";
    if (bridge() && solo()) return { rest: "10から ひいた こたえは？", carry: prompts.carry, total: "たしざんの こたえは？" }[kind];
    return solo() ? "こたえを いれよう。" : prompts[kind];
  }

  function spoken() {
    if (index === undefined) return title;
    if (warmup()) return warmupPrompt();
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
      if (removed(i)) return cell("×", ' data-cut role="img" aria-label="とった あと"');
      if (kind === "rest" && state.counting) {
        const marked = state.countMarks.includes(i);
        return button("count-"+i, tile+(marked ? '<b aria-hidden="true">✓</b>' : ""),
          ' data-count="'+i+'" aria-label="わくの '+(i+1)+'ばんめ。のこった ブロック" aria-pressed="'+marked+'"',
          "carry-piece borrow-count-cell");
      }
      return cell(tile, ' role="img" aria-label="わくの ブロック"'+guide(guided() && kind === "rest" && i === first));
    }).join("");
    const joined = !kind || kind === "total";
    const original = '<div class="carry-grid">'+pile(ones)+'</div>';
    return '<div class="carry-board"><div class="borrow-group">'+
      '<h4>'+(joined ? "のこった ブロック" : "10を ほどいた わく")+'</h4>'+
      (joined ? '<div class="borrow-joined">'+frame(cells)+
        '<div class="carry-beside carry-second" aria-label="あわせた ばら">'+pile(ones)+'</div></div>' : frame(cells))+
      (kind === "rest" ? '<small>×は とった あと。</small>' : "")+
      (countTool(kind) ? button("count-toggle",state.counting ? "しるしを けす" : "のこりに しるし",
        ' aria-pressed="'+state.counting+'"') : "")+'</div>'+
      (joined ? '' : '<div class="borrow-group carry-second">'+
        (kind === "join" ? button("join", "もとの ばらを はこぶ", guide(guided())) : '<h4>もとの ばら</h4>')+original+'</div>')+
      '</div>'+
      (kind === "join" ? button("discard", "とった ぶんを もどす") : "");
  }

  function bridgeBoard(q, kind, preview = false) {
    const first = preview ? q.b-1 : q.b;
    const cells = Array.from({ length: 10 }, (_, i) => {
      if (preview && i === first) return button("try-take", tile, ' aria-label="てんせんの ブロックを ひとつ とる" data-guide', "carry-piece");
      return i < first ? cell("×", ' data-cut role="img" aria-label="とった あと"') :
        cell(tile, ' role="img" aria-label="のこった ブロック"'+guide(!preview && guided() && kind === "rest" && i === first));
    }).join("");
    const next = kind === "rest" || preview ? "" :
      '<div class="borrow-group carry-second"><h4>もとの ばら</h4><div class="carry-grid">'+pile(q.ones)+'</div></div>';
    return '<div class="carry-board"><div class="borrow-group"><h4>10の わく</h4>'+frame(cells)+'</div>'+next+'</div>';
  }

  function bridgeSteps(q, kind, action) {
    const source = kind === "carry" ? '<strong class="bridge-source" id="borrow-remainder">'+q.rest+'</strong>' : kind === "rest" ? "□" : q.rest;
    const target = kind === "carry" ? button(action, "□", ' aria-label="上の のこりを、ここに うつす" aria-describedby="borrow-remainder"'+guide(guided() || warmup()), "bridge-target") : q.rest;
    return '<p class="borrow-equation-line">10 − '+q.b+' ＝ '+source+'</p>'+
      (kind === "rest" ? "" : '<p class="borrow-equation-line">'+target+' ＋ '+q.ones+' ＝ '+(kind ? "□" : q.total)+'</p>');
  }

  const joiningIntro = () => !bridge() && (index === 1 || index === 2);
  function warmupPrompt() {
    if (joiningIntro()) {
      if (state.warmup === 0) return index === 1 ? "10の わくの のこりと、もとの ばらを あわせよう。" :
        "13を 10と 3に わける。10から 5こ とろう。";
      return index === 1 ? "わくに 3こ、もとの ばらは 2こ。あわせると 5こ。" :
        "10から 5こ とると 5こ。はじめから あった 3こを たすと 8こ。";
    }
    if (bridge()) {
      return ["てんせんの ブロックを とろう。", "のこった かずを、したの □に うつそう。", "おなじ かずが はいったね。"][state.warmup];
    }
    if (state.warmup === 0) return "2こでは たりないね。10の たばを おそう。";
    if (state.warmup < 4) return "ほどいた 10から、てんせんの ブロックを とろう。";
    if (state.warmup === 4) return "×は とった あと。のこりに、そとの 2こを あわせよう。";
    return "わくの 7こと、もとの 2こを あわせると 9こ。";
  }

  function tryBorrow() {
    if (state.warmup === 0) {
      const bundle = '<strong>10の たば</strong><span class="ten early-tens-bundle" aria-hidden="true">'+
        '<i class="dot"></i>'.repeat(10)+'</span>';
      return button("try-open", bundle, ' data-guide aria-label="10の たばを ほどく"', "quiet-button borrow-bundle");
    }
    const removed = Math.min(3,state.warmup-1);
    const cells = Array.from({length:10},(_,i)=>{
      if (i < removed) return cell("×", ' data-cut role="img" aria-label="とった あと"');
      if (i === removed && removed < 3) {
        return button("try-remove",tile,' data-guide aria-label="'+(i+1)+'こめの ブロックを とる"', "carry-piece");
      }
      return cell();
    }).join("");
    return frame(cells);
  }

  function joinExample() {
    const tried = state.warmup === 1;
    const take = index === 1 ? 7 : 5;
    const ones = index === 1 ? 2 : 3;
    const remaining = 10-take;
    const cells = Array.from({length:10},(_,i)=>i < take && (index === 1 || tried) ?
      cell("×",' data-cut role="img" aria-label="とった あと"') : cell()).join("");
    const loose = '<div class="carry-grid carry-second" aria-label="もとの ばら">'+pile(ones)+'</div>';
    return '<p>べつの みほん</p><p class="borrow-equation-line">'+(10+ones)+' − '+take+'</p>'+
      '<div class="carry-board">'+(tried && index === 1 ? '<div class="borrow-joined">'+frame(cells)+loose+'</div>' :
        frame(cells)+'<div><strong>もとの ばら '+ones+'こ</strong>'+loose+'</div>')+'</div>'+
      (tried ? (index === 2 ? BridgeHint.borrowModel(parts([10+ones, take])) : '')+
        '<p>10 − '+take+' ＝ '+remaining+'。</p><p>'+remaining+' ＋ '+ones+' ＝ '+(remaining+ones)+'。</p>'+
        button("begin","れんしゅうへ","","primary") :
        button("try-join",index === 1 ? "ばらを わくの となりに はこぶ" : "10から 5こ とる"," data-guide"));
  }

  function renderWarmup(focus) {
    const step = state.warmup;
    const q = bridgeSample;
    panel.innerHTML = '<a class="back-link" href="#'+unit+'">れんしゅうを えらぶ</a>'+
      '<h2 id="stage-title" tabindex="-1">'+stages[index].title+'</h2>'+
      '<h3 id="borrow-prompt" class="carry-prompt" tabindex="-1">'+warmupPrompt()+'</h3>'+
      (joiningIntro() ? joinExample() : '<p>おためし</p>'+(bridge() ?
        '<div class="bridge-preview">'+bridgeBoard(q, step === 0 ? "rest" : "carry", step === 0)+'</div>'+
        (step === 0 ? "" : bridgeSteps(q, step === 1 ? "carry" : "total", "try-carry"))+
        (step === 2 ? '<p>わくに のこった 2こと、もとの ばら 2こを あわせたよ。</p>' : "")+
        (step === 2 ? button("begin", "れんしゅうへ", "", "primary") : "") :
        '<p class="borrow-equation-line">12 − 3</p><div class="carry-board">'+
          (step === 5 ? '<div class="borrow-joined">'+tryBorrow()+
            '<div class="carry-beside carry-second" aria-label="あわせた ばら">'+pile(2)+'</div></div>' :
            '<div class="borrow-group">'+tryBorrow()+'</div><div class="borrow-group carry-second"><strong>もとの ばら 2こ</strong>'+
            '<div class="carry-grid">'+pile(2)+'</div></div>')+'</div>'+
          (step === 4 ? '<p>10 − 3 ＝ 7。</p>'+button("try-add-loose","もとの 2こを はこぶ","","primary") : "")+
          (step === 5 ? '<p>10 − 3 ＝ 7。7 ＋ 2 ＝ 9。</p>'+button("begin", "れんしゅうへ", "", "primary") : "")));
    if (focus) panel.querySelector("#"+focus)?.focus();
  }

  function equation(q, kind) {
    const { a, b, ones, rest, total } = q;
    const main = '<div class="carry-equation">'+a+' − '+b+' ＝ '+(kind ? '？' : total)+'</div>';
    if (bridge()) return main+bridgeSteps(q, kind, "carry-rest");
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
    let clue = state.hint === 1 && state.issue && !["blank","solo"].includes(state.issue) ? feedback[state.issue] : hints[kind][state.hint-1];
    if (bridge() && kind === "rest" && state.hint === 3) clue = "×を とばして、てんせんの ブロックから かぞえよう。";
    if (state.hint === 3 && kind === "rest" && index === 2) clue = "10から ひく かずの ぶんだけ、ひとつずつ もどってみよう。";
    if (state.hint === 3 && kind === "take" && takeCount() >= q.b) clue = "えらんだ かずと、しきの ひく かずを くらべよう。";
    if (!bridge() && solo() && state.hint < 4) {
      clue = ["10の たばと、もとの ばらを みよう。", "とるのは 10を ほどいた ほう。もとの ばらは のこるよ。",
        "×の ない ブロックと、もとの ばらを あわせよう。"][state.hint-1];
    }
    const diagram = !bridge() && index === 2 && state.hint === 2 ? BridgeHint.borrowClue(q, kind) : "";
    const aid = diagram || (bridge() ? (solo() && kind !== "carry" ? bridgeBoard(q,kind) : "") :
      index >= 2 ? bridgeBoard(state.hint === 3 && kind !== "ones" ? q : {...q,b:0},kind) : "");
    return '<div id="borrow-help" class="carry-help" tabindex="-1">'+
      (state.hint === 4 ? (bridge() ? model() :
        BridgeHint.example("borrow", q, kind, state.exampleStep || 0, Boolean(state.alternateExample), button)) : '<p>'+clue+'</p>'+aid)+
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
    const levels = bridge() ? state.results.flatMap(([rest, , total]) => [rest, total]) : state.results.flat();
    const alone = levels.filter(level => level === 0).length;
    const next = stages[index+1];
    return '<h3 id="borrow-prompt" tabindex="-1">れんしゅう おしまい</h3><p>ひとりで できた：'+alone+' / '+levels.length+'</p>'+
      '<p>ヒントや やりなおし：'+(levels.length-alone)+'</p>'+
      (next ? '<a class="back-link" href="#'+unit+'/'+(index+2)+'">'+next.title+'</a>' :
        '<a class="back-link" href="#'+unit+'/'+(bridge() ? 1 : 2)+'">ブロックで もういちど</a>')+
      '<div class="carry-actions">'+button("restart", "はじめから")+'</div>';
  }

  const hunterKey = "sansu-hunter-borrow-v1";
  function hunterResult() {
    try {
      const result = JSON.parse(sessionStorage.getItem(hunterKey));
      const numbers = [result?.answered,result?.withoutHint,result?.withHint];
      if (result?.version===1 && result.state==="returned" &&
          numbers.every(n=>Number.isInteger(n) && n>=0 && n<=6) &&
          result.withoutHint+result.withHint<=result.answered &&
          result.run===(new URLSearchParams(location.search).get("run") || "")) return result;
    } catch { /* No result is available in this tab. */ }
    return null;
  }
  function hunterPractice(result) {
    const returned = new URLSearchParams(location.search).has("hunterReturn");
    const feedback = result ?
      '<p role="status">ゲームで '+result.answered+'もん。ヒントなしで せいかい '+result.withoutHint+
      'もん、ヒントを 見て せいかい '+result.withHint+'もん。</p>'+
      '<p>自分で とけるかは、ひとつずつの 別の しきで たしかめよう。</p>' :
      returned ? '<p>ひとつずつの 別の しきを、ここから つづけよう。</p>' : "";
    return '<section aria-label="ゲームれんしゅう">'+feedback+
      '<details><summary>ゲームで もうすこし れんしゅう</summary>'+
      '<p>くりさがりを 6もん。じかんせいげんは ないよ。あとで、ここに もどれるよ。</p>'+
      '<a class="back-link" id="borrow-hunter-launch" href="../keisan2/hikizan_hunter.html?practice=borrow-v1">幻獣ハンターを はじめる</a>'+
      '</details></section>';
  }

  function launchHunter() {
    const run = new URLSearchParams(location.search).get("run") || "";
    try {
      sessionStorage.setItem(hunterKey,JSON.stringify({version:1,state:"started",run,openedAt:Date.now()}));
    } catch { /* The game and return link also work without storage. */ }
  }

  function render(focus) {
    if (warmup()) return renderWarmup(focus);
    let work = summary;
    if (row()) {
      const q = parts(row());
      const kind = phase();
      const taking = kind === "take";
      const action = taking ?
        '<p id="borrow-selection" aria-live="polite">'+takeCount()+'こ えらんだ</p><div class="carry-actions">'+
        button("check", "えらんだ ぶんを とる", "", "primary")+
        button("undo", "えらびなおす", takeCount() ? "" : " disabled")+'</div>' :
        kind && !["open","join"].includes(kind) && !(bridge() && kind === "carry") ? numberForm(q, kind) :
        !kind ? button("next", state.results.length+1 === stages[index].rows.length ? "きろくを みる" : "つぎの もんだい", "", "primary") : "";
      work = () => '<small class="carry-progress">'+(state.results.length+1)+' / '+stages[index].rows.length+' もん</small>'+
        equation(q, kind)+'<h3 id="borrow-prompt" class="carry-prompt" tabindex="-1">'+instruction(kind)+'</h3>'+
        (taking ? '<small>おすか、なぞって えらぶ。</small>' : "")+(bridge() ? (solo() ? "" : bridgeBoard(q, kind)) : (index < 2 ? board(q, kind) : ""))+action+
        '<p id="borrow-status" class="carry-status" role="status">'+(feedback[state.issue] || "")+'</p>'+
        (kind ? button("hint", state.open ? "ヒントを とじる" : "ヒント", ' aria-expanded="'+state.open+'"')+help(kind, q) : "");
    }
    const linked = unit==="borrow" && index===3;
    const result = linked ? hunterResult() : null;
    panel.innerHTML = '<a class="back-link" href="#'+unit+'">れんしゅうを えらぶ</a>'+
      '<h2 id="stage-title" tabindex="-1">'+stages[index].title+'</h2>'+
      (result ? hunterPractice(result) : "")+work()+(linked && !result ? hunterPractice(null) : "");
    panel.querySelector("#borrow-hunter-launch")?.addEventListener("click",launchHunter);
    if (focus) {
      const target = panel.querySelector("#"+focus) || panel.querySelector("#borrow-prompt");
      target.focus({ preventScroll: true });
      if (focus !== "stage-title") target.scrollIntoView({ block: "nearest" });
    }
  }

  function advance() {
    delete state.exampleStep;
    delete state.alternateExample;
    state.levels.push(state.level);
    Object.assign(state, { value: "", hint: 0, level: 0, open: false, issue: "", countMarks: [], counting: false });
    say(spoken());
    if (bridge() && phase() === "carry") return "borrow-carry-rest";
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
    } else if (control.hasAttribute("data-count")) {
      const i = Number(control.dataset.count);
      state.countMarks = state.countMarks.includes(i) ? state.countMarks.filter(n => n !== i) : [...state.countMarks,i];
    } else if (control.hasAttribute("data-choice")) {
      state.value = control.dataset.choice;
      state.issue = "";
    } else if (control.hasAttribute("data-digit") || action === "erase") {
      state.value = action === "erase" ? state.value.slice(0,-1) : (state.value+control.dataset.digit).slice(0,2);
      state.issue = "";
    } else {
      switch (action) {
        case "count-toggle":
          state.counting = !state.counting;
          state.countMarks = [];
          if (state.counting) state.level = Math.max(1,state.level);
          break;
        case "try-add-loose":
          state.warmup = 5;
          focus = "borrow-begin";
          say(spoken());
          break;
        case "try-join":
          state.warmup = 1;
          focus = "borrow-begin";
          say(spoken());
          break;
        case "try-take":
        case "try-carry":
        case "try-open":
        case "try-remove":
          state.warmup++;
          focus = bridge() ? (state.warmup === 1 ? "borrow-try-carry" : "borrow-begin") :
            (state.warmup < 4 ? "borrow-try-remove" : "borrow-try-add-loose");
          say(spoken());
          break;
        case "begin":
          delete state.warmup;
          focus = "borrow-prompt";
          say(spoken());
          break;
        case "carry-rest":
        case "bundle":
        case "join": focus = advance(); break;
        case "loose": focus = fail("source", focus); break;
        case "discard": focus = fail("discard", focus); break;
        case "undo": state.selected = []; state.issue = ""; focus = "borrow-piece-0"; break;
        case "keypad": state.keypad = !state.keypad; break;
        case "check":
          if (control.type === "submit") return;
          focus = check();
          break;
        case "hint":
          state.open = !state.open;
          if (!state.open && !firstCount()) {
            state.counting = false;
            state.countMarks = [];
          }
          state.hint = Math.max(1,state.hint);
          state.level = Math.max(state.hint,state.level);
          if (state.open) focus = "borrow-help";
          break;
        case "more":
          state.hint = Math.min(4,state.hint+1);
          state.level = Math.max(state.hint,state.level);
          focus = bridge() && phase() === "carry" && guided() ? "borrow-carry-rest" : "borrow-help";
          break;
        case "example-step":
          state.exampleStep = ((state.exampleStep || 0)+1)%4;
          break;
        case "example-method":
          state.alternateExample = !state.alternateExample;
          state.exampleStep = 0;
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
    state = { ...fresh(), ...prior[index] };
    if (!LessonRuns.ordinal && !prior[index] && (index === 0 || joiningIntro())) state.warmup = 0;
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
