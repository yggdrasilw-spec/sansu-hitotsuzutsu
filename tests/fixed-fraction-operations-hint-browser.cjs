"use strict";
const {run}=require("./fixed-hint-runner.cjs");
const routes=()=>Object.entries(FractionOperationsData.units).flatMap(([id,unit])=>
  unit.stages.map((_,i)=>id+"/"+(i+1)));
function stage(route){
  const [id,path]=route.split("/"), index=Number(path)-1;
  const {units,problem,choices,targets,reduced,recoveryRow,practicePhases}=FractionOperationsData;
  const unit=units[id], spec=LessonRuns.order(unit.stages[index]);
  const key="sansu-hitotsuzutsu-"+id+"-v1", root=document.querySelector("#app");
  const read=()=>JSON.parse(LessonRuns.storage.getItem(key))[index];
  const get=id=>root.querySelector("#fo-"+id);
  const must=(v,m)=>{if(!v)throw Error(m);};
  function click(id){const button=get(id);must(button&&!button.disabled,"disabled "+id);button.click();}
  function respond(q,phase,wrong=false){
    const variants=choices(q,phase);
    if(variants){
      const answer=phase==="cancel"?["outer","inner"][q.cancel.findIndex(n=>n>1)]:targets[phase](q);
      const [name]=variants.find(([id])=>phase==="cancel"&&wrong?id==="bottom":(id!==answer)===wrong);
      click("pick-"+name);
    }else{
      const target=targets[phase](q);
      if(typeof target==="number"){
        const start=read().count??(phase==="unit"?Math.max(q.b,q.d):phase==="share"?1:0);
        const n=wrong?(phase==="rows"||phase==="columns"||phase==="groups"?0:target+1):target;
        for(let i=start;i<n;i++)click("plus");
        for(let i=start;i>n;i--)click("minus");
      }else{
        const input=get("value");must(input,"numeric field missing");
        input.value=wrong?(target[0]+target[1])+"/"+target[1]:reduced(target);
        input.dispatchEvent(new Event("input",{bubbles:true}));
      }
    }
    click("check");
  }
  function solve(q,parts){
    for(const phase of parts){
      respond(q,phase);
      must(!read().showHint&&!get("close"),"old optional hint survived a valid response");
    }
  }
  return spec.rows.map((source,i)=>{
    const row={route,position:i+1};
    for(const recovery of [false,true]){
      const label=recovery?"recovery":"independent";
      try{
        const results=Array.from({length:i},()=>({outcome:"independent",used:[],misses:[]}));
        LessonRuns.storage.setItem(key,JSON.stringify({[index]:{results,entries:[],draft:"",choice:"",count:null,
          level:0,showHint:false,error:"",misses:[],used:[]}}));
        FractionOperationsLesson.route(root,id,index,false);
        const q=problem(unit,source);
        if(!recovery)solve(q,spec.phases);
        else{
          respond(q,spec.phases[0],true);
          must(read().error&&read().misses.length===1,"wrong response not tracked");
          if(get("practice")){
            click("practice");
            const guided=read().recovery;
            must(read().showHint&&get("close"),"guided practice had no dismissible help");
            click("close");must(!read().showHint&&!get("close"),"guided help did not close");
            const p=problem(unit,recoveryRow(source,SansuPractice.variation(guided)));
            solve(p,practicePhases(p,guided.issue));
            click("next");must(!read().showHint&&!get("close"),"new item carried old help");
            const next=problem(unit,recoveryRow(source,SansuPractice.variation(read().recovery)));
            must(next.expression!==q.expression||read().recovery.repeated,"retry incorrectly presented as new");
            if(read().recovery.repeated)row.variantUnavailable="available-variations-exhausted";
            solve(next,spec.phases);
          }else{
            must(read().showHint&&get("close"),"wrong answer did not open available help");
            if(get("more")){click("more");must(read().level===2,"second level not tracked");}
            click("close");must(!read().showHint&&!get("close"),"hint did not close");
            click("hint");
            solve(q,spec.phases);
            row.variantUnavailable="guided-stage-corrects-current-item-before-next";
          }
        }
        click("next");
        must(read().results.length===i+1&&!get("close"),"next lost result or displayed old help");
        must((read().results[i].outcome==="independent")!==recovery,"support did not match evidence");
        row[label]=true;
      }catch(error){row[label]=false;row[label+"Issue"]=error.message;}
    }
    return row;
  });
}
run(routes,stage);
