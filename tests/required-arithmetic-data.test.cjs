"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const division = require("../split-division-data");
const soroban = require("../soroban-data");

test("division uses only two-place amounts with a nontrivial one-digit divisor and two-digit quotient", () => {
  const keys = new Set();
  for (const stage of division.stages) {
    for (const row of stage.rows) {
      const key = row.total + ":" + row.divisor;
      assert.ok(!keys.has(key),key);
      keys.add(key);
      const {total,divisor} = row;
      assert.ok(total >= 10 && total <= 99 && divisor >= 2 && divisor <= 9);
      const tens = (total-total%10)/10, ones=total%10;
      assert.equal(tens % divisor,0);
      assert.equal(ones % divisor,0);
      assert.equal(total % divisor,0);
      assert.ok(row.answer >= 10 && row.answer < 100);
      assert.equal(row.answer, total / divisor);
      assert.equal(division.issue(row,[String(tens/divisor),String(ones/divisor),String(total/divisor)]),"");
    }
  }
  assert.ok(division.stages[0].rows.every(row => row.ones > 0));
  const transfer = division.stages[1].rows;
  assert.ok(transfer.some(row => row.ones === 0) && transfer.some(row => row.ones > 0));
  const q = division.problem(84,2);
  assert.equal(division.issue(q,["４","２","４２"]),"");
  assert.equal(division.issue(q,["40","2","42"]),"tens-value");
  assert.equal(division.issue(q,["4","4","42"]),"ones-sharing");
  assert.equal(division.issue(q,["4","2","6"]),"combine");
  assert.equal(division.issue(q,["4","","42"]),"empty");
});

test("each physical bead moves only in its own rod and changes only its bead group", () => {
  for (let old=0;old<=9;old++) {
    assert.equal(soroban.move(old,5),(old+5)%10);
    for (let n=1;n<=4;n++) {
      const next = soroban.move(old,n);
      assert.equal(Math.floor(next/5),Math.floor(old/5));
      assert.equal(next%5,n<=old%5 ? n-1 : n);
    }
  }
});

test("soroban curricula distinguish five and ten exchanges and new independent examples", () => {
  const domain = q => [q.start, q.direction, q.amount, q.decimals, q.unit].join(":");
  for (const [id,unit] of Object.entries(soroban.units)) {
    const seen = new Set();
    const items = unit.steps.flatMap(step => step.questions);
    for (const q of items) {
      assert.ok(!seen.has(domain(q)), q.expression);
      seen.add(domain(q));
      assert.ok(q.answer>=0 && q.width<=3);
      assert.equal(q.answer,q.start + q.direction*q.amount);
      assert.equal(q.steps[0].before,q.start);
      assert.equal(q.steps.at(-1).after,q.answer);
      let current=q.start;
      for (const step of q.steps) {
        assert.equal(step.before,current);
        current += q.direction * step.count * 10 ** step.position;
        assert.equal(step.after,current);
        const rods=soroban.board(step.before,q.width);
        const target=soroban.board(step.after,q.width);
        for (let rod=0;rod<q.width;rod++) {
          if (Math.floor(rods[rod]/5) !== Math.floor(target[rod]/5)) {
            rods[rod] = soroban.move(rods[rod],5);
          }
          if (rods[rod]%5!==target[rod]%5) {
            const n = target[rod]%5 < rods[rod]%5 ? target[rod]%5+1 : target[rod]%5;
            rods[rod] = soroban.move(rods[rod],n);
          }
        }
        assert.equal(soroban.valueOf(rods),step.after);
      }
      assert.ok(soroban.board(q.start,q.width).every((_,i) => soroban.placeName(q,i)));
    }
    const fresh=unit.steps.at(-1);
    assert.equal(fresh.independent,true);
    assert.deepEqual(new Set(fresh.questions.map(q => q.direction)),new Set([-1,1]));
    for (const [decimal,large] of id.endsWith("3") ? [[1,4]] : [[2,8],[2,12]]) {
      assert.ok(fresh.questions.some(q => q.decimals===decimal));
      assert.deepEqual(new Set(fresh.questions.filter(q => q.unit===large).map(q => q.direction)),new Set([-1,1]));
    }
    assert.ok(items.some(q => q.steps.some(s => s.exchange==="carry")));
    assert.ok(items.some(q => q.steps.some(s => s.exchange==="borrow")));
    assert.ok(items.some(q => q.steps.some(s => s.exchange==="five")));
  }
});
