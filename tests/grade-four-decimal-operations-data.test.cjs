"use strict";

const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const vm=require("node:vm");
const {test}=require("node:test");
const GradeFourDecimalOperations=require("../grade-four-decimal-operations.js");
const GradeFourDecimals=require("../grade-four-decimals.js");
const {multiply,divide,columnProduct,divisionDigits,unit}=GradeFourDecimalOperations;
const {parseMillis}=GradeFourDecimals;
const modelJS=fs.readFileSync(path.join(__dirname,"../grade-four-decimal-operation-model.js"),"utf8");
const renderer=vm.runInNewContext(modelJS+"\nGradeFourDecimalOperationModel",{GradeFourDecimals,GradeFourDecimalOperations});
const integer=(millis)=>BigInt(millis);

test("all decimal multiplication and division stages produce complete, distinct independent questions",()=>{
  let ordinary=0;
  for(const stage of [...multiply.stages,...divide.stages]){
    const key=i=>JSON.stringify(stage.build(i));
    const codes=[1,2,3].map(key);
    assert.equal(new Set(codes).size,3,stage.title);
    assert.ok(!codes.includes(key(0)),stage.title);
    for(let i=1;i<=3;i++) assert.notEqual(key(i),key(i+3),stage.title);
    for(let seed=0;seed<=9;seed++){
      if(seed>=1&&seed<=3) ordinary++;
      const {steps}=stage.build(seed);
      for(const step of steps){
        if(step.milli) assert.ok(parseMillis(step.answer)!==null,stage.title);
        else if(step.options){
          assert.ok(step.answer>=0&&step.answer<step.options.length,stage.title);
          assert.equal(new Set(step.options).size,step.options.length,stage.title);
        } else if(step.range) assert.ok(step.answer>=step.range.min&&step.answer<=step.range.max,stage.title);
        else assert.ok(Number.isSafeInteger(step.answer)&&step.answer>=0,stage.title);
      }
    }
  }
  assert.equal(ordinary,60);
});

test("decimal scale, product rows, quotients, remainder, and rounding agree with integer arithmetic",()=>{
  for(const course of [multiply,divide])for(const stage of course.stages)for(let seed=0;seed<10;seed++){
    const {model:m,steps}=stage.build(seed);
    const placeUnit=integer(unit(m.p));
    const a=integer(m.a), b=integer(m.b);
    if(course===multiply) {
      assert.equal(parseMillis(steps.at(-1).answer),a*b);
      if(m.mode==="partial"){
        const [ones,tens]=m.parts;
        assert.equal(integer(10*tens+ones)*placeUnit,a*b);
        assert.equal(steps.find(s=>s.kind==="op-tens-shift").answer,1);
      }
      if(m.mode==="dot") assert.ok(a*b<1000n);
      if(m.mode==="tail") assert.equal(a*b%100n,0n);
    } else {
      for(const step of steps.filter(item=>item.kind==="op-column-rest")){
        assert.equal(step.answer,step.column.partial-step.column.q*m.b);
      }
      let expected=(a/(b*placeUnit))*placeUnit;
      const [last,next]=steps.slice(-2);
      if(next.kind==="op-remainder"){
        const quotient=parseMillis(last.answer), rest=parseMillis(next.answer);
        assert.equal(quotient,expected);
        assert.equal(a,quotient*b+rest);
        assert.ok(rest>0n&&rest<b*placeUnit);
      } else {
        if(m.mode==="round") expected=((2n*a+100n*b)/(200n*b))*100n;
        assert.equal(parseMillis(next.answer),expected);
        if(m.mode==="extend") assert.ok(steps.some(s=>s.kind==="op-append-zero"));
        if(m.mode==="small") assert.equal(m.trace.steps[0].q,0);
      }
    }
  }
});

test("column multiplication records the next carry and long division preserves the remainder",()=>{
  for(let value=1;value<=350;value+=7) for(let factor=1;factor<10;factor++){
    const columns=columnProduct(value,factor);
    const recovered=columns.reduce((sum,col)=>sum+col.digit*10**col.i,0)+columns.at(-1).carry*10**columns.length;
    assert.equal(recovered,value*factor);
    for(let i=1;i<columns.length;i++) assert.equal(columns[i].before,columns[i-1].carry);
  }
  for(let a=600;a<4500;a+=37)for(let b=2;b<21;b+=2)for(let p=0;p<=3;p++){
    const trace=divisionDigits(a,b,p);
    const decimalUnit=10**(3-p);
    assert.equal(trace.quotient,Math.floor(a/b/decimalUnit)*decimalUnit);
    const digits=trace.steps.reduce((sum,col)=>sum*10+col.q,0);
    assert.equal(digits*decimalUnit,trace.quotient);
    assert.equal(a,trace.quotient*b+trace.remainder);
    assert.ok(trace.remainder>=0&&trace.remainder<b*decimalUnit);
  }
});

test("untouched operations show no completed answer and support shows concrete groups",()=>{
  const short=multiply.stages[4].build(1);
  const [raw,dot]=short.steps;
  const clean=renderer.render(short.model,{current:raw});
  assert.doesNotMatch(clean,new RegExp('class="g4op-row answer"[^]*>'+raw.answer+'<'));
  const placed=renderer.render(short.model,{current:dot,completed:[raw],guess:2});
  assert.match(placed,/g4op-row answer[^]*op-decimal/);
  const share=divide.stages[0].build(1);
  const [allocation]=share.steps;
  const complete=renderer.render(share.model,{completed:[allocation]});
  assert.equal([...complete.matchAll(/class="filled"/g)].length,share.model.a/100);
  const quotient=divide.stages[3].build(1);
  const first=quotient.steps.find(s=>s.kind==="op-quotient-digit"&&s.column.partial>0);
  assert.match(renderer.render(quotient.model,{current:first,support:true}),/g4op-hint-groups/);
  const story=divide.stages.at(-1).build(1);
  assert.doesNotMatch(renderer.render(story.model,{current:story.steps[0],support:true}),/÷/);
});
