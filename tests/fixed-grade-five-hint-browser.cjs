"use strict";
const {run}=require("./fixed-hint-runner.cjs");
const routes=()=>Object.entries(GradeFiveData.courses).flatMap(([id,c])=>c.stages.map((_,i)=>id+'/'+(i+1)));

function stage(route){
  const [unit,at]=route.split("/");
  const index=Number(at)-1;
  const course=GradeFiveData.courses[unit];
  const definition=course.stages[index];
  const host=document.querySelector("#app");
  const read=()=>JSON.parse(localStorage.getItem(key))[index];
  const key="sansu-hitotsuzutsu-"+unit+"-v1";
  const click=id=>{
    const node=document.getElementById("g5-"+id);
    if(!node||node.disabled)throw Error("missing or disabled: "+id);
    node.click();
  };
  const ok=(test,message)=>{if(!test)throw Error(message);};
  const el=id=>document.getElementById("g5-"+id);
  const modelModules=[
    GradeFivePracticeFour,GradeFiveDivisionFraction,GradeFiveDecimalStructure,
    GradeFiveProportionExtension,GradeFiveGraphPattern,GradeFiveNumberGroup,
    GradeFiveSolid,GradeFiveRatio,GradeFiveMeasure,GradeFiveGeometry,
  ];
  const moduleFor=item=>modelModules.find(m=>m.isTask?.(item))||GradeFiveGeometry;
  function setup(i){
    localStorage.setItem(key,JSON.stringify({[index]:{
      results:Array.from({length:i},()=>({outcome:"independent"})),keys:false,value:"",
      phase:0,help:0,visible:false,error:"",marks:[],scale:0,anglePieces:0,usedHelp:false,
      firstMiss:false,passed:false,done:false,recovery:"",chartPeople:definition.kind==="chart-compare",
      ...(definition.kind==="chart-compare"?{geometry:{exampleStep:3}}:{}),
      ...(route==="part-graphs/5"?{pieReader:true,geometry:{pieExampleStep:3}}:{}),
      ...(route==="part-graphs/4"?{pieBuilder:true,geometry:{pieBuildExampleStep:3}}:{}),
      ...(route==="part-graphs/2"?{bandBuilder:true,geometry:{pieBuildExampleStep:3}}:{}),
    }}));
    GradeFiveLesson.route(host,unit,index,()=>{},false);
    if (route==="fraction-add-subtract/2" && el("reduce-start")) click("reduce-start");
    if (route==="fraction-add-subtract/3" && el("common-start")) click("common-start");
    if (el("arithmetic-start")) click("arithmetic-start");
  }
  function itemAt(i){
    const s=read(),original=definition.rows[i];
    if(s.recovery==="practice"&&original.kind==="volume-unit"&&!s.volumePractice)
      return GradeFiveSolidData.variant(definition,i,s.recovery,true);
    return s.recovery ? GradeFiveData.variant(course,definition,i,s.recovery,s.recovery==="retry"&&!s.ratioRetryNotation) : original;
  }
  const button=(id,text,attrs="")=>'<button type="button" id="qa-'+id+'" '+attrs+'>'+text+'</button>';
  function plan(item, initial, accepts, allowUnavailable=false){
    const gem=moduleFor(item), temp=document.createElement("div");
    const canonical=s=>JSON.stringify(Object.fromEntries(Object.entries(s).sort(([a],[b])=>a.localeCompare(b))));
    const candidates = state=>{
      temp.innerHTML=gem.controls(item,state,button);
      return [...temp.querySelectorAll("[data-geometry]:not(:disabled)")].map(b=>b.dataset.geometry);
    };
    const found=new Set([canonical(initial)]), queue=[[initial,[]]];
    for(let k=0;k<queue.length&&k<5000;k++){
      const [s,path]=queue[k];
      if(accepts(s))return path;
      for(const op of candidates(s)){
        const next=gem.act(s,op,item.model), hash=canonical(next);
        if(found.has(hash))continue;
        found.add(hash);
        queue.push([next,[...path,op]]);
      }
    }
    if(allowUnavailable && queue.length<=5000)return null;
    throw Error("no geometry path: "+item.kind);
  }
  function geometry(op) {
    const node=[...host.querySelectorAll("[data-geometry]")].find(b=>b.dataset.geometry===op);
    ok(node&&!node.disabled,"unavailable control "+op);
    if(typeof node.click==="function") node.click();
    else node.dispatchEvent(new MouseEvent("click",{bubbles:true}));
  }
  function submit(value) {
    const field=el("value");
    ok(field,"missing answer field");
    field.value=String(value);
    field.dispatchEvent(new Event("input",{bubbles:true}));
    field.form.requestSubmit();
  }
  function answer(item,wrong){
    const s=read();
    let task=(s.pieBuilder||s.bandBuilder) ? GradeFiveGraphPattern.builderItem(item) : item;
    if(s.pieReader) {
      const reader=GradeFiveGraphPattern.readerItem(item);
      if(!s.phase) {
        const pick=wrong?(reader.model.index+1)%3:reader.model.index;
        if(s.geometry?.sector!==pick)geometry("sector-"+pick);
        click("check");
        return;
      }
      task=GradeFiveGraphPattern.readerTask(reader,s.phase);
    }
    if(s.chartPeople) {
      if(!s.phase) {
        const targets=[wrong?1:0,0];
        for(const [g,part] of targets.entries()) if(s.geometry?.parts?.[g]!==part) geometry("part-"+g+"-"+part);
        click("check");
        return;
      }
      task=GradeFiveGraphPattern.peopleTask(item,s.phase);
    }
    if(item.equation&&!s.phase)task={...item.equation};
    else if(item.count&&!s.phase)task={answer:item.count};
    if(task.control==="scale"){
      const target=wrong?(task.answer+1)%13:task.answer;
      while(read().scale!==target)click(read().scale<target?"more-scale":"less");
      click("check");
    }else if(task.control==="split"){
      const want=wrong?[]:task.answer;
      for(const [i,m] of task.choices.entries())if(read().marks.includes(m)!==want.includes(m))click("choice-"+i);
      click("check");
    }else if(task.control==="balance"){
      if(wrong) {
        ok(el("check").disabled,"invalid balance should not be submittable");
        return "check-enables-only-when-balanced";
      }
      const target=task.model.values.reduce((a,b)=>a+b,0)/task.model.values.length;
      for(let move=0;move<100;move++) {
        const values=read().geometry?.values||task.model.values;
        const donor=values.indexOf(Math.max(...values)), receiver=values.indexOf(Math.min(...values));
        if(values[donor]===target&&values[receiver]===target)break;
        geometry("cup-"+donor);
        geometry("cup-"+receiver);
      }
      click("check");
    }else if(task.control==="orbit"){
      for(const n of read().geometry?.marks||[])geometry("orbit-"+n);
      if(!wrong)for(let n=1;n<task.model.n;n++)geometry("orbit-"+((task.model.start+n*12/task.model.n)%12));
      click("check");
    }else if(task.control==="div-trial"){
      const input=el("df-value");
      ok(input,"missing trial quotient cell");
      input.value=String(wrong?task.answer+1:task.answer);
      input.dispatchEvent(new Event("input",{bubbles:true}));
      input.form.requestSubmit();
    }else if(GradeFiveDivisionFraction.columnControl(task)){
      const point=task.model.transformed.split(".")[0].length;
      if(task.control==="div-zero"&&!read().geometry?.point){
        geometry("point-"+(wrong?(point===1?2:1):point));
        if(wrong)return;
      }
      const start=read().geometry?.step||0;
      for(const step of task.model.steps.slice(start)){
        const input=el("df-value");
        ok(input,"missing quotient cell");
        input.value=String(wrong?(step.digit+1)%10:step.digit);
        input.dispatchEvent(new Event("input",{bubbles:true}));
        input.form.requestSubmit();
        if(wrong)return;
      }
      click("check");
    }else if(task.control){
      const gem=moduleFor(task);
      const desired=s=>gem.check(task,s)!==wrong;
      // A wrong operation can only be checked when the task exposes its check button.
      const ready=s=>{
        const dom=document.createElement("div");dom.innerHTML=gem.controls(task,s,button);
        return !!dom.querySelector("#qa-check:not(:disabled)");
      };
      const path=plan(task,s.geometry||{},s=>ready(s)&&desired(s),wrong);
      if(!path)return "invalid-operation-prevented";
      for(const op of path)geometry(op);
      click("check");
    }else {
      if(task.kind==="fold"&&!read().geometry?.triedFold)geometry("fold");
      if(GradeFivePracticeFour.isTask(task)&&!GradeFivePracticeFour.ready(task,read().geometry||{})){
        for(const op of plan(task,read().geometry||{},s=>GradeFivePracticeFour.ready(task,s)))geometry(op);
      }
      if(task.choices){
        const option=task.choices.findIndex(v=>wrong?v!==task.answer:v===task.answer);
        ok(option>=0,"no choice for "+task.kind);
        click("check-choice-"+option);
      }else if(Array.isArray(task.answer)){
        const [n,d]=task.answer;
        if(task.unit==="分数")submit((wrong?n+d:n)+"/"+d);
        else throw Error("answer array has no input adapter: "+task.kind);
      }else {
        ok(typeof task.answer==="number","answer is not numeric: "+task.kind);
        submit(wrong?(task.answer===0?1:0):task.answer);
      }
    }
  }

  function solve(i) {
    const q=itemAt(i);
    for(let attempts=0;attempts<(read().chartPeople?4:3)&&!read().passed;attempts++)answer(q,false);
    const saved=read();
    ok(saved.passed,"correct answer did not pass "+q.kind+" ("+saved.error+")");
    ok(!el("help")&&!saved.visible,"support stayed visible after correct answer");
    click("next");
  }
  function hints() {
    if(!el("hint"))return 0;
    if(!read().visible)click("hint");
    const response=JSON.stringify({value:read().value,phase:read().phase,geometry:read().geometry,marks:read().marks});
    let level=read().help;
    while(el("more-hint")){
      click("more-hint");
      ok(read().help===++level,"hint level failed to advance");
    }
    ok(el("help"),"opening hint did not show a region");
    click("hint");
    const closed=read();
    ok(!el("help")&&!closed.visible&&closed.usedHelp,"closing hint lost record or left region visible");
    ok(response===JSON.stringify({value:closed.value,phase:closed.phase,geometry:closed.geometry,marks:closed.marks}),
      "hint changed learner input");
    return level;
  }

  return definition.rows.map((row,i)=>{
    const q=["part-graphs/4","part-graphs/2"].includes(route)?GradeFiveGraphPattern.builderItem(row):row;
    const evidence={route,position:i+1,kind:q.kind};
    for(const assisted of [false,true]){
      const name=assisted?"recovery":"independent";
      try{
        setup(i);
        if(assisted) {
          const invalid = answer(q,true);
          if(invalid) evidence.wrongUnavailable=invalid;
          else ok(read().firstMiss,"incorrect answer was not recorded: "+JSON.stringify({passed:read().passed,error:read().error,phase:read().phase,geometry:read().geometry}));
          if(read().offer)click("practice");
          evidence.hintLevel=hints();
          if(!evidence.hintLevel)evidence.hintUnavailable=definition.solo?"independent-phase-hides-optional-support":"no-optional-control";
        }
        solve(i);
        const protectedPath=assisted&&evidence.wrongUnavailable&&!evidence.hintLevel;
        if(protectedPath)evidence.recoveryUnavailable="invalid-check-prevented-and-no-optional-help";
        if(assisted&&!q.guided&&!protectedPath) {
          if(read().offer)click("practice");
          if(read().recovery==="practice")solve(i);
          ok(read().recovery==="retry"&&!read().visible&&!el("help"),"missing independent variant");
          solve(i);
          ok(read().results[i]?.retry==="independent","independent variant not recorded");
        }
        const result=read().results[i];
        ok(result&&result.outcome===((!assisted||protectedPath)&&!q.guided?"independent":"supported"),"wrong outcome after next");
        if(q.guided)evidence.independentUnavailable="required-guided-task";
        evidence[name]=true;
      }catch(error){evidence[name]=false;evidence[name+"Issue"]=error.message;}
    }
    return evidence;
  });
}
run(routes,stage).catch(error=>{console.error(error);process.exitCode=1;});
