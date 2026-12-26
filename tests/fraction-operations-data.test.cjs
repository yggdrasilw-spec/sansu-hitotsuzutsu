"use strict";

const assert = require("node:assert/strict");
const test = require("node:test");
const {units, problem, choices, check, parse, reduced} = require("../fraction-operations-data.js");

function denominatorGrid(b,d) {
  let n = 1;
  while (n%b || n%d) n++;
  return n;
}

function simplest(n,d) {
  for (let factor = d; factor > 1; factor--) {
    if (n%factor === 0 && d%factor === 0) return [n/factor,d/factor];
  }
  return [n,d];
}

const canonicalPair = (row, multiply) => {
  const pair = [simplest(row[0],row[1]).join("/"),simplest(row[2],row[3]).join("/")];
  return (multiply ? pair.sort() : pair).join(":");
};

test("each phase and original operand pair is reachable and the transfer stage is symbol-only", () => {
  let items=0;
  let judgments=0;
  for (const [id,unit] of Object.entries(units)) {
    const multiply = unit.operator === "×";
    const pairs = new Set();
    assert.equal(unit.stages.length,8,id);
    for (const [index,stage] of unit.stages.entries()) for (const row of stage.rows) {
      const q = problem(unit,row);
      const name = id+"/"+(index+1)+" "+q.expression;
      const pair = canonicalPair(row,multiply);
      assert.ok(!pairs.has(pair),name);
      pairs.add(pair);
      const [a,b,c,d] = row;
      assert.ok(b>0 && d>0 && (multiply || c>0),name);
      if (stage.solo) assert.deepEqual(stage.phases,["answer"]);
      const grid = denominatorGrid(b,d);
      const raw = multiply ? [a*c,b*d] : [a*d,b*c];
      const [n,den] = simplest(...raw);
      const rightLarger = c>d;
      const ratio = c===d ? "same" : (multiply===rightLarger ? "larger" : "smaller");
      const compareRole = multiply ? "times" : "divide";
      const valid = {
        columns:a, rows:c, area:n+"/"+den,
        unit:grid, groups:a*grid/b, share:c,
        compare:ratio, numerator:String(a*c), denominator:String(b*d),
        cancel:(a%d===0||d%a===0||simplest(a,d)[1]<d) ? "outer" : "inner",
        convert:(row[4] ? [a,b] : [c,d]).join("/"),
        role:"right", reciprocal:d+"/"+c, inverse:a+"/"+b, operation:compareRole,
        reduced:n+"/"+den, answer:n+"/"+den,
      };
      for (const phase of stage.phases) {
        assert.equal(check(q,phase,valid[phase]),"",name+" "+phase);
        if (choices(q,phase)) {
          assert.ok(choices(q,phase).some(([entry])=>entry===valid[phase]),name);
          assert.notEqual(check(q,phase,""),"",name);
        } else if (typeof valid[phase]==="number") {
          assert.notEqual(check(q,phase,valid[phase]-1),"",name);
        } else {
          assert.notEqual(check(q,phase,"999999/1"),"",name);
        }
        judgments++;
      }
      assert.equal(reduced(q.product),den===1 ? String(n) : n+"/"+den,name);
      items++;
    }
  }
  assert.equal(items,57);
  assert.equal(judgments,113);
});

test("fraction values, written form, and common misconceptions are distinguishable", () => {
  const multiply = units["fraction-multiply"];
  const divide = units["fraction-divide"];
  const q = problem(multiply,multiply.stages[2].rows[0]);
  const kg = problem(multiply,multiply.stages[6].rows[1]);
  const flip = problem(divide,divide.stages[3].rows[0]);
  const mixed = problem(multiply,multiply.stages[5].rows[0]);
  const cancel = problem(multiply,multiply.stages[4].rows[0]);
  assert.equal(check(q,"answer","２分の３"),"");
  assert.equal(check(q,"answer","１と１／２"),"");
  assert.equal(check(q,"answer","1.5"),"");
  assert.equal(check(q,"answer","６／４"),"");
  assert.equal(check(q,"reduced","６／４"),"reduce");
  assert.equal(check(q,"answer","3/98"),"divideInstead");
  assert.equal(check(kg,"answer","３／４ｋｇ"),"");
  assert.equal(check(kg,"answer","３／４Ｌ"),"format");
  assert.equal(check(flip,"role","left"),"role");
  assert.equal(check(flip,"answer","45/154"),"multiplyInstead");
  assert.equal(check(flip,"reciprocal","9/11"),"reciprocal");
  assert.equal(check(mixed,"convert","1と5/6"),"fractionForm");
  assert.equal(check(mixed,"convert","22/12"),"");
  assert.equal(check(cancel,"cancel","bottom"),"sameSide");
  assert.equal(check(cancel,"cancel","inner"),"");
  assert.deepEqual(parse(" ２ ＋ １／４ "),[9,4]);
  assert.equal(parse("2と4/4"),null);
  assert.equal(parse("1/0"),null);
  assert.equal(parse("1/2<script>"),null);
});
