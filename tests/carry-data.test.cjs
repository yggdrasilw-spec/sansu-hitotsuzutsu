"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { stages, parts, numberIssue } = require("../carry-data.js");

test("carry lessons progress from concrete action to separate symbol-only problems", () => {
  assert.deepEqual(stages.map(stage => stage.rows.length), [3, 3, 3, 3]);
  assert.deepEqual(stages.map(stage => stage.phases), [
    ["gap", "select", "ring", "move", "total"],
    ["select", "ring", "move", "rest", "total"],
    ["gap", "rest", "total"],
    ["total"],
  ]);
  const pairs = stages.flatMap(stage => stage.rows).map(pair => [...pair].sort().join("+"));
  assert.equal(new Set(pairs).size, pairs.length, "transfer cannot repeat or reverse a practiced pair");
  assert.ok(!pairs.includes("4+9"), "the worked example must be separate");
  assert.ok(stages[3].rows.some(([a,b]) => a+b === 18));
  assert.ok(stages.flatMap(stage => stage.rows).some(([a,b]) => a+b === 11));
});

test("all 36 one-digit carrying sums conserve quantity, and answer checks distinguish the steps", () => {
  for (let a = 1; a <= 9; a++) {
    for (let b = 1; b <= 9; b++) {
      if (a+b <= 10) continue;
      const q = parts([a,b]);
      const total = Array(a).fill("first").concat(Array(b).fill("second"));
      const ten = total.slice(0,10), left = total.slice(10);
      assert.equal(q.gap, ten.filter(piece => piece === "second").length);
      assert.equal(q.rest, left.length);
      assert.ok(left.every(piece => piece === "second"));
      assert.equal(q.total, total.length);
      for (const [phase, answer] of [["gap", q.gap], ["rest", q.rest], ["total", total.length]]) {
        assert.equal(numberIssue(q, phase, String(answer)), "");
        assert.equal(numberIssue(q, phase, ""), "blank");
        for (let n = 0; n < 20; n++) {
          if (n !== answer) assert.ok(numberIssue(q, phase, String(n)));
        }
      }
    }
  }
  const q = parts([7,8]);
  assert.equal(numberIssue(q, "gap", "7"), "filled");
  assert.equal(numberIssue(q, "rest", "3"), "taken");
  assert.equal(numberIssue(q, "rest", "8"), "allB");
  assert.equal(numberIssue(q, "total", "5"), "onesOnly");
  assert.equal(numberIssue(q, "total", "10"), "tenOnly");
});
