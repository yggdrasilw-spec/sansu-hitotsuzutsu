"use strict";

const assert = require("node:assert/strict");
const test = require("node:test");
const {stages, choices, error, point, sectionRadius, readAnswer} = require("../circle-data");

test("the seven original stages retain 25 items, with six silhouette items appended", () => {
  assert.deepEqual(stages.map(s => s.rows.length),[3,3,3,3,3,3,7,3,3]);
  assert.deepEqual(stages.filter(s => s.solo),[stages[6],stages[8]]);
  const items = stages.flatMap(s => s.rows);
  assert.equal(new Set(items.map(p => JSON.stringify(p))).size,31);
  for (const p of items) {
    assert.equal(error(p,p.correct,true),"");
    if (p.kind==="compass") {
      assert.equal(p.widths.filter(n => n===p.radius).length,1);
      assert.equal(error(p,p.correct),"turn");
    } else if (p.kind==="length") {
      assert.equal(p.correct*2,p.diameter);
    } else {
      assert.ok(choices(p)[p.correct]);
    }
  }
});

test("radius rotation preserves distance and centered sphere sections are largest", () => {
  const center = [14,68];
  for (const degrees of [-180,-60,0,45,100,195,360]) {
    const [x,y] = point(center,59,degrees);
    assert.ok(Math.abs(Math.hypot(x-center[0],y-center[1])-59)<1e-9);
  }
  assert.equal(sectionRadius(59,0),59);
  assert.equal(sectionRadius(59,-39),sectionRadius(59,39));
  assert.ok(sectionRadius(59,39)<sectionRadius(59,20));
});

test("full width text and alternate answer names are accepted with distinct recovery", () => {
  const [center,radius,diameter,length,compass,ball] = stages.map(s => s.rows[0]);
  assert.equal(readAnswer(center,"  ｂ "),center.correct);
  assert.equal(readAnswer(radius,"う"),radius.correct);
  assert.equal(readAnswer(length,"７　㎝"),7);
  assert.equal(readAnswer(length,"7ミリメートル"),null);
  assert.equal(readAnswer(compass," ３せんち "),compass.correct);
  assert.equal(readAnswer(ball,"きゅう"),ball.correct);
  assert.equal(readAnswer(stages[5].rows[2],"ちゅうしんをとおる"),1);
  assert.equal(error(diameter,2),"offCenter");
  assert.equal(error(diameter,0),"oneEnd");
  assert.equal(error(length,14),"whole");
  assert.equal(error(length,28),"double");
  assert.equal(error(compass,0),"short");
  assert.equal(error(compass,2),"long");
});
