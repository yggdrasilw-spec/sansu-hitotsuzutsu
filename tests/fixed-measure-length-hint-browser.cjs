"use strict";
const {run}=require("./fixed-hint-runner.cjs");
const routes=()=>MeasureLengthData.stages.map((_,i)=>"measure-length/"+(i+1));
function stage(route){
  const index=Number(route.split("/")[1])-1, spec=MeasureLengthData.stages[index];
  const key="sansu-hitotsuzutsu-measure-length-v1", root=document.querySelector("#app");
  const read=()=>JSON.parse(LessonRuns.storage.getItem(key))[index];
  const get=id=>root.querySelector("#ml-"+id);
  const must=(v,m)=>{if(!v)throw Error(m);};
  function click(id){const b=get(id);must(b&&!b.disabled,"blocked "+id);b.click();}
  function begin(i){
    LessonRuns.storage.setItem(key,JSON.stringify({[index]:{
      results:Array.from({length:i},()=>({level:0,retried:false})),keyboard:false,text:"",selected:null,cursor:0,anchor:null,issue:"",hint:0,
      level:0,done:false,trace:null,traded:0,retried:false,
    }}));
    MeasureLengthLesson.route(root,index,()=>{},false);
  }
  function move(n){
    for(let i=(read().practiceOpen?read().practiceDraft:read()).cursor;i<n;i++)click("forward");
    for(let i=(read().practiceOpen?read().practiceDraft:read()).cursor;i>n;i--)click("back");
  }
  function answer(q,wrong){
    if(q.kind==="align")move(q.start-Number(wrong));
    else if(q.options)click("unit-"+((q.options.indexOf(q.correct)+Number(wrong))%q.options.length));
    else {
      const field=get("value");must(field,"missing numerical answer");
      field.value=q.unit==="km-m"?q.km+"km"+(q.m+Number(wrong))+"m":String(q.correct+Number(wrong));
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
        if(p.scene&&p.kind==="offset"){
          click("plan-"+p.estimate);click("plan-"+p.tool);
        }
        if(p.traceBeforeAnswer){
          answer(p,false);
          must(read().issue==="traceFirst"&&!read().retried,"missing trace was counted as a wrong length");
          move(p.start);click("anchor");move(p.end);
        }
        if(p.intervalBeforeAnswer){
          answer(p,false);
          must(read().issue==="intervalFirst"&&!read().retried,"missing one-interval selection was counted as wrong");
          move(p.start);click("anchor");move(p.start+1);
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
            const variant={...p,step:10,start:2,end:6,correct:40};
            move(variant.start);click("anchor");move(variant.end);
            answer(variant,false);click("retry");
            const unseen={...p,step:25,start:3,end:10,correct:175};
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
