"use strict";

const assert=require("node:assert/strict");
const test=require("node:test");
const data=require("../grade-five-ratio-data.js");
const model=require("../grade-five-ratio.js");
const {parseNumber}=require("../grade-five-data.js");

const topics=Object.values(data.courses).flatMap(course=>course.stages);
const pool=topics.flatMap(stage=>stage.rows.flatMap((item,index)=>[item,data.variant(stage,index,"practice"),data.variant(stage,index,"retry")]));
const byKind=(...names)=>pool.filter(item=>names.includes(item.kind));
const numbers=text=>[...text.matchAll(/\d+(?:\.\d+)?/g)].map(([n])=>Number(n));

test("the reference tape and first number-line trace have supported, reachable starts",()=>{
  for(const item of byKind("base-trace","fraction-trace")) {
    assert.equal(item.guided,true);
    assert.equal(item.model.trace,true);
    assert.equal(model.check(item,{}),false);
    if(item.control==="base-trace") assert.ok(model.check(item,model.act({},"set-base",item.model)));
    else {
      let state={};
      for(let i=0;i<item.answer;i++) {
        assert.equal(model.check(item,state),false);
        state=model.act(state,"trace-step",item.model);
      }
      assert.equal(model.check(item,state),true);
      assert.equal(model.check(item,model.act(state,"trace-back",item.model)),false);
    }
  }
  for(const item of byKind("ratio-line","fraction-line")) {
    assert.ok(item.model.ticks.includes(item.answer));
    assert.ok(!model.check(item,{}));
    const picked=model.act({},"mark-"+item.model.ticks.indexOf(item.answer),item.model);
    assert.ok(model.check(item,picked));
  }
  assert.ok(byKind("ratio-line").some(item=>item.answer>1));
  assert.ok(byKind("fraction-line").some(item=>item.answer>item.model.d));
});

test("base, compared quantity and rate use the right inverse operations",()=>{
  for(const item of byKind("ratio-base")) {
    assert.equal(item.answer,item.story.includes("今回を もとに")?"今回":"前回");
  }
  for(const item of byKind("rate","compared","original","remaining","percent-convert")) {
    const [a,b]=numbers(item.story);
    let expected;
    switch(item.kind) {
      case "rate":expected=b/a*(item.unit==="%"?100:1);break;
      case "compared":expected=a*b/100;break;
      case "original":assert.ok(b>0);expected=a*100/b;break;
      case "remaining":expected=a*(100-b)/100;break;
      default:expected=item.unit==="%"?a*100:a/100;break;
    }
    assert.ok(Math.abs(expected-item.answer)<1e-9,item.story);
    if(item.equation) assert.equal(new Set(item.equation.choices).size,2);
  }
});

test("percent and decimal fields enforce the advertised form without letting explicit units migrate",()=>{
  assert.equal(parseNumber("４０ ％","%"),40);
  assert.equal(parseNumber("０．２","%"),.2);
  assert.equal(parseNumber("４０ ％","小数"),null);
  assert.equal(parseNumber("０．４","小数"),.4);
  assert.equal(parseNumber("0.4倍","小数"),null);
  assert.equal(parseNumber("0.4 m","小数"),null);
});

test("fraction input distinguishes valid equivalent expressions from wrong representation and reciprocal",()=>{
  for(const [text,expected] of [
    ["２／４",true],[" 5 /10 ",true],["1⁄2",true],["1∕2",true],["0と1/2",true],
    ["0.5",null],["1/0",null],["2/1",false],["1と1/2",false],["",null],["-1/2",null],
  ]) assert.equal(data.fractionMatch(text,[1,2]),expected,text);
  assert.equal(data.fractionMatch("2と 1/4",[9,4]),true);
  assert.equal(data.fractionMatch("0/2",[0,1]),true);
});

