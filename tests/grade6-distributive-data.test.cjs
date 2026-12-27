"use strict";

const {test} = require("node:test");
const assert = require("node:assert/strict");
const d = require("../grade6-distributive.js");
const {stages} = d.units["fraction-distributive"];

function verify(row) {
  assert.ok(row.a > 0 && row.b > 0 && row.n > 0 && row.n < row.d);
  for (const key of row.phases) {
    const options = d.options(row,key);
    const correct = options.filter(([value])=>!d.check(row,key,value));
    assert.equal(correct.length,1,key);
    assert.equal(new Set(options.map(([,label])=>label)).size,options.length);
    assert.equal(d.check(row,key,""),"empty");
    if (key !== "lawExpand" && key !== "lawCollect") continue;
    const area = (row.a + row.b) * row.n;
    const fractionNumerator = term => {
      const parts = term.split(" × ");
      if (parts.length === 1) return Number(term) * row.d;
      assert.equal(parts[1],row.n+"/"+row.d);
      return Number(parts[0]) * row.n;
    };
    const correctValue = label => {
      const match = label.match(/^\((\d+) ＋ (\d+)\) × (\d+)\/(\d+)$/);
      if (match) {
        const [,a,b,n,den] = match.map(Number);
        assert.equal(den,row.d);
        return (a + b) * n;
      }
      return label.split(" ＋ ").reduce((sum,term)=>sum+fractionNumerator(term),0);
    };
    for (const [id,label] of options) assert.equal(correctValue(label)===area,id===correct[0][0],label);
  }
}

test("every base row and recovery variant has one mathematically valid answer",()=>{
  stages.flatMap(stage=>stage.rows).forEach(verify);
  for (const row of stages[1].rows) for (let round=1;round<=8;round++) {
    const practice = d.variant(row,round,true);
    const retry = d.variant(row,round,false);
    [practice,retry].forEach(verify);
    assert.notEqual(retry.name,row.name);
    assert.notEqual(retry.a,row.a);
    assert.notEqual(retry.b,row.b);
    assert.notEqual(retry.d,row.d);
    assert.notEqual(retry.d,practice.d);
    assert.deepEqual(retry.phases,row.phases);
    assert.ok(practice.phases.includes("lawShade"));
  }
});

test("rectangle cut and filled area follow the pupil's choice",()=>{
  const q = stages[0].rows[1];
  const ctx = {done:[{key:"lawSplit"}],pick:""};
  assert.doesNotMatch(d.visuals.picture(q,"lawShade",ctx),/class="geo-filled"/);
  assert.match(d.visuals.picture(q,"lawShade",{...ctx,pick:"left"}),/左側に高さ 2\/3 cm/);
  assert.match(d.visuals.picture(q,"lawShade",{...ctx,pick:"both"}),/両側に高さ 2\/3 cm/);
  assert.equal(d.visuals.picture(stages[1].rows[0],"lawExpand",{done:[],pick:""}),"");
});
