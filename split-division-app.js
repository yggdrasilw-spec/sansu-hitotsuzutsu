"use strict";

const SplitDivisionLesson = (() => {
  const data = SplitDivisionData;
  const messages = {
    empty:"たば、ばら、全部の 3つを 書こう。",
    "tens-value":"十のたばは、十を ひとまとめとして 数えよう。",
    "tens-sharing":"十のたばを、一人分ずつ 見直そう。",
    "ones-sharing":"ばらを、一人分ずつ 見直そう。",
    combine:"一人分の 十のたばと ばらを、合わせよう。",
    allocation:"一人分ずつ くらべて、たばも ばらも 同じ数にしよう。",
    unused:"まだ 配っていない たばか ばらが あるよ。",
  };
  function route(host, requested, speak, shouldFocus) {
    const key = "sansu-hitotsuzutsu-split-division-v1";
    let book = {};
    try { book = JSON.parse(LessonRuns.storage.getItem(key)) || {}; } catch {}
    const index = Math.max(0, Math.min(1, requested ?? book.resume ?? 0));
    const stage = data.stages[index];
    book.resume = index;
    book.stages ??= {};
    const saved = book.stages[index] ??= {item:0, results:{}};
    const question = () => stage.rows[saved.item];
    const persist = () => { try { LessonRuns.storage.setItem(key, JSON.stringify(book)); } catch {} };
    const begin = () => {
      saved.values = ["","",""];
      saved.groups = Array.from({length:question().divisor}, () => ({tens:0, ones:0}));
      saved.kind = "tens";
      saved.log = [];
      saved.issues = [];
      saved.feedback = "";
      saved.done = false;
    };
    if (!saved.values) begin();
    const home = '#grade/3/split-division';
    host.innerHTML = '<div class="unit-bar"><a class="back-link" href="#home">もくじ</a><h1>' + data.title +
      '</h1></div><section class="lesson-panel" aria-labelledby="stage-title"><div class="lesson-header"><h2 id="stage-title">' +
      stage.title + '</h2><div id="sd-progress" class="progress"></div></div><div id="sd-exercise"></div></section>';
    const exercise = host.querySelector("#sd-exercise");
    const marks = (count, unit) => "<span class=\"sd-marks sd-" + unit + "\" aria-hidden=\"true\">" + "<i></i>".repeat(count) + "</span>";
    const left = kind => question()[kind] - saved.groups.reduce((sum, group) => sum + group[kind], 0);
    const warmup = SansuDbLinks.units["large-division"] ? "#large-division/1" : "#division/1";

    function render(focus) {
      const q = question();
      host.querySelector("#sd-progress").textContent = (saved.item + 1) + " / " + stage.rows.length;
      if (saved.complete) {
        const results = Object.values(saved.results);
        exercise.innerHTML = '<div class="complete"><h3 id="sd-prompt" tabindex="-1">できたこと</h3>' +
          '<p>自力 ' + results.filter(r => r.outcome === "independent").length + '問 ・ 見直して正解 ' +
          results.filter(r => r.outcome === "retry").length + '問 ・ 操作練習 ' +
          results.filter(r => r.outcome === "practice").length + '問</p><div class="action-row">' +
          '<button type="button" class="quiet-button" id="sd-restart" data-sd="restart">もう一度</button>' +
          (index ? '<a class="primary" href="' + home + '">もくじに戻る</a>' :
            '<a class="primary" href="#split-division/2">別の問題を 自分で解く</a>') + '</div></div>';
      } else {
        const kinds = ["tens","ones"];
        exercise.innerHTML = '<div class="question sd"><h3 id="sd-prompt" tabindex="-1" data-read-question>' +
          q.total + ' ÷ ' + q.divisor + ' ＝ ？</h3><p class="sd-instruction" data-read-question>' +
          (stage.independent ? '一人分の 十のたばと ばらを 考え、全部の数を 書こう。' :
            '十のたばと ばらを それぞれ 同じ数ずつ 配ろう。') + '</p>' +
          (stage.independent ? '' : '<div class="sd-supply" role="group" aria-label="配るもの">' +
            kinds.map((k,i) => '<button type="button" class="quiet-button" id="sd-mode-' + k + '" data-sd="mode" data-kind="' +
              k + '" aria-pressed="' + (saved.kind === k) + '">' + (i ? "ばら" : "十のたば") +
              ' 残り ' + left(k) + '</button>').join("") + '</div><div class="sd-groups">' +
            saved.groups.map((g,i) => '<button type="button" class="quiet-button" id="sd-group-' + i + '" data-sd="give" data-index="' + i + '">' +
              '<strong>' + (i + 1) + '人目</strong><span>十のたば ' + g.tens + '</span>' + marks(g.tens,'tens') + '<span>ばら ' + g.ones + '</span>' + marks(g.ones,'ones') + '</button>').join("") +
            '</div>') + '<form id="sd-form"><div class="sd-inputs">' +
            ["一人分の 十のたば","一人分の ばら","一人分の 全部"].map((name,i) =>
              '<label>' + name + '<input id="sd-answer-' + i + '" inputmode="numeric" maxlength="3"' + (saved.done ? ' readonly' : '') + '></label>').join("") +
            '</div><p id="sd-help" class="result-slot" role="status"' + (saved.done ? ' data-kind="success"' : '') + '>' + saved.feedback +
            '</p><div class="action-row">' + (saved.done ? '<button type="button" class="primary" id="sd-next" data-sd="next" data-action="next">次へ</button>' :
              (stage.independent ? '' : '<button type="button" class="quiet-button" id="sd-undo" data-sd="undo">配る前に 一手もどす</button>') +
              '<button type="submit" class="primary" id="sd-check" data-action="check">たしかめる</button>') + '</div></form>' +
            '<p class="sd-link"><a class="back-link" href="' + (index ? '#split-division/1' : warmup) + '">' +
              (index ? 'たばを配る 練習へ' : 'わり算を おさらい') + '</a></p></div>';
        saved.values.forEach((value,i) => { exercise.querySelector("#sd-answer-" + i).value = value; });
      }
      if (focus) exercise.querySelector("#" + focus)?.focus({preventScroll:true});
    }
    exercise.addEventListener("input", event => {
      const match = /^sd-answer-([0-2])$/.exec(event.target.id);
      if (!match) return;
      saved.values[Number(match[1])] = event.target.value;
      persist();
    });
    exercise.addEventListener("submit", event => {
      event.preventDefault();
      if (saved.done) return;
      const q = question();
      let issue = data.issue(q, saved.values);
      if (!stage.independent && (left("tens") || left("ones"))) issue = "unused";
      else if (!stage.independent && saved.groups.some(g => g.tens !== q.perTens || g.ones !== q.perOnes)) issue = "allocation";
      if (issue) {
        saved.issues.push(issue);
        saved.feedback = stage.independent ? (issue === "empty" ? messages.empty : "一人分の たばと ばらを、もう一度 たしかめよう。") : messages[issue];
      } else {
        saved.done = true;
        saved.feedback = "正解。一人分を 作れたね。";
        saved.results[q.total + ":" + q.divisor] = {
          outcome:stage.independent ? (saved.issues.length ? "retry" : "independent") : "practice",
          issues:saved.issues, placements:saved.log,
        };
      }
      persist();
      render(saved.done ? "sd-next" : "sd-check");
    });
    exercise.addEventListener("click", event => {
      const button = event.target.closest("[data-sd]");
      if (!button) return;
      const action = button.dataset.sd;
      let focus = button.id;
      if (action === "restart") {
        saved.item = 0;
        saved.complete = false;
        saved.results = {};
        begin();
        focus = "sd-prompt";
      } else if (action === "next" && saved.done) {
        if (saved.item + 1 === stage.rows.length) saved.complete = true;
        else { saved.item++; begin(); }
        focus = "sd-prompt";
      } else if (action === "mode") saved.kind = button.dataset.kind;
      else if (action === "give" && !saved.done) {
        const i = Number(button.dataset.index);
        if (left(saved.kind) > 0) {
          saved.groups[i][saved.kind]++;
          saved.log.push({person:i, part:saved.kind});
          saved.feedback = "";
        } else saved.feedback = "そのまとまりは 全部 配ったよ。";
      } else if (action === "undo") {
        const last = saved.log.pop();
        if (last) saved.groups[last.person][last.part]--;
        saved.feedback = last ? "一手もどしたよ。" : "まだ 配っていないよ。";
      }
      persist();
      render(focus);
      if (focus === "sd-prompt") speak(exercise.querySelector("#sd-prompt").textContent);
    });
    persist();
    render(shouldFocus ? "sd-prompt" : "");
    if (shouldFocus) speak(exercise.querySelector("#sd-prompt").textContent);
    return index;
  }
  return {route};
})();
