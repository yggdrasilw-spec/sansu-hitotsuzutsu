"use strict";

const assert = require("node:assert/strict");
const { test } = require("node:test");
const { answer, check, stages, phases, fruitLayout } = require("../group-data.js");
const start = { phase: 0, value: null, pairs: [], selected: [], bins: [], pending: null };

test("group lessons cover zero, ten, both comparison directions, and equal quantities", () => {
  assert.equal(stages.reduce((total,stage)=>total+stage.rows.length,0),19);
  assert.equal(stages.reduce((total,stage)=>total+stage.rows.length*phases(stage.kind),0),35);
  assert.deepEqual(stages.find(stage=>stage.kind==="compare").rows.map(row=>answer("compare",row,1)),[0,1,-1]);
  const values = stages.find(stage=>stage.kind==="count").rows;
  assert.ok(values.includes(0) && values.includes(10));
  assert.equal(check("count",0,start),"");
  assert.equal(check("count",0,{...start,phase:1}),"blank");
  assert.equal(check("count",0,{...start,phase:1,value:0}),"");
});

test("sorting checks the assignment of each token before accepting the totals", () => {
  assert.equal(check("sort","01",{...start,bins:[[0,1],[1,0]]}),"wrongBin");
  assert.equal(check("sort","01",{...start,bins:[[0,0]]}),"unsorted");
  assert.equal(check("sort","01",{...start,bins:[[0,0],[1,1]]}),"");
});

test("matching requires distinct operations before reading the answer", () => {
  assert.equal(check("mark",2,{...start,pending:1,pairs:[[0,0]]}),"unfinishedPair");
  assert.equal(check("mark",2,{...start,pairs:[[0,0]]}),"missingPair");
  assert.equal(check("compare",[2,4,true],{...start,pairs:[[0,3],[1,0]]}),"");
  assert.equal(check("parts",[8,3,0],{...start,phase:1,value:3}),"inside");
  assert.equal(check("parts",[8,3,0],{...start,phase:1,value:8}),"whole");
});

test("scattered counting keeps distinct targets, bounded offsets and a stable layout per seed", () => {
  const signatures = new Set();
  for (const n of [5,7]) for (let seed=0;seed<256;seed++) {
    const positions = fruitLayout(n,seed);
    assert.deepEqual(positions,fruitLayout(n,seed));
    assert.equal(positions.length,n);
    assert.equal(new Set(positions.map(({column,row})=>column+":"+row)).size,n);
    assert.equal(new Set(positions.map(({size})=>size)).size,3);
    for (const {column,row,x,y} of positions) {
      assert.ok(column>=1 && column<=3 && row>=1 && row<=3);
      assert.ok(Math.abs(x)<=5 && Math.abs(y)<=8);
    }
    signatures.add(JSON.stringify(positions));
  }
  assert.equal(signatures.size,512);
});
