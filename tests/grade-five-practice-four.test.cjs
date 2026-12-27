"use strict";

const assert=require("node:assert/strict");
const test=require("node:test");
const data=require("../grade-five-practice-four-data.js");
const guide=require("../grade-five-practice-four.js");
const {courses,variant}=require("../grade-five-data.js");
const links=require("../db-links.js");

const routeByKind={
  "decimal-swap":"decimal-multiplication/9",
  "decimal-group":"decimal-multiplication/10",
  "fraction-meanings":"number-representations/8",
  "diffden-order":"fraction-add-subtract/8",
  "quantity-expression":"simple-proportion/8",
  "read-expression":"simple-proportion/9",
  "match-measures":"unit-speed/10"
};
const compare=(a,b)=>a===b?"同じ":a>b?"左が 大きい":"右が 大きい";
function independentAnswer(item){
  if(item.kind==="decimal-swap"||item.kind==="decimal-group"){
    const factors=item.story.match(/\d+(?:\.\d+)?/g);
    const [a,b,c]=factors;
    const withoutGrouping=expr=>expr.replace(/[（）]/g,"");
    const evaluate=expr=>withoutGrouping(expr).split(" × ").reduce((acc,value)=>acc*Number(value),1);
    const legal=item.choices.filter(choice=>/^[\d. ×（）]+$/.test(choice));
    assert.equal(legal.length,1);
    assert.ok(Math.abs(evaluate(legal[0])-factors.reduce((acc,value)=>acc*Number(value),1))<1e-10);
    return c?a+" × （"+b+" × "+c+"）":b+" × "+a;
  }
  if(item.kind==="fraction-meanings"){
    const [,d,n]=item.story.match(/1mを (\d+)等分した (\d+)こ/);
    assert.ok(item.story.includes(n+"mを "+d+"人"));
    assert.ok(item.story.includes(d+"本の 花の うち、赤い 花 "+n+"本"));
    return [n+"/"+d+"m",n+"/"+d+"m",n+"/"+d].join("、");
  }
  if(item.kind==="diffden-order"){
    const [,a,b,c,d]=item.story.match(/左 (\d+)\/(\d+)　右 (\d+)\/(\d+)/);
    return compare(a*d,c*b);
  }
  if(item.kind==="quantity-expression"){
    const [,each,count]=item.story.match(/1袋に (\d+)こずつ、(\d+)袋/);
    return each+" × "+count;
  }
  if(item.kind==="read-expression"){
    const [,a,b,c]=item.story.match(/全部は (\d+) × (\d+) ＋ (\d+)/);
    const value=item.prompt.split(" ")[0];
    assert.equal(new Set([a,b,c]).size,3);
    return ["1袋分の 個数","袋の 数","袋に 入っていない 個数"][[a,b,c].indexOf(value)];
  }
  const [,a,u,b,v]=item.story.match(/左 (\d+) (m|cm|分|秒)　右 (\d+) (m|cm|分|秒)/);
  const factor={m:100,cm:1,"分":60,"秒":1};
  assert.ok((u==="m"||u==="cm")===(v==="m"||v==="cm"));
  return compare(a*factor[u],b*factor[v]);
}

test("7段階の全63問は別問題で、表示から求めた正答が1つだけ含まれる",()=>{
  assert.equal(data.stages.length,7);
  let count=0;
  for(const stage of data.stages){
    const course=courses[stage.course];
    assert.equal(course.stages[Number(routeByKind[stage.kind].split("/")[1])-1],stage);
    assert.deepEqual(links.exerciseSteps.find(r=>r[0]===routeByKind[stage.kind]).slice(1),[stage.title,...stage.topics]);
    const seen=new Set();
    for(let i=0;i<stage.rows.length;i++){
      for(const [mode,item] of [["base",stage.rows[i]],["practice",variant(course,stage,i,"practice")],["retry",variant(course,stage,i,"retry")]]){
        const key=item.story+" "+item.prompt;
        assert.ok(!seen.has(key),key);
        seen.add(key);
        assert.equal(item.answer,independentAnswer(item),key);
        assert.equal(new Set(item.choices).size,item.choices.length);
        assert.equal(item.choices.filter(c=>c===item.answer).length,1);
        assert.equal(guide.isTask(item),mode==="practice"||mode==="base"&&i===0);
        count++;
      }
    }
  }
  assert.equal(count,63);
});

test("操作で両側の量・役割を確定してから答える。途中状態を取り消せる",()=>{
  for(const stage of data.stages){
    const item=variant(courses[stage.course],stage,1,"practice");
    const m=item.model;
    const operations={
      "decimal-swap":[1],
      "decimal-group":[1],
      "fraction-meanings":[0,1,2],
      "diffden-order":[m.common],
      "match-measures":[m.count*m.factor],
      "quantity-expression":[m.each,m.count],
      "read-expression":[m.asked]
    }[stage.kind];
    const wrong={
      "decimal-swap":0,
      "decimal-group":0,
      "fraction-meanings":1,
      "diffden-order":m.b+m.d,
      "match-measures":m.factor+m.count,
      "quantity-expression":m.count,
      "read-expression":(m.asked+1)%3
    }[stage.kind];
    assert.ok(!guide.ready(item,{state:"fresh"}));
    assert.ok(!guide.ready(item,guide.act({},String(wrong),m)),stage.kind);
    const completed=operations.reduce((state,next)=>guide.act(state,String(next),m),{});
    assert.ok(guide.ready(item,completed),stage.kind);
    assert.deepEqual(guide.act(completed,"reset",m),{});
    const topic=stage.topics[0], route=routeByKind[stage.kind];
    assert.equal(new URL(links.appUrl(route,topic)).hash,"#"+route);
    assert.equal(new URL(links.dbUrl(route,topic)).searchParams.get("topic"),topic);
  }
});
