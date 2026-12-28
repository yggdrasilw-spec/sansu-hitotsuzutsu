"use strict";
const assert=require("node:assert/strict");
const test=require("node:test");
const {stages,phases,parse,error,part}=require("../written-multiply-data.js");

test("every independent question is new and asks for the whole product",()=>{
  const seen=new Set();
  for (const {kind,rows} of stages) for (const p of rows) {
    const key=p.a+"×"+p.b;
    assert.ok(!seen.has(key),key);
    seen.add(key);
    if (kind==="solo") assert.deepEqual(phases(kind,p),[{type:"total",answer:p.a*p.b}]);
  }
  assert.equal(seen.size,36);
});

test("one-digit work preserves place value and each carry",()=>{
  for (const {kind,rows} of stages) for (const p of rows.filter(p=>p.b<10&&kind!=="solo")) {
    const plan=phases(kind,p);
    const number=plan.filter(s=>s.type==="digit"||s.type==="last").reduce((n,s)=>n+s.answer*10**s.place,0);
    assert.equal(number,p.a*p.b);
    for(const step of plan.filter(s=>s.type==="digit")) {
      assert.equal(step.amount,step.fact+step.carry);
      const memo=plan.find(s=>s.type==="memo"&&s.place===step.place+1);
      assert.equal(memo?.answer??0,Math.floor(step.amount/10));
    }
    if (kind==="bundle") {
      const exchange=plan.find(s=>s.type==="bundle");
      assert.equal(exchange.to,exchange.place+1);
      assert.equal(Math.floor(exchange.amount/10),1);
    }
  }
});

test("ten-row placement, row arithmetic and addition have separate judgments",()=>{
  for (const {kind,rows} of stages) for (const p of rows.filter(p=>p.b>=10&&kind!=="solo")) {
    const plan=phases(kind,p);
    assert.deepEqual(plan.filter(s=>s.type==="factor").map(s=>s.answer),kind==="first"?[0]:[0,1]);
    const lines=plan.filter(s=>s.type==="line");
    assert.equal(lines[0].answer,p.a*(p.b%10));
    if (kind!=="first") {
      assert.equal(plan.find(s=>s.type==="shift").answer,1);
      assert.equal(lines[1].answer,p.a*(p.b-p.b%10));
      assert.equal(lines[0].answer+lines[1].answer,p.a*p.b);
      assert.equal(error(p,lines[1],part(p,1)/10),"shift");
    }
    if (["sum","zero"].includes(kind)) assert.equal(plan.at(-1).answer,p.a*p.b);
  }
});

test("input is normalized and missing carry has its own hint",()=>{
  assert.equal(parse("６，９７０ まい"),6970);
  assert.equal(parse("００"),0);
  for (const value of ["","２,５","6.0","−８"]) assert.equal(parse(value),null);
  const p=stages[3].rows[0],step=phases("carry",p).find(s=>s.type==="digit"&&s.place===1);
  assert.equal(error(p,step,step.fact%10),"forgot");
});

test("the improved steps have fresh, level-matched independent problems",()=>{
  const {independent,guidesCell,partialCells}=require("../written-multiply-data.js");
  const seen=new Set(stages.flatMap(stage=>stage.rows.map(p=>p.a+":"+p.b)));
  for(const [i,stage] of stages.entries()){
    for(const [j,base] of stage.rows.entries()){
      const retry=independent(i,j);
      if(![3,5,6,7,8].includes(i)){assert.equal(retry,undefined);continue;}
      assert.ok(retry);
      assert.equal(String(retry.a).length,String(base.a).length);
      assert.equal(String(retry.b).length,String(base.b).length);
      assert.ok(!seen.has(retry.a+":"+retry.b));
      seen.add(retry.a+":"+retry.b);
      for(const q of phases(stage.kind,retry).filter(q=>q.type==="line")){
        assert.ok(guidesCell(i,q.type));
        const cells=partialCells(retry,q.row);
        assert.equal(cells[0].place,q.row);
        assert.equal(cells.reduce((n,c)=>n+c.digit*10**c.place,0),q.answer);
        assert.ok(cells.every((c,at)=>c.place===q.row+at));
      }
    }
  }
});

test("addition keeps each place and its carry, including zero rows and internal zeros",()=>{
  const {sumCells,partialCells,independent}=require("../written-multiply-data.js");
  for(const i of [7,8]) for(const [j,base] of stages[i].rows.entries()){
    for(const p of [base,independent(i,j)]){
      const cells=sumCells(p);
      assert.equal(cells.reduce((n,c)=>n+c.digit*10**c.place,0),p.a*p.b);
      for(const [at,c] of cells.entries()){
        assert.equal(c.place,at);
        assert.equal(c.carry,cells[at-1]?.next??0);
        assert.equal(c.upper+c.lower+c.carry,c.digit+10*c.next);
      }
      for(const row of [0,1]){
        const partCells=partialCells(p,row);
        assert.equal(partCells.reduce((n,c)=>n+c.digit*10**c.place,0),part(p,row));
        if(part(p,row)===0) assert.equal(partCells.length,1);
      }
    }
  }
  assert.ok(sumCells(independent(7,0)).some(c=>c.next));
  assert.deepEqual(partialCells(stages[8].rows[2],0).map(c=>c.digit),[0,2,8]);
});
