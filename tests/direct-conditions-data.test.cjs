"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const model=require("../direct-conditions");
const {correct,draft}=require("../foundation-operations");
const stage=id=>model.units["g4-"+id].items;
test("a payment covers exactly the stickers bought, including when the held group moves",()=>{
 for(const [i,q] of stage("buy-now").entries()){
  const start=[0,2,0,2,0][i],cost=[24,48,24,90,75][i];
  for(let mask=0;mask<2**(q.own+q.buy);mask++){
   const d=draft(q);
   for(let j=0;j<q.buy+q.own;j++)if(mask&(1<<j))model.act(q,d,"dcprice",String(j));
   const expected=mask===((1<<q.buy)-1)<<start;
   d.answers.amount=String(cost);
   assert.equal(correct(q,d),expected);
   d.answers.amount=String(q.price+q.buy);
   assert.equal(correct(q,d),false);
   if(expected)assert.match(model.advice(q,d),/足せません/);
  }
 }
});
test("every box must be inspected, including unequal boxes with the same sum",()=>{
 const items=stage("every-box");
 assert.equal(items[1].counts.reduce((a,b)=>a+b),items[2].counts.reduce((a,b)=>a+b));
 for(const [i,q] of items.entries()){
  const d=draft(q),answer=["different","same","different","different","same"][i];
  for(const j of q.counts.keys()){
   model.act(q,d,"dcjudge",answer);
   assert.equal(correct(q,d),false);
   model.act(q,d,"dcopen",String(j));
  }
  model.act(q,d,"dcjudge",answer==="same"?"different":"same");
  assert.equal(correct(q,d),false);
  model.act(q,d,"dcjudge",answer);
  assert.equal(correct(q,d),true);
  model.act(q,d,"hint");model.act(q,d,"hint");
  assert.equal(d.curriculum.assisted,true);
 }
});
