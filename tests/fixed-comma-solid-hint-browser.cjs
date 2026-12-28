"use strict";
const {run}=require("./fixed-hint-runner.cjs");
const routes=()=>["comma-place","solid"].flatMap((id,i)=>(i?SolidData:CommaPlaceData).stages.map((_,j)=>id+"/"+(j+1)));
function stage(route){
  const [id,path]=route.split("/"), index=Number(path)-1, shape=id==="solid";
  const data=shape?SolidData:CommaPlaceData, lesson=shape?SolidLesson:CommaPlaceLesson, spec=data.stages[index];
  const key="sansu-hitotsuzutsu-"+id+"-v1", root=document.querySelector("#app");
  const get=id=>root.querySelector("#"+(shape?"solid":"cp")+"-"+id);
  const read=()=>{
    const state=JSON.parse(LessonRuns.storage.getItem(key));
    return shape?state[index]:state.stages[index];
  };
  const must=(v,m)=>{if(!v)throw Error(m);};
  function click(id){const b=get(id);must(b&&!b.disabled,"blocked "+id);b.click();}
  function solid(q,wrong){
    if(q.mode==="inspect"){
      if(!read().seen)click("turn");
      click((data.families.indexOf(q.target.kind)+Number(wrong))%3);
    }else{
      const correct=q.choices.map((v,i)=>v.kind===q.target.kind?i:null).filter(i=>i!==null);
      const target=wrong?[q.choices.findIndex(v=>v.kind!==q.target.kind)]:correct;
      if(q.mode==="sort"){
        for(let i=0;i<q.choices.length;i++)if(read().picks.includes(i)!==target.includes(i))click(i);
      }else click(target[0]);
    }
    click("check");
  }
  function comma(q,wrong){
    if(q.kind==="mark"){
      const target=wrong?[q.digits.length-1]:data.cuts(q.digits);
      for(let i=q.digits.length-1;i>0;i--){
        while(read().cursor>i)click("left");
        while(read().cursor<i)click("right");
        if(read().marks.includes(i)!==target.includes(i))click("toggle");
      }
    }else if(q.kind==="read")click("pick-"+((q.answer+Number(wrong))%q.choices.length));
    else{
      const field=get("value");field.value=wrong?q.digits:data.commas(q.digits);
      field.dispatchEvent(new Event("input",{bubbles:true}));
    }
    click("check");
  }
  const hintOpen=()=>get("hint")?.getAttribute("aria-expanded")==="true";
  return spec.rows.map((q,i)=>{
    const row={route,position:i+1};
    for(const recovery of [false,true]){
      const label=recovery?"recovery":"independent";
      try{
        const results=shape?Array(i).fill(0):Array.from({length:i},()=>({outcome:"independent"}));
        const state=shape?{[index]:{results,picks:[],turn:0,candidateTurns:[0,0,0],seen:false,hint:0,level:0,open:false,issue:"",done:false}}:
          {resume:index,stages:{[index]:{item:i,results}}};
        LessonRuns.storage.setItem(key,JSON.stringify(state));
        lesson.route(root,index,()=>{},false);
        const respond=shape?solid:comma;
        if(recovery){
          respond(q,true);must(!read().done&&(read().issue||read().issueCodes?.length),"wrong input not tracked");
          if(get("hint")){
            click("hint");must(hintOpen(),"hint did not open");
            if(get("more")){click("more");must(read().hint===2,"second hint not tracked");}
            click("hint");must(!hintOpen(),"hint did not close");
            click("hint");
          }else row.hintUnavailable="independent-stage-suppresses-optional-hints";
          row.variantUnavailable="controller-corrects-current-item-before-next";
        }
        respond(q,false);must(read().done&&!hintOpen(),"correct response not recorded or help persisted");
        click("next");
        const result=read().results[i];
        must(result!==undefined&&read().results.length===i+1&&!hintOpen(),"next lost result or carried old help");
        if(shape)must((result>0)===recovery,"wrong support classification");
        else {
          must(Boolean(result.codes.length)===recovery,"wrong outcome classification");
          if(result.outcome==="practice"&&!recovery)row.independentUnavailable="designated-guided-practice";
        }
        row[label]=true;
      }catch(error){row[label]=false;row[label+"Issue"]=error.message;}
    }
    return row;
  });
}
run(routes,stage);
