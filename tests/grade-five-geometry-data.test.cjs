"use strict";

const assert=require("node:assert/strict");
const test=require("node:test");
const data=require("../grade-five-geometry-data.js");
const geometry=require("../grade-five-geometry.js");
const byKind=kind=>Object.values(data.courses).flatMap(course=>course.stages.flatMap(stage=>stage.rows)).filter(item=>item.kind===kind);
const solve=(item,actions)=>actions.reduce((s,name)=>geometry.act(s,name,item.model),{});

test("rotation and reflection preserve all edge lengths and require matching all three vertices",()=>{
  for (const kind of ["rotation","reflection"]) for (const item of byKind(kind)) {
    const original=item.model.source;
    const transformed=original.map(p=>data.turn(p,item.model.quarter,item.model.mirror));
    for (let i=0;i<3;i++) {
      const length=(pts)=>Math.hypot(pts[i][0]-pts[(i+1)%3][0],pts[i][1]-pts[(i+1)%3][1]);
      assert.equal(length(original),length(transformed));
    }
    const answers=[];
    for (const aligned of [false,true]) for (const mirror of [false,true]) for (let quarter=0;quarter<4;quarter++) {
      if (geometry.check(item,{aligned,mirror,quarter})) answers.push({aligned,mirror,quarter});
    }
    assert.equal(answers.length,1);
    assert.equal(answers[0].aligned,true);
    assert.equal(answers[0].mirror,kind==="reflection");
    const q=answers[0].quarter;
    assert.ok(geometry.check(item,solve(item,["align",...(answers[0].mirror?["flip"]:[]),...Array(q).fill("turn")])));
  }
});

test("correspondence, folding, and equal-area counterexamples ask distinct geometric questions",()=>{
  for (const kind of ["point","edge","angle"]) for (const item of byKind(kind)) {
    const {names,index}=item.model;
    assert.equal(item.answer,kind==="edge"?names[index]+names[(index+1)%3]:names[index]);
    assert.equal(new Set(item.choices).size,3);
  }
  for (const item of byKind("fold")) {
    assert.equal(item.answer==="重なる",item.model.x===item.model.other);
    assert.equal(solve(item,["fold","fold"]).folded,false);
    assert.equal(solve(item,["fold","fold"]).triedFold,true);
  }
  for (const item of byKind("judge")) {
    const {a,b,c,d}=item.model;
    assert.equal(a*b,c*d);
    assert.equal(item.answer==="合同",Math.min(a,b)===Math.min(c,d) && Math.max(a,b)===Math.max(c,d));
  }
});

test("construction has one valid location for the two prescribed lengths, including boundary candidates",()=>{
  const c=data.courses.congruence.stages.find(s=>s.rows[0].kind==="construction");
  for (const [index,base] of c.rows.entries()) for (const item of [base,data.variant(c,index,"practice"),data.variant(c,index,"retry")]) {
    const {a,b,base:span,x,y}=item.model;
    assert.equal(a*a,x*x+y*y);
    assert.equal(b*b,(span-x)**2+y*y);
    assert.ok(Math.abs(a-b)<span && span<a+b);
    assert.ok(!geometry.check(item,{}));
    assert.equal([0,1,2,3].filter(i=>geometry.check(item,solve(item,["choose-"+i]))).length,1);
  }
});

test("regular polygon vertices are equally separated through the closing interval; a full turn unrolls a circumference",()=>{
  for (const item of byKind("orbit")) {
    const {n,start}=item.model;
    const picks=Array.from({length:n-1},(_,i)=>(start+(i+1)*12/n)%12);
    assert.ok(!geometry.check(item,{marks:picks.slice(1)}));
    assert.ok(!geometry.check(item,{marks:[...picks.slice(1),(picks[0]+1)%12]}));
    assert.ok(geometry.check(item,solve(item,picks.map(i=>"orbit-"+i))));
    assert.equal(360/n,(12/n)*30);
  }
  for (const item of byKind("roll")) {
    assert.ok(!geometry.check(item,solve(item,["roll","roll","roll"])));
    assert.ok(geometry.check(item,solve(item,["roll","roll","roll","roll","roll"])));
    assert.ok(!geometry.check(item,solve(item,["roll","roll","roll","roll","back"])));
  }
  for (const item of byKind("axis")) assert.equal(item.answer,item.model.labels[1]);
  for (const item of byKind("classify")) assert.equal(item.answer==="正多角形",item.model.shape===0);
});

test("circumference uses a diameter and the stated decimal approximation; inverse uses the same exact scale",()=>{
  for (const item of byKind("perimeter")) {
    const cm=Number(item.story.match(/\d+(\.\d+)?(?= cm)/)[0]);
    const diameter=item.story.includes("半径")?2*cm:cm;
    assert.equal(Math.round(item.answer*100),diameter*314);
  }
  for (const item of byKind("diameter")) {
    const cm=Number(item.story.match(/\d+(\.\d+)?(?= cm)/)[0]);
    assert.equal(Math.round(cm*100),item.answer*314);
  }
});

test("authored first questions are distinct from each other and their supported and independent replacements",()=>{
  const signature=item=>JSON.stringify([item.story,item.prompt,item.model,item.answer]);
  for (const course of Object.values(data.courses)) {
    const rows=course.stages.flatMap(stage=>stage.rows);
    assert.equal(new Set(rows.map(signature)).size,rows.length);
    for (const stage of course.stages) for (const [i,item] of stage.rows.entries()) {
      assert.equal(data.prompts[item.kind].length,4);
      const practice=data.variant(stage,i,"practice"), retry=data.variant(stage,i,"retry");
      assert.equal(new Set([item,practice,retry].map(signature)).size,3);
    }
  }
});
