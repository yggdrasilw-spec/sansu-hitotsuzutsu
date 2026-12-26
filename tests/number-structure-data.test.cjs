"use strict";

const assert = require("node:assert/strict");
const test = require("node:test");
const data = require("../number-structure-data.js");
const {courses,fmt,digits,firstDifferentPlace,compareSymbol,interval,labelAt,man,joinMan,parseNumber} = data;
const rowsOf = id=>courses[id].stages.flatMap(stage=>stage.rows);
const numbers = row=>row.steps.filter(s=>s.type==="number").map(s=>s.answer);

test("two independent sets contain novel values and no manipulation phases", () => {
  for (const {stages} of Object.values(courses)) {
    assert.equal(stages.length,6);
    const all=stages.flatMap(s=>s.rows);
    assert.equal(all.length,21);
    assert.equal(new Set(all.map(row=>row.key)).size,21);
    assert.equal(stages.at(-1).rows.length,6);
    assert.ok(stages.at(-1).solo);
    assert.ok(stages.at(-1).rows.every(row=>row.steps.every(step=>step.type!=="model")));
    for (const row of all) for (const step of row.steps) {
      if(step.type==="choice") assert.equal(step.labels.filter(label=>label===step.answer).length,1);
    }
  }
});

test("all original division rows conserve the bundles and restore the size in the quotient", () => {
  for (const row of rowsOf("large-division").filter(row=>row.key.startsWith("div:"))) {
    const [,total,d] = row.key.split(":").map(Number);
    const {bundles,size,divisor} = row.aid;
    assert.ok(d>0 && Number.isInteger(total/d) && bundles%d===0);
    assert.equal(divisor,d);
    assert.equal(bundles*size,total);
    const perPerson = total/d;
    const answers=numbers(row);
    if(answers.at(-1)===total) assert.equal(answers.at(-2),perPerson);
    else assert.equal(answers.at(-1),perPerson);
  }
});

test("fraction denominator retains the original meter and numerator counts parts taken", () => {
  for (const row of rowsOf("large-division").filter(row=>row.fraction)) {
    const [d,n] = row.key.split(":").slice(1).map(Number);
    assert.ok(d>=2 && n>=1 && n<d);
    assert.deepEqual(numbers(row),[d,n]);
    assert.equal(row.aid.target,n);
    assert.equal(row.aid.d,d);
  }
});

test("man grouping preserves zeros and all exchanges, comparisons, and number-line points are exact", () => {
  for (const x of [0,1,9999,10000,10001,10_000_001,99_999_999,100_000_000]) {
    const {high,low}=man(x);
    assert.equal(joinMan(high,low),x);
    assert.ok(low>=0&&low<10_000);
  }
  assert.deepEqual(digits(94,4),[0,0,9,4]);
  assert.equal(firstDifferentPlace(9_999_999,10_000_000),7);
  assert.equal(firstDifferentPlace(99_999_999,100_000_000),8);
  assert.equal(firstDifferentPlace(2_000_007,2_000_070),1);
  assert.equal(firstDifferentPlace(9_875_004,9_875_004),-1);
  assert.equal(compareSymbol(100,100),"＝");
  assert.equal(compareSymbol(9_999_999,10_000_000),"＜");
  assert.equal(compareSymbol(10_000_000,9_999_999),"＞");
  for (const row of rowsOf("large-number")) {
    const [kind,...parameters]=row.key.split(":");
    const [a,b]=parameters.map(Number);
    if(kind==="exchange") {
      const {count,target}=row.aid;
      assert.equal(a,count*10**b);
      assert.equal(a,(count-target)*10**b+10**(b+1));
      assert.deepEqual(numbers(row),[a]);
    } else if(kind==="place") assert.deepEqual(numbers(row),[a]);
    else if(kind==="line") {
      const {from,to,count,index}=row.picture;
      assert.ok(index>0 && index<count);
      assert.equal((to-from)%count,0);
      assert.deepEqual(numbers(row),[interval(from,to,count),labelAt(from,to,count,index)]);
    }
  }
  assert.equal(labelAt(92_000_000,100_000_000,8,8),100_000_000);
});

test("full-width and grouping input stay exact at the upper bound", () => {
  assert.equal(parseNumber("１００，０００，０００"),100_000_000);
  assert.equal(parseNumber(fmt(9_999_999)),9_999_999);
  assert.equal(parseNumber(" ６たば ","たば"),6);
  for(const text of ["","-1","1.5","10,00","100個","9007199254740993"])
    assert.equal(parseNumber(text,"たば"),null,text);
});
