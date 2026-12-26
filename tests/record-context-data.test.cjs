"use strict";
const assert=require("node:assert/strict");
const test=require("node:test");
const data=require("../record-context-data");
const questions=data.stages.flatMap(stage=>stage.rows);

test("all original records are counted exactly once with either temporal or spatial labels",()=>{
  assert.equal(questions.length,8);
  const independent=data.stages.at(-1);
  assert.equal(independent.solo,true);
  assert.equal(independent.rows.length,4);
  for(const q of questions){
    assert.ok(q.records.every(r=>r.length===3&&r.every(n=>n>=0&&n<3)));
    for(const axis of [0,1,2]){
      const oracle=q.fields[axis][1].map((_,n)=>q.records.filter(card=>card[axis]===n).length);
      assert.deepEqual(data.counts(q,axis),oracle);
      assert.equal(oracle.reduce((a,b)=>a+b),q.records.length);
    }
    const tally=data.counts(q,q.axis);
    const [a,b]=q.pair.map(i=>tally[i]), relation=a===b?"same":a>b?"first":"second";
    assert.deepEqual(data.read(q),{tally,a,b,relation,gap:Math.abs(a-b)});
    const valid={axis:q.axis,placed:q.records.map(card=>card[q.axis]),
      counts:tally.map(n=>String.fromCharCode(0xff10+n)),chart:q.chartIndex,
      answers:[a,b,Math.abs(a-b)].map(String),relation};
    for(const phase of ["criterion","sort","table","graph","read"])assert.equal(data.assess(q,phase,valid),"",q.id);
    const charts=data.graphs(q);
    assert.deepEqual(charts[q.chartIndex],{labels:q.fields[q.axis][1],values:tally});
    assert.notDeepEqual(charts[1-q.chartIndex],charts[q.chartIndex]);
    assert.equal(charts[1-q.chartIndex].values.reduce((x,y)=>x+y),q.records.length);
  }
});

test("wrong criterion, lost records, permuted assignments, scale and tied evidence are distinct",()=>{
  const q=data.stages[2].rows[0], {tally,a,b,gap}=data.read(q);
  assert.ok(tally.includes(0));
  assert.equal(data.assess(q,"criterion",{axis:1-q.axis}),"criterion");
  const positions=q.records.map(card=>card[q.axis]);
  assert.equal(data.assess(q,"sort",{placed:[null,...positions.slice(1)]}),"unplaced");
  const i=positions.findIndex(n=>n!==positions[0]);
  [positions[0],positions[i]]=[positions[i],positions[0]];
  assert.equal(data.assess(q,"sort",{placed:positions}),"classification");
  const bad=tally.map(String);
  bad[tally.indexOf(0)]="1";
  assert.equal(data.assess(q,"table",{counts:bad}),"zero");
  assert.equal(data.assess(q,"graph",{chart:1-q.chartIndex}),"chart-values");
  assert.equal(data.assess(q,"read",{answers:[String(a-1),String(b),String(gap)],relation:"first"}),"evidence");
  assert.equal(data.assess(q,"read",{answers:[a,b,gap+1].map(String),relation:"first"}),"difference");
  const tie=data.stages[2].rows[1];
  assert.equal(data.assess(tie,"graph",{chart:1-tie.chartIndex}),"chart-axis");
  const d=data.read(tie);
  assert.equal(d.relation,"same");
  assert.equal(data.assess(tie,"read",{answers:[d.a,d.b,0].map(String),relation:"first"}),"relation");
  assert.equal(data.assess(tie,"read",{answers:[d.a,d.b,0].map(String),relation:"same"}),"");
});
