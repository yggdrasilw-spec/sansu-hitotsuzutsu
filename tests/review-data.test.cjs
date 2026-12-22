"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { stages, question, issue } = require("../review-data.js");

test("review checks the operation before the explanation on all 18 original problems", () => {
  const expected = [
    ["30＋3＝33", "50＋1＝51", "40＋4＝44"],
    ["36−19＝17", "42−16＝26", "51−28＝23"],
    ["4本・四角形", "3本・三角形", "5本・五角形"],
    ["5−1＝4 cm", "6−3＝3 cm", "7−2＝5 cm"],
    ["5＋5＋5＝15分", "5＋5＋5＋5＝20分", "5＋5＝10分"],
    ["7−3＝4", "6−2＝4", "5−3＝2"],
  ];
  const targets = [
    [10,10,10], [[0],[1],[0]], [[0,1,2,3],[0,1,2],[0,1,2,3,4]],
    [[1,5],[3,6],[2,7]], [[1,2,3],[1,2,3,4],[1,2]], [[13,14,15,16],[2,3,4,5],[3,4]],
  ];
  assert.equal(stages.length,expected.length);
  for (const [s, { key, rows }] of stages.entries()) {
    assert.equal(rows.length,expected[s].length);
    for (const [i,row] of rows.entries()) {
      const q = question(key,row,i);
      const target = targets[s][i];
      const marks = Array.isArray(target) ? target : Array.from({length: target},(_, j) => j);
      assert.deepEqual(q.target, Array.isArray(target) ? { picks: target } : { count: target });
      assert.ok(issue(key,q.target,marks.slice(1)), key);
      assert.equal(issue(key,q.target,marks), "");
      assert.equal(q.options.filter(option => option.correct).length,1);
      assert.equal(q.options.find(option => option.correct).label,expected[s][i]);
      assert.ok(q.options.filter(option => !option.correct).every(option => option.note));
    }
  }
  assert.ok(issue("time",{ picks:[1,2] },[0,1]));
  assert.ok(issue("graph",{ picks:[13,14] },[12,13]));
});
