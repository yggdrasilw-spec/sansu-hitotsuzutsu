
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const d = require("../grade6-relations-stats-data.js");

test("every authored relation has the stated invariant and a unique correct choice", () => {
  const unit = d.units["proportional-change"];
  for (const stage of unit.stages) for (const q of stage.rows) {
    assert.ok(q.xs.length >= 2);
    for (const x of q.xs.filter(x => x > 0)) {
      if (q.form === "prop") assert.equal(d.y(q,x) / x,q.k);
      if (q.form === "inverse") assert.equal(d.y(q,x) * x,q.k);
    }
    for (const [i,key] of q.phases.entries()) {
      const target = d.targets[key]?.(q,i);
      assert.equal(d.check(q,key,d.numeric.includes(key)?String(target):target,i),"");
      const choices = d.options(q,key);
      if (choices) assert.equal(choices.filter(([id]) => id === target).length,1);
      if (key === "plotRelation") {
        const [x,y] = target.split(",").map(Number);
        assert.ok([x,y].every(n => Number.isInteger(n) && n >= 0 && n <= 8));
      }
    }
  }
});

test("every statistics set preserves observations, and each class includes its lower bound", () => {
  for (const stage of d.units["data-investigation"].stages) for (const q of stage.rows) {
    const values = q.values;
    if (q.bounds) {
      const counts = q.bounds.slice(0,-1).map((lower,i) => values.filter(n => n >= lower && n < q.bounds[i+1]).length);
      assert.deepEqual(d.hist(q),counts);
      assert.equal(counts.reduce((a,b) => a+b,0),values.length);
    }
    for (const [i,key] of q.phases.entries()) {
      const target = d.targets[key]?.(q,i);
      const input = key === "balance" ? values.map(() => values.reduce((sum,n) => sum+n,0)/values.length) : d.numeric.includes(key) ? String(target) : target;
      assert.equal(d.check(q,key,input,i),"",stage.title+" "+key);
    }
  }
});

test("guided and independent questions use distinct authored records", () => {
  for (const unit of Object.values(d.units)) {
    const guided = unit.stages.filter(stage => !stage.solo).flatMap(stage => stage.rows).map(({intro,phases,...source}) => JSON.stringify(source));
    const independent = unit.stages.filter(stage => stage.solo).flatMap(stage => stage.rows).map(({intro,phases,...source}) => JSON.stringify(source));
    assert.ok(independent.length >= 7);
    assert.equal(new Set(independent).size,independent.length);
    assert.ok(independent.every(row => !guided.includes(row)));
  }
});

test("zero, axis order, and histogram boundaries give targeted feedback", () => {
  const relations=d.units["proportional-change"].stages;
  const proportion=relations[1].rows[0];
  assert.equal(d.y(proportion,0),0);
  assert.equal(d.check(proportion,"constantRow","row-0"),"constantAtZero");
  assert.equal(d.check(proportion,"proportionConstant","２／３"),"reverseQuotient");
  assert.equal(d.check(proportion,"proportionConstant","３／２"),"");
  const inverse=relations[4].rows[0];
  assert.equal(d.y(inverse,0),undefined);
  assert.equal(d.check(inverse,"zeroRelation","zero"),"zeroRelation");
  const plot=relations[3].rows.find(q=>d.y(q,q.x)!==q.x);
  assert.equal(d.check(plot,"plotRelation",[d.y(plot,plot.x),plot.x].join(",")),"swapAxes");
  const binSet=d.units["data-investigation"].stages[0].rows[0];
  const i=binSet.values.findIndex(n=>binSet.bounds.slice(1,-1).includes(n));
  assert.ok(i>=0);
  const correct=d.bucket(binSet,binSet.values[i]);
  assert.equal(d.check(binSet,"classBin",String(correct-1),i),"boundary");
});

