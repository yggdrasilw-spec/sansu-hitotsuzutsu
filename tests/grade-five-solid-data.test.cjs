"use strict";

const assert=require("node:assert/strict");
const test=require("node:test");
const data=require("../grade-five-solid-data.js");
const ui=require("../grade-five-solid.js");
const {parseNumber}=require("../grade-five-data.js");
const stages=Object.values(data.courses).flatMap(c=>c.stages);
const all=stages.flatMap(stage=>stage.rows.flatMap((item,i)=>[item,data.variant(stage,i,"practice"),data.variant(stage,i,"retry")]));
const byKind=(...kinds)=>all.filter(item=>kinds.includes(item.kind));
const steps=(item,...actions)=>actions.reduce((s,action)=>ui.act(s,action,item.model),{});
const nums=story=>[...story.matchAll(/\d+/g)].map(([n])=>Number(n));

test("unit cubes, rows and layers are three different operations with reachable exact states",()=>{
  for(const item of byKind("unit-cubes","layer-grid","stack")) {
    assert.ok(!ui.check(item,{}));
    const limit=item.kind==="unit-cubes"?item.answer:item.kind==="layer-grid"?item.model.rows:item.model.height-1;
    const op=item.kind==="unit-cubes"?"unit":item.kind==="layer-grid"?"row":"layer";
    const correct=steps(item,...Array(limit).fill(op+"-add"));
    assert.ok(ui.check(item,correct));
    assert.ok(!ui.check(item,ui.act(correct,op+"-back",item.model)));
    assert.equal(ui.check(item,ui.act(correct,op+"-add",item.model)),true);
  }
});

test("visible voxel faces are not counted as separate unit cubes",()=>{
  const m={family:"solid",kind:"stack",width:3,rows:2,height:2};
  const svg=ui.draw(m,{layers:2},0);
  const count=(className)=>[...svg.matchAll(new RegExp('class="'+className+'"','g'))].length;
  assert.equal(count("solid-top"),6);
  assert.equal(count("solid-right"),4);
  assert.equal(count("solid-left"),6);
  assert.notEqual(6+4+6,3*2*2);
  assert.equal(ui.check({control:"stack",model:m},{layers:2}),true);
});

test("volume, layer counts, three-axis unit conversion and inside capacity use separate formulas",()=>{
  for(const item of byKind("volume-layer","volume-formula","volume-proportion","volume-unit","volume-capacity")) {
    const [a,b,c,d,e,f]=nums(item.story.replace(/cm³|m³/g,""));
    if(item.kind==="volume-layer") assert.equal(item.answer,a*b);
    if(item.kind==="volume-formula") {
      assert.equal(item.answer,item.story.includes("立方体")?b**3:a*b*c);
      assert.notEqual(item.equation.answer,item.equation.choices.find(x=>x!==item.equation.answer));
    }
    if(item.kind==="volume-proportion") assert.equal(item.answer,d/c);
    if(item.kind==="volume-unit") assert.equal(item.answer,item.unit==="cm³"?a*100**3:a/100**3);
    if(item.kind==="volume-capacity") {
      assert.equal(item.answer,a*b*c);
      assert.notEqual(item.answer,d*e*f);
    }
  }
});

test("volume fields normalize full-width text and reject length, area, and wrong cubic units",()=>{
  for(const [raw,unit,expected] of [
    ["１２ ｃｍ３","cm³",12],["24 cm^3","cm³",24],["24 立方センチメートル","cm³",24],
    ["５ ｍ³","m³",5],["１２ ｍＬ","mL",12],["１２ ミリリットル","mL",12],
    ["３個","こ",3],["４枚","枚",4],["５本","本",5],["１２ cm²","cm³",null],
    ["１２ cm","cm³",null],["１２ m³","cm³",null],["１２ cm³","mL",null],
  ]) assert.equal(parseNumber(raw,unit),expected,raw);
});

test("base faces are a pair, and labels and rotation cannot be memorized",()=>{
  const pairs=new Set();
  for(const item of byKind("base-faces")) {
    const {bases,side,faces}=item.model;
    assert.equal(new Set([...bases,side]).size,3);
    assert.ok(!ui.check(item,{faces:[bases[0]]}));
    assert.ok(!ui.check(item,{faces:[bases[0],side]}));
    assert.ok(ui.check(item,steps(item,...bases.map(face=>"face-"+faces.indexOf(face)))));
    pairs.add([...bases].sort().join(""));
  }
  assert.equal(pairs.size,3);
  for(const item of byKind("side-count","prism-edges")) if(item.model) {
    assert.equal(item.answer,item.model.n*(item.kind==="side-count"?1:3));
  }
});

test("nets require one connected base at each end and a real unfold-refold before classifying",()=>{
  for(const item of byKind("attach-net")) {
    const last=item.model.n-1;
    assert.ok(!ui.check(item,steps(item,"edge-top-0","edge-top-"+last)));
    assert.ok(!ui.check(item,{edges:["top-0","bottom-"+item.model.n]}));
    assert.ok(ui.check(item,steps(item,"edge-top-0","edge-bottom-"+last)));
    const s=steps(item,"edge-top-0","edge-bottom-"+last);
    assert.ok(!ui.check(item,ui.act(s,"detach",item.model)));
    const picture=ui.draw(item.model,s,0);
    assert.equal([...picture.matchAll(/<rect /g)].length,item.model.n);
    assert.equal([...picture.matchAll(/<polygon /g)].length,2);
  }
  for(const item of byKind("fold-net")) {
    const pos=item.choices.indexOf(item.answer);
    assert.ok(!ui.check(item,steps(item,"fold","shape-"+pos)));
    assert.ok(!ui.check(item,steps(item,"unfold","shape-"+pos)));
    assert.ok(ui.check(item,steps(item,"unfold","fold","shape-"+pos)));
  }
  for(const item of byKind("cylinder-width")) {
    assert.equal(item.answer,"底面の 円周");
  }
});

test("each introduced exercise and each individual supported/retry pair represent distinct data",()=>{
  const signature=item=>JSON.stringify([item.kind,item.story,item.model,item.answer]);
  for(const course of Object.values(data.courses)) {
    const first=course.stages.flatMap(stage=>stage.rows);
    assert.equal(new Set(first.map(signature)).size,first.length);
    for(const stage of course.stages) for(const [i,item] of stage.rows.entries()) {
      assert.equal(data.hints[item.kind].length,4);
      if(!item.guided) assert.equal(
        new Set([item,data.variant(stage,i,"practice"),data.variant(stage,i,"retry")].map(signature)).size,3,
        stage.title+" / "+item.story);
    }
  }
});
