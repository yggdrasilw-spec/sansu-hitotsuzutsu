"use strict";
const {run}=require("./fixed-hint-runner.cjs");
const routes=()=>GroupData.stages.map((_,i)=>"group/"+(i+1));
function stage(route){
  const index=Number(route.split("/")[1])-1, spec=LessonRuns.order(GroupData.stages[index]), kind=spec.kind;
  const key="sansu-hitotsuzutsu-group-v1", root=document.querySelector("#app");
  const read=()=>JSON.parse(LessonRuns.storage.getItem(key))[index];
  const get=id=>root.querySelector("#group-"+id);
  const help=()=>get("help")&&!get("help").hidden;
  const must=(v,m)=>{if(!v)throw Error(m);};
  function click(id){const b=get(id);must(b&&!b.disabled,"blocked "+id);b.click();}
  function enclose(i){
    const pad=get("enclosure-pad"), r=root.querySelector('[data-enclose-object="'+i+'"]').getBoundingClientRect();
    const x=r.left+r.width/2,y=r.top+r.height/2;
    // Exercise the production geometry with delivered pointer events. Capture itself needs hardware.
    pad.setPointerCapture=()=>{};
    const point=(type,clientX,clientY)=>pad.dispatchEvent(new PointerEvent(type,{
      pointerId:1,button:0,isPrimary:true,pointerType:"mouse",clientX,clientY,cancelable:true,
    }));
    point("pointerdown",x-12,y-12);point("pointermove",x+12,y-12);
    point("pointermove",x+12,y+12);point("pointermove",x-12,y+12);point("pointerup",x-12,y-12);
  }
  function numerical(q,phase,wrong){
    const expected=GroupData.answer(kind,q,phase);
    if(kind==="compare")click("relation-"+[1,0,-1].indexOf(wrong?(expected===0?1:0):expected));
    else {
      const field=get("number-input");field.value=String(expected+Number(wrong));
      field.dispatchEvent(new Event("input",{bubbles:true}));
    }
  }
  function respond(q,i,phase,wrong){
    if(phase||kind==="order")numerical(q,phase,wrong);
    else if(kind==="count"){
      if(q===0&&wrong)return false;
      if(!wrong)for(let n=read().selected.length;n<q;n++)click("pick-"+n);
    }else if(kind==="parts"){
      for(let n=read().selected.length;n<q[1]-Number(wrong);n++)enclose(n);
    }else if(kind==="sort"){
      if(!wrong)for(let n=0;n<q.length;n++){click("pick-"+n);click("bin-"+q[n]);}
    }else if(!wrong){
      const count=kind==="mark"?q:Math.min(q[0],q[1]);
      for(let n=0;n<count;n++){click("left-"+n);if(kind!=="mark"||i===0)click("right-"+n);}
    }
    click("check");
    return true;
  }
  return spec.rows.map((q,i)=>{
    const row={route,position:i+1};
    for(const recovery of [false,true]){
      const mode=recovery?"recovery":"independent";
      try{
        const count=GroupData.phases(kind);
        LessonRuns.storage.setItem(key,JSON.stringify({[index]:{
          outcomes:Array.from({length:i},()=>Array(count).fill(0)),phase:0,levels:[],level:0,open:false,
          issue:"",demo:0,pending:null,pairs:[],bins:[],selected:[],value:null,digits:"",
        }}));
        GroupLesson.route(root,index,()=>{},false);
        for(let phase=0;phase<count;phase++){
          if(recovery){
            if(respond(q,i,phase,true)){
              must(read().open&&read().issue&&read().phase===phase,"incorrect input bypassed feedback");
              click("more");must(read().level===2&&help(),"second hint not shown");
              click("hint");must(!help()&&!read().open,"hint failed to close");
              click("hint");
            }else row.wrongUnavailable="empty-plate-has-no-object-to-mark";
            row.variantUnavailable="controller-corrects-current-item-before-next";
          }
          respond(q,i,phase,false);
          must(read().phase===phase+1&&!help(),"correct response stayed on old phase or displayed old hint");
        }
        click("next");
        must(read().outcomes.length===i+1&&!help(),"next lost record or kept old hint");
        if(!i)row.independentUnavailable="first-operation-is-guided-practice";
        if(!recovery)must(read().outcomes[i].slice(i?0:1).every(level=>level===0),"wrong support classification");
        row[mode]=true;
      }catch(error){row[mode]=false;row[mode+"Issue"]=error.message;}
    }
    return row;
  });
}
run(routes,stage);
