"use strict";

const SansuContents = (() => {
  const grades = [
    [["かずと けいさん","group keep-count ordinal combine share-equally remain which-subtraction-part make-same-number equation-scene which-equation-part early-tens make-ten take-ten carry ten-bridge borrow queue three sugoroku numbers"],["かたち・ながさ・かさ","solid shape relative-place length capacity what-measure measure-tiles cover-colour"],["とけい","half minutes"],["たしかめ","sort review-one"]],
    [["数と 計算","place prep column place4 diagram parentheses-box strategy g2-add-estimate kuku g2-factor-pairs g2-equal-jumps fraction make-units g2-sort-groups g2-inverse-parts g2-number-range g2-group-count g2-hundreds-rest choose-operation"],["図形","rectangle g2-tiling box"],["時こく・長さ・かさ","time ruler long-length water day-span"],["データと まとめ","graph review graph-perspective"]],
    [["図形","triangle circle g3-motif"],["はかり方","weight measure-length g3-metric-compare time-calc"],["数と 計算","multiply g3-group-products written written-multiply division division-remainder unknown-equation g3-substitute grade-three-operations large-division large-number times-comparison split-division soroban-g3 decimal-meaning decimal-add-sub fraction-three"],["データ","bar-table"],["たしかめ","review-three"],["データの 活用","record-context paired-bars"]],
    [["図形","parallel-shapes solid-space g4-tile"],["はかり方","area-measure angle-size"],["数と 計算","division-column rounding multiples calculation-rules soroban-g4 large-numbers comma-place decimal-place grade-four-decimal-add-sub decimal-multiply decimal-divide fraction-meaning g4-fraction-build fraction-add-sub subtraction-check concept-bridges"],["変わり方","change-patterns g4-buy-now g4-every-box g4-build-general-rule"],["データと まとめ","line-graph g4-combined-chart grade-four-review"],["データの 活用","cross-classification"]],
    [["数と 計算","decimal-times number-representations number-groups decimal-structure decimal-multiplication decimal-division fraction-add-subtract g5-compare-converted"],["図形","shape-angles congruence circle-perimeter polygon-area box-volume prisms-cylinders g5-tile"],["測定","unit-speed g5-choose-unit"],["変化と 関係","percentage-ratio g5-ratio-two-bases match-patterns simple-proportion g5-wari"],["データ","average part-graphs stat-study-steps stat-questions fair-study-plan stat-record-analysis"],["たしかめ","grade-five-checkup"]],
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
  const nextStage = route => {
    const stages = stagesFor(route.split("/")[0]);
    const index = stages.findIndex(([id]) => id === route);
    return index < 0 ? undefined : stages[index+1];
  };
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

  function legacyStages() {
    const standalone = {group:GroupData, "keep-count":KeepCountData, "what-measure":WhatMeasureData, "parentheses-box":BoxInParenthesesData, "subtraction-check":SubtractionCheckData, "stat-study-steps":StatStudyStepsData, "stat-questions":StatQuestionsData, "fair-study-plan":FairStudyPlanData, "stat-record-analysis":StatRecordAnalysisData, ordinal:OrdinalData, combine:CombineData, remain:RemainData,
      "early-tens":EarlyTensData, carry:CarryData, borrow:BorrowData, queue:QueueData, three:ThreeData,
      sugoroku:SugorokuData, solid:SolidData, shape:ShapeData, length:LengthData, capacity:CapacityData,
      half:HalfClockData, minutes:MinuteClockData, sort:SortData, prep:PrepData, diagram:DiagramData,
      strategy:StrategyData, kuku:KukuData, fraction:FractionData, rectangle:RectangleData, box:BoxData,
      time:TimeData, ruler:RulerData, "long-length":LongLengthData, water:WaterData, "day-span":DaySpanData,
      graph:GraphData, review:ReviewData, "graph-perspective":GraphPerspectiveData, triangle:TriangleData,
      circle:CircleData, weight:WeightData, "measure-length":MeasureLengthData, "time-calc":TimeCalcData,
      multiply:MultiplyData, written:WrittenData, "written-multiply":WrittenMultiplyData, division:DivisionData,
      "split-division":SplitDivisionData, "record-context":RecordContextData, "paired-bars":PairedBarsData,
      "comma-place":CommaPlaceData, "cross-classification":CrossClassificationData, "case-repair":CaseRepairData,
      "compare-conditions":CompareConditionsData, "ten-bridge":BorrowData.bridge,
      "make-ten":EarlyTensData.makeTen, "take-ten":EarlyTensData.takeTen};
    const courses = {...standalone,...PlaceData.courses,...RelationData.courses,...SorobanData.units,
      ...NumberStructureData.courses,...GradeFourData.courses,...GradeFourNextLesson.courses,
      ...G2ActivitiesData.units,...G5TreatmentData.units,...GradeFiveData.courses,
      ...FractionOperationsData.units,...GradeSixGeometryLesson.units};
    return {...Object.fromEntries(Object.entries(courses).map(([id, value]) => [id,value.stages])),
      numbers:NumbersPracticeData.lessons};
  }
  const labels = {start:"はじめる",resume:"つづきから",again:"もういちど"};
  const actionIcon = {start:"play",resume:"resume",again:"again"};
  const summaryIds = new Set(["review-one","grade-four-review","grade-five-checkup","review-six"]);

  function legacyProgress(id, stageSets) {
    const key = PlaceData.courses[id]?.key || "sansu-hitotsuzutsu-" +
      (id === "numbers" ? "numbers-practice" : id) + "-v1";
    const record = read(id === "grade-five-checkup" ? "sansu-grade-five-checkup-v1" : key);
    const records = record.stages || record;
    const foundation = FoundationOperationsData[id];
    const foundationSave = foundation && read("sansu-hitotsuzutsu-foundation-operations-v1")[id];
    const base = legacySimple.has(id) || id === "half" || id === "minutes" ? read("sansu-hitotsuzutsu-v1") : {};
    const last = id === "column" ? record.latest : record.resume ?? base[id];
    function status(index) {
      if (id === "grade-four-review" || id === "grade-five-checkup") {
        return record.results?.length === 6 ? "complete" : record.started || record.results?.length ? "started" : "";
      }
      if (foundationSave) return foundationSave.index >= foundation.items.length ? "complete" : "started";
      const entry = id === "column" ? records[window.ColumnArithmetic.stages[index]?.id] : records[index];
      const stage = stageSets[id]?.[index];
      const size = (stage?.rows || stage?.items || stage?.values)?.length;
      if (entry?.complete === true || (id === "column" || GradeFiveData.courses?.[id]) && entry?.done || size && (["half","minutes"].includes(id) ? entry?.item :
        (entry?.outcomes || entry?.results)?.length) >= size || (id === "numbers" &&
        read("sansu-legacy-draft:numbers/"+(index+1)).complete)) return "complete";
      return entry && typeof entry === "object" || hasStage(id,last) && index === last ? "started" : "";
    }
    return status;
  }

  function actionLink(route, status, title, extraClass = "", content = "", unitReplay = false) {
    const replay = status.kind === "again" ? ' data-new-run="'+route+'"'+(unitReplay?' data-unit-run="true"':"") : "";
    return '<a class="contents-action '+extraClass+'" href="'+escape(status.href)+'"'+replay+'>'+
      content+'<span class="contents-button">'+MathIcons.action(actionIcon[status.kind])+'<span>'+labels[status.kind]+'</span></span>'+
      (content ? "" : '<span class="visually-hidden"> '+escape(title)+'</span>')+'</a>';
  }

  function render(host, grade, requestedUnit, focus) {
    rememberGrade(grade);
    const groups = grades[grade - 1];
    const openUnit = gradeOf(requestedUnit) === grade ? requestedUnit : null;
    const ids = groups.flatMap(([, entries]) => entries.split(" "));
    const stageSets = legacyStages();
    const status = new Map(ids.map(id => {
      const legacy = legacyProgress(id,stageSets);
      const entries = stagesFor(id).map(([route], i) => LessonRuns.status(route,legacy(i)));
      return [id,entries];
    }));
    const recent = ids.includes(visited.last?.[grade]) ? visited.last[grade] :
      ids.find(id => status.get(id).some(item => item.kind === "resume"));
    const recentSteps = status.get(recent) || [];
    const lastIndex = visited.stages?.[recent];
    const candidate = recentSteps[lastIndex]?.kind === "resume" ? lastIndex : recentSteps.findIndex(item => item.kind === "resume");
    const recentIndex = candidate < 0 ? lastIndex : candidate;
    const recentStep = stagesFor(recent)[recentIndex];
    const resume = recentStep && recentSteps[recentIndex].kind !== "start" ?
      '<div class="contents-resume">'+MathIcons.unit(recent,"")+'<div><strong>'+escape(registry.units[recent])+
      '</strong><span>'+escape(recentStep[1])+'</span></div>'+
      actionLink(recentStep[0],recentSteps[recentIndex],recentStep[1])+'</div>' : "";

    function unitRow(id, group) {
      const name = id === "grade-five-checkup" ? "5年生の まとめ" : registry.units[id];
      const illustration = MathIcons.unit(id,group);
      if (summaryIds.has(id)) {
        const actionable = id === "grade-four-review" || id === "grade-five-checkup";
        const progress = actionable ? LessonRuns.status(id,legacyProgress(id,stageSets)(0)) : {kind:"start",href:"#"+id};
        return '<div class="contents-unit-link" data-unit="'+id+'">'+
          actionLink(id,progress,name,"contents-nav-row",illustration+'<strong>'+escape(name)+'</strong>')+'</div>';
      }
      const steps = stagesFor(id);
      const unitStatuses = status.get(id);
      const complete = unitStatuses.filter(item => item.alreadyDone).length;
      const previous = unitStatuses.findIndex(item => item.kind === "resume");
      const next = unitStatuses.findIndex(item => !item.alreadyDone);
      const entry = previous >= 0 ? previous : next >= 0 ? next : 0;
      const primary = steps[entry];
      if (!primary) return "";
      return '<details class="contents-unit" data-unit="'+id+'" name="contents-unit"'+(id === openUnit ? " open" : "")+
        '><summary>'+illustration+'<span class="contents-unit-name"><strong>'+escape(name)+'</strong><small>'+
        (complete ? complete+' / '+steps.length+' おわり' : steps.length+' ステップ')+'</small></span>'+
        '<span class="contents-expand">'+MathIcons.action("choose")+'<span class="visually-hidden">ステップを えらぶ</span></span></summary>'+
        '<div class="contents-unit-start">'+actionLink(primary[0],unitStatuses[entry],primary[1],"contents-strong","",complete===steps.length)+'</div>'+
        '<ol class="contents-steps">'+steps.map(([route, title], index) =>
          '<li>'+actionLink(route,unitStatuses[index],title,"contents-nav-row",'<span class="contents-step-number" aria-hidden="true">'+
          (index+1)+'</span><strong>'+escape(title)+'</strong>')+'</li>').join("")+'</ol></details>';
    }

    host.innerHTML = '<section class="contents" aria-labelledby="contents-title"><h1 id="contents-title" tabindex="-1">さんすうの もくじ</h1>'+
      '<nav class="contents-grades" aria-label="学年を えらぶ">'+grades.map((_, index) =>
        '<a href="'+gradeHash(index + 1)+'"'+(index + 1 === grade ? ' aria-current="page"' : "")+'>'+MathIcons.grade(index+1)+
        '<strong>'+(index+1)+'年生</strong></a>').join("")+'</nav>'+
      '<div class="contents-body"><h2 tabindex="-1" id="contents-grade">'+grade+'年生の さんすう</h2>'+
      resume+groups.map(([title, entries]) => '<section class="contents-group"><h3>'+title+'</h3>'+
        entries.split(" ").map(id => unitRow(id,title)).join("")+'</section>').join("")+'</div>'+
      '<details class="contents-connections"><summary>先生・おうちの方</summary><nav aria-label="さんすうステップ">'+
      '<a href="https://yggdrasilw-spec.github.io/shogakusansu-trial/">算数ステップの 入口</a>'+
      '<a href="https://yggdrasilw-spec.github.io/shogakusansu-trial/checkup/">総チェックを はじめる</a></nav></details></section>';

    if (focus) {
      const target = openUnit && host.querySelector('[data-unit="'+openUnit+'"] > summary, [data-unit="'+openUnit+'"] > a');
      if (target) target.focus();
      else {
        host.querySelector("#contents-grade").focus({preventScroll:true});
        window.scrollTo(0,0);
      }
    }
  }

  return { legacyStages, gradeOf, gradeHash, hashFor, selectedGrade, rememberGrade, rememberStage, nextStage, render };
})();
