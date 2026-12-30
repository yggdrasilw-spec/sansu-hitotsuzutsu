"use strict";

const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const replay = require("../replay-practice");
const root = path.resolve(__dirname,"..");

function catalogue() {
  const read = file => fs.readFileSync(path.join(root,file),"utf8");
  const scope = vm.createContext({URL, URLSearchParams, localStorage:{getItem:()=>null},
    location:{href:"https://example.test/",search:"",hash:""}});
  scope.window = scope;
  for (const [,file] of read("index.html").matchAll(/<script src="([^"?]+)(?:\?[^"]*)?" defer>/g)) {
    if (file==="app.js" || file==="learning-controls.js") continue;
    vm.runInContext(read(file),scope,{filename:file});
  }
  return vm.runInContext(`({
    steps:SansuDbLinks.exerciseSteps, grade:SansuContents.gradeOf,
    stages:{...SansuContents.legacyStages(),
      ...Object.fromEntries(Object.entries({...ComparisonData.courses,...ReviewDecimalData.courses,
        ...DecimalFractionData.courses}).map(([id,course])=>[id,course.stages])),
      ...Object.fromEntries(Object.entries(SorobanData.units).map(([id,course])=>[id,course.steps])),
      column:ColumnArithmetic.stages,
      numbers:units.numbers.stages.map(([title],i)=>NumbersPracticeData.lessons[i] || {title}),
      rectangle:[...RectangleData.stages,{title:RectangleGridLesson.title,questions:RectangleGridLesson.questions,fixed:true}],
    },
    foundation:{...FoundationOperationsData,...GradeTwoNumberOperations.units,...CurriculumOperations.units,
      ...UpperCurriculumOperations.units,...MiddleCurriculumOperations.units,...DirectConditions.units},
  })`,scope);
}

function classify({steps,stages,grade,foundation}) {
  return Array.from(steps,([route,title])=>{
    const [unit,index] = route.split("/");
    const stage = stages[unit]?.[Number(index)-1];
    const mode = replay.modeFor(route);
    const reason = mode || (stage?.solo || stage?.independent ? "review-required" :
      foundation[unit] || stage?.fixed || (stage?.rows?.length ?? stage?.items?.length ?? stage?.values?.length) === 1 ? "fixed-activity" :
      stage ? "teaching-sequence" : "metadata-unavailable");
    return {grade:grade(unit),route,title,mode,reason,stage};
  });
}

const serialize = row => JSON.stringify(row,(key,value)=>key==="id"?undefined:value);
function signature(stage) {
  if (stage.rows) return Array.from(stage.rows,serialize);
  if (stage.build) return [1,2,3].map(seed=>serialize(stage.build(seed)));
  return [];
}
function compareBanks({route,stage,mode}) {
  const normal = new Set(signature(stage));
  if (!["questions","rounding","average"].includes(mode)) return 0;
  const seen = new Set([...signature(replay.apply(route,stage,replay.makePlan(route,1))),
    ...signature(replay.apply(route,stage,replay.makePlan(route,2)))]);
  return [...seen].filter(row=>!normal.has(row)).length;
}

if (require.main===module) {
  const entries = classify(catalogue());
  const counts = {};
  for (const entry of entries) {
    const grade = counts[entry.grade] ??= {};
    grade[entry.reason] = (grade[entry.reason] ?? 0)+1;
  }
  const totals = {};
  for (const {reason} of entries) totals[reason] = (totals[reason] ?? 0)+1;
  const summary = {stages:entries.length,varied:entries.filter(entry=>entry.mode).length,
    newQuestions:entries.filter(entry=>entry.mode).reduce((total,entry)=>total+compareBanks(entry),0),
    totals,counts};
  console.log(JSON.stringify(summary,null,2));
  if (process.argv[2]) {
    const rows = entries.map(({grade,route,title,reason})=>[grade,route,reason,title].join("\t"));
    fs.writeFileSync(process.argv[2],"grade\troute\tclassification\ttitle\n"+rows.join("\n")+"\n");
  }
}

module.exports = {catalogue,classify,signature,compareBanks};