test("mean, median, and tied modes are derived separately from the source values", () => {
  const q={values:[1,3,3,7,7,21]};
  assert.equal(d.average(q),7);
  assert.equal(d.median(q),5);
  assert.deepEqual(d.modes(q.values),[3,7]);
  const balanced={values:[1,5,6]};
  assert.equal(d.check(balanced,"balance",[4,4,4]),"");
  assert.equal(d.check(balanced,"balance",[3,3,3]),"balance");
  assert.equal(d.check(balanced,"mean","12"),"totalNotMean");
});

test("histogram review variants keep disjoint equal bins and change the practice answer",()=>{
  const checked=new Set();
  for(const stage of d.units["data-investigation"].stages.slice(0,2)) {
    for(const q of stage.rows) {
      for(let offset=1;offset<=30;offset++) {
        const r=d.histogramReview(q,offset);
        assert.equal(r.unit,q.unit);
        assert.deepEqual(r.phases,q.phases);
        assert.notEqual(d.histogramIdentity(r),d.histogramIdentity(q));
        const width=r.bounds[1]-r.bounds[0];
        assert.ok(r.bounds.slice(1).every((v,i)=>v-r.bounds[i]===width));
        assert.ok(r.values.every(v=>r.bounds.slice(0,-1).filter((low,i)=>low<=v&&v<r.bounds[i+1]).length===1));
        assert.equal(d.hist(r).reduce((a,b)=>a+b),r.values.length);
        if(q.phases[0]==="barHeight") assert.notEqual(d.hist(r)[r.bin],d.hist(q)[q.bin]);
        checked.add(d.histogramIdentity(r));
      }
    }
  }
  assert.ok(checked.size>=60);
});

test("range comparison grades both marked endpoints and generates all three width relationships",()=>{
  const original=d.units["data-investigation"].stages[2].rows[1];
  const direct=d.directRange(original);
  assert.deepEqual(original.phases,["compareView","rangeGroup"]);
  const keys=new Set();
  const choices=new Set();
  for (let offset=1;offset<=15;offset++) {
    const q=d.practiceVariant(direct,offset);
    const [first,second]=[q.values,q.other].map(series=>Math.max(...series)-Math.min(...series));
    const correct=first===second?"same":first>second?"first":"other";
    choices.add(correct);
    keys.add(d.practiceIdentity(q));
    assert.equal(q.unit,original.unit);
    assert.equal(d.check(q,"rangeGroup",correct),"");
    assert.equal(d.check(q,"rangeGroup",correct==="same"?"first":"same"),"rangeGroup");
    for (const [index,key] of d.rangeKeys.entries()) {
      const series=[q.values,q.other][index];
      const left=Math.min(...series),right=Math.max(...series);
      assert.equal(d.check(q,key,[left,right].join(",")),"");
      assert.equal(d.check(q,key,[right,left].join(",")),"rangeEnds");
      assert.equal(d.check(q,key,[left,left].join(",")),"rangeEnds");
      assert.equal(d.check(q,key,String(left)),"rangeEnds");
    }
  }
  assert.equal(keys.size,15);
  assert.deepEqual(choices,new Set(["first","other","same"]));
});

test("mean and median review changes the data and asks for the same measure unaided",()=>{
  for (let i of [3,4]) {
    for(const original of d.units["data-investigation"].stages[i].rows) {
      const key=original.phases.at(-1);
      const identities=new Set();
      for(let offset=1;offset<=30;offset++) {
        const q=d.practiceVariant(original,offset);
        identities.add(d.practiceIdentity(q));
        const ordered=q.values.slice().sort((a,b)=>a-b), n=ordered.length;
        const answer=key==="mean"?ordered.reduce((a,b)=>a+b)/n:(ordered[(n-1)>>1]+ordered[n>>1])/2;
        assert.deepEqual(q.phases,[key]);
        assert.equal(q.unit,original.unit);
        assert.notEqual(answer,d.targets[key](original));
        if(key==="median") assert.equal(n%2,original.values.length%2);
        assert.equal(d.check(q,key,String(answer)),"");
      }
      assert.equal(identities.size,30);
    }
  }
});
