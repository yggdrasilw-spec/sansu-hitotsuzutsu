"use strict";

const ReplayPractice = (() => {
  const legacy = new Set(["half/5","triangle/7","paired-bars/3","compare-conditions/3","case-repair/2"]);
  // Each listed stage has an independent, self-contained set. The guided
  // version and the first independent check always use the current syllabus.
  const rotations = {
    remain:[4], sugoroku:[4], kuku:[12], rectangle:[5], box:[6], water:[6],
    ruler:[6], "long-length":[6], time:[7], strategy:[7], "graph-perspective":[3],
    circle:[7], weight:[8,10], "measure-length":[8,10], multiply:[10,11],
    "cross-classification":[3],
    "decimal-times":[7], "shape-angles":[7], congruence:[7], "circle-perimeter":[7],
    "unit-speed":[9], "polygon-area":[9], "percentage-ratio":[8], "number-representations":[7],
    "box-volume":[8], "prisms-cylinders":[7], "number-groups":[8], "part-graphs":[8],
    "match-patterns":[7], "simple-proportion":[7], "decimal-structure":[8], "decimal-multiplication":[8],
    "decimal-division":[8], "fraction-add-subtract":[7],
    "circle-area":[8], "shape-symmetry":[8], "prism-volume":[8], ratio:[8],
    "scale-drawings":[8], "counting-cases":[8], "proportional-change":[9],
    "data-investigation":[8], "approximate-measures":[7], "fraction-multiples":[7],
    "letter-expressions":[7], "fraction-distributive":[2],
  };
  const seedRotations = {
    "angle-size":[12], "solid-space":[9,11], "division-column":[13], multiples:[9,11,13],
    "calculation-rules":[15], "change-patterns":[11], "large-numbers":[14], "line-graph":[12],
    "decimal-place":[11], "grade-four-decimal-add-sub":[10], "decimal-multiply":[10], "decimal-divide":[10],
    "fraction-meaning":[10], "fraction-add-sub":[9], "concept-bridges":[5],
  };
  const modes = Object.fromEntries([...legacy].map(route=>[route,"order"]));
  for (const [mode, courses] of [["order",rotations],["seed-order",seedRotations]]) {
    for (const [unit, stages] of Object.entries(courses)) {
      for (const stage of stages) modes[unit+"/"+stage] = mode;
    }
  }

  // Match each original slot: operation, representation, support and edge
  // cases. These authored sets are used only after the first attempt.
  const authored = {
    "group/6":[
      [[2,2],[5,0],[0,4]],
      [[3,2],[4,0],[0,4]],
    ],
    "day-span/3":[
      [
        {id:"day-24-signals-a",kind:"duration",hours:24},
        {id:"day-cross-a",kind:"arrival",start:23*60+40,minutes:50},
        {id:"day-over-a",kind:"duration",hours:28},
        {id:"day-same-a",kind:"arrival",start:17*60+45,minutes:35},
        {id:"day-minutes-a",kind:"duration",hours:25,extra:20},
        {id:"day-exact-a",kind:"arrival",start:23*60+25,minutes:35},
      ],
      [
        {id:"day-24-signals-b",kind:"duration",hours:24},
        {id:"day-cross-b",kind:"arrival",start:23*60+50,minutes:30},
        {id:"day-over-b",kind:"duration",hours:29},
        {id:"day-same-b",kind:"arrival",start:19*60+35,minutes:40},
        {id:"day-minutes-b",kind:"duration",hours:27,extra:25},
        {id:"day-exact-b",kind:"arrival",start:23*60+15,minutes:45},
      ],
    ],
    "fraction-multiply/8":[
      [
        [7,11,4,9],[13,20,5,1],[10,21,7,15],[14,9,3,7,"1と5/9"],
        [13,20,18,10,"","1.8"],[0,1,21,8], [11,18,6,7,"","","ひもは {a} m あります。その {b} を使うと、使うひもは何 m ですか。","m"],
      ],
      [
        [7,13,4,9],[13,18,6,1],[12,35,5,18],[16,9,3,8,"1と7/9"],
        [13,20,14,10,"","1.4"],[0,1,25,8],[11,15,5,8,"","","リボンは {a} m あります。その {b} を使うと、使うリボンは何 m ですか。","m"],
      ],
    ],
    "fraction-divide/8":[
      [
        [8,21,4,15],[8,9,6,1],[12,35,6,21],[19,10,5,12,"1と9/10"],
        [7,16,24,10,"","2.4"],[0,1,19,6],[19,24,5,8,"","","{a} L の水は、{b} L 入る容器の何個分ですか。","個分"],
      ],
      [
        [12,25,8,15],[8,11,4,1],[18,35,12,21],[13,10,5,14,"1と3/10"],
        [9,16,26,10,"","2.6"],[0,1,13,6],[15,28,5,7,"","","{a} L のジュースは、{b} L 入る容器の何個分ですか。","個分"],
      ],
    ],
  };
  const averageSeeds = [[27,28,29,27,30],[32,33,34,29,34]];
  const roundingSets = [[1,-100,1],[2,100,2]];
  for (const route of Object.keys(authored)) modes[route] = "questions";
  Object.assign(modes,{"group/2":"layout","record-context/3":"layout","rounding/14":"rounding","average/8":"average"});

  const labels = {
    order:"順を かえた れんしゅう", "seed-order":"順を かえた れんしゅう",
    layout:"ならびを かえた れんしゅう", questions:"別の もんだいで れんしゅう",
    rounding:"別の もんだいで れんしゅう", average:"別の もんだいで れんしゅう",
  };
  const modeFor = route => Object.hasOwn(modes,route) ? modes[route] : null;
  const label = mode => labels[mode] || "";
  function makePlan(route,id) {
    const mode = modeFor(route);
    return mode ? {version:1,mode,set:id-1} : null;
  }
  function planFor(route, attempt) {
    if (!attempt || attempt.sameOrder) return null;
    const plan = attempt.practice;
    if (plan?.version===1 && plan.mode===modeFor(route) && Number.isSafeInteger(plan.set) && plan.set>=0) return plan;
    // 607f828 stored only the ID and sameOrder. Preserve its exact rotation
    // when an unfinished attempt from that release is resumed.
    if (!Object.hasOwn(attempt,"practice") && attempt.sameOrder===false && legacy.has(route))
      return {version:1,mode:"order",set:attempt.id-1};
    return null;
  }
  function sourceIndex(index,count,plan) {
    return (plan?.mode==="order" || plan?.mode==="seed-order") && count>1 ?
      (index + 1 + plan.set % (count-1)) % count : index;
  }
  function practiceSeed(seed,plan) {
    if (plan?.mode!=="seed-order" || seed===0 || seed>6) return seed;
    const base = seed>3 ? 4 : 1;
    return base+sourceIndex(seed-base,3,plan);
  }
  const rotate = (rows,offset) => [...rows.slice(offset),...rows.slice(0,offset)];
  function rearrange(rows,set) {
    const amount = 1+set%(rows.length-1);
    const moved = rotate(rows,amount);
    if (JSON.stringify(moved)!==JSON.stringify(rows)) return moved;
    return rotate(rows,1);
  }
  function apply(route,stage,plan) {
    if (!stage || !plan) return stage;
    const {mode,set} = plan;
    if (mode==="order") {
      const rows = stage.rows;
      return rows?.length>1 ? {...stage,rows:rotate(rows,sourceIndex(0,rows.length,plan))} : stage;
    }
    if (mode==="questions") {
      const sets = authored[route];
      return {...stage,rows:sets[set%sets.length]};
    }
    if (mode==="layout" && route==="group/2") {
      return {...stage,rows:stage.rows.map(row=>rearrange([...row],set).join(""))};
    }
    if (mode==="layout" && route==="record-context/3") {
      return {...stage,rows:stage.rows.map(row=>({...row,records:rearrange(row.records,set),chartIndex:1-row.chartIndex}))};
    }
    if (mode==="average") {
      const seeds = averageSeeds[set%averageSeeds.length];
      const pairs = stage.pairs.map(([kind],i)=>[kind,seeds[i]]);
      return {...stage,pairs,rows:pairs.map(pair=>stage.create(...pair,true))};
    }
    if (mode==="rounding") {
      const adjustment = roundingSets[set%roundingSets.length];
      return {...stage,build:seed=>seed>=1 && seed<=3 ? stage.replayBuild(seed,adjustment) : stage.build(seed)};
    }
    return stage;
  }
  return {modeFor,label,makePlan,planFor,apply,sourceIndex,practiceSeed};
})();
if (typeof module === "object") module.exports = ReplayPractice;
