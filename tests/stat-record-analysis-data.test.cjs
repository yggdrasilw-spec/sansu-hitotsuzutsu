"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const {example, stages, needed, solution, methodOrder} = require("../stat-record-analysis.js");

test("three kinds of study analysis use the appropriate cells, operation and unit", () => {
  assert.deepEqual(needed, {change:["mon","tue"],share:["tue","total"],mean:["mon","tue","wed"]});
  assert.deepEqual(solution(example), {value:4,direction:"up",unit:"こ"});
  assert.deepEqual(stages.map(s=>s.rows.map(q=>solution(q))), [
    [{value:30,unit:"％"},{value:16,unit:"こ"},{value:7,direction:"up",unit:"機"}],
    [{value:5,direction:"down",unit:"枚"},{value:20,unit:"％"},{value:21,unit:"枚"}],
  ]);
});

test("independent records differ from training and current representative diagnosis", () => {
  const trial = ["8,15,12","24,16,10","2,4,3","36,21,29","18,12,30","20,10,15,35","18,24,22"];
  const seen = new Set([example.values.join(),...trial]);
  for (const stage of stages) {
    assert.deepEqual(stage.rows.map(q=>methodOrder(q).indexOf(q.kind)).sort(),[0,1,2]);
    for (const q of stage.rows) {
      assert.equal(seen.has(q.values.join()),false);
      seen.add(q.values.join());
      assert.ok(q.values.every(value=>Number.isInteger(value)&&value>0));
    }
  }
  assert.ok(stages[1].solo);
});
