"use strict";

const assert = require("node:assert/strict");
const { test } = require("node:test");
const { stages, fromStart, range, check } = require("../ordinal-data.js");

test("both ends of horizontal, vertical and entrance queues can be the first object", () => {
  assert.deepEqual(stages.slice(0,3).map(stage=>stage.rows.map(q=>fromStart(q,0))),
    [[0,0,4],[0,0,4],[4,0,4]]);
  for (const stage of stages) for (const q of stage.rows) {
    const first = fromStart(q,0);
    const end = fromStart(q,q.rank-1);
    assert.equal(check(q,"start",first),"");
    assert.equal(check(q,"start",fromStart(q,q.pieces.length-1)),"start");
    assert.equal(check(q,"point",end),"");
    assert.equal(check(q,"read",String(q.rank)),"");
    assert.equal(check(q,"read","0"),"count");
    if (q.other) assert.notEqual(q.pieces,q.other);
  }
});

test("the same numeral selects a single ordinal position or a whole cardinal range", () => {
  assert.deepEqual(stages[4].rows.map(q=>range(q,fromStart(q,q.rank-1))),[[0,1,2],[3,2],[4,3,2,1]]);
  for (const q of stages[4].rows) {
    assert.equal(check(q,"mode","range",false),"needPoint");
    assert.equal(check(q,"mode","point",true),"needRange");
    assert.equal(check(q,"mode","point",false),"");
    assert.equal(check(q,"mode","range",true),"");
    assert.equal(check(q,"range",fromStart(q,q.rank-1),true),"blank");
    const expected = range(q,fromStart(q,q.rank-1));
    assert.equal(check(q,"range",[...expected].reverse(),true),"");
    assert.equal(check(q,"range",expected.slice(1),true),"rangeStart");
    assert.equal(check(q,"range",[...expected.slice(0,-1),fromStart(q,q.rank)],true),"rangeGap");
  }
});
