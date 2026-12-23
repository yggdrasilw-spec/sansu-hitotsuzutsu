"use strict";

const { test } = require("node:test");
const assert = require("node:assert/strict");
const { stages, size, count, check, initial, unmatched, winner } = require("../sort-data.js");

test("all twelve arrangements can be solved by moving exactly one card into each occupied slot", () => {
  let phases = 0;
  for (const stage of stages) {
    for (const q of stage.rows) {
      const lanes = q.kinds.map(() => 0);
      const spots = q.cards.map(kind => kind*size + lanes[kind]++);
      assert.equal(new Set(spots).size, q.cards.length);
      assert.ok(lanes.every(n => n <= size));
      assert.deepEqual(q.kinds.map((_, i) => count(q, i)), lanes);
      if (q.starts) {
        assert.equal(new Set(initial(q)).size, q.cards.length);
        assert.equal(check(q, "align", { spots: initial(q) }), "gap");
      }
      const last = winner(q);
      const extra = q.cards.flatMap((kind, i) => kind === (last === 1 ? 0 : 1) &&
        spots[i] % size >= Math.min(...lanes) ? [i] : []);
      if (stage.phases.includes("match")) {
        assert.equal(last, Math.sign(lanes[0]-lanes[1]));
        assert.deepEqual(unmatched(q, spots), extra);
      }
      for (const phase of stage.phases) {
        assert.equal(check(q, phase, { spots, answers: lanes.map(String), marked: extra, choice: last }), "");
        phases++;
      }
    }
  }
  assert.equal(phases, 30);
  assert.deepEqual(stages[2].rows[0].kinds.map((_, i) => count(stages[2].rows[0], i)),
    stages[2].rows[1].kinds.map((_, i) => count(stages[2].rows[1], i)));
  assert.deepEqual(stages[3].rows.map(winner), [-1, 0, 1]);
});

test("classification, gaps, empty groups, incorrect counts and comparisons receive distinct prompts", () => {
  const q = stages[2].rows[2];
  const spots = [5, 0, 6, 1, 7, 2];
  assert.equal(check(q, "sort", { spots: [null, ...spots.slice(1)] }), "left");
  assert.equal(check(q, "sort", { spots: [10, ...spots.slice(1)] }), "mixed");
  assert.equal(check(q, "sort", { spots: [8, ...spots.slice(1)] }), "gap");
  assert.equal(check(q, "count", { answers: ["3", "3", ""] }), "blank");
  assert.equal(check(q, "count", { answers: ["3", "3", "1"] }), "empty");
  assert.equal(check(q, "count", { answers: ["4", "3", "0"] }), "over");
  assert.equal(check(q, "count", { answers: ["3", "2", "0"] }), "under");
  const compare = stages[3].rows[2];
  const compared = [0, 5, 1, 6, 2, 3, 4];
  assert.equal(check(compare, "match", { spots: compared, marked: [0] }), "paired");
  assert.equal(check(compare, "match", { spots: compared, marked: [4, 5] }), "unmarked");
  assert.equal(check(compare, "compare", { choice: 0 }), "compare");
});
