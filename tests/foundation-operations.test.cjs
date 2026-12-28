"use strict";
const assert = require("node:assert/strict");
const test = require("node:test");
const data = require("../foundation-operations-data.js");
const {correct,draft} = require("../foundation-operations.js");
const {steps,dbUrl} = require("../db-links.js");

test("equal-length tiles must cover every part once, with both ends aligned",()=>{
  for (const q of data["measure-tiles"].items) {
    const d = draft(q);
    const n = q.length/q.size;
    d.answers.tiles = String(n);
    d.pieces = Array.from({length:n},(_,i)=>q.start+i*q.size);
    assert.equal(correct(q,d),true);
    d.pieces[0]++;
    assert.equal(correct(q,d),false);
  }
});

test("the area comparison excludes white cells and tests both directions and equality",()=>{
  for (const q of data["cover-colour"].items) {
    const d = draft(q);
    d.tiles = [q.left.slice(),q.right.slice()];
    d.answers.compare = String(Math.sign(q.left.length-q.right.length));
    assert.equal(correct(q,d),true);
    d.tiles[0][0] = Array.from({length:9},(_,i)=>i).find(i=>!q.left.includes(i));
    assert.equal(correct(q,d),false);
  }
});

test("bundle sizes, unique tokens, and leftovers are independently checked",()=>{
  for (const q of data["make-units"].items) {
    const d = draft(q);
    const n = Math.floor(q.total/q.unit);
    d.groups = Array.from({length:n},(_,b)=>Array.from({length:q.unit},(_,i)=>b*q.unit+i));
    d.answers = {groups:String(n),loose:String(q.total%q.unit)};
    assert.equal(correct(q,d),true);
    d.groups[1][0] = d.groups[0][0];
    assert.equal(correct(q,d),false);
  }
});

test("choosing a mixed operation assesses the situation before the numerical value",()=>{
  const items=data["choose-operation"].items;
  assert.deepEqual(new Set(items.slice(1).map(q=>q.op)),new Set([0,1,2]));
  assert.equal(new Set(items.map(q=>q.story)).size,items.length);
  for(const q of items){
    const d=draft(q);
    d.answers={op:String(q.op),total:String([q.a+q.b,q.a-q.b,q.a*q.b][q.op])};
    assert.equal(correct(q,d),true);
    d.answers.op=String((q.op+1)%3);
    assert.equal(correct(q,d),false);
  }
  assert.ok(steps.find(([route])=>route==="choose-operation/1").includes("tb-o2-mul-meaning"));
});

test("guided story tiles keep each group distinct before reading the expression",()=>{
  const q=data["choose-operation"].items[0];
  const guided=draft(q,true);
  guided.answers={op:"2",total:String(q.a*q.b)};
  assert.equal(correct(q,guided),false);
  guided.storyGroups=[3,2,0,1];
  assert.equal(correct(q,guided),true);
  guided.storyGroups=[3,2,0,0];
  assert.equal(correct(q,guided),false);
  guided.storyGroups=[3,2,0,4];
  assert.equal(correct(q,guided),false);
  const independent=draft(data["choose-operation"].items[2]);
  assert.equal(independent.storyGroups,undefined);
});

test("the three original operations return to their exact canonical topic",()=>{
  for(const [id,topic] of Object.entries({
    "measure-tiles":"tb-me1-arbitrary-unit",
    "cover-colour":"tb-me1-area-compare",
    "make-units":"tb-m-unitize",
  })){
    assert.equal(data[id].items.length,3);
    assert.ok(steps.find(([route])=>route===id+"/1").includes(topic));
    assert.equal(new URL(dbUrl(id+"/1")).searchParams.get("topic"),topic);
  }
});
