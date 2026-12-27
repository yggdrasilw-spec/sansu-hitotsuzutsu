"use strict";

const assert = require("node:assert/strict");
const test = require("node:test");
const {stages,total,phases,checkEquation,checkNumber} = require("../division-data.js");

test("supported practice gives way to eight new problems with separate role and calculation checks", () => {
  const original=stages.slice(0,9);
  const solo = original.find(stage=>stage.solo);
  const practice = original.filter(stage=>!stage.solo).flatMap(stage=>stage.rows);
  assert.equal(stages.length,11);
  assert.equal(practice.length+solo.rows.length,33);
  assert.equal(solo.rows.length,8);
  const operands = row=>total(row)+"/"+row.d;
  const prior = new Set(practice.map(operands));
  for (const row of solo.rows) {
    assert.ok(!prior.has(operands(row)));
    assert.ok(!phases(solo,row).includes("board"));
  }
  const contrast = stages[4].rows.slice(0,2);
  assert.equal(operands(contrast[0]),operands(contrast[1]));
  assert.deepEqual(contrast.map(row=>row.mode),["share","group"]);
  assert.equal(original.flatMap(stage=>stage.rows.flatMap(row=>phases(stage,row))).length,56);
});

test("exact division, multiplicative checks, and zero and one cases grade all authored rows", () => {
  for (const stage of stages) for (const row of stage.rows) {
    assert.ok(Number.isInteger(row.d) && row.d>0);
    assert.equal(checkNumber(row,"number",String(row.q)),"");
    assert.equal(checkNumber(row,"inverse",String(total(row))),"");
    assert.equal(checkEquation(row,total(row)+"/"+row.d+"="+row.q),"");
    assert.equal(checkEquation(row,(total(row)+1)+"/"+row.d+"="+row.q),"total");
    assert.equal(checkEquation(row,total(row)+"/"+(row.d+1)+"="+row.q),"divisor");
    assert.equal(checkEquation(row,total(row)+"/"+row.d+"="+(row.q+1)),"quotient");
  }
});

test("keyboard, full-width and requested unit forms work without accepting mismatched units", () => {
  const share = stages[0].rows[0];
  assert.equal(checkEquation(share,"６ / ２ ＝ ３個"),"");
  assert.equal(checkEquation(share,"6÷2=3組"),"formatEquation");
  assert.equal(checkEquation(share,"6÷2"),"formatEquation");
  assert.equal(checkNumber(share,"number","３こ"),"");
  assert.equal(checkNumber(share,"number","３組"),"formatNumber");
  assert.equal(checkNumber(share,"number","3.0"),"formatNumber");
});

test("equal subtraction reaches zero exactly after the quotient, with fresh transfer and recovery",()=>{
  const {variant,subtraction}=require("../division-data.js");
  const seen=new Set();
  for (const stage of stages.slice(9)) for (const row of stage.rows){
    const key=q=>q.d+"/"+q.q;
    assert.ok(!seen.has(key(row)));seen.add(key(row));
    assert.deepEqual(stage.phases,["subtract","number","equation"]);
    for(const q of [row,variant(row,1,true,"subtract"),variant(row,1,false,"subtract")]){
      const values=subtraction(q,q.q);
      assert.equal(values.at(-1),0);
      assert.equal(values.length-1,q.q);
      assert.ok(values.slice(1).every((n,i)=>values[i]-n===q.d));
    }
    assert.notEqual(key(variant(row,1,true)),key(variant(row,1,false)));
  }
  assert.ok(stages[10].solo);
});
