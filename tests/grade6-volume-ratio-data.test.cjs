"use strict";

const assert=require("node:assert/strict");
const test=require("node:test");
const {units,targets,check}=require("../grade6-volume-ratio-data.js");
const solids=units["prism-volume"].stages;
const ratios=units.ratio.stages;

test("independent formulas check every layer, base area, volume and inverse height",()=>{
  const formulas={
    rect:q=>q.a*q.b,
    triangle:q=>q.a*q.b/2,
    cylinder:q=>q.a**2*157/50,
    half:q=>q.a**2*157/100,
    trapezoid:q=>(q.a+q.upper)*q.b/2,
    notch:q=>q.a*q.b-q.cut[0]*q.cut[1],
  };
  for (const stage of solids) for (const q of stage.rows) {
    const area=formulas[q.shape](q);
    const volume=Math.round(area*q.h*1e6)/1e6;
    assert.ok(q.h>0 && area>0);
    assert.equal(targets.baseArea(q),area);
    assert.equal(check(q,"volume",String(volume)+" cm³"),"");
    assert.equal(check(q,"heightFromVolume",String(q.h)+" cm"),"");
  }
  assert.deepEqual(solids[1].rows.map(q=>targets.heightLine(q)),["a","b","c"]);
  assert.deepEqual(solids[1].rows.map(q=>targets.baseFaces(q)),["ab","bc","ac"]);
  const first=solids[0].rows[0];
  assert.equal(check(first,"volume","１８ ｃｍ³"),"");
  assert.equal(check(first,"volume","18 cm²"),"dimensions");
  assert.equal(check(first,"volume","6"),"layerOnly");
  assert.equal(check(solids[2].rows[0],"baseArea","42"),"notHalved");
  assert.equal(targets.volume(solids.at(-1).rows[1]),572.265);
});

test("written order, equality, ratio value and partition each have their own answer contract",()=>{
  const expected=[
    ["6:3","2:6","6:4"],["4:7","8:3","9:5"],["3/4","10/11","1/1"],
    ["12:20","12:21","25:10"],["3:5","2:3","14:15"],
    [63,77,96],[26,68,69],["17:12","22/35","6:11",143,95],
  ];
  ratios.forEach((stage,i)=>stage.rows.forEach((q,j)=>{
    const phase=q.phases.at(-1);
    assert.equal(targets[phase](q),expected[i][j]);
    assert.equal(check(q,phase,String(expected[i][j])),"");
    if (q.total) {
      const parts=q.a+q.b;
      assert.equal(q.total/parts,targets.onePart(q));
      assert.equal(targets.leftShare(q)+targets.rightShare(q),q.total);
      assert.equal(targets.leftShare(q)*q.b,targets.rightShare(q)*q.a);
    }
  }));
  assert.equal(check(ratios[0].rows[0],"ratioWrite","６：３"),"");
  assert.equal(check(ratios[0].rows[0],"ratioWrite","3対6"),"ratioReverse");
  assert.equal(check(ratios[0].rows[0],"ratioWrite","2:1"),"ratioWrite");
  assert.equal(check(ratios[2].rows[0],"ratioValue","0.75"),"");
  assert.equal(check(ratios[2].rows[0],"ratioValue","6/8"),"");
  assert.equal(check(ratios[2].rows[0],"ratioValue","4/3"),"ratioReverse");
  assert.equal(check(ratios[2].rows[0],"ratioValue","9:12"),"formValue");
  assert.equal(check(ratios[4].rows[0],"simpleRatio","6:10"),"simpleRatio");
  assert.equal(check(ratios[4].rows[0],"simpleRatio","3:0"),"ratioFormat");
});

test("all independent examples use new givens and omit guide actions",()=>{
  const solidKey=q=>[q.shape,q.a,q.b,q.h,q.upper,q.cut].join("/");
  const ratioKey=q=>[q.a,q.b].join(":");
  for (const [stages,key] of [[solids,solidKey],[ratios,ratioKey]]) {
    assert.equal(stages.length,8);
    const reviewed=new Set(stages.slice(0,-1).flatMap(s=>s.rows.map(key)));
    for (const q of stages.at(-1).rows) {
      assert.equal(q.phases.length,1);
      assert.ok(!reviewed.has(key(q)));
    }
  }
  const rows=[...solids,...ratios].flatMap(stage=>stage.rows);
  assert.equal(rows.length,53);
  assert.equal(rows.reduce((acc,q)=>acc+q.phases.length,0),86);
});

test("ratio quantity answers accept their matching item and group units", () => {
  const data = require("../grade6-volume-ratio-data.js");
  const questions = data.units.ratio.stages.flatMap(stage => stage.rows);
  for (const [phase, suffix] of [["pairedAmount", "個"], ["partsTotal", "こ分"], ["onePart", "こ"], ["leftShare", "個"], ["rightShare", "こ"]]) {
    const question = questions.find(row => row.phases.includes(phase));
    assert.ok(question, phase);
    const correct = data.targets[phase](question);
    assert.equal(data.check(question, phase, String(correct) + suffix), "");
    assert.notEqual(data.check(question, phase, String(correct) + "cm"), "");
    assert.notEqual(data.check(question, phase, String(correct+1) + suffix), "");
  }
});
