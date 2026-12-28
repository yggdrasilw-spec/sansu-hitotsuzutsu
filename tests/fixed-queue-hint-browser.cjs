"use strict";
const {run}=require("./fixed-hint-runner.cjs");
const routes=()=>QueueData.stages.map((_,i)=>"queue/"+(i+1));
function stage(route){
  const index=Number(route.split("/")[1])-1, spec=QueueData.stages[index];
  const key="sansu-hitotsuzutsu-queue-v1", root=document.querySelector("#app");
  const read=()=>JSON.parse(LessonRuns.storage.getItem(key))[index];
  const get=id=>root.querySelector("#queue-"+id);
  const help=()=>get("help")&&!get("help").hidden;
  const must=(v,m)=>{if(!v)throw Error(m);};
  function click(id){const b=get(id);must(b&&!b.disabled,"blocked "+id);b.click();}
  function draw(tile){
    const pad=tile.closest(".queue-draw-row")?.querySelector(".queue-enclosure");
    must(pad,"drawing surface missing");
    const rect=tile.getBoundingClientRect(), x=rect.left+rect.width/2,y=rect.top+rect.height/2;
    pad.setPointerCapture=()=>{};
    const point=(type,clientX,clientY)=>pad.dispatchEvent(new PointerEvent(type,{
      pointerId:1,isPrimary:true,button:0,pointerType:"mouse",clientX,clientY,cancelable:true,
    }));
    point("pointerdown",x-12,y-12);point("pointermove",x+12,y-12);point("pointermove",x+12,y+12);
    point("pointermove",x-12,y+12);point("pointerup",x-12,y-12);
  }
  function respond(phase,wrong){
    const tiles=[...root.querySelectorAll("[data-enclose-object]")];
    if(phase.options){
      const i=phase.options.findIndex(value=>phase.targets.includes(value)!==wrong);
      must(i>=0,"no answer option");click("option-"+i);
    }else if(tiles.length){
      const bad=tiles.find(b=>!phase.targets.includes(Number(b.dataset.encloseObject)));
      if(wrong){
        const candidate=bad||tiles.find(b=>Number(b.dataset.encloseObject)===phase.targets[0]);
        if(!candidate||!bad&&phase.targets.length===1)return "no-incorrect-nonempty-enclosure";
        draw(candidate);
      }else{
        while(read().chosen.some(id=>!phase.targets.includes(id)))click("undo");
        for(const id of phase.targets)if(!read().chosen.includes(id))draw(root.querySelector('[data-enclose-object="'+id+'"]'));
      }
    }else{
      const ids=[...root.querySelectorAll('[data-queue^="tile-"]')].map(b=>Number(b.dataset.queue.slice(5)));
      if(wrong){
        const id=ids.find(n=>!phase.targets.includes(n))??(phase.targets.length>1?phase.targets[0]:undefined);
        if(id===undefined)return "invalid-tile-selection-unavailable";
        click("tile-"+id);
      }else{
        for(const id of read().chosen)if(!phase.targets.includes(id))click("tile-"+id);
        for(const id of phase.targets)if(!read().chosen.includes(id))click("tile-"+id);
      }
    }
    click("check");return "";
  }
  return spec.rows.map((_,i)=>{
    const row={route,position:i+1};
    for(const recovery of [false,true]){
      const label=recovery?"recovery":"independent";
      try{
        const q=QueueData.problem(spec,i);
        LessonRuns.storage.setItem(key,JSON.stringify({[index]:{
          outcomes:Array.from({length:i},()=>[]),marks:[],chosen:[],levels:[],level:0,open:false,error:"",demo:false,
        }}));
        QueueLesson.route(root,index,()=>{},false);
        for(const [n,phase] of q.phases.entries()){
          if(recovery){
            const unavailable=respond(phase,true);
            if(unavailable){row.wrongUnavailable=unavailable;click("hint");}
            else must(read().error&&read().levels.length===n,"invalid answer advanced");
            must(help(),"help not displayed");
            click("more");must(read().level===2,"second hint not tracked");
            click("hint");must(!help(),"hint did not close");
            click("hint");
            row.variantUnavailable="controller-corrects-current-item-before-next";
          }
          respond(phase,false);
          must(read().levels.length===n+1&&!help(),"valid response did not advance: "+JSON.stringify({phase:phase.kind,target:phase.targets,chosen:read().chosen,error:read().error,levels:read().levels}));
        }
        click("next");
        must(read().outcomes.length===i+1&&!help(),"next lost record or kept help");
        if(!i&&read().outcomes[i].some(level=>level>0)&&!recovery)row.independentUnavailable="first-enclosure-has-a-model";
        if(recovery)must(read().outcomes[i].every(level=>level>0),"help not reflected in result");
        row[label]=true;
      }catch(e){row[label]=false;row[label+"Issue"]=e.message;}
    }
    return row;
  });
}
run(routes,stage);
