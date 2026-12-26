"use strict";

const assert=require("node:assert/strict");
const test=require("node:test");
const {units,targets,options,check,transformed,scaledPoint,caseKey,casesFor,validCase}=require("../grade6-scale-cases-data.js");
const scales=units["scale-drawings"].stages;
const cases=units["counting-cases"].stages;
const same=(a,b)=>assert.ok(Math.abs(a-b)<1e-9,a+" differs from "+b);
const angle=(a,b,c)=>{
  const u=[a[0]-b[0],a[1]-b[1]],v=[c[0]-b[0],c[1]-b[1]];
  return (u[0]*v[0]+u[1]*v[1])/(Math.hypot(...u)*Math.hypot(...v));
};

test("scale drawings preserve angles and scale every corresponding side, even with a turn",()=>{
  const pairRows=scales.flatMap(stage=>stage.rows).filter(q=>q.mode==="scale-pair");
  for (const q of pairRows) {
    const target=transformed(q);
    assert.equal(new Set(q.names).size,3);
    assert.equal(new Set(target.map(p=>p.join(","))).size,3);
    const p=q.points;
    if (q.stretch) {
      assert.ok(Math.abs(angle(p[1],p[q.corner],p[2])-angle(target[1],target[q.corner],target[2]))>0.01);
      assert.equal(check(q,"angleRule","change"),"");
      assert.equal(check(q,"scaleShape","no"),"");
    } else for (let i=0;i<3;i++) {
      const j=(i+1)%3,k=(i+2)%3;
      const edge=(rows)=>Math.hypot(rows[i][0]-rows[j][0],rows[i][1]-rows[j][1]);
      same(edge(target)/edge(p),q.k);
      same(angle(p[j],p[i],p[k]),angle(target[j],target[i],target[k]));
    }
    same(targets.matchLength(q),Math.hypot(target[1][0]-target[0][0],target[1][1]-target[0][1]));
    assert.equal(options(q,"matchEdge").find(([id])=>id===targets.matchEdge(q))[1],"辺 "+q.names[0]+q.names[1]);
  }
  assert.equal(check(scales[2].rows[2],"sideFactor","１／３倍"),"");
  assert.equal(check(scales[2].rows[2],"sideFactor","3"),"reverseScale");
  assert.equal(check(scales[5].rows[0],"areaFactor","2.5"),"lengthOnly");
  assert.equal(check(scales[5].rows[0],"areaFactor","６．２５倍"),"");
});

test("plot coordinates are reachable and scale conversions retain the requested unit",()=>{
  const plotRows=[...scales[4].rows,scales.at(-1).rows[4]];
  const expected=[[[2,2],[6,2],[4,6]],[[1,1],[3,1],[2,3]],[[4,4],[7,4],[4,7]],[[4,1],[6,1],[5,3]]];
  plotRows.forEach((q,i)=>{
    assert.deepEqual(q.points.map(point=>scaledPoint(q,point)),expected[i]);
    expected[i].forEach((p,j)=>{
      assert.ok(p.every(v=>Number.isInteger(v)&&v>=0&&v<=8));
      assert.equal(check(q,"point",p.join(","),j),"");
    });
  });
  assert.equal(check(scales[6].rows[0],"mapLength","７０ｍ"),"");
  assert.equal(check(scales[6].rows[1],"mapLength","2.1 km"),"");
  assert.equal(check(scales[6].rows[2],"mapReverse","６ｃｍ"),"");
  assert.equal(check(scales.at(-1).rows[6],"mapReverse","5 cm"),"");
});

test("ordered lists, unordered sets, product choices and conditions have authored counts",()=>{
  const counts=[[2,3,2],[6,3,6],[6,6,6],[3,6,4],null,[4,5,5],[24,10,6],[24,10,9,5]];
  for (const [i,stage] of cases.entries()) if (counts[i]) counts[i].forEach((n,j)=>{
    const q=stage.rows[j], records=casesFor(q);
    assert.equal(records.length,n,stage.title);
    assert.equal(new Set(records.map(row=>caseKey(q,row))).size,n);
    assert.ok(records.every(row=>validCase(q,row)));
    assert.equal(check(q,"caseCount",String(n)+"通り"),"");
    assert.equal(check(q,"caseList",records),"");
    assert.equal(check(q,"caseList",records.slice(1)),"caseMissing");
    assert.equal(check(q,"caseList",[...records,records[0]]),"caseDuplicate");
  });
  assert.equal(check(cases[0].rows[0],"caseDemo",["A","C"]),"");
  assert.equal(check(cases[0].rows[0],"caseDemo",["A","B"]),"caseDemo");
  assert.equal(check(cases[0].rows[0],"caseDemo",["C","A"]),"caseIncomplete");
  assert.ok(!validCase(cases[5].rows[0],["0","8"]));
  assert.ok(!validCase(cases[5].rows[1],["K","D"]));
  assert.ok(!validCase(cases[5].rows[2],["夜","川"]));
  assert.notEqual(caseKey(cases[1].rows[0],["A","C"]),caseKey(cases[1].rows[0],["C","A"]));
  assert.equal(caseKey(cases[3].rows[0],["A","B"]),caseKey(cases[3].rows[0],["B","A"]));
  assert.deepEqual(cases[4].rows.map(q=>targets.caseAudit(q)),["duplicate","missing","both"]);
  assert.deepEqual(cases.at(-1).rows.slice(-2).map(q=>targets.caseAudit(q)),["complete","both"]);
});

test("final checks use new examples, preserve essential construction actions, and drop scaffolds",()=>{
  const rows=[...scales,...cases].flatMap(stage=>stage.rows);
  const scaleKey=q=>JSON.stringify([q.points,q.k,q.turn,q.dest,q.stretch,q.length,q.den,q.unit,q.real]);
  const caseSignature=q=>JSON.stringify([q.type,q.cards,q.columns,q.size,q.first,q.omitFirst,q.avoid,q.records]);
  for (const [units,sign] of [[scales,scaleKey],[cases,caseSignature]]) {
    const seen=new Set(units.slice(0,-1).flatMap(s=>s.rows.map(sign)));
    assert.ok(units.at(-1).rows.every(q=>!seen.has(sign(q))));
    assert.ok(units.at(-1).rows.every(q=>q.phases.every(phase=>!["align","overlay","caseDemo"].includes(phase))));
  }
  assert.equal(rows.length,55);
  assert.equal(rows.reduce((total,q)=>total+q.phases.length,0),98);
});
