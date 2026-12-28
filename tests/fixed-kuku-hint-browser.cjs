"use strict";
const {run}=require("./fixed-hint-runner.cjs");
const routes=()=>KukuData.stages.map((_,i)=>"kuku/"+(i+1));
function stage(route){
  const index=Number(route.split("/")[1])-1, spec=KukuData.stages[index];
  const key="sansu-hitotsuzutsu-kuku-v1", root=document.querySelector("#app");
  const read=()=>JSON.parse(LessonRuns.storage.getItem(key))[index];
  const get=id=>root.querySelector("#kuku-"+id);
  const must=(v,m)=>{if(!v)throw Error(m);};
  function click(id){const b=get(id);must(b&&!b.disabled,"blocked "+id);b.click();}
  function respond(q,phase,wrong){
    if(phase==="one"&&!wrong)click("tray-0");
    else if(phase==="groups"){
      const target=q.count-Number(wrong);
      for(let i=0;i<q.count;i++)if(read().marks.includes(i)!==(i<target))click("tray-"+i);
    }else if(phase==="add"&&!wrong)click("move");
    else if(phase==="pick")click("cell-"+(q.count-Number(wrong)));
    else if(!["one","add"].includes(phase)){
      const field=get("value");
      must(field,"numeric field missing");
      const answer={size:q.size,count:q.count,total:q.size*q.count,change:q.size}[phase];
      field.value=String(answer+Number(wrong));field.dispatchEvent(new Event("input",{bubbles:true}));
    }
    click("check");
  }
  return spec.rows.map((q,i)=>{
    const row={route,position:i+1};
    for(const recovery of [false,true]){
      const mode=recovery?"recovery":"independent";
      try{
        LessonRuns.storage.setItem(key,JSON.stringify({[index]:{
          results:Array.from({length:i},()=>[0]),keys:false,levels:[],marks:[],added:false,cell:null,value:"",
          hint:0,open:false,level:0,issue:"",
        }}));
        KukuLesson.route(root,index,()=>{},false);
        for(const [part,phase] of (spec.phases||(q.story?["size","count","total"]:["total"])).entries()){
          if(recovery){
            respond(q,phase,true);
            must(read().issue&&read().levels.length===part,"invalid activity advanced");
            if(get("hint")){
              click("hint");must(read().open&&get("help"),"hint did not open");
              click("more");must(read().hint===2,"second hint not tracked");
              click("hint");must(!read().open&&!get("help"),"hint did not close");
              click("hint");
            }else row.hintUnavailable="independent-stage-suppresses-optional-hints";
            row.variantUnavailable="controller-corrects-current-item-before-next";
          }
          respond(q,phase,false);
          must(read().levels.length===part+1&&!get("help"),"correct answer did not clear help");
        }
        click("next");
        const result=read().results[i];
        must(result&&result.every(level=>(level>0)===recovery)&&!get("help"),"next lost result or carried help");
        row[mode]=true;
      }catch(error){row[mode]=false;row[mode+"Issue"]=error.message;}
    }
    return row;
  });
}
run(routes,stage);
