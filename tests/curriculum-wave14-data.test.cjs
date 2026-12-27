"use strict";
const assert=require("node:assert/strict");
const test=require("node:test");
const middle=require("../middle-curriculum-operations.js");
const start=q=>({curriculum:middle.state(q),answers:{}});
const act=(q,d,op,i,k)=>middle.act(q,d,op,String(i),k===undefined?undefined:String(k));

test("Grade 3 grouping requires both different intermediate products and the same whole product",()=>{
  for(const q of middle.units["g3-group-products"].items){
    const [a,b,c]=q.factors,d=start(q);
    assert.notEqual(a*b,b*c);
    act(q,d,"midgroup",0);
    Object.assign(d.answers,{inside0:String(a*b),inside1:String(b*c),whole0:String(a*b*c),whole1:String(a*b*c)});
    assert.equal(middle.correct(q,d),false);
    act(q,d,"midgroup",1);
    assert.equal(middle.correct(q,d),true);
    d.answers.inside1=d.answers.inside0;
    assert.equal(middle.correct(q,d),false);
  }
});

test("three measures use compatible metric units and inverse conversions keep their direction",()=>{
  for(const q of middle.units["g3-metric-compare"].items){
    const d=start(q);
    q.units.forEach(([,large,small,n,prefix,reverse],i)=>{
      assert.ok(prefix==="k"?large==="k"+small:small==="m"+large);
      act(q,d,"midmetric",i,Number(Boolean(reverse)));
      d.answers["amount"+i]=String(reverse?n:n*1000);
    });
    act(q,d,"midanswer","kilo",0);
    act(q,d,"midanswer","milli",1);
    assert.equal(middle.correct(q,d),true);
    act(q,d,"midmetric",0,1);
    assert.equal(middle.correct(q,d),false);
  }
});

test("a general rule requires observing all pairs, constructing the expression, and predicting a new pair",()=>{
  for(const q of middle.units["g4-build-general-rule"].items)for(const commuted of [false,true]){
    const d=start(q);
    const sequence=[commuted?4:0,1,commuted?0:4,q.offset<0?3:2,5];
    for(const i of q.counts.keys())act(q,d,"midpair",i);
    for(const i of sequence)act(q,d,"midtoken",i);
    act(q,d,"midanswer","coefficient",0);
    act(q,d,"midanswer","constant",1);
    d.answers.test=String(q.rate*q.test+q.offset);
    assert.equal(middle.correct(q,d),true);
    act(q,d,"midanswer","constant",0);
    assert.equal(middle.correct(q,d),false);
    act(q,d,"midanswer","constant",1);
    act(q,d,"midslot",3);
    act(q,d,"midtoken",q.offset<0?2:3);
    assert.equal(middle.correct(q,d),false);
  }
});

test("a combined chart checks series, dates, values, and the line trend separately",()=>{
  for(const q of middle.units["g4-combined-chart"].items){
    const d=start(q);
    assert.equal(q.days.length,4);
    q.at.forEach((date,i)=>{
      act(q,d,"midseries",i,i);
      act(q,d,"middate",i,date);
      d.answers["number"+i]=String([q.bar,q.line][i][2][date]);
    });
    const [first,last]=q.trend;
    act(q,d,"midanswer","trend",Math.sign(q.line[2][last]-q.line[2][first])+1);
    assert.equal(middle.correct(q,d),true);
    act(q,d,"midseries",0,1);
    assert.equal(middle.correct(q,d),false);
  }
});
