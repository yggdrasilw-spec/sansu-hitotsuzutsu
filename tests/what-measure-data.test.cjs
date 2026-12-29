"use strict";
const {test}=require("node:test");
const assert=require("node:assert/strict");
const {stages,example,answer}=require("../what-measure");
const {height}=require("../capacity-data");

test("equal cups fill to the rim and the pictured dimensions fit the board",()=>{
  for(const row of [example,...stages.flatMap(s=>s.rows)]){
    for (const b of row.bottles){
      assert.equal(height(b.capacity,b.width),b.height);
      assert.ok(b.height*1.75<118);
      assert.ok(b.capacity>=1);
    }
    assert.notEqual(row.bottles[0][row.kind],row.bottles[1][row.kind]);
    assert.equal(answer(row),Number(row.bottles[1][row.kind]>row.bottles[0][row.kind]));
  }
});
test("changing the question can change the answer even when the vessels stay put",()=>{
  const [height,capacity,mass]=stages[0].rows;
  assert.equal(height.bottles,capacity.bottles);
  assert.equal(height.bottles,mass.bottles);
  assert.notEqual(answer(height),answer(capacity));
  assert.equal(stages[1].solo,true);
  for(const row of stages[1].rows) assert.notEqual(row.bottles,height.bottles);
});
