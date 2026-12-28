"use strict";

const test=require("node:test");
const assert=require("node:assert/strict");
const board=require("../grade-five-graph-pattern.js");
const data=require("../grade-five-graph-pattern-data.js");
const curriculum=require("../grade-five-data.js");
const links=require("../db-links.js");
const graph=data.courses["part-graphs"];
const sticks=data.courses["match-patterns"];

test("new stage names and topic links match the grade-five lesson registry",()=>{
  for(const [id,course] of Object.entries(data.courses)) {
    assert.equal(curriculum.courses[id],course);
    assert.equal(links.units[id],course.title);
    for(const [i,stage] of course.stages.entries()) {
      assert.deepEqual(links.exerciseSteps.find(([route])=>route===id+"/"+(i+1)), [id+"/"+(i+1),stage.title,...stage.topics]);
    }
  }
});

test("each chart partitions a whole and read answers are differences between boundaries",()=>{
  const items=graph.stages.flatMap(stage=>stage.rows);
  for(const item of items.filter(item=>item.model)) {
    const {model}=item;
    assert.equal(model.values.reduce((a,b)=>a+b,0),100);
    assert.ok(model.values.every(n=>n>0&&n%5===0));
    if(item.kind==="chart-whole") assert.ok(model.values.every(n=>Number.isInteger(n*model.total/100)));
    if(item.kind==="chart-read") {
      const end=model.values.slice(0,model.index+1).reduce((a,b)=>a+b,0);
      const start=model.values.slice(0,model.index).reduce((a,b)=>a+b,0);
      assert.equal(item.answer,end-start);
    }
  }
  assert.deepEqual(new Set(items.filter(item=>item.kind==="chart-read").map(item=>item.model.style)),new Set(["band","pie"]));
});

test("separate totals distinguish a shared percentage from unequal counts",()=>{
  let sameRate=false, sameRateDifferentCount=false, rankReversal=false;
  for(const item of graph.stages.flatMap(stage=>stage.rows).filter(item=>item.kind==="chart-compare")) {
    const [a,b]=item.model.groups;
    const [x,y]=[a.values[0],b.values[0]];
    const compareCounts=item.prompt.includes("人数");
    const [pa,pb]=compareCounts?[a.total*x/100,b.total*y/100]:[x,y];
    assert.ok(Number.isInteger(pa)&&Number.isInteger(pb));
    assert.equal(item.answer,pa===pb?"同じ":pa>pb?"A組":"B組");
    if(x===y&&!compareCounts) sameRate=true;
    if(x===y&&compareCounts&&pa!==pb) sameRateDifferentCount=true;
    if(x>y&&compareCounts&&pa<pb) rankReversal=true;
  }
  assert.ok(sameRate&&sameRateDifferentCount&&rankReversal);
});

test("the two-band activity pairs the same part with each group’s own total",()=>{
  const stage=graph.stages[5];
  for(const [index,original] of stage.rows.entries()) {
    const practice=data.variant(stage,index,"practice");
    const retry=data.variant(stage,index,"retry");
    for(const item of [original,practice,retry]) {
      const pick=board.peopleTask(item,0);
      const left=board.act({},"part-0-0",item.model);
      assert.equal(board.check(pick,board.act(left,"part-1-1",item.model)),false);
      const right=board.act(left,"part-1-0",item.model);
      assert.equal(board.check(pick,right),true);
      assert.equal(board.check(pick,board.act(right,"part-1-0",item.model)),false);
      for(let g=0;g<2;g++) {
        const {values,total}=item.model.groups[g];
        const task=board.peopleTask(item,g+1);
        assert.equal(task.answer,total*values[0]/100);
        assert.equal(task.unit,"人");
        assert.equal(task.choices,undefined);
      }
      assert.equal(board.peopleTask(item,3).answer,item.answer);
      assert.equal((board.draw(item.model,{},0,{phase:0,active:true}).match(/data-geometry="part-/g)||[]).length,6);
      assert.doesNotMatch(board.draw(item.model,right,0,{phase:1,active:true}),/→ \d+人/);
      assert.match(board.draw(item.model,right,0,{phase:2,active:true}),new RegExp("→ "+board.peopleTask(item,1).answer+"人"));
    }
    assert.notDeepEqual(retry.model.groups.map(g=>g.total),practice.model.groups.map(g=>g.total));
  }
});

test("chart construction rejects incorrect boundaries and supports undo",()=>{
  for(const item of graph.stages.flatMap(stage=>stage.rows).filter(item=>item.control)) {
    const [first,second]=item.model.values;
    const wrong=board.act({}, "at-"+(first+5),item.model);
    const secondOnly=board.act(wrong,"at-"+(first+second),item.model);
    assert.equal(board.check(item,secondOnly),false);
    const undo=board.act(secondOnly,"back",item.model);
    assert.deepEqual(undo.marks,[first+5]);
    const correctFirst=board.act({}, "at-"+first,item.model);
    assert.equal(board.check(item,board.act(correctFirst,"at-"+(first+second),item.model)),true);
  }
});

test("joined triangles and squares count each shared edge once",()=>{
  for(const sides of [3,4]) for(let count=0;count<=12;count++) {
    const edges=board.shapeEdges(sides,count);
    assert.equal(edges.length,data.matches(sides,count));
    assert.equal(edges.filter(e=>e.shared).length,Math.max(0,count-1));
    if(count>0) assert.equal(edges.length,sides*count-(count-1));
  }
});

test("patterns distinguish a constant increase from doubling and retain a no-figure boundary",()=>{
  const items=sticks.stages.flatMap(stage=>stage.rows);
  for(const item of items.filter(item=>item.control)) {
    const model=item.model;
    let state={};
    for(let i=0;i<model.count;i++) state=board.act(state,"add",model);
    assert.ok(board.check(item,state));
    assert.ok(!board.check(item,board.act(state,"back",model)));
  }
  assert.equal(data.matches(3,0),0);
  assert.equal(data.matches(4,2),7);
  const contrast=items.filter(item=>item.kind==="stick-proportion");
  assert.deepEqual(new Set(contrast.map(i=>i.answer)),new Set(["なる","ならない"]));
});

test("independent review is marked solo and new retry variants have the same operation or question type",()=>{
  for(const course of [graph,sticks]) {
    assert.equal(course.stages.at(-1).solo,true);
    for(const stage of course.stages) for(const [i,row] of stage.rows.entries()) {
      const retry=data.variant(stage,i,"retry");
      assert.equal(retry.kind,row.kind);
      assert.ok(!retry.guided);
      assert.notDeepEqual(retry,row);
    }
  }
});


test("independent review uses different questions from prior exercises",()=>{
  const key=({story,prompt,model})=>{
    if(!model) return JSON.stringify([story,prompt]);
    const {seed,...diagram}=model;
    return JSON.stringify([story,prompt,diagram]);
  };
  for(const course of [graph,sticks]) {
    const earlier=new Set(course.stages.slice(0,-1).flatMap(stage=>stage.rows.map(key)));
    for(const item of course.stages.at(-1).rows) assert.ok(!earlier.has(key(item)));
  }
});
