"use strict";
const {run}=require("./fixed-hint-runner.cjs");
const routes=()=>Object.entries({...NumberStructureData.courses,...ComparisonData.courses,...ReviewDecimalData.courses,...DecimalFractionData.courses})
  .flatMap(([id,c])=>c.stages.map((_,i)=>id+"/"+(i+1)));

function stage(route) {
  const [unit,at]=route.split("/"),index=Number(at)-1;
  const courses={...NumberStructureData.courses,...ComparisonData.courses,...ReviewDecimalData.courses,...DecimalFractionData.courses};
  const definition=courses[unit].stages[index], host=document.querySelector("#app");
  const key="sansu-hitotsuzutsu-"+unit+"-v1",read=()=>JSON.parse(localStorage.getItem(key))[index];
  const el=id=>document.getElementById("ns-"+id);
  const need=(ok,message)=>{if(!ok)throw Error(message);};
  function click(id) {
    const b=el(id);
    need(b&&!b.disabled,"missing or disabled "+id);
    b.click();
  }
  function setup(i){
    localStorage.setItem(key,JSON.stringify({[index]:{
      results:Array.from({length:i},()=>({support:0,retried:false})),keys:false,part:0,value:"",
      selected:null,marked:0,level:0,seen:0,open:false,error:"",retried:false,done:false,
    }}));
    NumberStructureLesson.route(host,unit,index,()=>{},false);
  }
  function answer(step,wrong){
    if(step.type==="number"){
      const [a,b]=String(step.answer).split("/").map(Number);
      const value=step.format==="fraction" ? (wrong?a+1:a)+"/"+b :
        step.format==="tenths" ? String((step.answer+(wrong?1:0))/10) :
        String(step.answer+(wrong?1:0));
      const input=el("value");
      input.value=value;
      input.dispatchEvent(new Event("input",{bubbles:true}));
      input.form.requestSubmit();
    } else if(step.type==="choice"){
      const option=step.labels.findIndex(v=>(v!==step.answer)===wrong);
      if(option<0)return "answer-options-exclude-wrong-input";
      click("option-"+option);
      click("choice-check");
    } else {
      if(!wrong){
        const m=step.model;
        for(let i=read().marked;i<m.target;i++){
          const next=m.kind==="power-shift"?Number(m.step<0):m.kind==="bundles"?i%m.divisor:
            DecimalFractionModel.nextMark(m,i)??ComparisonModel.nextMark(m,i);
          click(el("mark-next")?"mark-next":"mark-"+next);
        }
      }
      click("model-check");
    }
    return "";
  }
  function hints(){
    if(!el("hint"))return 0;
    const before=read();
    click("hint");
    while(el("more"))click("more");
    need(read().open&&read().level===4&&el("help"),"hint not opened");
    click("hint");
    const closed=read();
    need(!closed.open&&!el("help")&&closed.seen===4,"hint not closed or history missing");
    for(const field of ["marked","part","value","selected"])need(closed[field]===before[field],"hint changed "+field);
    return closed.seen;
  }
  return definition.rows.map((question,i)=>{
    const result={route,position:i+1};
    for(const assisted of [false,true]){
      const mode=assisted?"recovery":"independent";
      try{
        setup(i);
        if(assisted){
          const unavailable=answer(question.steps[0],true);
          if(unavailable)result.wrongUnavailable=unavailable;
          else need(read().retried&&read().error,"mistake did not reach feedback");
          result.hintLevel=hints();
          if(!result.hintLevel)result.hintUnavailable="solo-stage-hides-optional-hints";
          result.variantUnavailable="controller-rechecks-current-question";
        }
        for(const [part,q] of question.steps.entries()){
          need(!read().open&&!el("help"),"previous hint remained open");
          answer(q,false);
          const s=read();
          need((s.part===part+1||s.done)&&!s.open&&s.level===0,"valid answer did not advance: "+s.error);
        }
        click("next");
        const record=read().results[i];
        need(record&&record.support===(result.hintLevel||0)&&
          record.retried===(assisted&&!result.wrongUnavailable),"wrong saved history");
        result[mode]=true;
      }catch(error){result[mode]=false;result[mode+"Issue"]=error.message;}
    }
    return result;
  });
}
run(routes,stage).catch(error=>{console.error(error);process.exitCode=1;});
