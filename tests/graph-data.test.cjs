"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { stages, height, problem, graphColumn, verdict } = require("../graph-data.js");

function responses(q) {
  return { sorted:[...q.pictures], marks:q.pictures.map(() => true), tallies:[...q.counts],
    numbers:q.counts.map(String), grid:q.counts.map(graphColumn), answer:String(q.amount), choice:null };
}

test("all 32 datasets have independently derived answers for all 64 checks", () => {
  const scenes = new Set();
  let checks = 0;
  for (const stage of stages) {
    assert.equal(stage.rows.length,4);
    for (const [i,row] of stage.rows.entries()) {
      const q = problem(stage,i);
      const [scene,...counts] = row;
      const signature = scene+":"+counts.join();
      assert.ok(!scenes.has(signature),signature);
      scenes.add(signature);
      const groups = [0,1,2].map(k => q.pictures.reduce((n,picture) => n+Number(picture === k),0));
      assert.deepEqual(groups,counts);
      assert.ok(counts.every(n => n >= 0 && n <= height));
      assert.deepEqual(q.order.slice().sort(),[0,1,2]);
      assert.equal(q.order.join() === "0,1,2",!stage.reorder);
      const [a,b] = q.pair.map(k => groups[k]);
      const combined = Array(a).fill(0).concat(Array(b).fill(1));
      const comparison = a === b ? "equal" : a > b ? "more" : "less";
      assert.equal(q.relation,comparison);
      assert.equal(q.amount,q.total ? combined.length : combined.length-2*Math.min(a,b));
      for (const phase of stage.phases) {
        const r = responses(q);
        r.choice = phase === "compare" ? comparison : q.total ? "+" : "−";
        assert.equal(verdict(q,phase,r).code,"ok",phase);
        checks++;
      }
    }
  }
  assert.equal(scenes.size,32);
  assert.equal(checks,64);
});

test("wrong placements, unmatched records, graph gaps, zero, ties and operation errors are distinct", () => {
  const sorted = problem(stages[0],0);
  let r = responses(sorted);
  r.sorted[0] = (r.sorted[0]+1)%3;
  assert.deepEqual(verdict(sorted,"sort",r),{code:"sort",target:0});
  const tally = problem(stages[1],0);
  r = responses(tally);
  r.tallies[0]++;
  assert.equal(verdict(tally,"tally",r).code,"double");
  r = responses(tally);
  r.marks[0] = false;
  r.tallies[tally.pictures[0]]--;
  assert.equal(verdict(tally,"tally",r).code,"unmarked");
  const zero = problem(stages[2],0);
  r = responses(zero);
  r.numbers[0] = "";
  assert.equal(verdict(zero,"table",r).code,"zero");
  const graph = problem(stages[4],0);
  r = responses(graph);
  r.grid[2][1] = false;
  r.grid[2][3] = true;
  assert.deepEqual(verdict(graph,"graph",r),{code:"gap",target:2});
  r = responses(graph);
  r.grid[1][0] = true;
  assert.deepEqual(verdict(graph,"graph",r),{code:"zero",target:1});
  const tied = problem(stages[5],1);
  r = responses(tied);
  r.choice = "more";
  assert.equal(verdict(tied,"compare",r).code,"equal");
  for (const [index,expected,wrong] of [[0,"difference","+"],[1,"total","−"]]) {
    const q = problem(stages[6],index);
    r = responses(q);
    r.choice = wrong;
    assert.equal(verdict(q,"expression",r).code,expected);
    r.answer = String(q.total ? Math.abs(q.operands[0]-q.operands[1]) : q.operands[0]+q.operands[1]);
    if (Number(r.answer) !== q.amount) assert.equal(verdict(q,"amount",r).code,expected);
  }
});

test("sorting follow-ups use fresh sets of consistent picture cards",()=>{
  const {stages,problem,sortReview,sortReviewCount,verdict}=require("../graph-data.js");
  const signature=q=>[q.subject,...q.counts].join(":");
  const originals=new Set(stages[0].rows.map((_,i)=>signature(problem(stages[0],i))));
  const seen=new Set();
  for(let i=0;i<sortReviewCount;i++){
    const q=sortReview(i), key=signature(q);
    assert.ok(!originals.has(key)&&!seen.has(key));
    seen.add(key);
    assert.deepEqual(q.counts,q.names.map((_,k)=>q.pictures.filter(kind=>kind===k).length));
    assert.equal(verdict(q,"sort",{sorted:q.pictures}).code,"ok");
    assert.equal(verdict(q,"sort",{sorted:[null,...q.pictures.slice(1)]}).code,"missing");
  }
  assert.equal(seen.size,sortReviewCount);
});

test("unseen tally examples keep exact one-to-one totals and numeric rows",()=>{
  const {tallyReview,tallyReviewCount,sortReview,sortReviewCount,tally}=require("../graph-data.js");
  const signature=q=>[q.subject,...q.counts].join(":");
  const used=new Set(stages.slice(0,3).flatMap(stage=>stage.rows.map((_,i)=>signature(problem(stage,i)))));
  for(let i=0;i<sortReviewCount;i++) used.add(signature(sortReview(i)));
  for(let i=0;i<tallyReviewCount;i++){
    const q=tallyReview(i);
    assert.ok(!used.has(signature(q)));
    used.add(signature(q));
    const marks=q.pictures.map(()=>true);
    assert.deepEqual(tally(q,marks),q.counts);
    assert.equal(verdict(q,"tally",{marks,tallies:q.counts}).code,"ok");
    assert.equal(verdict(q,"table",{numbers:q.counts.map(String)}).code,"ok");
  }
});

test("fresh comparisons require reading names across orders and cover tie, greater, less and zero",()=>{
  const {comparisonReview,comparisonReviewCount}=require("../graph-data.js");
  const signature=q=>[q.subject,...q.counts].join(":");
  const used=new Set(stages.flatMap(stage=>stage.rows.map((_,i)=>signature(problem(stage,i)))));
  const relations=new Set();
  let hasZero=false;
  for(let i=0;i<comparisonReviewCount;i++){
    const q=comparisonReview(i);
    assert.ok(!used.has(signature(q)),signature(q));
    used.add(signature(q));
    assert.notDeepEqual(q.order,[0,1,2]);
    const counts=q.names.map((_,k)=>q.pictures.filter(kind=>kind===k).length);
    const [a,b]=q.pair.map(k=>counts[k]);
    const relation=a===b?"equal":a>b?"more":"less";
    relations.add(relation);
    hasZero ||= counts.includes(0);
    assert.equal(verdict(q,"readTable",{numbers:counts.map(String)}).code,"ok");
    assert.equal(verdict(q,"compare",{choice:relation}).code,"ok");
  }
  assert.deepEqual([...relations].sort(),["equal","less","more"]);
  assert.ok(hasZero);
});
