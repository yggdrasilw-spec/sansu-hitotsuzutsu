"use strict";
const assert = require("node:assert/strict");
const test = require("node:test");
const { stages, makeTen, takeTen, ticks, tens, ones, relation, check } = require("../early-tens-data.js");

test("unbundled items become one group of ten with the same total", () => {
  for (const q of stages[0].rows) {
    for (const [count, expected] of [[9, "short"], [10, ""], [11, "extra"]]) {
      assert.equal(check(q, "circle", { marked: Array(count) }), expected);
    }
    assert.equal(tens(q.total)*10+ones(q.total), q.total);
    assert.equal(check(q, "total", { values: [String(ones(q.total))] }), "onlyOnes");
    assert.equal(check(q, "total", { values: [String(q.total)] }), "");
  }
});

test("each line contains its reachable start, landings and both comparison numbers", () => {
  for (const q of stages[2].rows) {
    assert.ok(q.from >= q.base && q.from+q.jumps*q.stride < q.base+ticks);
    assert.equal(check(q, "jump", { point: q.from, landings: [q.from] }), "direction");
    assert.equal(check(q, "jump", { point: q.from+q.stride, landings: [q.from] }), "");
  }
  assert.deepEqual(stages[3].rows.map(relation), ["less", "more", "equal"]);
  for (const q of stages[3].rows) {
    assert.ok([q.left,q.right].every(n => n >= q.base && n < q.base+ticks));
    assert.equal(check(q, "locate", { point: q.left, landings: [] }), "");
    assert.equal(check(q, "locate", { point: q.right, landings: [q.left] }), "");
  }
});

test("teen arithmetic moves only loose objects and uses fresh equations for independent practice", () => {
  const guided = new Set();
  for (const stage of stages.slice(4)) {
    for (const q of stage.rows) {
      const result = q.start + q.change;
      assert.ok(q.start >= 10 && q.start < 20 && result >= 10 && result < 20);
      const equation = JSON.stringify(q);
      assert.ok(!guided.has(equation));
      if (stage.phases.includes("moveOnes")) guided.add(equation);
      const count = Math.abs(q.change);
      const moves = n => check(q, "moveOnes", { marked: Array(n) });
      assert.equal(moves(count-1), "moveShort");
      assert.equal(moves(count), "");
      assert.equal(moves(count+1), "moveExtra");
      const grade = n => check(q, "sumOrDifference", { values: [String(n)] });
      assert.equal(grade(result), "");
      assert.equal(grade(result-10), "onlyOnes");
      assert.equal(grade(q.start-q.change), "wrongDirection");
      assert.equal(grade(q.start), "unchanged");
      assert.equal(grade("1 4"), "wholeNumber");
    }
  }
  assert.deepEqual(stages.at(-1).phases, ["sumOrDifference"]);
});

test("ten complements accept exactly one value, including the empty and full frames", () => {
  for (let given = 0; given <= 10; given++) {
    for (let added = 0; added <= 12; added++) {
      const sum = given + added;
      assert.equal(check({ given }, "fillTen", { added }), sum === 10 ? "" : sum < 10 ? "tenShort" : "tenExtra");
      assert.equal(check({ given }, "tenPart", { values: [String(added)] }) === "", sum === 10);
    }
  }
  const grade = input => check({ given: 4 }, "tenPart", { values: [input] });
  assert.deepEqual(["", "?", "4", "10", "3", "7"].map(grade),
    ["blank", "tenWhole", "tenGiven", "tenTotal", "tenPartShort", "tenPartExtra"]);
  const [guided, independent] = makeTen.stages;
  assert.deepEqual(independent.phases, ["tenPart"]);
  assert.ok(independent.rows.every(({ given }) => !guided.rows.some(row => row.given === given)));
  assert.ok(independent.rows.some(row => row.blankFirst) && independent.rows.some(row => !row.blankFirst));
});

test("subtracting from ten covers every amount and accepts only the remainder", () => {
  const [worked, independent] = takeTen.stages;
  assert.deepEqual(worked.phases, ["takeFromTen", "tenRest"]);
  assert.deepEqual(independent.phases, ["tenRest"]);
  assert.deepEqual(takeTen.stages.flatMap(stage => stage.rows.map(row => row.taken)).sort((a,b) => a-b),
    Array.from({ length: 11 }, (_, n) => n));
  for (let taken = 0; taken <= 10; taken++) {
    for (let n = 0; n <= 10; n++) {
      const marked = Array.from({ length: n }, (_, i) => i);
      assert.equal(check({ taken }, "takeFromTen", { marked }), n < taken ? "takeShort" : n > taken ? "takeExtra" : "");
    }
    for (let n = 0; n <= 25; n++) {
      assert.equal(check({ taken }, "tenRest", { values: [String(n)] }) === "", n + taken === 10);
    }
  }
  const grade = value => check({ taken: 3 }, "tenRest", { values: [value] });
  assert.deepEqual(["", "3", "10", "13", "8", "1 0", "99", "07"].map(grade),
    ["blank", "tookInstead", "wholeTen", "addedToTen", "countRest", "restNumber", "restNumber", ""]);
});
