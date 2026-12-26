"use strict";

const { test } = require("node:test");
const assert = require("node:assert/strict");
const { stages, shapes, common, height, more, order, difference, remaining } = require("../capacity-data.js");

test("transferring changes the water level while preserving the quantity", () => {
  const [trick, , equal] = stages[0].rows;
  const initial = q => q.map((n, i) => height(n, shapes[i].width));
  assert.ok(initial(trick)[0] > initial(trick)[1]);
  assert.equal(more(trick), "1");
  assert.notEqual(...initial(equal));
  assert.equal(more(equal), "same");
  for (const q of stages.slice(0, 3).flatMap(stage => stage.rows)) {
    q.forEach((n, i) => {
      assert.ok(height(n, shapes[i].width)+2 < shapes[i].wall);
      assert.ok(Math.abs(height(n, shapes[i].width)*shapes[i].width - height(n, common.width)*common.width) < 1e-9);
      assert.ok(height(n, common.width)+2 < common.wall);
    });
  }
});

test("one-to-one pairs leave exactly the difference, including zero", () => {
  for (const q of stages[1].rows) {
    const pairs = Array.from({ length: Math.min(...q) }, (_, i) => ["0-"+i, "1-"+i]);
    assert.equal(remaining(q, pairs).length, difference(q));
    assert.ok(remaining(q, pairs).every(id => id.startsWith(more(q)+"-")));
  }
});

test("ordering and independent transfer use distinct quantities and balanced comparisons", () => {
  const quantities = stages.flatMap(stage => stage.rows).map(row => [...row].sort((a, b) => a-b).join());
  assert.equal(new Set(quantities).size, quantities.length);
  for (const q of stages[2].rows) {
    const [first, second, third] = order(q).map(i => q[i]);
    assert.ok(first > second && second > third);
  }
  assert.deepEqual(stages[3].rows.map(more), ["1", "0", "same"]);
  assert.ok(!stages[3].phases.some(phase => ["pour", "pair", "mark"].includes(phase)));
});
