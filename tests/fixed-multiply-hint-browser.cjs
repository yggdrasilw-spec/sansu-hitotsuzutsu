"use strict";
const {run}=require("./fixed-hint-runner.cjs");
const routes=()=>MultiplyData.stages.map((_,i)=>"multiply/"+(i+1));
function stage(route){
  const index=Number(route.split("/")[1])-1, spec=MultiplyData.stages[index];
  const root=document.querySelector("#app");
  const key="sansu-hitotsuzutsu-multiply-v1";
  const read=()=>JSON.parse(LessonRuns.storage.getItem(key))[index];
  const el=id=>root.querySelector("#mul-"+id);
  const must=(v,m)=>{if(!v)throw Error(m);};
  function click(id){
    const b=el(id);must(b&&b.getAttribute("aria-disabled")!=="true","blocked "+id);b.click();
  }
  function board(p){
    if(p.kind==="build"){
      for(let i=0;i<p.a;i++)click("size-more");
      for(let i=0;i<p.b;i++)click("count-more");
    }else if(p.kind==="read")click("row-0");
    else if(["grow","swap","tens"].includes(p.kind))click("change");
    else if(["rows","cols"].includes(p.kind))click("split-"+p.cut);
    else if(p.kind==="tenfold"){click("digit-ten");click("digit-one");}
    click("check");
    must(read().mode==="answer"&&!el("help"),"valid board did not advance without old help");
  }
  function respond(p,wrong){
    for(const [i,[,answer]] of MultiplyData.fields(p).entries()){
      const field=el("value-"+i);
      must(field,"answer field absent");
      field.value=String(answer+Number(wrong&&i===0));
      field.dispatchEvent(new Event("input",{bubbles:true}));
    }
    click("check");
  }
  return spec.rows.map((p,i)=>{
    const row={route,position:i+1};
    for(const recovery of [false,true]){
      const label=recovery?"recovery":"independent";
      try{
        LessonRuns.storage.setItem(key,JSON.stringify({[index]:{
          results:Array(i).fill(0),keys:false,mode:"board",model:{size:0,count:0,mark:null,split:null,changed:false,ten:false,one:false},
          values:[],hint:0,level:0,open:false,issue:"",
        }}));
        MultiplyLesson.route(root,index,()=>{},false);
        if(!spec.solo)board(p);
        if(recovery){
          respond(p,true);
          must(read().mode!=="done"&&read().level>0&&el("status").textContent.trim(),"wrong answer not recorded");
          if(el("hint")){
            click("hint");must(el("help"),"hint did not open");
            click("more");must(read().hint===2,"second hint not tracked");
            click("hint");must(!el("help"),"hint did not close");
            click("hint");
          }else row.hintUnavailable="independent-stage-suppresses-optional-hints";
          row.variantUnavailable="controller-corrects-current-item-before-next";
        }
        respond(p,false);
        must(read().mode==="done"&&!el("help"),"correct answer did not clear help");
        click("next");must(read().results.length===i+1&&!el("help"),"next lost result or retained help");
        must((read().results[i]>0)===recovery,"unexpected support record");
        row[label]=true;
      }catch(e){row[label]=false;row[label+"Issue"]=e.message;}
    }
    return row;
  });
}
run(routes,stage);
