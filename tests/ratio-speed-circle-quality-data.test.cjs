"use strict";

const test=require("node:test");
const assert=require("node:assert/strict");
const {courses,variant,parseNumber}=require("../grade-five-data");
const {units,circleVariant,targets,check}=require("../grade6-geometry-data");

test("ratio retry changes quantities while retaining the requested representation",()=>{
  const course=courses["percentage-ratio"];
  for (const stage of course.stages) for (const [i,q] of stage.rows.entries()) {
    if (!["rate","percent-convert"].includes(q.kind)) continue;
    const practice=variant(course,stage,i,"practice");
    const retry=variant(course,stage,i,"retry");
    assert.equal(practice.unit,q.unit);
    assert.equal(retry.unit,q.unit);
    assert.notEqual(practice.story,retry.story);
    assert.notEqual(retry.story,q.story);
    for(const item of [q,practice,retry]){
      const supplied=item.story.match(/\d+(?:\.\d+)?/g).map(Number);
      const expected=item.kind==="rate" ? (supplied[1]/supplied[0])*(item.unit==="%"?100:1) :
        supplied[0]*(item.unit==="%"?100:.01);
      assert.ok(Math.abs(item.answer-expected)<1e-10);
      assert.equal(parseNumber(String(item.answer)+(item.unit==="%"?"%":""),item.unit),item.answer);
    }
  }
  assert.equal(parseNumber("50%","小数"),null);
});

test("every speed question with a numeric reply distinguishes the relevant time unit",()=>{
  for (const stage of courses["unit-speed"].stages) for (const q of stage.rows) {
    if(q.unit==="m/秒" || q.unit==="m/分"){
      assert.equal(parseNumber(q.answer+" "+q.unit,q.unit),q.answer);
      assert.equal(parseNumber(q.answer+(q.unit==="m/秒"?" m/分":" m/秒"),q.unit),null);
      const supplied=q.story.match(/\d+/g).map(Number);
      const expected=q.kind==="speed"?supplied[0]/supplied[1]:
        q.story.includes("km/時")?supplied[0]*1000/60:supplied[0]*60;
      assert.equal(q.answer,expected);
    }
  }
});

test("circle recovery keeps the given kind, dimensions and units on new items",()=>{
  for (const q of units["circle-area"].stages.at(-1).rows) for(let round=1;round<=4;round++){
    const practice=circleVariant(q,round,true,"perimeter");
    const retry=circleVariant(q,round,false,"perimeter");
    assert.equal(practice.mode,q.mode);
    assert.equal(retry.mode,q.mode);
    assert.deepEqual(retry.phases,q.phases);
    assert.notEqual(retry.r,q.r);
    assert.notEqual(practice.r,retry.r);
    assert.equal(retry.den,q.den);
    for(const item of [practice,retry]){
      if(item.diameter) assert.equal(item.r,item.diameter/2);
      if(item.inner) assert.ok(item.inner<item.r);
      if(item.mode==="scale") {
        assert.notEqual(item.factor,q.factor);
        assert.equal(targets.factor(item),item.factor*item.factor);
      } else {
        const independent=3.14*(item.r*item.r-(item.inner||0)**2)/(item.den||1);
        assert.ok(Math.abs(independent-targets.area(item))<1e-9);
        assert.equal(check(item,"area",targets.area(item)+" cm²"),"");
        assert.equal(check(item,"area",targets.area(item)+" cm"),"format");
      }
    }
  }
});
