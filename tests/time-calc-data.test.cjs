"use strict";

const assert = require("node:assert/strict");
const {test} = require("node:test");
const data = require("../time-calc-data.js");
const old = require("../time-data.js");

test("elapsed landmarks include each interior hour and the finish exactly once", () => {
  assert.deepEqual(data.stages[2].rows.map(data.splitStops),[[14,27],[18,35],[8,68,73]]);
  assert.deepEqual(data.splitStops({start:586,offset:14}),[14]);
  assert.deepEqual(data.splitStops({start:600,offset:65}),[60,65]);
});
const answers = [
  ["point","span","point"],
  [[15],[20],[17]],
  [[27],[35],[73]],
  [[3,52],[10,18],[3,5]],
  [[6,25],[2,44],[8,59]],
  [[12,8],[11,47],[48]],
  [[1,7],[128],[2,0]],
  [[1,16],[135],[1,0]],
  ["span",[19],[36],[33],[3,12],[7,36],[11,35],[2,25],[1,34],[142]],
];

test("34 distinct time questions have independently checked answers and reachable moves", () => {
  const rows = data.stages.flatMap(stage => stage.rows);
  assert.equal(rows.length,34);
  assert.equal(new Set([...rows.map(data.prompt),...old.stages.flatMap(s => s.rows.map(old.prompt))]).size,57);
  assert.deepEqual(data.stages.map(s => s.rows.map(data.expected)),answers);
  for (const row of rows.filter(q => q.kind !== "classify")) {
    const [min,max] = data.limits(row);
    assert.ok(row.offset >= min && row.offset <= max);
    assert.equal(Math.abs(row.offset)%data.step(row),0);
    assert.equal(data.operationIssue(row,row.offset,true),"");
  }
  assert.equal(data.stages.filter(stage => stage.solo).length,1);
  assert.equal(data.stages.at(-1).rows.length,10);
});

test("clock time, intervals crossing noon, and both directions classify common errors", () => {
  const [noon, earlier, noonElapsed] = data.stages[5].rows;
  assert.equal(data.numberIssue(noon,["午後１２：０８",""],""),"");
  assert.equal(data.numberIssue(noon,["PM 12:08",""],"午前"),"period");
  assert.equal(data.numberIssue(earlier,["１１時","４７分"],"午前"),"");
  assert.equal(data.numberIssue(noonElapsed,["４８分",""],""),"");
  assert.equal(data.numberIssue(noonElapsed,["12時",""],""),"pointSpan");
  assert.equal(data.numberIssue(noonElapsed,["12",""],""),"boundary");
  assert.equal(data.operationIssue(earlier,4,false),"direction");
});

test("units accept joined and full-width forms and distinguish a base-100 error", () => {
  const [toHours,toMinutes,onHour] = data.stages[6].rows;
  const [toMinutesAndSeconds,toSeconds,onMinute] = data.stages[7].rows;
  assert.equal(data.numberIssue(toHours,["１時間７分",""]),"");
  assert.equal(data.numberIssue(toMinutes,["１２８分",""]),"");
  assert.equal(data.numberIssue(toMinutes,["２０８分",""]),"decimal");
  assert.equal(data.numberIssue(onHour,["２時間",""]),"");
  assert.equal(data.numberIssue(toMinutesAndSeconds,["１分１６秒",""]),"");
  assert.equal(data.numberIssue(toSeconds,["１３５秒",""]),"");
  assert.equal(data.numberIssue(toSeconds,["２１５秒",""]),"decimal");
  assert.equal(data.numberIssue(onMinute,["１分",""]),"");
  assert.equal(data.numberIssue(onMinute,["１時","０秒"]),"unit");
  assert.equal(data.operationIssue(toSeconds,135,false),"exchange");
});
