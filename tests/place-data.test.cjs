"use strict";

const assert = require("node:assert/strict");
const { test } = require("node:test");
const { stages, problem, weights, total } = require("../place-data.js");

function checkExchange(q) {
  assert.equal(total(q.before), total(q.after));
  assert.equal(q.before[q.from]-q.after[q.from], q.take);
  assert.equal(q.after[q.to]-q.before[q.to], q.give);
  assert.equal(q.take*weights[q.from], q.give*weights[q.to]);
  assert.equal(Math.abs(q.to-q.from), 1);
  assert.ok(q.after.every(n => n >= 0));
}

test("ten exchanges preserve quantity, and boundary exercises cross each required place", () => {
  for (const stage of stages) for (const [i] of stage.items.entries()) {
    const q = problem(stage, i);
    if (q.kind === "exchange") checkExchange(q);
    if (q.moves) q.moves.forEach(checkExchange);
  }
  const boundary = problem(stages[8], 0);
  assert.equal(boundary.number, 199);
  assert.deepEqual(boundary.moves.map(q => q.before), [[1,9,10], [1,10,0]]);
  assert.deepEqual(boundary.moves[1].after, [2,0,0]);
  assert.deepEqual(problem(stages[8], 4).moves.at(-1).after, [9,0,0]);
  assert.equal(problem(stages[1], 0).number, 100);
  assert.equal(problem(stages[1], 4).number, 999);
});

test("digits, part values, relative tens, and scale give separately checkable quantities", () => {
  for (const stage of stages) for (const [i] of stage.items.entries()) {
    const q = problem(stage, i);
    if (q.counts) assert.equal(total(q.counts), q.number);
    if (q.kind === "sum") assert.equal(q.answer.reduce((n, part) => n+part, 0), q.number);
    if (q.kind === "relative") {
      assert.deepEqual(q.answer, [Math.floor(q.number/10)%10, Math.floor(q.number/10)]);
      assert.equal(q.after[2], q.number%10);
    }
    if (q.kind === "line") {
      assert.ok(Number.isInteger(q.tick) && q.tick > 0 && q.tick < 6);
      assert.equal(q.number, q.start+q.tick*q.step);
      assert.ok(q.start >= 100 && q.end <= 999);
    }
  }
  assert.deepEqual(stages[4].items.slice(0,2).map((_,i) => problem(stages[4],i).answer), [[2,0,4], [2,4,0]]);
  assert.deepEqual(problem(stages[9],0).answer, [4,24]);
  assert.equal(stages.reduce((n, s) => n+s.items.length, 0), 50);
});

const { courses, weightsFor, example } = require("../place-data.js");

test("four-digit exercises keep their own quantities, place indices and answer constraints", () => {
  const four = courses.place4.stages;
  assert.equal(four.reduce((n, s) => n+s.items.length, 0), 71);
  for (const stage of four) for (const [i, item] of stage.items.entries()) {
    const q = problem(stage, i), units = weightsFor(stage);
    const whole = amounts => total(amounts, units);
    for (const move of q.moves ?? (q.kind === "exchange" ? [q] : [])) {
      assert.equal(whole(move.before), whole(move.after));
      assert.equal(whole(move.before), move.number);
      assert.equal(move.take * units[move.from], move.give * units[move.to]);
      assert.equal(move.from - move.to, 1);
      assert.ok(move.after.every(n => n >= 0));
      const demo = example(move === q ? q : { ...q, ...move });
      assert.notEqual(demo.number, move.number);
      assert.equal(whole(demo.before), whole(demo.after));
    }
    if (q.kind === "boundary") assert.equal(whole(q.answer), item+1);
    if (["digits", "reading", "build"].includes(q.kind)) assert.equal(whole(q.answer), item);
    if (q.kind === "sum") assert.equal(q.answer.reduce((n, part) => n+part, 0), item);
    if (q.kind === "unitValue") assert.equal(q.answer[0], item*100);
    if (q.kind === "unitCount") assert.deepEqual(q.answer, [Math.floor(item/q.unit)%10, Math.floor(item/q.unit)]);
    if (q.kind === "unitMath") assert.deepEqual(q.answer, [item[0]+item[1], 100*item[0]+100*item[1]]);
    if (["line", "neighbors"].includes(q.kind)) {
      assert.ok(Number.isInteger(q.tick) && q.tick >= 0 && q.tick <= 6);
      assert.equal(q.start + q.tick*q.step, q.number);
      assert.ok(q.end <= 10000);
      if (q.kind === "neighbors") assert.equal(q.number, item[0]+item[1]);
    }
    if (q.kind === "compare") {
      assert.equal(q.symbol, ["<", "=", ">"][Math.sign(item[0]-item[1])+1]);
      assert.equal(q.different, [...String(item[0])].findIndex((n,j) => n !== String(item[1])[j]));
    }
    if (q.kind === "compose") {
      const candidates = [];
      for (const a of q.cards) if (a) for (const b of q.cards) for (const c of q.cards) for (const d of q.cards) {
        if (new Set([a,b,c,d]).size === 4) candidates.push(a*1000+b*100+c*10+d);
      }
      assert.equal(whole(q.answer), (q.smallest ? Math.min : Math.max)(...candidates));
    }
  }
  assert.deepEqual(problem(four[1],0).moves.map(q => q.after), [[0,9,10,0], [0,10,0,0], [1,0,0,0]]);
  assert.deepEqual(problem(four[2],1).answer, [5,0,7,4]);
  assert.deepEqual(problem(four[10],0).after, [1,0,0,0,0]);
  assert.equal(problem(four[11],3).number, 10000);
  assert.equal(problem(four[11],4).number, 9999);
});
