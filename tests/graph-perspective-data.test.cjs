"use strict";
const assert=require("node:assert/strict");
const test=require("node:test");
const data=require("../graph-perspective-data");

test("each original card contributes once to both projections and all rounds are reachable",()=>{
  const counts=[];
  for(const q of data.stages.flatMap(stage=>stage.rows)){
    assert.ok(q.cards.every(card=>card.length===2&&card.every(value=>value>=0&&value<3)));
    for(const axis of [0,1]){
      const expected=[0,1,2].map(value=>q.cards.filter(card=>card[axis]===value).length);
      const p=data.problem(q,axis);
      assert.deepEqual(p.counts,expected);
      assert.equal(expected.reduce((a,b)=>a+b),q.cards.length);
      assert.ok(expected.every(value=>value<=6));
    }
    for(const goal of q.goals){
      const {axis}=goal, p=data.problem(q,axis);
      const countsForAxis=p.counts;
      const cells=countsForAxis.map(n=>Array.from({length:6},(_,i)=>i<n));
      const largest=Math.max(...countsForAxis);
      const groups=countsForAxis.flatMap((n,i)=>n===largest?[i]:[]);
      const correct={axis,sorted:q.cards.map(card=>card[axis]),numbers:countsForAxis.map(String),
        grid:cells,choices:groups,amount:String(largest)};
      for(const phase of ["axis","sort","table","graph","claim"])assert.equal(data.verdict(q,phase,correct,goal).code,"ok");
      assert.equal(data.verdict(q,"axis",{axis:1-axis},goal).code,"criterion");
      assert.equal(data.verdict(q,"sort",{sorted:[null,...correct.sorted.slice(1)]},goal).code,"missing");
      assert.equal(data.verdict(q,"sort",{sorted:[(correct.sorted[0]+1)%3,...correct.sorted.slice(1)]},goal).code,"sort");
      assert.equal(data.verdict(q,"table",{numbers:["1e0",...correct.numbers.slice(1)]},goal).code,"format");
      const gap=cells.map(column=>[...column]);
      gap[0]=[false,true,false,false,false,false];
      assert.equal(data.verdict(q,"graph",{grid:gap},goal).code,"gap");
      assert.equal(data.verdict(q,"claim",{...correct,amount:String(largest+1)},goal).code,"evidence");
      if(groups.length>1)assert.equal(data.verdict(q,"claim",{...correct,choices:[groups[0]]},goal).code,"tie");
      const fullWidth=correct.numbers.map(digit=>String.fromCharCode(digit.charCodeAt(0)+0xff10-48));
      assert.equal(data.verdict(q,"table",{numbers:fullWidth},goal).code,"ok");
      counts.push(countsForAxis);
    }
  }
  assert.equal(counts.length,10);
  assert.ok(counts.some(row=>row.includes(0)));
  assert.ok(counts.some(row=>new Set(row).size===1));
});

test("paired independent rounds reuse the same raw cards and change the question and distribution",()=>{
  const [first,practice,independent]=data.stages;
  assert.equal(independent.independent,true);
  const all=[...first.rows,...practice.rows,...independent.rows];
  assert.equal(new Set(all.map(q=>q.id)).size,all.length);
  assert.equal(new Set(all.map(q=>q.cards.map(pair=>pair.join("")).sort().join(" "))).size,all.length);
  for(const q of [...practice.rows,...independent.rows]) {
    const [one,two]=q.goals;
    assert.notEqual(one.axis,two.axis);
    assert.notEqual(one.prompt,two.prompt);
    assert.notDeepEqual(data.problem(q,one.axis).counts,data.problem(q,two.axis).counts);
  }
});
