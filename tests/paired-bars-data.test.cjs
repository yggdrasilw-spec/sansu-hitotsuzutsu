"use strict";
const assert=require("node:assert/strict");
const test=require("node:test");
const d=require("../paired-bars-data.js");

test("every paired graph has a unique task and a valid scale and answer",()=>{
  const expected=[[15,10],[10,30],[80,40],[150,150],[0,40],[150,150],[20,20],[50,100]];
  const all=d.stages.flatMap(x=>x.rows);
  assert.equal(all.length,expected.length);
  assert.equal(new Set(all.map(q=>q.id)).size,all.length);
  assert.equal(new Set(all.map(q=>JSON.stringify([q.categories,q.series,q.tick,q.heights,q.pair]))).size,all.length);
  for (const [i,q] of all.entries()) {
    assert.equal(q.categories.length,q.heights.length);
    assert.equal(q.series.length,2);
    assert.ok(q.heights.every(pair=>pair.length===2&&pair.every(n=>Number.isInteger(n)&&n>=0&&n<=d.cap(q))));
    assert.ok(!d.equal(...q.pair));
    assert.deepEqual(d.values(q),expected[i],q.id);
    const [a,b]=expected[i];
    const state={selected:q.pair,tick:String(q.tick),answers:[a,b,Math.abs(a-b)].map(String),relation:a===b?"same":a>b?"first":"second"};
    for (const phase of ["find","scale","read"]) assert.equal(d.assess(q,phase,state),"",q.id);
  }
  const solo=d.stages.find(stage=>stage.solo).rows;
  assert.ok([20,50].every(tick=>solo.some(q=>q.tick===tick)));
  assert.ok(solo.some(q=>d.values(q).includes(0)));
  assert.ok(solo.some(q=>d.compare(d.values(q))==="same"));
});

test("paired charts distinguish swapped series, scale, tick counts, units and zero",()=>{
  const q=d.stages[1].rows[0], zero=d.stages[2].rows[0];
  assert.equal(d.assess(q,"find",{selected:q.pair.toReversed()}),"legend");
  assert.equal(d.assess(q,"find",{selected:[q.pair[0],null]}),"choose");
  assert.equal(d.assess(q,"scale",{tick:"２０ 人"}),"");
  assert.equal(d.assess(q,"scale",{tick:"20枚"}),"format");
  assert.equal(d.assess(q,"scale",{tick:"1"}),"scale");
  assert.equal(d.assess(q,"read",{answers:["4","40","40"],relation:"first"}),"tick-count");
  assert.equal(d.assess(q,"read",{answers:["80人","40","20"],relation:"first"}),"difference");
  assert.equal(d.assess(q,"read",{answers:["80","40","40"],relation:"same"}),"relation");
  assert.equal(d.assess(zero,"read",{answers:["20","40","20"],relation:"second"}),"zero");
});
