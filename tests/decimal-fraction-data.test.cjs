"use strict";

const assert=require("node:assert/strict");
const {test}=require("node:test");
const {courses,parseFraction}=require("../decimal-fraction-data.js");
const {parseTenths,showTenths}=require("../review-decimal-data.js");
const {widths}=require("../fraction-data.js");
const all=id=>courses[id].stages.flatMap(stage=>stage.rows);

test("each unit has distinct items and a recorded independent set of new items",()=>{
 for(const course of Object.values(courses)){
  const rows=course.stages.flatMap(s=>s.rows), last=course.stages.at(-1);
  const added=course===courses["fraction-three"];
  assert.equal(course.stages.length,added?8:6);
  assert.equal(rows.length,added?29:21);
  assert.equal(new Set(rows.map(p=>p.key)).size,rows.length);
  assert.ok(course.trackSolo&&last.solo);
  assert.equal(last.rows.length,added?4:6);
  assert.ok(last.rows.every(row=>row.steps.every(q=>q.type!=="model")));
  for(const row of rows)for(const q of row.steps.filter(q=>q.type==="choice")){
    assert.equal(q.labels.filter(label=>label===q.answer).length,1);
  }
 }
});

test("integer tenths preserve the quantity through exact decimal sum, difference and both exchanges",()=>{
 const rows=all("decimal-add-sub");
 for(const row of rows){
  const [,a,op,b]=row.key.split(":");
  const x=Number(a),y=Number(b), expected=op==="＋"?x+y:x-y;
  const final=row.steps.at(-1);
  assert.ok(expected>=0);
  assert.equal(final.answer,expected);
  assert.equal(parseTenths(showTenths(expected)+final.unit,final.unit),expected);
  for(const q of row.steps.filter(s=>s.type==="model")){
   const p=q.model;
   if(p.kind==="decimalTrade"){
    assert.ok(p.count>=10&&p.count<=18);
    assert.equal(p.whole*10+p.count,(p.whole+1)*10+p.count-10);
    assert.equal(expected,p.whole*10+p.count);
   }else if(p.kind==="decimalBorrow"){
    assert.ok(x%10<y%10);
    assert.equal(x,p.whole*10+p.count);
    assert.equal(x,(p.whole-1)*10+p.count+10);
   }else if(p.kind==="decimalRemove"){
    assert.ok(p.count>=p.target);
    assert.equal(expected,p.whole*10+p.count-p.target);
   }
  }
 }
 assert.ok(rows.some(r=>r.steps.at(-1).answer===0));
 assert.ok(rows.some(r=>r.key.endsWith(":＋:50")));
 assert.ok(rows.some(r=>r.key.startsWith("decimal:70:−")));
});

test("partitions, whole and fractional points and comparison relations are exact",()=>{
 const rows=all("fraction-three");
 for(const row of rows){
  const [kind,...fields]=row.key.split(":");
  if(kind==="piece"){
   const [n,d]=fields.map(Number);
   assert.ok(d>=2&&n>0&&n<=d);
   assert.equal(row.steps.at(-1).answer,n+"/"+d);
   if(row.picture)assert.deepEqual([row.picture.index,row.picture.count],[n,d]);
  }else if(kind==="partition"){
   const [d]=fields.map(Number), cuts=Array.from({length:d-1},(_,i)=>2*(i+1));
   assert.deepEqual(widths(2*d,cuts),Array(d).fill(2));
   assert.ok(new Set(widths(2*d,[3,...cuts.slice(1)])).size>1);
   assert.equal(row.steps[0].answer,row.picture.reverse?"下":"上");
  }else if(kind==="fraction-sum"){
   const [a,b,d]=fields.map(Number),plus=fields[3]==="true";
   const result=plus?a+b:a-b;
   assert.ok(result>0&&result<d);
   assert.equal(row.steps.at(-1).answer,result+"/"+d);
   if(row.steps.length===2)assert.deepEqual(row.steps[0].model,
     {kind:plus?"fractionPlus":"fractionMinus",a,d,target:b});
  }else{
   const [{n,d},{n:j,d:k}]=row.aid.items;
   const delta=n*k-j*d;
   assert.equal(row.steps[0].answer,delta===0?"＝":delta>0?"＞":"＜");
   const key=[n+"/"+d,j+"/"+k].sort().join(":");
   assert.equal(fields.join(":"),key);
  }
 }
 assert.ok(rows.some(r=>r.key==="piece:6:6"));
});

test("written fractions preserve the requested denominator and accept Japanese and full-width entry",()=>{
 assert.equal(parseFraction("３／５ｍ","m"),"3/5");
 assert.equal(parseFraction("5分の3 m","m"),"3/5");
 assert.equal(parseFraction("6/6"),"6/6");
 assert.equal(parseFraction("01/04"),"1/4");
 for(const text of ["","6","0.5","2/0","-1/2","1/2/3","2分の","999999999999999999/2"])
   assert.equal(parseFraction(text),null,text);
});
