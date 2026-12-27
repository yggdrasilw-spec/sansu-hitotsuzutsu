"use strict";

const assert=require("node:assert/strict");
const {test}=require("node:test");
const {courses,parseTenths,showTenths}=require("../review-decimal-data.js");
const registry=require("../db-links.js");
const lessonRows=id=>courses[id].stages.flatMap(s=>s.rows);
const numeric=row=>row.steps.filter(q=>q.type==="number").at(-1);

test("review uses fresh solo questions and each mistake has an existing practice route",()=>{
  const course=courses["review-three"], all=lessonRows("review-three");
  assert.equal(all.length,20);
  assert.equal(new Set(all.map(row=>row.key)).size,20);
  assert.equal(course.stages.at(-1).rows.length,8);
  assert.ok(course.stages.at(-1).solo);
  for(const row of all){
    assert.ok(registry.exerciseSteps.some(([id])=>id===row.practice[0]),row.practice[0]);
    const [kind,...fields]=row.key.split(":");
    const params=fields.map(Number), [a,b,c,d,x,y]=params;
    let result;
    if(kind==="review-div"){
      assert.ok(b>0 && a%b===0);
      result=a/b;
    }else if(kind==="review-time"){
      result=(c*60+d)-(a*60+b);
      assert.equal(row.aid.parts.reduce((sum,n)=>sum+n,0),result);
      assert.ok(result>0 && result<60);
    }else if(kind==="review-circle") result=fields[1]==="diameter"?2*a:a;
    else if(kind==="review-place") result=a;
    else if(kind==="review-graph"){
      const values=[a,b,c];
      assert.ok(d>0 && values.every(n=>n%d===0));
      result=Math.abs(values[x]-values[y]);
    }
    assert.equal(numeric(row).answer,result,row.key);
  }
});

test("decimal unit tasks preserve integers, tenths, 1 L = 10 dL, and novel independent readings",()=>{
  const course=courses["decimal-meaning"], all=lessonRows("decimal-meaning");
  assert.equal(all.length,25);
  assert.equal(new Set(all.map(row=>row.key)).size,25);
  assert.equal(course.stages.at(-1).rows.length,2);
  assert.ok(course.stages.at(-1).rows.every(row=>row.steps.every(q=>q.type==="number")));
  for(const row of all){
    const [kind,...fields]=row.key.split(":");
    const [a,b,c]=fields.map(Number);
    const question=numeric(row);
    if(kind==="decimal-line"){
      assert.ok(c>0&&c<b);
      assert.equal(question.answer,a+c);
      assert.equal(row.picture.to-row.picture.from,b);
    }else if(kind==="same-point"){
      assert.deepEqual([row.picture.from,row.picture.to,row.picture.index,row.picture.count],[0,10,a,10]);
      const responses=new Map(row.steps.filter(q=>q.type==="number").map(q=>[q.format,q.answer]));
      assert.equal(responses.get("tenths"),a);
      assert.equal(responses.get("fraction"),a+"/10");
      continue;
    }else assert.equal(question.answer,a);
    if(question.format==="tenths") assert.equal(parseTenths(showTenths(question.answer)+question.unit,question.unit),question.answer);
    if(row.aid.kind==="decimalStrip") assert.ok(row.aid.target>=0 && row.aid.target<=row.aid.units*10);
  }
});

test("decimal input accepts full-width, equivalent decimal forms and units without rounding",()=>{
  assert.equal(parseTenths("０．７Ｌ","L"),7);
  assert.equal(parseTenths("2.00"),20);
  assert.equal(parseTenths("1.30 cm","cm"),13);
  assert.equal(parseTenths("0"),0);
  assert.equal(parseTenths("2"),20);
  for(const text of ["","0.04","1.","-1","1..2","1,2","3dL","9999999999999999999999"])
    assert.equal(parseTenths(text,"L"),null,text);
});
