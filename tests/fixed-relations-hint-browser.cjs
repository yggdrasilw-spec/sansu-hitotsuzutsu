"use strict";
const {run}=require("./fixed-hint-runner.cjs");
const routes=()=>Object.entries(RelationData.courses).flatMap(([id,course])=>course.stages.map((_,i)=>id+"/"+(i+1)));
function stage(route){
  const [id,path]=route.split("/"), index=Number(path)-1;
  const {courses,steps,equation,options,target,recoveryQuestion}=RelationData, spec=courses[id].stages[index];
  const key="sansu-hitotsuzutsu-"+id+"-v1", root=document.querySelector("#app");
  const read=()=>JSON.parse(LessonRuns.storage.getItem(key))[index];
  const get=id=>root.querySelector("#rl-"+id);
  const must=(v,m)=>{if(!v)throw Error(m);};
  function click(id){const b=get(id);must(b&&!b.disabled,"blocked "+id);b.click();}
  function respond(p,step,wrong){
    if(step==="group"||step==="share"){
      if(!wrong)for(let i=read().move;i<p.q;i++)click("move");
      click("board-check");
    }else if(get("tape-0")){
      const answer=step==="role"?p.blank:1-p.blank;
      click("tape-"+(wrong?1-answer:answer));
    }else if(options(p,step)){
      const value=target(p,step);
      const button=[...root.querySelectorAll("button[data-choice]")].find(b=>(b.dataset.choice!==value)===wrong);
      must(button&&!button.disabled,"missing choice");button.click();
    }else{
      const field=get("value");must(field,"missing numeric input");
      field.value=step==="write"?
        (wrong?equation(p).replace(/\d+/,n=>String(Number(n)+1)):equation(p)):String(target(p,step)+Number(wrong));
      field.dispatchEvent(new Event("input",{bubbles:true}));
      field.form.requestSubmit();
    }
  }
  function solve(p,withWrong=false){
    for(const step of steps(spec,p)){
      if(withWrong){
        respond(p,step,true);must(read().error&&read().missed,"invalid answer not tracked");
        click("hint");must(get("help"),"hint did not open");
        if(get("more")){click("more");must(read().level===2,"second hint not displayed");}
        click("hint");must(!get("help"),"hint did not close");
        click("hint");
      }
      respond(p,step,false);must(!get("help"),"old help survived correct response");
    }
    must(read().done,"correct solution not tracked");
  }
  return spec.rows.map((p,i)=>{
    const row={route,position:i+1};
    for(const recovery of [false,true]){
      const label=recovery?"recovery":"independent";
      try{
        const results=Array.from({length:i},()=>({checks:[]}));
        LessonRuns.storage.setItem(key,JSON.stringify({[index]:{results,keys:false,part:0,move:0,
          checks:[],level:0,open:false,value:"",error:"",missed:false,done:false}}));
        RelationLesson.route(root,id,index,()=>{},false);
        if(recovery&&spec.solo){
          respond(p,steps(spec,p)[0],true);
          must(read().error&&get("practice"),"wrong answer did not offer practice");
          click("practice");const guided=read().recovery;
          must(get("help")&&read().open,"practice did not show help");
          click("hint");must(!get("help"),"practice hint did not close");
          solve(recoveryQuestion(spec,p,SansuPractice.variation(guided),guided.issue));
          click("next");const retry=read().recovery;
          must(!get("help")&&retry.mode==="retry","new item inherited help");
          const next=recoveryQuestion(spec,p,SansuPractice.variation(retry));
          must(next.story!==p.story||retry.repeated,"retry was incorrectly presented as new");
          if(retry.repeated)row.variantUnavailable="available-variations-exhausted";
          solve(next);
        }else{
          solve(p,recovery);
          if(recovery && get("transfer")){
            click("transfer");
            const retry=read().recovery;
            must(retry.mode==="retry"&&!get("hint"),"transfer inherited help");
            const next=recoveryQuestion(spec,p,SansuPractice.variation(retry));
            must(next.story!==p.story&&!retry.repeated,"transfer reused the original");
            solve({...next,steps:["write","answer"]});
          }else if(recovery)row.variantUnavailable="guided-stage-corrects-current-item-before-next";
        }
        click("next");
        const result=read().results[i];
        must(result&&!get("help"),"next lost result or carried help");
        if(!recovery)must(result.checks.every(v=>v.firstTry&&v.support===0),"unassisted answer recorded as helped");
        else if(!spec.solo){
          must(result.checks.every(v=>!v.firstTry&&v.support>0),"help or error not recorded");
          if(id==="unknown-equation"&&index===1)must(result.retryIndependent&&
            result.confirmationChecks.every(v=>v.firstTry&&v.support===0),"independent evidence not saved separately");
        }
        else must(result.firstIssue,"original error lost after alternate practice");
        row[label]=true;
      }catch(error){row[label]=false;row[label+"Issue"]=error.message;}
    }
    return row;
  });
}
run(routes,stage);
