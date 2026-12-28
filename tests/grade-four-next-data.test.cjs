"use strict";

const assert=require("node:assert/strict");
const {test}=require("node:test");
const solids=require("../grade-four-solids.js");
const division=require("../grade-four-division.js");

const normalize=cells=>{
  const x=Math.min(...cells.map(p=>p[0]));
  const y=Math.min(...cells.map(p=>p[1]));
  return cells.map(([a,b])=>[a-x,b-y].join(",")).sort().join(";");
};
const transforms=(cells)=>[false,true].flatMap(flip=>[0,1,2,3].map(turn=>
  cells.map(([x,y])=>{
    if(flip) x=-x;
    for(let i=0;i<turn;i++) [x,y]=[-y,x];
    return [x,y];
  })));
const directions=[[1,0],[-1,0],[0,1],[0,-1]];
test("the folding model distinguishes the eleven cube nets from the other free hexominoes",()=>{
  let shapes=[[[0,0]]];
  for(let size=2;size<=6;size++) {
    const unique=new Map();
    for(const shape of shapes) for(const [x,y] of shape) for(const [dx,dy] of directions) {
      const cell=[x+dx,y+dy];
      if(shape.some(([a,b])=>a===cell[0] && b===cell[1])) continue;
      const enlarged=[...shape,cell];
      const key=transforms(enlarged).map(normalize).sort()[0];
      unique.set(key,enlarged);
    }
    shapes=[...unique.values()];
  }
  assert.equal(shapes.length,35);
  assert.equal(shapes.filter(shape=>new Set(solids.fold(shape)||[]).size===6).length,11);
  assert.equal(solids.fold([[0,0],[1,0],[8,0],[9,0],[8,1],[9,1]]),null);
});

test("authored solid diagram answers match orientation, hidden parts and position",()=>{
  for(const stage of solids.stages) for(let n=0;n<=9;n++) {
    const {model,steps}=stage.build(n);
    if(model.kind==="net") {
      if(steps[0].options.length===2) assert.equal(steps[0].answer,Number(new Set(solids.fold(model.cells)).size!==6));
      else assert.equal(model.folded[steps[0].answer],solids.opposite[model.folded[model.first]]);
    }
    if(model.kind==="position") assert.equal(steps[0].answer,model.amounts[model.index]);
    if(model.focus==="relation") {
      assert.equal(steps[0].answer,solids.axis[model.face]===model.run ? 1 : model.onFace ? 2 : 0);
    }
    if(model.focus==="shape") assert.equal(steps[1].answer,Number(new Set(model.sizes).size!==1));
  }
});

test("long division conserves the partition with legal digits and normalizes zero positions",()=>{
  for(let n=0;n<=1400;n++) for(let d=2;d<=130;d++) {
    const data=division.calculate(n,d);
    let beforeIndex=-1, remainder=0;
    for(const row of data.rounds) {
      const input=Number(data.digits.slice(beforeIndex+1,row.index+1).join(""));
      assert.equal(row.partial,remainder*10+input);
      assert.equal(row.q*d,row.product);
      assert.equal(row.product+row.remainder,row.partial);
      assert.ok(row.q>=0 && row.q<=9 && row.remainder>=0 && row.remainder<d);
      beforeIndex=row.index;
      remainder=row.remainder;
    }
    assert.equal(data.rounds.map(row=>row.q).join(""),String(Math.trunc(n/d)));
    assert.equal(data.remainder,n%d);
  }
  assert.deepEqual(division.calculate(1648,8).rounds.map(r=>r.q),[2,0,6]);
  assert.deepEqual(division.calculate(1152,12).rounds.map(r=>r.q),[9,6]);
  assert.deepEqual(division.calculate(840,7).rounds.map(r=>r.q),[1,2,0]);
});

test("lesson banks separate the modeled operation, original work and transfer by problem operands",()=>{
  for(const stage of division.stages) {
    const seen=new Set();
    for(let seed=0;seed<=9;seed++) {
      const {model,steps}=stage.build(seed);
      const signature=model.n+"/"+model.d;
      assert.ok(!seen.has(signature),stage.title+" "+signature);
      seen.add(signature);
      assert.ok(steps.length);
      for(const step of steps) {
        const row=model.math?.rounds[step.round ?? 0];
        if(step.kind==="quotient") assert.equal(step.answer,row.q);
        if(step.kind==="multiply") assert.equal(step.answer,row.product);
        if(step.kind==="subtract") assert.equal(step.answer,row.remainder);
        if(step.kind==="drop") assert.equal(step.answer,row.partial);
        if(step.kind==="quotientFinal") assert.equal(step.answer,Math.floor(model.n/model.d));
        if(step.kind==="remainder") assert.equal(step.answer,
          model.kind==="chunks" ? model.rest/model.d : model.n%model.d);
      }
    }
  }
});

