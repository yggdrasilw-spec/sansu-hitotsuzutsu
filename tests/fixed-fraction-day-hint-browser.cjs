"use strict";
const {run}=require("./fixed-hint-runner.cjs");
const routes=()=>FractionData.stages.map((_,i)=>"fraction/"+(i+1)).concat(DaySpanData.stages.map((_,i)=>"day-span/"+(i+1)));
function stage(route){
  const [id,path]=route.split("/"), index=Number(path)-1, day=id==="day-span";
  const spec=day?LessonRuns.order(DaySpanData.stages[index]):FractionData.stages[index];
  const root=document.querySelector("#app"), key="sansu-hitotsuzutsu-"+id+"-v1";
  const get=id=>root.querySelector("#"+(day?"day":"fraction")+"-"+id);
  const help=()=>{const b=get(day?"guide":"help");return b&&!b.hidden;};
  const read=()=>{const state=JSON.parse(LessonRuns.storage.getItem(key));return day?state.stages[index]:state[index];};
  const must=(v,m)=>{if(!v)throw Error(m);};
  function click(id){const b=get(id);must(b&&!b.disabled&&b.getAttribute("aria-disabled")!=="true","blocked "+id);b.click();}
  function fractional(phase,wrong){
    const count=phase.count??phase.options?.length, answer=phase.answer??[0];
    if(phase.kind==="copies"){
      const target=answer[0]-Number(wrong);
      for(let n=(read().picks[0]||0);n<target;n++)click("lay");
      for(let n=(read().picks[0]||0);n>target;n--)click("remove");
    }else{
      const incorrect=Array.from({length:count+1},(_,i)=>i).find(i=>get("pick-"+i)&&!answer.includes(i));
      const target=wrong?(phase.answer===null?[0,1]:[incorrect]):answer;
      if(["cut","paint"].includes(phase.kind))for(const prior of read().picks)if(!target.includes(prior))click("pick-"+prior);
      for(const i of target)if(!read().picks.includes(i))click("pick-"+i);
    }
    click("check");
  }
  function date(q,wrong){
    if(!wrong){
      if(q.kind==="whole")while(read().cursor<q.blocks.length)click("segment");
      if(q.kind==="walk")for(const unit of [60,10,5,1])
        while(read().cursor+unit<=q.start+q.minutes)click("step-"+unit);
    }
    for(const [i,n] of DaySpanData.expected(q).entries()){
      const f=get("value-"+i);must(f,"missing time value");
      f.value=String(n+Number(wrong&&i===0));f.dispatchEvent(new Event("input",{bubbles:true}));
    }
    click("check");
  }
  return (day?spec.rows:spec.values).map((q,i)=>{
    const row={route,position:i+1};
    for(const recovery of [false,true]){
      const label=recovery?"recovery":"independent";
      try{
        const previous=Array.from({length:i},()=>[]);
        const state=day?{resume:index,stages:{[index]:{item:i,results:previous,example:3}}}:
          {[index]:{outcomes:previous,steps:[],picks:[],level:0,hint:false,feedback:"",demo:0,intro:4}};
        LessonRuns.storage.setItem(key,JSON.stringify(state));
        (day?DaySpanLesson:FractionLesson).route(root,index,()=>{},false);
        const phases=day?[q]:FractionData.problem(spec,i).phases;
        for(const [n,phase] of phases.entries()){
          const respond=day?date:fractional;
          if(recovery){
            respond(phase,true);
            must(day?!read().done&&read().issues.length:read().steps.length===n&&read().feedback,"wrong input not tracked");
            if(get("hint")){
              if(!help())click("hint");
              must(help(),"hint did not open");
              if(get("more"))click("more");
              click("hint");must(!help(),"hint did not close");
              click("hint");
            }else row.hintUnavailable="independent-stage-suppresses-optional-hints";
            row.variantUnavailable="controller-corrects-current-item-before-next";
          }
          respond(phase,false);
          must((day?read().done:read().steps.length===n+1)&&!help(),"correct response not accepted or old help persisted");
        }
        click("next");
        const result=(day?read().results:read().outcomes)[i];
        must(result&&!help(),"next lost result or carried hint");
        if(day&&!recovery&&result.outcome==="practice")row.independentUnavailable="designated-guided-practice";
        if(!day)must(result.every(level=>(level>0)===recovery),"support classification mismatch");
        row[label]=true;
      }catch(error){row[label]=false;row[label+"Issue"]=error.message;}
    }
    return row;
  });
}
run(routes,stage);
