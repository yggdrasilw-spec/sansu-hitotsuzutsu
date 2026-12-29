"use strict";
const {test}=require("node:test"),assert=require("node:assert/strict");
const {stages,examples,formulas,sum,matches,parse}=require("../subtraction-check");
test("addition of the removed amount verifies correct and incorrect subtraction results",()=>{
 for(const q of [...examples,...stages.flatMap(s=>s.rows)]){
  assert.equal(sum(q),q.given+q.taken);
  assert.equal(matches(q),q.given===q.whole-q.taken);
  const choices=formulas(q);
  assert.equal(choices[q.slot],q.given+" ＋ "+q.taken);
  assert.equal(new Set(choices).size,3);
  assert.ok(q.given>q.taken && q.given<q.whole);
 }
 assert.deepEqual(examples.map(matches),[true,false]);
});
test("both verdicts appear independently with distinct numbers and selectable expression positions",()=>{
 for(const s of stages){
  assert.equal(new Set(s.rows.map(matches)).size,2);
  assert.equal(new Set(s.rows.map(q=>q.slot)).size,3);
 }
 assert.equal(stages[1].solo,true);
 assert.equal(new Set(stages.flatMap(s=>s.rows.map(q=>q.whole))).size,6);
 assert.equal(parse(" ４４ "),44);
 assert.equal(parse("44.5"),null);
});
