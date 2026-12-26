"use strict";

const assert = require("node:assert/strict");
const {test} = require("node:test");
const {stages,expected,extent,boardIssue,numberIssue} = require("../ruler-data.js");

test("six ruler stages cover five operations and use fresh independent questions", () => {
  assert.equal(stages.length,6);
  assert.deepEqual(stages.map(s=>s.rows.length),[3,3,3,3,3,5]);
  assert.deepEqual(stages.map(s=>s.rows.map(q=>q.kind)),[
    ["align","align","align"],["trace","trace","trace"],["trace","trace","trace"],
    ["angle","angle","angle"],["draw","draw","draw"],["read","read","draw","read","read"],
  ]);
  const practice = stages.slice(0,-1).flatMap(s=>s.rows.map(q=>q.length));
  for (const q of stages.at(-1).rows) {
    assert.ok(stages.at(-1).solo);
    if (!q.start) assert.ok(!practice.includes(q.length));
  }
  for (const q of stages.flatMap(s=>s.rows)) assert.ok(q.length > 0 && q.length+(q.start || 0) <= extent(q));
});

test("ruler checks separate the zero mark, angle, and endpoint", () => {
  assert.equal(boardIssue(stages[0].rows[0],1),"zero");
  assert.equal(boardIssue(stages[0].rows[0],0),"");
  const q = stages[3].rows[0];
  assert.equal(boardIssue(q,-12),"slope");
  assert.equal(boardIssue(q,q.angle),"");
  const draw = stages[4].rows[2];
  assert.equal(boardIssue(draw,25),"short");
  assert.equal(boardIssue(draw,27),"long");
  assert.equal(boardIssue(draw,26),"");
});

test("ruler input keeps large and small intervals separate", () => {
  const q = stages[2].rows[1];
  assert.deepEqual(expected(q),[2,8]);
  assert.equal(numberIssue(q,["２ｃｍ","８ mm"]),"");
  assert.equal(numberIssue(q,["2mm","8"]),"unit");
  assert.equal(numberIssue(q,["","8"]),"blank");
  assert.equal(numberIssue(q,["two","8"]),"number");
  assert.equal(numberIssue(q,["1","18"]),"group");
  assert.equal(numberIssue(q,["3","8"]),"cm");
  assert.equal(numberIssue(q,["2","9"]),"ticks");
  assert.equal(numberIssue(q,["2","7"]),"mm");
});

test("marks at non-zero starts represent differences in whole and small intervals", () => {
  const [cm,mm] = stages.at(-1).rows.slice(-2);
  assert.deepEqual(expected(cm),[3]);
  assert.deepEqual(expected(mm),[10]);
  assert.equal(numberIssue(cm,["５ cm"]),"endpoint");
  assert.equal(numberIssue(mm,["17"]),"endpoint");
  assert.equal(numberIssue(cm,["3"]),"");
  assert.equal(numberIssue(mm,["10"]),"");
});
