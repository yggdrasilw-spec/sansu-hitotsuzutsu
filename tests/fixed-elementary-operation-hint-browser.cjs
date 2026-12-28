"use strict";
const {run}=require("./fixed-hint-runner.cjs");
const routes=()=>Object.entries({carry:CarryData,borrow:BorrowData,three:ThreeData,"ten-bridge":BorrowData.bridge})
  .flatMap(([id,data])=>data.stages.map((_,i)=>id+"/"+(i+1)));
function stage(route){
  const [id,path]=route.split("/"), index=Number(path)-1;
  const three=id==="three", carry=id==="carry", bridge=id==="ten-bridge";
  const spec=(carry?CarryData:three?ThreeData:bridge?BorrowData.bridge:BorrowData).stages[index];
  const prefix=bridge?"borrow":id, lesson=carry?CarryLesson:three?ThreeLesson:BorrowLesson;
  const key="sansu-hitotsuzutsu-"+id+"-v1", root=document.querySelector("#app");
  const get=id=>root.querySelector("#"+prefix+"-"+id);
  const read=()=>JSON.parse(LessonRuns.storage.getItem(key))[index];
  const liveHelp=()=>{
    const hint=get("help");return hint&&!hint.hidden;
  };
  const must=(v,m)=>{if(!v)throw Error(m);};
  function click(id){const b=get(id);must(b&&!b.disabled,"blocked "+id);b.click();}
  function enter(value){
    const f=get("value");
    if(f){f.value=String(value);f.dispatchEvent(new Event("input",{bubbles:true}));}
    else click("choice-"+value);
  }
  function respond(q,phase,wrong){
    const count=Number(wrong);
    if(three){
      if(phase==="trace"){
        for(const n of [0,1,2].slice(0,3-count))if(!read().traces.includes(n))click("trace-"+n);
      }else if(phase==="sign")click((q.second>0)!==wrong?"plus":"minus");
      else if(phase==="first"||phase==="second"){
        if(!wrong){
          const home=read().home;
          const controls=[...root.querySelectorAll('button[id^="three-card-"]')].map(b=>Number(b.id.slice(11)));
          const selected=controls.filter(n=>home.includes(n)===(q[phase]<0)).slice(0,Math.abs(q[phase]));
          for(const n of selected)click("card-"+n);
        }
      }else enter((phase==="middle"?ThreeData.middle(q):ThreeData.total(q))+count);
    }else if(carry){
      if(phase==="ring"&&wrong)return "ring-is-an-acknowledgement-after-guided-selection";
      if(phase==="move"){
        if(wrong&&q.rest===0)return "no-loose-objects-remain-to-move";
        for(let n=read().moved.length;n<q.rest-count;n++){
          const tile=root.querySelector("[data-piece]");must(tile,"no movable object");tile.click();
        }
      }else if(phase==="select"){
        for(let n=read().selected.length;n<q.gap-count;n++)click("piece-"+n);
      }else if(phase!=="ring"){
        if(!get("value")&&wrong){
          const b=[...root.querySelectorAll("button[data-choice]")].find(b=>Number(b.dataset.choice)!==q[phase]);
          must(b,"no wrong choice");b.click();
        }else enter(q[phase]+count);
      }
    }else {
      if(phase==="join"||phase==="open"){
        click(phase==="open"?(wrong?"loose":"bundle"):(wrong?"discard":"join"));
        return "";
      }
      if(phase==="take"){
        for(let n=read().selected.length;n<q.b-count;n++)click("piece-"+n);
      }else if(phase==="carry"&&get("carry-rest")){
        if(wrong)return "carry-reuses-the-previously-confirmed-remainder";
        click("carry-rest");return "";
      }else if(!get("value")&&wrong){
        const value=q[phase==="carry"?"rest":phase];
        const b=[...root.querySelectorAll("button[data-choice]")].find(b=>Number(b.dataset.choice)!==value);
        must(b,"no wrong choice");b.click();
      }else enter(q[phase==="carry"?"rest":phase]+count);
    }
    click("check");return "";
  }
  return spec.rows.map((original,i)=>{
    const row={route,position:i+1};
    for(const recovery of [false,true]){
      const mode=recovery?"recovery":"independent";
      try{
        const results=Array.from({length:i},()=>[]);
        const home=Array.from({length:three?original.start:0},(_,j)=>j);
        const state={results,outcomes:results,phaseIndex:0,home,baseline:home,traces:[],signChoice:"",keypad:false,
          levels:[],selected:[],moved:[],value:"",hint:0,level:0,open:false,issue:""};
        LessonRuns.storage.setItem(key,JSON.stringify({[index]:state}));
        lesson.route(root,index,()=>{},false,id);
        const q=three?original:(carry?CarryData:BorrowData).parts(original);
        const phases=three?(spec.guided?ThreeData.guidedPhases:ThreeData.soloPhases):spec.phases;
        for(const [n,phase] of phases.entries()){
          if(recovery){
            const blocked=respond(q,phase,true);
            if(blocked)row.wrongUnavailable=blocked;
            else must(read().issue&&read().levels.length===n,"wrong response was not recorded");
            if(get("hint")){
              if(!liveHelp())click("hint");
              must(liveHelp(),"hint did not open");
              if(get("more"))click("more");
              click("hint");must(!liveHelp(),"hint did not close");
              click("hint");
            }else row.hintUnavailable="independent-stage-suppresses-optional-hints";
            row.variantUnavailable="controller-corrects-current-item-before-next";
          }
          respond(q,phase,false);
          must(read().levels.length===n+1&&!liveHelp(),"correct response failed or help remained");
        }
        click("next");
        const result=(three?read().outcomes:read().results)[i];
        must(result&&!liveHelp(),"next lost record or kept hint");
        if(!i&&!recovery&&(three&&spec.guided||carry&&spec.phases.includes("ring")))row.independentUnavailable="first-operation-has-a-model";
        row[mode]=true;
      }catch(error){row[mode]=false;row[mode+"Issue"]=error.message;}
    }
    return row;
  });
}
run(routes,stage);
