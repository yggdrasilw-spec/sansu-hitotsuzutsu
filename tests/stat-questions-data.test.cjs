"use strict";
const {test}=require("node:test"),assert=require("node:assert/strict");
const {stages,example,options,relates,maximum,explanation,why}=require("../stat-questions");
test("tables support only questions with a matching scope, period and quantity",()=>{
 for(const q of [example,...stages.flatMap(s=>s.rows)]){
  const [name,n]=maximum(q);
  assert.equal(n,Math.max(...q.records.map(r=>r[1])));
  assert.ok(explanation(q).includes(name+"」の "+n+q.unit));
  for(const text of [q.scope,q.period,q.measure])assert.ok(relates(q).includes(text));
  const question=options(q,0);
  const evidence=options(q,1);
  assert.equal(question.choices[question.right],relates(q));
  assert.equal(evidence.choices[evidence.right],q.missing.action);
  assert.equal(new Set(evidence.choices).size,3);
  assert.equal(new Set(question.choices).size,3);
  if(q.missing.kind==="scope")assert.notEqual(q.scope,q.missing.scope);
  if(q.missing.kind==="period")assert.notEqual(q.period,q.missing.period);
  if(q.missing.kind==="measure")assert.match(why(q),/理由を 一つに 決められるとは 限りません/);
 }
});
test("supported and independent stages cover scope, period and quantity with balanced choices",()=>{
 for(const stage of stages){
  assert.deepEqual(stage.rows.map(q=>q.missing.kind).sort(),["measure","period","scope"]);
  for(const step of [0,1])assert.deepEqual(stage.rows.map(q=>options(q,step).right).sort(),[0,1,2]);
 }
 assert.equal(stages[1].solo,true);
 assert.equal(new Set(stages.flatMap(s=>s.rows).map(q=>q.measure+q.period+q.scope)).size,6);
});
