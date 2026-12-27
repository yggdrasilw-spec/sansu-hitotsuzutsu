"use strict";
const {test}=require("node:test");
const assert=require("node:assert/strict");
const m=require("../g2-number-operations.js");
const {units}=m;
const q0=id=>units[id].items[0];
function draft(q,guided=false){return {answers:{},number:m.state(q,guided)};}

test("range cards exercise both edges, both sides outside, and all and only the allowed cards",()=>{
  for(const q of units["g2-number-range"].items){
    const expected=q.cards.filter(n=>n>q.low && n<q.high || q.lowIn && n===q.low);
    assert.ok(q.cards.includes(q.low)&&q.cards.includes(q.high));
    assert.ok(expected.length>=2);
    const d=draft(q);
    q.cards.forEach((n,i)=>m.act(q,d,"range",i,expected.includes(n)?"in":"out"));
    assert.equal(m.correct(q,d),true);
    for(const i of [q.cards.indexOf(q.low),q.cards.indexOf(q.high)]){
      const answer=d.number.cards[i];
      m.act(q,d,"range",i,answer==="in"?"out":"in");
      assert.equal(m.correct(q,d),false);
      m.act(q,d,"range",i,answer);
    }
  }
  const q=q0("g2-number-range");
  assert.deepEqual(draft(q,true).number.cards,{0:"out"});
});

test("either order of two different choices works and the leftovers remain part of the total",()=>{
  for(const q of units["g2-group-count"].items){
    for(const a of q.choices) for(const b of q.choices){
      const d=draft(q);
      [a,b].forEach((n,i)=>{
        m.act(q,d,"size",i,String(n));
        for(let j=0;j<q.total;j++)m.act(q,d,"gather",i);
        assert.equal(d.number.trays[i].groups,Math.floor(q.total/n));
        d.answers["rest"+i]=String(q.total%n);
      });
      d.answers.total=String(q.total);
      assert.equal(m.correct(q,d),a!==b);
      d.answers.total=String(a*Math.floor(q.total/a));
      assert.equal(m.correct(q,d),false);
      m.act(q,d,"ungather",0);
      assert.equal(d.number.trays[0].groups,Math.floor(q.total/a)-1);
      if(a!==b){
        m.act(q,d,"size",0,String(b));
        assert.equal(d.answers.rest0,undefined);
        assert.equal(d.number.trays[0].groups,0);
      }
    }
  }
});

test("the hundred count and full quantity require separate evidence, including empty places",()=>{
  for(const q of units["g2-hundreds-rest"].items){
    const d=draft(q);
    q.parts.forEach((_,i)=>{for(let j=0;j<10;j++)m.act(q,d,"collect",i);});
    assert.deepEqual(d.number.parts,q.parts);
    const n=100*q.parts[0]+10*q.parts[1]+q.parts[2];
    d.answers.hundreds=String(q.parts[0]);
    d.answers.total=String(n);
    assert.equal(m.correct(q,d),true);
    d.answers.total=String(q.parts[0]*100);
    assert.equal(m.correct(q,d),false);
    m.act(q,d,"return",0);
    d.answers.total=String(n);
    assert.equal(m.correct(q,d),false);
  }
});
