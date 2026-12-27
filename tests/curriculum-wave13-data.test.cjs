"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const content=require("../upper-curriculum-operations.js");
const add=(xs)=>xs.reduce((a,b)=>a+b,0);
const avg=xs=>add(xs)/xs.length;
const product=(xs)=>xs.reduce(([a,b],[c,d])=>[a*c,b*d],[1,1]);
const cmp=(a,b)=>Math.sign(a-b)+1;
const attempt=q=>({curriculum:content.state(q),answers:{}});
const edit=(q,d,id,value)=>content.act(q,d,"upperanswer",id,String(value));

test("both exact equivalent fractions are required; non-least common partitions are valid too",()=>{
  for(const q of content.units["g5-compare-converted"].items){
    const [first,second]=q.pair;
    for(const common of q.choices.filter(k=>k%first[1]===0&&k%second[1]===0)){
      const d=attempt(q),a=first[0]*common/first[1],b=second[0]*common/second[1];
      content.act(q,d,"upperden","0",common);
      content.act(q,d,"upperden","1",common);
      d.answers.num0=String(a);
      d.answers.num1=String(b);
      edit(q,d,"compare",cmp(a,b));
      assert.equal(content.correct(q,d),true);
      d.answers.num1=String(b-1);
      assert.equal(content.correct(q,d),false);
    }
  }
});
test("unit rates require the denominator that answers the question, even when ranking is unchanged",()=>{
  for(const q of content.units["g5-choose-unit"].items){
    const d=attempt(q);
    const rates=q.rows.map(row=>row[1-q.base]/row[q.base]);
    content.act(q,d,"upperbase",q.base);
    rates.forEach((n,i)=>d.answers["rate"+i]=String(n));
    edit(q,d,"compare",cmp(...rates));
    assert.equal(content.correct(q,d),true);
    content.act(q,d,"upperbase",1-q.base);
    assert.equal(content.correct(q,d),false);
  }
});
test("each ratio needs its own base, matching box diagram and exact comparison",()=>{
  for(const q of content.units["g5-ratio-two-bases"].items){
    const d=attempt(q);
    const rates=q.rows.map(row=>row[q.part]*100/row[q.whole]);
    rates.forEach((n,i)=>{
      assert.equal(n%5,0);
      content.act(q,d,"upperratioBase",i,q.whole);
      content.act(q,d,"upperratioPart",i,q.part);
      for(let k=0;k<n;k+=5)content.act(q,d,"upperbarUp",i);
      d.answers["rate"+i]=String(n);
    });
    edit(q,d,"compare",cmp(...rates));
    assert.equal(content.correct(q,d),true);
    content.act(q,d,"upperbarDown",0);
    assert.equal(content.correct(q,d),false);
  }
});
test("the original and transformed products match only after both reordering and changing the parentheses",()=>{
  for(const q of content.units["g6-fraction-laws"].items){
    const d=attempt(q);
    if(!q.guided){
      content.act(q,d,"upperorder",0);
      content.act(q,d,"upperorder",1);
    }
    const original=product(q.factors);
    const factors=d.curriculum.order.map(i=>q.factors[i]);
    const pair=product(factors.slice(1));
    content.act(q,d,"upperbracket",1);
    for(const [field,[n,b]] of [["pair",pair],["base",original],["swap",product(factors)],["changed",product(factors)]]){
      d.answers[field+"Num"]=String(n);
      d.answers[field+"Den"]=String(b);
    }
    assert.equal(content.correct(q,d),true);
    d.answers.swapDen="0";
    assert.equal(content.correct(q,d),false);
    d.answers.swapDen=String(original[1]);
    d.answers.changedDen="0";
    assert.equal(content.correct(q,d),false);
    d.answers.changedDen=String(original[1]);
    content.act(q,d,"upperbracket",0);
    assert.equal(content.correct(q,d),false);
  }
});
test("all trial study records are collected once and filtering by collection conditions reverses the supported claim",()=>{
  for(const q of content.units["g6-study-conditions"].items){
    const d=attempt(q),before=[],after=[];
    content.act(q,d,"upperplan",0);
    q.rows.forEach((row,i)=>{
      row.forEach((_,k)=>content.act(q,d,"uppertake",i,k));
      content.act(q,d,"uppertake",i,0);
      assert.equal(d.curriculum.taken[i].length,row.length);
      content.act(q,d,"upperomit",i,q.excluded);
      before[i]=avg(row);
      after[i]=avg(row.filter((_,k)=>k!==q.excluded));
      assert.ok(Number.isInteger(before[i])&&Number.isInteger(after[i]));
      d.answers["before"+i]=String(before[i]);
      d.answers["after"+i]=String(after[i]);
    });
    assert.notEqual(cmp(...before),cmp(...after));
    edit(q,d,"startcompare",cmp(...before));
    edit(q,d,"compare",cmp(...after));
    edit(q,d,"reason",1);
    assert.equal(content.correct(q,d),true);
    content.act(q,d,"upperplan",1);
    assert.equal(content.correct(q,d),false);
  }
});
