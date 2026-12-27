"use strict";

const test=require("node:test");
const assert=require("node:assert/strict");
const letters=require("../grade6-letters-data.js");
const review=require("../review-six.js");
const registry=require("../db-links.js");
const stages=letters.units["letter-expressions"].stages;

test("every letter exercise supports the intended arithmetic and one choice with the intended meaning",()=>{
  for(const stage of stages)for(const q of stage.rows){
    const oracle=n=>q.kind==="groups"?q.k*n+q.b:q.kind==="remaining"?q.b-n:q.kind==="share"?n/q.k:n+q.b;
    for(const [i,n] of q.values.entries()){
      assert.equal(letters.valueAt(q,n),oracle(n));
      const key=i?"letterNextValue":"letterValue";
      assert.equal(letters.check(q,key,String(oracle(n))),"");
      assert.notEqual(letters.check(q,key,String(oracle(q.values[1-i]))),"");
    }
    for(const key of q.phases){
      const expected=letters.targets[key](q);
      assert.equal(letters.check(q,key,expected),"",q.name+" "+key);
      const choices=letters.options(q,key);
      if(choices)assert.equal(choices.filter(([id])=>id===expected).length,1);
    }
    assert.equal(letters.check(q,"letterExpression",letters.expression(q)),"");
    assert.equal(letters.check(q,"letterExpression",letters.alternate(q)),"");
    assert.equal(letters.check(q,"letterExpression",letters.wrong(q)),"letterExpression");
  }
});

test("equivalent expression normalization respects the variable, order, grouping and syntax",()=>{
  const q=stages[0].rows[0];
  for(const input of ["３×ｘ＋２","2+3x","x*3+2","(2+6x)/2+1","x+x+x+2"]){
    assert.equal(letters.check(q,"letterExpression",input),"",input);
  }
  for(const input of ["(3x+2","3*x+2;alert(1)","x/0","x*x+2","3y+2","3x+2=","3x + <b>2</b>"]){
    assert.equal(letters.check(q,"letterExpression",input),"letterFormat",input);
  }
  assert.equal(letters.check(q,"letterExpression","8"),"letterMissing");
  assert.equal(letters.check(q,"letterExpression","3(x+2)"),"letterExpression");
  assert.equal(letters.check(stages[0].rows[2],"letterExpression","5+2a"),"");
});

test("review covers 13 distinct taught units and each link reuses valid existing stages",()=>{
  assert.equal(review.skills.length,13);
  assert.equal(new Set(review.skills.map(item=>item.id)).size,13);
  const allowed=new Set(registry.exerciseSteps.map(row=>row[0]));
  for(const skill of review.skills){
    const unit=registry.exerciseSteps.filter(row=>row[0].startsWith(skill.id+"/"));
    assert.equal(unit.length,skill.check);
    for(const s of [skill.check,skill.practice,...Object.values(skill.issues)]){
      assert.ok(allowed.has(skill.id+"/"+s),skill.id+"/"+s);
      assert.equal(review.returnSkill(skill.id,skill.id+"/"+s),skill);
    }
    assert.equal(review.returnSkill(skill.id,"unrelated/1"),null);
  }
  assert.equal(registry.exerciseSteps.some(row=>row[0]===review.entry),false);
  const topics=registry.steps.find(row=>row[0]===review.entry).slice(2);
  const expected=new Set(registry.exerciseSteps.filter(([route])=>review.skills.some(skill=>route.startsWith(skill.id+"/"))).flatMap(row=>row.slice(2)));
  for(const id of Object.keys(review.extras)) expected.add(id);
  assert.deepEqual(new Set(topics),expected);
  assert.ok(topics.every(topic=>review.linkedSkills(topic,registry.steps).length));
  assert.ok(review.linkedSkills("tb-f6-frac-mul-meaning",registry.steps).length>1);
});

test("review preserves independent, retried and supported evidence and uses a specific recovery route",()=>{
  const variables=review.skills.find(item=>item.id==="letter-expressions");
  const mixed={results:[{type:"independent"},{type:"retry",misses:[{phase:"letterExpression",issue:"letterMissing"}]},
    {outcome:"assisted",misses:[]},{outcome:"independent"},{type:"__proto__"}]};
  const result=review.summarize(variables,mixed);
  assert.deepEqual(result.counts,{independent:2,retried:1,assisted:1});
  assert.equal(result.practice,3);
  assert.equal(result.hasDifficulty,true);
  assert.equal(review.summarize(variables,{...mixed,misses:[{phase:"letterNextValue",issue:"letterOtherCard"}]}).practice,2);
  assert.equal(review.summarize(variables,{misses:[{phase:"letterRole"}]}).started,true);
  assert.deepEqual(review.summarize(variables,null).counts,{independent:0,retried:0,assisted:0});
  assert.equal(review.summarize(variables,{results:"broken"}).seen,0);
});

test("independent letter items use new affine models and value pairs",()=>{
  const key=q=>JSON.stringify([letters.tuple(q),q.values]);
  const trained=new Set(stages.slice(0,-1).flatMap(stage=>stage.rows.map(key)));
  const fresh=stages.at(-1);
  assert.equal(fresh.solo,true);
  assert.equal(fresh.rows.length,6);
  assert.equal(new Set(fresh.rows.map(key)).size,6);
  assert.ok(fresh.rows.every(q=>!trained.has(key(q))));
});

test("review recommends the initial misconception and distinguishes fresh, repeated and legacy circle checks",()=>{
  const item=review.skills.find(skill=>skill.id==="circle-area");
  const status=review.summarize(item,{results:[
    {type:"supported",retryIndependent:true},
    {type:"supported",retryIndependent:true,visits:["new prompt"]},
    {type:"supported",reviewIndependent:true,firstIssue:"perimeter",firstAttempt:{phase:"area"},visits:["seen prompt"]},
  ]});
  assert.deepEqual(status.counts,{independent:0,retried:0,assisted:3});
  assert.equal(status.practice,3);
  assert.deepEqual([status.freshChecks,status.reviewChecks,status.unknownChecks],[1,1,1]);
  const pending=review.summarize(item,{results:[],recovery:{firstIssue:"subtract"}});
  assert.equal(pending.practice,6);
  assert.equal(pending.started,true);
});
