const {test}=require("node:test");
const assert=require("node:assert/strict");
const data=require("../foundation-operations-data.js");
const {exerciseSteps}=require("../db-links.js");

test("the same numbers support a remainder, a comparison and a missing part",()=>{
  const route="which-subtraction-part";
  const lesson=data[route];
  assert.deepEqual(new Set(lesson.items.slice(1,4).map(q=>q.mode)),
    new Set(["difference","shortage","remain"]));
  assert.ok(lesson.items.slice(1,4).every(q=>q.whole===7&&q.part===3));
  assert.ok(lesson.items.every(q=>q.part>0&&q.part<q.whole&&q.whole<=10));
  assert.deepEqual(exerciseSteps.find(([r])=>r===route+"/1"),[route+"/1",lesson.title,"o1-sub-meaning"]);
});

test("both scenes show all three equation positions while preserving their quantities",()=>{
  const route="which-equation-part";
  const lesson=data[route];
  for(const sign of [-1,1]){
    const items=lesson.items.slice(1).filter(q=>Math.sign(q.change)===sign);
    assert.deepEqual(items.map(q=>q.unknown).sort(),[0,1,2]);
    assert.equal(new Set(items.map(q=>[q.start,q.change,q.name].join(":"))).size,1);
  }
  assert.ok(lesson.items.every(q=>q.start>0&&q.start<=10&&q.start+q.change>0&&q.start+q.change<=10));
  assert.deepEqual(exerciseSteps.find(([r])=>r===route+"/1"),[route+"/1",lesson.title,"o1-addsub-expression"]);
});
