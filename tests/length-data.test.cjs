"use strict";

const { test } = require("node:test");
const assert = require("node:assert/strict");
const { stages, example, phasesFor, issue } = require("../length-data.js");

test("length practice and independent questions have distinct sizes and reachable fair comparisons", () => {
  const seen = new Set();
  for (const [stageIndex,stage] of stages.entries()) {
    const outcomes = new Set();
    for (const q of stage.rows) {
      const [a,b] = q.sizes;
      const answer = a > b ? "a" : a < b ? "b" : "same";
      outcomes.add(answer);
      const fingerprint = [q.kind,...[a,b].sort((x,y) => x-y)].join();
      assert.ok(!seen.has(fingerprint),fingerprint);
      seen.add(fingerprint);
      const work = { position:q.start, copy:false, tiles:[0,0], choice:"" };
      assert.equal(issue(q,"compare",work,false),"blank");
      for (const choice of ["a","b","same"]) {
        assert.equal(issue(q,"compare",{...work,choice},false) === "",choice === answer);
      }
      if (q.difference || q.kind === "difference") {
        const work = {aligned:true, covered:true, gapAnswer:String(Math.abs(a-b))};
        assert.equal(issue(q,"gapAnswer",{...work,aligned:false},false),"pairFirst");
        assert.equal(issue(q,"gapAnswer",{...work,covered:false},false),"pairFirst");
        assert.equal(issue(q,"gapAnswer",{...work,gapAnswer:""},false),"gapBlank");
        for (let n=0;n<=9;n++) {
          assert.equal(issue(q,"gapAnswer",{...work,gapAnswer:String(n)},false),n===Math.abs(a-b)?"":"gapCount");
        }
      }
      if (q.kind === "difference") continue;
      if (q.kind === "measure") {
        for (const [i,size] of q.sizes.entries()) {
          const phase = i === 0 ? "a" : "b";
          for (let count=0; count<=8; count++) {
            work.tiles[i] = count;
            assert.equal(issue(q,phase,work,false),count === size ? "" : count < size ? "gap" : "over");
          }
        }
        continue;
      }
      const fixedSize = q.kind === "copy" ? b : a;
      const movingSize = q.kind === "copy" ? a : b;
      const rightAligned = q.fixed+fixedSize-movingSize;
      assert.notEqual(q.start,q.fixed);
      assert.notEqual(q.start,rightAligned);
      if (q.kind === "copy") assert.equal(issue(q,"align",work,false),"copy");
      work.copy = true;
      for (let position=0; position<=7; position++) {
        assert.ok(position+movingSize<=15);
        work.position = position;
        for (const leftOnly of [true,false]) {
          const accepted = position === q.fixed || !leftOnly && position === rightAligned;
          assert.equal(issue(q,"align",work,leftOnly) === "",accepted);
        }
      }
      assert.ok(rightAligned>=0 && rightAligned<=7);
    }
    if (stageIndex < 3) assert.deepEqual([...outcomes].sort(),["a","b","same"]);
  }
  assert.ok(!seen.has([example.kind,...example.sizes].join()));
  assert.deepEqual(stages[3].rows.map(q=>q.kind),["direct","copy","measure"]);
  assert.equal(stages.flatMap(s=>s.rows).reduce((n,q)=>n+phasesFor(q).length,0),32);
});
