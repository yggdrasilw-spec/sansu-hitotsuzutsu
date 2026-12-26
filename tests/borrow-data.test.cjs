"use strict";
const assert = require("node:assert/strict");
const test = require("node:test");
const { stages, parts, numberIssue } = require("../borrow-data.js");

test("borrow practice and independent questions are distinct crossing-ten problems", () => {
  const rows = stages.flatMap(stage => stage.rows);
  assert.equal(rows.length, 12);
  assert.equal(new Set(rows.map(String)).size, rows.length);
  assert.ok(!rows.some(row => String(row) === "14,9"), "H4 example is outside the question bank");
  assert.deepEqual(stages.at(-1).phases, ["total"]);
  for (const [a, b] of rows) {
    assert.ok(a > 10 && a < 19 && b < 10 && a - b < 10);
    assert.equal(parts([a, b]).total, a - b);
  }
});

test("every valid crossing-ten pair has conserved blocks and exact scoring", () => {
  let count = 0;
  for (let a = 11; a <= 18; a++) {
    for (let b = a - 9; b <= 9; b++) {
      const q = parts([a, b]);
      const all = Array.from({ length: a }, (_, i) => i);
      const rest = all.slice(b, 10).length;
      const ones = all.slice(10).length;
      for (const [phase, expected] of Object.entries({ rest, ones, total: all.slice(b).length })) {
        for (let n = 0; n <= 19; n++) assert.equal(!numberIssue(q, phase, String(n)), n === expected);
        assert.equal(numberIssue(q, phase, ""), "blank");
      }
      count++;
    }
  }
  assert.equal(count, 36);
});

test("errors distinguish taken blocks, both leftover groups and addition", () => {
  const q = parts([12, 4]);
  assert.equal(numberIssue(q, "rest", "4"), "removed");
  assert.equal(numberIssue(q, "rest", "8"), "combined");
  assert.equal(numberIssue(q, "total", "6"), "forgetOnes");
  assert.equal(numberIssue(q, "total", "2"), "forgetRest");
  assert.equal(numberIssue(q, "total", "16"), "added");
});
