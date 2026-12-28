"use strict";

const assert=require("node:assert/strict");
const fs=require("node:fs");
const vm=require("node:vm");
const {test}=require("node:test");
const data=require("../grade6-volume-ratio-data");
const {units,ratioRecovery,ratioOffsets,ratioIdentity,ratioPrerequisite,targets,check}=data;
const helper=vm.runInNewContext(fs.readFileSync(require.resolve("../practice-retry"),"utf8")+"\nSansuPractice");
const stages=units.ratio.stages;
const originals=stages.at(-1).rows;

test("24a2afc reuses the same exercises on round 16 and repeats simplified ratios earlier",()=>{
  const make=(q,{mode,round})=>ratioRecovery(q,1+(2*(round-1)+Number(mode==="retry"))%30,mode==="practice");
  assert.deepEqual(make(originals[0],{mode:"retry",round:16}),make(originals[0],{mode:"retry",round:1}));
  const first=make(originals[2],{mode:"retry",round:1});
  const fourth=make(originals[2],{mode:"retry",round:4});
  assert.notEqual(first.a,fourth.a);
  assert.equal(ratioIdentity(first),ratioIdentity(fourth));
  console.log("24a2afc: exact retry repeats on round 16; equivalent simple ratio repeats on round 4.");
});

test("each skill exhausts its distinct candidates before a review, even beyond 4 cycles",()=>{
  for(const original of originals){
    const at=offset=>ratioIdentity(ratioRecovery(original,offset));
    const seen=new Set([ratioIdentity(original)]);
    const all=new Set(ratioOffsets.map(at));
    const state={};
    const skill=original.phases[0];
    helper.miss(state,"first");
    let reviewed=false;
    assert.ok(stages[ratioPrerequisite[skill]-1].rows.length);
    for(let round=1;round<=18;round++){
      for(const mode of ["practice","retry"]){
        state.recovery=helper.advance(state.recovery,at,[ratioIdentity(original)],ratioOffsets);
        assert.equal(state.recovery.mode,mode);
        const offset=helper.variation(state.recovery);
        const q=ratioRecovery(original,offset,mode==="practice");
        assert.equal(q.phases.at(-1),skill);
        assert.equal(ratioIdentity(q),at(offset));
        assert.equal(check(q,skill,targets[skill](q)),"");
        const repeated=seen.has(at(offset));
        assert.equal(state.recovery.repeated,repeated);
        if(repeated) assert.ok([...all].every(key=>seen.has(key)));
        seen.add(at(offset));
      }
      const result=helper.outcome(state.recovery);
      reviewed ||= result.reviewIndependent;
      assert.equal(result.firstIssue,"first");
      assert.equal(result.retryIndependent,!result.reviewIndependent);
      helper.miss(state,"later");
    }
    assert.ok(reviewed,skill);
  }
});

test("prior stages, unfinished supported work and previous retries reserve their questions",()=>{
  const original=originals[0];
  const variant=(_stage,q,offset)=>ratioRecovery(q,offset);
  const make=offset=>ratioIdentity(ratioRecovery(original,offset));
  const saved={1:{results:[{}]},7:{results:[],seen:[make(1)],recovery:{mode:"practice",round:1,offset:2,visits:[make(2)]}}};
  const seen=helper.lessonHistory(stages,saved,7,saved[7],ratioIdentity,variant,ratioOffsets);
  const next=helper.advance(saved[7].recovery,make,seen,ratioOffsets);
  assert.ok(seen.includes(ratioIdentity(stages[1].rows[0])));
  assert.equal(next.offset,3);
  assert.equal(next.repeated,false);
});

test("an older unfinished cyclic retry preserves its givens and cannot claim duplicate transfer",()=>{
  const original=originals[0];
  const at=offset=>ratioIdentity(ratioRecovery(original,offset));
  const saved={mode:"retry",round:16,practice:16,firstIssue:"ratioReverse",firstAttempt:{input:"12:17"}};
  const restored=helper.restore(saved,at,[ratioIdentity(original)],ratioOffsets);
  assert.equal(restored.offset,2);
  assert.equal(restored.repeated,true);
  assert.deepEqual(helper.outcome(restored).firstAttempt,saved.firstAttempt);
  assert.equal(helper.outcome(restored).retryIndependent,false);
});

test("each equivalent-ratio and partition row can lead to distinct unassisted work",()=>{
  for (const stage of [stages[3],stages[6]]) {
    for (const original of stage.rows) {
      const at=offset=>ratioIdentity(ratioRecovery(original,offset));
      const seen=stage.rows.map(ratioIdentity);
      assert.ok(new Set(ratioOffsets.map(at)).size>=12);
      const future=helper.advance({mode:"practice",round:1,practice:0},at,seen,ratioOffsets);
      assert.equal(future.repeated,false);
      assert.ok(!seen.includes(at(future.offset)));
      for (const offset of ratioOffsets) {
        const q=ratioRecovery(original,offset);
        const phase=original.phases.at(-1);
        assert.deepEqual(q.phases,[phase]);
        const solution=q.total?q.total/(q.a+q.b)*(phase==="leftShare"?q.a:q.b):[q.a*q.groups,q.b*q.groups].join(":");
        assert.equal(check(q,phase,solution),"");
      }
    }
  }
});
