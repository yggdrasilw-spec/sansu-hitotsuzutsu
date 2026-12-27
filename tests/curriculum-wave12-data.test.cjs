"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const content=require("../curriculum-operations.js");

test("each candidate must be evaluated before reporting the unique solution",()=>{
  for(const q of content.units["g3-substitute"].items){
    const solution=q.candidates.filter(n=>content.valueFor(q,n)===q.target);
    assert.equal(solution.length,1);
    assert.equal(new Set(q.candidates).size,3);
    const d={curriculum:content.state(q),answers:{solution:String(solution[0])}};
    assert.equal(content.correct(q,d),false);
    for(const n of q.candidates){
      content.act(q,d,"csubpick",n);
      assert.equal(d.curriculum.candidate,n);
      const computed=q.op==="×"?q.known*n:q.known+n;
      d.answers.evaluate=String(computed+1);
      content.act(q,d,"csubtest");
      assert.equal(d.tried,true);
      assert.equal(d.curriculum.checks[n],undefined);
      d.answers.evaluate=String(computed);
      content.act(q,d,"csubtest");
    }
    assert.equal(content.correct(q,d),true);
    d.answers.solution=String(q.candidates.find(n=>n!==solution[0]));
    assert.equal(content.correct(q,d),false);
  }
});
test("pattern creation checks order, requires both shape families, and accepts different authored motifs",()=>{
  for(const q of content.units["g3-motif"].items){
    for(const alternative of q.sample?[q.sample]:[[3,4,1],[1,5,2]]){
      const d={curriculum:content.state(q)};
      for(const [i,mask] of [...alternative,...alternative].entries()){
        if(q.seed&&i<3)continue;
        content.act(q,d,"cmslot",i);
        for(const bit of [1,2,4])if(mask&bit)content.act(q,d,"cmshape",bit);
      }
      assert.equal(content.correct(q,d),true);
      content.act(q,d,"cmslot",4);
      content.act(q,d,"cmshape",1);
      assert.equal(content.correct(q,d),false);
    }
  }
  const q=content.units["g3-motif"].items[2];
  assert.equal(content.correct(q,{curriculum:{tiles:[2,4,6,2,4,6]}}),false);
});
test("fraction construction accepts distinct exact partitions but rejects approximate or copied partitions",()=>{
  for(const q of content.units["g4-fraction-build"].items){
    const [n,b]=q.target;
    const choices=q.choices.filter(den=>(n*den)%b===0);
    assert.ok(choices.length>=2);
    for(const [first,second] of [[choices[0],choices[1]],[choices[1],choices.at(-1)===choices[1]?choices[0]:choices.at(-1)]]){
      const d={curriculum:content.state({...q,seed:false}),answers:{}};
      [first,second].forEach((den,i)=>{
        content.act(q,d,"cfden",i,String(den));
        for(let j=0;j<n*den/b;j++)content.act(q,d,"cfadd",i);
        d.answers["numerator"+i]=String(n*den/b);
      });
      assert.equal(content.correct(q,d),true);
      content.act(q,d,"cfback",1);
      assert.equal(content.correct(q,d),false);
      content.act(q,d,"cfden",1,String(first));
      assert.equal(content.correct(q,d),false);
    }
  }
});
