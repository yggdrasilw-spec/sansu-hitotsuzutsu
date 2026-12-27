"use strict";
const {test} = require("node:test");
const assert = require("node:assert/strict");
const {selection} = require("../enclosure-input");

test("a near-closed loop selects only target centres inside the outline",()=>{
  const around = [[0,0],[90,0],[90,45],[0,45],[2,8]];
  const objects = [{id:1,center:[25,20]},{id:2,center:[120,20]},{id:3,center:[65,20]}];
  assert.deepEqual(selection(around,objects),[1,3]);
  assert.deepEqual(selection(around,objects.slice(1,2)),[]);
  assert.equal(selection(around.slice(0,4),objects),null);
  assert.equal(selection([[0,0],[5,0],[5,5],[0,5],[0,0]],objects),null);
});
