"use strict";

const test=require("node:test");
const assert=require("node:assert/strict");
const {units,problem}=require("../position-data");
const division=require("../division-data");

test("every practice and new independent problem has mathematically aligned rows and memos",()=>{
  const all=Object.values(units).flatMap(unit=>unit.rows);
  assert.equal(new Set(all.map(row=>row.join())).size,18);
  for(const [a,b,op] of all) {
    const {steps,width,two}=problem([a,b,op]);
    const rowValue=row=>steps.filter(s=>s.row===row).reduce((n,s)=>n+s.value*10**s.col,0);
    assert.ok(steps.every(s=>s.col>=0 && s.col<width));
    assert.equal(rowValue("lower"),b);
    assert.equal(rowValue("result"),op==="+"?a+b:op==="-"?a-b:a*b);
    if(two) {
      assert.equal(rowValue("first"),a*(b%10));
      assert.equal(rowValue("second"),a*(b-b%10));
      assert.ok(steps.find(s=>s.row==="second").col===1);
    }
    if(op==="-") {
      const working=Array.from(String(a)).reverse().map(Number);
      for(const s of steps.filter(s=>["borrow","receive","result"].includes(s.task))) {
        if(s.task==="result") assert.equal(working[s.col]-Math.floor(b/10**s.col)%10,s.value);
        else {
          assert.equal(s.value,working[s.col]+(s.task==="borrow"?-1:10));
          working[s.col]=s.value;
        }
      }
    }
  }
  const memo=problem([904,157,"-"]).steps.filter(s=>s.row==="memo").map(s=>[s.col,s.value]);
  assert.deepEqual(memo,[[2,8],[1,10],[1,9],[0,14]]);
});

test("equal sharing and grouping keep the same formula with different quantities",()=>{
  const [share,group]=division.stages[4].rows;
  assert.deepEqual([share.d,share.q,group.d,group.q],[5,3,5,3]);
  assert.deepEqual(division.quantities(share).map(({value,unit})=>[value,unit]),[[15,"こ"],[5,"人"],[3,"こ"]]);
  assert.deepEqual(division.quantities(group).map(({value,unit})=>[value,unit]),[[15,"こ"],[5,"こ"],[3,"組"]]);
  for(const p of division.stages.flatMap(stage=>stage.rows).filter(p=>p.mode)) {
    const {groups,dots}=division.diagramCounts(p);
    assert.equal(groups*dots,division.total(p));
    assert.equal(groups,p.mode==="share"?p.d:p.q);
    assert.equal(dots,p.mode==="share"?p.q:p.d);
  }
});
