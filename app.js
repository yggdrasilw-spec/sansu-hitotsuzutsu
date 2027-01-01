"use strict";

const app = document.querySelector("#app");
const attempts = LessonRuns.attach(app);
SansuActionGuide.attach(app);
const exerciseContents = document.querySelector("#exercise-contents");
const replayLabel = document.querySelector("#lesson-repeat-label");
replayLabel.hidden = !LessonRuns.ordinal;
const variationLabel = LessonRuns.variationLabel();
if (variationLabel) replayLabel.textContent = variationLabel;
exerciseContents.insertAdjacentHTML("afterbegin", MathIcons.action("book"));
document.querySelector("#read-aloud").insertAdjacentHTML("afterbegin", MathIcons.action("listen"));
let currentExercise;
let lectureReview;
const storageKey = "sansu-hitotsuzutsu-v1";
let saved = {};
try {
  const stored = JSON.parse(localStorage.getItem(storageKey));
  if (stored && typeof stored === "object") saved = stored;
} catch {}

const state = { unit:null, stage:0, item:0, choice:null, hint:0, feedback:null, complete:false, groups:0 };

function persist() {
  try { localStorage.setItem(storageKey, JSON.stringify(saved)); } catch {}
}

const speak = SansuLearningControls.speak;

function point(angle, radius) {
  return { x:120+Math.sin(angle*Math.PI/180)*radius, y:120-Math.cos(angle*Math.PI/180)*radius };
}

function hand(angle, length, color, width, opacity = 1) {
  const end = point(angle, length);
  return '<line x1="120" y1="120" x2="'+end.x+'" y2="'+end.y+'" stroke="'+color+'" stroke-width="'+width+'" stroke-linecap="round" opacity="'+opacity+'"/>';
}

function clock(h,m,config={}) {
  const { faceOnly=false, shortOnly=false, selected=null, showMinuteScale=false, clue=0, hourOffset=m/60, simple=false, placed=null, focusHand=null, fineTicks=false, markedMinute=null } = config;
  const fragments = ['<svg class="clock-art" viewBox="0 0 240 240" aria-hidden="true"><circle cx="120" cy="120" r="111" fill="#fff" stroke="#91afd6" stroke-width="3"/>'];
  for (let i=0;i<60;i++) {
    if (simple && i%5) continue;
    const main=i%5===0;
    const inner=point(i*6,main?94:100), outer=point(i*6,106);
    const focus=(faceOnly && i===m) || i===markedMinute || (clue>=2 && showMinuteScale && main);
    fragments.push('<line x1="'+inner.x+'" y1="'+inner.y+'" x2="'+outer.x+'" y2="'+outer.y+'" stroke="'+(focus?"#bf690f":main?"#4a6d9b":fineTicks?"#6683a8":"#a9bcd4")+'" stroke-width="'+(focus?5:main?3:fineTicks?2:1.4)+'" stroke-linecap="round"/>');
  }
  for (let i=1;i<=12;i++) {
    const {x,y}=point(i*30,79);
    fragments.push('<text x="'+x+'" y="'+y+'" text-anchor="middle" dominant-baseline="central" fill="#19385d" font-family="Segoe UI,sans-serif" font-weight="700" font-size="19">'+i+'</text>');
  }
  if (!faceOnly) {
    const [shortAngle,longAngle] = placed ? [placed[0] == null ? null : placed[0]*15,placed[1] == null ? null : placed[1]*30] : [(h+hourOffset)*30,m*6];
    const short = shortAngle === null ? "" : hand(shortAngle,simple?43:54,"#2155a9",clue===1 || focusHand==="short"?12:9,focusHand==="long"?0.65:1);
    const long = shortOnly ? (selected === null ? "" : hand(selected*6,89,"#a95314",5)) :
      longAngle === null ? "" : hand(longAngle,simple?67:89,"#a95314",clue>=2 || focusHand==="long"?8:5,focusHand==="short"?0.65:1);
    fragments.push(simple || fineTicks ? long+short : short+long);
    fragments.push('<circle cx="120" cy="120" r="5" fill="#17385e"/>');
  }
  fragments.push("</svg>");
  return fragments.join("");
}

function clockDescription(h,m,offset=m/60) {
  const hour = offset===0 ? h+"を さす みじかい はり" : h+"と "+nextHour(h)+"の あいだの みじかい はり";
  const start = Math.floor(m/5) || 12;
  return hour+"。ながい はりは "+start+"の めもり"+(m%5?"から "+m%5+"こ すすんだ ところ。":"。");
}

function resetItem() {
  state.starterOpen = false;
  state.starterUsed = false;
  state.choice=null;
  state.hint=0;
  state.hintClosed=false;
  state.feedback=null;
  state.groups=0;
  state.wrong=false;
  state.model=false;
}

function addDbReturn(unit, stageIndex) {
  SansuContents.rememberStage(unit, stageIndex);
  const route = unit+"/"+(stageIndex+1);
  if (SansuDbLinks.exerciseSteps.some(([step]) => step === route)) currentExercise = route;
  const topic = new URLSearchParams(location.search).get("topic");
  const url = SansuDbLinks.dbUrl(unit+"/"+(stageIndex+1), topic);
  if (!url) return;
  const footer = document.createElement("div");
  footer.className = "lesson-db";
  const link = document.createElement("a");
  link.className = "back-link";
  link.href = url;
  link.textContent = "さんすうステップの この内容へ";
  const via = new URLSearchParams(location.search).get("via");
  if (via === "checkup" || via === "map") {
    const note = document.createElement("p");
    note.textContent = via === "checkup" ?
      "れんしゅうの あと、もとの 総チェックの タブへ。" :
      "れんしゅうの あと、もとの 学びのマップの タブへ。";
    footer.append(note);
  }
  footer.append(link);
  app.append(footer);
}

