"use strict";
const {run}=require("./fixed-hint-runner.cjs");
const routes=()=>WaterData.stages.map((_,i)=>"water/"+(i+1)).concat(LongLengthData.stages.map((_,i)=>"long-length/"+(i+1)));
function stage(route){
  const [id,path]=route.split("/"), index=Number(path)-1, water=id==="water";
  const data=water?WaterData:LongLengthData, spec=LessonRuns.order(data.stages[index]);
  const root=document.querySelector("#app"), key="sansu-hitotsuzutsu-"+id+"-v1";
  const get=id=>root.querySelector("#"+(water?"water":"long")+"-"+id);
  const read=()=>JSON.parse(LessonRuns.storage.getItem(key))[index];
  const live=()=>read().practiceActive?read().practiceDraft:read();
  const must=(v,m)=>{if(!v)throw Error(m);};
  function click(id){const b=get(id);must(b&&!b.disabled,"blocked "+id);b.click();}
  function alternatives(q){
    if(water){
      if(q.kind==="change")return [{...q,left:[1,0,20],exchange:"openMl"},{...q,left:[2,0,470]}];
      return q.sign==="+"?
        [{...q,left:[1,8,0],right:[1,4,0],exchange:"pack"},{...q,left:[2,7,0],right:[1,6,0]}]:
        [{...q,left:[3,1,0],right:[1,4,0],exchange:"openL"},{...q,left:[4,2,0],right:[1,8,0]}];
    }
    if(q.kind==="read")return [{...q,length:110},{...q,length:330}];
    if(q.kind==="convert")return [{...q,left:[0,120]},{...q,left:[0,460]}];
    return q.sign==="+"? [{...q,left:[1,80],right:[0,30]},{...q,left:[2,70],right:[1,60]}]:
      [{...q,left:[2,10],right:[0,30]},{...q,left:[4,20],right:[1,60]}];
  }
  function answer(q,wrong){
    const phase=live().phase, bad=Number(wrong);
    if(phase==="answer"){
      for(const [i,n] of data.expected(q).entries()){
        const field=get("value-"+i);must(field,"missing numeric field");
        field.value=String(n+(i===0?bad:0));field.dispatchEvent(new Event("input",{bubbles:true}));
      }
    }else if(q.kind==="unit")click("unit-"+((q.unit+bad)%3));
    else if(q.kind==="estimate"){
      const target=data.expected(q)[0];
      click("choice-"+(wrong?target%4+1:target));
      if(get("compare")&&!live().showReference)click("compare");
    }else if(q.kind==="measure"){
      for(let n=live().poured;n<q.amount-bad;n++)click("pour");
    }else if(q.kind==="read"){
      const range=get("position");
      range.value=String(q.length-bad*10);
      range.dispatchEvent(new Event("input",{bubbles:true}));
    }else if(!wrong){
      let remaining=30;
      for(let action; (action=data.nextAction(q,live().model))!=="check"&&remaining--; )click(action);
      must(remaining>=0,"measurement actions failed to make progress");
    }
    click("check");
  }
  function solve(q){
    for(let i=0;i<2&&live().phase!=="done";i++){
      answer(q,false);must(!get("help"),"valid response carried old help");
    }
    must(live().phase==="done","valid problem did not finish");
  }
  function hintCycle(){
    if(!get("help"))click("hint");
    must(get("help"),"hint did not open");
    const more=water?"more":"hint-more";
    if(get(more)&&live().hint<4)click(more);
    click("hint");must(!get("help"),"hint did not close");
    click("hint");
  }
  return spec.rows.map((q,i)=>{
    const row={route,position:i+1};
    for(const recovery of [false,true]){
      const label=recovery?"recovery":"independent";
      try{
        LessonRuns.storage.setItem(key,JSON.stringify({[index]:{
          results:Array.from({length:i},()=>[]),keys:false,phase:(q.independent || spec.solo&&q.kind!=="estimate")?"answer":"try",
          position:0,showReference:false,hint:0,level:0,levels:[],issue:"",poured:0,choice:null,values:[],target:0,
          model:q.left?data.initial(q):null,history:[],demo:9,mlDemo:2,
        }}));
        (water?WaterLesson:LongLengthLesson).route(root,index,()=>{},false);
        if(recovery){
          answer(q,true);must(live().issue&&live().phase!=="done","wrong answer not tracked");
          if(get("practice")){
            const [guided,retry]=alternatives(q);
            click("practice");hintCycle();solve(guided);
            click("retry");must(!get("help"),"new item carried old help");
            solve(retry);
            must(read().practiceDraft?.independentFirst?.issue==="","new independent result missing");
            click("return");must(read().firstCheck?.issue,"original attempt lost");
          }else if(get("hint")){
            hintCycle();row.variantUnavailable="guided-stage-corrects-current-answer";
          }else{
            row.hintUnavailable="independent-stage-suppresses-optional-hints";
            row.variantUnavailable="no-authored-distinct-practice-for-this-kind";
          }
        }
        solve(q);
        click("next");const result=read().results[i];
        must(result&&!get("help"),"next lost result or displayed old help");
        if(!recovery)must(result.every(level=>!level),"unassisted answer recorded as helped");
        row[label]=true;
      }catch(error){row[label]=false;row[label+"Issue"]=error.message;}
    }
    return row;
  });
}
run(routes,stage);
