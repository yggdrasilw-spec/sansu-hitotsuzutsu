const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const { test } = require("node:test");
const { units: linkUnits, steps: catalog, exerciseSteps: steps, appUrl, dbUrl } = require("../db-links.js");
const triangle = require("../triangle-data.js");
const circle = require("../circle-data.js");
const weight = require("../weight-data.js");
const measureLength = require("../measure-length-data.js");
const ruler = require("../ruler-data.js");
const strategy = require("../strategy-data.js");
const time = require("../time-data.js");
const division = require("../division-data.js");
const writtenMultiply = require("../written-multiply-data.js");
const written = require("../written-data.js");
const multiply = require("../multiply-data.js");
const timeCalc = require("../time-calc-data.js");
const longLength = require("../long-length-data.js");
const water = require("../water-data.js");
const box = require("../box-data.js");
const rectangle = require("../rectangle-data.js");
const kuku = require("../kuku-data.js");
const column = require("../column-data.js");
const place = require("../place-data.js");
const diagram = require("../diagram-data.js");
const graph = require("../graph-data.js");
const prep = require("../prep-data.js");
const review = require("../review-data.js");
const fraction = require("../fraction-data.js");
const queue = require("../queue-data.js");
const shape = require("../shape-data.js");
const group = require("../group-data.js");
const keepCount = require("../keep-count.js");
const whatMeasure = require("../what-measure.js");
const parenthesesBox = require("../parentheses-box.js");
const subtractionCheck = require("../subtraction-check.js");
const studySteps = require("../stat-study-steps.js");
const statQuestions = require("../stat-questions.js");
const statAnalysis = require("../stat-record-analysis.js");
const fairPlan = require("../fair-study-plan.js");
const ordinal = require("../ordinal-data.js");
const combine = require("../combine-data.js");
const sort = require("../sort-data.js");
const earlyTens = require("../early-tens-data.js");
const three = require("../three-data.js");
const capacity = require("../capacity-data.js");
const carry = require("../carry-data.js");
const borrow = require("../borrow-data.js");
const remain = require("../remain-data.js");
const length = require("../length-data.js");
const solid = require("../solid-data.js");
const sugoroku = require("../sugoroku-data.js");
const units = vm.runInNewContext(fs.readFileSync(path.join(__dirname, "../lessons.js"), "utf8") + "\nunits");

