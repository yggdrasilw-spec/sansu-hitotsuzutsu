"use strict";

const assert = require("node:assert/strict");
const {test} = require("node:test");
const {faces,ids,visible,issueFor,phases,stages} = require("../box-data.js");

test("the two views show every part of the box with stable identities", () => {
  assert.deepEqual([faces.length,ids.edge.length,ids.vertex.length],[6,12,8]);
  for (const [kind, all] of Object.entries(ids)) {
    const front = visible(kind,false);
    const back = visible(kind,true);
    assert.deepEqual([...new Set([...front,...back])].sort(),[...all].sort());
    assert.equal(issueFor({kind},kind,{marks:front,back:false}),"turn");
    assert.equal(issueFor({kind},kind,{marks:all,back:true}),"");
  }
  for (let i=0;i<faces.length;i++) {
    assert.equal(faces[i].some(v => faces[i ^ 1].includes(v)),false);
    for (const j of faces.keys()) {
      if (j !== i && j !== (i ^ 1)) assert.equal(faces[i].filter(v => faces[j].includes(v)).length,2);
    }
  }
});

test("miscounts, neighboring faces and unused input get distinct support", () => {
  const q = {kind:"edge"};
  assert.equal(issueFor(q,"number",{value:"９",back:false}),"visible");
  assert.equal(issueFor(q,"number",{value:"８",back:false}),"vertex");
  assert.equal(issueFor(q,"number",{value:"１２",back:false}),"");
  assert.equal(issueFor(q,"number",{value:"12本",back:false}),"number");
  for (const row of stages.flatMap(stage => stage.rows).filter(row => row.kind === "net" || row.kind === "across")) {
    assert.equal(issueFor(row,row.kind,{choice:String(row.face)}),"start");
    assert.equal(issueFor(row,row.kind,{choice:String((row.face+2)%6)}),"adjacent");
    assert.equal(issueFor(row,row.kind,{choice:String(row.face ^ 1)}),"");
    if (row.kind === "net") {
      assert.equal(new Set(row.order).size,6);
      assert.ok([row.above,row.below].every(column => column >= 0 && column < 4));
    }
  }
  assert.equal(stages.slice(0,6).flatMap(stage => stage.rows).length,18);
  assert.equal(stages.slice(0,6).flatMap(stage => stage.rows).flatMap(phases).length,22);
  assert.ok(stages[5].solo);
});
