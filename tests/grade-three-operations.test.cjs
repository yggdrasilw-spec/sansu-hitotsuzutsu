"use strict";
const assert=require("node:assert/strict");
const {test}=require("node:test");
const fs=require("node:fs");
const vm=require("node:vm");
const {stages}=require("../grade-three-operations.js");
const {exerciseSteps,appUrl,dbUrl}=require("../db-links.js");
const read=()=>fs.readFileSync(require.resolve("../grade-three-operation-model.js"),"utf8");
const render=vm.runInNewContext(read()+"\nGradeThreeOperationModel.render");
const choice=step=>step.options[step.answer];

test("all four stages have distinct assessed, recovery, and hint scenarios and registered returns",()=>{
  for(const [i,stage] of stages.entries()){
    const route="grade-three-operations/"+(i+1);
    assert.deepEqual(exerciseSteps.find(([id])=>id===route),[route,stage.title,...stage.topics]);
    const topic=stage.topics[0];
    assert.equal(new URL(appUrl(route,topic)).hash,"#"+route);
    assert.equal(new URL(dbUrl(route,topic)).searchParams.get("topic"),topic);
    const scenarios=Array.from({length:10},(_,seed)=>stage.build(seed));
    assert.equal(new Set(scenarios.map(q=>JSON.stringify(q.model))).size,10);
    for(const [index,q] of scenarios.entries()){
      assert.ok(render(q.model,{current:q.steps[0]}).includes('class="g3-ops"'),stage.title);
      for(const step of q.steps){
        assert.ok(step.clue&&step.why);
        if(step.options){
          assert.ok(choice(step),step.kind+" seed "+index);
          assert.equal(new Set(step.options).size,step.options.length);
        }
      }
    }
  }
});

test("undo restores the later change first, with opposite operations and independently checked intermediate amounts",()=>{
  for(let seed=0;seed<10;seed++){
    const {model,steps}=stages[0].build(seed);
    const start=model.end-model.deltas[1]-model.deltas[0];
    assert.equal(choice(steps[0]),"あとの 矢印");
    assert.equal(steps[2].answer,start+model.deltas[0]);
    assert.equal(steps[4].answer,start);
    for(const [index,delta] of [[1,model.deltas[1]],[3,model.deltas[0]]]){
      assert.match(choice(steps[index]),new RegExp((delta>0?"−":"＋")+" "+Math.abs(delta)+"$"));
    }
    assert.doesNotMatch(render(model,{current:steps[0]}),new RegExp("途中<br>"+steps[2].answer));
  }
});

test("increase and decrease arrows build the corresponding signed expression",()=>{
  assert.equal(new Set(Array.from({length:10},(_,i)=>stages[1].build(i).steps[0].answer)).size,2);
  for(let seed=0;seed<10;seed++){
    const {model,steps}=stages[1].build(seed);
    assert.equal(choice(steps[0]),model.end>model.start?"＋":"−");
    assert.equal(steps[1].answer,Math.abs(model.end-model.start));
    assert.equal(steps[2].answer,model.end);
    const base=render(model,{current:steps[0]});
    const selected=render(model,{current:steps[0],guess:steps[0].answer});
    assert.notEqual(base,selected);
    assert.match(base,/式　\d+ □ □ ＝ □/);
  }
});

test("metric stages rotate three different pairs and cover each direction across work and retry",()=>{
  const lengths={m:1000,cm:10,mm:1};
  const pairDirections=new Set();
  for(let seed=1;seed<=6;seed++){
    const {model,steps}=stages[2].build(seed);
    assert.equal(new Set(model.tasks.map(({from,to})=>[from,to].sort().join("/"))).size,3);
    for(const [i,{given,from,to}] of model.tasks.entries()){
      pairDirections.add(from+">"+to);
      assert.equal(steps[2*i+1].answer,given*lengths[from]/lengths[to]);
      const scale=Math.max(lengths[from],lengths[to])/Math.min(lengths[from],lengths[to]);
      assert.equal(choice(steps[2*i]),(lengths[from]>lengths[to]?"× ":"÷ ")+scale);
    }
    assert.doesNotMatch(render(model,{current:steps[0]}),/1000 mm/);
    assert.match(render(model,{current:steps[0],support:true}),/1 m ＝ 100 cm ＝ 1000 mm/);
  }
  assert.equal(pairDirections.size,6);
});

test("adjacent tens yield strict bounds on the product, and moving the slider changes its graph",()=>{
  for(let seed=0;seed<10;seed++){
    const {model,steps}=stages[3].build(seed);
    assert.equal(steps[0].answer,Math.floor(model.value/10)*10);
    assert.equal(steps[1].answer,Math.ceil(model.value/10)*10);
    assert.equal(steps[2].answer,steps[0].answer*model.factor);
    assert.equal(steps[3].answer,steps[1].answer*model.factor);
    assert.ok(steps[2].answer<model.value*model.factor && model.value*model.factor<steps[3].answer);
    assert.notEqual(render(model,{current:steps[0]}),render(model,{current:steps[0],guess:steps[0].answer}));
  }
});
