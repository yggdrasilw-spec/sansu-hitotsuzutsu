"use strict";
const assert = require("node:assert/strict");
const test = require("node:test");
const {stages,fields,parse,numberFeedback,boardFeedback,hints,expressionFor} = require("../multiply-data.js");
const {mathReading} = require("../learning-audio.js");

test("independent work uses new numbers and spans building blocks, properties, and application", () => {
  assert.equal(stages.length,10);
  const practice = stages.filter(stage => !stage.solo).flatMap(stage => stage.rows);
  const transfer = stages.find(stage => stage.solo).rows;
  assert.equal(practice.length,28);
  assert.equal(transfer.length,13);
  for (const p of transfer) assert.ok(!practice.some(old => old.a === p.a && old.b === p.b));
  for (const p of practice) assert.equal(hints[p.kind].length,4);
  const totals = [...practice,...transfer].map(p => Array.from({length:p.b},() => p.a).reduce((a,b) => a+b,0));
  for (const [i,p] of [...practice,...transfer].entries()) {
    const expectedTotal = p.kind === "grow" ? totals[i]+p.a : totals[i];
    const answer = fields(p).map(([,value]) => value);
    assert.equal(numberFeedback(p,answer.map(String)),null);
    if (p.kind === "grow") assert.equal(answer[0],expectedTotal-totals[i]);
    else assert.equal(answer.at(-1),expectedTotal);
    if (p.kind === "rows" || p.kind === "cols") assert.equal(answer[0]+answer[1],expectedTotal);
    if (p.kind === "tens") assert.equal(answer[0]*10,expectedTotal);
  }
});

test("the board requires the requested groups, split position and changed representation", () => {
  const start = {size:0,count:0,mark:null,split:null,changed:false,ten:false,one:false};
  for (const stage of stages.filter(stage => !stage.solo)) for (const p of stage.rows) {
    assert.ok(boardFeedback(p,start),p.prompt);
    const completed = {size:p.a,count:p.b,mark:0,split:p.cut,changed:true,ten:true,one:true};
    assert.equal(boardFeedback(p,completed),"",p.prompt);
  }
  assert.match(boardFeedback(stages[1].rows[0],{...start,size:3,count:5}),/逆/);
  const place = stages[8].rows[0];
  assert.match(boardFeedback(place,{...start,ten:true}),/まだ/);
  const [empty,none] = stages[6].rows;
  assert.equal(boardFeedback(empty,{...start,count:5}),"");
  assert.equal(boardFeedback(none,{...start,size:7}),"");
});

test("number parsing and feedback preserve factor order, zero, subtotals and place value", () => {
  assert.equal(parse("　００個"),0);
  assert.equal(parse("１２本"),12);
  assert.equal(parse("９脚"),9);
  assert.equal(parse("　"),null);
  for (const value of ["3.5","8×2","-4","3 5","3cm"]) assert.ok(Number.isNaN(parse(value)),value);
  const feedback = (i,values) => numberFeedback(stages[i].rows[0],values.map(String))?.message;
  assert.match(feedback(0,[3,4,12]),/組の数/);
  assert.match(feedback(2,[24]),/新しく/);
  assert.match(feedback(4,[35,15,35]),/片方/);
  assert.match(feedback(5,[15,12,15]),/二つを 合わせよう/);
  assert.match(feedback(7,[120,12]),/ばら/);
  assert.match(feedback(8,[16]),/かける 前/);
  assert.equal(numberFeedback(stages[6].rows[0],["０こ"]),null);
});

test("shared math reading speaks multiplication, equality and grouped partial products", () => {
  assert.match(mathReading(expressionFor(stages[3].rows[0])),/7 かける 3 イコール 3 かける 7 イコール 21/);
  assert.match(mathReading(expressionFor(stages[4].rows[0])),/かっこ 5 かける 4 かっことじ たす かっこ 5 かける 3 かっことじ イコール 35/);
  assert.match(mathReading(expressionFor(stages[6].rows[0])),/0 かける 5 イコール 0/);
  assert.match(mathReading(expressionFor(stages[8].rows[0])),/16 かける 10 イコール 160/);
});
