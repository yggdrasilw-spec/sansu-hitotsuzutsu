"use strict";

const EarlyTensLesson = (() => {
  const { title, stages, makeTen, takeTen, ticks, tens, ones, check } = EarlyTensData;
  const courses = { "early-tens": { title, stages }, "make-ten": makeTen, "take-ten": takeTen };
  const symbols = { less: ["＜", "ひだりが ちいさい"], equal: ["＝", "おなじ"], more: ["＞", "ひだりが おおきい"] };
  const feedback = {
    takeShort: "とった かずが すくないよ。−の となりの かずを みよう。",
    takeExtra: "とりすぎたよ。×を おすと もどるよ。",
    restNumber: "0から 10までの かずを かこう。",
    tookInstead: "それは とった かず。のこった ほうを かぞえよう。",
    wholeTen: "10は はじめの かず。とった あとを みよう。",
    addedToTen: "−は へらす しるし。10から とろう。",
    countRest: "とった あとの ブロックを ひとつずつ かぞえよう。",
    tenShort: "わくに あきが あるよ。もうすこし おこう。",
    tenExtra: "わくの そとに あるよ。おきすぎた ぶんを もどそう。",
    tenWhole: "0から 10までの かずを かこう。",
    tenTotal: "10は ぜんぶの かず。あいて いる ところに はいる かずは？",
    tenGiven: "それは しきに ある かずだね。もう かたほうは いくつかな。",
    tenPartShort: "その かずを たすと 10より すくないよ。",
    tenPartExtra: "その かずを たすと 10より おおいよ。",
    moveShort: "うごかした ばらが すくないよ。しきと くらべよう。",
    moveExtra: "うごかした ばらが おおいよ。おしなおすと もどるよ。",
    wholeNumber: "0から 9の すうじで かこう。",
    wrongDirection: "＋は ふやす、−は へらす。しきの しるしを みよう。",
    unchanged: "はじめの かずだね。ばらを うごかした あとを かぞえよう。",
    removedInstead: "それは とった かず。のこった たばと ばらを みよう。",
    countAgain: "たばは そのまま。ばらが いくつに なったか たしかめよう。",
    short: "まだ 10こに なって いないよ。しるしを ふやそう。",
    extra: "10こより おおいよ。おしなおして、しるしを へらそう。",
    blank: "あいて いる らんに かずを いれよう。",
    onlyOnes: "それは ばらの かず。たばの 10こも あわせよう。",
    total: "たばの 10こに、わくの そとの ばらを あわせよう。",
    bundles: "かずの ひだりを みよう。10の たばは いくつ いるかな。",
    loose: "かずの みぎを みよう。ばらは いくつ いるかな。",
    tenDigit: "「十」の らんには、たばの かずを いれよう。",
    oneDigit: "「一」の らんには、ばらの かずを いれよう。ばらが なければ 0。",
    noPoint: "かずの せんの めもりを おそう。",
    start: "ひだりの かずから、めもりを 1つずつ かぞえよう。",
    direction: "すすむ ときは、いまの しるしより みぎへ。",
    stride: "すすみかたを みよう。となりが 1つさき、その となりが 2つさき。",
    locate: "ひだりの かずから 1つずつ かぞえ、いまの かずに しるしを つけよう。",
    choose: "＜、＝、＞から ひとつ えらぼう。",
    compare: "みぎに ある しるしの かずが おおきいよ。しるしが かさなるなら おなじ。",
  };
  const hints = {
    takeFromTen: ["−の となりの かずを みよう。", "ブロックを おすと とれるよ。×を おすと もどるよ。", "てんせんの ところから、ひとつずつ うごかそう。"],
    tenRest: ["とった あとに いくつ あるかな。", "とった ぶんを ぬいて、のこりを かぞえよう。", "のこった ブロックが □に はいる かずだよ。"],
    fillTen: ["わくの あきと、そとに ある ブロックを みよう。", "わくが いっぱいで、そとに ないと 10こ。", "ひとつだけ おくか もどして、わくを みよう。"],
    tenPart: ["しきの □に はいる かずを かんがえよう。", "しきに ある かずと あわせて 10に なるよ。", "はじめの ブロックから、わくの あきを ひとつずつ かぞえよう。"],
    moveOnes: ["しきの しるしと、その となりの かずを みよう。", "10の たばは そのまま。うごかすのは ばらだけ。", "てんせんの ばらを おすと、ひとつ うごくよ。"],
    sumOrDifference: ["はじめの かずを、10の たばと ばらに わけて みよう。", "ばらだけを たすか、ひくか。＋と −を みよう。", "たばは 10こ。かわった あとの ばらと あわせよう。"],
    circle: ["しるしを つけた ものを かぞえよう。", "しるしが 10こに なると、ひとつの たばを つくれるよ。", "てんせんの ものを おして、しるしの かずを かえよう。"],
    trade: ["てんせんの わくに はいった 10こを みよう。", "かたちが かわっても、たばの なかに 10こ あるよ。", "10この わくは ひとたばに。そとの ものは そのままだよ。"],
    total: ["たばと、そとの ばらを みよう。", "たばは 1つでも、たばの なかみは 10こ。", "「10」から はじめて、となりの ばらを ひとつずつ たそう。"],
    build: ["かずの ひだりが たば、みぎが ばら。", "たば 1つは 10こ、ばら 1つは 1こを あらわすよ。", "てんせんの ところで、たりない ほうを 1つ たそう。おおければ へらそう。"],
    digits: ["十と 一の なまえを みよう。", "たばの かずは 十、ばらの かずは 一に かくよ。", "十の らんから。たばだけを かぞえて かこう。"],
    start: ["ひだりの かずに ゆびを おこう。", "みぎの となりの めもりに うつると、かずは 1 ふえるよ。", "てんせんは さいしょの かずの つぎ。そこから 1つずつ かぞえよう。"],
    jump: ["●が いまの ばしょ。みぎの めもりを みよう。", "●の ところは まだ 0。めもりを またぐ たびに 1、2…と かぞえよう。", "てんせんの めもりは、いまの しるしの 1つさき。なんこ すすむかな。"],
    locate: ["いま しるしを つける かずを みよう。", "ひだりから みぎへ、となりの めもりで 1 ふえるよ。", "てんせんは ひだりの かずより 1 おおきい ところだよ。"],
    compare: ["ふたつの かずの ばしょを おもいだそう。", "かずの せんでは、みぎに すすむほど かずが おおきく なるよ。", "＞や ＜の ひらいた ほうを、おおきい かずに むけるよ。"],
  };

  let panel, index, state, speak, courseId;
  const course = () => courses[courseId];
  const key = () => "sansu-hitotsuzutsu-"+courseId+"-v1";
  const stage = () => course().stages[index];
  const row = () => stage().rows[state.outcomes.length];
  const phase = () => stage().phases[state.phaseIndex];
  const tenCourse = () => courseId === "make-ten" || courseId === "take-ten";
  const lineIntro = () => courseId === "early-tens" && index === 2;
  const placeIntro = () => courseId === "early-tens" && index === 1;
  const compareIntro = () => courseId === "early-tens" && index === 3;
  const arithmeticIntro = () => courseId === "early-tens" && (index === 4 || index === 5);
  const independentArithmetic = () => courseId === "early-tens" && index === 6;
  const drawingTen = () => phase() === "circle" && state.enclosureMode !== "tap";
  function feedbackText() {
    if (drawingTen()) {
      if (state.issue === "short") return "まだ 10こに なって いないよ。10こを ひとつの わで かこみなおそう。";
      if (state.issue === "extra") return "10こより おおいよ。10こだけが はいる わを かきなおそう。";
    }
    return feedback[state.issue] || "";
  }
  const warmup = () => state.warmup === 0 || state.warmup === 1;
  const symbolicTen = () => tenCourse() && index === 1;
  const origin = q => state.landings.at(-1) ?? q.from;
  const button = (id, text, css = "quiet-button", attrs = "") =>
    '<button type="button" id="early-tens-'+id+'" class="'+css+'" '+attrs+'>'+text+'</button>';
  const label = name => ' aria-label="'+name+'"';
  const pressed = value => ' aria-pressed="'+value+'"';
  const guide = on => on ? " data-guide" : "";
  const dot = '<i class="dot" aria-hidden="true"></i>';
  const bundle = '<span class="ten early-tens-bundle" aria-hidden="true">'+dot.repeat(10)+'</span>';

  function fresh(outcomes = []) {
    return { outcomes, levels: [], phaseIndex: 0, marked: [], added: 0, bundles: 0, loose: 0, values: ["", ""],
      point: null, landings: [], choice: "", level: 0, open: false, issue: "" };
  }

  function load() {
    try { return JSON.parse(LessonRuns.storage.getItem(key())) || {}; } catch { return {}; }
  }

  function save() {
    const all = load();
    all[index] = state;
    try { LessonRuns.storage.setItem(key(), JSON.stringify(all)); } catch {}
  }

  function spoken() {
    if (index === undefined) return "れんしゅうを えらぼう。";
    if (warmup()) {
      if (arithmeticIntro()) {
        return state.warmup === 1 ? "10の たばは そのまま。ばらだけ かわったね。" :
          index === 4 ? "ばらを 1こ ふやそう。" : "ばらを 1こ へらそう。";
      }
      if (placeIntro()) return state.warmup ? "たばは 十に 1つ。ばらは 一に 2こ。" : "十の わくの ＋を おして、たばを 1つ おこう。";
      if (compareIntro()) return state.warmup ? "◆が ●より みぎ。みぎの かずの ほうが おおきい。" : "かずの せんで、しるしを くらべよう。";
      if (lineIntro()) return state.warmup === 0 ? "0から みぎへ、てんせんの めもりを おそう。" : "となりの めもりは 1。ひとつ すすんだね。";
      if (state.warmup === 1) return courseId === "make-ten" ? "1こ おいて、10こに なったね。" : "1こ とると、そこに ×が つくよ。";
      return courseId === "make-ten" ? "＋の ますを おして、1こ おこう。" : "てんせんの ところを おして、1こ とろう。";
    }
    const q = row();
    if (!q) return "この れんしゅうは おわったよ。";
    switch (phase()) {
      case "takeFromTen": return q.taken ? "おして "+q.taken+"こ とろう。" : "0こ とるときは、そのまま たしかめよう。";
      case "tenRest": return "のこりは いくつ？";
      case "fillTen": return "ブロックを おいて 10こに しよう。";
      case "tenPart": return "□に はいる かずは？";
      case "moveOnes": return "ばらを "+Math.abs(q.change)+"こ "+(q.change < 0 ? "とろう。" : "いれよう。");
      case "sumOrDifference": return "ぜんぶで いくつ？";
      case "circle": return drawingTen() ? "10こを ひとつの わで かこもう。" : "10こを おして えらぼう。";
      case "trade": return "かこんだ 10こを ひとたばに かえよう。";
      case "total": return "たばと ばらを あわせると、なんこ？";
      case "build": return q.total+"を、10の たばと ばらで つくろう。";
      case "digits": return "たばと ばらを、十と 一の らんに かこう。";
      case "start": return q.from+"の めもりに しるしを つけよう。";
      case "jump": return "みぎへ "+q.stride+"つ すすもう。あと "+(q.jumps+1-state.landings.length)+"かい。";
      case "locate": return (state.landings.length ? q.right : q.left)+"の めもりに "+(state.landings.length ? "◆" : "●")+"を つけよう。";
      case "compare": return "ふたつの かずを くらべよう。";
      default: return "たしかめたね。";
    }
  }

  function pile(q, partial) {
    const kind = phase();
    if (kind === "circle" || kind === "trade") {
      const items = Array.from({ length: q.total }, (_, i) => i);
      const guideIndex = items.find(i => state.marked.includes(i) === (state.marked.length > 10));
      const drawing = drawingTen();
      const tokens = ids => ids.map(i => {
        const marked = state.marked.includes(i);
        if (drawing) return '<span class="early-tens-token" data-enclose-object="'+i+'" role="img"'+
          label((i+1)+"ばんめの つぶ"+(marked ? "、かこんだ" : ""))+pressed(marked)+'>'+dot+'</span>';
        return kind === "circle" ?
          button("mark-"+i, dot+(marked ? '<small aria-hidden="true">✓</small>' : ""), "early-tens-token",
            label((i+1)+"ばんめの つぶ")+pressed(marked)+guide(partial && i === guideIndex && state.marked.length !== 10)) :
          '<span class="early-tens-token" aria-hidden="true">'+dot+'</span>';
      }).join("");
      const model = !state.outcomes.length && !state.open && drawing ? tenEnclosureExample() : "";
      const mode = '<p>いまは '+(drawing ? "せんで かこむ" : "おして えらぶ（てだすけ）")+'。</p>'+
        button("mode",drawing ? "おして えらぶ（てだすけ）" : "せんで かこむ");
      const pad = drawing ? '<svg id="early-tens-enclosure" viewBox="0 0 1000 1000" preserveAspectRatio="none" aria-hidden="true"><polyline fill="none" stroke="#275eb1" stroke-width="3" vector-effect="non-scaling-stroke" stroke-linecap="round"/></svg>' : "";
      return kind === "circle" ? model+mode+
        (drawing ? '<p data-action-cue="trace">かきはじめた ところへ もどって、わを とじよう。</p>' : "")+
        '<div class="early-tens-pile'+(drawing ? ' early-tens-draw' : '')+'" role="group" aria-label="つぶ">'+tokens(items)+pad+'</div>'+
        '<p id="early-tens-enclosure-count" aria-live="polite">しるし '+state.marked.length+'こ</p>'+
        button("undoLoop","ひとつ もどす","quiet-button",state.enclosureUndo?.length ? "" : "disabled") :
        '<div class="early-tens-pile early-tens-ring" role="img" aria-label="かこんだ 10こ">'+tokens(state.marked)+'</div>'+
        '<div class="early-tens-pile" role="img" aria-label="そとの つぶ">'+tokens(items.filter(i => !state.marked.includes(i)))+'</div>';
    }
    return pieces(1, q.total-10);
  }

  function tenEnclosureExample() {
    const dots = Array.from({length:10},(_,i)=>'<circle cx="'+(15+i%5*15)+'" cy="'+(12+Math.floor(i/5)*16)+'" r="4"/>').join("");
    return '<figure class="early-tens-draw-model"><figcaption>みほん。5こと 5こを ひとつの わで かこむと、10こ。そとの 1こは ばら。</figcaption>'+
      '<svg viewBox="0 0 118 39" width="118" height="39" aria-hidden="true"><g fill="#a75004">'+dots+
      '<circle cx="105" cy="20" r="4"/></g><rect x="4" y="3" width="82" height="34" rx="9" fill="none" stroke="#275eb1" stroke-width="2"/></svg></figure>';
  }

  function pieces(bundles, loose) {
    return '<div class="early-tens-pieces"><div role="img"'+label("10の たば "+bundles+"つ")+'><strong>10の たば</strong><div>'+
      bundle.repeat(bundles)+'</div></div><div role="img"'+label("ばら "+loose+"こ")+'><strong>ばら</strong><div>'+
      dot.repeat(loose)+'</div></div></div>';
  }

  function equation(q, answer = "？") {
    return q.start+" "+(q.change < 0 ? "−" : "＋")+" "+Math.abs(q.change)+" ＝ "+answer;
  }

  function tenFrame(given, added, tryCell = -1, filling = false, partial = false) {
    const total = given+added;
    const cells = Array.from({ length: 10 }, (_, i) => {
      const content = i < given ? "はじめの ブロック" : i < total ? "あとから おいた ブロック" : "あき";
      const block = i < total ? '<i aria-hidden="true" class="make-ten-block'+(i < given ? '' : ' make-ten-new')+'"></i>' : "";
      if (i === tryCell) return tryBlock("＋", "ここに 1こ おく");
      if (filling && i === total) {
        return '<span role="listitem">'+button("addBlock-"+i, "＋", "early-tens-token ten-try",
          label((i+1)+"ばんめに 1こ おく")+guide(partial))+'</span>';
      }
      return '<span class="make-ten-cell" role="listitem">'+block+
        '<span class="visually-hidden">'+content+'</span></span>';
    });
    return '<div class="early-tens-pile make-ten-frame'+(filling ? ' make-ten-fill-frame' : '')+
      '" role="list" aria-label="10この わく">'+cells.join("")+'</div>';
  }

  function subtractionFrame(marked, interactive, guideIndex, tryCell = -1) {
    const cells = Array.from({ length: 10 }, (_, i) => {
      const removed = marked.includes(i);
      const content = removed ? '<span class="take-ten-cross" aria-hidden="true">×</span>' :
        '<i class="make-ten-block" aria-hidden="true"></i>';
      const name = (i+1)+"ばんめ、"+(removed ? "とった" : "のこり");
      if (i === tryCell) return tryBlock(content, name+"。ここから 1こ とる");
      return interactive ? button("take-"+i, content, "early-tens-token",
        label(name+"。"+(removed ? "もどす" : "とる"))+pressed(removed)+guide(i === guideIndex)) :
        '<span class="make-ten-cell" role="listitem">'+content+'<span class="visually-hidden">'+name+'</span></span>';
    }).join("");
    return '<div class="early-tens-pile make-ten-frame take-ten-frame" role="'+
      (interactive ? "group" : "list")+'" aria-label="10この わく">'+cells+'</div>';
  }

  function tryBlock(content, name) {
    return '<span role="listitem">'+button("try", content, "early-tens-token ten-try", label(name)+guide(true))+'</span>';
  }

  function tryLine(tried) {
    const ticks = Array.from({length: 6}, (_, i) => {
      const marks = '<span class="early-tens-marks" aria-hidden="true">'+(i === 0 || (i === 1 && tried) ? "●" : "")+'</span>';
      const value = (i === 0 || (i === 1 && tried)) ? i : "";
      const content = marks+'<i aria-hidden="true"></i><span>'+value+'</span>';
      return i === 1 && !tried ? button("try", content, "early-tens-tick", label("0の みぎ、ひとつ さき")+guide(true)) :
        '<span class="early-tens-tick">'+content+'</span>';
    }).join("");
    return '<div class="early-tens-line" role="group" aria-label="0からの かずの せん">'+ticks+'</div>';
  }

  function compareSample(tried) {
    return '<div class="early-tens-line" role="img" aria-label="●は 2。◆は 5。">'+
      Array.from({length:6},(_,i)=>'<span class="early-tens-tick"><span class="early-tens-marks" aria-hidden="true">'+
        (i === 1 ? "●" : i === 4 && tried ? "◆" : "")+'</span><i aria-hidden="true"></i><span>'+(i+1)+'</span></span>').join("")+'</div>';
  }

  function renderWarmup(focus) {
    const tried = state.warmup === 1;
    const adding = courseId === "make-ten";
    const arithmetic = arithmeticIntro();
    const addingLoose = index === 4;
    const loose = 3+(tried ? (addingLoose ? 1 : -1) : 0);
    const board = placeIntro() ? placeBoard(tried ? 1 : 0, 2, [
      tried ? '<p>十に 1</p>' : button("try", "＋ たば", "quiet-button", guide(true)+label("十の わくに たばを 1つ おく")),
      tried ? '<p>一に 2</p>' : ""
    ])+(tried ? '<p class="early-tens-equation">十 1　 一 2　＝ 12</p>' : "") :
      compareIntro() ? compareSample(tried)+(tried ? '<p class="early-tens-equation">2 ＜ 5</p>' :
        button("try","◆の しるしを つける","quiet-button",guide(true))) : arithmetic ? '<p>10の たば 1つと ばら 3こ から</p>'+pieces(1, loose)+
      (tried ? '<p class="early-tens-equation">'+(addingLoose ? "13 ＋ 1 ＝ 14" : "13 − 1 ＝ 12")+'</p>' :
        button("try", addingLoose ? "ばらを 1こ おく" : "ばらを 1こ とる", "quiet-button", guide(true))) :
      lineIntro() ? tryLine(tried) : adding ? tenFrame(9, tried ? 1 : 0, tried ? -1 : 9) :
      subtractionFrame(tried ? [9] : [], false, undefined, tried ? -1 : 9);
    panel.innerHTML = '<a class="back-link" href="#'+courseId+'">れんしゅうを えらぶ</a>'+
      '<h2 id="stage-title" tabindex="-1">'+stage().title+'</h2>'+
      '<h3 id="early-tens-prompt" tabindex="-1">'+spoken()+'</h3>'+board+
      (tenCourse() ? '<p class="early-tens-equation">'+(adding ? (tried ? "9 ＋ 1 ＝ 10" : "9こと あき 1つ") :
        (tried ? "10 − 1 ＝ 9" : "はじめは 10こ"))+'</p>' : "")+
      (tried ? button("begin", "れんしゅうへ", "primary") : "");
    panel.querySelector("#"+(focus || "stage-title"))?.focus({ preventScroll: true });
  }

  function visualHint(frame) {
    return '<div id="early-tens-aid" role="region" aria-label="ヒントの 10この わく" tabindex="-1">'+frame+'</div>';
  }

  function tenSubtraction(q, answer = "□") {
    return '10 − '+q.taken+' ＝ '+answer;
  }

  function subtractionBoard(q, partial) {
    const kind = phase();
    const worked = stage().phases.includes("takeFromTen");
    const showFrame = symbolicTen() && state.open && state.level < 4;
    const interactive = kind === "takeFromTen" || showFrame;
    const marked = state.marked;
    const guideIndex = partial && interactive && marked.length !== q.taken ?
      Array.from({ length: 10 }, (_, i) => i).find(i => marked.includes(i) === (marked.length > q.taken)) : undefined;
    const frame = worked ? subtractionFrame(marked, interactive, guideIndex) :
      showFrame ? visualHint(subtractionFrame(marked, interactive, guideIndex)) : "";
    return '<p class="early-tens-equation">'+tenSubtraction(q, kind ? "□" : 10-q.taken)+'</p>'+frame+
      (interactive ? '<p class="make-ten-count" role="status">とった ブロック '+marked.length+'こ'+
        (!worked ? ' ／ '+q.taken+'こ とろう' : '')+'</p>' : '');
  }

  function tenEquation(q, part) {
    return q.blankFirst ? part+" ＋ "+q.given+" ＝ 10" : q.given+" ＋ "+part+" ＝ 10";
  }

  function tenBoard(q, partial) {
    const kind = phase();
    const worked = stage().phases.includes("fillTen");
    const added = worked ? state.added : 0;
    const total = q.given+added;
    const showFrame = symbolicTen() && state.open && state.level < 4;
    const frame = worked ? tenFrame(q.given, added, -1, kind === "fillTen", partial) :
      showFrame ? visualHint(tenFrame(q.given, 0)) : "";
    if (kind !== "fillTen") {
      return frame+'<p class="early-tens-equation">'+tenEquation(q, kind ? "□" : 10-q.given)+'</p>';
    }
    const outside = Math.max(0, total-10);
    const count = '<p class="make-ten-count" role="status">おいた ブロック '+added+'こ'+
      (outside ? '<span class="visually-hidden">。わくの そとに '+outside+'こ</span>' : '')+'</p>';
    const overflow = '<div class="make-ten-overflow" aria-hidden="true">'+
      '<i class="make-ten-block make-ten-new"></i>'.repeat(outside)+'</div>';
    return '<p>はじめ '+q.given+'こ</p>'+(total < 10 ? '<p data-action-cue="tap">わくの ＋を おすと、1こ おけるよ。</p>' : '')+
      frame+overflow+count+'<div class="early-tens-actions">'+
      button("addBlock", "1こ おく", "quiet-button", 'aria-disabled="'+(total === 12)+'"')+
      button("undoBlock", "1こ もどす", "quiet-button", 'aria-disabled="'+(added === 0)+'"'+guide(partial && total > 10))+
      '</div>';
  }

  function arithmeticBoard(q, partial) {
    const current = phase();
    const start = ones(q.start);
    const add = q.change > 0;
    const board = '<p class="early-tens-equation">'+equation(q)+'</p>';
    if (!current) return '<p class="early-tens-equation">'+equation(q, q.start+q.change)+'</p>';
    const worked = stage().phases.includes("moveOnes");
    const workingHint = independentArithmetic() && state.open && state.level < 4;
    if (current !== "moveOnes" && !workingHint) {
      return worked ? board+pieces(1,start+q.change) : board;
    }
    const pool = Array.from({ length: add ? Math.abs(q.change)+2 : start }, (_, i) => i);
    const marked = state.marked;
    const target = Math.abs(q.change);
    const guideIndex = marked.length === target ? undefined :
      pool.find(i => marked.includes(i) === (marked.length > target));
    const toggle = i => {
      const moved = marked.includes(i);
      return button("transfer-"+i, dot+(moved ? '<small aria-hidden="true">'+(add ? "✓" : "×")+'</small>' : ""), "early-tens-token",
        label((i+1)+"ばんめの ばら、"+(moved ? "もどす" : add ? "いれる" : "とる"))+
        pressed(moved)+guide(partial && i === guideIndex));
    };
    const stock = '<div class="early-tens-pile" role="group"'+label(add ? "いれる ばら" : "とる ばら")+'>'+
      pool.map(toggle).join("")+'</div>';
    const work = (add ? pieces(1, start+marked.length)+'<p>ここから いれる</p>'+stock :
      '<div class="early-tens-pieces"><div role="img" aria-label="10の たば 1つ"><strong>10の たば</strong><div>'+bundle+
      '</div></div></div><p>ばらだけ とる。×を おすと もどるよ。</p>'+stock)+
      '<p aria-live="polite">'+(add ? "いれた" : "とった")+' ばら '+marked.length+'こ</p>';
    return board+(workingHint ? '<div id="early-tens-aid" role="region" aria-label="ヒントの たばと ばら" tabindex="-1">'+work+'</div>' : work);
  }

  function placeBoard(bundles, loose, controls = []) {
    return '<div class="early-tens-pieces early-tens-place-board">'+
      [["十", "たば", bundles, bundle], ["一", "ばら", loose, dot]].map(([place, name, count, piece], i) =>
        '<div role="group"'+label(place+"の くらい")+'><strong>'+place+'の くらい</strong>'+
        '<div class="early-tens-place-pieces" role="img"'+label(name+" "+count+"こ")+'>'+piece.repeat(count)+'</div>'+
        (controls[i] || "")+'</div>').join("")+'</div>';
  }

  function builder(q, partial) {
    if (phase() === "digits") {
      return '<p data-action-cue="type">それぞれの わくに かずを いれよう。</p>'+
        placeBoard(state.bundles, state.loose, [
          input(0, "たばの かず", 1, partial), input(1, "ばらの かず", 1, false)
        ]);
    }
    if (phase() !== "build") return placeBoard(state.bundles, state.loose);
    const checkingBundles = state.bundles !== tens(q.total);
    const controls = [
      ["たば", "bundles", 3, tens(q.total)], ["ばら", "loose", 9, ones(q.total)]
    ].map(([name, part, max, target], i) => {
      const hinted = partial && i === (checkingBundles ? 0 : 1);
      return '<div class="early-tens-place-controls">'+
        button(part+"-add", "＋ "+name, "quiet-button", label(name+"を 1つ おく")+' aria-disabled="'+(state[part] === max)+'"'+
          guide(hinted && state[part] < target))+
        button(part+"-remove", "−", "quiet-button", label(name+"を 1つ もどす")+' aria-disabled="'+(state[part] === 0)+'"'+
          guide(hinted && state[part] > target))+'</div>';
    });
    return '<p data-action-cue="tap">わくの ＋で おく。−で 1つ もどす。</p>'+
      placeBoard(state.bundles, state.loose, controls);
  }

  function line(q, partial) {
    const kind = phase();
    const compare = q.left !== undefined;
    const active = ["start", "jump", "locate"].includes(kind);
    if (q.fade && kind === "compare" && !state.open) return '<div class="early-tens-line-space" aria-hidden="true"></div>';
    return '<div class="early-tens-line" role="group" aria-label="かずの せん">'+Array.from({ length: ticks }, (_, i) => {
      const number = q.base+i;
      const last = state.landings.at(-1);
      const marks = compare ? (state.landings[0] === number ? "●" : "")+(state.landings[1] === number ? "◆" : "") :
        last === number ? "●" : state.landings.includes(number) ? "·" : "";
      const value = i === 0 ? number : "";
      const content = '<span class="early-tens-marks" aria-hidden="true">'+marks+'</span><i aria-hidden="true"></i><span>'+value+'</span>';
      const caption = i === 0 ? number+"、さいしょの めもり" : "さいしょから "+i+"つ さきの めもり";
      return active ? button("point-"+number, content, "early-tens-tick",
        label(caption+(marks ? "、しるしあり" : ""))+pressed(state.point === number)+
        guide(partial && number === (kind === "jump" ? origin(q)+1 : q.base+1))) :
        '<span class="early-tens-tick" role="img"'+label(caption+(marks ? "、"+marks : ""))+'>'+content+'</span>';
    }).join("")+'</div>';
  }

  function input(i, caption, limit, partial) {
    return '<label'+guide(partial)+'>'+caption+'<input id="early-tens-value-'+i+'" type="text" inputmode="numeric" autocomplete="off" maxlength="'+limit+'" value="'+state.values[i]+'"></label>';
  }

  function response(q, partial) {
    if (["sumOrDifference", "tenPart", "tenRest"].includes(phase())) return '<div class="early-tens-inputs"><label'+guide(partial)+
      '>こたえ<input id="early-tens-value-0" type="text" inputmode="numeric" autocomplete="off" value="'+state.values[0]+'"></label></div>';
    if (phase() === "total") return '<div class="early-tens-inputs">'+input(0, "ぜんぶ", 2, partial)+'</div>';
    if (!phase() && q.left !== undefined) return '<p>'+q.left+' '+symbols[state.choice][0]+' '+q.right+'</p>';
    if (!phase() && q.total !== undefined) return '<p>ぜんぶで '+q.total+'こ。</p>';
    if (phase() === "compare") return '<div class="early-tens-compare"><strong>'+q.left+'</strong>'+
      Object.entries(symbols).map(([id, [symbol, name]]) => button("choice-"+id, symbol, "option",
        label(symbol+"、"+name)+pressed(state.choice === id))).join("")+'<strong>'+q.right+'</strong></div>';
    return "";
  }

  function example(q) {
    if (q.taken !== undefined) {
      const taken = [2, 8].includes(q.taken) ? 3 : 2;
      return subtractionFrame(Array.from({ length: taken }, (_, i) => i), false)+
        '<p>'+taken+'こ とると、'+(10-taken)+'こ のこるよ。</p>'+
        '<p class="early-tens-equation">'+tenSubtraction({ taken }, 10-taken)+'</p>';
    }
    if (q.given !== undefined) {
      const given = [3, 7].includes(q.given) ? 2 : 3;
      const added = 10-given;
      return tenFrame(given, added)+'<p>'+given+'こに '+added+'こ おくと 10こ。</p>'+
        '<p class="early-tens-equation">'+tenEquation({ given }, added)+'</p>';
    }
    if (q.change !== undefined) {
      const sample = q.change > 0 ? { start: 10, change: 1 } : { start: 12, change: -1 };
      return '<p class="early-tens-equation">'+equation(sample, sample.start+sample.change)+'</p>'+
        '<p>10の たばは そのまま。ばらだけを '+(sample.change > 0 ? "ふやして" : "へらして")+'、10の たばと あわせるよ。</p>';
    }
    if (q.total !== undefined) return '<div class="early-tens-example">'+pieces(1, 1)+
      '<p>10こを かこんで ひとたばに しても、10こは そのまま。ばらが 1こ なら、10と 1で 11。十の らんに 1、一の らんに 1を かくよ。</p></div>';
    return '<p>5 ─ 6 ─ 7 ─ 8</p><p>5から みぎへ めもりを 2つ すすむと 7。7より みぎに ある 8の ほうが おおきいから、7 ＜ 8。</p>';
  }

  function hint(q) {
    if (drawingTen() && state.level === 4) return tenEnclosureExample();
    if (state.level === 4) return '<h4>べつの れい</h4>'+example(q);
    const steps = phase() === "tenPart" && stage().phases.includes("fillTen") ?
      [hints.tenPart[0], "あとから おいた ブロックが □の かずだよ。", "なかに てんが ある ブロックだけを かぞえよう。"] : hints[phase()];
    const restSteps = ["−の となりが とる かずだよ。", "10から、とる かずの ぶんだけ もどろう。", "ブロックを おして とり、のこりを かぞえよう。"];
    const activeSteps = drawingTen() ? ["かこんだ つぶだけを かぞえよう。", "5こずつを ふたつ さがそう。",
      "かずが ちがったら、10こが はいる わを かきなおそう。"] :
      phase() === "tenRest" && !stage().phases.includes("takeFromTen") ? restSteps : steps;
    const prompt = state.issue && state.level === 1 && !symbolicTen() ? "" : '<p>'+activeSteps[state.level-1]+'</p>';
    return prompt+button("more", state.level === 3 ? "べつの れい" : "つぎの ヒント");
  }

  function render(focus) {
    if (warmup()) {
      panel.dataset.reviewState = "example";
      panel.dataset.reviewProblem = "intro-"+(state.warmup+1);
      return renderWarmup(focus);
    }
    const q = row();
    const kind = phase();
    if (q) panel.dataset.reviewProblem = "item-"+(state.outcomes.length+1)+"-part-"+(state.phaseIndex+1);
    else delete panel.dataset.reviewProblem;
    panel.dataset.reviewState = !q ? "results" : !kind ? "correct" :
      state.open ? "hint" : state.issue && state.level ? "incorrect" : "question";
    const partial = state.open && state.level === 3;
    const result = state.outcomes.flat();
    const independent = state.outcomes.filter(levels => levels.every(level => level === 0)).length;
    const alone = result.filter(level => level === 0).length;
    let board = "";
    if (q) {
      if (q.taken !== undefined) board = subtractionBoard(q, partial);
      else if (q.given !== undefined) board = tenBoard(q, partial);
      else if (index === 0) board = pile(q, partial);
      else if (index === 1) board = builder(q, partial);
      else if (q.change !== undefined) board = arithmeticBoard(q, partial);
      else board = line(q, partial);
    }
    panel.innerHTML = '<a class="back-link" href="#'+courseId+'">れんしゅうを えらぶ</a><h2 id="stage-title" tabindex="-1">'+stage().title+'</h2>'+
      (q ? '<p>'+(state.outcomes.length+1)+' / '+stage().rows.length+'もん</p>' : "")+
      '<h3 id="early-tens-prompt" tabindex="-1">'+spoken()+'</h3>'+
      (q ? board+response(q, partial)+'<p id="early-tens-feedback" role="status" tabindex="-1">'+feedbackText()+'</p>'+
        (kind ? '<div class="early-tens-actions">'+button("check", kind === "trade" ? "1たばに かえる" : "たしかめる", "primary")+
          button("hint", state.open ? "ヒントを とじる" : "ヒント", "quiet-button",
            'aria-expanded="'+state.open+'" aria-controls="early-tens-help"')+'</div><aside id="early-tens-help" tabindex="-1"'+
          (state.open ? '>'+hint(q) : ' hidden>')+'</aside>' : button("next", "つぎへ", "primary")) :
        '<p>じぶんで '+independent+'もん ／ てだすけあり '+(state.outcomes.length-independent)+'もん</p>'+
        '<p>じぶんで '+alone+'かい ／ てだすけあり '+(result.length-alone)+'かい</p>'+
        (course().stages[index+1] ? '<a href="#'+courseId+'/'+(index+2)+'">つぎの れんしゅうへ</a>' : ""));
    if (focus) panel.querySelector("#"+focus)?.focus({ preventScroll: focus === "stage-title" });
    const pad = panel.querySelector("#early-tens-enclosure");
    if (pad) {
      const items = panel.querySelectorAll("[data-enclose-object]");
      EnclosureInput.attach(pad,items,ids=>{
        if (ids?.length) {
          (state.enclosureUndo ||= []).push([...state.marked]);
          state.marked = ids;
          for (const [i,item] of items.entries()) {
            const chosen = ids.includes(i);
            item.setAttribute("aria-pressed",String(chosen));
            item.setAttribute("aria-label",(i+1)+"ばんめの つぶ"+(chosen ? "、かこんだ" : ""));
          }
          panel.querySelector("#early-tens-enclosure-count").textContent = "しるし "+ids.length+"こ";
          panel.querySelector("#early-tens-undoLoop").disabled = false;
        }
        panel.querySelector("#early-tens-feedback").textContent = ids===null ? "はじめへ もどって、わを とじよう。" :
          ids.length===0 ? "つぶが なかに はいる ように かこもう。" : "";
        save();
      });
    }
  }

  function answer() {
    const q = row();
    const kind = phase();
    state.issue = check(q, kind, state);
    if (state.issue) {
      if (!["blank", "noPoint", "choose", "wholeNumber", "tenWhole", "restNumber"].includes(state.issue)) {
        state.level = Math.max(1, state.level);
        if (!symbolicTen() && !independentArithmetic()) state.open = true;
      }
      speak(feedbackText());
      return "early-tens-feedback";
    }
    const assisted = kind === "circle" && (!state.outcomes.length || state.enclosureAssist);
    state.levels.push(assisted ? Math.max(1,state.level) : state.level);
    Object.assign(state, { level: 0, open: false });
    if (["start", "jump", "locate"].includes(kind)) {
      state.landings.push(state.point);
      state.point = null;
      if ((kind === "jump" && state.landings.length <= q.jumps) || (kind === "locate" && state.landings.length === 1)) {
        speak(spoken());
        return "early-tens-prompt";
      }
    }
    state.phaseIndex++;
    speak(spoken());
    return "early-tens-prompt";
  }

  function handle(event) {
    const control = event.target.closest("button");
    if (!control || control.getAttribute("aria-disabled") === "true") return;
    const [action, value] = control.id.slice("early-tens-".length).split("-");
    if (action === "addBlock" && value !== undefined &&
        (phase() !== "fillTen" || Number(value) !== row().given + state.added)) return;
    let focus = control.id;
    if (["mark", "transfer", "point", "choice", "bundles", "loose", "addBlock", "undoBlock", "take"].includes(action)) state.issue = "";
    switch (action) {
      case "try": state.warmup = 1; focus = "early-tens-begin"; speak(spoken()); break;
      case "begin": delete state.warmup; focus = "early-tens-prompt"; speak(spoken()); break;
      case "addBlock":
        state.added++;
        if (value !== undefined) {
          const next = row().given + state.added;
          focus = next < 10 ? "early-tens-addBlock-"+next : "early-tens-check";
        }
        break;
      case "undoBlock": state.added--; break;
      case "mode": state.enclosureMode = drawingTen() ? "tap" : "draw"; break;
      case "undoLoop": state.marked = state.enclosureUndo?.pop() || state.marked; break;
      case "take":
      case "transfer":
      case "mark": {
        if (action === "mark") {
          (state.enclosureUndo ||= []).push([...state.marked]);
          state.enclosureAssist = true;
        }
        const n = Number(value);
        state.marked = state.marked.includes(n) ? state.marked.filter(i => i !== n) : [...state.marked, n];
        break;
      }
      case "point": state.point = Number(value); break;
      case "choice": state.choice = value; break;
      case "bundles":
      case "loose": state[action] += value === "add" ? 1 : -1; break;
      case "check": focus = answer(); break;
      case "hint":
        state.open = !state.open;
        state.level = Math.max(1, state.level);
        if ((symbolicTen() || independentArithmetic()) && state.open && state.level < 4) focus = "early-tens-aid";
        break;
      case "more": state.level = Math.min(4, state.level+1); focus = "early-tens-help"; break;
      case "next": state = fresh([...state.outcomes, state.levels]); focus = "early-tens-prompt"; speak(spoken()); break;
    }
    save();
    render(focus);
  }

  function route(app, stageIndex, say, shouldFocus, selected = "early-tens") {
    courseId = selected;
    const { title, stages } = course();
    index = stageIndex;
    speak = say;
    app.innerHTML = '<section class="lesson-panel early-tens-lesson" aria-label="'+title+'"></section>';
    panel = app.firstElementChild;
    const prior = load();
    if (index === undefined) {
      panel.innerHTML = '<a class="back-link" href="#home">もくじへ</a><h2 id="stage-title" tabindex="-1">'+title+'</h2>'+
        '<ul class="group-menu">'+stages.map(({ title, rows }, i) => '<li><a href="#'+courseId+'/'+(i+1)+'">'+title+'</a> <small>'+
          (prior[i]?.outcomes.length || 0)+' / '+rows.length+'もん</small></li>').join("")+
        '</ul>'+(courseId === "early-tens" ? '<a href="#numbers">もっと おおきい かずへ</a>' : "");
      if (shouldFocus) panel.querySelector("#stage-title").focus({ preventScroll: true });
      return null;
    }
    index = Math.max(0, Math.min(stages.length-1, index));
    state = prior[index] || fresh();
    if (!LessonRuns.ordinal && !prior[index] && ((index === 0 && tenCourse()) || lineIntro() || arithmeticIntro() || placeIntro() || compareIntro())) state.warmup = 0;
    panel.addEventListener("click", handle);
    // Chrome can suppress the first synthetic click after a drawing gesture.
    // Use the same tap-only guard for undo as for confirm; never act on a scroll.
    EnclosureInput.bindTouchConfirm(panel,"#early-tens-check,#early-tens-undoLoop:enabled",drawingTen,handle);
    const saveInput = event => {
      const field = event.target;
      if (!field.id.startsWith("early-tens-value-") || event.isComposing) return;
      const normalized = field.value.normalize("NFKC");
      if (["sumOrDifference", "tenPart", "tenRest"].includes(phase())) {
        const digits = normalized.trim();
        state.values[0] = /^\d{0,2}$/.test(digits) ? digits : "?";
        if (state.values[0] !== "?") field.value = digits;
      } else {
        field.value = normalized.replace(/[^0-9]/g, "").slice(0, field.maxLength);
        state.values[Number(field.id.at(-1))] = field.value;
      }
      state.issue = "";
      panel.querySelector("#early-tens-feedback").textContent = "";
      save();
    };
    panel.addEventListener("input", saveInput);
    panel.addEventListener("compositionend", saveInput);
    panel.addEventListener("keydown", event => {
      if (event.key !== "Enter" || event.isComposing || event.target.tagName !== "INPUT") return;
      event.preventDefault();
      const next = panel.querySelector("#early-tens-value-"+(Number(event.target.id.at(-1))+1));
      if (next) next.focus();
      else panel.querySelector("#early-tens-check").click();
    });
    render(shouldFocus ? "stage-title" : "");
    if (shouldFocus) speak(spoken());
    return index;
  }

  return { route, spoken };
})();
