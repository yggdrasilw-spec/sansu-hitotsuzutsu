"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { stages, issue } = require("../solid-data.js");

// Hand-authored oracle, independent of the renderer and the grading rule.
const expected = [[[1],[2],[0]],[[1],[2],[0]],[[1,2],[0,2],[0,1]],[[1,2],[1,2],[0,1]]];

test("all 12 solid problems grade exactly the intended selections", () => {
  for (const [s, stage] of stages.entries()) {
    for (const [i,q] of stage.rows.entries()) {
      const subsets = q.mode === "sort" ? [[],[0],[1],[2],[0,1],[0,2],[1,2],[0,1,2]] : [[],[0],[1],[2]];
      for (const picks of subsets) {
        assert.equal(issue(q,picks,true) === "", picks.join() === expected[s][i].join(), [s,i,picks].join("/"));
      }
      assert.equal(issue(q,[] ,true), "blank");
      if (q.mode === "inspect") assert.equal(issue(q,expected[s][i],false), "turn");
    }
  }
  const [round] = stages[3].rows;
  assert.equal(issue(round,[0]),"round");
  assert.equal(issue(round,[1]),"missing");
  assert.equal(issue(round,[2,1]),"");
  assert.equal(issue(stages[3].rows[2],[2]),"surface");
});

test("final problems use fresh objects and include color and size traps", () => {
  const earlier = stages.slice(0,3).flatMap(s => s.rows).flatMap(q => [q.target,...(q.choices || [])])
    .map(item => item.name).filter(Boolean);
  for (const [i,q] of stages[3].rows.entries()) {
    assert.ok(q.choices.every(c => c.name && !earlier.includes(c.name)));
    const wrong = q.choices.find((_,index) => !expected[3][i].includes(index));
    assert.ok(expected[3][i].some(index => q.choices[index].color === wrong.color));
    assert.ok(expected[3][i].some(index => q.choices[index].color !== wrong.color));
  }
});
