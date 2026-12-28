"use strict";

const assert=require("node:assert/strict");
const test=require("node:test");
const courseData=require("../grade-five-decimal-structure-data.js");
const ui=require("../grade-five-decimal-structure.js");
const core=require("../grade-five-data.js");
const links=require("../db-links.js");
const {courses,valueAt,digits,product}=courseData;
const originals=Object.values(courses).flatMap(c=>c.stages.flatMap(stage=>stage.rows));
const all=Object.values(courses).flatMap(c=>c.stages.flatMap(stage=>stage.rows.flatMap((item,i)=>
  [item,courseData.variant(stage,i,"practice"),courseData.variant(stage,i,"retry")])));

test("both units register their official exercise topic and retain the earlier meaning unit",()=>{
  assert.equal(originals.length,69);
  assert.ok(core.courses["decimal-times"]);
  for(const [id,course] of Object.entries(courses)) {
    assert.deepEqual(core.courses[id].stages.slice(0,course.stages.length),course.stages);
    assert.deepEqual(links.exerciseSteps.filter(([route])=>route.startsWith(id+"/")).slice(0,course.stages.length),
      course.stages.map((stage,i)=>[id+"/"+(i+1),stage.title,...stage.topics]));
  }
});

test("place shifts leave the decimal boundary fixed and preserve internal zeros",()=>{
  const samples=[
    ["0.08",1,"0.8"],["5",-2,"0.05"],["2.5",1,"25"],["2.50",0,"2.5"],
    ["12.304",3,"12304"],["0.12",-3,"0.00012"],["0.001",2,"0.1"],["0.00",-2,"0"],
  ];
  for(const [value,delta,result] of samples) assert.equal(valueAt(value,delta),result);
  assert.deepEqual(digits("4.07"),[{digit:"4",power:0},{digit:"0",power:-1},{digit:"7",power:-2}]);
  const scale=all.filter(item=>item.kind==="decimal-scale");
  assert.deepEqual(new Set(scale.map(item=>item.model.shift)),new Set([-3,-2,-1,1,2,3]));
  for(const {model,answer} of scale) assert.ok(Math.abs(Number(model.source)*10**model.shift-answer)<1e-9);
});

test("movements have inverse directions, can reset, and do not pass with a missed place",()=>{
  for(const item of all.filter(item=>item.control==="decimal-move")) {
    const model=item.model, action=model.shift<0?"move-right":"move-left";
    let state={};
    for(let i=0;i<Math.abs(model.shift);i++) {
      assert.ok(!ui.check(item,state));
      state=ui.act(state,action,model);
    }
    assert.ok(ui.check(item,state));
    assert.ok(!ui.check(item,ui.act(state,"reset",model)));
  }
  assert.ok(all.some(item=>item.kind==="decimal-compare"&&item.answer==="同じ"));
});

test("multiplication uses the integer product and both fractional lengths, including products below one",()=>{
  for(const [a,b,expected] of [["0.6","0.7","0.42"],["2.5","0.4","1"],["0.04","0.09","0.0036"],["0","3.7","0"]]) {
    assert.equal(product(a,b),expected);
  }
  for(const item of all.filter(item=>item.control==="mul-build")) {
    const {model}=item;
    let state={};
    for(let i=0;i<model.da;i++) state=ui.act(state,"grow-a",model);
    for(let i=0;i<model.db;i++) state=ui.act(state,"grow-b",model);
    for(let i=0;i<model.da+model.db;i++) {
      assert.ok(!ui.check(item,state));
      state=ui.act(state,"restore",model);
    }
    assert.ok(ui.check(item,state));
    assert.ok(Math.abs(Number(model.a)*Number(model.b)-item.answer)<1e-9);
  }
});

test("partial products use the tens digit at tens weight and estimates handle zero",()=>{
  for(const item of all.filter(item=>item.kind==="mul-partial")) assert.equal(item.answer,item.model.x*(item.model.y-item.model.y%10));
  for(const item of all.filter(item=>item.kind==="mul-estimate")) {
    const [x,y]=[...item.story.matchAll(/\d+(?:\.\d+)?/g)].map(([n])=>Number(n));
    assert.equal(item.answer,x*y===x?"同じ":x*y>x?"大きい":"小さい");
  }
  assert.ok(all.some(item=>item.kind==="mul-estimate"&&item.story.startsWith("式は 0 ×")));
  assert.equal(core.parseNumber("０．４２０","小数"),0.42);
  assert.equal(core.parseNumber("１．４ｇ","g"),1.4);
});

test("independent prompts differ from earlier first, assisted and retry questions",()=>{
  const key=({story,prompt})=>JSON.stringify([story,prompt]);
  for(const course of Object.values(courses)) {
    const stage=course.stages.at(-1);
    const earlier=new Set(course.stages.slice(0,-1).flatMap(s=>s.rows.flatMap((row,i)=>
      [row,courseData.variant(s,i,"practice"),courseData.variant(s,i,"retry")].map(key))));
    assert.ok(stage.solo);
    for(const row of stage.rows) assert.ok(!earlier.has(key(row)),key(row));
  }
});

test("the guided controls introduce both units and assisted rows use a fresh prompt",()=>{
  for(const course of Object.values(courses)) {
    assert.ok(course.stages[0].rows[0].guided);
    for(const stage of course.stages) {
      const prompts=stage.rows.flatMap((row,i)=>[row,courseData.variant(stage,i,"practice"),courseData.variant(stage,i,"retry")]
        .map(item=>JSON.stringify([item.story,item.prompt])));
      assert.equal(new Set(prompts).size,prompts.length,stage.kind);
    }
  }
  const first=courses["decimal-multiplication"].stages[0].rows[0];
  const button=(id,label,attrs)=>id+" "+attrs;
  assert.match(ui.controls(first,{a:first.model.da,b:first.model.db,back:1},button),/check +disabled/);
});

test("the moving table tracks the same significant digit only after the learner moves",()=>{
  for(const source of ["14.7","0.95","0.04","12","120"]){
    for(let shift=-3;shift<=3;shift++){
      const render=goal=>ui.draw({kind:"decimal-move",source,shift:goal},{shift},0);
      const html=render(1);
      assert.equal(html,render(-1));
      const selected=[...html.matchAll(/data-place-highlight="true">([0-9])</g)].map(m=>m[1]);
      const first=source.match(/[1-9]/)[0];
      assert.deepEqual(selected,shift?[first,first]:[]);
      if(shift)assert(html.includes("数字を "+(shift>0?"左":"右")+"へ "+Math.abs(shift)+"つ"));
    }
  }
});
