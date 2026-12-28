"use strict";

const {test}=require("node:test");
const assert=require("node:assert/strict");
const {courses,barReview}=require("../comparison-data.js");

test("fresh bar exercises retain their mathematical task and use valid tick coordinates",()=>{
  for(const stage of courses["bar-table"].stages.slice(2,4)){
    const existing=new Set(stage.rows.map(q=>q.key));
    for(const original of stage.rows){
      const unique=new Set();
      for(let offset=1;offset<=20;offset++){
        const q=barReview(original,offset);
        const {category,values,maxTicks,scale,unit}=q.picture;
        assert.equal(q.picture.kind,original.picture.kind);
        assert.ok(values.every(v=>v>=0&&v%scale===0&&v<=maxTicks*scale));
        assert.notEqual(values[category],original.picture.values[original.picture.category]);
        assert.ok(unit.length);
        if(q.picture.kind==="drawBars"){
          assert.deepEqual(q.picture.table.values,values);
          const step=q.steps[0];
          assert.equal(step.labels[values[category]/scale],step.answer);
        } else assert.deepEqual(q.steps.map(step=>step.answer),[scale,values[category]]);
        if(!existing.has(q.key)) unique.add(q.key);
      }
      assert.ok(unique.size>=12);
    }
  }
});
