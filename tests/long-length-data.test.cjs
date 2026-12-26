"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const {stages,expected,initial,move,modelIssue,nextAction,numberIssue} = require("../long-length-data.js");

test("the six meter stages use fresh arithmetic and lengths for independent work", () => {
  assert.deepEqual(stages.map(s => s.rows.length),[3,3,3,3,3,5]);
  assert.deepEqual(stages.map(s => s.rows.map(expected)),[
    [[1],[2],[3]],[[1,30],[2,0],[3,40]],[[160],[2,40],[200]],
    [[3,60],[2,50],[2,0]],[[4,20],[2,50],[4,0]],
    [[3],[2,70],[3,80],[4,70],[2,70]],
  ]);
  const all = stages.flatMap(s => s.rows);
  const keys = all.map(q => q.kind === "estimate" ? q.object : JSON.stringify(q));
  assert.equal(new Set(keys).size,20);
  assert.deepEqual(stages.filter(s => s.solo),[stages[5]]);
});

test("all practice exchanges preserve length and all moves produce the independently scored answer", () => {
  const cm = ([m,c]) => 100*m+c;
  for (const q of stages.slice(2,5).flatMap(s => s.rows)) {
    let model = initial(q);
    const before = cm(model.pieces);
    const sign = q.sign === "−" ? -1 : 1;
    const wanted = before+sign*cm(model.pending);
    const actions = [];
    while (modelIssue(q,model)) {
      assert.ok(actions.length < 24);
      const action = nextAction(q,model);
      actions.push(action);
      const next = move(q,model,action);
      assert.equal(next.issue,undefined);
      assert.equal(cm(next.pieces)+sign*cm(next.pending),wanted);
      if (action === "exchange") assert.equal(cm(next.pieces),cm(model.pieces));
      model = next;
    }
    assert.deepEqual(model.pending,[0,0]);
    assert.equal(cm(model.pieces),wanted);
    assert.deepEqual(q.toCm ? [model.pieces[1]] : model.pieces,expected(q));
    assert.equal(actions.includes("exchange"),q.kind === "convert" || !!q.exchange);
  }
});

test("diagnoses premature exchange, insufficient centimeters and mixed-unit input", () => {
  const add = stages[4].rows[0];
  const sub = stages[4].rows[1];
  assert.deepEqual(move(add,initial(add),"exchange"),{issue:"needHundred"});
  const depleted = {pieces:[4,0],pending:[1,50]};
  assert.deepEqual(move(sub,depleted,"centimeter"),{issue:"needOpen"});
  assert.deepEqual(move(sub,depleted,"exchange"),{pieces:[3,100],pending:[1,50]});
  assert.equal(modelIssue(add,{pieces:[3,120],pending:[0,0]}),"exchange");
  assert.equal(numberIssue(add,["４ｍ ２０ｃｍ"]),"");
  assert.equal(numberIssue(add,["４Ｍ","２０　ＣＭ"]),"");
  assert.equal(numberIssue(add,["4cm","20"]),"unit");
  assert.equal(numberIssue(add,["3","120"]),"group");
  assert.equal(numberIssue(stages[1].rows[1],["2","0"]),"");
  assert.equal(numberIssue(stages[1].rows[1],["2",""]),"blank");
  assert.equal(numberIssue(stages[1].rows[0],["1","3"]),"centimeters");
  assert.equal(numberIssue(stages[1].rows[0],["0","30"]),"meters");
});
