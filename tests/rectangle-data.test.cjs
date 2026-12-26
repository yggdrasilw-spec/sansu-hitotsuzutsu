"use strict";
const assert = require("node:assert/strict");
const {test} = require("node:test");
const {stages, phases, corners, matching, issueFor, total} = require("../rectangle-data.js");

test("each angle, side comparison, perimeter and independent name agrees with the geometry", () => {
  assert.deepEqual(stages.map(s => s.rows.length),[3,3,3,3,5]);
  const [gauge, marks, edges, trace, solo] = stages.map(s => s.rows);
  assert.deepEqual(gauge.map(p => corners(p.vertices).includes(0)),[true,false,false]);
  assert.deepEqual(marks.map(p => corners(p.vertices)),[[0,1,2,3],[1,2],[0]]);
  assert.deepEqual(edges.map(matching),[[2],[0,2,3],[3]]);
  assert.deepEqual(trace.map(total),[22,24,12]);
  const all = stages.flatMap(s => s.rows);
  assert.equal(new Set(all.map(p => JSON.stringify(p.vertices))).size, all.length);
  assert.equal(all.flatMap(phases).length, 20);
  for (const p of [...edges,...trace,solo.at(-1)]) {
    const scales = p.vertices.map(([x,y],i) => {
      const [a,b] = p.vertices[(i+1)%p.vertices.length];
      return Math.hypot(a-x,b-y)/p.lengths[i];
    });
    assert.ok(scales.every(scale => Math.abs(scale-scales[0]) < 0.001));
  }
  const classify = points => {
    if (points.length === 3) return corners(points).length === 1 ? "triangle" : "other";
    if (corners(points).length !== 4) return "other";
    const lengths = points.map(([x,y],i) => {
      const [a,b] = points[(i+1)%4];
      return Math.hypot(a-x,b-y);
    });
    return Math.abs(lengths[0]-lengths[1]) < 0.001 ? "square" : "rectangle";
  };
  for (const p of solo.slice(0,-1)) assert.equal(classify(p.vertices),p.answer);
});

test("checks distinguish misaligned cards, corner counts, unequal sides and incomplete sums", () => {
  const [gauge, marks, edges, trace] = stages.map(s => s.rows[0]);
  assert.equal(issueFor(gauge,"gauge",{}),"place");
  assert.equal(issueFor(gauge,"gauge",{placed:true,turn:1}),"align");
  assert.equal(issueFor(gauge,"gauge",{placed:true,turn:0,choice:"no"}),"missFit");
  assert.equal(issueFor(gauge,"gauge",{placed:true,turn:0,choice:"yes"}),"");
  assert.equal(issueFor(marks,"corners",{marks:[1]}),"missing");
  assert.equal(issueFor(edges,"edges",{marks:[1]}),"short");
  assert.equal(issueFor(stages[2].rows[2],"edges",{marks:[2]}),"long");
  assert.equal(issueFor(trace,"trace",{marks:[0,1,2]}),"trace");
  assert.equal(issueFor(trace,"total",{value:"7"}),"oneSide");
  assert.equal(issueFor(trace,"total",{value:"11"}),"half");
  assert.equal(issueFor(trace,"total",{value:"２２"}),"");
});
