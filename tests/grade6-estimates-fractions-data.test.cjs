"use strict";

const {test}=require("node:test");
const assert=require("node:assert/strict");
const d=require("../grade6-estimates-fractions-data.js");
const units=Object.values(d.units);
const rows=unit=>unit.stages.flatMap(stage=>stage.rows);
const answer=(q,key)=>key==="timesValue"?q.num+"/"+q.den:key==="reverseTimes"?q.den+"/"+q.num:
  d.numeric.includes(key)?String(d.targets[key](q)):d.targets[key](q);

test("every authored estimate has distinct valid bounds and accepts several defensible values",()=>{
  const estimates=rows(units[0]);
  assert.ok(estimates.some(q=>q.triangle));
  assert.ok(estimates.some(q=>q.volume));
  for (const q of estimates) {
    const outerCells=Array(q.depth).fill(q.width).reduce((sum,n)=>sum+n,0);
    const inset=q.triangle?3:2;
    const innerCells=Array(q.depth-inset).fill(q.width-inset).reduce((sum,n)=>sum+n,0);
    const square=q.scale*q.scale;
    const factor=q.height/(q.triangle?2:1);
    const min=innerCells*square*factor, max=outerCells*square*factor;
    assert.equal(d.lower(q),min,q.name);
    assert.equal(d.upper(q),max,q.name);
    assert.ok(0<min&&min<max,q.name);
    for (const n of [min,min+.25*(max-min),max]) {
      assert.equal(d.check(q,"estimateValue",n+" "+d.unit(q)),"",q.name);
    }
    assert.equal(d.check(q,"estimateValue",String(min-.5)),"tooSmall",q.name);
    assert.equal(d.check(q,"estimateValue",String(max+.5)),"tooLarge",q.name);
    assert.equal(d.check(q,"estimateValue",max+(q.volume?"cm2":"cm3")),"estimateUnitInput",q.name);
  }
});

test("every fraction multiple follows division into equal parts and recovers the original exactly",()=>{
  for (const q of rows(units[1])) {
    assert.equal(q.base%q.den,0,q.name);
    const part=q.base/q.den;
    const compared=Array(q.num).fill(part).reduce((sum,n)=>sum+n,0);
    assert.equal(d.compared(q),compared,q.name);
    assert.equal(d.check(q,"comparedValue",compared+" "+q.unit),"");
    assert.equal(d.check(q,"baseValue",String(compared/q.num*q.den)),"");
    assert.equal(d.check(q,"timesValue",q.den+"/"+q.num),"flipBase");
    assert.equal(d.check(q,"reverseTimes",q.num+"/"+q.den),"flipBase");
    assert.equal(d.check(q,"sizeRelation",compared<q.base?"smaller":"larger"),"");
  }
});

test("each authored interaction has a reachable answer and independent questions use fresh cases",()=>{
  for (const unit of units) {
    const identity=q=>q.mode==="estimate"?[q.width,q.depth,q.scale,q.height,Boolean(q.triangle)].join("/"):
      [q.base,q.num,q.den].join("/");
    const prior=new Set(unit.stages.filter(stage=>!stage.solo).flatMap(stage=>stage.rows.map(identity)));
    const independent=unit.stages.filter(stage=>stage.solo).flatMap(stage=>stage.rows.map(identity));
    assert.equal(independent.length,6);
    assert.equal(new Set(independent).size,independent.length);
    assert.ok(independent.every(key=>!prior.has(key)));
    for (const q of rows(unit)) for (const key of q.phases) {
      const value=answer(q,key);
      assert.equal(d.check(q,key,value),"",q.name+" "+key);
      const options=d.options(q,key);
      if (options) assert.equal(options.filter(([id])=>id===value).length,1);
      if (d.board.includes(key)) assert.ok(value>0&&value<=12);
    }
  }
  assert.equal(d.check(rows(units[1])[0],"timesValue","２／３ 倍"),"");
});
