"use strict";

const test=require("node:test");
const assert=require("node:assert/strict");
const data=require("../grade-five-division-fraction-data.js");
const ui=require("../grade-five-division-fraction.js");
const decimal=require("../grade-five-decimal-structure-data.js");
const core=require("../grade-five-data.js");
const links=require("../db-links.js");
const all=Object.values(data.courses).flatMap(c=>c.stages.flatMap(s=>s.rows.flatMap((r,i)=>
  [r,data.variant(s,i,"practice"),data.variant(s,i,"retry")])));

test("the 67 questions link to the fifteen registered stages, with guided first steps",()=>{
  let n=0;
  for(const [id,course] of Object.entries(data.courses)) {
    assert.deepEqual(core.courses[id].stages.slice(0,course.stages.length),course.stages);
    assert.ok(course.stages[0].rows[0].guided);
    n+=course.stages.reduce((sum,s)=>sum+s.rows.length,0);
    assert.deepEqual(links.exerciseSteps.filter(([route])=>route.startsWith(id+"/")).slice(0,course.stages.length),
      course.stages.map((s,i)=>[id+"/"+(i+1),s.title,...s.topics]));
  }
  assert.equal(n,67);
});

test("scaling only one side does not complete the exercise; equal scaling preserves the quotient",()=>{
  for(const item of all.filter(r=>r.kind==="div-scale"||r.kind==="div-equivalent")) {
    const {model:m}=item;
    const a=Number(decimal.valueAt(m.a,m.shift)), b=Number(decimal.valueAt(m.b,m.shift));
    assert.equal(a/b,m.q);
    assert.ok(Number.isInteger(b));
    if(!item.control) continue;
    let state={};
    assert.ok(!ui.check(item,ui.act(state,"scale-left",m)));
    for(let i=0;i<m.shift;i++) state=ui.act(state,"scale-both",m);
    assert.ok(ui.check(item,state));
  }
});

test("long division places zero and the point, and can bring down an extra zero",()=>{
  const glyphs=(value,divisor)=>data.trace(value,divisor).map(s=>s.quotientPart).join("");
  assert.equal(glyphs("5",4),"1.25");
  assert.equal(glyphs("0.84",4),"0.21");
  assert.equal(glyphs("8.08",8),"1.01");
  assert.ok(data.trace("5",4).filter(s=>s.extra).length===2);
  for(const item of all.filter(r=>r.kind==="div-column")) {
    const m=item.model;
    assert.equal(Number(glyphs(m.transformed,m.divisor)),item.answer);
    const wrong=m.steps[0].digit===0?1:m.steps[0].digit-1;
    let state=ui.act({},"digit-"+wrong,m);
    assert.ok(state.mistake);
    assert.ok(!state.step);
    assert.ok(!ui.check(item,state));
    for(const step of m.steps) state=ui.act(state,"digit-"+step.digit,m);
    assert.ok(ui.check(item,state));
  }
});

test("dot placement is checked separately from the zero and other quotient digits",()=>{
  const items=all.filter(item=>item.control==="div-zero");
  assert.equal(items.length,12);
  for(const item of items){
    const m=item.model;
    const column=m.transformed.split(".")[0].length;
    const empty={};
    assert.equal(ui.act(empty,"digit-"+m.steps[0].digit,m),empty);
    const wrong=ui.act(empty,"point-"+(column+1),m);
    assert.ok(wrong.mistake && !wrong.point);
    let state=ui.act(wrong,"point-"+column,m);
    assert.ok(state.point && !ui.check(item,state));
    for(const step of m.steps) state=ui.act(state,"digit-"+step.digit,m);
    assert.ok(ui.check(item,state));
    assert.equal(Number(m.steps.map(step=>step.quotientPart).join("")),item.answer);
  }
});

test("every remainder restores the original dividend and stays below its divisor",()=>{
  for(const item of all.filter(r=>r.kind==="div-remainder")) {
    const [a,b,q]=[...item.story.matchAll(/\d+(?:\.\d+)?/g)].map(([n])=>Number(n));
    assert.ok(item.answer>=0&&item.answer<b);
    assert.ok(Math.abs(b*q+item.answer-a)<1e-10);
    if(item.control) {
      let state={};
      for(let i=0;i<item.model.shift;i++) {
        assert.ok(!ui.check(item,state));
        state=ui.act(state,"remainder-back",item.model);
      }
      assert.ok(ui.check(item,state));
    }
  }
  assert.ok(all.some(item=>item.kind==="div-compare"&&item.story.startsWith("式は 0 ÷")));
  assert.ok(all.filter(item=>item.kind==="div-trial").every(({model,answer})=>Math.floor(model.amount/model.divisor)===answer));
});

