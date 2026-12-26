"use strict";

const {test} = require("node:test");
const assert = require("node:assert/strict");
const {lessons,split,bundleStatus,checkNumber,checkEquation} = require("../numbers-practice-data.js");
const early = require("../early-tens-data.js");

test("practice extends the one-bundle lesson with distinct multi-bundle and zero-place facts", () => {
  const earlyTotals=new Set(early.stages.flatMap(stage=>stage.rows.map(row=>row.total)));
  const totals=Object.values(lessons).filter(lesson=>lesson.kind!=="equation").flatMap(({rows})=>rows.flat());
  assert.equal(totals.length,new Set(totals).size);
  assert.ok(totals.every(total=>!earlyTotals.has(total)));
  for (const total of totals) {
    const {tens,ones}=split(total);
    assert.equal(tens*10+ones,total);
    assert.ok(ones>=0 && ones<10);
  }
  assert.ok(lessons[0].rows.some(([total])=>split(total).tens>2));
  assert.equal(split(70).ones,0);
  assert.equal(checkNumber("０",0,1),"");
  assert.equal(checkNumber("",0,1),"blank");
  assert.equal(checkNumber("10",0,1),"digit");
  assert.equal(checkNumber("7",0,1),"count");
  assert.deepEqual([9,10,11].map(bundleStatus),["few","","many"]);
});

test("a full subtraction equation checks the operands, sign and result separately", () => {
  const facts=lessons[15].rows.flat();
  assert.equal(facts.length,new Set(facts.map(String)).size);
  const earlyFacts=new Set(early.stages.flatMap(({rows})=>rows.filter(q=>q.change<0).map(q=>[q.start,-q.change].toString())));
  for (const [start,taken] of facts) {
    assert.ok(!earlyFacts.has([start,taken].toString()));
    assert.ok(start>=20 && start<=99 && taken>=1 && taken<=start%10);
    assert.equal(checkEquation(start+"−"+taken+"＝"+(start-taken),[start,taken]),"");
  }
  assert.equal(checkEquation(" ３７ － ２ ＝ ３５ ",[37,2]),"");
  assert.deepEqual(["","35","2-37=35","37+2=35","37-3=35","37-2=5"].map(s=>checkEquation(s,[37,2])),
    ["blank","format","start","symbol","taken","rest"]);
});
