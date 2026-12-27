"use strict";
const assert = require("node:assert/strict");
const {test} = require("node:test");
const {questions,checkShape} = require("../rectangle-grid.js");

test("compare oriented side lengths, closure and four perpendicular corners", () => {
  const rectangle = questions[2];
  assert.equal(checkShape(rectangle,[[0,2],[4,2],[4,0],[0,0],[0,2]]),true);
  assert.equal(checkShape(rectangle,[[0,2],[0,4],[4,4],[4,2],[0,2]]),true);
  assert.equal(checkShape(rectangle,[[0,2],[4,1],[4,3],[0,3],[0,2]]),false);
  assert.equal(checkShape(rectangle,[[0,2],[4,2],[4,4],[0,4],[0,3]]),false);
  assert.equal(checkShape(rectangle,[[0,2],[3,2],[3,4],[0,4],[0,2]]),false);
  assert.equal(checkShape(rectangle,[[0,2],[4,2],[0,2],[0,4],[0,2]]),false);
  const square = questions[3];
  assert.equal(checkShape(square,[[2,2],[0,2],[0,0],[2,0],[2,2]]),true);
  assert.equal(checkShape(square,[[2,2],[0,2],[0,1],[2,1],[2,2]]),false);
});
