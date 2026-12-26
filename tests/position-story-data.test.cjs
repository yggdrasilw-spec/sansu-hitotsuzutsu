"use strict";

const {test} = require("node:test");
const assert = require("node:assert/strict");
const {story,units,problem,checkStoryEquation} = require("../position-data");
const bank = require("../column-data");

test("story facts are original, with two operations before and after scaffolding",()=>{
  const key = ([a,b,op]) => op==="+" ? [Math.min(a,b),Math.max(a,b),op].join() : [a,b,"-"].join();
  const registered = new Set(units.column.rows.map(key));
  for (const {id,count} of bank.stages) {
    for (let item=0;item<count;item++) {
      const {a,b,op} = bank.problem(id,item);
      registered.add(key([a,b,op]));
    }
  }
  assert.deepEqual(story.rows.map(row=>row.pair[2]),["+","-","+","-"]);
  for (const {pair,text} of story.rows) {
    const [a,b,op] = pair;
    assert.ok(!registered.has(key(pair)));
    registered.add(key(pair));
    assert.deepEqual(text.match(/\d+/g).map(Number),[a,b]);
    const {steps,width,answer} = problem(pair,{placeUpper:true});
    const row = task => steps.filter(step=>step.task===task).reduce((sum,{col,value})=>sum+value*10**col,0);
    assert.equal(row("upper"),a);
    assert.equal(row("lower"),b);
    assert.equal(row("result"),answer);
    assert.equal(answer,op==="+" ? a+b : a-b);
    assert.ok(steps.every(step=>step.col>=0 && step.col<width));
    assert.equal(steps[0].row,"upper");
    assert.equal(steps[0].col,0);
  }
});

test("writing the equation rejects the wrong operation and subtraction order, preserving the accepted addition order",()=>{
  assert.deepEqual(checkStoryEquation("４８ ＋ ２１６ ＝",[216,48,"+"]),{pair:[48,216,"+"]});
  assert.deepEqual(checkStoryEquation("302−76=226",[302,76,"-"]),{pair:[302,76,"-"]});
  assert.deepEqual(checkStoryEquation("302−76=228",[302,76,"-"]),{issue:"answer"});
  assert.deepEqual(checkStoryEquation("76-302",[302,76,"-"]),{issue:"order"});
  assert.deepEqual(checkStoryEquation("302+76",[302,76,"-"]),{issue:"sign"});
  assert.deepEqual(checkStoryEquation("302-67",[302,76,"-"]),{issue:"numbers"});
  assert.deepEqual(checkStoryEquation("302",[302,76,"-"]),{issue:"format"});
  assert.deepEqual(checkStoryEquation(" ",[302,76,"-"]),{issue:"blank"});
  const ordered = checkStoryEquation("48+216",[216,48,"+"]).pair;
  assert.equal(problem(ordered,{placeUpper:true}).steps.filter(s=>s.task==="upper").length,2);
});

test("borrowing through zero cancels the tens memo instead of canceling the original zero twice",()=>{
  const {steps}=problem([302,76,"-"],{placeUpper:true});
  const tens=steps.filter(s=>s.col===1 && ["cancel","receive","borrow"].includes(s.task));
  assert.deepEqual(tens.map(({row,task,value})=>[row,task,value]),[
    ["upper","cancel",null],["memo","receive",10],["memo","cancel",null],["memo","borrow",9],
  ]);
});
