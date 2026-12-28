"use strict";
const {run}=require("./fixed-hint-runner.cjs");
const routes=()=>[G2ActivitiesData,G5TreatmentData].flatMap(data=>
  Object.entries(data.units).flatMap(([id,unit])=>unit.stages.map((_,i)=>id+"/"+(i+1))));
function stage(route){
  const [id,path]=route.split("/"), index=Number(path)-1;
  const elementary=Object.hasOwn(G2ActivitiesData.units,id);
  const data=elementary?G2ActivitiesData:G5TreatmentData;
  const lesson=elementary?G2ActivitiesLesson:G5TreatmentLesson;
  const code=elementary?"g2a":"g5t", unit=data.units[id], spec=unit.stages[index], op=unit.operation;
  const root=document.querySelector("#app"), key="sansu-hitotsuzutsu-"+id+"-v1";
  const read=()=>JSON.parse(LessonRuns.storage.getItem(key)).stages[index];
  const get=name=>root.querySelector("#"+code+"-"+name);
  const open=()=>elementary?read().open:read().hintOpen;
  const must=(v,m)=>{if(!v)throw Error(m);};
  function click(name){const b=get(name);must(b&&!b.disabled,"blocked "+name);b.click();}
  function submit(){get("check").click();}
  function tiles(q,placed){
    const first=data.firstEmpty(q,placed);
    if(!first)return [];
    for(const turned of q.square?[false]:[false,true]){
      const placement=[...first,turned];
      if(data.issue(q,placed,placement))continue;
      const rest=tiles(q,[...placed,placement]);
      if(rest)return [placement,...rest];
    }
    return null;
  }
  function solve(q,i,wrong){
    if(op){
      const button=op==="jumps"?"jump":"ten";
      if(wrong){
        const value=op==="jumps"?data.jumpEnd(q,1):data.nearestTen(q.addends[0]);
        const choices=[...root.querySelectorAll('[data-g2a^="'+button+'-"]')];
        const bad=choices.find(b=>b.dataset.g2a!==button+"-"+value);
        if(!bad)return "guided-controls-only-offer-the-modeled-choice";
        bad.click();return "";
      }
      if(op==="jumps"){
        for(let n=1;n<=q.count;n++)click("jump-"+data.jumpEnd(q,n));
      }else{
        const values=q.addends.map(data.nearestTen);
        for(const n of values)click("ten-"+n);
        click("sum-"+(values[0]+values[1]));
      }
    }else if(elementary&&id==="g2-tiling"){
      if(wrong){click("check");return "";}
      for(const [x,y,turned] of tiles(q,read().placed)){
        click("cell-"+x+"-"+y);
        if(Boolean(read().turned)!==turned)click("turn");
        click("put");
      }
      click("check");
    }else if(elementary){
      const candidates=[];
      for(let a=1;a<=9;a++)for(let b=a;b<=9;b++)if(a*b===q.total)candidates.push([a,b]);
      for(const [a,b] of wrong?[[1,1]]:candidates.slice(0,2)){
        click("number-"+a);click("number-"+b);click("add");
      }
    }else if(q.pockets){
      for(const [n,p] of q.pockets.entries()){
        if(read().placed.includes(n))continue;
        click("pin-"+n);
        if(read().angle!==p.angle)click("turn");
        click("put");
      }
      click("corner-"+((q.kind==="rectangle")!==wrong?"yes":"no"));
      submit();
    }else{
      const set=(name,value)=>{
        const field=get(name);must(field,"entry unavailable");
        field.value=String(value);
        field.dispatchEvent(new Event("input",{bubbles:true}));
      };
      if(q.kind==="percent")set("percent",wrong?Number(data.asPercent(q.milli))+1:data.asPercent(q.milli));
      else for(const [n,v] of data.digits(q.milli).entries())set(n,wrong&&n===0?(v+1)%10:v);
      submit();
    }
    return "";
  }
  return spec.rows.map((q,i)=>{
    const row={route,position:i+1};
    for(const recovery of [false,true]){
      const label=recovery?"recovery":"independent";
      try{
        const results=Array.from({length:i},()=>({outcome:"independent",issues:[]}));
        LessonRuns.storage.setItem(key,JSON.stringify({resume:index,stages:{[index]:{item:i,results,intro:2}}}));
        lesson.route(root,id,index,()=>{},false);
        if(recovery){
          const unavailable=solve(q,i,true);
          if(unavailable)row.wrongUnavailable=unavailable;
          else must(!read().done&&read().issues.length===1,"wrong response not tracked");
          if(get("hint")){
            click("hint");must(open()&&get("hint").getAttribute("aria-expanded")==="true","help did not open");
            click("hint");must(!open()&&get("hint").getAttribute("aria-expanded")==="false","help did not close");
            click("hint");
          }else row.hintUnavailable="independent-item-suppresses-optional-hints";
          row.variantUnavailable="controller-corrects-current-item-before-next";
        }
        solve(q,i,false);
        must(read().done&&read().results.length===i+1&&!get("hint")&&!root.querySelector("#g5t-hint-text"),"old help persisted or correct response lost");
        const result=read().results[i];
        if(!recovery){
          must(!result.hint&&!result.issues.length,"unassisted answer recorded as helped");
          if(result.outcome==="practice")row.independentUnavailable="designated-guided-practice";
        }
        click("next");must(read().complete||!open(),"next inherited open help");
        row[label]=true;
      }catch(error){row[label]=false;row[label+"Issue"]=error.message;}
    }
    return row;
  });
}
run(routes,stage);
