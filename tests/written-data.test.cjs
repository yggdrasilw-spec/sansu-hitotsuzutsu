"use strict";

const assert = require("node:assert/strict");
const test = require("node:test");
const {stages,plan,phases,sum,parse,issue} = require("../written-data.js");

test("written practice preserves place value at every exchange and yields the correct answer", () => {
  const quantity = digits => digits.reduce((total,n,i) => total+n*10**i,0);
  const all = stages.flatMap(stage => stage.rows);
  assert.equal(new Set(all.map(p => [p.a,p.op,p.b].join(" "))).size,36);
  for (const p of all) {
    const steps = plan(p);
    const final = steps.filter(q => q.type==="digit").map(q => q.answer);
    assert.ok(final.every(n => Number.isInteger(n) && n>=0 && n<=9));
    assert.equal(quantity(final),sum(p));
    for (const q of steps.filter(q => q.type==="exchange")) {
      assert.equal(Math.abs(q.from-q.to),1);
      assert.equal(quantity(q.before),quantity(q.after));
      assert.equal(q.before[q.from]-q.after[q.from],q.n);
      assert.equal(q.after[q.to]-q.before[q.to],q.take);
    }
  }
});

test("two zero places are crossed in order and each donor and receiving place are rewritten", () => {
  const p = stages[6].rows[0];
  const steps = plan(p);
  assert.deepEqual(steps.filter(q => q.type==="exchange").map(q => [q.from,q.to]),[[3,2],[2,1],[1,0]]);
  assert.deepEqual(steps.filter(q => q.type==="memo").map(q => [q.place,q.answer]),[[3,6],[2,10],[2,9],[1,10],[1,9],[0,14]]);
  assert.equal(issue(p,steps[1],7),"donor");
  assert.equal(issue(p,steps[2],0),"receiver");
});

test("unassisted items use fresh operands and keep placement and exchange scaffolds out", () => {
  const solo = stages.at(-1);
  assert.equal(solo.rows.length,9);
  const seen = new Set(stages.slice(0,-1).flatMap(stage => stage.rows.map(p => p.a+" "+p.op+" "+p.b)));
  for (const p of solo.rows) {
    assert.ok(!seen.has(p.a+" "+p.op+" "+p.b));
    const expected = p.story ? ["sign","total"] : p.verify ? ["total","inverse","check"] : ["total"];
    assert.deepEqual(phases(solo.kind,p).map(q => q.type),expected);
  }
  assert.equal(phases(solo.kind,solo.rows[6]).at(-1).answer,6002);
  assert.equal(phases(solo.kind,solo.rows[7]).at(-1).answer,4819);
});

test("written number entry accepts full-width digits, grouping and common problem units", () => {
  assert.equal(parse(" ６，６１８ まい "),6618);
  assert.equal(parse("942冊"),942);
  assert.equal(parse("０"),0);
  for (const bad of ["", "1 2", "12,34", "12.0", "<b>1</b>"]) assert.equal(parse(bad),null);
});
