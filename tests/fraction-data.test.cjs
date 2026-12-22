"use strict";
const assert = require("node:assert/strict");
const { test } = require("node:test");
const { stages, problem, issue, widths } = require("../fraction-data.js");

test("all original fractions match their whole, equal parts, units and direction", () => {
  let questions = 0;
  let phases = 0;
  for (const stage of stages) for (const [index,n] of stage.values.entries()) {
    const q = problem(stage,index);
    assert.equal(q.n,n);
    questions++;
    for (const phase of q.phases) {
      phases++;
      assert.equal(phase.hints.length,3);
      assert.equal(issue(phase,[])?.incomplete,true);
      const answer = phase.answer || [0];
      assert.equal(issue(phase,answer),null);
      if (phase.options) {
        const correct = phase.options.filter((option,i) => issue(phase,[i]) === null);
        assert.equal(correct.length,1);
        if (phase.kind === "equal") {
          assert.equal(correct[0].band.length,n);
          assert.equal(new Set(correct[0].band).size,1);
        }
        if (phase.kind === "find") {
          if (correct[0].mask) {
            const cells = correct[0].mask.flat();
            assert.equal(cells.length/cells.filter(Boolean).length,n);
          } else {
            assert.equal(new Set(correct[0].band).size,1);
            assert.equal(correct[0].band.length,n);
          }
        }
        if (phase.kind === "notation") {
          assert.equal(correct[0].numerator,1);
          assert.equal(correct[0].denominator,n);
        }
        if (phase.kind === "measure")
          assert.equal(correct[0].label, q.visual.band[q.visual.marked] + " cm");
        if (phase.kind === "relation")
          assert.equal(correct[0].label, index % 2 ? n+"倍" : n+"分の1");
      }
      if (phase.kind === "cut") {
        assert.equal(phase.count,2*n);
        assert.deepEqual(widths(phase.count,phase.answer.slice().reverse()), Array(n).fill(2));
        assert.match(issue(phase,[1,...phase.answer.slice(1)]).message,/同じ はば/);
      }
    }
  }
  assert.equal(questions,21);
  assert.equal(phases,51);
});

test("a wrong cut, too much paint, and an unfinished tape get distinct recovery advice", () => {
  const [cut,paint] = problem(stages[3],1).phases;
  assert.match(issue(cut,[2]).message,/線の 本数/);
  assert.match(issue(paint,[0,1]).message,/もどせる/);
  const [copies] = problem(stages[5],0).phases;
  assert.match(issue(copies,[3]).message,/とどかない/);
  assert.match(issue(copies,[5]).message,/はみ出した/);
});
