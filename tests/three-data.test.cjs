"use strict";

const { test } = require("node:test");
const assert = require("node:assert/strict");
const { stages, middle, total, checkMove } = require("../three-data.js");

test("three-number practice includes each sign pair and new transfer questions", () => {
  const rows = stages.flatMap(stage => stage.rows);
  assert.equal(rows.length, 12);
  assert.equal(new Set(rows.map(q => [q.start, q.first, q.second].join(","))).size, rows.length);
  assert.equal(new Set(rows.map(q => [Math.sign(q.first), Math.sign(q.second)].join(","))).size, 4);
  assert.ok(rows.every(q => [middle(q), total(q)].every(n => n >= 0 && n <= 10)));
  const [returns, gives] = stages[2].rows;
  assert.equal(middle(returns), middle(gives));
  assert.equal(returns.second, -gives.second);
  assert.notEqual(total(returns), total(gives));
  assert.equal(stages.at(-1).guided, false);
});

test("each movement requires both the direction and the exact number of cards", () => {
  assert.equal(checkMove(-2, [0,1,2], [2]), "");
  assert.equal(checkMove(2, [0], [0,1,2]), "");
  assert.equal(checkMove(-2, [0,1,2], [1,2]), "short");
  assert.equal(checkMove(-2, [0,1,2], []), "extra");
  assert.equal(checkMove(-2, [0,1,2], [3]), "direction");
  assert.equal(checkMove(2, [0], [1,2,3]), "direction");
});
