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
    const transferRows = [[2, "+", 1], [9, "-", 2], [1, "+", 5], [6, "-", 5]];
    const original = () => lesson.questions[saved.index];
    const transfer = () => data.problem(original().id + "/try", ...transferRows[saved.index]);
    const independent = () => lesson.independent || (firstMoves && saved.transfer);
    const current = () => firstMoves && saved.transfer ? transfer() : original();
    const offerTransfer = () => firstMoves && !LessonRuns.ordinal && !saved.transfer && (saved.usedHint || saved.mistakes.length > 0) &&
      !saved.seenTransfer?.includes(transfer().id);
    let demo = 0;
    function example() {
      if (!demo) return saved.index === 0 && !saved.demoSeen ?
        '<button type="button" class="quiet-button sb-example-open" id="sb-example" data-sb="example">珠の動かし方を みる</button>' : "";
      const description = ["珠を はりに よせるよ。", "下の珠が はりに よった。1を あらわすよ。",
        "上の珠も はりに よった。5と1で、6を あらわすよ。"][demo - 1];
      return '<section class="sb-example" aria-label="珠の動かし方の お手本"><p>お手本</p>' +
        '<svg viewBox="0 0 100 188" aria-hidden="true"><path d="M50 5v178" stroke="#745139" stroke-width="3"/>' +
        '<path d="M12 53h76" stroke="#493627" stroke-width="6"/>' +
        '<g class="sb-example-five' + (demo === 3 ? ' near' : '') + '"><ellipse cx="50" cy="19" rx="22" ry="10"/>' +
        '<text x="50" y="24">5</text></g><g class="sb-example-one' + (demo >= 2 ? ' near' : '') +
        '"><ellipse cx="50" cy="92" rx="22" ry="10"/><text x="50" y="97">1</text></g>' +
        [118, 144, 170].map(y => '<ellipse cx="50" cy="' + y + '" rx="22" ry="10"/>' +
          '<text x="50" y="' + (y + 5) + '">1</text>').join("") + '</svg>' +
        '<p role="status">' + description + '</p><button type="button" class="quiet-button" id="sb-example" data-sb="example">' +
        ["下の珠を はりへ", "上の珠を はりへ", "もんだいへ"][demo - 1] + '</button>' +
        (demo < 3 ? '<button type="button" class="quiet-button" data-sb="close-example">とじる</button>' : "") + '</section>';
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
        const message = step ? data.placeName(q, step.position) + 'の位で ' + step.count +
          (q.direction > 0 ? " をたそう。" : " をひこう。") : "珠を動かして答えを作ろう。";
        const showBeadHint = firstMoves && hintOpen(step);
        const rods = saved.rods.map((d, i) => {
          const name = data.placeName(q, i) + "の位";
          const make = (n, active) => '<button type="button" class="sb-bead' + (showBeadHint &&
            ((q.amount === 5) === (n === 5)) ? ' sb-bead-hint' : '') + '" data-sb="bead" data-rod="' + i +
            '" data-bead="' + n + '" id="sb-bead-' + i + '-' + n + '" aria-pressed="' + active + '" aria-label="' + name +
            'の' + (n === 5 ? "5玉" : "1玉 " + n + "番目") + '"' + (saved.done ? ' disabled' : '') + '>' +
            (n === 5 ? '5' : '1') + '</button>';
          return '<div class="sb-rod' + (step?.position === i && !saved.done ? ' sb-current' : '') +
            '" role="group" aria-label="' + name + '"><div class="sb-top">' + make(5, d >= 5) +
            '</div><div class="sb-beam" aria-hidden="true"></div><div class="sb-ones">' +
            [1,2,3,4].map(n => make(n,d % 5 >= n)).join("") + '</div><span class="sb-place">' + data.placeName(q, i) + '</span></div>';
        }).reverse().join("");
        shell.innerHTML = '<div class="question sb">' +
          (firstMoves && saved.transfer ? '<p class="sb-scale">べつの もんだいを じぶんで</p>' : '') +
          '<h3 id="sb-prompt" tabindex="-1" data-read-question>' +
          q.expression + ' ＝ ？</h3><p class="sb-instruction" data-read-question>' + message + '</p>' +
          (id.endsWith("3") && stage === 0 ? '<p class="sb-scale" data-read-question>はりに 寄った珠を 数える。上の珠は5、下の珠は1。</p>' : "") +
          (q.unit ? '<p class="sb-scale">表示していない小さい位は 0</p>' : '') +
          (firstMoves && !saved.transfer && !saved.done ? example() : '') +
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

    function hintText(step) {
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
          unmatched ? "動かす位を見直そう。" : upperNeeded ? "左となりの位も見直そう。" :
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
      if (control.dataset.sb === "example" && !saved.done && firstMoves && !saved.transfer) {
        demo = (demo + 1) % 4;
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
            if (firstMoves) speak(saved.feedback);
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
