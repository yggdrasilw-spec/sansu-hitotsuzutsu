const assert=require("node:assert/strict");
const fs=require("node:fs");
const vm=require("node:vm");
const {test}=require("node:test");
const {courses,recoveryQuestion}=require("../relation-data");
const practice=vm.runInNewContext(fs.readFileSync(require.resolve("../practice-retry"),"utf8")+"\nSansuPractice");
const stage=courses["division-remainder"].stages.at(-1);
const identify=q=>q.n+"/"+q.d;
const variant=(q,offset)=>recoveryQuestion(stage,q,offset);
const keyAt=offset=>identify(variant(stage.rows[0],offset));

test("the fourth retry is a review after all seven alternate divisions have been visited",()=>{
  const state={};
  const known=["38/7"];
  const visited=new Set(known);
  practice.miss(state,"quotient");
  for(let round=1;round<=4;round++){
    state.recovery=practice.advance(state.recovery,keyAt,known);
    const example=keyAt(practice.variation(state.recovery));
    assert.ok(!visited.has(example));
    visited.add(example);
    state.recovery=practice.advance(state.recovery,keyAt,known);
    const retry=keyAt(practice.variation(state.recovery));
    assert.equal(state.recovery.repeated,round===4);
    assert.equal(visited.has(retry),round===4);
    assert.equal(practice.outcome(state.recovery).retryIndependent,round<4);
    if(round<4) practice.miss(state,"whole");
    visited.add(retry);
  }
  assert.equal(practice.outcome(state.recovery).firstIssue,"quotient");
  assert.equal(practice.outcome(state.recovery).reviewIndependent,true);
  assert.equal(practice.outcome(state.recovery).practice,4);
});

test("distinct offsets with the same operands do not establish a new question",()=>{
  const state={};
  const values=["original","one","one","two","two","one","two","one"];
  const key=offset=>values[offset];
  practice.miss(state,"quotient");
  state.recovery=practice.advance(state.recovery,key,["one"]);
  assert.equal(practice.variation(state.recovery),3);
  assert.equal(state.recovery.repeated,false);
  state.recovery=practice.advance(state.recovery,key,["one"]);
  assert.equal(state.recovery.repeated,true);
});

test("a legacy open retry keeps its operands and reclassifies its duplicate",()=>{
  const original={mode:"retry",round:4,practice:4,firstIssue:"remainder",attempt:"1"};
  const restored=practice.restore(original,keyAt,["38/7"]);
  assert.equal(practice.variation(restored),1);
  assert.equal(restored.repeated,true);
  assert.equal(restored.visits.length,7);
  assert.equal(practice.outcome(restored).firstAttempt,undefined);
  assert.equal(practice.restore(restored,keyAt,["38/7"]),restored);
});

test("past original, assisted and independent items remain in the session history",()=>{
  const seen=practice.previouslySeen(stage.rows,[{practice:1},{visits:["44/5"]}],["11/2"],identify,variant);
  for(const key of ["38/7","27/8","54/9","52/8","68/9","44/5","11/2"]) assert.ok(seen.includes(key));
});

test("opening another stage excludes originals and unfinished retries already shown",()=>{
  const stages=courses["division-remainder"].stages;
  const saved={0:{results:[]},5:{results:[],recovery:{mode:"retry",round:1,practice:1}}};
  const seen=practice.lessonHistory(stages,saved,4,{results:[]},identify,recoveryQuestion);
  for(const key of ["14/3","23/4","38/7","52/8","68/9"]) assert.ok(seen.includes(key),key);
});
