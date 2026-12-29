"use strict";

const assert=require("node:assert/strict");
const {test}=require("node:test");
const mixed=require("../grade-four-rounding.js").stages.find(stage=>stage.replayBuild);
const solid=require("../grade-five-solid-data.js");

test("each rounding example keeps the topic and applies the correct operation to new quantities",()=>{
  for (const seed of [1,2,3,4,5,6]) {
    const original=mixed.build(seed);
    const first=mixed.example(seed,3);
    const full=mixed.example(seed,4);
    assert.notDeepEqual(original.model,first.model);
    assert.notDeepEqual(original.model,full.model);
    assert.notDeepEqual(first.model,full.model);
    for (const q of [first,full]) {
      const m=q.model;
      assert.equal(m.kind,original.model.kind);
      assert.deepEqual(q.steps.map(step=>step.kind),original.steps.map(step=>step.kind));
      const answer=q.steps.at(-1).answer;
      if (m.kind==="round-range") {
        assert.equal(answer,Number(Math.round(m.target/m.u)*m.u!==m.result));
      } else if (m.kind==="round-place") {
        const unit=10**(String(m.n).length-2);
        assert.equal(m.u,unit);
        assert.equal(answer,Math.round(m.n/unit)*unit);
      } else {
        assert.equal(q.steps[0].answer,2);
        assert.equal(answer,m.prices.reduce((total,price)=>total+Math.ceil(price/100)*100,0));
      }
    }
  }
});

test("volume practice and retry keep the conversion direction and use the cubic scale",()=>{
  for(const stage of solid.courses["box-volume"].stages) {
    for(const [index,q] of stage.rows.entries()) {
      if(q.kind!=="volume-unit") continue;
      const practice=solid.variant(stage,index,"practice");
      const retry=solid.variant(stage,index,"retry");
      const legacy=solid.variant(stage,index,"practice",true);
      assert.notEqual(legacy.unit,q.unit);
      assert.equal(practice.model.inverse,q.unit==="m³");
      assert.notEqual(practice.answer,q.answer);
      assert.notEqual(retry.answer,practice.answer);
      assert.equal(retry.model,null);
      for(const item of [q,practice,retry]) {
        assert.equal(item.unit,q.unit);
        const given=Number(/^\d+/.exec(item.story)[0]);
        assert.equal(item.answer,item.unit==="m³"?given/(100**3):given*(100**3));
      }
    }
  }
});
