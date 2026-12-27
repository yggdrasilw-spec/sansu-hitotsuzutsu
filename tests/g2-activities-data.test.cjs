"use strict";
const assert=require("node:assert/strict");
const test=require("node:test");
const d=require("../g2-activities-data.js");

function coverings(q,placed){
  const empty=d.firstEmpty(q,placed);
  if(!empty)return [placed];
  return (q.square?[false]:[false,true]).flatMap(turned=>{
    const piece=[...empty,turned];
    return d.issue(q,placed,piece)?[]:coverings(q,[...placed,piece]);
  });
}

test("square and domino boards accept every covering in either placement order",()=>{
  const boards=d.units["g2-tiling"].stages.map(stage=>stage.rows[0]);
  assert.deepEqual(boards.map(q=>[q.width,q.height]),[[4,2],[4,3],[5,2]]);
  for(const [i,q] of boards.entries()){
    const seeded=q.seeded?[[0,0,false]]:[];
    const solutions=coverings(q,seeded);
    assert.equal(solutions.length,[1,11,8][i]);
    for(const arrangement of solutions){
      const placed=seeded.slice();
      for(const p of arrangement.slice(seeded.length).toReversed()){
        assert.equal(d.issue(q,placed,p),"");
        placed.push(p);
      }
      assert.equal(d.firstEmpty(q,placed),null);
    }
  }
  const q=boards[1];
  assert.equal(d.issue(q,[],[3,0,false]),"outside");
  assert.equal(d.issue(q,[],[3,0,true]),"");
  assert.equal(d.issue(q,[[0,0,false]],[1,0,true]),"overlap");
  assert.deepEqual(d.firstEmpty(q,[[0,0,false]]),[2,0]);
  assert.equal(d.units["g2-tiling"].stages[2].solo,true);
});

test("factor tasks grade two mathematically different arrays, allowing the square case",()=>{
  const course=d.units["g2-factor-pairs"];
  const questions=course.stages.flatMap(s=>s.rows.map(q=>q.total));
  assert.deepEqual(questions,[12,18,24]);
  const example=[[[2,6],[3,4]],[[2,9],[3,6]],[[3,8],[4,6]]];
  for(const [i,total] of questions.entries()){
    const q={total},[one,two]=example[i];
    assert.equal(d.factorIssue(q,[],one),"");
    assert.equal(d.factorIssue(q,[one],two),"");
    assert.equal(d.factorIssue(q,[one],one.toReversed()),"reverse");
    assert.equal(d.factorIssue(q,[one],[1,total]),"product");
    assert.equal(d.factorIssue(q,[one],[one[0]]),"two");
  }
  assert.equal(d.factorIssue({total:16},[[2,8]],[4,4]),"");
  assert.equal(course.stages[1].solo,true);
});
