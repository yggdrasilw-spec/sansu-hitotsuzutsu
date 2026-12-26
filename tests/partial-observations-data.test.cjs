"use strict";
const assert=require("node:assert/strict");
const test=require("node:test");
const day=require("../day-span-data");
const cases=require("../case-repair-data");

test("one full day conserves 24 hours and is distinct from a 12-hour half-day",()=>{
  for(const q of day.stages[0].rows){
    assert.equal(q.blocks.reduce((a,b)=>a+b,0),24);
    assert.equal(day.issue(q,["1","24"],q.blocks.length-1),"incomplete-day");
    assert.equal(day.issue(q,["1","12"],q.blocks.length),"hour");
    assert.equal(day.issue(q,["１","２４"],q.blocks.length),"");
  }
  for(const q of day.stages[1].rows){
    assert.equal(day.issue(q,day.expected(q).map(String),q.start+q.minutes-1),"short");
    assert.equal(day.issue(q,day.expected(q).map(String),q.start+q.minutes+1),"long");
    assert.equal(day.issue(q,day.expected(q).map(String),q.start+q.minutes),"");
  }
});
test("all minutes across both days agree with UTC calendar rollover",()=>{
  const epoch=Date.UTC(2025,0,1);
  for(let minute=0;minute<2880;minute++){
    const date=new Date(epoch+minute*60000);
    assert.deepEqual(day.parts(minute),[date.getUTCDate()-1,date.getUTCHours(),date.getUTCMinutes()]);
  }
  assert.equal(day.clock(720),"午後0時");
  assert.equal(day.clock(1440),"午前0時");
  const guided=day.stages[1].rows.map(q=>[q.start,q.minutes].join(":"));
  for(const q of day.stages[2].rows){
    const expected=day.expected(q);
    assert.equal(day.issue(q,expected.map(String),0),"");
    assert.equal(day.issue(q,[String(expected[0]+1),...expected.slice(1).map(String)],0),"day");
    assert.ok(!guided.includes([q.start,q.minutes].join(":")));
  }
});
test("case records require correcting duplicate, missing and invalid rows, not just their total",()=>{
  const ids=new Set();
  for(const q of cases.stages.flatMap(s=>s.rows)){
    assert.ok(!ids.has(q.id));
    ids.add(q.id);
    const expected=[];
    for(let i=0;i<q.labels.length;i++)for(let j=0;j<q.labels.length;j++){
      if(i!==j&&(q.ordered||j>i))expected.push([i,j]);
    }
    assert.deepEqual(cases.possibilities(q.labels.length,q.ordered),expected);
    const before=cases.analyze(q,q.rows);
    assert.ok(before.invalid.length+before.duplicate.length+before.missing.length>0);
    const remove=[...before.invalid,...before.duplicate];
    const corrected=q.rows.filter((_,i)=>!remove.includes(i)).concat(before.missing.map(pair=>pair.split(":").map(Number)));
    assert.deepEqual(cases.analyze(q,corrected),{invalid:[],duplicate:[],missing:[]});
    assert.deepEqual(cases.analyze(q,[...corrected].reverse()),{invalid:[],duplicate:[],missing:[]});
    assert.equal(cases.analyze(q,[...corrected,[0,0]]).invalid.length,1);
  }
  const [unordered,ordered]=cases.stages[1].rows;
  for(const q of [unordered,ordered]) {
    assert.equal(q.rows.length,cases.possibilities(q.labels.length,q.ordered).length);
    assert.deepEqual([cases.analyze(q,q.rows).duplicate.length,cases.analyze(q,q.rows).missing.length],[1,1]);
  }
  assert.equal(cases.key([0,1],false),cases.key([1,0],false));
  assert.notEqual(cases.key([0,1],true),cases.key([1,0],true));
});
