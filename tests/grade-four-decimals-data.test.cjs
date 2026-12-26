"use strict";

const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const vm=require("node:vm");
const {test}=require("node:test");
const GradeFourDecimals=require("../grade-four-decimals.js");
const {place,arithmetic,ledger,mill,parseMillis}=GradeFourDecimals;
const renderer=fs.readFileSync(path.join(__dirname,"../grade-four-decimal-model.js"),"utf8");
const modelView=vm.runInNewContext(renderer+"\nGradeFourDecimalModel",{GradeFourDecimals});

test("decimal entry is exact to thousandths and keeps interior zeros",()=>{
  for(const [spelling,expected] of [["０．０７０",70n],[".003",3n],["3.0050",3005n],["2.40",2400n],["0",0n],["0.000000",0n]]){
    assert.equal(parseMillis(spelling),expected);
  }
  for(const bad of ["0.0001","1.0.3","0,03","3.","−1","  ","2 4"]) assert.equal(parseMillis(bad),null);
  assert.notEqual(parseMillis("2.4"),parseMillis("2.04"));
  for(let n=0;n<15000;n+=37) assert.equal(parseMillis(mill(n)),BigInt(n));
});

test("ordinary, demonstration and follow-up decimal problems are solvable and first problems are new",()=>{
  let ordinary=0;
  for(const stage of [...place.stages,...arithmetic.stages]){
    const problem=i=>stage.build(i);
    const code=i=>JSON.stringify(problem(i));
    const ordinaryCodes=[1,2,3].map(code);
    assert.equal(new Set(ordinaryCodes).size,3,stage.title);
    assert.ok(!ordinaryCodes.includes(code(0)),stage.title);
    for(const seed of [1,2,3]) assert.notEqual(code(seed),code(seed+3),stage.title);
    for(let seed=0;seed<10;seed++){
      const {model,steps}=problem(seed);
      if(seed>=1&&seed<=3) ordinary++;
      for(const step of steps){
        if(step.milli) assert.ok(parseMillis(step.answer)!==null,stage.title);
        else if(step.options){
          assert.ok(step.answer>=0&&step.answer<step.options.length,stage.title);
          assert.equal(new Set(step.options).size,step.options.length);
        } else if(step.range) {
          assert.ok(step.answer>=step.range.min&&step.answer<=step.range.max);
        } else assert.ok(Number.isSafeInteger(step.answer)&&step.answer>=0);
      }
      if(model.kind==="g4dec-calc"){
        assert.equal(parseMillis(steps.at(-1).answer),BigInt(model.subtract?model.a-model.b:model.a+model.b));
      } else if(model.kind==="g4dec-partition"){
        assert.equal(parseMillis(steps.at(-1).answer),BigInt(model.previous*model.n/10));
      } else if(model.kind==="g4dec-line"){
        assert.equal(parseMillis(steps[0].answer),BigInt(model.interval));
        assert.equal(parseMillis(steps[1].answer),BigInt(model.start+model.i*model.interval));
      } else if(model.kind==="g4dec-strategy"){
        assert.equal((model.a+model.b)%1000,0);
        assert.notEqual((model.a+model.d)%1000,0);
        assert.notEqual((model.b+model.d)%1000,0);
        assert.equal(parseMillis(steps.at(-1).answer),BigInt(model.a+model.b+model.d));
      }
    }
  }
  assert.equal(ordinary,63);
});

test("right-to-left column digits match integer arithmetic and zero-chain borrow conserves quantity",()=>{
  for(const [precision,step] of [[1,100],[2,10],[3,1]]){
    for(let a=0;a<120;a+=7) for(let b=0;b<92;b+=9){
      for(const subtract of [false,true]){
        if(subtract&&a<b) continue;
        const trace=ledger(a*step,b*step,subtract,precision);
        const actual=trace.results.reduce((sum,n,i)=>sum+n*10**i,0)*step;
        assert.equal(actual,(subtract?a-b:a+b)*step);
      }
    }
  }
  const wave=ledger(4000,1297,true,3);
  assert.deepEqual(wave.events.filter(e=>e.type==="borrow").map(e=>[e.from,e.to]),[[3,2],[2,1],[1,0]]);
  for(const event of wave.events.filter(e=>e.type==="borrow")){
    assert.equal(event.marks.reduce((sum,n,i)=>sum+n*10**i,0),4000);
  }
  assert.equal(wave.total,2703);
  assert.throws(()=>ledger(100,199,true,3),RangeError);
});

test("a hidden place and an unchosen operation do not expose the answer",()=>{
  const placeProblem=place.stages[3].build(1);
  const unconfirmed=modelView.render(placeProblem.model,{current:placeProblem.steps[0]});
  assert.match(unconfirmed,/なし/);
  assert.doesNotMatch(unconfirmed,new RegExp(">"+placeProblem.steps.at(-1).answer+"<"));
  const story=arithmetic.stages.at(-1).build(1);
  assert.doesNotMatch(modelView.render(story.model,{current:story.steps[0],support:true}),/g4dec-board|[−＋]/);
  const borrow=arithmetic.stages[5].build(1);
  assert.match(modelView.render(borrow.model,{current:borrow.steps[0]}),/decimal-boundary/);
  assert.match(modelView.render(borrow.model,{current:borrow.steps[1],completed:[borrow.steps[0]]}),/<small>0<\/small><b>10<\/b>/);
});

test("a carry into a new integer place appears in the calculation board",()=>{
  const {model,steps}=arithmetic.stages[6].build(1);
  assert.equal(model.workings.total,10400);
  const tens=steps.find(step=>step.event?.type==="digit"&&step.event.column===3);
  assert.equal(tens?.answer,1);
  const rendered=modelView.render(model,{completed:steps,solved:true});
  const result=rendered.match(/<div class="g4dec-row result">(.*?)<\/div>/)[1];
  assert.deepEqual([...result.matchAll(/<span[^>]*>(.*?)<\/span>/g)].map(hit=>hit[1]),["1","0","4","0"]);
});