test("position tasks require all three directions and distinguish points above the same floor location",()=>{
  const labels=["横（右）","たて（奥）","高さ（上）"];
  const publishedAxes=new Set();
  for (const stages of [solids.stages[7],solids.stages[8]]) for(let n=0;n<10;n++){
    const {model,steps}=stages.build(n);
    if(model.kind!=="position")continue;
    assert.equal(steps.length,4);
    const directions=steps.slice(0,3);
    assert.deepEqual(directions.map(step=>step.axis).sort(),[0,1,2]);
    for(const step of directions){
      assert.equal(step.answer,model.amounts[step.axis]);
      assert.ok(step.prompt.includes(labels[step.axis]));
      assert.ok(!step.why.includes("三つの 数"));
      publishedAxes.add(step.axis);
    }
    const final=steps[3];
    assert.equal(final.options[final.answer],"高さが "+model.amounts[2]+"の 点");
    assert.notEqual(final.options[0],final.options[1]);
  }
  assert.equal(publishedAxes.size,3);
});

test("authored nets fold with no repeated face and sketches join adjacent box vertices",()=>{
  const [guided,solo]=solids.stages.slice(9);
  assert.ok(solo.solo);
  const shape=(q)=>q.cells?"net:"+JSON.stringify(q.cells):"sketch:"+JSON.stringify(q.points);
  const prior=new Set([1,2,3,4,5,6].map(n=>shape(guided.build(n).model)));
  for(const seed of [1,2,3,4,5,6]){
    const {model,steps}=solo.build(seed);
    assert.ok(!prior.has(shape(model)));
    if(model.kind==="net-build"){
      assert.equal(new Set(solids.fold(model.cells)).size,6);
      assert.deepEqual(steps.map(s=>s.cell),model.cells);
      assert.equal(new Set(steps.map(s=>s.answer)).size,6);
      assert.ok(steps.every(({cell:[x,y],answer})=>y*4+x===answer));
    } else {
      assert.equal(steps.length,12);
      assert.equal(steps.filter(s=>s.dashed).length,3);
      assert.equal(new Set(steps.map(s=>s.edge.join("/"))).size,12);
      const [[x,y],[rx],[,by],,[bx,ty]]=model.points;
      for(const {edge:[a,b],answer} of steps){
        assert.equal(answer,b);
        const delta=model.points[b].map((v,i)=>v-model.points[a][i]);
        assert.ok([[rx-x,0],[0,by-y],[bx-x,ty-y]].some(([i,j])=>
          i===delta[0]&&j===delta[1] || -i===delta[0]&&-j===delta[1]));
      }
    }
  }
});

test("first written division stays within one exact round for every seed in its cycle",()=>{
  const stage=division.stages[1];
  assert.equal(stage.firstRound,true);
  for(let seed=0;seed<35;seed++){
    const {model,steps}=stage.build(seed);
    assert.ok(model.n<100 && model.d>=2 && model.d<=9);
    assert.ok(model.math.quotient>=1 && model.math.quotient<=9);
    assert.equal(model.n,model.d*model.math.quotient);
    assert.equal(model.math.rounds.length,1);
    assert.deepEqual(steps.map(step=>step.kind),["quotient","multiply","subtract"]);
    assert.equal(steps.at(-1).answer,0);
  }
});

test("the drop stage carries the previous remainder into the next digit's column",()=>{
  const stages=[division.stages[2],division.twoDigitDrop];
  for(const stage of stages) for(let seed=0;seed<=9;seed++){
    const {model,steps}=stage.build(seed);
    for(const step of steps.filter(s=>s.kind==="drop")){
      const previous=model.math.rounds[step.round-1];
      const current=model.math.rounds[step.round];
      assert.equal(step.left,previous.remainder);
      assert.equal(step.digit,model.math.digits[current.index]);
      assert.equal(step.answer,step.left*10+step.digit);
    }
  }
  const zero=division.twoDigitDrop.build(9).steps.find(step=>step.kind==="drop");
  assert.deepEqual([zero.left,zero.digit,zero.answer],[1,0,10]);
});
