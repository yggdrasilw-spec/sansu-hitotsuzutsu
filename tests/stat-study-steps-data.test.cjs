"use strict";
const {test}=require("node:test"),assert=require("node:assert/strict");
const {stages,example,totals,winner,question,plan,result,actions}=require("../stat-study-steps");
test("each study reconciles all votes and limits the conclusion to its scope",()=>{
 for(const row of [example,...stages.flatMap(s=>s.rows)]){
  const [a,b]=totals(row);
  assert.equal(a+b,row.groups.flat().reduce((x,y)=>x+y,0));
  assert.deepEqual(totals(row,[]),[0,0]);
  assert.equal(winner(row),a===b?-1:Number(b>a));
  assert.ok(result(row).includes(row.scope));
  if(a===b)assert.match(result(row),/同じ/);
  else assert.ok(result(row).includes(row.items[winner(row)]));
  for(const i of [0,1,2,3,4]){
   const x=actions(row,i);
   assert.equal(new Set(x.options).size,3);
   assert.equal(x.options.length,3);
   const expected={0:question(row),1:plan(row),2:"班ごとの 票を 集め、表に 記録する。",3:"項目ごとに 票の 合計を 出して 比べる。",4:result(row)};
   assert.equal(x.options[x.right],expected[i]);
  }
 }
});
test("independent scenarios start at three different points and use new vote records",()=>{
 assert.equal(stages[1].solo,true);
 assert.deepEqual(stages[1].rows.map(q=>q.start),[1,2,3]);
 const rows=[example,...stages.flatMap(s=>s.rows)];
 assert.equal(new Set(rows.map(q=>JSON.stringify(q.groups))).size,7);
});

test("the visible action positions and comparison outcomes balance in each stage",()=>{
 for(const [i,stage] of stages.entries()){
  const counts=[0,0,0];
  for(const q of stage.rows)for(let phase=q.start;phase<5;phase++)counts[actions(q,phase).right]++;
  assert.deepEqual(counts,i===0?[4,4,4]:[3,3,3]);
  assert.deepEqual(stage.rows.map(winner).sort((a,b)=>a-b),[-1,0,1]);
 }
});
