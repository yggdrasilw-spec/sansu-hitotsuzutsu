"use strict";

const assert = require("node:assert/strict");
const { test } = require("node:test");
const { stages, example, answerIssue } = require("../remain-data.js");

test("all 12 scenes, including independent scenes and model, have unique subtraction pairs", () => {
  const rows = stages.flatMap(stage => stage.rows);
  assert.equal(rows.length, 12);
  assert.equal(stages.reduce((n, stage) => n+stage.rows.length*stage.phases.length,0), 24);
  assert.deepEqual(stages.filter(stage => stage.solo).map(stage => stage.phases), [["equation"]]);
  assert.equal(new Set([...rows, example].map(([a,b]) => a+","+b)).size, 13);
  for (const row of [...rows, example]) {
    const [a,b,story] = row;
    assert.deepEqual(story.match(/\d+/g).map(Number), [a,b]);
    assert.ok(1 <= b && b <= a && a <= 10);
  }
  assert.ok(stages[1].rows.some(([a,b]) => a === b));
  assert.ok(stages[3].rows.some(([a,b]) => a === b));
});

test("the result and all three equation positions match an independent removal oracle", () => {
  for (let a=1; a<=10; a++) {
    for (let b=1; b<=a; b++) {
      const scene = Array.from({ length:a }, () => true);
      scene.splice(0,b);
      const rest = scene.length;
      const row = [a,b];
      assert.equal(answerIssue(row, "equation", a+" − "+b+" ＝ "+rest), "");
      assert.equal(answerIssue(row, "equation", a+"+"+b+"="+rest), "add");
      for (let n=0; n<=10; n++) {
        assert.equal(answerIssue(row, "count", String(n)) === "", n === rest);
        assert.equal(answerIssue(row, "equation", n+"-"+b+"="+rest) === "", n === a);
        assert.equal(answerIssue(row, "equation", a+"-"+n+"="+rest) === "", n === b);
        assert.equal(answerIssue(row, "equation", a+"-"+b+"="+n) === "", n === rest);
      }
    }
  }
});

test("distinct errors and full-width entry preserve the meaning of the answer", () => {
  const row = [9,2];
  assert.equal(answerIssue(row,"equation","９－２＝７"), "");
  assert.equal(answerIssue(row,"equation","9-7=2"), "roles");
  assert.equal(answerIssue(row,"equation","9-2=2"), "taken");
  assert.equal(answerIssue(row,"equation","9-2=9"), "whole");
  assert.equal(answerIssue(row,"equation","7=9-2"), "format");
  assert.equal(answerIssue(row,"equation",""), "blank");
  assert.equal(answerIssue([4,4],"equation","4-4=0"), "");
  assert.equal(answerIssue([4,4],"count","０"), "");
});
