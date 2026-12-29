"use strict";

const assert = require("node:assert/strict");
const {test} = require("node:test");
const fs = require("node:fs");
const path = require("node:path");
const replay = require("../replay-practice");
const audit = require("../tools/replay-audit.cjs");
const group = require("../group-data");
const day = require("../day-span-data");
const records = require("../record-context-data");
const fraction = require("../fraction-operations-data");
const rows = audit.classify(audit.catalogue());
const routeData = route => rows.find(item=>item.route===route);
const alternatives = ({route,stage}) => [1,2].map(id=>replay.apply(route,stage,replay.makePlan(route,id)));

test("the published route inventory has one conservative classification for every stage",()=>{
  assert.equal(rows.length,923);
  assert.equal(new Set(rows.map(row=>row.route)).size,rows.length);
  assert.deepEqual(new Set(rows.filter(row=>row.mode).map(row=>row.grade)), new Set([1,2,3,4,5,6]));
  const tsv=fs.readFileSync(path.join(__dirname,"../replay-audit.tsv"),"utf8").trimEnd().split(/\r?\n/);
  assert.deepEqual(tsv.slice(1),rows.map(({grade,route,title,reason})=>[grade,route,reason,title].join("\t")));
  for (const entry of rows) {
    const {route,stage,mode} = entry;
    if (!mode) { assert.equal(replay.makePlan(route,1),null); continue; }
    assert.ok(stage,route);
    if (!["half/5","group/2","group/6"].includes(route)) assert.ok(stage.solo || stage.independent,route);
    assert.strictEqual(replay.apply(route,stage,replay.planFor(route,{id:1,sameOrder:true})),stage,route);
    if (mode==="order") {
      assert.ok(stage.rows.length>1,route);
      const original=audit.signature(stage);
      for (const practice of alternatives(entry)) {
        assert.deepEqual(audit.signature(practice).sort(),[...original].sort(),route);
        assert.notDeepEqual(audit.signature(practice),original,route);
      }
    }
    if (mode==="seed-order") {
      const plan=replay.makePlan(route,1);
      for(const seed of [1,2,3]) assert.equal(replay.practiceSeed(seed+3,plan),replay.practiceSeed(seed,plan)+3,route);
      assert.deepEqual([1,2,3].map(seed=>replay.practiceSeed(seed,plan)),[2,3,1],route);
      assert.equal(replay.practiceSeed(0,plan),0,route);
    }
  }
});

test("old in-progress records retain the exact five historical rotations; old fixed attempts stay fixed",()=>{
  for (const route of ["half/5","triangle/7","paired-bars/3","compare-conditions/3","case-repair/2"]) {
    const {stage} = routeData(route);
    for (const id of [1,2,7]) {
      const plan = replay.planFor(route,{id,sameOrder:false});
      const offset=1+(id-1)%(stage.rows.length-1);
      assert.deepEqual(replay.apply(route,stage,plan).rows,[...stage.rows.slice(offset),...stage.rows.slice(0,offset)]);
    }
  }
  assert.equal(replay.planFor("average/8",{id:3,sameOrder:false}),null);
  assert.equal(replay.planFor("group/2",{id:3,sameOrder:false,practice:{version:99,mode:"layout",set:2}}),null);
});

test("sorting and selecting a graph changes positions while retaining quantities and one correct option",()=>{
  const groups=routeData("group/2");
  for (const version of alternatives(groups)) {
    version.rows.forEach((cards,i)=>{
      const original=groups.stage.rows[i];
      assert.equal([...cards].sort().join(""),[...original].sort().join(""));
      assert.notEqual(cards,original);
      const bins=[...cards].map((card,n)=>[n,Number(card)]);
      assert.equal(group.check("sort",cards,{phase:0,bins}),"");
      const wrong=bins.map(([n,k])=>[n,n===0?1-k:k]);
      assert.equal(group.check("sort",cards,{phase:0,bins:wrong}),"wrongBin");
    });
  }
  const graph=routeData("record-context/3");
  for (const version of alternatives(graph)) {
    version.rows.forEach((question,i)=>{
      const original=graph.stage.rows[i];
      assert.deepEqual([...question.records].map(String).sort(),[...original.records].map(String).sort());
      assert.notDeepEqual(question.records,original.records);
      assert.deepEqual(records.read(question),records.read(original));
      const plots=records.graphs(question);
      assert.notDeepEqual(plots[0],plots[1]);
      assert.equal(records.assess(question,"graph",{chart:question.chartIndex}),"");
      assert.notEqual(records.assess(question,"graph",{chart:1-question.chartIndex}),"");
    });
  }
});

