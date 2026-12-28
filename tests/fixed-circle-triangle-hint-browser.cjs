"use strict";
const {run}=require("./fixed-hint-runner.cjs");
const routes=()=>["circle","triangle"].flatMap((id,i)=>(i?TriangleData:CircleData).stages.map((_,j)=>id+"/"+(j+1)));
function stage(route){
  const [id,path]=route.split("/"),index=Number(path)-1,tri=id==="triangle";
  const lesson=tri?TriangleLesson:CircleLesson, spec=(tri?TriangleData:CircleData).stages[index];
  const prefix=tri?"tri":"circle", root=document.querySelector("#app"), key="sansu-hitotsuzutsu-"+id+"-v1";
  const read=()=>JSON.parse(LessonRuns.storage.getItem(key))[index];
  const get=id=>root.querySelector("#"+prefix+"-"+id);
  const must=(v,m)=>{if(!v)throw Error(m);};
  function click(id){const b=get(id);must(b&&!b.disabled,"blocked "+id);b.click();}
  function triangle(p,wrong){
    const answer=TriangleData.answer(p);
    if(Array.isArray(answer)){
      if(read().marks.length)click("undo");
      const marks=[0,1,2];
      const other=marks.find(i=>!answer.includes(i));
      const target=wrong?(other===undefined?answer.slice(0,-1):[other]):answer;
      for(const i of target)click("mark-"+i);
    }else if(p.kind==="draw"){
      const n=wrong?(answer+1)%p.points.length:answer;
      click("mark-"+n);
    }else if(wrong){
      const b=[...root.querySelectorAll('button[id^="tri-choice-"]')].find(b=>b.id!=="tri-choice-"+answer);
      must(b,"missing alternative answer");b.click();
    }else click("choice-"+answer);
  }
  function circle(p,wrong){
    if(p.kind==="length"){
      const field=get("value");
      field.value=String(p.correct+Number(wrong));
      field.dispatchEvent(new Event("input",{bubbles:true}));
      return;
    }
    const candidate=(p.correct+Number(wrong))%CircleData.choices(p).length;
    click("choose-"+candidate);
    if(p.kind==="compass")for(let i=0;i<24;i++)click("advance");
  }
  return spec.rows.map((p,i)=>{
    const row={route,position:i+1};
    for(const recovery of [false,true]){
      const label=recovery?"recovery":"independent";
      try{
        LessonRuns.storage.setItem(key,JSON.stringify({[index]:{
          results:Array(i).fill(0),keyboard:false,marks:[],choice:null,text:"",hint:0,level:0,issue:"",done:false,
          overlap:false,turn:tri?38:null,arcs:[],trail:[],split:false,section:null,
        }}));
        lesson.route(root,index,()=>{},false);
        const respond=tri?triangle:circle;
        if(recovery){
          respond(p,true);click("check");must(read().issue&&!read().done,"wrong input not tracked");
          if(get("hint")){
            click("hint");must(get("help"),"hint did not open");
            click("more");must(read().hint===2,"second hint not tracked");
            click("hint");must(!get("help"),"hint did not close");
            click("hint");
          }else row.hintUnavailable="independent-stage-suppresses-optional-hints";
          row.variantUnavailable="controller-corrects-current-item-before-next";
        }
        if(tri&&p.kind==="draw"&&read().choice!==null)click("undo");
        respond(p,false);click("check");
        must(read().done&&!get("help"),"valid result did not clear help");
        click("next");must(read().results.length===i+1&&!get("help"),"next lost record or retained help");
        must((read().results[i]>0)===recovery,"support record did not match operation");
        row[label]=true;
      }catch(error){row[label]=false;row[label+"Issue"]=error.message;}
    }
    return row;
  });
}
run(routes,stage);
