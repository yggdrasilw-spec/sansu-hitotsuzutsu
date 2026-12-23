"use strict";

const assert = require("node:assert/strict");
const { test } = require("node:test");
const { stages, problem, coverage, edgeKey } = require("../shape-data.js");

test("original shape problems use distinct pieces, valid frames and unique undirected edges", () => {
  assert.equal(stages.length,5);
  assert.equal(stages.reduce((total,stage) => total+stage.rows.length,0),15);
  for (const stage of stages) {
    assert.equal(new Set(stage.rows.map(JSON.stringify)).size,stage.rows.length);
    for (const index of stage.rows.keys()) {
      const { kind, row, prompt } = problem(stage,index);
      assert.ok(prompt);
      if (kind === "dots" || kind === "sticks") {
        assert.ok(row.every(([a,b]) => a >= 0 && a <= 8 && b >= 0 && b <= 8 && a !== b));
        assert.equal(new Set(row.map(pair => edgeKey(...pair))).size,row.length);
      } else {
        assert.ok(row.every(([cell,turn]) => cell >= 0 && cell < 6 && turn >= 0 && turn < 4));
        assert.equal(new Set(coverage(row)).size,2*row.length);
        if (kind === "turn") assert.notEqual(row[0][1],0);
      }
    }
  }
});
