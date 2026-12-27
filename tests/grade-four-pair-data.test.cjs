"use strict";
const assert=require("node:assert/strict");
const {test}=require("node:test");
const multiples=require("../grade-four-multiples.js");
const calculation=require("../grade-four-calculation.js");

test("the base, comparison and rate relations are consistent in every authored bank",()=>{
  for (const stage of multiples.stages) for(let n=0;n<10;n++){
    const {model,steps}=stage.build(n);
    const m=model;
    if(m.kind==="multiply-bars"){
      assert.equal(m.base*m.rate,m.large);
      assert.ok(m.base>0 && m.rate>=1);
      assert.equal(m.names.length,2);
      let basis=1-m.order;
      for (const step of steps) {
        if(step.kind==="basis"){
          assert.equal(step.answer,basis);
          if(m.reverse) basis=m.order;
        }
        if(step.kind==="factor")assert.equal(step.answer,m.large/m.base);
        if(step.kind==="base")assert.equal(step.answer,m.large/m.rate);
        if(step.kind==="product")assert.equal(step.answer,m.base*m.rate);
        if(step.kind==="difference")assert.equal(step.answer,m.large-m.base);
        if(step.kind==="amount"){
          assert.equal(step.answer,m.rate);
          assert.ok(step.answer<=step.range.max);
        }
      }
    } else if(m.kind==="multiply-growth"){
      const ratios=m.pairs.map(pair=>pair.compared/pair.base);
      assert.deepEqual(steps.filter(step=>/^growth-[01]$/.test(step.kind)).map(step=>step.answer),ratios);
      assert.equal(steps.at(-1).answer,ratios[0]===ratios[1]?2:ratios[0]>ratios[1]?0:1);
      assert.equal(steps.length,stage.solo?3:4);
      if(!stage.solo) assert.equal(steps[0].answer,ratios[0]*10);
    } else if(m.kind==="multiply-decimal"){
      const comparison=m.amounts[1-m.basis];
      assert.equal(m.amounts[m.basis],m.base);
      assert.equal(comparison*10,m.base*m.tenths);
      assert.equal(steps.at(-1).answer,comparison/m.base);
      assert.equal(steps.at(-1).decimal,true);
      if(stage.solo) assert.equal(steps.length,1);
      else {
        assert.equal(steps[0].answer,m.basis);
        assert.equal(steps[1].answer,m.tenths);
        assert.ok(m.tenths>steps[1].range.initial && m.tenths<steps[1].range.max);
      }
    } else if(m.kind==="multiply-pairs"){
      const a=(m.left+m.difference)/m.left,b=(m.right+m.difference)/m.right;
      assert.equal(steps[0].answer,a===b?2:a>b?0:1);
    } else {
      assert.equal(steps[0].answer,m.a*m.b);
      assert.equal(steps[1].answer,m.b*m.c);
    }
  }
});

function independent(text){
  const tokens=text.match(/\d+(?:\.\d+)?|[（）＋−×÷]/g);
  let i=0;
  function factor(){
    const raw=tokens[i++];
    if(raw!=="（")return Number(raw);
    const result=sum();
    assert.equal(tokens[i++],"）");
    return result;
  }
  function term(){
    let n=factor();
    while(["×","÷"].includes(tokens[i])){
      const op=tokens[i++],value=factor();
      n=op==="×"?n*value:n/value;
    }
    return n;
  }
  function sum(){
    let n=term();
    while(["＋","−"].includes(tokens[i])){
      const op=tokens[i++],value=term();
      n=op==="＋"?n+value:n-value;
    }
    return n;
  }
  const result=sum();
  assert.equal(i,tokens.length);
  return Math.round(result*1e8)/1e8;
}

test("all expression reductions obey parentheses, precedence and same-rank left association",()=>{
  for(const stage of calculation.stages) for(let n=0;n<10;n++){
    const {model:m,steps}=stage.build(n);
    if(m.kind!=="calc-order")continue;
    for(const round of m.states){
      assert.equal(independent(calculation.spoken(round.tree)),m.answer);
      const runnable=round.ops.filter(({tree})=>typeof tree.left==="number"&&typeof tree.right==="number");
      assert.equal(runnable.length,1);
      const operation=round.ops[round.chosen].tree;
      assert.equal(independent(calculation.spoken(operation)),round.result);
    }
    assert.equal(steps.at(-1).answer,m.answer);
  }
  assert.equal(independent("36 ÷ 6 × 3"),18);
  assert.equal(independent("18 − 4 ＋ 2"),16);
  assert.equal(independent("8 ＋ 4 × 3"),20);
  assert.equal(independent("（8 ＋ 4）× 3"),36);
});

test("the area-like arrays, story formulas and decimal-friendly decompositions preserve value",()=>{
  for(const stage of calculation.stages) for(let n=0;n<10;n++){
    const {model:m,steps}=stage.build(n);
    if(m.kind==="calc-array"){
      if(m.mode==="remove")assert.equal(m.count,m.split-m.tail);
      else assert.equal(m.count,m.split+m.tail);
      assert.equal(steps.at(-1).answer,m.rows*m.count);
      const selected=steps.find(s=>s.kind==="merge");
      if(selected)assert.equal(independent(selected.options[selected.answer]),m.rows*m.count);
    }
    if(m.kind==="calc-story"){
      assert.equal(steps.at(-1).answer,(m.group-m.remove)*m.boxes);
      assert.equal(independent(steps[0].options[steps[0].answer]),steps.at(-1).answer);
    }
    if(m.kind==="calc-compare"){
      const a=independent(m.left),b=independent(m.right);
      if(steps[0].kind==="equal"){
        assert.equal(steps[0].answer,Number(a!==b));
      }else{
        assert.equal(a,b);
        assert.equal(b,steps.at(-1).answer);
        if(steps[0].kind==="pair"){
          const options=steps[0].options.map(s=>s.split("と ").map(Number));
          const product=m.left.includes("×");
          assert.equal(options.filter(([x,y])=>(product?x*y:x+y)===(steps.at(-1).decimal?10:100)).length,1);
        }
      }
    }
  }
});

test("decimal multiple checks cover both sides of one without reusing guided numbers",()=>{
  const guided=multiples.stages[9],solo=multiples.stages[10];
  const story=(stage,n)=>stage.build(n).model.amounts.slice().sort((a,b)=>a-b).join("/");
  const prior=new Set(Array.from({length:10},(_,i)=>story(guided,i)));
  const answers=[1,2,3,4,5,6].map(n=>solo.build(n).steps[0].answer);
  assert.ok(answers.some(n=>n<1) && answers.some(n=>n>1));
  assert.equal(new Set(answers).size,answers.length);
  for(let n=1;n<=6;n++) assert.ok(!prior.has(story(solo,n)));
});

test("comparison transfer has both directions and ties with different base lengths",()=>{
  const guided=multiples.stages[11],solo=multiples.stages[12];
  const keys=stage=>Array.from({length:10},(_,i)=>JSON.stringify(stage.build(i).model.pairs));
  const used=new Set(keys(guided));
  for(const item of keys(solo))assert.ok(!used.has(item));
  const checks=[1,2,3].map(i=>solo.build(i));
  assert.deepEqual(new Set(checks.map(q=>q.steps.at(-1).answer)),new Set([0,1,2]));
  assert.ok(checks.every(({model})=>model.pairs[0].base!==model.pairs[1].base));
});
