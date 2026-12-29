
"use strict";
const assert = require("node:assert/strict");
const {test} = require("node:test");
const {stages,example,slotFor,removed,extraSlot,answer} = require("../keep-count");

test("each stone keeps one destination, and only the event changes the total", () => {
  const rows = [example,...stages.flatMap(stage=>stage.rows)];
  for (const row of rows) {
    const [count,delta] = row;
    const cells = Array.from({length:count},(_,i)=>slotFor(row,i));
    assert.equal(new Set(cells).size,count);
    assert.ok(cells.every(cell=>cell>=0 && cell<12));
    if (delta>0) {
      assert.ok(extraSlot(row)>=0 && extraSlot(row)<12 && !cells.includes(extraSlot(row)));
      cells.push(extraSlot(row));
    } else if (delta<0) {
      assert.ok(removed(row)>=0 && removed(row)<count);
      cells.splice(removed(row),1);
    }
    assert.equal(cells.length,count+delta);
    assert.equal(answer(row),delta===0?"おなじ":delta<0?"へった":"ふえた");
  }
});
test("practice and independent work contrast all three outcomes on different arrangements", () => {
  for (const stage of stages) assert.deepEqual(stage.rows.map(row=>row[1]).sort(),[-1,0,1]);
  const signatures = new Set(stages.flatMap(stage=>stage.rows).map(row=>JSON.stringify(row)));
  assert.equal(signatures.size,6);
  assert.ok(!signatures.has(JSON.stringify(example)));
});
