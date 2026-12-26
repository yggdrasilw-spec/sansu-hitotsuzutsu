"use strict";
const assert = require("node:assert/strict");
const { test } = require("node:test");
const { stages, example, numberIssue } = require("../kuku-data.js");

test("九九 separates the nine rows and reserves fresh pairs for independent practice", () => {
  assert.deepEqual(stages.slice(1,10).map(stage => [...new Set(stage.rows.map(q => q.size))]), [[1],[2],[3],[4],[5],[6],[7],[8],[9]]);
  const rows = stages.flatMap(stage => stage.rows);
  const key = q => q.size+"×"+q.count;
  assert.equal(rows.length, 36);
  assert.equal(new Set(rows.map(key)).size, rows.length);
  assert.ok(!rows.some(q => key(q) === key(example)));
  assert.ok(stages.at(-1).solo);
  assert.equal(stages.at(-1).rows.filter(q => q.story).length,2);
  assert.ok(stages[10].rows.every(q => q.count >= 2 && q.count < 9));
});

test("factor roles, addition, previous product and change have distinct feedback", () => {
  const row = {size:3,count:4};
  assert.equal(numberIssue(row,"size","４"),"countInstead");
  assert.equal(numberIssue(row,"count","3"),"sizeInstead");
  assert.equal(numberIssue(row,"total","９"),"previous");
  assert.equal(numberIssue(row,"total","7"),"sum");
  assert.equal(numberIssue(row,"total","4"),"part");
  assert.equal(numberIssue(row,"change","12"),"totalInstead");
  assert.equal(numberIssue(row,"change","３"),"");
  assert.equal(numberIssue(row,"total","１２"),"");
  assert.equal(numberIssue(row,"total","12x"),"number");
  assert.equal(numberIssue(row,"total"," "),"blank");
});

test("optional short sets keep the chosen row and cover its other factors", () => {
  const { stages,practiceRows } = require("../kuku-data.js");
  for (let size=1;size<=9;size++) {
    const guided = stages[size].rows;
    const first = practiceRows(size,0);
    const second = practiceRows(size,1);
    const reserved = stages.at(-1).rows.filter(q=>q.size===size);
    assert.deepEqual([first.length,second.length],[3,3-reserved.length]);
    const all = [...guided,...first,...second,...reserved];
    assert.ok(all.every(q=>q.size===size));
    assert.deepEqual(all.map(q=>q.count).sort((a,b)=>a-b),[1,2,3,4,5,6,7,8,9]);
    assert.ok(first.at(-1).count < second[0].count);
  }
});
