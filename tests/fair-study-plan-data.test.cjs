"use strict";
const {test}=require("node:test"),assert=require("node:assert/strict");
const {stages,example,options,methodLabels,people,preview}=require("../fair-study-plan");
test("participation opportunity and measurement consistency vary separately",()=>{
 for(const q of [example,...stages.flatMap(s=>s.rows)]){
  const a=options(q);
  assert.equal(new Set(a.who).size,3);
  assert.equal(new Set(a.how).size,3);
  assert.ok(people(q).includes(q.limit==="sample"?"2人ずつ":"4人 全員"));
  assert.match(methodLabels(q,"same"),/両方とも/);
  assert.ok(methodLabels(q,"mixed").includes(q.rule)&&methodLabels(q,"mixed").includes(q.changed));
  assert.ok(!methodLabels(q,"changed").includes(q.rule));
 }
 for(const group of [0,1])assert.equal(preview("all",group).length,4);
 assert.notDeepEqual(preview("bias",0),preview("sample",0));
 assert.ok(preview("sample",0).length===2&&preview("sample",1).length===2);
});
test("both sample and whole-group goals occur and each answer position is used once per stage",()=>{
 for(const stage of stages){
  assert.deepEqual(new Set(stage.rows.map(q=>q.limit)),new Set(["all","sample"]));
  assert.deepEqual(stage.rows.map(q=>options(q).who.indexOf(q.limit)).sort(),[0,1,2]);
  assert.deepEqual(stage.rows.map(q=>options(q).how.indexOf("same")).sort(),[0,1,2]);
 }
 assert.equal(stages[1].solo,true);
});
