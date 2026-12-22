"use strict";

const assert = require("node:assert/strict");
const { test } = require("node:test");
const { stages, problem } = require("../diagram-data.js");

test("all 32 original stories agree with an independent before/change/after oracle", () => {
  const answers = [
    [15,27,25,45], [4,8,12,6], [7,14,33,27], [9,16,28,31],
    [9,7,24,19], [19,35,41,53], [9,23,27,9], [15,18,28,61],
  ];
  const coverage = new Set();
  const stories = new Set();
  const correctPositions = new Set();
  assert.equal(stages.length, 8);
  for (const [stageIndex, stage] of stages.entries()) {
    assert.equal(stage.rows.length, 4);
    for (const [index, row] of stage.rows.entries()) {
      const [direction, missing, first, change] = row;
      const q = problem(stage,index);
      const last = q.values[2];
      const seen = q.order.slice(0,2).map(role => q.values[role]);
      assert.equal(last - first, direction * change);
      assert.equal(q.answer, answers[stageIndex][index]);
      assert.deepEqual(q.slots.slice().sort(), [0,1,2]);
      assert.deepEqual(q.cards.slice().sort(), [0,1,2]);
      assert.equal(q.slots[0], direction === 1 ? 2 : 0);
      assert.equal(q.values[q.slots[0]], q.values[q.slots[1]]+q.values[q.slots[2]]);
      assert.equal(new Set(q.values).size, 3, "visually equal cards make role assessment ambiguous");
      assert.ok(q.values.every(n => n > 0 && n < 100));
      assert.equal(q.order.at(-1), missing);
      assert.ok(q.sentences[missing].includes("何"+q.unit));
      assert.ok(!/\d/.test(q.sentences[missing]));
      for (const role of q.order.slice(0,2)) assert.ok(q.sentences[role].includes(q.values[role]+q.unit));
      assert.equal(new Set(q.options).size,3);
      const valid = q.options.filter(text => {
        const [a, op, b] = text.split(" ");
        assert.deepEqual([Number(a), Number(b)].sort((x,y)=>x-y), seen.slice().sort((x,y)=>x-y));
        return (op === "＋" ? Number(a)+Number(b) : Number(a)-Number(b)) === q.answer;
      });
      assert.deepEqual(valid,[q.equation]);
      correctPositions.add(q.options.indexOf(q.equation));
      coverage.add(direction+":"+missing);
      const story = q.subject+q.sentences.join("");
      assert.ok(!stories.has(story));
      stories.add(story);
    }
  }
  assert.equal(coverage.size, 6);
  assert.equal(correctPositions.size, 3);
});

test("the transfer pairs hold the whole and parts fixed while the unknown and operation move", () => {
  const pairs = stages[6];
  for (const i of [0,2]) {
    const before = problem(pairs,i), after = problem(pairs,i+1);
    assert.deepEqual(before.slots, after.slots);
    assert.deepEqual(before.values, after.values);
    assert.equal(before.subject, after.subject);
    assert.notEqual(before.unknown, after.unknown);
    assert.notEqual(before.equation.split(" ")[1], after.equation.split(" ")[1]);
  }
  const mixed = stages[7].rows;
  assert.equal(new Set(mixed.map(row => row[0])).size, 2);
  assert.equal(new Set(mixed.map(row => row[1])).size, 2);
});
