"use strict";

const test=require("node:test");
const assert=require("node:assert/strict");
const change=require("../grade-four-change.js");
const large=require("../grade-four-large.js");

test("each external edge is counted once, for arbitrary classroom-sized figures",()=>{
  for(let n=1;n<=14;n++){
    for(const [type,cells,perimeter] of [["triangles",n,n+2],["strip",n,2*n+2],["stairs",n*(n+1)/2,4*n]]){
      const shape=change.polygons(type,n);
      const edges=change.edges(shape);
      assert.equal(shape.length,cells);
      assert.equal(edges.filter(e=>e.count===1).length,perimeter);
      assert.ok(edges.every(e=>e.count===1||e.count===2));
      for(let unit=1;unit<8;unit++)assert.equal(change.dimensions(type,n,0,unit),perimeter*unit);
    }
    const difference=19-n;
    const rectangle=change.polygons("rect",n,19);
    assert.equal(rectangle.length,n*difference);
    assert.equal(change.dimensions("rect",n,19,1),difference);
    assert.equal(change.edges(rectangle).filter(edge=>edge.count===1).length,38);
  }
});

test("the table, geometry, formula and reversal agree for every study problem",()=>{
  for(const stage of change.stages) {
    const visible=new Set();
    for(let n=0;n<10;n++){
      const {model:m,steps}=stage.build(n);
      const signature=JSON.stringify([m.type,m.story,m.rows,steps[0].prompt]);
      assert.ok(!visible.has(signature),stage.title);
      visible.add(signature);
      const reference=x=>m.type==="rect"?m.total-x:
        (m.type==="triangles"?x+2:m.type==="strip"?2*x+2:4*x)*m.unit;
      for(const row of m.rows)assert.equal(row.y,reference(row.x));
      for(const step of steps){
        if(step.kind==="change-move")assert.equal(step.answer,m.target);
        if(step.kind==="change-cell")assert.equal(step.answer,reference(m.target));
        if(step.kind==="change-delta")assert.equal(step.answer,Math.abs(reference(m.start+1)-reference(m.start)));
        if(step.kind==="change-formula"){
          const f=step.options[step.answer];
          for(let x=1;x<=5;x++){
            const [,a,b]=f.match(/^□×(\d+)(?:＋(\d+))?$/)||[];
            assert.equal(a?x*Number(a)+Number(b||0):Number(f.split("−")[0])-x,reference(x));
          }
        }
      }
    }
  }
});

test("four-digit grouping is exact through 9999兆 including zeros inside a number",()=>{
  const high=9_999_999_999_999_999n;
  assert.equal(large.joinGroups([9999,9999,9999,9999]),high);
  assert.deepEqual(large.groupsOf(high),[9999,9999,9999,9999]);
  assert.equal(large.grouped(high),"9999 9999 9999 9999");
  assert.notEqual(BigInt(Number(high-2n)),high-2n);
  assert.equal(large.reading(2_0030_0100_0005n),"二兆三十億百万五");
  assert.equal(large.reading(0n),"零");
  for(const vec of [[0,0,0,0],[3,0,107,9001],[1230,2100,9999,0],[32,370,791,8000]]){
    const actual=large.joinGroups(vec);
    assert.deepEqual(large.groupsOf(actual),vec);
    assert.equal(BigInt(large.grouped(actual).replaceAll(" ","")),actual);
  }
});

test("all large-number checks preserve the reference unit or the exact digit operation",()=>{
  for(const stage of large.stages)for(let n=0;n<10;n++){
    const {model:m,steps}=stage.build(n);
    for(const st of steps)if(st.exact)assert.match(st.answer,/^\d+$/);
    if(m.kind==="large-cards"){
      const sorted=[...m.picked].sort((a,b)=>m.smallest?a-b:b-a);
      if(m.smallest)[sorted[0],sorted[1]]=[sorted[1],sorted[0]];
      assert.equal(new Set(m.picked).size,m.size);
      assert.deepEqual(steps.map(s=>s.digit),sorted);
      assert.ok(steps.every(s=>s.options[s.answer]===String(s.digit)));
    }
    if(m.kind==="large-place" && m.shift){
      const actual=BigInt(m.value),answer=BigInt(steps[1].answer);
      assert.equal(m.direction==="左"?actual*10n:actual/10n,answer);
    }
    if(m.kind==="large-line"){
      const start=BigInt(m.start),end=BigInt(m.end);
      assert.equal((end-start)/8n,BigInt(steps[0].answer));
      assert.equal(start+BigInt(m.at)*(end-start)/8n,BigInt(steps[1].answer));
    }
    if(m.kind==="large-arithmetic"){
      const x=BigInt(m.left),y=BigInt(m.b);
      const expected={"＋":()=>x+y,"−":()=>x-y,"×":()=>x*y,"÷":()=>x/y}[m.symbol]();
      assert.equal(BigInt(steps[0].answer),expected);
      assert.equal(BigInt(steps[1].answer),expected*10000n**BigInt(m.unit));
    }
    if(m.kind==="large-place" && m.hidden)assert.equal(steps[0].answer,m.value);
    if(m.kind==="large-place" && m.focusColumn){
      const n=BigInt(m.value),base=10n**BigInt(m.focusColumn);
      const digit=n/base%10n;
      assert.equal(BigInt(steps[0].answer),digit);
      assert.equal(BigInt(steps[1].answer),digit*base);
    }
  }
});
