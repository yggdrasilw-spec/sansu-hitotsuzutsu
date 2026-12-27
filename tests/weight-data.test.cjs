"use strict";
const assert = require("node:assert/strict");
const {test} = require("node:test");
const {stages,choices,readAnswer,error} = require("../weight-data.js");

test("weight stages introduce one task at a time before eleven independent problems",()=>{
  assert.deepEqual(stages.slice(0,8).map(stage=>stage.rows.length),[3,3,3,3,3,6,3,11]);
  assert.equal(stages.filter(stage=>stage.solo).length,2);
  assert.equal(new Set(stages.flatMap(stage=>stage.rows.map(row=>JSON.stringify(row)))).size,41);
  for (const {rows} of stages) for (const row of rows) {
    const {kind,step,mark,count,kg,grams,correct} = row;
    if (["interval","read","set"].includes(kind)) {
      assert.equal(count%4,0);
      assert.ok(step>0 && mark>=0 && mark<=count);
      assert.equal(correct,kind==="interval" ? step : step*mark);
    }
    if (["convert","mixed","add"].includes(kind)) {
      if (kind==="add") {
        const [a,b,c,d] = row.values;
        assert.equal(correct,1000*(a+c)+b+d);
      } else assert.equal(correct,1000*kg+grams);
    }
    const answer = ["mixed","add"].includes(kind) ? {total:correct,grams:correct%1000} : correct;
    assert.equal(error(row,answer),"");
    if (choices(row).length) assert.ok(choices(row)[correct]);
  }
});

test("weight answers accept full width and Japanese units while requiring the requested unit",()=>{
  const mixed = stages[5].rows[2];
  const add = stages[6].rows[1];
  const grams = stages[5].rows[1];
  assert.deepEqual(readAnswer(mixed,"３ｋｇ　２７０ｇ"),{total:3270,grams:270});
  assert.deepEqual(readAnswer(mixed,"3キログラム 270ぐらむ"),{total:3270,grams:270});
  assert.deepEqual(readAnswer(add,"４kg"),{total:4000,grams:0});
  assert.equal(readAnswer(mixed,"3270g"),null);
  assert.equal(readAnswer(grams,"２４６０ ぐらむ"),2460);
  assert.equal(readAnswer(grams,"2kg460g"),null);
  assert.equal(readAnswer(grams,"-2460"),null);
  assert.equal(readAnswer(stages[0].rows[0],"みぎ"),1);
  assert.equal(readAnswer(stages[1].rows[0],"１グラム"),0);
});

test("weight mistakes identify intervals, skipped labels, needle motion and regrouping",()=>{
  const one = stages[2].rows[0];
  const read = stages[3].rows[0];
  const set = stages[4].rows[0];
  const add = stages[6].rows[2];
  assert.equal(error(one,100),"labelGap");
  assert.equal(error(one,5),"ticks");
  assert.equal(error(read,50),"origin");
  assert.equal(error(read,200),"labelOnly");
  assert.equal(error(read,5),"ticks");
  assert.equal(error(set,150),"short");
  assert.equal(error(set,200),"past");
  assert.equal(error(add,readAnswer(add,"2kg1340g")),"regroup");
  assert.equal(error(add,readAnswer(add,"3kg340g")),"");
});

test("unit relationships use 1000 and independently reverse the conversion",()=>{
  const guided=stages[5].rows.slice(3), independent=stages[7].rows.slice(8);
  assert.deepEqual(guided.map(row=>choices(row)[row.correct]),["1000kg","1000こ","1000こに 分けた 一つ"]);
  assert.deepEqual(independent.map(row=>choices(row)[row.correct]),["3t","4km","1000こ"]);
  assert.equal(readAnswer(guided[0],"１０００ｋｇ"),guided[0].correct);
  assert.equal(readAnswer(independent[0],"３ｔ"),independent[0].correct);
  for(const row of guided.concat(independent)){
    assert.equal(error(row,row.correct),"");
    assert.equal(error(row,(row.correct+1)%3),"relation");
  }
});

test("weighing plans use the finest suitable scale and fresh estimates",()=>{
  const {scales}=require("../weight-data.js");
  const [practice,solo]=stages.slice(8);
  assert.ok(solo.solo);
  const prior=new Set(stages.slice(0,8).flatMap(stage=>stage.rows.filter(row=>row.kind==="read").map(row=>row.correct)));
  const used=new Set();
  for (const {rows} of [practice,solo]) for (const row of rows) {
    const expected=scales.findIndex(scale=>row.correct<=scale.count*scale.step);
    assert.equal(row.plan.tool,expected);
    assert.equal(row.plan.estimate,row.correct<400?0:1);
    assert.equal(row.step,scales[expected].step);
    assert.ok(!prior.has(row.correct) && !used.has(row.correct));
    used.add(row.correct);
  }
});