test("integer fraction, division and finite-decimal conversion are exact in both directions",()=>{
  for(const item of byKind("integer-fraction")) {
    const [integer,divisor]=numbers(item.story);
    assert.equal(item.answer,integer*divisor);
  }
  for(const item of byKind("division-fraction")) {
    const [dividend,divisor]=numbers(item.story);
    assert.equal(data.fractionMatch(dividend+"/"+divisor,item.answer),true);
  }
  for(const item of byKind("fraction-decimal")) {
    const [numerator,denominator]=numbers(item.story);
    let d=denominator;
    while(d%2===0) d/=2;
    while(d%5===0) d/=5;
    assert.equal(d,1);
    assert.equal(item.answer,numerator/denominator);
  }
  for(const item of byKind("decimal-fraction")) {
    const [decimal]=numbers(item.story);
    assert.equal(item.answer[0]/item.answer[1],decimal);
    assert.equal(data.fractionMatch(item.answer[0]*2+"/"+item.answer[1]*2,item.answer),true);
  }
});

test("fraction comparisons distinguish a near decimal from equality by integer cross-products",()=>{
  const seen=new Set();
  for(const item of byKind("fraction-compare")) {
    const [a,b,right]=numbers(item.story);
    const delta=a*100-b*Math.round(right*100);
    const expected=delta===0?"同じ":delta>0?"左が 大きい":"右が 大きい";
    assert.equal(item.answer,expected,item.story);
    seen.add(expected);
  }
  assert.equal(seen.size,3);
});

test("independent first questions and supported retries have distinct parameters",()=>{
  const signature=item=>JSON.stringify([item.kind,item.story,item.model,item.answer]);
  for(const course of Object.values(data.courses)) {
    const rows=course.stages.flatMap(stage=>stage.rows);
    assert.equal(new Set(rows.map(signature)).size,rows.length);
    for(const stage of course.stages) for (const [i,item] of stage.rows.entries()) {
      assert.equal(data.texts[item.kind].length,4);
      if(!item.guided) assert.equal(new Set([item,data.variant(stage,i,"practice"),data.variant(stage,i,"retry")].map(signature)).size,3,item.story);
    }
  }
});

test("original length: compare equal units from zero without exposing a solution",()=>{
  const stage=data.courses["percentage-ratio"].stages[5];
  for(const p of [25,40,50,70,75,120,125,150]) {
    const m={kind:"tapes",unknown:"original",p,part:80*p/100};
    const before=model.draw(m,{},0);
    assert.equal(before,model.draw({...m,base:12345},{},0));
    assert.equal((before.match(/<b>0<\/b>/g)||[]).length,2);
    assert.match(before,/100%（□ cm）/);
    assert.ok(before.includes(p+"%（"+m.part+" cm）"));
    const split=model.act({},"model-compare",m);
    const html=model.draw(m,split,2);
    const bars=[...html.matchAll(/width:([\d.]+)%" aria-hidden="true">((?:<span><\/span>)+)/g)];
    assert.equal(bars.length,2);
    const [a,b]=bars.map(row=>+row[1]);
    const [x,y]=bars.map(row=>row[2].match(/<span>/g).length);
    assert.equal(Math.max(a,b),100);
    assert.ok(Math.abs(a*p-100*b)<1e-9);
    assert.equal(x*p,y*100);
    assert.ok(html.includes("上は "+x+"こ分、下は "+y+"こ分"));
    assert.ok(model.originalHelp(m,2).includes((80/x)+" cm"));
    assert.ok(model.originalHelp(m,3).includes(m.part+" ÷ "+p/100));
    assert.equal(model.draw(m,model.act(split,"model-compare",m),0),before);
  }
  stage.rows.forEach((row,i)=>{
    for(const item of [row,data.variant(stage,i,"practice")]){
      assert.equal(item.model.unknown,"original");
      assert.ok(model.previewControls(item,{},id=>id).includes("model-compare"));
    }
    const retry=data.variant(stage,i,"retry");
    assert.equal(retry.model,null);
    assert.equal(model.previewControls(retry,{},id=>id),"");
    assert.notEqual(retry.story,row.story);
  });
});
