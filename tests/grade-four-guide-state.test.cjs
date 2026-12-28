"use strict";
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const test=require("node:test");
const vm=require("node:vm");

function harness(){
  const saved=new Map();
  const listeners=new Map();
  const dispatch=(type,event)=>listeners.get(type).forEach(handler=>handler(event));
  const fields=new Map();
  const field=id=>{
    if(!fields.has(id))fields.set(id,{value:"",innerHTML:"",textContent:"",focus(){},scrollIntoView(){},remove(){}});
    return fields.get(id);
  };
  const classes=new Set();
  const panel={innerHTML:"",dataset:{},classList:{
    toggle(name,force){
      const on=force===undefined?!classes.has(name):Boolean(force);
      if(on)classes.add(name);else classes.delete(name);
      return on;
    },
    contains:name=>classes.has(name),
  },addEventListener(type,handler){
    if(!listeners.has(type))listeners.set(type,[]);
    listeners.get(type).push(handler);
  },querySelector:field};
  const globals={
    localStorage:{getItem:key=>saved.get(key)??null,setItem:(key,value)=>saved.set(key,value)},
    URL,location:{href:"https://example.test/sansu-hitotsuzutsu/"},
    SansuContents:{hashFor:id=>"#"+id},
    GradeFourSolids:{},GradeFourDivision:{},GradeFourRounding:{},GradeFourMultiples:{},
    GradeFourCalculation:{},GradeFourChange:{},GradeFourLarge:{},GradeFourLineGraph:{},
    GradeFourDecimalOperations:{},GradeFourFractions:{},GradeFourConceptBridges:{},GradeThreeOperations:{},
    GradeFourNextModel:{initial:()=>0,render:(_model,context)=>"<p>visible:"+context.guess+"</p>"},
    document:{}, Event:class{constructor(type){this.type=type;}},
  };
  const context=vm.createContext(globals);
  for(const file of ["replay-practice.js","lesson-runs.js","grade-four-data.js","grade-four-model.js","grade-four-app.js","grade-four-angle.js","grade-four-decimals.js","grade-four-worked-hints.js","grade-four-paint.js","grade-four-next-app.js"]){
    vm.runInContext(fs.readFileSync(path.join(__dirname,"..",file),"utf8"),context);
  }
  const old=vm.runInContext("GradeFourLesson",context);
  const next=vm.runInContext("GradeFourNextLesson",context);
  // Both lesson engines replace their panel when entering a route.
  const mount=(engine,id,index)=>{
    listeners.clear();
    engine.route({firstElementChild:panel},id,index,()=>{},false);
  };
  function click(id,disabled=false){
    const target={id,getAttribute:()=>String(disabled)};
    dispatch("click",{target:{closest:selector=>selector.startsWith("button")?target:null}});
  }
  function input(id,value){
    dispatch("input",{target:{id,value,setAttribute(){}}});
  }
  return {old,next,mount,click,input,panel,field,read:(id,index)=>JSON.parse(saved.get("sansu-hitotsuzutsu-"+id+"-v1"))[index]};
}

test("geometry and area intros remain separate from first scored practice, including after resume",()=>{
  for(const unit of ["parallel-shapes","area-measure"]){
    const h=harness();
    h.mount(h.old,unit,0);
    assert.match(h.panel.innerHTML,/見本/);
    assert.match(h.panel.innerHTML,/id="g4-guide-next"[^>]*aria-disabled="true"/);
    assert.doesNotMatch(h.panel.innerHTML,/id="g4-check"/);
    if(unit==="area-measure"){
      h.click("g4-mark");
      h.mount(h.old,unit,0);
      assert.match(h.panel.innerHTML,/印を つけた マス 1こ/);
      for(let i=1;i<4;i++)h.click("g4-mark");
    } else h.click("g4-tool");
    assert.match(h.panel.innerHTML,/id="g4-guide-next"[^>]*aria-disabled="false"/);
    h.click("g4-guide-next");
    assert.match(h.panel.innerHTML,/id="g4-check"/);
    const work=h.read(unit,0);
    assert.equal(work.intro,false);
    assert.equal(work.level,0);
    assert.equal(work.wrong,false);
    assert.deepEqual(work.results,[]);
    assert.deepEqual(work.marked,[]);
  }
});

function finishGuide(h,unit,index){
  for(let turns=0;h.panel.innerHTML.includes('id="g4next-trace"')&&turns<10;turns++)h.click("g4next-trace");
  assert.match(h.panel.innerHTML,/id="g4next-next"/);
  h.click("g4next-next");
  const work=h.read(unit,index);
  assert.equal(work.mode,"work");
  assert.equal(work.answer,null);
  assert.equal(work.used,0);
  assert.deepEqual(work.results,[]);
  return work;
}

test("a decimal paint demonstration leaves the first assessment unanswered",()=>{
  const h=harness();
  h.mount(h.next,"decimal-place",0);
  assert.match(h.panel.innerHTML,/見本を ぬる/);
  h.click("g4next-trace");
  assert.deepEqual(h.read("decimal-place",0).paint,[0,1,2,3,4]);
  assert.deepEqual(finishGuide(h,"decimal-place",0).paint??[],[]);
});

test("a guided range changes its visual and leaves the first assessment unanswered",()=>{
  const h=harness();
  const index=require("../grade-four-angle.js").stages.findIndex(s=>s.build(0).model.kind==="angle-triangle");
  assert.ok(index>=0);
  h.mount(h.next,"angle-size",index);
  assert.match(h.panel.innerHTML,/type="range"/);
  h.input("g4next-range","1");
  assert.match(h.field("#g4next-visual").innerHTML,/visible:1/);
  finishGuide(h,"angle-size",index);
});
