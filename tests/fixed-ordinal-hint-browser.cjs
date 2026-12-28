"use strict";
const {run}=require("./fixed-hint-runner.cjs");
const routes=()=>OrdinalData.stages.map((_,i)=>"ordinal/"+(i+1));
function stage(route){
  const index=Number(route.split("/")[1])-1, spec=OrdinalData.stages[index];
  const key="sansu-hitotsuzutsu-ordinal-v1", root=document.querySelector("#app");
  const read=()=>JSON.parse(LessonRuns.storage.getItem(key))[index];
  const get=id=>root.querySelector("#ordinal-"+id);
  const must=(v,m)=>{if(!v)throw Error(m);};
  const help=()=>Boolean(get('help')&&!get('help').hidden);
  function click(id){const b=get(id);must(b&&!b.disabled,"blocked "+id);b.click();}
  function draw(q,rank) {
    const pad=get("enclosure");
    const ids=Array.from({length:rank},(_,i)=>OrdinalData.fromStart(q,i));
    const targets=ids.map(id=>root.querySelector('[data-enclose-object="'+id+'"]').getBoundingClientRect());
    const x=targets.map(r=>r.left+r.width/2),y=targets.map(r=>r.top+r.height/2);
    const left=Math.min(...x)-13,right=Math.max(...x)+13,top=Math.min(...y)-13,bottom=Math.max(...y)+13;
    // Synthetic pointer dispatch has no active hardware pointer to capture.
    pad.setPointerCapture=()=>{};
    const point=(type,clientX,clientY)=>pad.dispatchEvent(new PointerEvent(type,{
      pointerId:1,button:0,isPrimary:true,pointerType:"mouse",clientX,clientY,cancelable:true,
    }));
    point("pointerdown",left,top);point("pointermove",right,top);
    point("pointermove",right,bottom);point("pointermove",left,bottom);
    point("pointerup",left,top);
  }
  function respond(q,phase,part,wrong){
    const rank=wrong?q.rank===1?2:q.rank-1:q.rank;
    if(phase==="start")click("start-"+OrdinalData.fromStart(q,wrong?q.pieces.length-1:0));
    else if(phase==="point")click("piece-"+OrdinalData.fromStart(q,rank-1));
    else if(phase==="mode")click((part>=3)!==wrong?"range":"point");
    else if(phase==="range"){draw(q,rank);must(read().drawn?.length===rank,"closed outline did not select intended range");}
    else{
      const field=get("number");field.value=String(rank);
      field.dispatchEvent(new Event("input",{bubbles:true}));
    }
    click("check");
  }
  return spec.rows.map((q,i)=>{
    const row={route,position:i+1};
    for(const recovery of [false,true]){
      const mode=recovery?"recovery":"independent";
      try{
        LessonRuns.storage.setItem(key,JSON.stringify({[index]:{outcomes:Array.from({length:i},()=>Array(spec.phases.length).fill(0)),
          levels:[],response:null,level:0,open:false,issue:"",demo:0}}));
        OrdinalLesson.route(root,index,()=>{},false);
        for(const [part,phase] of spec.phases.entries()){
          if(recovery){
            respond(q,phase,part,true);
            must(read().issue&&read().levels.length===part,"incorrect response advanced");
            if(phase==="range")click("undo");
            else if(phase!=="mode"&&phase!=="read"){
              const wrong=phase==="start"?OrdinalData.fromStart(q,q.pieces.length-1):OrdinalData.fromStart(q,(q.rank===1?2:q.rank-1)-1);
              click((phase==="start"?"start-":"piece-")+wrong);
            }
            click("hint");must(read().open&&help(),"hint did not open");
            click("more");must(read().level===2,"second hint not tracked");
            click("hint");must(!read().open&&!help(),"hint did not close");
            click("hint");
            row.variantUnavailable="controller-corrects-current-item-before-next";
          }
          respond(q,phase,part,false);
          must(read().levels.length===part+1&&!help(),"correct response did not clear help");
        }
        click("next");must(read().outcomes.length===i+1&&!help(),"next carried old help or lost record");
        must(read().outcomes[i].every(level=>recovery?level>0:level===0),"wrong support classification");
        row[mode]=true;
      }catch(error){row[mode]=false;row[mode+"Issue"]=error.message;}
    }
    return row;
  });
}
run(routes,stage);
