"use strict";
const {run}=require("./fixed-hint-runner.cjs");
const routes=()=>["diagram","graph"].flatMap((id,i)=>(i?GraphData:DiagramData).stages.map((_,j)=>id+"/"+(j+1)));
function stage(route){
  const [id,step]=route.split("/"), index=Number(step)-1, graph=id==="graph";
  const data=graph?GraphData:DiagramData, lesson=graph?GraphLesson:DiagramLesson, spec=data.stages[index];
  const key="sansu-hitotsuzutsu-"+id+"-v1", root=document.querySelector("#app");
  const read=()=>JSON.parse(LessonRuns.storage.getItem(key)).stages[index];
  const get=idPart=>root.querySelector("#"+id+"-"+idPart);
  const help=()=>Boolean(get("support")&&!get("support").hidden);
  const must=(v,m)=>{if(!v)throw Error(m);};
  function click(idPart){const button=get(idPart);must(button&&!button.disabled,"blocked "+idPart);button.click();}
  function put(idPart,value){
    const field=get(idPart);must(field,"missing entry "+idPart);
    field.value=String(value);field.dispatchEvent(new Event("input",{bubbles:true}));
  }
  function diagram(q,phase,wrong){
    if(phase===0)click("whole-"+((q.whole+Number(wrong))%3));
    else if(phase===1){
      for(let i=0;i<3;i++)if(read().slots[i]!==null)click("slot-"+i);
      const order=wrong?[q.slots[1],q.slots[0],q.slots[2]]:q.slots;
      for(const [i,card] of order.entries()){click("card-"+card);click("slot-"+i);}
    }else if(phase===2)click("equation-"+((q.options.indexOf(q.equation)+Number(wrong))%q.options.length));
    else put("number",q.answer+Number(wrong));
  }
  function plot(q,phase,wrong){
    if(phase==="sort"){
      for(const [i,group] of q.pictures.entries()){
        const target=(group+Number(wrong&&i===0))%3;
        const actual=read().sorted[i];
        if(actual===target)continue;
        if(actual!==null)click("undo-"+i);
        click("picture-"+i);click("bin-"+target);
      }
    }else if(phase==="tally"&&index===1){
      for(const [i,k] of q.pictures.entries()){
        if(wrong&&i===q.pictures.length-1)continue;
        if(read().marks[i])continue;
        if(read().pendingTally!==i)click("picture-"+i);
        click("plus-"+k);
      }
    }else if(phase==="tally"){
      for(const [i] of q.pictures.entries())if(!read().marks[i])click("picture-"+i);
      for(const [i,n] of q.counts.entries()){
        const target=wrong&&i===0?(n<12?n+1:n-1):n;
        for(let j=read().tallies[i];j<target;j++)click("plus-"+i);
        for(let j=read().tallies[i];j>target;j--)click("minus-"+i);
      }
    }else if(phase==="table"||phase==="readTable"){
      for(const [i,n] of q.counts.entries())put("number-"+i,n+Number(wrong&&i===0));
    }else if(phase==="graph"){
      for(const [i,n] of q.counts.entries()){
        const target=wrong&&i===0?(n<data.height?n+1:n-1):n;
        for(let j=0;j<Math.max(target,read().grid[i].length);j++)
          if(Boolean(read().grid[i][j])!==(j<target))click("cell-"+i+"-"+j);
      }
    }else if(phase==="compare")click("choice-"+((["more","equal","less"].indexOf(q.relation)+Number(wrong))%3));
    else if(phase==="expression")click("choice-"+Number(q.total===wrong));
    else put("answer",q.amount+Number(wrong));
  }
  const rows=spec.rows.map((_,i)=>({route,position:i+1}));
  lesson.route(root,index,()=>{},false,false);
  for(const recovery of [false,true]){
    const mode=recovery?"recovery":"independent";
    if(recovery){if(graph)click("restart");else root.querySelector("[data-diagram=restart]").click();}
    if(!recovery)for(let i=0;get("intro-next")&&i<4;i++)click("intro-next");
    for(const [i,row] of rows.entries()){
      try{
        const q=data.problem(spec,i), phases=graph?spec.phases:[0,1,2,3];
        const operate=graph?plot:diagram;
        for(const [n,phase] of phases.entries()){
          if(recovery){
            operate(q,phase,true);click("check");
            must(read().checks.length===n&&help(),"wrong input advanced or failed to offer support");
            click("more");must(read().level===2&&help(),"second hint was not shown");
            click("hint");must(!help()&&!read().open,"close did not hide help");
            click("hint");
            row.variantUnavailable="controller-corrects-current-item-before-next";
          }
          operate(q,phase,false);click("check");
          must(read().checks.length===n+1&&!help()&&!read().open,"valid answer not recorded or help survived");
        }
        click("next");
        const record=read().outcomes[i];
        must(record&&record.checks.every(check=>check.result===(recovery||graph&&i===0&&(index===0||index===1&&check.phase==="tally"||index===5&&check.phase==="readTable")?"support":"solo"))&&!help(),
          "outcome lost or support classification incorrect");
        row[mode]=true;
      }catch(error){row[mode]=false;row[mode+"Issue"]=error.message;break;}
    }
    if(!rows.every(row=>row[mode]))break;
  }
  return rows;
}
run(routes,stage);
