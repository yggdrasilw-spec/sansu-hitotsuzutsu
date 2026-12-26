"use strict";

const assert = require("node:assert/strict");
const {test} = require("node:test");
const {stages,prompt,expected,numberIssue,operationIssue,solution} = require("../time-data.js");

const answers = [
  ["point","span","point"], [[25],[35],[20]], [[9,25],[4,55],[3,15]],
  [[9,35],[3,10],[7,40]], [[1,0],[1,5],[1,25]], [[12,15],[11,45],[12,5]],
  ["span",[30],[7,10],[11,30],[1,15]],
];

test("all 23 new prompts have correct, distinct questions and reachable movements", () => {
  const all = stages.flatMap(stage => stage.rows);
  assert.equal(new Set(all.map(prompt)).size,23);
  assert.deepEqual(stages.map(stage => stage.rows.map(expected)),answers);
  assert.equal(stages.filter(stage => stage.solo).length,1);
  for (const q of all.filter(q => q.kind !== "classify")) {
    assert.equal(Math.abs(q.offset)%5,0);
    assert.ok(Math.abs(q.offset) <= (q.kind === "bundle" ? 90 : 55));
    assert.equal(operationIssue(q,q.offset,true),"");
  }
  assert.deepEqual(stages[5].rows.map(solution),["午後 12時15分","午前 11時45分","午後 12時5分"]);
});

test("tracing distinguishes direction, amount and the sixty-minute group", () => {
  const q = stages[3].rows[0];
  assert.equal(operationIssue(q,5,false),"direction");
  assert.equal(operationIssue(q,-20,false),"short");
  assert.equal(operationIssue(q,-30,false),"long");
  assert.equal(operationIssue(stages[4].rows[0],60,false),"group");
});

test("text accepts full-width, unit suffixes, joined notation and noon labels", () => {
  const later = stages[2].rows[2];
  assert.equal(numberIssue(later,["３：１５",""],""),"");
  assert.equal(numberIssue(later,["３時","１５ 分"],""),"");
  assert.equal(numberIssue(stages[1].rows[0],["２５分"],""),"");
  assert.equal(numberIssue(stages[4].rows[0],["１時間",""],""),"");
  assert.equal(numberIssue(stages[4].rows[1],["１時間５分",""],""),"");
  const noon = stages[5].rows[0];
  assert.equal(numberIssue(noon,["午後１２時１５分",""],""),"");
  assert.equal(numberIssue(noon,["PM 12:15",""],""),"");
  assert.equal(numberIssue(noon,["１２","１５"],"午後"),"");
  assert.equal(numberIssue(noon,["PM 12:15",""],"午前"),"period");
});

test("wrong answers preserve specific point, direction, boundary, period and unit diagnoses", () => {
  const elapsed = stages[1].rows[0];
  assert.equal(numberIssue(elapsed,["10"],""),"pointSpan");
  assert.equal(numberIssue(elapsed,["25時"],""),"pointSpan");
  assert.equal(numberIssue(elapsed,["３５"],""),"interval");
  const later = stages[2].rows[2];
  assert.equal(numberIssue(later,["２時２５分",""],""),"direction");
  assert.equal(numberIssue(later,["２時１５分",""],""),"hour");
  assert.equal(numberIssue(later,["３時２０分",""],""),"minute");
  assert.equal(numberIssue(later,["３時６０分",""],""),"group");
  const noon = stages[5].rows[0];
  assert.equal(numberIssue(noon,["12:15",""],"午前"),"period");
  assert.equal(numberIssue(noon,["12:15",""],""),"period");
  assert.equal(numberIssue(later,["",""],""),"blank");
  assert.equal(numberIssue(later,["abc",""],""),"number");
});
