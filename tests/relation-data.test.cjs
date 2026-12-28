
"use strict";
const assert = require("node:assert/strict");
const {test} = require("node:test");
const {courses,steps,target,options,number,checkEquation,equation} = require("../relation-data.js");

test("division preserves the original amount and uses maximal equal groups",()=>{
  const {stages} = courses["division-remainder"];
  const definitions = new Set();
  const decisions = new Set();
  for (const stage of stages) {
    for (const p of stage.rows) {
      const {n,d,q,r} = p;
      assert.ok(Number.isInteger(n) && n>=0 && Number.isInteger(d) && d>0);
      assert.equal(d*q+r,n);
      assert.ok(r>=0 && r<d);
      assert.equal(q,Math.floor(n/d));
      if (p.kind==="judge") {
        const expected = n-p.shownGroups*d>=d ? "more" : "stop";
        assert.equal(target(p,"judge"),expected);
        decisions.add(expected);
      }
      if (p.kind==="full") assert.equal(target(p,"context"),Math.floor(n/d));
      if (p.kind==="all") assert.equal(target(p,"context"),Math.ceil(n/d));
      const key = [n,d,p.kind].join("/");
      assert.ok(!definitions.has(key),key);
      definitions.add(key);
      if (stage.solo) {
        assert.ok(!stages.slice(0,-1).flatMap(s=>s.rows).some(example=>example.n===n && example.d===d));
        assert.ok(steps(stage,p).every(step=>!["group","share","judge"].includes(step)));
      }
    }
  }
  assert.deepEqual([...decisions].sort(),["more","stop"]);
  const [full,all] = stages[4].rows;
  assert.equal(full.q,all.q);
  assert.equal(full.r,all.r);
  assert.equal(target(all,"context")-target(full,"context"),1);
});

test("unknowns and inverse operations are consistent across guided and independent forms",()=>{
  const {stages} = courses["unknown-equation"];
  const guided = new Set();
  const soloShapes = new Set();
  for (const stage of stages) {
    for (const p of stage.rows) {
      const [a,b,c] = p.values;
      assert.equal(c,p.op==="+"?a+b:a*b);
      assert.equal(target(p,"answer"),p.values[p.blank]);
      assert.equal(target(p,"inverse"),p.blank===2?(p.op==="+"?"＋":"×"):(p.op==="+"?"−":"÷"));
      assert.equal(options(p,"equation").filter(([,label])=>label===equation(p)).length,1);
      const known = p.values.filter((_,i)=>i!==p.blank).sort((x,y)=>x-y);
      for(const [,label] of options(p,"equation")){
        assert.equal((label.match(/□/g)||[]).length,1);
        assert.deepEqual(label.match(/\d+/g).map(Number).sort((x,y)=>x-y),known);
      }
      assert.equal(checkEquation(p,equation(p)),"");
      assert.equal(checkEquation(p,equation(p,true)),"format");
      assert.equal(checkEquation(p,equation({...p,blank:(p.blank+1)%3})),"relation");
      assert.ok(!p.story.includes("□"));
      const quantitySet = JSON.stringify([p.op,...p.values]);
      if (stage.solo) {
        assert.ok(!guided.has(quantitySet));
        assert.ok(steps(stage,p).includes("write"));
        soloShapes.add(p.op+p.blank);
      } else guided.add(quantitySet);
    }
  }
  assert.equal(soloShapes.size,6);
  const p = stages[0].rows[0];
  assert.equal(checkEquation(p,"８ ＋ １４ ＝ □"),"");
  assert.equal(checkEquation(p,"１４×８＝□"),"relation");
});

test("number entry accepts equivalent full-width digits and the requested unit",()=>{
  assert.equal(number(" １２ 枚","まい"),12);
  assert.equal(number("０こ","こ"),0);
  assert.equal(number("３組","こ"),null);
  assert.equal(number("５こ","つ"),null);
  assert.equal(number(""),null);
});