window.eduTeacherContext = () => {
  const unit = lectureReview?.unit || currentExercise || (/^#grade\/[1-6]$/.test(location.hash) ? location.hash.slice(1) : undefined);
  const mappings = SansuDbLinks.exerciseSteps.find(([route]) => route === unit)?.slice(2) || [];
  const topic = new URLSearchParams(location.search).get("topic");
  const concept = mappings.includes(topic) ? topic : mappings.length === 1 ? mappings[0] : undefined;
  const panel = app.querySelector(".lesson-panel");
  const marker = panel?.dataset;
  const progress = panel?.querySelector('#progress [aria-hidden].current');
  const slot = progress ? [...progress.parentElement.children].indexOf(progress) + 1 : undefined;
  const problem = marker?.reviewProblem || (state.unit ? "item-" + (state.item + 1) : slot ? "item-" + slot : undefined);
  const stateName = panel?.querySelector(".g5-worked-example[open]") ? "example" : marker?.reviewState || (!panel ? "entry"
    : panel.querySelector(".complete,[data-stage-complete]") ? "results"
    : panel.querySelector('details[open].comparison-hint,[aria-expanded="true"][data-action="hint"]') || state.unit && visibleLegacyHint() ? "hint"
    : state.unit && state.starterOpen ? "example"
    : state.unit && state.feedback === "correct" ? "correct"
    : state.unit && state.wrong ? "incorrect" : "question");
  return {unit, concept, problem, step:marker?.reviewStep || unit?.split("/").slice(1).join("-"),
    detail:lectureReview?.detail, state:stateName};
};

function route(shouldFocus = true) {
  if (!LessonRuns.followRoute()) return;
  attempts.reset();
  currentExercise = null;
  lectureReview = null;
  const [, id, part] = /^#([^/]+)(?:\/([^/]+))?/.exec(location.hash) || [];
  const grade = SansuContents.gradeOf(id);
  SansuLearningControls.startRoute(id, part);
  GradeOneReview.updateReturn();
  GradeSixReview.updateReturn();
  if (!grade) {
    state.unit = null;
    const match = /^#grade\/([1-6])(?:\/([a-z0-9-]+))?$/.exec(location.hash);
    SansuContents.render(app, match ? Number(match[1]) : SansuContents.selectedGrade(), match?.[2], shouldFocus);
    return;
  }
  SansuContents.rememberGrade(grade);
  routeLesson(shouldFocus);
  exerciseContents.href = SansuContents.hashFor(id);
  const hash = location.hash.slice(1);
  if (!currentExercise && /^(?:grade-four-review|grade-five-checkup|review-one\/mix|rectangle\/grid|(?:column|written|written-multiply)\/layout.*)$/.test(hash)) currentExercise = hash;
  if (currentExercise) attempts.watch(currentExercise,SansuContents.nextStage(currentExercise));
  for (const link of app.querySelectorAll('a[href="#home"]')) {
    link.href = SansuContents.hashFor(id);
    if (link.classList.contains("back-link") && /^もくじ/.test(link.textContent.trim())) link.classList.add("duplicate-contents");
  }
}

function routeLesson(shouldFocus) {
  const foundation = /^#(measure-tiles|cover-colour|make-units|equation-scene|make-same-number|which-subtraction-part|which-equation-part|share-equally|relative-place|g2-sort-groups|g2-inverse-parts|g3-substitute|g3-motif|g4-fraction-build|g5-compare-converted|g5-choose-unit|g5-ratio-two-bases|g6-fraction-laws|g6-study-conditions|g3-group-products|g3-metric-compare|g4-buy-now|g4-every-box|g4-build-general-rule|g4-combined-chart|g2-number-range|g2-group-count|g2-hundreds-rest|choose-operation)(?:\/1)?$/.exec(location.hash);
  if (foundation) {
    state.unit = null;
    const id = foundation[1];
    const stage = FoundationOperationsLesson.route(app,id,speak,shouldFocus);
    addDbReturn(id,stage);
    if (shouldFocus) window.scrollTo(0,0);
    return;
  }
  const numberStructure = /^#(large-division|large-number|times-comparison|bar-table|review-three|decimal-meaning|decimal-add-sub|fraction-three)(?:\/(\d+))?$/.exec(location.hash);
  if (numberStructure) {
    state.unit = null;
    const [, unit, step] = numberStructure;
    const stage = NumberStructureLesson.route(app, unit, step ? Number(step)-1 : undefined, speak, shouldFocus);
    if (stage !== null) addDbReturn(unit,stage);
    if (shouldFocus) window.scrollTo(0,0);
    return;
  }
  const storyPositioning = /^#column\/layout\/story(?:\/(\d+))?$/.exec(location.hash);
  if (storyPositioning) {
    state.unit = null;
    ColumnLesson.deactivate();
    const origin=storyPositioning[1];
    PositionLesson.route(app,"column-story",origin ? "column/"+origin : "column",speak,shouldFocus);
    if (shouldFocus) window.scrollTo(0,0);
    return;
  }
  if (location.hash === "#grade-five-checkup") {
    state.unit = null;
    GradeFiveCheckup.render(app,speak,shouldFocus);
    if (shouldFocus) window.scrollTo(0,0);
    return;
  }
  const gradeFive = /^#(decimal-times|shape-angles|congruence|circle-perimeter|unit-speed|polygon-area|percentage-ratio|number-representations|box-volume|prisms-cylinders|number-groups|average|part-graphs|match-patterns|simple-proportion|decimal-structure|decimal-multiplication|decimal-division|fraction-add-subtract)(?:\/(\d+))?$/.exec(location.hash);
  if (gradeFive) {
    state.unit = null;
    const [,unit,step] = gradeFive;
    const stage = GradeFiveLesson.route(app,unit,step ? Number(step)-1 : undefined,speak,shouldFocus);
    if (stage !== null) addDbReturn(unit,stage);
    if (shouldFocus) window.scrollTo(0,0);
    return;
  }
  const gradeFour = /^#(parallel-shapes|area-measure)(?:\/(\d+))?$/.exec(location.hash);
  if (gradeFour) {
    state.unit = null;
    const [, unit, step] = gradeFour;
    const stage = GradeFourLesson.route(app, unit, step ? Number(step)-1 : undefined, speak, shouldFocus);
    if (stage !== null) addDbReturn(unit,stage);
    if (shouldFocus) window.scrollTo(0,0);
    return;
  }
  if (location.hash==="#grade-four-review") {
    state.unit=null;
    GradeFourReviewLesson.route(app,speak,shouldFocus);
    if (shouldFocus) window.scrollTo(0,0);
    return;
  }
  const gradeFourNext = /^#(solid-space|division-column|angle-size|rounding|multiples|calculation-rules|change-patterns|large-numbers|line-graph|decimal-place|grade-four-decimal-add-sub|decimal-multiply|decimal-divide|fraction-meaning|fraction-add-sub|concept-bridges|grade-three-operations)(?:\/(\d+))?$/.exec(location.hash);
  if (gradeFourNext) {
    state.unit = null;
    const [, unit, step] = gradeFourNext;
    const twoDigits = lectureId==="divpen" && unit==="division-column" && step==="3" &&
      !LessonRuns.ordinal && new URLSearchParams(location.search).get("practice")!=="standard";
    const stage = GradeFourNextLesson.route(app, unit, step ? Number(step)-1 : undefined, speak, shouldFocus,twoDigits);
    if (stage !== null) addDbReturn(unit,stage);
    // Preserve the topic link, but never award completion of the regular stage.
    if (twoDigits) {
      currentExercise=null;
      if (stage===2) lectureReview={unit:"division-column/3",detail:"lecture-divpen"};
    }
    if (shouldFocus) window.scrollTo(0,0);
    return;
  }
  const positioning = /^#(column|written|written-multiply)\/layout(?:\/(\d+))?$/.exec(location.hash);
  if (positioning) {
    state.unit = null;
    ColumnLesson.deactivate();
    const [,unit,origin] = positioning;
    PositionLesson.route(app,unit,origin?unit+"/"+origin:unit,speak,shouldFocus);
    if (shouldFocus) window.scrollTo(0,0);
    return;
  }
  const soroban = /^#(soroban-g[34])(?:\/(\d+))?$/.exec(location.hash);
  if (soroban) {
    state.unit = null;
    const stage = SorobanLesson.route(app, soroban[1], soroban[2] ? Number(soroban[2])-1 : undefined, speak, shouldFocus);
    if (stage !== null) addDbReturn(soroban[1],stage);
    if (shouldFocus) window.scrollTo(0,0);
    return;
  }
  const compareConditions = /^#compare-conditions(?:\/(\d+))?$/.exec(location.hash);
  if (compareConditions) {
    state.unit = null;
    const page = compareConditions[1];
    const stage = CompareConditionsLesson.route(app,page ? Number(page)-1 : undefined,speak,shouldFocus);
    addDbReturn('compare-conditions',stage);
    if (shouldFocus) window.scrollTo(0,0);
    return;
  }
  const pairedBars = /^#paired-bars(?:\/(\d+))?$/.exec(location.hash);
  if (pairedBars) {
    state.unit = null;
    const page = pairedBars[1];
    const stage = PairedBarsLesson.route(app,page ? Number(page)-1 : undefined,speak,shouldFocus);
    addDbReturn('paired-bars',stage);
    if (shouldFocus) window.scrollTo(0,0);
    return;
  }
  const recordContext = /^#record-context(?:\/(\d+))?$/.exec(location.hash);
  if (recordContext) {
    state.unit = null;
    const page = recordContext[1];
    const stage = RecordContextLesson.route(app,page ? Number(page)-1 : undefined,speak,shouldFocus);
    addDbReturn('record-context',stage);
    if (shouldFocus) window.scrollTo(0,0);
    return;
  }
  const crossClassification = /^#cross-classification(?:\/(\d+))?$/.exec(location.hash);
  if (crossClassification) {
    state.unit = null;
    const page = crossClassification[1];
    const stage = CrossClassificationLesson.route(app,page ? Number(page)-1 : undefined,speak,shouldFocus);
    addDbReturn('cross-classification',stage);
    if (shouldFocus) window.scrollTo(0,0);
    return;
  }
  const g2Activities = /^#(g2-factor-pairs|g2-tiling|g2-equal-jumps|g2-add-estimate)(?:\/(\d+))?$/.exec(location.hash);
  if (g2Activities) {
    state.unit = null;
    const [,id,page] = g2Activities;
    const stage = G2ActivitiesLesson.route(app,id,page ? Number(page)-1 : undefined,speak,shouldFocus);
    addDbReturn(id,stage);
    if (shouldFocus) window.scrollTo(0,0);
    return;
  }
  const graphPerspective = /^#graph-perspective(?:\/(\d+))?$/.exec(location.hash);
  if (graphPerspective) {
    state.unit = null;
    const page = graphPerspective[1];
    const stage = GraphPerspectiveLesson.route(app,page ? Number(page)-1 : undefined,speak,shouldFocus);
    addDbReturn('graph-perspective',stage);
    if (shouldFocus) window.scrollTo(0,0);
    return;
  }
  const observation = /^#(day-span|case-repair)(?:\/(\d+))?$/.exec(location.hash);
  if (observation) {
    state.unit = null;
    const [, key, page] = observation;
    const lesson = key === 'day-span' ? DaySpanLesson : CaseRepairLesson;
    const stage = lesson.route(app,page ? Number(page)-1 : undefined,speak,shouldFocus);
    addDbReturn(key,stage);
    if (shouldFocus) window.scrollTo(0,0);
    return;
  }
  const gradeFiveTreatment = /^#(g5-wari|g5-tile|g4-tile)(?:\/(\d+))?$/.exec(location.hash);
  if (gradeFiveTreatment) {
    state.unit = null;
    const [, key, page] = gradeFiveTreatment;
    const stage = G5TreatmentLesson.route(app,key,page ? Number(page)-1 : undefined,speak,shouldFocus);
    addDbReturn(key,stage);
    if (shouldFocus) window.scrollTo(0,0);
    return;
  }
  const comma = /^#comma-place(?:\/(\d+))?$/.exec(location.hash);
  if (comma) {
    state.unit = null;
    const stage = CommaPlaceLesson.route(app, comma[1] ? Number(comma[1])-1 : undefined, speak, shouldFocus);
    if (stage !== null) addDbReturn("comma-place",stage);
    if (shouldFocus) window.scrollTo(0,0);
    return;
  }
  const splitDivision = /^#split-division(?:\/(\d+))?$/.exec(location.hash);
  if (splitDivision) {
    state.unit = null;
    const stage = SplitDivisionLesson.route(app, splitDivision[1] ? Number(splitDivision[1])-1 : undefined, speak, shouldFocus);
    if (stage !== null) addDbReturn("split-division",stage);
    if (shouldFocus) window.scrollTo(0,0);
    return;
  }
  const relation = /^#(division-remainder|unknown-equation)(?:\/(\d+))?$/.exec(location.hash);
  if (relation) {
    state.unit = null;
    const [,unit,part] = relation;
    const stage = RelationLesson.route(app,unit,part ? Number(part)-1 : undefined,speak,shouldFocus);
    if (stage !== null) addDbReturn(unit,stage);
    if (shouldFocus) window.scrollTo(0,0);
    return;
  }
  const division = /^#division(?:\/(\d+))?$/.exec(location.hash);
  if (division) {
    state.unit = null;
    const stage = DivisionLesson.route(app, division[1] ? Number(division[1])-1 : undefined, speak, shouldFocus);
    if (stage !== null) addDbReturn("division",stage);
    if (shouldFocus) window.scrollTo(0,0);
    return;
  }
  const writtenMultiply = /^#written-multiply(?:\/(\d+))?$/.exec(location.hash);
  if (writtenMultiply) {
    state.unit = null;
    const stage = WrittenMultiplyLesson.route(app, writtenMultiply[1] ? Number(writtenMultiply[1])-1 : undefined, speak, shouldFocus);
    if (stage !== null) addDbReturn("written-multiply",stage);
    if (shouldFocus) window.scrollTo(0,0);
    return;
  }
  const written = /^#written(?:\/(\d+))?$/.exec(location.hash);
  if (written) {
    state.unit = null;
    const stage = WrittenLesson.route(app, written[1] ? Number(written[1])-1 : undefined, speak, shouldFocus);
    if (stage !== null) addDbReturn("written",stage);
    if (shouldFocus) window.scrollTo(0,0);
    return;
  }
  const multiply = /^#multiply(?:\/(\d+))?$/.exec(location.hash);
  if (multiply) {
    state.unit = null;
    const stage = MultiplyLesson.route(app, multiply[1] ? Number(multiply[1])-1 : undefined, speak, shouldFocus);
    if (stage !== null) addDbReturn("multiply",stage);
    if (shouldFocus) window.scrollTo(0,0);
    return;
  }
  const timeCalc = /^#time-calc(?:\/(\d+))?$/.exec(location.hash);
  if (timeCalc) {
    state.unit = null;
    const stage = TimeCalcLesson.route(app, timeCalc[1] ? Number(timeCalc[1])-1 : undefined, speak, shouldFocus);
    if (stage !== null) addDbReturn("time-calc",stage);
    if (shouldFocus) window.scrollTo(0,0);
    return;
  }
  const measureLength = /^#measure-length(?:\/(\d+))?$/.exec(location.hash);
  if (measureLength) {
    state.unit = null;
    const stage = MeasureLengthLesson.route(app, measureLength[1] ? Number(measureLength[1])-1 : undefined, speak, shouldFocus);
    if (stage !== null) addDbReturn("measure-length",stage);
    if (shouldFocus) window.scrollTo(0,0);
    return;
  }
  const weight = /^#weight(?:\/(\d+))?$/.exec(location.hash);
  if (weight) {
    state.unit = null;
    const stage = WeightLesson.route(app, weight[1] ? Number(weight[1])-1 : undefined, speak, shouldFocus);
    if (stage !== null) addDbReturn("weight",stage);
    if (shouldFocus) window.scrollTo(0,0);
    return;
  }
  const circle = /^#circle(?:\/(\d+))?$/.exec(location.hash);
  if (circle) {
    state.unit = null;
    const stage = CircleLesson.route(app, circle[1] ? Number(circle[1])-1 : undefined, speak, shouldFocus);
    if (stage !== null) addDbReturn("circle",stage);
    if (shouldFocus) window.scrollTo(0,0);
    return;
  }
  const triangle = /^#triangle(?:\/(\d+))?$/.exec(location.hash);
  if (triangle) {
    state.unit = null;
    const stage = TriangleLesson.route(app, triangle[1] ? Number(triangle[1])-1 : undefined, speak, shouldFocus);
    if (stage !== null) addDbReturn("triangle",stage);
    if (shouldFocus) window.scrollTo(0,0);
    return;
  }
  const strategy = /^#strategy(?:\/(\d+))?$/.exec(location.hash);
  if (strategy) {
    state.unit = null;
    const stage = StrategyLesson.route(app, strategy[1] ? Number(strategy[1])-1 : undefined, speak, shouldFocus);
    if (stage !== null) addDbReturn("strategy",stage);
    if (shouldFocus) window.scrollTo(0,0);
    return;
  }
  const time = /^#time(?:\/(\d+))?$/.exec(location.hash);
  if (time) {
    state.unit = null;
    const stage = TimeLesson.route(app, time[1] ? Number(time[1])-1 : undefined, speak, shouldFocus);
    if (stage !== null) addDbReturn("time",stage);
    if (shouldFocus) window.scrollTo(0,0);
    return;
  }
  const longLength = /^#long-length(?:\/(\d+))?$/.exec(location.hash);
  if (longLength) {
    state.unit = null;
    const stage = LongLengthLesson.route(app, longLength[1] ? Number(longLength[1])-1 : undefined, speak, shouldFocus);
    if (stage !== null) addDbReturn("long-length", stage);
    if (shouldFocus) window.scrollTo(0,0);
    return;
  }
  const ruler = /^#ruler(?:\/(\d+))?$/.exec(location.hash);
  if (ruler) {
    state.unit = null;
    const stage = RulerLesson.route(app, ruler[1] ? Number(ruler[1])-1 : undefined, speak, shouldFocus);
    if (stage !== null) addDbReturn("ruler", stage);
    if (shouldFocus) window.scrollTo(0,0);
    return;
  }
  const water = /^#water(?:\/(\d+))?$/.exec(location.hash);
  if (water) {
    state.unit = null;
    const stage = WaterLesson.route(app, water[1] ? Number(water[1])-1 : undefined, speak, shouldFocus);
    if (stage !== null) addDbReturn("water", stage);
    if (shouldFocus) window.scrollTo(0,0);
    return;
  }
  const box = /^#box(?:\/(\d+))?$/.exec(location.hash);
  if (box) {
    state.unit = null;
    const stage = BoxLesson.route(app, box[1] ? Number(box[1])-1 : undefined, speak, shouldFocus);
    if (stage !== null) addDbReturn("box", stage);
    if (shouldFocus) window.scrollTo(0,0);
    return;
  }
  const rectangle = /^#rectangle(?:\/(\d+))?$/.exec(location.hash);
  if (rectangle) {
    state.unit = null;
    const stage = RectangleLesson.route(app, rectangle[1] ? Number(rectangle[1])-1 : undefined, speak, shouldFocus);
    if (stage !== null) addDbReturn("rectangle", stage);
    if (shouldFocus) window.scrollTo(0,0);
    return;
  }
  const kuku = /^#kuku(?:\/(\d+))?$/.exec(location.hash);
  if (kuku) {
    state.unit = null;
    const stage = KukuLesson.route(app, kuku[1] ? Number(kuku[1])-1 : undefined, speak, shouldFocus);
    if (stage !== null) addDbReturn("kuku", stage);
    if (shouldFocus) window.scrollTo(0,0);
    return;
  }
  const column = /^#column(?:\/(\d+))?$/.exec(location.hash);
  if (column) {
    state.unit = null;
    ColumnLesson.route(app, column[1] ? Number(column[1])-1 : undefined, speak, false, shouldFocus);
    return;
  }
  ColumnLesson.deactivate();
  const place = /^#(place4?)(?:\/(\d+))?$/.exec(location.hash);
  if (place) {
    state.unit = null;
    const stage = PlaceLesson.route(app, place[1], place[2] ? Number(place[2])-1 : undefined, speak, false, shouldFocus);
    addDbReturn(place[1], stage);
    if (shouldFocus) window.scrollTo(0,0);
    return;
  }
  const sugoroku = /^#sugoroku(?:\/(\d+))?$/.exec(location.hash);
  if (sugoroku) {
    state.unit = null;
    const stage = SugorokuLesson.route(app, sugoroku[1] ? Number(sugoroku[1])-1 : undefined, speak, shouldFocus);
    if (stage !== null) addDbReturn("sugoroku", stage);
    return;
  }
  const solid = /^#solid(?:\/(\d+))?$/.exec(location.hash);
  if (solid) {
    state.unit = null;
    const stage = SolidLesson.route(app, solid[1] ? Number(solid[1])-1 : undefined, speak, shouldFocus);
    if (stage !== null) addDbReturn("solid", stage);
    return;
  }
  const length = /^#length(?:\/(\d+))?$/.exec(location.hash);
  if (length) {
    state.unit = null;
    const stage = LengthLesson.route(app, length[1] ? Number(length[1])-1 : undefined, speak, shouldFocus);
    if (stage !== null) addDbReturn("length", stage);
    return;
  }
  const remain = /^#remain(?:\/(\d+))?$/.exec(location.hash);
  if (remain) {
    state.unit = null;
    const stage = RemainLesson.route(app, remain[1] ? Number(remain[1])-1 : undefined, speak, shouldFocus);
    if (stage !== null) addDbReturn("remain", stage);
    return;
  }
  const borrow = /^#(borrow|ten-bridge)(?:\/(\d+))?$/.exec(location.hash);
  if (borrow) {
    state.unit = null;
    const [, unit, number] = borrow;
    const stage = BorrowLesson.route(app, number ? Number(number)-1 : undefined, speak, shouldFocus, unit);
    if (stage !== null) addDbReturn(unit, stage);
    return;
  }
  const carry = /^#carry(?:\/(\d+))?$/.exec(location.hash);
  if (carry) {
    state.unit = null;
    const stage = CarryLesson.route(app, carry[1] ? Number(carry[1])-1 : undefined, speak, shouldFocus);
    if (stage !== null) addDbReturn("carry", stage);
    if (shouldFocus) window.scrollTo(0,0);
    return;
  }
  const capacity = /^#capacity(?:\/(\d+))?$/.exec(location.hash);
  if (capacity) {
    state.unit = null;
    const stage = CapacityLesson.route(app, capacity[1] ? Number(capacity[1])-1 : undefined, speak, shouldFocus);
    if (stage !== null) addDbReturn("capacity", stage);
    if (shouldFocus) window.scrollTo(0,0);
    return;
  }
  const three = /^#three(?:\/(\d+))?$/.exec(location.hash);
  if (three) {
    state.unit = null;
    const stage = ThreeLesson.route(app, three[1] ? Number(three[1])-1 : undefined, speak, shouldFocus);
    if (stage !== null) addDbReturn("three", stage);
    if (shouldFocus) window.scrollTo(0,0);
    return;
  }
  const earlyTens = /^#(early-tens|make-ten|take-ten)(?:\/(\d+))?$/.exec(location.hash);
  if (earlyTens) {
    state.unit = null;
    const stage = EarlyTensLesson.route(app, earlyTens[2] ? Number(earlyTens[2])-1 : undefined, speak, shouldFocus, earlyTens[1]);
    if (stage !== null) addDbReturn(earlyTens[1], stage);
    if (shouldFocus) window.scrollTo(0,0);
    return;
  }
  const sort = /^#sort(?:\/(\d+))?$/.exec(location.hash);
  if (sort) {
    state.unit = null;
    const stage = SortLesson.route(app, sort[1] ? Number(sort[1])-1 : undefined, speak, shouldFocus);
    if (stage !== null) addDbReturn("sort", stage);
    if (shouldFocus) window.scrollTo(0,0);
    return;
  }
  const combine = /^#combine(?:\/(\d+))?$/.exec(location.hash);
  if (combine) {
    state.unit = null;
    const stage = CombineLesson.route(app, combine[1] ? Number(combine[1])-1 : undefined, speak, shouldFocus);
    if (stage !== null) addDbReturn("combine", stage);
    if (shouldFocus) window.scrollTo(0,0);
    return;
  }
  const ordinal = /^#ordinal(?:\/(\d+))?$/.exec(location.hash);
  if (ordinal) {
    state.unit = null;
    const stage = OrdinalLesson.route(app, ordinal[1] ? Number(ordinal[1])-1 : undefined, speak, shouldFocus);
    if (stage !== null) addDbReturn("ordinal", stage);
    if (shouldFocus) window.scrollTo(0,0);
    return;
  }
  const fairStudyPlan = /^#fair-study-plan(?:\/(\d+))?$/.exec(location.hash);
  if (fairStudyPlan) {
    state.unit = null;
    const stage = FairStudyPlanLesson.route(app, fairStudyPlan[1] ? Number(fairStudyPlan[1])-1 : undefined, speak, shouldFocus);
    if (stage !== null) addDbReturn("fair-study-plan", stage);
    if (shouldFocus) window.scrollTo(0,0);
    return;
  }
  const statRecordAnalysis = /^#stat-record-analysis(?:\/(\d+))?$/.exec(location.hash);
  if (statRecordAnalysis) {
    state.unit = null;
    const stage = StatRecordAnalysisLesson.route(app, statRecordAnalysis[1] ? Number(statRecordAnalysis[1])-1 : undefined, speak, shouldFocus);
    if (stage !== null) addDbReturn("stat-record-analysis", stage);
    if (shouldFocus) window.scrollTo(0,0);
    return;
  }
  const statQuestions = /^#stat-questions(?:\/(\d+))?$/.exec(location.hash);
  if (statQuestions) {
    state.unit = null;
    const stage = StatQuestionsLesson.route(app, statQuestions[1] ? Number(statQuestions[1])-1 : undefined, speak, shouldFocus);
    if (stage !== null) addDbReturn("stat-questions", stage);
    if (shouldFocus) window.scrollTo(0,0);
    return;
  }
  const statStudySteps = /^#stat-study-steps(?:\/(\d+))?$/.exec(location.hash);
  if (statStudySteps) {
    state.unit = null;
    const stage = StatStudyStepsLesson.route(app, statStudySteps[1] ? Number(statStudySteps[1])-1 : undefined, speak, shouldFocus);
    if (stage !== null) addDbReturn("stat-study-steps", stage);
    if (shouldFocus) window.scrollTo(0,0);
    return;
  }
  const subtractionCheck = /^#subtraction-check(?:\/(\d+))?$/.exec(location.hash);
  if (subtractionCheck) {
    state.unit = null;
    const stage = SubtractionCheckLesson.route(app, subtractionCheck[1] ? Number(subtractionCheck[1])-1 : undefined, speak, shouldFocus);
    if (stage !== null) addDbReturn("subtraction-check", stage);
    if (shouldFocus) window.scrollTo(0,0);
    return;
  }
  const parenthesesBox = /^#parentheses-box(?:\/(\d+))?$/.exec(location.hash);
  if (parenthesesBox) {
    state.unit = null;
    const stage = BoxInParenthesesLesson.route(app, parenthesesBox[1] ? Number(parenthesesBox[1])-1 : undefined, speak, shouldFocus);
    if (stage !== null) addDbReturn("parentheses-box", stage);
    if (shouldFocus) window.scrollTo(0,0);
    return;
  }
  const whatMeasure = /^#what-measure(?:\/(\d+))?$/.exec(location.hash);
  if (whatMeasure) {
    state.unit = null;
    const stage = WhatMeasureLesson.route(app, whatMeasure[1] ? Number(whatMeasure[1])-1 : undefined, speak, shouldFocus);
    if (stage !== null) addDbReturn("what-measure", stage);
    if (shouldFocus) window.scrollTo(0,0);
    return;
  }
  const keepCount = /^#keep-count(?:\/(\d+))?$/.exec(location.hash);
  if (keepCount) {
    state.unit = null;
    const stage = KeepCountLesson.route(app, keepCount[1] ? Number(keepCount[1])-1 : undefined, speak, shouldFocus);
    if (stage !== null) addDbReturn("keep-count", stage);
    if (shouldFocus) window.scrollTo(0,0);
    return;
  }
  const group = /^#group(?:\/(\d+))?$/.exec(location.hash);
  if (group) {
    state.unit = null;
    const stage = GroupLesson.route(app, group[1] ? Number(group[1])-1 : undefined, speak, shouldFocus);
    if (stage !== null) addDbReturn("group", stage);
    if (shouldFocus) window.scrollTo(0,0);
    return;
  }
  const shape = /^#shape(?:\/(\d+))?$/.exec(location.hash);
  if (shape) {
    state.unit = null;
    const stage = ShapeLesson.route(app, shape[1] ? Number(shape[1])-1 : undefined, speak, shouldFocus);
    if (stage !== null) addDbReturn("shape", stage);
    if (shouldFocus) window.scrollTo(0,0);
    return;
  }
  const queue = /^#queue(?:\/(\d+))?$/.exec(location.hash);
  if (queue) {
    state.unit = null;
    const stage = QueueLesson.route(app, queue[1] ? Number(queue[1])-1 : undefined, speak, shouldFocus);
    if (stage !== null) addDbReturn("queue", stage);
    if (shouldFocus) window.scrollTo(0,0);
    return;
  }
  const gradeSixGeometry = /^#(circle-area|shape-symmetry|prism-volume|ratio|scale-drawings|counting-cases|proportional-change|data-investigation|approximate-measures|fraction-multiples|letter-expressions|fraction-distributive)(?:\/(\d+))?$/.exec(location.hash);
  if (gradeSixGeometry) {
    state.unit = null;
    const [, unit, step] = gradeSixGeometry;
    const stage = GradeSixGeometryLesson.route(app, unit, step ? Number(step)-1 : undefined, shouldFocus);
    if (stage !== null) addDbReturn(unit, stage);
    if (shouldFocus) window.scrollTo(0,0);
    return;
  }
  const fractionOperations = /^#(fraction-multiply|fraction-divide)(?:\/(\d+))?$/.exec(location.hash);
  if (fractionOperations) {
    state.unit = null;
    const [, unit, step] = fractionOperations;
    const stage = FractionOperationsLesson.route(app, unit, step ? Number(step)-1 : undefined, shouldFocus);
    if (stage !== null) addDbReturn(unit, stage);
    if (shouldFocus) window.scrollTo(0,0);
    return;
  }
  const fraction = /^#fraction(?:\/(\d+))?$/.exec(location.hash);
  if (fraction) {
    state.unit = null;
    const stage = FractionLesson.route(app, fraction[1] ? Number(fraction[1])-1 : undefined, speak, shouldFocus);
    if (stage !== null) addDbReturn("fraction", stage);
    if (shouldFocus) window.scrollTo(0,0);
    return;
  }
  const gradeSixReview = /^#review-six(?:\/([a-z][a-z0-9-]*|1))?$/.exec(location.hash);
  if (gradeSixReview) {
    state.unit = null;
    GradeSixReview.render(app, gradeSixReview[1], shouldFocus);
    if (gradeSixReview[1] === "1" || new URLSearchParams(location.search).has("topic")) addDbReturn("review-six", 0);
    if (shouldFocus) window.scrollTo(0,0);
    return;
  }
  const gradeOneReview = /^#review-one(?:\/([a-z]+|1))?$/.exec(location.hash);
  if (gradeOneReview) {
    state.unit = null;
    GradeOneReview.render(app, gradeOneReview[1], speak, shouldFocus);
    if (gradeOneReview[1] === "1" || new URLSearchParams(location.search).has("topic")) {
      addDbReturn("review-one", 0);
    }
    return;
  }
  const review = /^#review(?:\/(\d+))?$/.exec(location.hash);
  if (review) {
    state.unit = null;
    const stage = ReviewLesson.route(app, review[1] ? Number(review[1])-1 : undefined, speak, shouldFocus);
    if (stage !== null) addDbReturn("review", stage);
    if (shouldFocus) window.scrollTo(0,0);
    return;
  }
  const prep = /^#prep(?:\/(\d+))?$/.exec(location.hash);
  if (prep) {
    state.unit = null;
    const stage = PrepLesson.route(app, prep[1] ? Number(prep[1])-1 : undefined, speak, false, shouldFocus);
    addDbReturn("prep", stage);
    if (shouldFocus) window.scrollTo(0,0);
    return;
  }
  const graph = /^#graph(?:\/(\d+))?$/.exec(location.hash);
  if (graph) {
    state.unit = null;
    const stage = GraphLesson.route(app, graph[1] ? Number(graph[1])-1 : undefined, speak, false, shouldFocus);
    addDbReturn("graph", stage);
    if (shouldFocus) window.scrollTo(0,0);
    return;
  }
  const diagram = /^#diagram(?:\/(\d+))?$/.exec(location.hash);
  if (diagram) {
    state.unit = null;
    const stage = DiagramLesson.route(app, diagram[1] ? Number(diagram[1])-1 : undefined, speak, false, shouldFocus);
    addDbReturn("diagram", stage);
    if (shouldFocus) window.scrollTo(0,0);
    return;
  }
  const half = /^#half(?:\/(\d+))?$/.exec(location.hash);
  if (half) {
    state.unit = null;
    const stage = HalfClockLesson.route(app, half[1] ? Number(half[1])-1 : undefined, speak, shouldFocus);
    addDbReturn("half",stage);
    if (shouldFocus) window.scrollTo(0,0);
    return;
  }
  const minutes = /^#minutes(?:\/(\d+))?$/.exec(location.hash);
  if (minutes) {
    state.unit = null;
    const stage = MinuteClockLesson.route(app, minutes[1] ? Number(minutes[1])-1 : undefined, speak, shouldFocus);
    addDbReturn("minutes",stage);
    if (shouldFocus) window.scrollTo(0,0);
    return;
  }
  const match = /^#(numbers)(?:\/(\d+))?$/.exec(location.hash);
  if (!match) {
    state.unit = null;
    SansuContents.render(app, SansuContents.selectedGrade(), null, shouldFocus);
    return;
  }
  state.unit=match[1];
  const unit=units[state.unit];
  const savedIndex = Number.isInteger(saved[state.unit]) ? saved[state.unit] : 0;
  const requested = match[2] ? Number(match[2])-1 : savedIndex;
  state.stage=Math.min(Math.max(requested,0),unit.stages.length-1);
  if (NumbersPracticeData.lessons[state.stage]) {
    const stage = state.stage;
    state.unit = null;
    saved.numbers = stage;
    persist();
    NumbersPracticeLesson.route(app,stage,unit,speak,shouldFocus);
    addDbReturn("numbers",stage);
    if (shouldFocus) window.scrollTo(0,0);
    return;
  }
  state.item=0;
  state.complete=false;
  state.results=[];
  state.recovery=null;
  resetItem();
  try {
    const draft = JSON.parse(LessonRuns.storage.getItem("sansu-legacy-draft:"+state.unit+"/"+(state.stage+1)));
    if (draft && Number.isInteger(draft.item) && draft.item >= 0 && draft.item <= 2) Object.assign(state,draft);
  } catch {}
  saved[state.unit]=state.stage;
  persist();
  const steps=unit.stages.map(([title],index)=>'<button type="button" class="step-button" data-stage="'+index+'"'+(index===state.stage?' aria-current="step"':'')+'>'+title+'</button>').join("");
  app.innerHTML='<div class="unit-bar"><a class="back-link" href="#home">もくじ</a><h1>'+unit.title+'</h1></div><section class="lesson-panel" aria-labelledby="stage-title"><div class="lesson-header"><h2 id="stage-title">'+unit.stages[state.stage][0]+'</h2><div id="progress" class="progress"></div></div><div id="question"></div><p id="announcement" class="visually-hidden" role="status" aria-atomic="true"></p></section>'+
    '<details class="steps"><summary>やる ところを えらぶ</summary><div class="step-list">'+steps+'</div></details>';
  addDbReturn(state.unit, state.stage);
  renderQuestion(shouldFocus?"prompt":null);
  if (shouldFocus) {
    window.scrollTo(0,0);
    speak(document.querySelector("#prompt").textContent);
  }
}

function question() {
  const q = units[state.unit].stages[state.stage][1](state.item);
  return state.recovery === "retry" ? legacyVariant(q,2) : q;
}

function legacyResult() {
  return {firstIndependent:!state.recovery && !state.wrong && !state.hint && !state.starterUsed,
    supported:state.recovery === "retry", retryIndependent:state.recovery === "retry" && !state.wrong && !state.hint};
}

function rememberLegacyResult(result) {
  const key = state.unit+"/"+(state.stage+1);
  let ledger = saved.practiceResults ??= {};
  if (LessonRuns.ordinal) {
    try { ledger = JSON.parse(LessonRuns.storage.getItem("sansu-legacy-results")) || {}; } catch { ledger = {}; }
  }
  ledger[key] ??= [];
  const previous = ledger[key][state.item];
  ledger[key][state.item] = {
    firstIndependent:previous?.firstIndependent ?? result.firstIndependent,
    supported:previous?.supported || result.supported,
    retryIndependent:previous?.retryIndependent || result.retryIndependent,
  };
  if (LessonRuns.ordinal) {
    try { LessonRuns.storage.setItem("sansu-legacy-results",JSON.stringify(ledger)); } catch {}
  } else persist();
}

function passiveGroup(tens,ones,hundreds=0,removedTens=0,removedOnes=0) {
  const removed=removedTens||removedOnes?"。このうち 10のまとまり "+removedTens+"こ、ばら "+removedOnes+"こを とりのぞく。":"";
  return '<div class="field" role="img" aria-label="'+(hundreds?'100のまとまり '+hundreds+'こ、':'')+'10のまとまり '+tens+'こ、ばら '+ones+'こ'+removed+'">'+
    (hundreds?'<span class="hundred" aria-hidden="true">'+'<i></i>'.repeat(10)+'</span>':'')+
    Array.from({length:tens},(_,i)=>'<span class="ten'+(i>=tens-removedTens?' removed':'')+'" aria-hidden="true">'+'<i class="dot"></i>'.repeat(10)+'</span>').join("")+
    (ones?'<span class="loose" aria-hidden="true">'+Array.from({length:ones},(_,i)=>'<i class="dot'+(i>=ones-removedOnes?' removed':'')+'"></i>').join("")+'</span>':'')+'</div>';
}

function showBundles(total,hundreds=0) {
  return passiveGroup(Math.floor((total-hundreds*100)/10),total%10,hundreds);
}

function panel(content) { return '<div class="exercise-visual">'+content+'</div>'; }

function marker(value, text, className, index) {
  return '<button type="button" class="'+className+'" data-choice="'+index+'" id="pick-'+index+'" aria-pressed="'+(state.choice===value)+'"'+(state.feedback==="correct"?' disabled':'') +'> '+text+'</button>';
}

function positionTargets(q) {
  const v=q.visual;
  return q.options.map(({value,label},index)=>{
    const p=point(value*6,111);
    const dial=value/5||12;
    const showMinutes=v.choices.length>2 && (state.item===0 || visibleLegacyHint()>=2);
    return marker(value,v.choices.length===2?dial:showMinutes?value:"•","clock-target",index)
      .replace(' id="pick-'+index+'"',' id="pick-'+index+'" style="left:'+p.x/2.4+'%;top:'+p.y/2.4+'%" aria-label="'+(showMinutes?label:'もじばんの '+dial)+'"');
  }).join("");
}

function renderVisual(q) {
  const v=q.visual;
  const clue=visibleLegacyHint();
  if (v.type==="none") return "";
  if (v.type==="clock") {
    const description = v.faceOnly ? (v.m/5)+"の めもり" : clockDescription(v.h,v.m);
    return '<div class="clock-widget" role="img" data-read-question data-read-text="'+description+
      '" aria-label="'+description+'">'+clock(v.h,v.m,{...v,clue})+'</div>';
  }
  if (v.type==="hand") return '<div class="clock-widget interactive" role="group" aria-label="ながい はりの いち">'+
    clock(v.h,v.m,{ shortOnly:true,selected:state.choice,clue })+positionTargets(q)+'</div>';
  if (v.type==="bundles") {
    if (!v.groupable) return panel(showBundles(v.total,v.hundreds?1:0));
    const groups=state.groups;
    return panel(passiveGroup(groups,v.total-groups*10)+'<button type="button" class="quiet-button" data-action="group" id="group"'+(groups===Math.floor(v.total/10)||state.feedback==="correct"?' disabled':'')+'>10こで まとめる</button>');
  }
  if (v.type==="places") {
    const digits=String(v.n).split("");
    return '<div class="place-board">'+digits.map((digit,i)=>'<div><small>'+(v.unlabeled && !clue?'　':i?'一のくらい':'十のくらい')+'</small><strong>'+digit+'</strong></div>').join("")+'</div>';
  }
  if (v.type==="compare") {
    if (!clue) return "";
    return panel(v.values.map((num)=>'<div class="visual-note">'+num+showBundles(num)+'</div>').join(""));
  }
  if (v.type==="line") {
    const moving=v.move!==0;
    const targetIndex=v.target+v.move;
    return '<div class="number-line" aria-label="かずの せん">'+Array.from({length:8},(_,i)=>{
      const value=v.start+i*v.spacing;
      const label=i===v.target && !moving?"？":
        i===0||i===7||(moving && i===v.target)?value:"&nbsp;";
      const highlighted=i===v.target || (moving && clue>=2 && i>=Math.min(v.target,targetIndex) && i<=Math.max(v.target,targetIndex));
      return '<span class="tick'+(highlighted?' target':'')+'">'+label+'</span>';
    }).join("")+'</div>';
  }
  if (v.type==="sequence") return '<div class="number-line" aria-label="かずの ならび">'+v.values.map((num,i)=>'<span class="tick'+(i===v.missing?' target':'')+'">'+(i===v.missing?'？':num)+'</span>').join("")+'</div>';
  const equation='<div class="large-value" data-read-question>'+v.a+' '+v.symbol+' '+v.b+' ＝ ？</div>';
  if (!clue && (state.item>0 || state.recovery==="retry")) return panel(equation);
  const parts=v.subtract
    ? passiveGroup(Math.floor(v.a/10),v.a%10,0,v.bundled?v.b/10:0,v.bundled?0:v.b)+
      '<p class="visual-note">'+(v.bundled?'うすい まとまりを '+v.b/10+'こ':'うすい つぶを '+v.b+'こ')+' へらす</p>'
    : '<div class="addends">'+showBundles(v.a)+'<strong aria-hidden="true">＋</strong>'+showBundles(v.b)+'</div>';
  return panel(equation+parts);
}

function sortedOptions(q) {
  if (q.visual.type==="hand") return q.options;
  const offset=(state.item+state.stage+1)%q.options.length;
  return [...q.options.slice(offset), ...q.options.slice(0,offset)];
}

function choiceRow(q) {
  if (q.visual.type==="hand") return "";
  return '<div class="choice-row" role="group" aria-label="こたえ">'+sortedOptions(q).map(({value,label,h,m,hourOffset},index)=>{
    if (label!==undefined) return marker(value,label,"option",index);
    return marker(value,clock(h,m,{hourOffset,clue:0}),"option clock-option",index).replace(' id="pick-'+index+'"',' id="pick-'+index+'" aria-label="'+(index+1)+'ばん。'+clockDescription(h,m,hourOffset)+'"');
  }).join("")+'</div>';
}

function setProgress() {
  const progress=document.querySelector("#progress");
  const done=state.complete?3:state.item+(state.feedback==="correct"?1:0);
  progress.innerHTML=Array.from({length:3},(_,i)=>'<i aria-hidden="true" class="'+(i<done?'done':i===state.item?'current':'')+'"></i>').join("")+
    '<span>'+(state.complete?"3もん おわり":(state.item+1)+" / 3")+'</span>';
}

function numberStageExample() {
  // The example values are independent of the question bank and of scoring.
  const line = (values, marked) => '<div class="number-line" aria-label="かずの ならび">'+
    values.map((value,i)=>'<span class="tick'+(marked.includes(i)?' target':'')+'">'+value+'</span>').join("")+'</div>';
  const place = (value) => '<div class="place-board">'+String(value).split("").map((digit,i)=>
    '<div><small>'+(i ? "一の くらい" : "十の くらい")+'</small><strong>'+digit+'</strong></div>').join("")+'</div>';
  const models = {
    1: () => '10の たば 2つと、ばら 5こ。'+showBundles(25)+'<p>20と 5で、25。</p>',
    3: () => '十が おなじ ときは、一を くらべる。'+place(23)+place(27)+'<p>一の 3 と 7。27の ほうが おおきい。</p>',
    4: () => 'まず 十を くらべる。'+place(39)+place(42)+'<p>十の 3 と 4。42の ほうが おおきい。</p>',
    5: () => 'めもり ひとつで 1 すすむよ。'+line([21,22,23,24,25],[1,2])+'<p>21の つぎは22。</p>',
    6: () => 'ふえる ときは みぎ、へる ときは ひだり。'+line([15,16,17,18,19],[1,2,3])+'<p>18から ひだりへ 2つで、16。</p>',
    7: () => 'となり と となりの ちがいを みる。'+line([12,22,32,42],[1,2])+'<p>この ならびは 10ずつ ふえる。</p>',
    8: () => '10の たばが 10こ。'+passiveGroup(10,0)+'<p>あわせて 100の まとまり ひとつ。</p>'+passiveGroup(0,0,1),
    9: () => '100の まとまりの となりに、10と ばら。'+showBundles(112,1)+'<p>100 ＋ 10 ＋ 2 ＝ 112</p>',
    11: () => 'たば 2つに、ばらを 6こ おく。'+showBundles(20)+showBundles(26)+'<p>20 ＋ 6 ＝ 26</p>',
    12: () => 'たばは そのまま。ばらを 2こ ふやす。'+showBundles(32)+showBundles(34)+'<p>32 ＋ 2 ＝ 34</p>',
    13: () => 'たば 4つと 2つを あわせる。'+showBundles(40)+showBundles(60)+'<p>40 ＋ 20 ＝ 60</p>',
    14: () => 'ばらを ぜんぶ とると、たばだけ のこる。'+passiveGroup(4,6,0,0,6)+showBundles(40)+'<p>46 − 6 ＝ 40</p>',
    16: () => 'たば 3つから 1つ とる。'+passiveGroup(3,0,0,1)+showBundles(20)+'<p>30 − 10 ＝ 20</p>',
  };
  const diagram = models[state.stage];
  if (!diagram) return "";
  return '<details class="comparison-hint numbers-model" tabindex="-1"><summary>べつの みほん</summary><div>'+diagram()+'</div></details>';
}

function visibleLegacyHint() {
  return state.hintClosed || state.feedback === "correct" ? 0 : state.hint;
}

function renderQuestion(focusId) {
  try {
    const {item,complete,results,recovery,choice,hint,hintClosed,feedback,groups,wrong,model,starterOpen,starterUsed} = state;
    LessonRuns.storage.setItem("sansu-legacy-draft:"+state.unit+"/"+(state.stage+1),
      JSON.stringify({item,complete,results,recovery,choice,hint,hintClosed,feedback,groups,wrong,model,starterOpen,starterUsed}));
  } catch {}
  const container=document.querySelector("#question");
  setProgress();
  if (state.complete) {
    const last=state.stage===units[state.unit].stages.length-1;
    const independent = state.results.filter(result=>result.firstIndependent).length;
    const supported = state.results.filter(result=>result.supported).length;
    const retried = state.results.filter(result=>result.retryIndependent).length;
    container.innerHTML='<div class="complete"><h3 id="prompt" tabindex="-1">3もん おわったね</h3>'+
      '<p>はじめに じぶんで できた '+independent+'もん</p>'+
      (supported?'<p>ヒントで れんしゅう '+supported+'もん。べつの もんだいで じぶんで できた '+retried+'もん。</p>':"")+
      '<div class="action-row"><button type="button" class="quiet-button" data-action="again">もう いちど</button>'+
      (last?'<a class="primary" href="#home">もくじへ</a>':'<button type="button" class="primary" data-stage="'+(state.stage+1)+'">つぎの ステップ</button>')+'</div></div>';
  } else {
    const q=question();
    const correct=state.feedback==="correct";
    const comparison=q.visual.type==="compare";
    const hasVisual=q.visual.type!=="none"&&!comparison;
    const hint = visibleLegacyHint();
    const message=correct?(q.explanation||"できたね。"):hint?q.hints[hint-1]:"";
    const example=hint && state.model ? legacyVariant(units[state.unit].stages[state.stage][1](state.item),1) : null;
    const exampleDial = example && (example.options[0].h ?
      example.options.find(choice=>choice.value===example.correct) : example.visual);
    const priorHelp=state.hint || state.wrong || state.starterUsed;
    container.innerHTML='<div class="question"><h3 id="prompt" tabindex="-1">'+q.prompt+'</h3>'+
      (state.unit==="numbers" && state.item===0 && !state.recovery && !correct ? numberStageExample() : "")+
      (hasVisual?'<div class="question-visual">'+renderVisual(q)+'</div>':'')+choiceRow(q)+
      (comparison&&hint?'<div class="comparison-hint">'+renderVisual(q)+'</div>':'')+
      (example?'<div class="comparison-hint" id="legacy-example-help" tabindex="-1"><p>べつの もんだいの おてほん</p><p>'+example.prompt+'</p>'+
        (exampleDial.h ? '<div class="clock-widget">'+clock(exampleDial.h,exampleDial.m,exampleDial)+'</div>':"")+
        '<p>'+example.hints.at(-1)+'</p>'+
        '<p>'+(example.explanation||'こたえは '+example.options.find(choice=>choice.value===example.correct).label+'。')+'</p></div>':"")+
      '<p class="result-slot" id="feedback"'+(correct?' data-kind="success"':'')+'>'+message+'</p><div class="action-row">'+
      (!correct?'<button type="button" class="quiet-button" data-action="hint" id="hint" aria-expanded="'+Boolean(hint)+'"'+
        (hint && (state.model || hint===2 && state.recovery) ? ' disabled':'')+'>'+
        (hint===2 && state.recovery!=="retry"?"べつの れい":hint===1?"つぎの ヒント":"ヒント")+'</button>'+
        (hint?'<button type="button" class="quiet-button" data-action="close-hint" id="close-hint">ヒントを とじる</button>':''):'')+
      (correct?'<button type="button" class="primary" data-action="next" id="next">'+
        (priorHelp && !state.recovery?"べつの もんだいで たしかめる":"つぎへ")+'</button>':
        '<button type="button" class="primary" data-action="check" id="check"'+(state.choice===null?' disabled':'')+'>たしかめる</button>')+'</div></div>';
  }
  const starter = container.querySelector(".numbers-model");
  if (starter) {
    starter.open = Boolean(state.starterOpen);
    starter.querySelector("summary").addEventListener("click",event=>{
      event.preventDefault();
      state.starterOpen = !starter.open;
      state.starterUsed ||= state.starterOpen;
      if (state.starterUsed) rememberLegacyResult({firstIndependent:false,supported:false,retryIndependent:false});
      renderQuestion();
      container.querySelector(".numbers-model summary")?.focus({preventScroll:true});
    });
  }
  const announcement=document.querySelector("#announcement");
  const message=container.querySelector("#feedback")?.textContent || "";
  if (announcement.textContent!==message) announcement.textContent=message;
  if (focusId) {
    const target=document.getElementById(focusId);
    (target && !target.disabled ? target : document.getElementById("prompt"))?.focus({preventScroll:focusId==="prompt"});
  }
}

app.addEventListener("click", (event) => {
  const button=event.target.closest("button");
  if (!button || !state.unit || button.disabled) return;
  if (button.hasAttribute("data-stage")) {
    const hash="#"+state.unit+"/"+(Number(button.dataset.stage)+1);
    if (location.hash===hash) route(); else location.hash=hash;
    return;
  }
  if (button.hasAttribute("data-choice")) {
    state.choice=sortedOptions(question())[Number(button.dataset.choice)].value;
    renderQuestion(button.id);
    return;
  }
  const action=button.dataset.action;
  if (action==="group") {
    state.groups++;
    renderQuestion("group");
  }
  if (action==="close-hint") {
    state.hintClosed=true;
    renderQuestion("hint");
  }
  if (action==="hint") {
    if (!state.recovery) rememberLegacyResult({firstIndependent:false,supported:false,retryIndependent:false});
    if (state.hintClosed) state.hintClosed=false;
    else if (state.hint===2 && !state.recovery) state.model=true;
    else state.hint=Math.min(state.hint+1,2);
    renderQuestion(state.model?"legacy-example-help":state.hint===2&&state.recovery?"prompt":"hint");
    const source = document.querySelector(state.model ? "#legacy-example-help" : "#feedback");
    speak(source.innerText);
  }
  if (action==="check") {
    if (state.choice===question().correct) {
      state.feedback="correct";
      if (!state.recovery && (state.hint || state.wrong || state.starterUsed)) {
        rememberLegacyResult({firstIndependent:false,supported:true,retryIndependent:false});
      } else {
        const result=legacyResult();
        state.results[state.item]=result;
        rememberLegacyResult(result);
      }
      renderQuestion("next");
    } else {
      state.wrong=true;
      state.hintClosed=false;
      if (!state.recovery) rememberLegacyResult({firstIndependent:false,supported:false,retryIndependent:false});
      state.hint=Math.min(state.hint+1,2);
      renderQuestion("check");
    }
    speak(document.querySelector("#feedback").textContent);
  }
  if (action==="next") {
    if (!state.recovery && (state.hint || state.wrong || state.starterUsed)) {
      state.recovery="retry";
      resetItem();
    } else if (state.item===2) state.complete=true;
    else {
      state.item++;
      state.recovery=null;
      resetItem();
    }
    renderQuestion("prompt");
    speak(state.complete?"3もん おわったね。":question().prompt);
  }
  if (action==="again") route();
});

app.addEventListener("click", ColumnLesson.onClick);
app.addEventListener("input", event => { if (!event.target.dataset.columnAid) ColumnLesson.onInput(event); });
app.addEventListener("change", event => { if (event.target.dataset.columnAid) ColumnLesson.onInput(event); });
app.addEventListener("submit", ColumnLesson.onSubmit);
const stepLesson = new URLSearchParams(location.search).get("stepLesson");
window.addEventListener("hashchange", () => stepLesson ? location.reload() : route());
SansuLearningControls.setup(saved, persist);
// Optional return to a teaching scene. Never forward arbitrary destinations,
// learner records, or scores. Native exercises own their state as usual.
const lectureQuery = new URLSearchParams(location.search);
const lectureId = lectureQuery.get("lecture");
const lectureRoutes = {everybox:"g4-every-box/1",pricecard:"g4-buy-now/1",faceprint:"solid/2",edgewalk:"review/3",twoends:"g2-number-range/1",fairtray:"multiply/2",provearea:"concept-bridges/1",matchscale:"unit-speed/10",namebase:"multiples/1",countunits:"times-comparison/3",bluepart:"multiples/10",beadformula:"simple-proportion/9",rimback:"circle-perimeter/6",predictpath:"proportional-change/3",reachsix:"make-same-number/1",picksum:"combine/6",whichleft:"which-subtraction-part/1",blanktime:"which-equation-part/1",match:"group/1",count:"group/3",compare:"group/5",bundle:"early-tens/1",ten:"make-ten/1",together:"combine/1",packs:"g2-group-count/1",times:"kuku/1",pour:"capacity/1",litre:"water/3",mean:"average/1",milli:"water/3",tenths:"decimal-meaning/1",parts:"fraction-three/2",point:"decimal-meaning/7",farther:"fraction-three/5",join:"fraction-three/7",redivide:"g4-fraction-build/1",ribbon:"fraction-three/3",boundary:"fraction-meaning/10",unbundle:"fraction-meaning/7",quotient:"number-representations/2",integers:"number-representations/3",reduce:"fraction-add-subtract/2",common:"fraction-add-subtract/3",order:"fraction-add-subtract/8",hands:"half/4",hours:"time/5",seconds:"time-calc/8",elapsed:"time-calc/3",align:"length/1",copy:"length/2",centimetre:"ruler/1",millimetre:"ruler/3",pace:"measure-tiles/1",patch:"cover-colour/1",squareunit:"area-measure/1",rectangle:"area-measure/3",interval:"large-number/5",offset:"measure-length/5",needle:"weight/4",kilo:"weight/6",hundred:"place/2",emptyplace:"place/5",hundredrest:"g2-hundreds-rest/1",thousand:"place4/3",parity:"number-groups/1",multiple:"number-groups/2",divisor:"number-groups/3",greatest:"number-groups/5",twos:"kuku/3",gridstep:"kuku/11",inverse:"division/6",meeting:"number-groups/7",addpen:"prep/2",subpen:"column/7",mulpen:"written-multiply/3",divpen:"division-column/3",midzero:"division-column/5",trydigit:"division-column/8",putback:"division-remainder/4",restunit:"division-column/11",chainadd:"written/2",pastzero:"written/7",tensrow:"written-multiply/7",addrows:"written-multiply/8",hundredths:"decimal-place/2",pointsum:"grade-four-decimal-add-sub/1",growten:"decimal-place/9",splitten:"decimal-structure/1",ofset:"fraction-multiply/1",crossgrid:"fraction-multiply/4",howmany:"fraction-divide/1",flipunit:"fraction-divide/4",faircut:"fraction/1",halfmark:"g5-compare-converted/1",decimalmark:"number-representations/4",threeways:"number-representations/8",repeatfrac:"fraction-multiply/3",sharefrac:"fraction-divide/2",blendfrac:"fraction-multiply/6",splitprod:"fraction-distributive/1",sidestick:"triangle/2",fanopen:"triangle/3",zeroray:"angle-size/3",straightcorners:"shape-angles/1",slideguide:"parallel-shapes/4",sidepairs:"parallel-shapes/6",tilehalf:"polygon-area/4",buildbox:"box-volume/3",needleturn:"circle/4",equalturn:"circle-perimeter/2",rollrim:"circle-perimeter/4",morelayers:"box-volume/5",foldpair:"solid-space/7",cubicstep:"box-volume/6",fanstrip:"circle-area/2",tripile:"prism-volume/3",strawbox:"solid-space/3",edgegap:"solid-space/5",twocaps:"prisms-cylinders/2",wrapwalls:"prisms-cylinders/4",perbox:"unit-speed/2",yardrate:"unit-speed/1",pacecar:"unit-speed/5",triptime:"unit-speed/8",tblgrow:"simple-proportion/3",startgift:"simple-proportion/6",waterline:"proportional-change/4",classmark:"data-investigation/1",midpair:"data-investigation/5",tallest:"data-investigation/6",pollpair:"g5-ratio-two-bases/1",tickgap:"bar-table/3",barcap:"bar-table/4",dotstack:"data-investigation/3",dotspan:"data-investigation/3",fruitrow:"sort/1",namegrid:"graph/5",bargap:"bar-table/5",dayrise:"line-graph/4",readtray:"multiply/2",turntray:"multiply/4",cuttray:"multiply/6",tenpacks:"multiply/8",storysign:"equation-scene/1",storyop:"choose-operation/1",backpart:"diagram/3",boxstory:"unknown-equation/2",tilepair:"combine/2",twoarrivals:"three/1",swapadd:"g2-inverse-parts/1",pairfirst:"strategy/1",takeout:"remain/1",stepmark:"early-tens/3",takepacks:"numbers/17",clothpart:"unknown-equation/4",endrank:"ordinal/1",twoplaces:"numbers/3",crosshundred:"numbers/11",lengthgap:"length/3",roweq:"multiply/1",addrow:"multiply/3",emptyplate:"division/7",lastbox:"division-remainder/5",retie:"g2-factor-pairs/1",stride:"g2-equal-jumps/1",fitband:"times-comparison/3",gaprate:"multiples/5",metreeye:"long-length/1",sameedge:"grade-three-operations/3",roadkm:"measure-length/6",watertrade:"water/5",prefix:"g3-metric-compare/1",landunit:"area-measure/11",innerbox:"box-volume/7",roughgrid:"approximate-measures/3",pourleft:"decimal-meaning/2",tenthex:"decimal-add-sub/2",stacktenth:"decimal-multiply/1",sharetenth:"decimal-divide/1",baseband:"decimal-times/2",piecesize:"decimal-division/6",tinysquare:"decimal-multiplication/1",bothmove:"decimal-division/1",bothparts:"decimal-multiplication/6",manroom:"large-number/3",okutrade:"large-number/1",chopack:"large-numbers/2",beamfive:"soroban-g3/1",beamdecimal:"soroban-g4/3",plotday:"line-graph/1",tickread:"line-graph/6",twinlines:"line-graph/9",startstep:"line-graph/13",rectpair:"change-patterns/1",sidemove:"change-patterns/2",outerjoin:"change-patterns/4",stairgain:"change-patterns/5",striprule:"change-patterns/7",gridzoom:"scale-drawings/5",edgezoom:"scale-drawings/3",mapwalk:"scale-drawings/7",mapback:"scale-drawings/7",boxletter:"letter-expressions/1",insertcard:"letter-expressions/2",pairflags:"counting-cases/4",listcheck:"counting-cases/5",bartop:"bar-table/3",bandall:"part-graphs/1",bandjoin:"part-graphs/2",bandpart:"part-graphs/3",sortmarks:"bar-table/1",meetcell:"line-graph/10",levelmean:"data-investigation/4",whichstat:"data-investigation/6",onlyseen:"data-investigation/7",firstgroup:"calculation-rules/1",cutcolumns:"calculation-rules/11",signbags:"concept-bridges/2",unitbag:"simple-proportion/8",allrows:"concept-bridges/1",stonepath:"keep-count/1",whattool:"what-measure/1",innercard:"parentheses-box/1",restorecheck:"subtraction-check/1",inout:"group/4",dishturn:"share-equally/1",fullset:"make-units/1",nearsum:"g2-add-estimate/1",readmove:"grade-three-operations/2",rewindtwo:"grade-three-operations/1",floorpin:"solid-space/8",axisgap:"shape-symmetry/2",foldspin:"shape-symmetry/7",tenshift:"multiply/9",betweenprod:"grade-three-operations/4",unitquot:"division-column/11",twobounds:"rounding/15",sphereview:"circle/8",votesteps:"stat-study-steps/1",canask:"stat-questions/1",fairtime:"fair-study-plan/1",chooseview:"stat-record-analysis/1",patchwork:"shape/3",loopside:"review/3",papercorner:"rectangle/1",turnbox:"box/1",nearstep:"rounding/4",roundspan:"rounding/7",enoughyen:"rounding/9",nearprod:"rounding/11",crossmid:"parallel-shapes/8",wholeturn:"shape-angles/3",walkrim:"shape-angles/4",pairedoff:"congruence/4",fixedshare:"proportional-change/5",endmark:"percentage-ratio/2",frontback:"ratio/3",samepack:"ratio/4",splitpool:"ratio/7",switchref:"multiples/6",goalpct:"percentage-ratio/3",warimark:"percentage-ratio/4",findbase:"percentage-ratio/6"};
const goalReturn = Object.values(SansuDbLinks.gradeOneGoals).some(goal =>
  goal.lecture===lectureId && goal.topic===lectureQuery.get("topic") && location.hash==="#"+goal.route);
if (!stepLesson && Object.hasOwn(lectureRoutes,lectureId) && (goalReturn || location.hash === "#"+lectureRoutes[lectureId] || (lectureId==="pricecard" && location.hash==="#area-measure/3") || (lectureId==="everybox" && location.hash==="#calculation-rules/6") || (lectureId==="twobounds" && location.hash==="#rounding/16") || (lectureId==="sphereview" && location.hash==="#circle/9") || (lectureId==="tenthex" && location.hash==="#decimal-add-sub/4") || (lectureId==="enoughyen" && lectureQuery.get("view")==="other" && location.hash==="#rounding/2") || (lectureId==="classmark" && location.hash==="#data-investigation/2"))) {
  const link=document.createElement("a");
  link.className="quiet-button";
  link.textContent="おはなしに もどる";
  const back = new URLSearchParams({return:"practice"});
  if (lectureQuery.get("from")==="checkup") back.set("from","checkup");
  const view = lectureQuery.get("view");
  if (view==="main" || view==="other") back.set("view",view);
  link.href="../shogakusansu-trial/tutor-lab/?"+back+"#watch/"+lectureId;
  // Keep the native もくじ control. Share the brand slot on narrow screens.
  document.querySelector(".site-header-inner .brand").replaceWith(link);
}
if (stepLesson) {
  import("./tutor-session.mjs?v=4").then(module => module.openPractice(app,stepLesson)).catch(() => {
    app.innerHTML='<p>練習を 開けませんでした。</p><a href="../shogakusansu-trial/tutor-lab/">レッスンに もどる</a>';
  });
} else route(new URLSearchParams(location.search).has("review") || location.hash.startsWith("#review-one/") || new URLSearchParams(location.search).has("review6") || location.hash.startsWith("#review-six/"));
