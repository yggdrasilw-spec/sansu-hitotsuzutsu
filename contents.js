"use strict";

const SansuContents = (() => {
  const grades = [
    [["かずと けいさん","group ordinal combine share-equally remain equation-scene early-tens make-ten take-ten carry ten-bridge borrow queue three sugoroku numbers"],["かたち・ながさ・かさ","solid shape relative-place length capacity measure-tiles cover-colour"],["とけい","half minutes"],["たしかめ","sort review-one"]],
    [["数と 計算","place prep column place4 diagram strategy g2-add-estimate kuku g2-factor-pairs g2-equal-jumps fraction make-units g2-sort-groups g2-inverse-parts g2-number-range g2-group-count g2-hundreds-rest choose-operation"],["図形","rectangle g2-tiling box"],["時こく・長さ・かさ","time ruler long-length water day-span"],["データと まとめ","graph review graph-perspective"]],
    [["図形","triangle circle g3-motif"],["はかり方","weight measure-length g3-metric-compare time-calc"],["数と 計算","multiply g3-group-products written written-multiply division division-remainder unknown-equation g3-substitute grade-three-operations large-division large-number times-comparison split-division soroban-g3 decimal-meaning decimal-add-sub fraction-three"],["データ","bar-table"],["たしかめ","review-three"],["データの 活用","record-context paired-bars"]],
    [["図形","parallel-shapes solid-space g4-tile"],["はかり方","area-measure angle-size"],["数と 計算","division-column rounding multiples calculation-rules soroban-g4 large-numbers comma-place decimal-place grade-four-decimal-add-sub decimal-multiply decimal-divide fraction-meaning g4-fraction-build fraction-add-sub concept-bridges"],["変わり方","change-patterns g4-build-general-rule"],["データと まとめ","line-graph g4-combined-chart grade-four-review"],["データの 活用","cross-classification"]],
    [["数と 計算","decimal-times number-representations number-groups decimal-structure decimal-multiplication decimal-division fraction-add-subtract g5-compare-converted"],["図形","shape-angles congruence circle-perimeter polygon-area box-volume prisms-cylinders g5-tile"],["測定","unit-speed g5-choose-unit"],["変化と 関係","percentage-ratio g5-ratio-two-bases match-patterns simple-proportion g5-wari"],["データ","average part-graphs"],["たしかめ","grade-five-checkup"]],
    [["数と 計算","fraction-multiply fraction-divide fraction-distributive g6-fraction-laws letter-expressions"],["図形","circle-area shape-symmetry prism-volume scale-drawings approximate-measures"],["変化と関係","ratio proportional-change fraction-multiples"],["データと場合の数","counting-cases data-investigation g6-study-conditions"],["データの 活用","case-repair compare-conditions"],["たしかめ","review-six"]],
  ];
  const registry = SansuDbLinks;
  const gradeByUnit = new Map(grades.flatMap((groups, index) =>
    groups.flatMap(([, ids]) => ids.split(" ").map(id => [id, index + 1]))));
  const stagesByUnit = new Map();
  for (const step of registry.exerciseSteps) {
    const id = step[0].split("/")[0];
    if (!stagesByUnit.has(id)) stagesByUnit.set(id, []);
    stagesByUnit.get(id).push(step);
  }
  const settingsKey = "sansu-hitotsuzutsu-contents-v1";
  const read = (key) => {
    try { return JSON.parse(localStorage.getItem(key)) || {}; } catch { return {}; }
  };
  const visited = read(settingsKey);
  const selectedGrade = () => Number.isInteger(visited.grade) && grades[visited.grade - 1] ? visited.grade : 1;
  const gradeOf = id => gradeByUnit.get(id);
  const hashFor = id => "#grade/" + gradeOf(id) + "/" + id;
  const legacySimple = new Set(["numbers"]);
  const gradeHash = grade => "#grade/" + grade;
  const stagesFor = id => stagesByUnit.get(id) || [];
  const hasStage = (id, index) => Number.isInteger(index) && Boolean(stagesFor(id)[index]);
  const escape = text => String(text).replace(/[&<>"]/g, char => ({"&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;"})[char]);

  function store() {
    try { localStorage.setItem(settingsKey, JSON.stringify(visited)); } catch {}
  }

  function rememberGrade(grade) {
    if (visited.grade === grade) return;
    visited.grade = grade;
    store();
  }

  function rememberStage(id, index) {
    if (!hasStage(id, index)) return;
    visited.grade = gradeOf(id);
    (visited.stages ||= {})[id] = index;
    (visited.last ||= {})[visited.grade] = id;
    store();
  }

  function progressFor(id) {
    const steps = stagesFor(id);
    if (legacySimple.has(id)) {
      const previous = read("sansu-hitotsuzutsu-v1")[id];
      return { resume: hasStage(id, previous) ? previous : undefined, touched: new Set() };
    }

    const key = PlaceData.courses[id]?.key || "sansu-hitotsuzutsu-" + id + "-v1";
    const record = read(key);
    const records = record.stages || record;
    const touched = new Set();
    steps.forEach((_, index) => {
      const entry = id === "column" ? records[window.ColumnArithmetic.stages[index].id] : records[index];
      if (entry && typeof entry === "object") touched.add(index);
    });
    const last = id === "column" ? record.latest : record.resume ?? (["half","minutes"].includes(id) ? read("sansu-hitotsuzutsu-v1")[id] : undefined);
    const resume = hasStage(id, last) ? last : [...touched].at(-1);
    return { resume, touched };
  }

  function render(host, grade, requestedUnit, focus) {
    rememberGrade(grade);
    const groups = grades[grade - 1];
    const openUnit = gradeOf(requestedUnit) === grade ? requestedUnit : null;
    const ids = groups.flatMap(([, entries]) => entries.split(" "));
    const progress = new Map(ids.map(id => [id, progressFor(id)]));
    const recent = ids.includes(visited.last?.[grade]) ? visited.last[grade] :
      ids.find(id => progress.get(id).resume !== undefined);
    const resumeIndex = id => visited.stages?.[id] ?? progress.get(id).resume;
    const recentIndex = recent && resumeIndex(recent);
    const resume = recent && hasStage(recent, recentIndex) ?
      '<div class="contents-resume"><div><strong>'+escape(registry.units[recent])+'</strong><span>'+
      escape(stagesFor(recent)[recentIndex][1])+'</span></div><a class="primary" href="#'+stagesFor(recent)[recentIndex][0]+
      '">つづきから</a></div>' : "";

    function unitRow(id) {
      const name = escape(id === "grade-five-checkup" ? "まとめ" : registry.units[id]);
      if (id === "review-one" || id === "grade-four-review" || id === "grade-five-checkup" || id === "review-six") {
        return '<a class="contents-unit-link" data-unit="'+id+'" href="#'+id+'">'+name+'</a>';
      }
      const steps = stagesFor(id);
      const {touched} = progress.get(id);
      const current = resumeIndex(id);
      return '<details class="contents-unit" data-unit="'+id+'" name="contents-unit"'+(id === openUnit ? " open" : "")+
        '><summary><strong>'+name+'</strong><small>'+steps.length+' ステップ</small></summary>'+
        '<ol class="contents-steps">'+steps.map(([route, title], index) =>
          '<li><a href="#'+route+'"><span>'+escape(title)+'</span>'+
          (index === current ? '<small>つづき</small>' : touched.has(index) ? '<small>きろくあり</small>' : '')+
          '</a></li>').join("")+'</ol></details>';
    }

    host.innerHTML = '<section class="contents" aria-labelledby="contents-title"><h1 id="contents-title" tabindex="-1">さんすうの もくじ</h1>'+
      '<nav class="contents-grades" aria-label="学年を えらぶ">'+grades.map((entries, index) =>
        '<a href="'+gradeHash(index + 1)+'"'+(index + 1 === grade ? ' aria-current="page"' : '')+'><strong>'+
        (index + 1)+'年生</strong>'+(!entries.length ? '<small>じゅんび中</small>' : '')+'</a>').join("")+'</nav>'+
      '<nav class="contents-connections" aria-label="さんすうステップ">'+
      '<a href="https://yggdrasilw-spec.github.io/shogakusansu-trial/">算数ステップの 入口</a>'+
      '<a href="https://yggdrasilw-spec.github.io/shogakusansu-trial/checkup/">総チェックを はじめる</a></nav>'+
      '<div class="contents-body"><h2 tabindex="-1" id="contents-grade">'+grade+'年生の さんすう</h2>'+
      (groups.length ? resume+groups.map(([title, entries]) =>
        '<section class="contents-group"><h3>'+title+'</h3>'+entries.split(" ").map(unitRow).join("")+'</section>').join("")+
        (grade === 3 ? '<p class="contents-note">ほかの 単元は じゅんび中です。</p>' : '') :
        '<p class="contents-note">この 学年の れんしゅうは じゅんび中です。上から ほかの 学年を えらべます。</p>')+
      '</div></section>';

    if (focus) {
      const target = openUnit && host.querySelector('[data-unit="'+openUnit+'"] > summary, a[data-unit="'+openUnit+'"]');
      if (target) target.focus();
      else {
        host.querySelector("#contents-grade").focus({preventScroll:true});
        window.scrollTo(0,0);
      }
    }
  }

  return { gradeOf, gradeHash, hashFor, selectedGrade, rememberGrade, rememberStage, render };
})();
