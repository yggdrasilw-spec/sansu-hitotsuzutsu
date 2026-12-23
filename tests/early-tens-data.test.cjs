"use strict";
const assert = require("node:assert/strict");
const test = require("node:test");
const { stages, ticks, tens, ones, relation, check } = require("../early-tens-data.js");

test("unbundled items become one group of ten with the same total", () => {
  for (const q of stages[0].rows) {
    for (const [count, expected] of [[9, "short"], [10, ""], [11, "extra"]]) {
      assert.equal(check(q, "circle", { marked: Array(count) }), expected);
    }
    assert.equal(tens(q.total)*10+ones(q.total), q.total);
    assert.equal(check(q, "total", { values: [String(ones(q.total))] }), "onlyOnes");
    assert.equal(check(q, "total", { values: [String(q.total)] }), "");
  }
});

test("each line contains its reachable start, landings and both comparison numbers", () => {
  for (const q of stages[2].rows) {
    assert.ok(q.from >= q.base && q.from+q.jumps*q.stride < q.base+ticks);
    assert.equal(check(q, "jump", { point: q.from, landings: [q.from] }), "direction");
    assert.equal(check(q, "jump", { point: q.from+q.stride, landings: [q.from] }), "");
  }
  assert.deepEqual(stages[3].rows.map(relation), ["less", "more", "equal"]);
  for (const q of stages[3].rows) {
    assert.ok([q.left,q.right].every(n => n >= q.base && n < q.base+ticks));
    assert.equal(check(q, "locate", { point: q.left, landings: [] }), "");
    assert.equal(check(q, "locate", { point: q.right, landings: [q.left] }), "");
  }
});
