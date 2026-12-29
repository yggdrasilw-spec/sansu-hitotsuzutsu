"use strict";
const {test}=require("node:test"),assert=require("node:assert/strict");
const {stages,example,taken,missing,equation,parse}=require("../parentheses-box");

test("the total taken and the missing part are always distinct and satisfy the story",()=>{
 for(const q of [example,...stages.flatMap(s=>s.rows)]){
  assert.ok(q.total>q.left && q.left>0 && q.known>0);
  const m=missing(q);
  assert.ok(m>0 && m<taken(q));
  assert.equal(q.total-(q.known+m),q.left);
  assert.ok(equation(q).includes(q.first?"□ ＋ "+q.known:q.known+" ＋ □"));
  assert.ok(!equation(q,m).includes("□"));
 }
});
test("each stage moves the box between the two parts and reserves unused independent examples",()=>{
 for(const s of stages)assert.equal(new Set(s.rows.map(q=>q.first)).size,2);
 const signature=q=>[q.total,q.left,q.known].join(",");
 assert.equal(new Set([example,...stages.flatMap(s=>s.rows)].map(signature)).size,7);
 assert.equal(stages[1].solo,true);
 for(const [inValue,out] of [["６",6],[" 6 ",6],["6.5",null],["-6",null],["",null]])assert.equal(parse(inValue),out);
});
