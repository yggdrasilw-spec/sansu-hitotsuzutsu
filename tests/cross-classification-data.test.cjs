"use strict";
const assert=require("node:assert/strict");
const test=require("node:test");
const data=require("../cross-classification-data");
const rows=data.stages.flatMap(stage=>stage.rows);

test("the eight new record sets preserve all records, totals and both axis orientations",()=>{
  assert.equal(rows.length,8);
  assert.equal(new Set(rows.map(q=>q.records.map(r=>r.join("")).sort().join(" "))).size,rows.length);
  for(const q of rows){
    assert.ok(q.records.every(r=>r.length===3&&r.every(x=>x===0||x===1)));
    const [a,b]=q.axes, [x,y]=q.targets;
    const expected=[[0,0],[0,1],[1,0],[1,1]].map(([i,j])=>q.records.filter(r=>r[a]===i&&r[b]===j).length);
    assert.deepEqual(data.matrix(q,q.axes),expected,q.id);
    assert.deepEqual(data.matrix(q,[b,a]),[expected[0],expected[2],expected[1],expected[3]],q.id);
    assert.equal(expected.reduce((sum,n)=>sum+n),q.records.length,q.id);
    const margin=q.records.filter(record=>record[a]===x).length;
    assert.deepEqual(data.measures(q),[expected[x*2+y],margin]);
    for(const chosen of [q.axes,[b,a]]){
      const state={chosen,kind:0,placed:q.records.map(r=>data.cell(r,chosen)),
        counts:data.matrix(q,chosen).map(n=>String.fromCharCode(0xff10+n)),answers:data.measures(q).map(String)};
      for(const phase of ["plan","kind","sort","table","read"])assert.equal(data.assess(q,phase,state),"",q.id);
    }
  }
});

test("classifying every record is required even when a swap preserves the cell totals",()=>{
  const q=data.stages[2].rows[1], chosen=q.axes;
  const placed=q.records.map(r=>data.cell(r,chosen));
  const other=placed.findIndex(k=>k!==placed[0]);
  assert.ok(other>=0);
  const swapped=[...placed];
  [swapped[0],swapped[other]]=[swapped[other],swapped[0]];
  assert.deepEqual(swapped.slice().sort(),placed.slice().sort());
  assert.equal(data.assess(q,"sort",{chosen,placed:swapped}),"intersection");
  assert.equal(data.assess(q,"sort",{chosen,placed:[null,...placed.slice(1)]}),"unplaced");
  assert.equal(data.assess(q,"plan",{chosen:[q.axes[0],3-q.axes[0]-q.axes[1]]}),"criteria");
  assert.equal(data.assess(q,"kind",{kind:1}),"kind");
});

test("zero, formats and replacing a conjunction with a marginal total remain distinct",()=>{
  const q=data.stages[2].rows[0], chosen=q.axes;
  const counts=data.matrix(q,chosen).map(String);
  const [combined,total]=data.measures(q);
  assert.equal(combined,0);
  assert.ok(total>0);
  const bad=[...counts];
  bad[counts.indexOf("0")]="1";
  assert.equal(data.assess(q,"table",{chosen,counts:bad}),"zero");
  bad[counts.indexOf("0")]="0e0";
  assert.equal(data.assess(q,"table",{chosen,counts:bad}),"format");
  assert.equal(data.assess(q,"read",{answers:[String(total),String(total)]}),"marginal");
  assert.equal(data.assess(q,"read",{answers:["0","0"]}),"read-total");
});
