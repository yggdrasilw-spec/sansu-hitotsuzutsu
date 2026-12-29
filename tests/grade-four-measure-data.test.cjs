"use strict";

const assert=require("node:assert/strict");
const {test}=require("node:test");
const angles=require("../grade-four-angle.js");
const round=require("../grade-four-rounding.js");

test("angle tasks have legal rays, a reachable drawing angle and one correct scale direction",()=>{
  for(const stage of angles.stages) for(let n=0;n<10;n++){
    const {model,steps}=stage.build(n);
    if(model.kind==="angle-compare"){
      const [a,b]=model.values;
      assert.equal(steps[0].answer,a===b?2:a>b?0:1);
      continue;
    }
    if(model.kind==="angle-triangle"){
      assert.ok(model.a+model.b<180);
      assert.deepEqual(steps.map(step=>step.answer),[model.a,model.b]);
      continue;
    }
    assert.ok(model.angle>=0 && model.angle<=(model.full?360:180));
    assert.ok(model.dir===1 ? model.base===0 : model.base===180);
    for(const step of steps) {
      if(step.kind==="center") assert.equal(step.answer,model.center);
      if(step.kind==="base" || step.kind==="zero") assert.equal(step.answer,model.base/180);
      if(step.kind==="read") assert.equal(step.answer,model.angle);
      if(step.range) {
        assert.equal(step.answer,model.angle);
        assert.ok(step.answer<=step.range.max);
      }
      if(step.kind==="opposite") assert.equal(step.options[step.answer],"ウ");
      if(step.kind==="combine") assert.equal(model.angle,model.subtract ?
        Math.abs(model.rulers[0]-model.rulers[1]) : model.rulers[0]+model.rulers[1]);
    }
  }
});

test("rounding agrees with nearest-distance, upward and downward behavior on every integer",()=>{
  for(const u of [10,100,1000,10000]) for(let n=0;n<40000;n++){
    const low=n-n%u,high=low+u;
    assert.equal(round.rounding(n,u),n-low<high-n ? low : high);
    assert.equal(round.rounding(n,u,"floor"),low);
    assert.equal(round.rounding(n,u,"ceil"),n===low?low:high);
    const rounded=round.rounding(n,u);
    const [left,right]=round.between(rounded,u);
    assert.ok(n>=left && n<right);
    if(left>=0) assert.equal(round.rounding(left,u),rounded);
    assert.equal(round.rounding(right,u),rounded+u);
  }
});

test("rounding banks isolate place, cutoff, endpoints and pre-rounded calculations",()=>{
  for(const stage of round.stages) for(let n=0;n<10;n++){
    const {model,steps}=stage.build(n);
    for(const step of steps){
      if(step.kind==="locate") assert.equal(step.answer,model.value-model.start);
      if(step.kind==="digit"){
        const digits=String(model.n);
        assert.equal(step.answer,digits.length-1-Math.log10(model.u/10));
        assert.match(step.options[step.answer],new RegExp("^"+round.digit(model.n,model.u/10)));
      }
      if(step.kind==="round") {
        const value=model.value??model.n;
        const mode=step.prompt.includes("切りすて")?"floor":step.prompt.includes("切り上げ")?"ceil":"near";
        assert.equal(step.answer,round.rounding(value,model.u,mode));
      }
      if(step.kind==="endpoint" && model.kind==="round-range"){
        assert.equal(step.answer,Number(round.rounding(model.target,model.u)!==model.result));
      }
      if(model.kind==="round-range" && (step.kind==="lower" || step.kind==="upper")){
        assert.equal(step.answer,model.result+(step.kind==="lower"?-1:1)*model.u/2);
      }
      if(step.kind==="total"){
        if(model.prices) {
          assert.ok(step.answer>=model.prices.reduce((a,b)=>a+b,0));
          assert.equal(step.answer,model.prices.reduce((a,b)=>a+Math.ceil(b/model.u)*model.u,0));
        }else{
          const a=round.rounding(model.a,model.u),b=round.rounding(model.b,model.u);
          assert.equal(step.answer,{"＋":a+b,"−":a-b,"×":a*b,"÷":Math.floor(a/b)}[model.symbol]);
        }
      }
    }
  }
});

test("product bounds scale both endpoints and keep the upper endpoint open",()=>{
  const [guided,solo] = round.stages.slice(-2);
  const contexts = [guided.example(0), ...[1,2,3,4,5,6].flatMap(seed=>[guided.build(seed),solo.build(seed)])];
  const triples = contexts.map(({model})=>[model.low,model.high,model.factor]);
  assert.equal(new Set(triples.map(triple=>JSON.stringify(triple))).size,13);
  for(const {model:{low,high,factor},steps} of contexts){
    assert.ok(high>low && factor>=2);
    assert.equal(steps[0].answer,low*factor);
    assert.equal(steps[1].answer,high*factor);
    assert.equal(steps[2].options[steps[2].answer],"下の はしだけ");
  }
});
