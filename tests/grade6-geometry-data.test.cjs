"use strict";

const assert = require("node:assert/strict");
const test = require("node:test");
const {units,targets,check,mirror,classify} = require("../grade6-geometry-data.js");

const circle = units["circle-area"].stages;
const symmetry = units["shape-symmetry"].stages;

test("all circle work preserves the original area and uses exact fractions of 3.14", () => {
  const formulas = new Set();
  for (const stage of circle) for (const q of stage.rows) {
    if (q.phases.includes("area")) {
      const size = q.diameter ? q.diameter : q.r*2;
      const numerator = 157 * (size**2 - (q.inner ? 4*q.inner**2 : 0));
      const result = numerator/(200*(q.den||1));
      assert.equal(targets.area(q),result);
      assert.equal(check(q,"area",String(result)+" cm²"),"");
      assert.notEqual(check(q,"area",String(result+1)),"");
    }
    const lesson = [q.mode,q.r,q.diameter,q.den,q.inner,q.factor,q.parts].join(":");
    assert.ok(!formulas.has(lesson),lesson);
    formulas.add(lesson);
    if (q.parts) {
      assert.ok(q.parts>=8 && q.parts%4===0);
      assert.ok(Math.abs(q.r*q.r*3.14/q.parts*q.parts-q.r*q.r*3.14)<1e-9);
    }
  }
  assert.equal(circle.at(-1).rows.every(q=>q.phases.length===1),true);
  assert.equal(targets.area(circle[3].rows[0]),132.665);
  assert.equal(check(circle[2].rows[0],"area","３７．６８㎠"),"perimeter");
  assert.equal(check(circle[4].rows[0],"area","314 cm2"),"whole");
  assert.equal(check(circle[5].rows[0],"area","182.12"),"add");
  assert.equal(check(circle[3].rows[0],"radius","６．５ ｃｍ"),"");
  assert.equal(check(circle[3].rows[0],"area","132.67"),"area");
});

test("folds, both axis directions, fixed points and half-turns agree with geometric oracles", () => {
  assert.deepEqual(symmetry[0].rows.map(q=>targets.axis(q)),["yes","yes","no"]);
  const inputs = symmetry.flatMap(stage=>stage.rows).filter(q=>q.line);
  for (const q of inputs) for (const [i,p] of q.points.entries()) {
    const t=mirror(p,q.line);
    assert.deepEqual(mirror(t,q.line),p);
    assert.ok(t.every(v=>Number.isInteger(v)&&v>=0&&v<=8));
    const [x,y]=p, [u,v]=t;
    const {kind,k}=q.line;
    if (kind==="vertical") assert.deepEqual([x+u,y-v],[2*k,0]);
    if (kind==="horizontal") assert.deepEqual([x-u,y+v],[0,2*k]);
    if (kind==="diagonal") assert.deepEqual([x+u,y+v,x-y,u-v],[y+v,y+v,x-y,y-x]);
    if (kind==="center") assert.deepEqual([x+u,y+v],k.map(value=>2*value));
    if (q.phases.includes("point")) {
      assert.equal(check(q,"point",[u,v].join(","),i),"");
      assert.notEqual(check(q,"point",[u===8?7:u+1,v].join(","),i),"");
    }
  }
  const [vertical,center,diagonal]=symmetry[5].rows;
  for (const q of [vertical,center,diagonal]) assert.equal(targets.point(q,0),q.points[0].join(","));
  for (const q of symmetry[4].rows) assert.equal(new Set(q.points.map((_,i)=>targets.point(q,i))).size,3);
});

test("authored shape classifications include every class and tolerate different vertex starts", () => {
  const expected=[["line","point","both","neither"],["both","point","line","neither"]];
  const sets=[symmetry[6].rows,symmetry[7].rows.filter(q=>q.mode==="shape")];
  sets.forEach((rows,i)=>rows.forEach(({points},j)=>{
    assert.equal(classify(points),expected[i][j]);
    assert.equal(classify([...points.slice(2),...points.slice(0,2)].reverse()),expected[i][j]);
  }));
  const shapeKey = q => JSON.stringify([q.mode,q.line,q.points]);
  const seen=new Set(symmetry.slice(0,-1).flatMap(s=>s.rows.map(shapeKey)));
  assert.ok(symmetry.at(-1).rows.every(q=>!seen.has(shapeKey(q))));
  const rows=[...circle,...symmetry].flatMap(s=>s.rows);
  assert.equal(rows.length,55);
  assert.equal(rows.reduce((count,q)=>count+q.phases.length,0),90);
});

test("circle recovery excludes seen and reserved prompts and classifies exhausted repeats",()=>{
  const data=require("../grade6-geometry-data.js");
  const practice=require("node:vm").runInNewContext(require("node:fs").readFileSync(require.resolve("../practice-retry.js"),"utf8")+"\nSansuPractice");
  const stages=data.units["circle-area"].stages, first=stages[7].rows[0];
  const key=offset=>data.circleAt(first,offset);
  const seen=data.circleHistory(stages,{},7,{results:[]});
  const recovery={firstIssue:"perimeter",firstAttempt:{phase:"area",input:"131.88"},issue:"perimeter",mode:"offer",round:0,practice:0};
  const context=practice.advance(recovery,key,[...seen,key(1)]);
  assert.notEqual(context.offset,1);
  const retry=practice.advance(context,key,[...seen,key(1)]);
  assert.ok(!retry.repeated);
  assert.equal(practice.outcome(retry).firstAttempt.input,"131.88");
  const old=data.restoreCircleRecovery(first,{...recovery,mode:"practice",round:5,practice:4},seen,null);
  assert.equal(old.offset,1);
  assert.ok(old.repeated);
  assert.equal(old.visits.length,8);
  const repeat=practice.advance(old,key,seen);
  assert.equal(practice.outcome(repeat).retryIndependent,false);
  assert.equal(practice.outcome(repeat).reviewIndependent,true);
  assert.notEqual(repeat.offset,old.offset);
  const otherState={7:{results:[{practice:4}]}};
  assert.ok(data.circleHistory(stages,otherState,0,{results:[]}).includes(key(8)));
});
