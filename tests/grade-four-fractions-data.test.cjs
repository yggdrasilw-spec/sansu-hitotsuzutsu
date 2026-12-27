"use strict";

const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const vm=require("node:vm");
const {test}=require("node:test");
const GradeFourFractions=require("../grade-four-fractions.js");
const {meaning,arithmetic,read,form}=GradeFourFractions;
const src=fs.readFileSync(path.join(__dirname,"../grade-four-fraction-model.js"),"utf8");
const view=vm.runInNewContext(src+"\nGradeFourFractionModel",{GradeFourFractions});

test("fraction keyboard accepts fullwidth, mixed, improper, reduced and whole work",()=>{
  assert.deepEqual(read("２  ２／３"),[8,3]);
  assert.deepEqual(read(" ４ ⁄ ６ "),[4,6]);
  assert.deepEqual(read("０"),[0,1]);
  for(const bad of ["3/0","1 4/4","1.5","2 + 1/2","2/3/4",""])assert.equal(read(bad),null);
  for(let b=2;b<=10;b++)for(let n=0;n<=50;n++){
    const [p,q]=read(form(n,b));
    assert.equal(p*b,n*q);
  }
});

test("ordinary 57 questions differ from guides and recovery questions",()=>{
  const courses=[...meaning.stages,...arithmetic.stages];
  assert.equal(courses.length,19);
  for(const stage of courses){
    const hash=s=>JSON.stringify(stage.build(s));
    const first=[1,2,3].map(hash);
    assert.equal(new Set(first).size,3,stage.title);
    assert.ok(!first.includes(hash(0)),stage.title);
    for(let s=1;s<=3;s++)assert.notEqual(hash(s),hash(s+3),stage.title);
    for(let s=0;s<=9;s++)for(const step of stage.build(s).steps){
      if(step.options)assert.ok(step.options[step.answer]);
      if(step.range)assert.ok(step.answer>=0&&step.answer<=step.range.max);
      if(step.fraction){
        const [a,b]=read(step.answer), [n,d]=step.fraction;
        assert.equal(a*d,n*b);
      }
    }
  }
});

test("same denominator and conserved whole exchange are exact for all phases",()=>{
  for(const stage of arithmetic.stages)for(let s=0;s<10;s++){
    const {model:m,steps}=stage.build(s);
    const {a,h,b}=m;
    const value=m.subtract?a-h:a+h;
    assert.ok(value>=0);
    assert.deepEqual(steps.at(-1).fraction,[value,b]);
    const exchange=steps.find(x=>x.kind==="fr-carry"||x.kind==="fr-borrow");
    if(exchange){
      assert.equal(exchange.answer,b);
      assert.equal(m.subtract?a%b<h%b:a%b+h%b>=b,true);
      assert.equal(steps.find(x=>x.kind==="fr-rest").answer,value%b);
    }
    if(m.mode==="whole-sub")assert.equal(a%b,0);
    if(m.mode==="exact-whole")assert.equal(value%b,0);
  }
  for(let s=0;s<10;s++){
    const {model:m,steps}=meaning.stages[8].build(s);
    const diff=m.n*m.q-m.other*m.b;
    assert.equal(steps[0].answer,diff>0?0:diff<0?1:2);
  }
});

test("calculation leaves the answer unmarked until solved and only H2 gives a comparison diagram",()=>{
  const {model,steps}=arithmetic.stages.at(-1).build(1);
  assert.doesNotMatch(view.render(model,{current:steps[0],support:true}),/g4fr-strip| − /);
  const trial=meaning.stages[8].build(1);
  assert.doesNotMatch(view.render(trial.model,{current:trial.steps[0]}),/g4fr-strip/);
  assert.match(view.render(trial.model,{current:trial.steps[0],support:true}),/g4fr-strip/);
  const line=meaning.stages[4].build(1);
  assert.match(view.render(line.model,{current:line.steps[0],guess:line.steps[0].answer}),/<circle/);
});
