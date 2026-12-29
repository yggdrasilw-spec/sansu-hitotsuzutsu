"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const {stages, expected, initial, move, modelIssue, nextAction, millilitres, numberIssue} = require("../water-data.js");

test("water questions sequence measurement, units, exchange and independent checks", () => {
  assert.deepEqual(stages.map(s => s.rows.length),[4,3,5,3,3,3]);
  assert.deepEqual(stages.map(s => s.solo === true),[false,false,false,false,false,true]);
  assert.deepEqual(stages.map(s => s.rows.map(q => q.kind === "unit" ? q.unit : expected(q))),[
    [[3],[6],[8],[7]],[2,0,1],[[17],[370],[1,8],[240],[2,6]],[[3,5],[2,3],[5,5]],[[4,3],[1,5],[4,0]],[[1650],[6,3],[1,5]],
  ]);
  assert.deepEqual(stages[0].rows.map(q=>Boolean(q.independent)),[false,false,false,true]);
});

test("litre exchange leaves other decilitres in place and conserves the total both ways", () => {
  for(const [q,result] of [[stages[2].rows[0],[0,17,0]],[stages[2].rows[2],[1,8,0]]]){
    const original=initial(q);
    const converted=move(q,original,"exchange");
    assert.deepEqual(converted.tank,result);
    assert.equal(millilitres(converted.tank),millilitres(original.tank));
    assert.equal(modelIssue(q,converted),"");
  }
  const fresh=stages[2].rows.at(-1);
  assert.ok(fresh.independent);
  assert.equal(numberIssue(fresh,["1","16"]),"normalize");
});

test("dL transfer conserves water and distinguishes unit, initial level and missing remainder", () => {
  const q = stages[2].rows[1];
  const before = initial(q);
  const after = move(q,before,"exchange");
  assert.deepEqual(after.tank,[0,2,170]);
  assert.equal(millilitres(before.tank),millilitres(after.tank));
  assert.equal(numberIssue(q,["370dL"]),"unit");
  assert.equal(numberIssue(q,["70mL"]),"mlUnchanged");
  assert.equal(numberIssue(q,["300mL"]),"mlRemainder");
  assert.equal(numberIssue(q,["370mL"]),"");
  assert.ok(stages[2].rows.at(-1).independent);
});

test("water actions conserve volume and distinguish unfinished work, packing and borrowing", () => {
  for (const stage of stages.filter(s => !s.solo)) for (const q of stage.rows.filter(q => q.left && !q.independent)) {
    let state = initial(q);
    const net = s => millilitres(s.tank)+(q.sign === "-" ? -1 : 1)*millilitres(s.pending);
    const volume = net(state);
    assert.ok(modelIssue(q,state));
    for (let moves = 0; modelIssue(q,state); moves++) {
      assert.ok(moves < 40);
      const action = nextAction(q,state);
      state = move(q,state,action === "exchange" ? action : Number(action.slice(-1)));
      assert.equal(state.issue,undefined);
      assert.equal(net(state),volume);
    }
    assert.equal(nextAction(q,state),"check");
  }
  assert.equal(move(stages[4].rows[0],initial(stages[4].rows[0]),"exchange").issue,"needTen");
  const borrow = stages[4].rows[1];
  let state = initial(borrow);
  for (let i = 0; i < 2; i++) state = move(borrow,state,1);
  assert.equal(move(borrow,state,1).issue,"needOpen");
});

test("water fields keep units, accept full-width input and distinguish common errors", () => {
  assert.equal(numberIssue(stages[2].rows[0],[" １７ｄＬ "]),"");
  assert.equal(numberIssue(stages[2].rows[0],["1L"]),"unit");
  assert.equal(numberIssue(stages[2].rows[0],["1.7"]),"number");
  assert.equal(numberIssue(stages[4].rows[2],["4",""]),"blank");
  assert.equal(numberIssue(stages[4].rows[2],["3","10"]),"normalize");
  assert.equal(numberIssue(stages[4].rows[2],["４Ｌ","０ｄＬ"]),"");
});

test("one litre exchanges into a thousand millilitres without changing the volume", () => {
  const q = {kind:"change",left:[1,0,20],fields:[2],exchange:"openMl"};
  const before = initial(q);
  assert.equal(nextAction(q,before),"exchange");
  const after = move(q,before,"exchange");
  assert.deepEqual(after.tank,[0,0,1020]);
  assert.equal(millilitres(before.tank),millilitres(after.tank));
  assert.equal(nextAction(q,after),"check");
  assert.equal(modelIssue(q,after),"");
  assert.equal(move(q,after,"exchange").issue,"empty");
});
