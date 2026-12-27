"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const number=require("../g2-number-operations.js");
const box=require("../box-data.js");

test("classification must preserve each card, use all possible equal groups in each category, and record the total",()=>{
  for(const q of number.units["g2-sort-groups"].items){
    const d={number:number.state(q,false),answers:{sum:String(q.cards.length)}};
    for(const [i,kind] of [...q.cards].entries()){
      number.act(q,d,"sortpick",i);
      number.act(q,d,"sortput",Number(kind));
    }
    assert.equal(number.correct(q,d),false);
    for(const kind of [0,1]){
      const count=[...q.cards].filter(card=>Number(card)===kind).length;
      for(let g=0;g<Math.floor(count/q.size);g++)number.act(q,d,"sortgroup",kind);
    }
    assert.equal(number.correct(q,d),true);
    d.answers.sum=String(q.cards.length-1);
    assert.equal(number.correct(q,d),false);
    d.answers.sum=String(q.cards.length);
    number.act(q,d,"sortundo",0,"0");
    assert.equal(number.correct(q,d),false);
  }
});

test("inverse calculations require the joined and swapped parts, correct removal, and both differences",()=>{
  for(const q of number.units["g2-inverse-parts"].items){
    const [a,b]=q.parts;
    const d={number:number.state(q,false),answers:{
      forward:String(a+b),swapped:String(a+b),remain:String(q.parts[1-q.take]),part:String(q.parts[q.take]),
    }};
    assert.equal(number.correct(q,d),false);
    number.act(q,d,"inverse",1);
    number.act(q,d,"inverse",2);
    number.act(q,d,"inverse",3,String(1-q.take));
    assert.equal(number.correct(q,d),false);
    number.act(q,d,"inverse",3,String(q.take));
    assert.equal(number.correct(q,d),true);
    d.answers.part=d.answers.remain;
    assert.equal(number.correct(q,d),false);
  }
});

test("each new box accepts interchangeable matching faces, requires all six panels, and checks opposite-face removal",()=>{
  for(const stage of box.stages.slice(6))for(const q of stage.rows){
    const b=box.buildState(q);
    assert.equal(box.built(q,b),false);
    const pairs=q.panels.map(shape=>shape.slice().sort((a,b)=>a-b).join("×"));
    assert.equal(new Set(pairs).size,3);
    assert.ok(pairs.every(shape=>pairs.filter(panel=>panel===shape).length===2));
    for(let slot=0;slot<6;slot++){
      if(b.slots[slot])continue;
      const next=q.panels.flatMap((_,panel)=>[false,true]
        .filter(turned=>!b.slots.some(entry=>entry?.panel===panel)&&box.fits(q,slot,panel,turned))
        .map(turned=>({panel,turned})))[0];
      assert.ok(next);
      assert.equal(box.fits(q,slot,next.panel,!next.turned),false);
      b.slots[slot]=next;
    }
    assert.equal(box.built(q,b),true);
    assert.equal(box.issueFor(q,"build",{build:b}),"buildmissing");
    b.opening=true;
    b.removed=q.remove.slice(0,1);
    assert.equal(box.issueFor(q,"build",{build:b}),"buildremove");
    b.removed=q.remove.slice().reverse();
    assert.equal(box.issueFor(q,"build",{build:b}),"");
    b.slots[q.remove[1]]=b.slots[q.remove[0]];
    assert.equal(box.built(q,b),false);
  }
});
