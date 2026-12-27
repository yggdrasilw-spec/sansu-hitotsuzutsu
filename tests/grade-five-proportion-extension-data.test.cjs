"use strict";

const assert=require("node:assert/strict");
const test=require("node:test");
const data=require("../grade-five-proportion-extension-data.js");
const board=require("../grade-five-proportion-extension.js");
const core=require("../grade-five-data.js");
const diagnostic=require("../grade-five-checkup.js");
const links=require("../db-links.js");
const course=data.courses["simple-proportion"];
const questions=course.stages.flatMap(stage=>stage.rows);

test("proportional unit uses seven exercise routes and the checkup uses no new stages",()=>{
  assert.deepEqual(core.courses["simple-proportion"].stages.slice(0,course.stages.length),course.stages);
  assert.equal(questions.length,29);
  assert.deepEqual(links.exerciseSteps.filter(([route])=>route.startsWith("simple-proportion/")).slice(0,course.stages.length),
    course.stages.map((stage,i)=>["simple-proportion/"+(i+1),stage.title,...stage.topics]));
  assert.ok(!links.steps.some(([route])=>route.startsWith("grade-five-checkup")));
});

test("placing groups makes the correct quantity and can be undone",()=>{
  for(const item of questions.filter(item=>item.kind==="prop-load")) {
    const m=item.model;
    let s={};
    for(let pack=0;pack<m.target;pack++) s=board.act(s,"add-pack",m);
    assert.equal(s.packs,m.target);
    assert.equal(m.per*m.target,item.answer);
    assert.ok(board.check(item,s));
    assert.ok(!board.check(item,board.act(s,"remove-pack",m)));
  }
});

test("tables identify a quantity by multiplication and scale about a non-unit baseline",()=>{
  for(const item of questions.filter(item=>item.kind==="prop-table"||item.kind==="prop-scale")) {
    const {model}=item;
    if(item.kind==="prop-table") {
      assert.equal(item.answer,model.per*model.missing);
      assert.ok(model.rows.includes(1));
      assert.ok(model.rows.includes(model.missing));
    } else {
      const [base,result]=model.rows;
      assert.ok(base>1);
      assert.equal(result/base,item.answer);
      assert.equal((result*model.per)/(base*model.per),item.answer);
    }
  }
});

test("equal differences can occur with unequal ratios",()=>{
  let positive=false,negative=false;
  for(const item of questions.filter(item=>item.kind==="prop-assess")) {
    const [a,b,c]=item.model.amounts;
    assert.equal(b-a,c-b);
    const proportional=b===2*a&&c===3*a;
    assert.equal(item.answer,proportional?"なる":"ならない");
    positive||=proportional;
    negative||=!proportional;
  }
  assert.ok(positive&&negative);
});

test("word equations and inverse quantities use the supplied rate",()=>{
  for(const item of questions.filter(item=>item.kind==="prop-rule"||item.kind==="prop-inverse")) {
    if(item.kind==="prop-rule") {
      assert.equal(item.choices.length,3);
      assert.ok(item.choices.includes(item.answer));
      assert.ok(item.answer.includes("×"));
    } else {
      const [per,total]=[...item.story.matchAll(/\d+/g)].map(([n])=>Number(n)).slice(-2);
      assert.equal(total/per,item.answer);
    }
  }
});

test("review and retry ask new questions and do not retain the first guided task flag",()=>{
  const key=({story,prompt})=>JSON.stringify([story,prompt]);
  const earlier=new Set(course.stages.slice(0,-1).flatMap(stage=>stage.rows.flatMap((row,i)=>[row,data.variant(stage,i,"practice"),data.variant(stage,i,"retry")].map(key))));
  const independent=course.stages.at(-1);
  assert.ok(independent.solo);
  for(const row of independent.rows) assert.ok(!earlier.has(key(row)));
  for(const stage of course.stages) for(const [i,row] of stage.rows.entries()) {
    const retry=data.variant(stage,i,"retry");
    assert.equal(row.kind,retry.kind);
    assert.notDeepEqual(row,retry);
    assert.ok(!retry.guided);
  }
});

test("six checkup prompts use their real practice topic and accept flexible input",()=>{
  assert.equal(diagnostic.items.length,6);
  assert.deepEqual(diagnostic.items.map(item=>item.answer),["21",60,40,54,35,5]);
  for(const item of diagnostic.items) {
    const step=links.steps.find(([route])=>route===item.route);
    assert.ok(step.includes(item.topic));
    assert.equal(new URL(links.dbUrl(item.route,item.topic)).searchParams.get("topic"),item.topic);
    const formatted=item.choices?String(item.choices.indexOf(item.answer)):String(item.answer).replace(/\d/g,n=>String.fromCharCode(0xff10+Number(n)))+item.unit;
    assert.equal(diagnostic.parse(item,formatted,core.parseNumber),item.answer);
  }
  assert.equal(core.parseNumber("３倍","倍"),3);
  assert.equal(core.parseNumber("２袋","袋"),2);
  assert.equal(core.parseNumber("","cm"),null);
});
