"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const relation = require("../relation-data.js");
const fraction = require("../fraction-operations-data.js");

test("grade-three practice and retry items preserve every final-stage skill", () => {
  for (const course of Object.values(relation.courses)) {
    const stage=course.stages.at(-1);
    for (const original of stage.rows) {
      for (const offset of [2,4,6,1]) {
        const retry=relation.recoveryQuestion(stage,original,offset,"");
        assert.deepEqual(retry.steps,relation.steps(stage,original));
        assert.notEqual(retry.story,original.story);
        if (relation.isRemainder(original)) {
          assert.equal(retry.kind,original.kind);
          assert.equal(retry.share,original.share);
          assert.notEqual(retry.d,original.d);
          assert.equal(retry.q,Math.floor(retry.n/retry.d));
          assert.equal(retry.r,retry.n%retry.d);
          assert.equal(retry.r===0,original.r===0);
          assert.equal(retry.q===0,original.q===0);
        } else {
          assert.equal(retry.blank,original.blank);
          assert.equal(retry.op,original.op);
          const [a,b,total]=retry.values;
          assert.equal(total,retry.op==="+"?a+b:a*b);
        }
        for (const phase of retry.steps) {
          const practice=relation.recoveryQuestion(stage,original,offset===1?7:offset-1,phase);
          assert.equal(practice.steps.at(-1),phase);
          assert.notEqual(practice.story,retry.story);
        }
      }
    }
  }
});

test("fraction practice and retry items preserve zero, mixed numbers, decimals and story units", () => {
  for (const unit of Object.values(fraction.units)) {
    const stage=unit.stages.at(-1);
    for (const row of stage.rows) {
      const original=fraction.problem(unit,row);
      for (const offset of [2,4,6,1]) {
        const retry=fraction.problem(unit,fraction.recoveryRow(row,offset));
        const practice=fraction.problem(unit,fraction.recoveryRow(row,offset===1?7:offset-1));
        assert.notEqual(retry.expression,original.expression);
        assert.notEqual(practice.expression,retry.expression);
        assert.equal(retry.a===0,original.a===0);
        assert.equal(retry.answerUnit,original.answerUnit);
        assert.equal(Boolean(retry.story),Boolean(original.story));
        assert.equal(Boolean(retry.convertText),Boolean(original.convertText));
        if (retry.convertText) {
          const displayed=fraction.parse(retry.convertText);
          assert.equal(displayed[0]*retry.convert[1],displayed[1]*retry.convert[0]);
        }
        const product = retry.divides ? [retry.a*retry.d,retry.b*retry.c] : [retry.a*retry.c,retry.b*retry.d];
        assert.deepEqual(retry.product,product);
        assert.equal(fraction.check(retry,"answer",fraction.reduced(product)),"");
        for (const phase of fraction.practicePhases(practice,"multiplyInstead")) {
          const expected=fraction.targets[phase](practice);
          const value=typeof expected==="string" ? expected : fraction.fraction(expected);
          assert.equal(fraction.check(practice,phase,value),"");
        }
      }
    }
  }
});
