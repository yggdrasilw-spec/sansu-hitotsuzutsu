"use strict";

const test=require("node:test");
const assert=require("node:assert/strict");
const course=require("../grade-four-concept-bridges.js");
const registry=require("../db-links.js");

test("all practice stages use fresh situations for first work, retry and examples",()=>{
  for(const stage of course.stages){
    const seen=new Set();
    for(const seed of [0,1,2,3,4,5,6,8,9]){
      const {model,steps}=stage.build(seed);
      const key=JSON.stringify(model);
      assert.ok(!seen.has(key),stage.title+" seed "+seed);
      seen.add(key);
      for(const step of steps){
        assert.ok(step.prompt && step.clue && step.why);
        if(step.options){
          assert.equal(new Set(step.options).size,step.options.length);
          assert.ok(step.options[step.answer]);
        }
        if(step.range){
          assert.ok(step.answer>=step.range.min && step.answer<=step.range.max);
          assert.notEqual(step.range.initial,step.answer);
        }
      }
    }
  }
});

test("area stays one row times the number of rows when the rectangle grows",()=>{
  for(let seed=0;seed<=9;seed++){
    const {model,steps}=course.stages[0].build(seed);
    assert.ok(model.after>model.before);
    assert.equal(steps[0].answer,model.after);
    assert.equal(steps[3].answer,model.width*model.after);
  }
});

test("both labels refer to fixed amounts and repeated bags add repeated amounts",()=>{
  for(let seed=0;seed<=9;seed++){
    const {model,steps}=course.stages[1].build(seed);
    assert.notEqual(model.circle,model.triangle);
    assert.equal(steps[1].options[steps[1].answer],model.names.join(" ＋ "));
    const counts=model.names.reduce((n,label)=>n+(label==="○"?1:0),0);
    assert.equal(steps[0].answer,counts);
    assert.equal(steps[2].answer,counts*model.circle+model.triangle);
  }
});

test("checking a quotient uses the inverse, and decides revision from both totals",()=>{
  for(let seed=0;seed<=9;seed++){
    const {model,steps}=course.stages[2].build(seed);
    assert.equal(model.total/model.group,steps[4].answer);
    const estimate=parseInt(steps[0].options[steps[0].answer],10);
    assert.ok(Math.abs(estimate*model.group-model.total)<=model.group*5);
    assert.equal(steps[1].options[steps[1].answer],model.proposed+" × "+model.group);
    assert.equal(steps[2].answer,model.proposed*model.group);
    assert.equal(steps[3].options[steps[3].answer],steps[2].answer===model.total?"このままで よい":"答えを 直す");
  }
});

test("the eight canonical DB topics have an exact intended practice route",()=>{
  const expected={
    "change-patterns/2":["tb-m-covariation"],
    "area-measure/3":["tb-x4-formula"],
    "calculation-rules/6":["tb-x-all-model"],
    "concept-bridges/1":["tb-x4-formula-generalize","tb-x-all-communicate"],
    "concept-bridges/2":["tb-x4-symbol-expression"],
    "concept-bridges/3":["tb-m-reasonableness","tb-x-all-reflect"],
  };
  for(const [route,topics] of Object.entries(expected)){
    const row=registry.exerciseSteps.find(([id])=>id===route);
    assert.ok(row,route);
    for(const topic of topics){
      assert.ok(row.includes(topic),topic);
      assert.equal(new URL(registry.dbUrl(route,topic)).searchParams.get("topic"),topic);
      assert.equal(new URL(registry.appUrl(route,topic)).hash,"#"+route);
    }
  }
});

test("builds a sequence of two symbols and an operator, substitutes each value and solves new cases",()=>{
  const guided=course.stages[3],solo=course.stages[4];
  const prior=new Set(Array.from({length:10},(_,i)=>guided.build(i).model.values.join("/")));
  const cases=[1,2,3,4,5,6].map(seed=>solo.build(seed));
  assert.ok(solo.solo);
  for(const {model,steps} of cases){
    const chosen=steps.slice(0,3).map(step=>step.options[step.answer]);
    const [a,b]=model.values;
    const expected={"＋":a+b,"−":a-b,"×":a*b};
    assert.deepEqual([chosen[0],chosen[2]],model.marks);
    assert.equal(new Set(steps[1].options).size,5);
    assert.deepEqual(steps.slice(3,5).map(step=>step.answer),[a,b]);
    assert.equal(steps.at(-1).answer,expected[chosen[1]]);
    assert.ok(!prior.has(model.values.join("/")));
  }
  assert.deepEqual(new Set(cases.map(({steps})=>steps[1].options[steps[1].answer])),new Set(["＋","−","×"]));
});
