"use strict";

const SorobanLesson = (() => {
  const data = SorobanData;
  function storage(name, previous) {
    try {
      if (previous) LessonRuns.storage.setItem(name, JSON.stringify(previous));
      else return JSON.parse(LessonRuns.storage.getItem(name)) || {};
    } catch { /* A blocked store does not stop the current lesson. */ }
    return {};
  }
  function route(host, id, requested, speak, shouldFocus) {
    const course = data.units[id];
    const key = "sansu-hitotsuzutsu-" + id + "-v1";
    const book = storage(key);
    const stage = Math.max(0, Math.min(course.steps.length - 1, requested ?? book.resume ?? 0));
    const lesson = course.steps[stage];
    book.resume = stage;
    book.stages ??= {};
    const saved = book.stages[stage] ??= {index:0, results:{}};
    const persist = () => storage(key, book);
    const firstMoves = id === "soroban-g3" && stage === 0;
    const exchangeFive = id === "soroban-g3" && stage === 1;
    const exchangeTen = id === "soroban-g3" && stage === 2;
    const twoPlaces = id === "soroban-g3" && stage === 3;
    const decimalPlaces = id === "soroban-g3" && stage === 5;
    const twoRodExample = exchangeTen || twoPlaces || decimalPlaces;
    const tenThousand = id === "soroban-g3" && stage === 4;
    const hasExample = firstMoves || exchangeFive || twoRodExample || tenThousand;
    const transferRows = tenThousand ? [[3, "+", 5, 0, 4], [9, "-", 5, 0, 4], [1, "+", 6, 0, 4], [6, "-", 2, 0, 4]] :
      decimalPlaces ? [[3.2, "+", 0.2, 1], [5.8, "-", 0.3, 1], [2.7, "+", 0.5, 1], [4.2, "-", 0.5, 1]] :
      twoPlaces ? [[32, "+", 14], [87, "-", 23], [28, "+", 16], [83, "-", 27]] :
      exchangeTen ? [[7, "+", 5], [13, "-", 7], [9, "+", 6], [14, "-", 8]] :
      exchangeFive ? [[4, "+", 3], [6, "-", 4], [1, "+", 4], [7, "-", 3]] :
      [[2, "+", 1], [9, "-", 2], [1, "+", 5], [6, "-", 5]];
    const original = () => lesson.questions[saved.index];
    const transfer = () => data.problem(original().id + "/try", ...transferRows[saved.index]);
    const independent = () => lesson.independent || (hasExample && saved.transfer);
    const current = () => hasExample && saved.transfer ? transfer() : original();
    const offerTransfer = () => hasExample && !LessonRuns.ordinal && !saved.transfer && (saved.usedHint || saved.mistakes.length > 0) &&
      !saved.seenTransfer?.includes(transfer().id);
    let demo = 0;
    const exampleSteps = tenThousand ? [
      [1, "れいは 1万＋2万。万の位の下の珠1こは、10000。", "万の位を 2ふやす"],
      [3, "万の位に 1万の珠が3こ。3万は 30000。", "ひき算の れいへ"],
      [9, "つぎは 9万−3万。上の珠は5万、下の珠は1こで1万。", "万の位を 3へらす"],
      [6, "5万の珠と 1万の珠が残ったよ。6万は 60000。", "もんだいへ"],
    ] : decimalPlaces ? [
      [28, "れいは 2.8＋0.4。右の軸で 0.1を 4つ ふやしたいね。", "一の位に 1を 入れる"],
      [38, "左の軸に1を 入れたよ。1は 0.1が10こ分。0.4だけ ふやすには、右の軸から0.6を もどそう。", "十分の一の位から 0.6を もどす"],
      [32, "1 ふやして 0.6 もどすと、0.4 ふえる。2.8＋0.4は 3.2。", "ひき算の れいへ"],
      [20, "つぎは 2.0−0.1。右の軸に 取る珠が ないね。", "一の位の 1を もどす"],
      [10, "左の軸から1を 取ったよ。0.1だけ へらすには、右の軸に0.9を 入れよう。", "十分の一の位に 0.9を 入れる"],
      [19, "1 へらして 0.9 入れると、0.1 へる。2.0−0.1は 1.9。", "もんだいへ"],
    ] : twoPlaces ? [
      [12, "れいは 12＋21。21は、十が2つと 一が1つ。", "十の位を 2ふやす"],
      [32, "十の位を 2ふやしたよ。一の位は そのまま。", "一の位を 1ふやす"],
      [33, "一の位を 1ふやしたよ。12＋21は 33。", "ひき算の れいへ"],
      [84, "つぎは 84−23。23は、十が2つと 一が3つ。", "十の位を 2へらす"],
      [64, "十の位を 2へらしたよ。一の位は そのまま。", "一の位を 3へらす"],
      [61, "一の位を 3へらしたよ。84−23は 61。", "もんだいへ"],
    ] : exchangeTen ? [
      [8, "れいは 8＋2。一の位に2を そのまま 入れられないね。", "十の位に 1を 入れる"],
      [18, "十の位の1は、10だよ。2だけ ふやすために、一の位から8を もどそう。", "一の位から 8を もどす"],
      [10, "10 ふやして 8 もどすと、2 ふえる。8＋2は 10。", "ひき算の れいへ"],
      [10, "つぎは 10−1。一の位に 取る珠が ないね。", "十の位の 1を もどす"],
      [0, "10を 取ったよ。1だけ へらすために、一の位に9を 入れよう。", "一の位に 9を 入れる"],
      [9, "10 へらして 9 入れると、1 へる。10−1は 9。", "もんだいへ"],
    ] : exchangeFive ? [
      [4, "れいは 4＋1。下の珠は 4こ とも はりに よっているよ。", "上の 5の珠を よせる"],
      [9, "5を よせたよ。1だけ ふやすために、下の4を もどそう。", "下の 4こを もどす"],
      [5, "5 ふやして 4 もどすと、1だけ ふえる。4＋1は 5。", "もんだいへ"],
    ] : [
      [0, "珠を はりに よせるよ。", "下の珠を はりへ"],
      [1, "下の珠が はりに よった。1を あらわすよ。", "上の珠を はりへ"],
      [6, "上の珠も はりに よった。5と1で、6を あらわすよ。", "もんだいへ"],
    ];
    function example() {
      if (!demo) return saved.index === 0 && !saved.demoSeen ?
        '<button type="button" class="quiet-button sb-example-open" id="sb-example" data-sb="example">' +
        (tenThousand ? '万の珠の お手本を みる' :
          decimalPlaces ? '小数の 珠の 入れかえを みる' :
          twoPlaces ? '十と一を 分けて 動かす れいを みる' :
          exchangeTen ? '十の位との 珠の入れかえを みる' :
          exchangeFive ? '5と 1の珠の 入れかえを みる' : '珠の動かし方を みる') + '</button>' : "";
      const [value, description, action] = exampleSteps[demo - 1];
      const bead = (amount, y, active) => '<g' + (active ? ' class="near"' : '') +
        '><ellipse cx="50" cy="' + y + '" rx="22" ry="9"/><text x="50" y="' + (y + 5) + '">' + amount + '</text></g>';
      const rods = data.board(value, twoRodExample ? 2 : 1).reverse().map((digit, i) => {
        const decimalRod = decimalPlaces && i === 1;
        const lower = [1,2,3,4].map(n => {
          const active = n <= digit % 5;
          return bead(tenThousand ? "1万" : decimalRod ? "0.1" : "1", 66 + (n - 1) * 22 + (active ? 0 : 30), active);
        }).join("");
        return '<g transform="translate(' + (100 * i) + ' 0)"><path d="M50 5v178" stroke="#745139" stroke-width="3"/>' +
          '<path d="M12 53h76" stroke="#493627" stroke-width="6"/>' + bead(tenThousand ? "5万" : decimalRod ? "0.5" : "5", digit >= 5 ? 38 : 19, digit >= 5) +
          lower + (twoRodExample ? '<text class="sb-example-place" x="50" y="201">' + (decimalPlaces ? (decimalRod ? '0.1' : '1') : i === 0 ? '十' : '一') + '</text>' : '') + '</g>';
      }).join("");
      return '<section class="sb-example" aria-label="珠の動かし方の お手本"><p>お手本</p>' +
        '<svg' + (twoRodExample ? ' class="sb-example-wide" viewBox="0 0 200 210"' : ' viewBox="0 0 100 188"') +
        ' aria-hidden="true">' + rods + '</svg>' +
        '<p role="status">' + description + '</p><button type="button" class="quiet-button" id="sb-example" data-sb="example">' +
        action + '</button>' +
        (demo < exampleSteps.length ? '<button type="button" class="quiet-button" data-sb="close-example">とじる</button>' : "") + '</section>';
    }
    function exchangeNeedsUpper(step) {
      return (saved.rods[step.position] >= 5) !== (data.board(step.after, current().width)[step.position] >= 5);
    }
    function begin() {
      saved.rods = data.board(current().start, current().width);
      saved.checkpoint = 0;
      saved.trail = [];
      saved.attempts = 0;
      saved.usedHint = false;
      saved.mistakes = [];
      saved.feedback = "";
      saved.done = false;
    }
    if (!saved.rods) begin();

    host.innerHTML = '<div class="unit-bar sb-unit-bar"><a class="back-link" href="#home">もくじ</a><h1>' + course.title +
      '</h1></div><section class="lesson-panel" aria-labelledby="stage-title"><div class="lesson-header"><h2 id="stage-title">' +
      lesson.name + '</h2><div id="sb-progress" class="progress"></div></div><div id="sb-exercise"></div></section>' +
      '<details class="steps"><summary>やる ところを えらぶ</summary><div class="step-list">' +
      course.steps.map((s, i) => '<a class="step-button" href="#' + id + '/' + (i + 1) + '"' +
        (i === stage ? ' aria-current="step"' : '') + '>' + s.name + '</a>').join("") + '</div></details>';
    const shell = host.querySelector("#sb-exercise");

    function render(focus) {
      const q = current();
      host.querySelector("#sb-progress").textContent = (saved.index + 1) + " / " + lesson.questions.length;
      if (saved.finished) {
        const results = Object.values(saved.results);
        const count = (name) => results.filter(r => r.outcome === name).length;
        shell.innerHTML = '<div class="complete"><h3 id="sb-prompt" tabindex="-1">できたこと</h3>' +
          '<p>自力 ' + count("independent") + '問 ・ 見直して正解 ' + count("retry") +
          '問 ・ 手がかりを使って正解 ' + count("practice") + '問</p>' +
          '<div class="action-row"><button type="button" class="quiet-button" data-sb="restart" id="sb-restart">もう一度</button>' +
          (stage + 1 < course.steps.length ? '<a class="primary" href="#' + id + '/' + (stage + 2) + '">次のステップ</a>' :
            '<a class="primary" href="#grade/' + (id.endsWith("3") ? 3 : 4) + '/' + id + '">もくじに戻る</a>') + '</div></div>';
      } else {
        const step = independent() ? null : q.steps[saved.checkpoint];
        const message = step && tenThousand ? "1万を " + step.count + "こ " +
          (q.direction > 0 ? "たそう。" : "ひこう。") : step && decimalPlaces ? "0.1を " + step.count + "こ " +
          (q.direction > 0 ? "たそう。" : "ひこう。") : step ? data.placeName(q, step.position) + 'の位で ' + step.count +
          (q.direction > 0 ? " をたそう。" : " をひこう。") : "珠を動かして答えを作ろう。";
        const openHint = hasExample && hintOpen(step);
        const showBeadHint = openHint && !twoRodExample && (!tenThousand || saved.rods[0] !== step.after);
        const rodHint = twoRodExample && openHint ? placeHintPosition(step) : -1;
        const upperHint = showBeadHint && (exchangeFive || tenThousand ? exchangeNeedsUpper(step) : q.amount === 5);
        const rods = saved.rods.map((d, i) => {
          const name = data.placeName(q, i) + "の位";
          const smallRod = decimalPlaces && i === 0;
          const beadValue = n => tenThousand ? (n === 5 ? "5万" : "1万") : smallRod ? (n === 5 ? "0.5" : "0.1") : (n === 5 ? "5" : "1");
          const make = (n, active) => '<button type="button" class="sb-bead' + (showBeadHint &&
            (upperHint === (n === 5)) ? ' sb-bead-hint' : '') + '" data-sb="bead" data-rod="' + i +
            '" data-bead="' + n + '" id="sb-bead-' + i + '-' + n + '" aria-pressed="' + active + '" aria-label="' + name +
            'の' + (smallRod || tenThousand ? beadValue(n) + "の珠" + (n === 5 ? "" : " " + n + "番目") :
              n === 5 ? "5玉" : "1玉 " + n + "番目") + '"' + (saved.done ? ' disabled' : '') + '>' +
            beadValue(n) + '</button>';
          return '<div class="sb-rod' + (step?.position === i && !saved.done ? ' sb-current' : '') +
            (rodHint === i ? ' sb-rod-hint' : '') +
            '" role="group" aria-label="' + name + '"><div class="sb-top">' + make(5, d >= 5) +
            '</div><div class="sb-beam" aria-hidden="true"></div><div class="sb-ones">' +
            [1,2,3,4].map(n => make(n,d % 5 >= n)).join("") + '</div><span class="sb-place">' + data.placeName(q, i) + '</span></div>';
        }).reverse().join("");
        shell.innerHTML = '<div class="question sb">' +
          (hasExample && saved.transfer ? '<p class="sb-scale">べつの もんだいを じぶんで</p>' : '') +
          '<h3 id="sb-prompt" tabindex="-1" data-read-question>' +
          q.expression + ' ＝ ？</h3><p class="sb-instruction" data-read-question>' + message + '</p>' +
          (id.endsWith("3") && stage === 0 ? '<p class="sb-scale" data-read-question>はりに 寄った珠を 数える。上の珠は5、下の珠は1。</p>' : "") +
          (decimalPlaces ? '<p class="sb-scale" data-read-question>左の軸は 一の位。右の軸は 十分の一の位。</p>' : '') +
          (tenThousand ? '<p class="sb-scale" data-read-question>千・百・十・一の位は 0。</p>' +
            '<dl class="sb-zero-places" aria-label="下の四つの位">' +
            ["千","百","十","一"].map(place => '<div><dt>' + place + '</dt><dd>0</dd></div>').join("") + '</dl>' :
            q.unit ? '<p class="sb-scale">表示していない小さい位は 0</p>' : '') +
          (hasExample && !saved.transfer && !saved.done ? example() : '') +
          '<div class="sb-board" role="group" aria-label="そろばん">' + rods + '</div>' +
          '<p class="result-slot" id="sb-help" role="status"' + (saved.done ? ' data-kind="success"' : '') + '>' + saved.feedback + '</p>' +
          '<div class="action-row">' + (saved.done ?
            (offerTransfer() ? '<button type="button" class="primary" id="sb-transfer" data-sb="transfer">べつの もんだいを じぶんで</button>' : '') +
            '<button type="button" class="' + (offerTransfer() ? 'quiet-button' : 'primary') + '" id="sb-next" data-sb="next" data-action="next">次へ</button>' :
            '<button type="button" class="quiet-button" id="sb-undo" data-sb="undo">一手もどす</button>' +
            (independent() ? '' : '<button type="button" class="quiet-button" id="sb-hint" data-sb="hint" data-action="hint" aria-expanded="'+
              hintOpen(step)+'">'+(hintOpen(step) ? '手がかりを とじる' : '手がかり')+'</button>') +
            '<button type="button" class="primary" id="sb-check" data-sb="check" data-action="check">たしかめる</button>') + '</div></div>';
      }
      if (focus) shell.querySelector("#" + focus)?.focus({preventScroll:true});
    }

    function tenHintPosition(step) {
      if (saved.rods[1] !== Math.floor(step.after / 10)) return 1;
      if (saved.rods[0] !== step.after % 10) return 0;
      return -1;
    }
    function placeHintPosition(step) {
      if (exchangeTen || step.exchange === "carry" || step.exchange === "borrow") return tenHintPosition(step);
      const other = 1 - step.position;
      const expected = data.board(step.after, current().width);
      if (saved.rods[other] !== expected[other]) return other;
      return saved.rods[step.position] === expected[step.position] ? -1 : step.position;
    }
    function hintText(step) {
      if (tenThousand) {
        const upper = exchangeNeedsUpper(step);
        const amount = upper ? "5万の珠" : "1万の珠";
        const current = upper ? saved.rods[0] >= 5 : saved.rods[0] % 5;
        const goal = upper ? step.after >= 5 : step.after % 5;
        if (current === goal) return "万の位を たしかめよう。";
        return "万の位の " + amount + "を " + (current < goal ? "はりに よせよう。" : "はりから はなそう。");
      }
      if (decimalPlaces) {
        const adding = current().direction > 0;
        const position = placeHintPosition(step);
        const crosses = step.exchange === "carry" || step.exchange === "borrow";
        if (position === -1) return "一の位と 十分の一の位を たしかめよう。";
        if (position === 1) return crosses ? (adding ? "一の位を 1ふやそう。" : "一の位を 1へらそう。") :
          "一の位の 珠を もとの位置へ もどそう。";
        if (crosses) return "十分の一の位の 0.1を " + (10 - step.count) + "こ " +
          (adding ? "へらそう。" : "ふやそう。");
        if (step.exchange === "five") return "右の軸で 0.5の珠と 0.1の珠を 入れかえよう。";
        return "右の軸の 0.1を " + step.count + "こ " + (adding ? "ふやそう。" : "へらそう。");
      }
      if (twoPlaces && step.exchange !== "carry" && step.exchange !== "borrow") {
        const position = placeHintPosition(step);
        if (position === -1) return "十の位と 一の位を たしかめよう。";
        const label = data.placeName(current(), position) + "の位";
        if (position !== step.position) return label + "の 珠を もとの位置へ もどそう。";
        if (step.exchange === "five") return label + "で、5の珠と 1の珠を 入れかえよう。";
        return label + "の数を " + step.count + (current().direction > 0 ? "ふやそう。" : "へらそう。");
      }
      if (exchangeTen || twoPlaces) {
        const position = tenHintPosition(step);
        const adding = current().direction > 0;
        if (position === 1) return adding ? "十の位を 1ふやそう。" : "十の位を 1へらそう。";
        if (position === 0) {
          const difference = 10 - step.count;
          return "10と " + step.count + "の ちがいは " + difference + "。一の位を " + difference +
            (adding ? "へらそう。" : "ふやそう。");
        }
        return "十の位と 一の位を たしかめよう。";
      }
      if (exchangeFive) {
        const upper = exchangeNeedsUpper(step);
        const row = upper ? "上の 5の珠" : "下の 1の珠";
        const toward = upper === (current().direction > 0);
        return row + "を " + (toward ? "はりに よせよう" : "はりから はなそう") + "。";
      }
      if (firstMoves) {
        const row = current().amount === 5 ? "上の 5の珠" : "下の 1の珠";
        const move = current().direction > 0 ? "はりに よせよう" : "はりから はなそう";
        return row + "を " + move + "。";
      }
      const from = data.placeName(current(), step.position) + "の位";
      const direction = current().direction > 0 ? "入れる" : "取る";
      const wording = {
        carry:"その位で入り切らないときは、左となりに1を入れ、もとの位から10との差を取ろう。",
        borrow:"その位で取り切れないときは、左となりの1を取って、もとの位に10との差を入れよう。",
        five:"1玉5つ分の大きさは5玉1つ。5玉と1玉を組みかえよう。",
        "":from + "で、はりに寄った珠を見て、必要な分を" + direction + "。",
      };
      return wording[step.exchange];
    }
    function hintOpen(step) {
      return Boolean(step && saved.usedHint && saved.feedback === hintText(step));
    }
    function check() {
      const q = current();
      const step = independent() ? null : q.steps[saved.checkpoint];
      const goal = step?.after ?? q.answer;
      const value = data.valueOf(saved.rods);
      saved.attempts++;
      if (value !== goal || !saved.trail.length) {
        const actual = data.changedPlaces(step?.before ?? q.start, value, q.width);
        const intended = data.changedPlaces(step?.before ?? q.start, goal, q.width);
        const unmatched = actual.some(i => !intended.includes(i));
        const upperNeeded = step && ["carry","borrow"].includes(step.exchange) && intended.some(i => i > step.position && !actual.includes(i));
        const issue = !saved.trail.length ? "no-move" : unmatched ? "place" : upperNeeded ? "ten-exchange" :
          step?.exchange === "five" ? "five-exchange" : "value";
        saved.mistakes.push({at:saved.checkpoint, issue});
        saved.feedback = !saved.trail.length ? "まず、珠を動かそう。" :
          independent() ? "はりに寄った珠を、一の位から見直そう。" :
          unmatched && (twoPlaces || decimalPlaces) ? data.placeName(q, placeHintPosition(step)) + "の位の 珠を もとの位置へ もどそう。" :
          unmatched ? "動かす位を見直そう。" : exchangeTen ?
            (tenHintPosition(step) === 1 ? "十の位の 珠を 見直そう。" : "一の位の 珠を 見直そう。") :
          upperNeeded ? "左となりの位も見直そう。" :
          issue === "five-exchange" && exchangeFive ?
            (exchangeNeedsUpper(step) ? "上の 5の珠を みよう。" : "下の 1の珠を みよう。") :
          issue === "five-exchange" ? "5玉と1玉の組を見直そう。" : "はりに寄る珠をもう一度見よう。";
        return "sb-check";
      }
      if (step && saved.checkpoint < q.steps.length - 1) {
        saved.checkpoint++;
        saved.feedback = "この位はできたね。次の位を見よう。";
        return "sb-prompt";
      }
      saved.done = true;
      saved.feedback = "正解。珠で答えを作れたね。";
      saved.results[q.id] = {
        outcome:independent() && !saved.usedHint ? (saved.mistakes.length ? "retry" : "independent") : "practice",
        attempts:saved.attempts, hint:saved.usedHint, issues:saved.mistakes,
        actions:saved.trail.map(x => ({position:x.rod, bead:x.bead, before:x.before, after:x.after})),
      };
      return offerTransfer() ? "sb-transfer" : "sb-next";
    }

    shell.addEventListener("click", event => {
      const control = event.target.closest("[data-sb]");
      if (!control) return;
      let focus = control.id;
      if (control.dataset.sb === "example" && !saved.done && hasExample && !saved.transfer) {
        demo = (demo + 1) % (exampleSteps.length + 1);
        saved.usedHint = true;
        if (!demo) {
          saved.demoSeen = true;
          focus = "sb-prompt";
        }
      } else if (control.dataset.sb === "close-example") {
        saved.demoSeen = true;
        demo = 0;
        focus = "sb-prompt";
      } else if (control.dataset.sb === "restart") {
        delete saved.transfer;
        saved.index = 0;
        saved.finished = false;
        saved.results = {};
        begin();
        focus = "sb-prompt";
      } else if (control.dataset.sb === "transfer" && saved.done && offerTransfer()) {
        saved.seenTransfer ??= [];
        saved.seenTransfer.push(transfer().id);
        saved.transfer = true;
        begin();
        focus = "sb-prompt";
      } else if (control.dataset.sb === "next" && saved.done) {
        demo = 0;
        delete saved.transfer;
        if (saved.index + 1 === lesson.questions.length) saved.finished = true;
        else { saved.index++; begin(); }
        focus = "sb-prompt";
      } else if (!saved.done) {
        if (control.dataset.sb === "bead") {
          if (demo) saved.demoSeen = true;
          demo = 0;
          const rod = Number(control.dataset.rod), bead = Number(control.dataset.bead);
          const before = saved.rods[rod];
          const after = data.move(before, bead);
          saved.trail.push({rod, bead, before, after, checkpoint:saved.checkpoint});
          saved.rods[rod] = after;
          saved.feedback = "";
        } else if (control.dataset.sb === "undo") {
          const last = saved.trail.at(-1);
          if (last?.checkpoint === saved.checkpoint) {
            saved.trail.pop();
            saved.rods[last.rod] = last.before;
            saved.feedback = "一手もどしたよ。";
          } else saved.feedback = "この位では、まだ珠を動かしていないよ。";
        } else if (control.dataset.sb === "hint" && !independent()) {
          const step = current().steps[saved.checkpoint];
          if (hintOpen(step)) saved.feedback = "";
          else {
            saved.usedHint = true;
            saved.feedback = hintText(step);
            if (hasExample) speak(saved.feedback);
          }
        } else if (control.dataset.sb === "check") {
          focus = check();
        }
      }
      persist();
      render(focus);
      if (focus === "sb-prompt") speak(shell.querySelector("#sb-prompt").textContent);
      else if (focus === "sb-example" && demo) speak(shell.querySelector(".sb-example [role=status]").textContent);
    });
    persist();
    render(shouldFocus ? "sb-prompt" : "");
    if (shouldFocus) speak(shell.querySelector("#sb-prompt").textContent);
    return stage;
  }
  return {route};
})();
