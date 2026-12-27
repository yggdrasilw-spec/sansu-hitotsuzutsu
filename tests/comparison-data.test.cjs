"use strict";

const assert=require("node:assert/strict");
const {test}=require("node:test");
const {courses}=require("../comparison-data.js");
const rows=id=>courses[id].stages.flatMap(stage=>stage.rows);
const numeric=row=>row.steps.filter(step=>step.type==="number");

test("short independent checks have fresh authored values and retain only the necessary representations",()=>{
  for(const [id,course] of Object.entries(courses)){
    const all=course.stages.flatMap(stage=>stage.rows), solo=course.stages.at(-1);
    assert.equal(course.stages.length,6);
    const newItems=id==="bar-table"?4:0;
    assert.equal(all.length,21+newItems);
    assert.equal(new Set(all.map(row=>row.key)).size,all.length);
    assert.equal(solo.rows.length,6+newItems/2);
    assert.ok(solo.solo);
    for(const row of solo.rows) assert.ok(row.steps.every(step=>step.type!=="model"));
    for(const row of all) for(const step of row.steps.filter(s=>s.type==="choice")){
      assert.equal(step.labels.filter(label=>label===step.answer).length,1);
    }
  }
});

test("base, compared quantity, ratio and inverse agree for both display orders and one times",()=>{
  const pool=rows("times-comparison");
  for(const row of pool){
    const [base,ratio]=row.key.split(":").slice(1).map(Number);
    assert.ok(ratio>=1&&base>0);
    for(const q of numeric(row)){
      if(q.unit==="倍") assert.equal(q.answer,ratio);
      else if(row.aid.kind==="timesUnknown") assert.equal(q.answer,base);
      else assert.equal(q.answer,ratio*base);
    }
    for(const q of row.steps.filter(step=>step.type==="choice")){
      if(q.prompt.includes("1倍")) assert.equal(q.answer,row.aid.a);
      else assert.equal(q.answer,ratio*base+" ÷ "+base);
    }
    if(row.steps[0].type==="model") assert.equal(row.steps[0].model.target,ratio);
  }
  assert.ok(pool.some(row=>row.key.endsWith(":1")));
  assert.ok(pool.some(row=>row.story.startsWith(row.aid.b)&&row.aid.kind==="times"));
});

test("classification preserves every card and explicitly records the absent category as zero",()=>{
  let zero=false;
  for(const {steps} of rows("bar-table").filter(row=>row.key.startsWith("classify"))){
    const p=steps[0].model;
    assert.equal(p.target,p.items.length);
    assert.ok(p.items.every(i=>Number.isInteger(i)&&i>=0&&i<p.names.length));
    const category=p.names.findIndex(n=>steps[1].prompt.startsWith(n));
    const count=p.items.reduce((n,i)=>n+Number(i===category),0);
    assert.equal(steps[1].answer,count);
    zero ||= count===0;
  }
  assert.ok(zero);
});

test("bar construction and reading preserve scale, absence, ties and category labels",()=>{
  const graphs=rows("bar-table").filter(row=>row.key.startsWith("chart:"));
  const scales=new Set(),zeroAnswers=[],tieAnswers=[];
  for(const row of graphs){
    const [,a,b,c,scale]=row.key.split(":").slice(1).map(Number);
    const p=row.picture;
    scales.add(scale);
    assert.deepEqual(p.values,[a,b,c]);
    assert.ok(p.values.every(n=>n>=0&&n%scale===0));
    if(p.kind!=="table") assert.ok(p.maxTicks>=Math.max(a,b,c)/scale);
    if(p.kind==="drawBars"){
      assert.equal(row.steps[0].answer,String(p.values[p.category]));
      assert.ok(row.steps[0].labels.includes("0"));
      assert.equal(row.aid.omit,p.category);
      assert.deepEqual(row.complete.values,p.values);
    }
    for(const q of numeric(row)){
      if(q.prompt.startsWith("目盛り")) assert.equal(q.answer,scale);
      else {
        const referenced=p.names.flatMap((name,i)=>q.prompt.includes(name)?[p.values[i]]:[]);
        assert.ok(referenced.length===1||referenced.length===2);
        const [x,y]=referenced;
        const expected=y===undefined?x:q.prompt.includes("あわせた")?x+y:Math.abs(x-y);
        assert.equal(q.answer,expected);
        if(expected===0) zeroAnswers.push(q);
        if(y!==undefined&&x===y) tieAnswers.push(q);
      }
    }
  }
  for(const stage of [courses["bar-table"].stages[3],courses["bar-table"].stages[5]]){
    const large=stage.rows.filter(row=>row.picture?.kind==="drawBars"&&row.picture.scale>=20);
    assert.deepEqual(large.map(row=>row.picture.scale),[20,50]);
    assert.ok(large.every(row=>row.steps[0].answer!=="0"&&row.steps[0].labels.includes(row.steps[0].answer)));
  }
  assert.ok(scales.has(2)&&scales.has(5)&&scales.has(10));
  assert.ok(zeroAnswers.length>=3);
  assert.ok(tieAnswers.length>=2);
});