test("new number-line and elapsed-time slots retain zero and exact boundaries",()=>{
  const numberLine=routeData("group/6");
  for (const version of alternatives(numberLine)) {
    // The last slot deliberately still includes the number zero.
    assert.deepEqual(Array.from(version.rows.at(-1)),Array.from(numberLine.stage.rows.at(-1)));
    version.rows.forEach(([start,gap],i)=>{
      assert.equal(gap,numberLine.stage.rows[i][1]);
      assert.ok(start>=0 && start+4<=10);
      const answer=start+gap;
      assert.equal(group.check("order",[start,gap],{phase:0,value:answer}),"");
      assert.notEqual(group.check("order",[start,gap],{phase:0,value:answer+1}),"");
    });
  }
  const clock=routeData("day-span/3");
  for (const version of alternatives(clock)) {
    version.rows.forEach((q,i)=>{
      const original=clock.stage.rows[i];
      const total=q.kind==="duration" ? q.hours*60+(q.extra||0) : q.start+q.minutes;
      const expected=[Math.floor(total/1440), Math.floor(total/60)%24,total%60];
      const old=day.expected(original);
      assert.equal(q.kind,original.kind);
      assert.equal(expected[0],old[0]);
      assert.equal(expected[1]===0,old[1]===0);
      assert.equal(expected[2]===0,old[2]===0);
      assert.equal(day.issue(q,expected.map(String),0),"");
      const wrong=[expected[0]+1,...expected.slice(1)].map(String);
      assert.equal(day.issue(q,wrong,0),"day");
    });
  }
});

test("rounding and average reuse the existing model with answers computed independently",()=>{
  const rounding=routeData("rounding/14");
  for (const version of alternatives(rounding)) {
    const boundary=version.build(1);
    const {target,result,u}=boundary.model;
    assert.equal(boundary.steps[0].answer,Number(Math.floor((target+u/2)/u)*u!==result));
    const shopping=version.build(2);
    assert.equal(shopping.steps[0].options[shopping.steps[0].answer],"切り上げ");
    assert.equal(shopping.steps[1].answer,shopping.model.prices.reduce((n,p)=>n+Math.ceil(p/100)*100,0));
    const upper=version.build(3);
    assert.equal(upper.steps.at(-1).answer,Math.round(upper.model.n/1000)*1000);
    assert.equal(String(upper.model.n).length,String(rounding.stage.build(3).model.n).length);
    assert.deepEqual(version.build(4),rounding.stage.build(4),"recovery remains the existing example");
  }
  const average=routeData("average/8");
  for (const version of alternatives(average)) {
    version.rows.forEach((q,i)=>{
      const nums=(q.story.match(/\d+(?:\.\d+)?(?= cm)/g)||[]).map(Number);
      const mean=series=>series.reduce((a,b)=>a+b,0)/series.length;
      assert.equal(q.kind,average.stage.rows[i].kind);
      switch(q.kind) {
        case "average-compare": assert.equal(q.answer,mean(nums.slice(0,2))>mean(nums.slice(2))?"A":"B"); break;
        case "average-inverse": assert.equal(q.answer,Number(q.story.match(/^\d+/)[0])*nums[0]); break;
        default: assert.equal(q.answer,mean(nums));
      }
    });
  }
});

test("fraction equivalents retain representation, zero, word-problem unit and rational grading",()=>{
  for(const id of ["fraction-multiply","fraction-divide"]) {
    const unit=fraction.units[id];
    const stage=routeData(id+"/8");
    for (const version of alternatives(stage)) version.rows.forEach((row,i)=>{
      const [a,b,c,d]=row;
      const original=stage.stage.rows[i];
      const q=fraction.problem(unit,row);
      const n=id==="fraction-multiply"?a*c:a*d;
      const denominator=id==="fraction-multiply"?b*d:b*c;
      assert.ok(denominator>0);
      assert.deepEqual([4,5,6].map(i=>Boolean(row[i])),[4,5,6].map(i=>Boolean(original[i])));
      assert.equal(row[0]===0,original[0]===0);
      assert.equal(q.answerUnit,original[7]);
      if(q.story) assert.doesNotMatch(q.story,/\{[ab]\}/);
      assert.equal(fraction.check(q,"answer",n+"/"+denominator+(q.answerUnit||"")),"");
      assert.notEqual(fraction.check(q,"answer",(n+1)+"/"+denominator),"");
      const first=fraction.parse(q.textA),second=fraction.parse(q.textB);
      assert.equal(first[0]*b,first[1]*a);
      assert.equal(second[0]*d,second[1]*c);
    });
  }
});
