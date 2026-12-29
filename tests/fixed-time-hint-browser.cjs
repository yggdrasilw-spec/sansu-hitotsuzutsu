"use strict";
const {run}=require("./fixed-hint-runner.cjs");
const routes=()=>["time","time-calc"].flatMap((name,i)=>(i?TimeCalcData:TimeData).stages.map((_,j)=>name+"/"+(j+1)));
function stage(route){
  const [id,step]=route.split("/"), index=Number(step)-1, g3=id==="time-calc";
  const data=g3?TimeCalcData:TimeData, lesson=g3?TimeCalcLesson:TimeLesson, spec=LessonRuns.order(data.stages[index]);
  const key="sansu-hitotsuzutsu-"+id+"-v1", root=document.querySelector("#app");
  const read=()=>JSON.parse(LessonRuns.storage.getItem(key))[index];
  const get=id=>root.querySelector("#time-"+id);
  const must=(v,m)=>{if(!v)throw Error(m);};
  function click(id){const b=get(id);must(b&&!b.disabled,"blocked "+id);b.click();}
  const grouped=q=>data.canGroup?.(q)||q.kind==="bundle";
  const hasPeriod=q=>data.periodAnswer?data.periodAnswer(q):q.period;
  function alternative(q,offset){
    if(q.kind==="classify")return {...q,point:(offset%4<2)!==Boolean(q.point)};
    const shift=(offset-1)%6+1;
    if(grouped(q))return {...q,offset:60+(q.offset-60+5*shift)%(g3?95:35)};
    const delta=shift*(g3?1:5);
    if(q.period){
      const sign=Math.sign(q.offset);
      const distance=1+(Math.max(1,Math.abs(q.start-720))+delta-1)%(g3?59:25);
      return {...q,start:720-sign*distance,offset:sign*(distance+5+delta)};
    }
    const start=60*((Math.floor(q.start/60)+shift)%12||12)+q.start%60;
    if(q.kind!=="elapsed")return {...q,start};
    const crosses=Math.floor(q.start/60)!==Math.floor((q.start+q.offset)/60);
    return {...q,start,offset:crosses?q.offset+delta:1+(q.offset+delta-1)%(59-q.start%60)};
  }
  function check(q,wrong=false){
    if(spec.splitAtHour && read().phase==="trace"){
      for(const stop of wrong ? [q.offset] : data.splitStops(q).slice(read().splitStep)) click("stop-"+stop);
      return;
    }
    if(spec.jumpTime && read().phase==="trace"){
      if(get("jump-left")){
        click(wrong ? "jump-right" : "jump-left");
        if(wrong)return;
      }
      if(!wrong) for(const step of [60,10,5,1]){
        while(Math.abs(q.offset)-Math.abs(read().position)>=step) click("advance-"+step);
      }
      click("check");return;
    }
    if(get("position")&&read().phase==="trace"){
      if(!wrong){
        const range=get("position");
        range.value=String(q.offset);range.dispatchEvent(new Event("input",{bubbles:true}));
        must(read().position===q.offset,"diagram slider did not accept value");
        if(grouped(q))click("group");
      }
      click("check");return;
    }
    if(q.kind==="classify")click((data.expected(q)==="point")!==wrong?"point":"span");
    else{
      for(const [i,value] of data.expected(q).entries()){
        const field=get("value-"+i);must(field,"missing numerical answer");
        field.value=String(value+Number(wrong&&i===0));
        field.dispatchEvent(new Event("input",{bubbles:true}));
      }
      if(hasPeriod(q))click(q.start+q.offset>=720?"pm":"am");
    }
    click("check");
  }
  function solve(q){
    for(let i=0;i<2&&read().phase!=="done";i++){
      check(q);
      must(!get("help"),"old hint still visible after valid response");
    }
    must(read().phase==="done","correct solution not accepted: "+read().issue);
  }
  return spec.rows.map((q,i)=>{
    const row={route,position:i+1};
    for(const recovery of [false,true]){
      const mode=recovery?"recovery":"independent";
      try{
        const results=Array.from({length:i},()=>({level:0,wrong:false}));
        LessonRuns.storage.setItem(key,JSON.stringify({[index]:{
          results,keys:false,phase:spec.solo||q.kind==="classify"?"answer":"trace",position:0,previous:null,grouped:false,
          hint:0,level:0,issue:"",wrong:false,values:["",""],field:0,selection:"",period:"",classifyDemo:2,traceExample:4,
          ...(spec.splitAtHour ? {splitStep:0,splitDemoDone:true} : {}),
          ...(spec.jumpTime ? {jumpTime:true,jumpDemoDone:true} : {}),
        }}));
        lesson.route(root,index,()=>{},false);
        if(recovery){
          check(q,true);must(read().wrong&&read().issue,"wrong input not tracked");
          if(get("practice")){
            click("practice");must(get("help"),"practice help did not appear");
            click("hint");must(!get("help"),"practice hint did not close");
            solve(alternative(q,2*read().recovery.round-1));click("retry");
            const next=alternative(q,2*read().recovery.round);
            must(!get("help"),"new question carried old help");
            must(next.kind==="classify"||next.start!==q.start||next.offset!==q.offset,"new item reused original quantities");
            solve(next);
          }else{
            must(get("help"),"wrong response did not open available help");
            click("hint-more");must(read().hint===2,"second hint not shown");
            click("hint");must(!get("help"),"hint did not close");
            click("hint");
            solve(q);
            row.variantUnavailable="guided-stage-corrects-current-item-before-next";
          }
        }else solve(q);
        click("next");
        const result=read().results[i];
        must(result&&result.wrong===recovery&&!get("help"),"next lost support record or kept help");
        if(!recovery)must(result.level===0,"unassisted answer recorded as helped");
        row[mode]=true;
      }catch(error){row[mode]=false;row[mode+"Issue"]=error.message;}
    }
    return row;
  });
}
run(routes,stage);
