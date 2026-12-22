"use strict";

const assert = require("node:assert/strict");
const { test } = require("node:test");
const { stages, problem, weights, total } = require("../place-data.js");

function checkExchange(q) {
  assert.equal(total(q.before), total(q.after));
  assert.equal(q.before[q.from]-q.after[q.from], q.take);
  assert.equal(q.after[q.to]-q.before[q.to], q.give);
  assert.equal(q.take*weights[q.from], q.give*weights[q.to]);
  assert.equal(Math.abs(q.to-q.from), 1);
  assert.ok(q.after.every(n => n >= 0));
}

test("ten exchanges preserve quantity, and boundary exercises cross each required place", () => {
  for (const stage of stages) for (const [i] of stage.items.entries()) {
    const q = problem(stage, i);
    if (q.kind === "exchange") checkExchange(q);
    if (q.moves) q.moves.forEach(checkExchange);
  }
  const boundary = problem(stages[8], 0);
  assert.equal(boundary.number, 199);
  assert.deepEqual(boundary.moves.map(q => q.before), [[1,9,10], [1,10,0]]);
  assert.deepEqual(boundary.moves[1].after, [2,0,0]);
  assert.deepEqual(problem(stages[8], 4).moves.at(-1).after, [9,0,0]);
  assert.equal(problem(stages[1], 0).number, 100);
  assert.equal(problem(stages[1], 4).number, 999);
});

test("digits, part values, relative tens, and scale give separately checkable quantities", () => {
  for (const stage of stages) for (const [i] of stage.items.entries()) {
    const q = problem(stage, i);
    if (q.counts) assert.equal(total(q.counts), q.number);
    if (q.kind === "sum") assert.equal(q.answer.reduce((n, part) => n+part, 0), q.number);
    if (q.kind === "relative") {
      assert.deepEqual(q.answer, [Math.floor(q.number/10)%10, Math.floor(q.number/10)]);
      assert.equal(q.after[2], q.number%10);
    }
    if (q.kind === "line") {
      assert.ok(Number.isInteger(q.tick) && q.tick > 0 && q.tick < 6);
      assert.equal(q.number, q.start+q.tick*q.step);
      assert.ok(q.start >= 100 && q.end <= 999);
    }
  }
  assert.deepEqual(stages[4].items.slice(0,2).map((_,i) => problem(stages[4],i).answer), [[2,0,4], [2,4,0]]);
  assert.deepEqual(problem(stages[9],0).answer, [4,24]);
  assert.equal(stages.reduce((n, s) => n+s.items.length, 0), 50);
});
