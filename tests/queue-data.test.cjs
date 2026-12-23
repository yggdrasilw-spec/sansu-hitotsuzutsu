"use strict";
const assert = require("node:assert/strict");
const test = require("node:test");
const { stages, problem } = require("../queue-data.js");

test("queue diagrams and equations represent every count without duplicate choices", () => {
  assert.equal(stages.length,7);
  let total = 0;
  for (const stage of stages) for (const index of stage.rows.keys()) {
    const q = problem(stage,index);
    const tiles = q.groups.flatMap(({count},r) => Array.from({length:count},(_,i) => r*20+i));
    for (const phase of q.phases) {
      assert.equal(new Set(phase.targets).size,phase.targets.length);
      assert.ok(phase.targets.every(value => (phase.options || tiles).includes(value)));
      if (phase.options) assert.equal(new Set(phase.options).size,3);
    }
    const values = q.formula.split(/[＋−]/).map(Number);
    assert.equal(q.formula.includes("−") ? values[0]-values[1] : values.reduce((sum,n) => sum+n,0),q.answer);
    total += q.phases.length;
  }
  assert.equal(total,105);
});

test("opposite questions keep the diagram, while right-start and middle keep distinct ranges", () => {
  for (const index of stages[0].rows.keys()) {
    const total = problem(stages[0],index);
    const back = problem(stages[1],index);
    assert.deepEqual(total.groups,back.groups);
    assert.deepEqual(total.phases.slice(0,4),back.phases.slice(0,4));
    assert.notEqual(total.formula,back.formula);
  }
  const right = problem(stages[0],2);
  assert.deepEqual(right.phases.slice(0,3).map(phase => phase.targets),[[10],[9],[10,9]]);
  for (const index of stages[6].rows.keys()) {
    const middle = problem(stages[6],index);
    const [,who,front,center,back] = middle.phases;
    assert.deepEqual(who.targets,center.targets);
    assert.equal(new Set([...front.targets,...center.targets,...back.targets]).size,middle.answer);
  }
});
