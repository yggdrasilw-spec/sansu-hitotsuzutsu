"use strict";

const assert=require("node:assert/strict");
const test=require("node:test");
const data=require("../grade-five-number-group-data.js");
const ui=require("../grade-five-number-group.js");
const {parseNumber}=require("../grade-five-data.js");

const stages=Object.values(data.courses).flatMap(c=>c.stages);
const all=stages.flatMap(stage=>stage.rows.flatMap((item,i)=>[item,data.variant(stage,i,"practice"),data.variant(stage,i,"retry")]));
const byKind=(...kinds)=>all.filter(item=>kinds.includes(item.kind));
const steps=(item,...actions)=>actions.reduce((s,action)=>ui.act(s,action,item.model),{});
const nums=story=>[...story.matchAll(/\d+(?:\.\d+)?/g)].map(([n])=>Number(n));
const total=values=>values.reduce((a,b)=>a+b,0);

test("two-by-two groups classify parity, including measured zero as even",()=>{
  for(const item of byKind("pair")) {
    const n=item.model.total;
    const expected=n%2===0?"偶数":"奇数";
    assert.equal(item.answer,expected);
    const chosen="pair-kind-"+item.choices.indexOf(expected);
    assert.ok(!ui.check(item,steps(item,...Array(Math.floor(n/2)-1).fill("pair-add"),chosen)));
    const done=steps(item,...Array(Math.floor(n/2)).fill("pair-add"),chosen);
    assert.ok(ui.check(item,done));
    assert.ok(!ui.check(item,ui.act(done,"pair-back",item.model)));
  }
  for(const item of byKind("parity-number")) assert.equal(item.answer,nums(item.story)[0]%2===0?"偶数":"奇数");
  assert.ok(byKind("parity-number").some(item=>nums(item.story)[0]===0));
});

test("constructing the nth positive multiple and checking division by a group size are different operations",()=>{
  for(const item of byKind("groups")) {
    assert.ok(!ui.check(item,{}));
    const count=item.model.count;
    assert.ok(ui.check(item,steps(item,...Array(count).fill("group-add"))));
    assert.ok(!ui.check(item,steps(item,...Array(count-1).fill("group-add"))));
  }
  const answers=new Set();
  for(const item of byKind("share")) {
    const {total,target,sizes}=item.model;
    const answer=total%target?"余りが 出る":"割り切れる";
    answers.add(answer);
    assert.equal(item.answer,answer);
    const choice="share-answer-"+item.choices.indexOf(answer);
    assert.ok(ui.check(item,steps(item,"share-"+sizes.indexOf(target),choice)));
    assert.ok(!ui.check(item,steps(item,"share-"+sizes.indexOf(target+1),choice)));
  }
  assert.equal(answers.size,2);
});

test("multiples, divisors, and the common conditions use the correct direction and positive lower bounds",()=>{
  const seen=new Set();
  for(const item of byKind("direction")) {
    const [a,b]=nums(item.story);
    const m=a%b===0,d=b%a===0;
    assert.equal(item.answer,m?(d?"どちらでもある":"倍数だけ"):d?"約数だけ":"どちらでもない");
    seen.add(item.answer);
  }
  assert.equal(seen.size,4);
  for(const item of byKind("common-mark","gcd","lcm")) {
    const [a,b]=nums(item.story);
    const positive=Array.from({length:a*b},(_,i)=>i+1);
    const isDivisor=item.kind==="gcd"||item.model?.type==="divisor";
    const expected=isDivisor?positive.filter(n=>a%n===0&&b%n===0).at(-1):positive.find(n=>n%a===0&&n%b===0);
    assert.equal(item.answer,expected);
    if(item.kind==="common-mark") {
      const right=item.model.candidates.indexOf(expected);
      const wrong=item.model.candidates.findIndex(n=>n!==expected);
      assert.ok(!ui.check(item,steps(item,"show-a","common-"+right)));
      assert.ok(!ui.check(item,steps(item,"show-a","show-b","common-"+wrong)));
      assert.ok(ui.check(item,steps(item,"show-a","show-b","common-"+right)));
    }
  }
});

test("equalization conserves the total at every move, can be undone, and does not treat picking as moving",()=>{
  for(const item of byKind("balance")) {
    const values=item.model.values;
    let state={};
    let actions=0;
    assert.ok(!ui.check(item,state));
    while(!ui.check(item,state)) {
      const old=state.values||values;
      const from=old.indexOf(Math.max(...old)),to=old.indexOf(Math.min(...old));
      const selected=ui.act(state,"cup-"+from,item.model);
      assert.deepEqual(selected.values||values,old);
      state=ui.act(selected,"cup-"+to,item.model);
      assert.equal(total(state.values),total(values));
      assert.ok(state.values.every(n=>n>=0));
      assert.ok(++actions<20);
    }
    assert.equal(state.values[0],data.sampleMean(values));
    const previous=ui.act(state,"undo",item.model);
    assert.ok(!ui.check(item,previous));
    assert.equal(total(previous.values),total(values));
  }
});

test("average uses observed values including zero, while missing values do not change the count",()=>{
  assert.equal(data.sampleMean([0,6,null]),3);
  let sawFraction=false;
  for(const item of byKind("average-total","average-number","average-fraction","average-inverse","average-missing","average-compare")) {
    // The first number in ordinary measurement stories is the number of measurements.
    const values=nums(item.story);
    if(item.kind==="average-inverse") {
      assert.equal(item.answer,values[0]*values[1]);
    } else if(item.kind==="average-compare") {
      const [a,b,c,d,e]=values;
      assert.equal(item.answer,(a+b)/2>(c+d+e)/3?"A":"B");
    } else {
      const observations=values.slice(1);
      const observedSum=total(observations);
      assert.equal(item.answer,item.kind==="average-total"?observedSum:observedSum/observations.length,item.story);
      if(item.kind==="average-missing") {
        assert.ok(observations.includes(0));
        assert.ok(!observations.every(n=>n===0));
        assert.notEqual(item.answer,observedSum/3);
        assert.notEqual(item.answer,observedSum);
      }
      if(item.kind==="average-fraction") sawFraction ||= !Number.isInteger(item.answer);
    }
  }
  assert.ok(sawFraction);
});

test("days and measured lengths accept the right unit and reject unrelated units",()=>{
  for(const [raw,unit,expected] of [["１２日","日",12],["１２回","日",null],["５．５ｃｍ","cm",5.5],
    ["0cm","cm",0],["６個","こ",6],["６cm","こ",null]]) assert.equal(parseNumber(raw,unit),expected);
});

test("authored first problems and retried individual items have distinct exercise data",()=>{
  const signature=i=>JSON.stringify([i.kind,i.story,i.model,i.answer]);
  for(const course of Object.values(data.courses)) {
    const rows=course.stages.flatMap(stage=>stage.rows);
    assert.equal(new Set(rows.map(signature)).size,rows.length);
    for(const stage of course.stages) for (const [i,item] of stage.rows.entries()) {
      assert.equal(data.hints[item.kind].length,4);
      if(!item.guided) assert.equal(
        new Set([item,data.variant(stage,i,"practice"),data.variant(stage,i,"retry")].map(signature)).size,3,
        item.story);
    }
  }
});
