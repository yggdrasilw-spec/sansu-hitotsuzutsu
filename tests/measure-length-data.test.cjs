"use strict";
const assert = require("node:assert/strict");
const {test} = require("node:test");
const {stages,parse,issue} = require("../measure-length-data.js");
const {mathReading} = require("../learning-audio.js");

test("eight stages, with distinct independent examples and correct measures", () => {
  assert.equal(stages.length,10);
  const original=stages.slice(0,8);
  assert.equal(original.flatMap(stage=>stage.rows).length,33);
  const solo = original.at(-1);
  assert.ok(solo.solo);
  const earlier = original.slice(0,-1).flatMap(stage=>stage.rows).map(JSON.stringify);
  for (const row of solo.rows) assert.ok(!earlier.includes(JSON.stringify(row)));
  for (const q of stages.flatMap(stage=>stage.rows)) {
    if (q.kind === "align") assert.equal(q.correct,q.start);
    else if (q.kind === "interval") assert.equal(q.correct,q.step);
    else if (q.count) assert.equal(q.correct,q.end*q.step-q.start*q.step);
    else if (q.km) assert.equal(q.correct,q.km*1000+q.m+(q.extra||0));
    if (q.count) assert.ok(q.start>=0 && q.end>q.start && q.end<=q.count);
  }
});

test("offset practice requires a span before the fresh independent scale", () => {
  const [a,b,c,self] = stages[4].rows;
  assert.ok([a,b,c].every(q=>q.traceBeforeAnswer&&!q.independent));
  assert.ok(self.independent&&!self.traceBeforeAnswer);
  assert.ok(stages.flatMap(s=>s.rows).every(q=>q===self || !q.count ||
    q.start!==self.start || q.end!==self.end || q.step!==self.step));
});

test("the single-interval exercise changes the interval width before independent work", () => {
  const [a,b,c,self] = stages[2].rows;
  assert.ok([a,b,c].every(q=>q.intervalBeforeAnswer&&!q.independent));
  assert.ok(self.independent&&!self.intervalBeforeAnswer);
  assert.ok(stages.flatMap(s=>s.rows).every(q=>q===self || q.kind!=="interval" || q.step!==self.step));
  for(const q of [a,b,c,self]){
    assert.equal(q.end-q.start,4);
    assert.equal(issue(q,q.step*4),"gap");
    assert.equal(issue(q,parse(q,q.step+"mm")),"unit");
  }
});

test("flexible input preserves the requested form and identifies separate errors", () => {
  const [unit,,interval,,offset,convert,route] = stages.map(stage=>stage.rows[0]);
  const reverse = stages[5].rows[2];
  assert.equal(parse(unit," みりめーとる "), "mm");
  assert.equal(parse(unit,"ア"), "mm");
  assert.equal(parse(offset,"６０センチメートル"),60);
  assert.equal(issue(offset,parse(offset,"60m")),"unit");
  assert.equal(issue(interval,20),"gap");
  assert.equal(issue(offset,90),"start");
  assert.equal(issue(offset,30),"end");
  assert.equal(issue(offset,6),"tickCount");
  assert.equal(parse(convert,"１，０００ｍ"),1000);
  assert.deepEqual(parse(reverse,"２キロメートル５６０メートル"),{km:2,m:560});
  assert.equal(issue(reverse,parse(reverse,"1km1560m")),"group");
  assert.equal(issue(reverse,parse(reverse,"2km500m")),"remainder");
  assert.equal(issue(route,1150),"second");
  assert.equal(issue(route,390),"exchange");
});
test("common math narration reads the new unit expressions", () => {
  assert.equal(mathReading("１ｋｍ＝１，０００ｍ"),"1 キロメートル イコール 1000 メートル");
  assert.equal(mathReading("2cm ＋ 3mm → □mm"),"2 センチメートル たす 3 ミリメートル から しかく ミリメートル");
  assert.equal(mathReading("2km 560m"),"2 キロメートル 560 メートル");
});

test("measurement plans pair plausible estimate ranges with tools and fresh readings",()=>{
  const [guided,solo]=stages.slice(8);
  assert.ok(solo.solo);
  const seen=new Set();
  for(const q of [...guided.rows,...solo.rows]){
    assert.ok(!seen.has(q.correct));seen.add(q.correct);
    assert.equal(q.estimate,q.correct<30?0:1);
    assert.equal(q.tool,q.step===1?0:1);
    assert.equal(q.correct,(q.end-q.start)*q.step);
    assert.ok(q.correct<(q.tool===0?30:300));
  }
});
