"use strict";

const assert=require("node:assert/strict");
const test=require("node:test");
const data=require("../grade-five-measure-data.js");
const render=require("../grade-five-measure.js");
const all=Object.values(data.courses).flatMap(course=>course.stages.flatMap(stage=>
  stage.rows.flatMap((item,i)=>[item,data.variant(stage,i,"practice"),data.variant(stage,i,"retry")])));
const set=(...kinds)=>all.filter(item=>kinds.includes(item.kind));
const steps=(item,...actions)=>actions.reduce((state,action)=>render.act(state,action,item.model),{});
const digits=story=>[...story.matchAll(/\d+(?:\.\d+)?/g)].map(([value])=>Number(value));

test("same-area comparisons, reciprocal quantities, and the guided first question use a common base",()=>{
  for (const item of set("density")) {
    const [areaA,a,areaB,b]=digits(item.story);
    const difference=a*areaB-b*areaA;
    assert.equal(item.answer,difference===0?"同じ":difference>0?"A":"B");
  }
  for (const item of set("perArea","perPerson")) {
    const [people,area]=digits(item.story);
    assert.equal(item.answer,item.kind==="perArea"?people/area:area/people);
    assert.equal(item.unit,item.kind==="perArea"?"人/m²":"m²/人");
  }
  const item=set("densityTrace")[0];
  assert.ok(item.guided);
  assert.ok(!render.check(item,steps(item,"trace-a","trace-b","trace-pick-b")));
  assert.ok(render.check(item,steps(item,"trace-a","trace-b","trace-b","trace-pick-b")));
  assert.ok(!render.check(item,steps(item,"trace-a","trace-b","trace-b","trace-pick-a")));
});

test("same-time motion, rate, unit conversion, distance and time grade the right quantity",()=>{
  const seen = new Set();
  for (const item of set("motion")) {
    const {rate,other,seconds}=item.model;
    assert.ok(!render.check(item,{time:seconds-1,guess:item.answer}));
    const correct=rate===other?"同じ":rate>other?"A":"B";
    seen.add(correct);
    assert.ok(render.check(item,{time:seconds,guess:correct}));
    assert.ok(!render.check(item,steps(item,...Array(seconds).fill("time-next"),"race-"+correct,"time-back")));
  }
  assert.deepEqual(seen,new Set(["A","B","同じ"]));
  for (const item of set("speed","convert","distance","time")) {
    const [a,b]=digits(item.story);
    if (item.kind==="convert" && item.choices) {
      assert.equal(a*60,b);
      assert.equal(item.answer,"同じ");
    } else if (item.kind==="convert") {
      assert.equal(item.answer,item.story.includes("km")?a*1000/60:a*60);
    } else if (item.kind==="distance") {
      assert.equal(item.answer,a*b);
    } else {
      assert.equal(item.answer,a/b);
    }
  }
});

test("only the perpendicular height passes; cutting and doubling require the actual operation",()=>{
  for (const item of set("height")) {
    assert.equal([0,1,2].filter(i=>render.check(item,steps(item,"height-"+i))).length,1);
    assert.ok(!render.check(item,{}));
    if (item.guided) assert.ok(item.model.trace);
  }
  for (const item of set("cut","double")) {
    assert.ok(!render.check(item,{}));
    if (item.kind==="cut") {
      assert.ok(!render.check(item,steps(item,"cut")));
      assert.ok(render.check(item,steps(item,"cut","move")));
      assert.ok(!render.check(item,steps(item,"cut","move","cut")));
    } else {
      assert.ok(render.check(item,steps(item,"double")));
      assert.ok(!render.check(item,steps(item,"double","double")));
    }
  }
});

test("area formula values are consistent with the original dimensions of parallelogram, triangle, trapezoid, rhombus and composite region",()=>{
  for (const item of set("para","triArea","trapArea","kiteArea","composite","sameBase")) {
    const [a,b,c,d]=digits(item.story);
    switch (item.kind) {
      case "para": assert.equal(item.answer,a*b); break;
      case "triArea": case "kiteArea": assert.equal(item.answer,a*b/2); break;
      case "trapArea": assert.equal(item.answer,(a+b)*c/2); break;
      case "composite": assert.equal(item.answer,a*b-c*d); break;
      case "sameBase": assert.equal(item.answer,a*b*c/2); break;
    }
    assert.equal(new Set(item.equation.choices).size,2);
  }
});

test("units preserve the meaning of rates, lengths, times and square units",()=>{
  const {parseNumber}=require("../grade-five-data.js");
  for(const [raw,unit,value] of [["１２．５ ｍ／分","m/分",12.5],["５ m／秒","m/秒",5],["２ 人/m²","人/m²",2],
    ["３ m²/人","m²/人",3],["６．５ｃｍ²","cm²",6.5],["１２ cm^2","cm²",12],["１８分","分",18],["１２m","m",12],
    ["１２ m²/人","人/m²",null],["４m/秒","m/分",null],["４cm","cm²",null],["４cm²","m",null]]) {
    assert.equal(parseNumber(raw,unit),value);
  }
});

test("initial and transfer prompts are unique apart from the intentionally fixed introduction",()=>{
  const signature=item=>JSON.stringify([item.kind,item.story,item.model,item.answer]);
  for (const course of Object.values(data.courses)) {
    const rows=course.stages.flatMap(stage=>stage.rows);
    assert.equal(rows.length,course===data.courses["unit-speed"]?30:31);
    assert.equal(new Set(rows.map(signature)).size,rows.length);
    for (const stage of course.stages) for (const [i,item] of stage.rows.entries()) {
      assert.equal(data.hints[item.kind].length,4);
      if (!item.guided) assert.equal(new Set([item,data.variant(stage,i,"practice"),data.variant(stage,i,"retry")].map(signature)).size,3);
    }
  }
});

test("time-unit models preserve the target and distance tape grows one minute at a time",()=>{
  const course=data.courses["unit-speed"];
  const [second,hour,compareRate]=course.stages[5].rows;
  assert.ok([second,hour,compareRate].every(item=>item.model?.kind==="speed-conversion"));
  const secondState=steps(second,"model-time-scale");
  assert.match(render.draw(second.model,secondState),/60秒/);
  assert.match(render.draw(second.model,secondState),/□ m/);
  assert.equal(steps(hour,"model-time-scale").timeScale,undefined);
  const time=steps(hour,"model-metres","model-time-scale");
  assert.match(render.draw(hour.model,time),/60分/);
  assert.match(render.draw(hour.model,time),new RegExp(String(hour.model.km*1000)+" m"));
  assert.equal(steps(hour,"model-metres","model-time-scale","model-metres").timeScale,false);
  const distance=course.stages[6].rows[0];
  const model=distance.model;
  assert.equal(model.kind,"distance-tape");
  const moved=steps(distance,"model-add-minute","model-add-five","model-back-minute");
  assert.equal(moved.minutes,5);
  assert.match(render.draw(model,moved),/5 \/ 8分ぶん/);
  assert.equal(steps(distance,...Array(20).fill("model-add-minute")).minutes,model.duration);
  assert.equal(steps(distance,"model-back-minute").minutes,0);
  const solo=course.stages.at(-1).rows;
  assert.ok(solo.filter(x=>["convert","distance"].includes(x.kind)).every(x=>x.model===null));
});
