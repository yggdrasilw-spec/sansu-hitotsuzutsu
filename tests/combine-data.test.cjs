"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { stages, counts, starting, total, check } = require("../combine-data.js");

test("every scene conserves its two groups through selection, movement and expression", () => {
  assert.equal(stages.reduce((sum, stage) => sum + stage.rows.length, 0), 15);
  assert.equal(stages.reduce((sum, stage) => sum + stage.rows.length * stage.phases.length, 0), 72);
  for (const stage of stages) for (const row of stage.rows) {
    assert.equal(new Set(row.targets).size, 2);
    assert.ok(row.targets.every(i => Number.isInteger(row.groups[i][1])));
    const [a, b] = counts(row);
    assert.ok(a >= 0 && b >= 0 && total(row) <= 10);
    assert.equal(check(row, "choose", { selected: [...row.targets].reverse() }), "");
    assert.equal(check(row, "move", { moved: row.targets }), "");
    assert.equal(check(row, "ring", { ring: true }), "");
    assert.equal(check(row, "parts", { parts: [String(a), String(b)] }), "");
    assert.equal(check(row, "sign", { sign: "＋" }), "");
    assert.equal(check(row, "total", { total: String(a+b) }), "");
    assert.equal(check(row, "move", { moved: starting(row) }), "unmoved");
  }
});

test("feedback distinguishes the wrong group, reversed roles, blank from zero, and a part from the total", () => {
  const distractor = stages[0].rows[2];
  assert.equal(check(distractor, "choose", { selected: [0, 2] }), "unrelated");
  const growth = stages[2].rows[1];
  assert.deepEqual(starting(growth), [1]);
  assert.equal(check(growth, "parts", { parts: ["2", "7"] }), "time");
  assert.equal(check(growth, "parts", { parts: ["9", "2"] }), "whole");
  assert.equal(check(growth, "total", { total: "7" }), "partOnly");
  const zeros = stages[4].rows[2];
  assert.equal(check(zeros, "parts", { parts: ["0", ""] }), "blank");
  assert.equal(check(zeros, "parts", { parts: ["0", "1"] }), "empty");
  assert.equal(check(zeros, "total", { total: "2" }), "emptyTotal");
});