test("every lesson step has exactly one stable link entry, including its current title", () => {
  const foundation = {...require("../foundation-operations-data.js"),...require("../g2-number-operations.js").units};
  for (const [id,{title}] of Object.entries(foundation)) assert.equal(linkUnits[id],title);
  for (const [unit, { title }] of Object.entries(units)) assert.equal(linkUnits[unit], title);
  assert.equal(linkUnits.column, "たし算と ひき算の ひっ算");
  assert.equal(linkUnits.triangle, triangle.title);
  const triangleRows = triangle.stages.map(({title,topics},i) => ["triangle/"+(i+1), title, ...topics]);
  assert.deepEqual(steps.filter(([id]) => id.startsWith("triangle/")),triangleRows);
  const half = require("../half-data.js");
  assert.equal(linkUnits.half, "なんじ なんじはん");
  const halfRows = half.stages.map(({title}, i) => ["half/" + (i + 1), title, "tb-me1-clock"]);
  assert.deepEqual(steps.filter(([id]) => id.startsWith("half/")),halfRows);
  const minutes = require("../minute-data.js");
  assert.equal(linkUnits.minutes, minutes.title);
  const minuteRows = minutes.stages.map(({title}, i) => ["minutes/" + (i + 1), title, "tb-me1-clock"]);
  assert.deepEqual(steps.filter(([id]) => id.startsWith("minutes/")),minuteRows);
  const expected = [...[...halfRows,...minuteRows].map(([route,title]) => [route,title]), ...Object.entries(units).flatMap(([unit, { stages }]) =>
    stages.map(([title], i) => [unit + "/" + (i + 1), title]))];
  expected.push(...column.stages.map(({ title }, i) => ["column/" + (i + 1), title]));
  for (const [unit, course] of Object.entries(place.courses)) {
    assert.equal(linkUnits[unit], course.title);
    expected.push(...course.stages.map(({ title }, i) => [unit + "/" + (i + 1), title]));
  }
  assert.equal(linkUnits.diagram, diagram.title);
  expected.push(...diagram.stages.map(({ title }, i) => ["diagram/" + (i + 1), title]));
  assert.equal(linkUnits.graph, graph.title);
  expected.push(...graph.stages.map(({ title }, i) => ["graph/" + (i + 1), title]));
  assert.equal(linkUnits.prep, prep.title);
  expected.push(...prep.stages.map(({ title }, i) => ["prep/" + (i + 1), title]));
  assert.equal(linkUnits.review, review.title);
  expected.push(...review.stages.map(({ title }, i) => ["review/" + (i + 1), title]));
  const reviewLinks = steps.filter(([id]) => id.startsWith("review/"));
  assert.deepEqual(reviewLinks.map(row => row.slice(2)), review.stages.map(stage => stage.topics));
  for (const { practice } of review.stages) {
    assert.ok(practice.every(route => steps.some(([id]) => id === route)));
  }
  assert.equal(linkUnits.fraction, fraction.title);
  expected.push(...fraction.stages.map(({ title }, i) => ["fraction/" + (i + 1), title]));
  assert.ok(steps.filter(([id]) => id.startsWith("fraction/")).every(row =>
    row.length === 3 && row[2] === fraction.topic));
  assert.equal(linkUnits.queue, queue.title);
  expected.push(...queue.stages.map(({ title }, i) => ["queue/" + (i + 1), title]));
  assert.deepEqual(steps.filter(([id]) => id.startsWith("queue/")).map(row => row.slice(2)),
    queue.stages.map(({ topics }) => topics));
  assert.equal(linkUnits.shape, shape.title);
  expected.push(...shape.stages.map(({ title }, i) => ["shape/" + (i + 1), title]));
  assert.ok(steps.filter(([id]) => id.startsWith("shape/")).every(row => row.length === 3 && row[2] === shape.topic));
  assert.equal(linkUnits.group, group.title);
  expected.push(...group.stages.map(({ title }, i) => ["group/" + (i + 1), title]));
  assert.deepEqual(steps.filter(([id]) => id.startsWith("group/")).map(row => row.slice(2)),
    group.stages.map(({ topics }) => topics));
  assert.equal(linkUnits["fair-study-plan"], fairPlan.title);
  expected.push(...fairPlan.stages.map(({ title }, i) => ["fair-study-plan/" + (i + 1), title]));
  assert.deepEqual(steps.filter(([id]) => id.startsWith("fair-study-plan/")).map(row => row.slice(2)),
    fairPlan.stages.map(({ topics }) => topics));
  assert.equal(linkUnits["stat-record-analysis"], statAnalysis.title);
  expected.push(...statAnalysis.stages.map(({ title }, i) => ["stat-record-analysis/" + (i + 1), title]));
  assert.deepEqual(steps.filter(([id]) => id.startsWith("stat-record-analysis/")).map(row => row.slice(2)),
    statAnalysis.stages.map(({ topics }) => topics));
  assert.equal(linkUnits["stat-questions"], statQuestions.title);
  expected.push(...statQuestions.stages.map(({ title }, i) => ["stat-questions/" + (i + 1), title]));
  assert.deepEqual(steps.filter(([id]) => id.startsWith("stat-questions/")).map(row => row.slice(2)),
    statQuestions.stages.map(({ topics }) => topics));
  assert.equal(linkUnits["stat-study-steps"], studySteps.title);
  expected.push(...studySteps.stages.map(({ title }, i) => ["stat-study-steps/" + (i + 1), title]));
  assert.deepEqual(steps.filter(([id]) => id.startsWith("stat-study-steps/")).map(row => row.slice(2)),
    studySteps.stages.map(({ topics }) => topics));
  assert.equal(linkUnits["subtraction-check"], subtractionCheck.title);
  expected.push(...subtractionCheck.stages.map(({ title }, i) => ["subtraction-check/" + (i + 1), title]));
  assert.deepEqual(steps.filter(([id]) => id.startsWith("subtraction-check/")).map(row => row.slice(2)),
    subtractionCheck.stages.map(({ topics }) => topics));
  assert.equal(linkUnits["parentheses-box"], parenthesesBox.title);
  expected.push(...parenthesesBox.stages.map(({ title }, i) => ["parentheses-box/" + (i + 1), title]));
  assert.deepEqual(steps.filter(([id]) => id.startsWith("parentheses-box/")).map(row => row.slice(2)),
    parenthesesBox.stages.map(({ topics }) => topics));
  assert.equal(linkUnits["what-measure"], whatMeasure.title);
  expected.push(...whatMeasure.stages.map(({ title }, i) => ["what-measure/" + (i + 1), title]));
  assert.deepEqual(steps.filter(([id]) => id.startsWith("what-measure/")).map(row => row.slice(2)),
    whatMeasure.stages.map(({ topics }) => topics));
  assert.equal(linkUnits["keep-count"], keepCount.title);
  expected.push(...keepCount.stages.map(({ title }, i) => ["keep-count/" + (i + 1), title]));
  assert.deepEqual(steps.filter(([id]) => id.startsWith("keep-count/")).map(row => row.slice(2)),
    keepCount.stages.map(({ topics }) => topics));
  assert.equal(linkUnits.ordinal, ordinal.title);
  expected.push(...ordinal.stages.map(({ title }, i) => ["ordinal/" + (i + 1), title]));
  assert.deepEqual(steps.filter(([id]) => id.startsWith("ordinal/")).map(row => row.slice(2)),
    ordinal.stages.map(({ topics }) => topics));
  assert.equal(linkUnits.combine, combine.title);
  expected.push(...combine.stages.map(({ title }, i) => ["combine/" + (i + 1), title]));
  assert.deepEqual(steps.filter(([id]) => id.startsWith("combine/")).map(row => row.slice(2)),
    combine.stages.map(({ topics }) => topics));
  assert.equal(linkUnits.sort, sort.title);
  expected.push(...sort.stages.map(({ title }, i) => ["sort/" + (i + 1), title]));
  assert.deepEqual(steps.filter(([id]) => id.startsWith("sort/")).map(row => row.slice(2)),
    sort.stages.map(({ topics }) => topics));
  assert.equal(linkUnits["early-tens"], earlyTens.title);
  expected.push(...earlyTens.stages.map(({ title }, i) => ["early-tens/" + (i + 1), title]));
  assert.deepEqual(steps.filter(([id]) => id.startsWith("early-tens/")).map(row => row.slice(2)),
    earlyTens.stages.map(({ topics }) => topics));
  assert.equal(linkUnits["make-ten"], earlyTens.makeTen.title);
  expected.push(...earlyTens.makeTen.stages.map(({ title }, i) => ["make-ten/" + (i + 1), title]));
  assert.deepEqual(steps.filter(([id]) => id.startsWith("make-ten/")).map(row => row.slice(2)),
    earlyTens.makeTen.stages.map(({ topics }) => topics));
  assert.equal(linkUnits["take-ten"], earlyTens.takeTen.title);
  expected.push(...earlyTens.takeTen.stages.map(({ title }, i) => ["take-ten/" + (i + 1), title]));
  assert.deepEqual(steps.filter(([id]) => id.startsWith("take-ten/")).map(row => row.slice(2)),
    [["as-sub-ten"], ["as-sub-ten"]]);
  assert.equal(linkUnits.three, three.title);
  expected.push(...three.stages.map(({ title }, i) => ["three/" + (i + 1), title]));
  assert.deepEqual(steps.filter(([id]) => id.startsWith("three/")).map(row => row.slice(2)),
    three.stages.map(({ topics }) => topics));
  assert.equal(linkUnits.capacity, capacity.title);
  expected.push(...capacity.stages.map(({ title }, i) => ["capacity/" + (i + 1), title]));
  assert.deepEqual(steps.filter(([id]) => id.startsWith("capacity/")).map(row => row.slice(2)),
    capacity.stages.map(({ topics }) => topics));
  assert.equal(linkUnits.carry, carry.title);
  expected.push(...carry.stages.map(({ title }, i) => ["carry/" + (i + 1), title]));
  assert.deepEqual(steps.filter(([id]) => id.startsWith("carry/")).map(row => row.slice(2)),
    carry.stages.map(({ topics }) => topics));
  assert.equal(linkUnits.borrow, borrow.title);
  expected.push(...borrow.stages.map(({ title }, i) => ["borrow/" + (i + 1), title]));
  assert.deepEqual(steps.filter(([id]) => id.startsWith("borrow/")).map(row => row.slice(2)),
    borrow.stages.map(({ topics }) => topics));
  assert.equal(linkUnits["ten-bridge"], borrow.bridge.title);
  expected.push(...borrow.bridge.stages.map(({ title }, i) => ["ten-bridge/" + (i + 1), title]));
  assert.deepEqual(steps.filter(([id]) => id.startsWith("ten-bridge/")).map(row => row.slice(2)),
    borrow.bridge.stages.map(({ topics }) => topics));
  assert.equal(linkUnits.remain, remain.title);
  expected.push(...remain.stages.map(({ title }, i) => ["remain/" + (i + 1), title]));
  assert.equal(linkUnits.length, length.title);
  expected.push(...length.stages.map(({ title }, i) => ["length/" + (i + 1), title]));
  assert.deepEqual(steps.filter(([id]) => id.startsWith("length/")).map(row => row.slice(2)),
    length.stages.map(({ topics }) => topics));
  assert.equal(linkUnits.solid, solid.title);
  expected.push(...solid.stages.map(({ title }, i) => ["solid/" + (i + 1), title]));
  assert.deepEqual(steps.filter(([id]) => id.startsWith("solid/")).map(row => row.slice(2)),
    solid.stages.map(({ topics }) => topics));
  assert.equal(linkUnits.sugoroku, sugoroku.title);
  expected.push(...sugoroku.stages.map(({ title }, i) => ["sugoroku/" + (i + 1), title]));
  assert.deepEqual(steps.filter(([id]) => id.startsWith("sugoroku/")).map(row => row.slice(2)),
    sugoroku.stages.map(({ topics }) => topics));
  assert.equal(linkUnits.kuku, kuku.title);
  expected.push(...kuku.stages.map(({title}, i) => ["kuku/" + (i + 1), title]));
  assert.deepEqual(steps.filter(([id]) => id.startsWith("kuku/")).map(row => row.slice(2)),
    kuku.stages.map(({topics}) => topics));
  assert.equal(linkUnits.rectangle, rectangle.title);
  expected.push(...rectangle.stages.map(({title}, i) => ["rectangle/" + (i + 1), title]));
  const rectangleGrid = require("../rectangle-grid.js");
  expected.push(["rectangle/" + (rectangle.stages.length + 1), rectangleGrid.title]);
  assert.ok(steps.filter(([id]) => id.startsWith("rectangle/")).every(row => row.length === 3 && row[2] === rectangle.topic));
  assert.equal(linkUnits.box, box.title);
  expected.push(...box.stages.map(({title}, i) => ["box/" + (i + 1), title]));
  assert.ok(steps.filter(([id]) => id.startsWith("box/")).every(row => row.length === 3 && row[2] === box.topic));
  assert.equal(linkUnits.water, water.title);
  expected.push(...water.stages.map(({title}, i) => ["water/" + (i + 1), title]));
  assert.deepEqual(steps.filter(([id]) => id.startsWith("water/")).map(row => row.slice(2)),
    water.stages.map(({topics}) => topics));
  assert.equal(linkUnits.ruler, ruler.title.replace("の ", "の"));
  expected.push(...ruler.stages.map(({title}, i) => ["ruler/" + (i + 1), title]));
  assert.deepEqual(steps.filter(([id]) => id.startsWith("ruler/")).map(row => row.slice(2)),
    ruler.stages.map(({topics}) => topics));
  assert.equal(linkUnits["long-length"], "長いものの長さ");
  expected.push(...longLength.stages.map(({title}, i) => ["long-length/" + (i + 1), title]));
  assert.deepEqual(steps.filter(([id]) => id.startsWith("long-length/")).map(row => row.slice(2)),
    longLength.stages.map(({topics}) => topics));
  assert.equal(linkUnits.time,time.title);
  expected.push(...time.stages.map(({title},i) => ["time/"+(i+1),title]));
  assert.deepEqual(steps.filter(([id]) => id.startsWith("time/")).map(row => row.slice(2)),
    time.stages.map(() => [time.topic]));
  assert.equal(linkUnits.strategy,strategy.title);
  expected.push(...triangleRows.map(row => row.slice(0,2)));
  assert.equal(linkUnits.circle, circle.title);
  const circleRows = circle.stages.map(({title,topics},i) => ["circle/"+(i+1), title, ...topics]);
  assert.deepEqual(steps.filter(([id]) => id.startsWith("circle/")),circleRows);
  expected.push(...circleRows.map(row => row.slice(0,2)));
  assert.equal(linkUnits.weight, weight.title);
  const weightRows = weight.stages.map(({title,topics},i) => ["weight/"+(i+1),title,...topics]);
  assert.deepEqual(steps.filter(([id]) => id.startsWith("weight/")),weightRows);
  expected.push(...weightRows.map(row => row.slice(0,2)));
  assert.equal(linkUnits["measure-length"], measureLength.title);
  const measureRows = measureLength.stages.map(({title,topics},i) => ["measure-length/"+(i+1),title,...topics]);
  assert.deepEqual(steps.filter(([id]) => id.startsWith("measure-length/")),measureRows);
  assert.equal(linkUnits["time-calc"],timeCalc.title);
  assert.equal(linkUnits.written,written.title);
  assert.equal(linkUnits.division,division.title);
  const divisionRows = division.stages.map(({title,topics},i) => ["division/"+(i+1),title,...topics]);
  assert.deepEqual(steps.filter(([id]) => id.startsWith("division/")),divisionRows);
  expected.push(...divisionRows.map(row => row.slice(0,2)));
  const {courses: relationCourses} = require("../relation-data.js");
  for (const [id,course] of Object.entries(relationCourses)) {
    assert.equal(linkUnits[id],course.title);
    const rows = course.stages.map(({title,topics},i)=>[id+"/"+(i+1),title,...topics]);
    assert.deepEqual(steps.filter(([route])=>route.startsWith(id+"/")),rows);
    expected.push(...rows.map(row=>row.slice(0,2)));
  }
  assert.equal(linkUnits["written-multiply"],writtenMultiply.title);
  const writtenMultiplyRows = writtenMultiply.stages.map(({title,topics},i) => ["written-multiply/"+(i+1),title,...topics]);
  assert.deepEqual(steps.filter(([id]) => id.startsWith("written-multiply/")),writtenMultiplyRows);
  expected.push(...writtenMultiplyRows.map(row => row.slice(0,2)));
  const writtenRows = written.stages.map(({title,topics},i) => ["written/"+(i+1),title,...topics]);
  assert.deepEqual(steps.filter(([id]) => id.startsWith("written/")),writtenRows);
  expected.push(...writtenRows.map(row => row.slice(0,2)));
  assert.equal(linkUnits.multiply,multiply.title);
  const multiplyRows = multiply.stages.map(({title,topics},i) => ["multiply/"+(i+1),title,...topics]);
  assert.deepEqual(steps.filter(([id]) => id.startsWith("multiply/")),multiplyRows);
  expected.push(...multiplyRows.map(row => row.slice(0,2)));
  const timeRows = timeCalc.stages.map(({title,topics},i) => ["time-calc/"+(i+1),title,...topics]);
  assert.deepEqual(steps.filter(([id]) => id.startsWith("time-calc/")),timeRows);
  expected.push(...timeRows.map(row => row.slice(0,2)));
  const numberStructure = {...require("../number-structure-data.js").courses,...require("../comparison-data.js").courses,...require("../review-decimal-data.js").courses,...require("../decimal-fraction-data.js").courses};
  for (const [id, course] of Object.entries(numberStructure)) {
    const rows = course.stages.map(({title,topics},i) => [id+"/"+(i+1),title,...topics]);
    assert.equal(linkUnits[id],course.title);
    assert.deepEqual(steps.filter(([route]) => route.startsWith(id+"/")),rows);
    expected.push(...rows.map(row => row.slice(0,2)));
  }
  expected.push(...measureRows.map(row => row.slice(0,2)));
  expected.push(...strategy.stages.map(({title},i) => ["strategy/"+(i+1),title]));
  assert.deepEqual(steps.filter(([id]) => id.startsWith("strategy/")).map(row => row.slice(2)),
    strategy.stages.map(({topics}) => topics));
  const laterGradeFive = [];
  const {courses} = require("../grade-five-data.js");
  for (const [id,course] of Object.entries(courses)) {
    assert.equal(linkUnits[id], course.title);
    const rows = course.stages.map(({title,topics},i) => [id+"/"+(i+1),title,...topics]);
    assert.deepEqual(steps.filter(([route]) => route.startsWith(id+"/")), rows);
    const order = ["congruence","circle-perimeter"].includes(id) ? laterGradeFive : expected;
    order.push(...rows.map(row=>row.slice(0,2)));
  }
  const {courses: gradeFour} = require("../grade-four-data.js");
  for (const [id, course] of Object.entries(gradeFour)) {
    assert.equal(linkUnits[id], course.title);
    const rows = course.stages.map(({title, topics}, i) => [id + "/" + (i + 1), title, ...topics]);
    assert.deepEqual(steps.filter(([route]) => route.startsWith(id + "/")), rows);
    expected.push(...rows.map(row => row.slice(0, 2)));
  }
  expected.push(...laterGradeFive);
  const fractionOps = require("../fraction-operations-data.js");
  for (const [id,course] of Object.entries(fractionOps.units)) {
    assert.equal(linkUnits[id], course.title);
    const rows = course.stages.map(({title,topics},i) => [id+"/"+(i+1),title,...topics]);
    assert.deepEqual(steps.filter(([route]) => route.startsWith(id+"/")),rows);
    expected.push(...rows.map(row=>row.slice(0,2)));
  }
  const split = require("../split-division-data.js");
  assert.equal(linkUnits["split-division"], split.title);
  const newRows = split.stages.map((s,i) => ["split-division/"+(i+1),s.title,...s.topics]);
  const {units: soroban} = require("../soroban-data.js");
  for (const [id,course] of Object.entries(soroban)) {
    assert.equal(linkUnits[id],course.title);
    newRows.push(...course.steps.map((s,i) => [id+"/"+(i+1),s.name,course.topic]));
  }
  const comma = require("../comma-place-data.js");
  assert.equal(linkUnits["comma-place"],comma.title);
  newRows.push(...comma.stages.map((s,i)=>["comma-place/"+(i+1),s.title,comma.topic]));
  const {units:treatments} = require('../g5-treatment-data.js');
  for(const [id,unit] of Object.entries(treatments)){
    assert.equal(linkUnits[id],unit.title);
    newRows.push(...unit.stages.map((stage,i)=>[id+"/"+(i+1),stage.title,unit.topic]));
  }
  for(const id of ["day-span","case-repair"]){
    const unit=require("../"+id+"-data.js");
    assert.equal(linkUnits[id],unit.title);
    newRows.push(...unit.stages.map((stage,i)=>[id+"/"+(i+1),stage.title,unit.topic]));
  }
  const perspective = require("../graph-perspective-data.js");
  assert.equal(linkUnits["graph-perspective"],perspective.title);
  newRows.push(...perspective.stages.map((stage,i)=>["graph-perspective/"+(i+1),stage.title,perspective.topic]));
  const cross = require("../cross-classification-data.js");
  assert.equal(linkUnits["cross-classification"],cross.title);
  newRows.push(...cross.stages.map((stage,i)=>["cross-classification/"+(i+1),stage.title,...cross.topics]));
  const records = require("../record-context-data.js");
  assert.equal(linkUnits["record-context"],records.title);
  newRows.push(...records.stages.map((stage,i)=>["record-context/"+(i+1),stage.title,...stage.topics]));
  const comparison = require("../compare-conditions-data.js");
  assert.equal(linkUnits["compare-conditions"],comparison.title);
  newRows.push(...comparison.stages.map((stage,i)=>["compare-conditions/"+(i+1),stage.title,...comparison.topics]));
  const pairedBarsData = require("../paired-bars-data.js");
  assert.equal(linkUnits["paired-bars"],pairedBarsData.title);
  newRows.push(...pairedBarsData.stages.map((stage,i)=>["paired-bars/"+(i+1),stage.title,...pairedBarsData.topics]));
  const supplementaryUnits = new Set(newRows.map(([route]) => route.split("/")[0]));
  assert.deepEqual(steps.filter(([route]) => supplementaryUnits.has(route.split("/")[0])),newRows);
  expected.push(...newRows.map(row=>row.slice(0,2)));
  const nextGradeFour = {"solid-space":require("../grade-four-solids.js"),"division-column":require("../grade-four-division.js"),
    "angle-size":require("../grade-four-angle.js"),rounding:require("../grade-four-rounding.js"),
    multiples:require("../grade-four-multiples.js"),"calculation-rules":require("../grade-four-calculation.js"),
    "change-patterns":require("../grade-four-change.js"),"large-numbers":require("../grade-four-large.js"),"line-graph":require("../grade-four-line-graph.js"),
    "decimal-place":require("../grade-four-decimals.js").place,"grade-four-decimal-add-sub":require("../grade-four-decimals.js").arithmetic,
    "decimal-multiply":require("../grade-four-decimal-operations.js").multiply,"decimal-divide":require("../grade-four-decimal-operations.js").divide,
    "fraction-meaning":require("../grade-four-fractions.js").meaning,"fraction-add-sub":require("../grade-four-fractions.js").arithmetic,
    "concept-bridges":require("../grade-four-concept-bridges.js"),
    "grade-three-operations":require("../grade-three-operations.js")};
  for (const [id, course] of Object.entries(nextGradeFour)) {
    assert.equal(linkUnits[id],course.title);
    const rows=course.stages.map(({title,topics},i)=>[id+"/"+(i+1),title,...topics]);
    assert.deepEqual(steps.filter(([route])=>route.startsWith(id+"/")),rows);
    expected.push(...rows.map(row=>row.slice(0,2)));
  }
  const geometry = require("../grade6-geometry-data.js");
  for (const [id,course] of Object.entries(geometry.units)) {
    assert.equal(linkUnits[id],course.title);
    const rows=course.stages.map(({title,topics},i)=>[id+"/"+(i+1),title,...topics]);
    assert.deepEqual(steps.filter(([route])=>route.startsWith(id+"/")),rows);
    expected.push(...rows.map(row=>row.slice(0,2)));
  }
  const measurement = require("../grade6-volume-ratio-data.js");
  for (const [id,course] of Object.entries(measurement.units)) {
    assert.equal(linkUnits[id],course.title);
    const rows=course.stages.map(({title,topics},i)=>[id+"/"+(i+1),title,...topics]);
    assert.deepEqual(steps.filter(([route])=>route.startsWith(id+"/")),rows);
    expected.push(...rows.map(row=>row.slice(0,2)));
  }
  const scaleCases = require("../grade6-scale-cases-data.js");
  for (const [id,course] of Object.entries(scaleCases.units)) {
    assert.equal(linkUnits[id],course.title);
    const rows=course.stages.map(({title,topics},i)=>[id+"/"+(i+1),title,...topics]);
    assert.deepEqual(steps.filter(([route])=>route.startsWith(id+"/")),rows);
    expected.push(...rows.map(row=>row.slice(0,2)));
  }
  const relationsStats = require("../grade6-relations-stats-data.js");
  for (const [id,course] of Object.entries(relationsStats.units)) {
    assert.equal(linkUnits[id],course.title);
    const rows=course.stages.map(({title,topics},i)=>[id+"/"+(i+1),title,...topics]);
    assert.deepEqual(steps.filter(([route])=>route.startsWith(id+"/")),rows);
    expected.push(...rows.map(row=>row.slice(0,2)));
  }
  const estimatesFractions = require("../grade6-estimates-fractions-data.js");
  for (const [id,course] of Object.entries(estimatesFractions.units)) {
    assert.equal(linkUnits[id],course.title);
    const rows=course.stages.map(({title,topics},i)=>[id+"/"+(i+1),title,...topics]);
    assert.deepEqual(steps.filter(([route])=>route.startsWith(id+"/")),rows);
    expected.push(...rows.map(row=>row.slice(0,2)));
  }
  const letters = require("../grade6-letters-data.js");
  const distributive = require("../grade6-distributive.js");
  for (const [id,course] of Object.entries({...letters.units,...distributive.units})) {
    assert.equal(linkUnits[id],course.title);
    const rows=course.stages.map(({title,topics},i)=>[id+"/"+(i+1),title,...topics]);
    assert.deepEqual(steps.filter(([route])=>route.startsWith(id+"/")),rows);
    expected.push(...rows.map(row=>row.slice(0,2)));
  }
  const g2 = require("../g2-activities-data.js").units;
  for(const [id,unit] of Object.entries(g2)) {
    assert.equal(linkUnits[id],unit.title);
    const rows=unit.stages.map((stage,i)=>[id+"/"+(i+1),stage.title,...unit.topics]);
    assert.deepEqual(steps.filter(([route])=>route.startsWith(id+"/")),rows);
    expected.push(...rows.map(row=>row.slice(0,2)));
  }
  expected.push(...Object.entries(foundation).map(([id,{title}])=>[id+"/1",title]));
  for (const [id,{title,topics}] of Object.entries({...require("../curriculum-operations.js").units,...require("../upper-curriculum-operations.js").units,...require("../middle-curriculum-operations.js").units,...require("../direct-conditions.js").units})) {
    assert.equal(linkUnits[id],title);
    assert.deepEqual(steps.filter(([route])=>route.startsWith(id+"/")),[[id+"/1",title,...topics]]);
    expected.push([id+"/1",title]);
  }
  assert.deepEqual(steps.map(([route, title]) => [route, title]).sort(), expected.sort());
});

