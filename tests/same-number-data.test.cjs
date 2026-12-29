const {test} = require("node:test");
const assert = require("node:assert/strict");
const lesson = require("../foundation-operations-data.js")["make-same-number"];
const {exerciseSteps} = require("../db-links.js");

test("each new target is built by adding and removing within ten", () => {
  for (const q of lesson.items) {
    assert.equal(q.start + q.change, q.goal);
    assert.ok(q.start > 0 && q.start <= 10 && q.goal > 0 && q.goal <= 10 && q.change !== 0);
  }
  const independent = lesson.items.slice(1);
  for (const goal of new Set(independent.map(q => q.goal))) {
    const pair = independent.filter(q => q.goal === goal);
    assert.deepEqual(pair.map(q => Math.sign(q.change)).sort(), [-1, 1, 1]);
    assert.equal(new Set(pair.map(q=>q.noun)).size, 1);
    assert.equal(new Set(pair.map(q=>q.start)).size, 3);
  }
  assert.deepEqual(exerciseSteps.find(row=>row[0]==="make-same-number/1"),
    ["make-same-number/1", lesson.title, "n1-number-as-sumdiff"]);
});