test("subdivision preserves value, and simplest-form questions reject an unreduced equal fraction",()=>{
  for(const item of all.filter(r=>r.kind==="frac-split")) {
    const {model:m,answer:[a,b]}=item;
    assert.equal(m.n*b,m.d*a);
    assert.ok(!ui.check(item,ui.act({},"split-"+(m.factor===2?3:2),m)));
    assert.ok(ui.check(item,ui.act({},"split-"+m.factor,m)));
  }
  for(const item of all.filter(r=>r.kind==="frac-reduce")) {
    const [a,b]=item.answer;
    assert.equal(data.gcd(a,b),1);
    assert.equal(ui.fractionAnswer((a*2)+"/"+(b*2),item),false);
    assert.equal(ui.fractionAnswer(a+"/"+b,item),true);
  }
  assert.equal(ui.fractionAnswer("０／０",{answer:[0,1]}),null);
  assert.equal(ui.fractionAnswer("１ と ２／４",{answer:[3,2]}),true);
  assert.equal(ui.fractionAnswer("１",{answer:[1,1]}),true);
});

test("fraction sums, differences and both mixed operations use exact common-sized units",()=>{
  const mixed=all.filter(r=>r.kind==="frac-mixed");
  assert.ok(mixed.some(r=>r.story.includes("＋"))&&mixed.some(r=>r.story.includes("−")));
  for(const item of all.filter(r=>["frac-add","frac-sub","frac-mixed"].includes(r.kind))) {
    const [a,b]=item.answer;
    const [left,right]=[...item.story.matchAll(/(\d+)\/(\d+)/g)].map(([,n,d])=>Number(n)/Number(d));
    const whole=Number(item.story.match(/^(\d+) と /)?.[1]||0);
    const result=whole+left+(item.story.includes("−")?-right:right);
    assert.ok(Math.abs(a/b-result)<1e-10);
    assert.ok(a>=0);
  }
  for(const item of all.filter(r=>r.kind==="frac-common")) {
    assert.equal(item.answer,data.lcm(item.model.d,item.model.e));
  }
});

test("the independent items use new problems even after optional practice and retry",()=>{
  const key=({story,prompt})=>JSON.stringify([story,prompt]);
  for(const {stages} of Object.values(data.courses)) {
    assert.ok(stages.at(-1).solo);
    const earlier=new Set(stages.slice(0,-1).flatMap(s=>s.rows.flatMap((r,i)=>
      [r,data.variant(s,i,"practice"),data.variant(s,i,"retry")].map(key))));
    for(const row of stages.at(-1).rows) assert.ok(!earlier.has(key(row)),key(row));
  }
});

test("base, practice and retry use different stories within each learning stage",()=>{
  for(const {stages} of Object.values(data.courses)) for(const stage of stages.slice(0,-1)) {
    const keys=stage.rows.flatMap((r,i)=>[r,data.variant(stage,i,"practice"),data.variant(stage,i,"retry")]
      .map(item=>JSON.stringify([item.story,item.prompt])));
    assert.equal(new Set(keys).size,keys.length,stage.kind);
  }
});


test("stopped decimal quotients keep the original unit and a remainder below one last-place step",()=>{
  const found=all.filter(item=>item.kind==="div-stop-q"||item.kind==="div-stop-r");
  assert.equal(found.length,12);
  assert.equal(new Set(found.map(item=>item.story)).size,found.length);
  for(const item of found){
    const amounts=[...item.story.matchAll(/\d+(?:\.\d+)?/g)].map(([value])=>value);
    const [a,b]=amounts;
    const places=item.story.includes("百分の一")?2:1;
    const aPlaces=(a.split(".")[1]||"").length, bPlaces=(b.split(".")[1]||"").length;
    const scaledDigits=value=>Number(value.replace(".",""));
    const scaledDividend=scaledDigits(a)*10**(places+bPlaces-aPlaces);
    const divisor=scaledDigits(b), q=Math.floor(scaledDividend/divisor);
    const residue=scaledDividend-q*divisor;
    assert.ok(residue>0&&residue<divisor);
    if(item.kind==="div-stop-q"){
      assert.equal(item.answer,q/10**places);
    }else{
      assert.equal(item.answer,residue/10**(places+bPlaces));
      if(item.model) {
        assert.equal(Number(item.model.q),q/10**places);
        assert.equal(Number(decimal.valueAt(String(item.model.scaledR),-item.model.shift)),item.answer);
        if(!item.control){
          assert.ok(item.model.independent);
          continue;
        }
        let state={};
        for(let i=0;i<item.model.shift;i++){
          assert.equal(ui.check(item,state),false);
          state=ui.act(state,"remainder-back",item.model);
        }
        assert.equal(ui.check(item,state),true);
      } else assert.equal(amounts.length,2);
    }
  }
});

