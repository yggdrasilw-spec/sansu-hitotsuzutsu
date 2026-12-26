"use strict";

const assert = require("node:assert/strict");
const test = require("node:test");
const comma = require("../comma-place-data");
const multiply = require("../multiply-data");

test("digit partition agrees with Intl at all target widths and never changes digits",()=>{
  for (let width=1;width<=16;width++){
    const digits=("1200450060070890").slice(0,width);
    const expected=new Intl.NumberFormat("en-US").format(BigInt(digits));
    assert.equal(comma.commas(digits),expected);
    assert.equal(comma.marked(digits,comma.cuts(digits)),expected);
  }
  assert.equal(comma.issue("12345678","１２３４，５６７８"),"four");
  assert.equal(comma.issue("12345678","123,456,78"),"left");
  assert.equal(comma.issue("12345678","12,345,688"),"digits");
  assert.equal(comma.issue("12345678","12345678"),"unmarked");
  assert.equal(comma.issue("12345678","12,345,678"),"");
  assert.equal(comma.issue("12345678","12,34x,678"),"format");
  assert.equal(comma.issue("7002045","７，００２，０４５"),"");
});

test("reading answers preserve all positional zeroes and use the correct 万, 億, 兆 blocks",()=>{
  const scales={"":1n,万:10000n,億:100000000n,兆:1000000000000n};
  function read(label) {
    return label.split(" ").reduce((acc,s)=>{
      const [,digits,unit]=/^(\d+)([万億兆]?)$/.exec(s);
      return acc+BigInt(digits)*scales[unit];
    },0n);
  }
  const seen=new Set();
  for(const stage of comma.stages) for(const row of stage.rows){
    assert.ok(!seen.has(row.digits));
    seen.add(row.digits);
    assert.equal(read(comma.units(row.digits)),BigInt(row.digits));
    if(row.kind==="read"){
      assert.equal(new Set(row.choices).size,3);
      assert.equal(read(row.choices[row.answer]),BigInt(row.digits));
      assert.ok(row.choices.filter(c=>read(c)===BigInt(row.digits)).length===1);
    }
  }
  assert.equal(comma.units("3002000700100"),"3兆 20億 70万 100");
  assert.equal(comma.units("50120000008"),"501億 2000万 8");
});

test("zero multiplication independently checks both factor roles, zero product, and positive control",()=>{
  const guided=multiply.stages[6].rows;
  const solo=multiply.stages[10];
  assert.ok(guided.some(q=>q.a===0&&q.b>0) && guided.some(q=>q.a>0&&q.b===0));
  assert.ok(solo.solo && solo.rows.some(q=>q.a===0&&q.b===0) && solo.rows.some(q=>q.a>0&&q.b>0));
  for (const q of solo.rows){
    assert.deepEqual(multiply.fields(q).map(([,n])=>n),[q.a,q.b,q.a*q.b]);
    assert.equal(multiply.numberFeedback(q,[q.a,q.b,q.a*q.b].map(String)),null);
    assert.match(multiply.expressionFor(q),new RegExp(q.a+" × "+q.b+" ＝ "+q.a*q.b));
    if(q.a!==q.b) assert.equal(multiply.numberFeedback(q,[q.b,q.a,q.a*q.b].map(String)).code,"factor-role");
    if((q.a===0)!==(q.b===0)) assert.equal(multiply.numberFeedback(q,[q.a,q.b,q.a+q.b].map(String)).code,"zero-as-addition");
  }
});
