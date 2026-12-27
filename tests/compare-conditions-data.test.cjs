"use strict";
const assert=require("node:assert/strict");
const test=require("node:test");
const d=require("../compare-conditions-data");

test("every task uses the same condition in both groups and has an exact representative value",()=>{
  const changes=[];
  for(const q of d.stages.flatMap(s=>s.rows)){
    const selected=q.groups.map(g=>g.map(r=>r.condition===0));
    const exact=records=>records.map(values=>{
      if(q.metric==="mean")return values.reduce((sum,r)=>sum+r.value,0)/values.length;
      const sorted=values.map(r=>r.value).sort((a,b)=>a-b);
      return (sorted[Math.floor((sorted.length-1)/2)]+sorted[Math.ceil((sorted.length-1)/2)])/2;
    });
    const before=exact(q.groups.map(g=>g.slice(0,2)));
    const after=exact(q.groups.map(g=>g.filter(r=>r.condition===0)));
    assert.deepEqual(d.initial(q),before.map(x=>x*2));
    assert.deepEqual(d.observed(q),after.map(x=>x*2));
    const result=after[0]===after[1]?"same":after[0]>after[1]?"A":"B";
    const revision=result===d.compare(d.initial(q))?"keep":"revise";
    changes.push(revision);
    const state={metric:q.metric,selected,values:after.map(n=>n+" "+q.unit),result,revision,scope:"observed"};
    for(const phase of ["method","select","calculate","conclude"])assert.equal(d.assess(q,phase,state),"",q.id);
    assert.equal(d.assess(q,"conclude",{...state,scope:"all"}),"scope");
    assert.equal(d.assess(q,"conclude",{...state,revision:revision==="keep"?"revise":"keep"}),"revision");
    const wrong=selected.map(r=>[...r]);wrong[0][0]=true;
    assert.equal(d.assess(q,"select",{selected:wrong}),"condition");
    wrong[0][0]=false;wrong[0][2]=false;
    assert.equal(d.assess(q,"select",{selected:wrong}),"omit");
  }
  assert.deepEqual(new Set(changes),new Set(["keep","revise"]));
});
test("decimal halves, exact units and signed conclusions are assessed independently",()=>{
  const q=d.stages[2].rows[3], state={values:["５．５ 冊","３．５"]};
  assert.equal(d.assess(q,"calculate",state),"");
  assert.equal(d.assess(q,"calculate",{values:["5.50秒","3.5"]}),"format");
  assert.equal(d.assess(q,"calculate",{values:["5.49","3.5"]}),"value");
  assert.equal(d.compare(d.observed(d.stages[1].rows[1])),"same");
  assert.equal(new Set(d.stages.flatMap(stage=>stage.rows.map(q=>q.id))).size,8);
});