test("trial quotient flags both directions and only accepts a one-digit valid quotient",()=>{
  const items=all.filter(item=>item.control==="div-trial");
  assert.equal(items.length,12);
  for(const item of items){
    const m=item.model;
    for(const [value,message] of [[item.answer-1,/大きく/],[item.answer+1,/小さく/]]){
      const state=ui.act({},"digit-"+value,m);
      assert.equal(state.tried,value);
      assert.match(state.feedback,message);
      assert.ok(!ui.check(item,state));
    }
    const malformed=ui.act({},"digit-11",m);
    assert.ok(!ui.check(item,malformed));
    assert.ok(ui.check(item,ui.act({},"digit-"+item.answer,m)));
  }
});

test("remainder shows the unit of each move and can undo an overshoot",()=>{
  const lesson=data.courses["decimal-division"].stages[6];
  for(let i=0;i<lesson.rows.length;i++){
    const retry=data.variant(lesson,i,"retry");
    if(retry.kind==="div-stop-q") continue;
    assert.equal(retry.control,undefined);
    assert.equal(retry.model.independent,true);
    assert.doesNotMatch(ui.draw(retry.model,{},0),/いまの あまり|→/);
  }
  const items=all.filter(item=>item.control==="div-remainder");
  for(const item of items){
    const m=item.model;
    assert.match(ui.draw(m,{},0),m.shift===1?/ dm/:/ cm/);
    let state={};
    for(let i=0;i<m.shift;i++) state=ui.act(state,"remainder-back",m);
    assert.match(ui.draw(m,state,0),new RegExp(">"+String(item.answer).replace(".","\\.")+" m</strong>"));
    if(m.shift===1){
      state=ui.act(state,"remainder-back",m);
      assert.match(ui.draw(m,state,0),/通りすぎた/);
      assert.ok(!ui.check(item,state));
      state=ui.act(state,"remainder-undo",m);
      assert.ok(ui.check(item,state));
    }
  }
});

test("equivalent expressions identify the unchanged operand without exposing the answer",()=>{
  for(const item of all.filter(r=>r.kind==="div-equivalent" && r.model)){
    for(const value of item.choices){
      const feedback=ui.choiceFeedback(item,value);
      if(value===item.answer) assert.equal(feedback,"");
      else assert.match(feedback,value.startsWith(item.model.a+" ÷ ")?/わられる数/:/わる数/);
    }
  }
});

test("scaling displays current factors without exposing the current question's quotient",()=>{
  const lesson=data.courses["decimal-division"].stages[0];
  for(const item of lesson.rows){
    const html=ui.draw(item.model,{a:1,b:0},0);
    assert.match(html,/10倍/);
    assert.match(html,/倍率が ちがう/);
    assert.doesNotMatch(html,/つ分/);
    assert.match(ui.scaleFeedback(item,{a:1,b:0}),/そろえ/);
  }
});

test("quotient comparison distinguishes a zero dividend and uses a diagram only after support",()=>{
  const rows=data.courses["decimal-division"].stages[5].rows;
  for(const item of rows){
    assert.equal(ui.draw(item.model,{},0),"");
    const graph=ui.draw(item.model,{},1);
    if(item.model.a==="0"){
      assert.equal(item.answer,"同じ");
      assert.match(graph,/量は 0/);
      assert.doesNotMatch(graph,/<svg/);
    }else{
      assert.match(graph,/<svg[^>]+role="img"/);
      assert.equal(item.answer,Number(item.model.b)<1?"大きい":Number(item.model.b)>1?"小さい":"同じ");
    }
  }
});
