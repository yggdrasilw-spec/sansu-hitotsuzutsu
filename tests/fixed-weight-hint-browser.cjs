"use strict";
const {run}=require("./fixed-hint-runner.cjs");
const routes=()=>WeightData.stages.map((_,i)=>"weight/"+(i+1));
function stage(route){
  const index=Number(route.split("/")[1])-1, spec=WeightData.stages[index];
  const key="sansu-hitotsuzutsu-weight-v1", root=document.querySelector("#app");
  const read=()=>JSON.parse(LessonRuns.storage.getItem(key))[index];
  const get=id=>root.querySelector("#weight-"+id);
  const must=(v,m)=>{if(!v)throw Error(m);};
  function click(id){const b=get(id);must(b&&!b.disabled,"blocked "+id);b.click();}
  function begin(i){
    LessonRuns.storage.setItem(key,JSON.stringify({[index]:{
      results:Array.from({length:i},()=>({level:0,retried:false})),keyboard:false,text:"",answer:null,issue:"",hint:0,
      level:0,done:false,loaded:0,mark:0,moved:false,trace:null,traded:0,joined:false,retried:false,
      ...(spec.intervalPractice ? {intervalPractice:true} : {}),
    }}));
    WeightLesson.route(root,index,()=>{},false);
  }
  function position(p,count){
    if(p.kind==="interval"||p.kind==="read")for(let i=0;i<count;i++)click("trace");
  }
  function answer(p,wrong){
    if(p.kind==="balance"&&get("load-0")&&read().loaded!==3){click("load-0");click("load-1");}
    if(p.kind==="set"){
      const mark=p.mark-Number(wrong);
      for(let i=read().mark;i<mark;i++)click("forward");
      for(let i=read().mark;i>mark;i--)click("back");
    }else if(WeightData.choices(p).length){
      click("choose-"+((p.correct+Number(wrong))%WeightData.choices(p).length));
    }else{
      const field=get("value"), sum=p.correct+Number(wrong);
      must(field,"missing numerical answer");
      field.value=WeightData.mixed(p)?Math.floor(sum/1000)+"kg"+sum%1000+"g":String(sum);
      field.dispatchEvent(new Event("input",{bubbles:true}));
    }
    click("check");
  }
  return spec.rows.map((p,i)=>{
    const row={route,position:i+1};
    for(const recovery of [false,true]){
      const mode=recovery?"recovery":"independent";
      try{
        begin(i);
        if(spec.intervalPractice && i<2) position(p,4);
        if(p.plan){
          click("plan-"+p.plan.estimate);click("plan-"+p.plan.tool);click("weigh");
        }
        if(recovery){
          answer(p,true);
          must(read().retried&&!read().done,"incorrect answer not tracked");
          if(get("hint")){
            click("hint");must(get("help"),"hint did not open");
            click("more");must(read().hint===2,"second hint not tracked");
            click("hint");must(!get("help"),"hint did not close");
            click("hint");
            row.variantUnavailable="guided-stage-corrects-current-answer";
          }else if(get("practice")){
            click("practice");
            must(get("help")&&read().practiceOpen,"practice did not open");
            click("hint");must(!get("help"),"practice hint did not close");
            const variant=p.kind==="interval"?{...p,step:10,correct:10}:{...p,step:20,mark:6,correct:120};
            position(variant,variant.kind==="interval"?4:variant.mark%4||5);
            answer(variant,false);click("retry");
            const unseen=p.kind==="interval"?{...p,step:35,correct:35}:{...p,step:25,mark:14,correct:350};
            must(!get("help")&&unseen.correct!==p.correct,"retry inherited help or answer");
            answer(unseen,false);
            must(read().practiceDraft?.done,"new question did not accept independent response");
            click("return");must(!get("help")&&read().retried,"return changed original record");
          }else{
            row.hintUnavailable="independent-stage-suppresses-optional-hints";
            row.variantUnavailable="no-authored-distinct-practice-for-this-kind";
          }
        }
        answer(p,false);
        must(read().done&&!get("help"),"correct response did not hide help");
        click("next");
        const result=read().results[i];
        must(read().results.length===i+1&&!get("help"),"next lost result or carried help");
        must(result.retried===recovery,"incorrect saved attempt classification");
        if(!recovery)must(result.level===0,"unassisted answer recorded as helped");
        row[mode]=true;
      }catch(error){row[mode]=false;row[mode+"Issue"]=error.message;}
    }
    return row;
  });
}
run(routes,stage);
