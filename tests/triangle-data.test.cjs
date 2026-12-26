"use strict";

const assert = require("node:assert/strict");
const {test} = require("node:test");
const {stages,answer,readAnswer,error,distance,corner} = require("../triangle-data");

test("new triangles use proportional sides, and angles follow the geometry after rotation", () => {
  assert.deepEqual(stages.map(s=>s.rows.length),[3,4,3,3,3,3,6]);
  for (const p of stages.flatMap(s=>s.rows).filter(p=>p.vertices)) {
    const ratio = p.vertices.map((point,i)=>distance(point,p.vertices[(i+1)%3])/p.sides[i]);
    assert.ok(ratio.every(value=>Math.abs(value-ratio[0])<1e-8));
    assert.ok(Math.abs(p.vertices.reduce((sum,_,i)=>sum+corner(p.vertices,i).size,0)-180)<1e-8);
  }
  assert.deepEqual(stages[3].rows.map(answer),[[0,1],[0,1,2],[0,2]]);
  assert.deepEqual(stages[2].rows.map(answer),["second","same","first"]);
});

test("each construction has one reachable apex satisfying both radii at drawing scale", () => {
  for (const p of stages.flatMap(s=>s.rows).filter(p=>p.kind==="draw")) {
    assert.equal(distance(...p.ends),21*p.sizes[0]);
    const matching = p.points.filter(point=>p.ends.every((end,i)=>Math.abs(distance(end,point)-p.radii[i])<1e-8));
    assert.deepEqual(matching,[p.points[answer(p)]]);
    assert.equal(p.points.filter((_,i)=>error(p,i)==="oneRadius").length,2);
    assert.ok(p.points.some((_,i)=>error(p,i)==="radii"));
  }
});

test("full-width keys, kana names, and marks typed in any order grade identically", () => {
  const edge = stages[0].rows[0];
  const name = stages[1].rows[0];
  const angles = stages[3].rows[1];
  const draw = stages[4].rows[0];
  assert.equal(error(edge,readAnswer(edge," Ｂ ")), "");
  assert.equal(error(edge,readAnswer(edge,"ア")), "reference");
  assert.equal(error(name,readAnswer(name,"にとうへんさんかくけい")), "");
  assert.equal(error(name,readAnswer(name,"２")), "three");
  assert.equal(error(angles,readAnswer(angles,"ウ・あ，Ｂ")), "");
  assert.equal(error(angles,readAnswer(angles,"ウ")), "missing");
  assert.equal(error(draw,readAnswer(draw,"う")), "");
  assert.equal(readAnswer(draw,"アイ"),null);
  assert.equal(readAnswer(edge,"F"),null);
});
