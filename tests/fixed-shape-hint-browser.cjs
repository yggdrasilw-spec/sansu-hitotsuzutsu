"use strict";
const {run}=require("./fixed-hint-runner.cjs");
const routes=()=>ShapeData.stages.map((_,i)=>"shape/"+(i+1));
function stage(route){
  const index=Number(route.split("/")[1])-1, spec=ShapeData.stages[index];
  const key="sansu-hitotsuzutsu-shape-v1", root=document.querySelector("#app");
  const read=()=>JSON.parse(LessonRuns.storage.getItem(key))[index];
  const get=id=>root.querySelector("#shape-"+id);
  const help=()=>get("help")&&!get("help").hidden;
  const must=(v,m)=>{if(!v)throw Error(m);};
  function click(id){const b=get(id);must(b&&!b.disabled,"blocked "+id);b.click();}
  function respond(q,part,wrong){
    if(part===1)click("count-"+(q.row.length+(get("count-"+(q.row.length-1))?-Number(wrong):Number(wrong))));
    else if(q.kind==="take"){
      if(!wrong)for(let i=0;i<q.row.length;i++)click("take-"+i);
    }else if(["turn","build"].includes(q.kind)){
      if(!wrong)for(const [cell,turn] of q.row){
        while(read().turn!==turn)click("rotate");
        click("put-"+cell);
      }
    }else if(!wrong)for(const [a,b] of q.row){click("dot-"+a);click("dot-"+b);}
    click("check");
  }
  return spec.rows.map((_,i)=>{
    const q=ShapeData.problem(spec,i), row={route,position:i+1};
    for(const recovery of [false,true]){
      const mode=recovery?"recovery":"independent";
      try{
        LessonRuns.storage.setItem(key,JSON.stringify({[index]:{
          outcomes:Array.from({length:i},()=>[]),phase:0,levels:[],level:0,open:false,demo:false,error:"",issue:"",
          tray:[],pieces:[],turn:0,edges:[],start:null,count:null,
        }}));
        ShapeLesson.route(root,index,()=>{},false);
        const parts=["take","sticks"].includes(q.kind)?2:1;
        for(let part=0;part<parts;part++){
          if(recovery){
            respond(q,part,true);
            must(read().error&&read().phase===part,"incorrect activity advanced");
            if(!help())click("hint");
            must(help(),"hint did not open");
            click("more");must(read().level===2,"second hint did not display");
            click("hint");must(!help(),"hint did not close");
            click("hint");
            row.variantUnavailable="controller-corrects-current-item-before-next";
          }
          respond(q,part,false);
          must(read().phase===part+1&&!help(),"old help survived valid activity");
        }
        click("next");const result=read().outcomes[i];
        must(result&&!help(),"next lost record or carried help");
        if(!i&&!recovery)row.independentUnavailable="first-operation-has-a-model";
        if(recovery)must(result.every(level=>level>0),"support not retained");
        row[mode]=true;
      }catch(error){row[mode]=false;row[mode+"Issue"]=error.message;}
    }
    return row;
  });
}
run(routes,stage);
