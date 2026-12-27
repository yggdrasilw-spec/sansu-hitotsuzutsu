"use strict";
const assert=require("node:assert/strict");
const test=require("node:test");
const {items}=require("../foundation-operations-data.js")["equation-scene"];
const {draft,correct}=require("../foundation-operations.js");
const {dbUrl}=require("../db-links.js");

test("the guided scene and two fresh situations preserve start, direction and change",()=>{
  const [guided,...independent]=items;
  assert.equal(correct(guided,draft(guided)),false);
  assert.equal(correct(guided,{...draft(guided),sceneStep:3}),true);
  assert.deepEqual(independent.map(q=>Math.sign(q.change)),[1,-1]);
  for(const q of independent){
    const candidates=q.options.map(([start,change],i)=>{
      assert.ok(start+change>=0);
      return correct(q,{...draft(q),sceneChoice:i,sceneStep:3});
    });
    assert.equal(candidates.filter(Boolean).length,1);
    const right=candidates.indexOf(true);
    assert.equal(correct(q,{...draft(q),sceneChoice:right,sceneStep:2}),false);
    assert.ok(q.options.some(([start,change],i)=>i!==right&&start+change===q.start+q.change));
    assert.notEqual(q.start,guided.start);
  }
  assert.equal(new URL(dbUrl("equation-scene/1")).searchParams.get("topic"),"tb-x1-read-expression");
});