test("links use the published URLs and the return topic is limited to that step", () => {
  for (const [route, title, ...topics] of catalog) {
    assert.ok(title && topics.length);
    assert.equal(new Set(topics).size, topics.length);
    for (const topic of topics) {
      assert.match(topic, /^[a-z0-9-]+$/);
      assert.equal(appUrl(route, topic), "https://yggdrasilw-spec.github.io/sansu-hitotsuzutsu/?topic=" + topic + "#" + route);
      const goal = Object.values(require("../db-links.js").gradeOneGoals).find(g=>g.route===route&&g.topic===topic);
    assert.equal(dbUrl(route, topic), "https://yggdrasilw-spec.github.io/shogakusansu-trial/?topic=" + (goal?.dbTopic || topic));
    }
    assert.equal(dbUrl(route, "https://example.com/"), dbUrl(route, topics[0]));
  }
  assert.equal(dbUrl("column/999"), null);
});

test("grade summaries open directly from the grade menu", () => {
  const fs = require("node:fs");
  const path = require("node:path");
  const vm = require("node:vm");
  const emptyData = {stages:[], units:{}, lessons:{}, courses:{}};
  const source = file => fs.readFileSync(path.join(__dirname, "..", file), "utf8");
  const contents = vm.runInNewContext(source("math-icons.js")+"\n"+source("contents.js")+"\nSansuContents", {
    SansuDbLinks: require("../db-links.js"), PlaceData: emptyData,
    ...Object.fromEntries((source("contents.js").match(/\b\w+Data\b|\bGradeFourNextLesson\b|\bGradeSixGeometryLesson\b/g) || [])
      .map(name => [name,{...emptyData,bridge:emptyData,makeTen:emptyData,takeTen:emptyData}])),
    LessonRuns:{ status: route => ({kind:"start",href:"#"+route}) },
  });

  for (const [grade, id] of [[4, "grade-four-review"], [5, "grade-five-checkup"], [6, "review-six"]]) {
    const host = { innerHTML: "" };
    contents.render(host, grade, null, false);
    assert.match(host.innerHTML, new RegExp('data-unit="'+id+'"><a[^>]*href="#'+id+'"'), id);
  }
});


test("grade-one practices validate the exact diagnostic target before opening",()=>{
  const {gradeOneGoal, gradeOneGoals} = require("../db-links.js");
  for (const [code,goal] of Object.entries(gradeOneGoals)){
    assert.deepEqual(gradeOneGoal(code,goal.topic)?.step.slice(0,1),[goal.route]);
    assert.equal(gradeOneGoal(code,goal.dbTopic),undefined);
  }
  assert.equal(gradeOneGoal("constructor","o1-add-meaning"),undefined);
});
