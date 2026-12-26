"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const {stages,variant,phases,checkNumber,checkEquation,total} = require("../division-data");

test("original, example and retry retain the intended grade-one response format", () => {
  const source = fs.readFileSync(require.resolve("../lessons"),"utf8");
  const scenarios = vm.runInNewContext(source + `
    Object.values(units).flatMap(unit => unit.stages.flatMap(([title, row]) =>
      [0,1,2].map(i => [title, row(i), legacyVariant(row(i),1), legacyVariant(row(i),2)])))
  `);
  for (const [title, original, example, retry] of scenarios) {
    for (const q of [example,retry]) {
      assert.ok(q.options.some(choice=>choice.value===q.correct),title);
      assert.ok(q.options.length>=2,title);
      if (q.visual.type==="arithmetic") {
        const {a,b,subtract,bundled} = q.visual;
        assert.equal(q.correct,subtract?a-b:a+b,title);
        assert.ok(q.correct>=0 && q.correct<=100,title);
        if (!bundled) {
          assert.ok(a>=10 && a<100 && b>=1 && b<=9,title);
          if (subtract) assert.ok(a%10>=b,title);
        }
      }
    }
    assert.notEqual(JSON.stringify(original),JSON.stringify(retry),title);
    assert.notEqual(JSON.stringify(example),JSON.stringify(retry),title);
  }
});

test("division recovery generates different practice and retry facts for every assessed phase", () => {
  const stage = stages.find(stage=>stage.solo);
  for (const original of stage.rows) {
    for (const phase of phases(stage,original)) {
      for (const round of [1,2,3]) {
        const practice = variant(original,round,true,phase);
        const retry = variant(original,round,false,phase);
        assert.notDeepEqual([practice.d,practice.q],[retry.d,retry.q]);
        assert.notDeepEqual([original.d,original.q],[retry.d,retry.q]);
        assert.equal(retry.mode,original.mode);
        assert.deepEqual(phases(stage,retry),phases(stage,original));
        if (original.d===1) assert.equal(retry.d,1);
        if (original.q<=1) assert.equal(retry.q,original.q);
        if (phase==="equation") assert.equal(checkEquation(retry,total(retry)+"÷"+retry.d+"="+retry.q),"");
        if (phase==="inverse") assert.equal(checkNumber(retry,phase,String(total(retry))),"");
      }
    }
  }
});
