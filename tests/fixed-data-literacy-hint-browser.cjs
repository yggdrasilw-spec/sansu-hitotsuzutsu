"use strict";
const {run}=require("./fixed-hint-runner.cjs");
const routes=()=>Object.entries({"compare-conditions":CompareConditionsData,"paired-bars":PairedBarsData,
  "cross-classification":CrossClassificationData,"record-context":RecordContextData,
  "case-repair":CaseRepairData,"graph-perspective":GraphPerspectiveData})
  .flatMap(([id,data])=>data.stages.map((_,i)=>id+"/"+(i+1)));
function stage(route){
  const [id,path]=route.split("/"), index=Number(path)-1;
  const [data,lesson,prefix]={
    "compare-conditions":[CompareConditionsData,CompareConditionsLesson,"conditions"],
    "paired-bars":[PairedBarsData,PairedBarsLesson,"paired"],
    "cross-classification":[CrossClassificationData,CrossClassificationLesson,"cross"],
    "record-context":[RecordContextData,RecordContextLesson,"records"],
    "case-repair":[CaseRepairData,CaseRepairLesson,"case-repair"],
    "graph-perspective":[GraphPerspectiveData,GraphPerspectiveLesson,"view"],
  }[id];
  const spec=LessonRuns.order(data.stages[index]), root=document.querySelector("#app"), key="sansu-hitotsuzutsu-"+id+"-v1";
  const read=()=>JSON.parse(LessonRuns.storage.getItem(key)).stages[index];
  const get=idPart=>root.querySelector("#"+prefix+"-"+idPart);
  const help=()=>get("hint")?.getAttribute("aria-expanded")==="true"||read().open&&!read().done;
  const must=(v,m)=>{if(!v)throw Error(m);};
  function click(action){const b=get(action);must(b&&!b.disabled,"blocked "+action);b.click();}
  function put(action,value,event="input"){
    const f=get(action);must(f,"missing entry "+action);
    f.value=String(value);f.dispatchEvent(new Event(event,{bubbles:true}));
  }
  function paired(q,phase,wrong){
    if(phase==="find")for(const [i,p] of q.pair.entries()){
      click("slot-"+i);click("bar-"+p[0]+"-"+((p[1]+Number(wrong&&i===1))%q.series.length));
    }else if(phase==="scale")put("tick",q.tick+Number(wrong));
    else{
      const [a,b]=data.values(q);
      [a,b,Math.abs(a-b)+Number(wrong)].forEach((n,i)=>put("answer-"+i,n));
      click("relation-"+(a===b?"same":a>b?"first":"second"));
    }
  }
  function conditions(q,phase,wrong){
    if(phase==="method")click("metric-"+(wrong?(q.metric==="mean"?"median":"mean"):q.metric));
    else if(phase==="select"){
      const wanted=q.groups.map(g=>g.map(r=>r.condition===0));
      if(wrong)wanted[0][0]=!wanted[0][0];
      wanted.forEach((g,i)=>g.forEach((on,j)=>{if(read().selected[i][j]!==on)click("mark-"+i+"-"+j);}));
    }else if(phase==="calculate")data.observed(q).forEach((n,i)=>put("value-"+i,i===0&&wrong?"999":data.format(n)));
    else{
      const result=data.compare(data.observed(q));
      click("result-"+result);click("revision-"+(result===data.compare(data.initial(q))?"keep":"revise"));
      click("scope-"+(wrong?"all":"observed"));
    }
  }
  function cross(q,phase,wrong){
    if(phase==="plan"){
      const desired=wrong?q.axes.slice(0,1):q.axes;
      for(const n of read().chosen)if(!desired.includes(n))click("axis-"+n);
      for(const n of desired)if(!read().chosen.includes(n))click("axis-"+n);
    }else if(phase==="kind")click("kind-"+Number(wrong));
    else if(phase==="sort")q.records.forEach((record,i)=>{
      const cell=(data.cell(record,read().chosen)+Number(wrong&&i===0))%4;
      if(read().placed[i]!==cell){click("card-"+i);click("put-"+cell);}
    });
    else if(phase==="table")data.matrix(q,read().chosen).forEach((n,i)=>put("count-"+i,n+Number(wrong&&i===0)));
    else data.measures(q).forEach((n,i)=>put("answer-"+i,n+Number(wrong&&i===0)));
  }
  function records(q,phase,wrong){
    const {tally,a,b,gap,relation}=data.read(q);
    if(phase==="criterion")click("axis-"+(wrong?1-q.axis:q.axis));
    else if(phase==="sort")q.records.forEach((record,i)=>{
      const group=(record[q.axis]+Number(wrong&&i===0))%tally.length;
      if(read().placed[i]!==group){click("card-"+i);click("put-"+group);}
    });
    else if(phase==="table")tally.forEach((n,i)=>put("counts-"+i,n+Number(wrong&&i===0)));
    else if(phase==="graph")click("chart-"+(wrong?(q.chartIndex+1)%data.graphs(q).length:q.chartIndex));
    else{
      [a,b,gap+Number(wrong)].forEach((n,i)=>put("answers-"+i,n));
      click("relation-"+relation);
    }
  }
  function plot(q,phase,wrong){
    const axis=q.goals[read().round].axis, {pictures,counts}=data.problem(q,axis);
    if(phase==="axis")click("axis-"+(wrong?(axis+1)%2:axis));
    else if(phase==="sort")pictures.forEach((group,i)=>{
      const target=(group+Number(wrong&&i===0))%3;
      if(read().sorted[i]!==target){
        if(read().sorted[i]!==null)click("undo-"+i);
        click("card-"+i);click("bin-"+target);
      }
    });
    else if(phase==="table")counts.forEach((n,i)=>put("value-"+i,n+Number(wrong&&i===0)));
    else if(phase==="graph")counts.forEach((n,i)=>{
      const wanted=n+Number(wrong&&i===0);
      for(let j=0;j<read().grid[i].length;j++)if(read().grid[i][j]!==(j<wanted))click("dot-"+i+"-"+j);
    });
    else{
      const max=Math.max(...counts), winners=counts.flatMap((n,i)=>n===max?[i]:[]);
      for(let i=0;i<3;i++)if(read().choices.includes(i)!==winners.includes(i))click("claim-"+i);
      put("amount",max+Number(wrong));
    }
  }
  function cases(q,phase,wrong){
    if(phase==="rule"){click(q.ordered!==wrong?"ordered":"unordered");return;}
    if(!wrong){
      const result=data.analyze(q,read().records.map(r=>r.pair));
      const remove=[...result.invalid,...result.duplicate].map(i=>read().records[i].id);
      for(const id of remove)click("drop-"+id);
      for(const value of result.missing){
        const [a,b]=value.split(":");put("first",a,"change");put("second",b,"change");click("add");
      }
    }
  }
  const routes={
    "compare-conditions":[conditions,spec.trial?["select","calculate"]:["method","select","calculate","conclude"]],
    "paired-bars":[paired,["find","scale","read"]],
    "cross-classification":[cross,spec.trial?["sort","table"]:["plan","kind","sort","table","read"]],
    "record-context":[records,spec.trial?["sort","table"]:["criterion","sort","table","graph","read"]],
    "case-repair":[cases,["rule","edit"]],
    "graph-perspective":[plot,["axis","sort","table","graph","claim"]],
  };
  const [respond,phases]=routes[id];
  return spec.rows.map((q,i)=>{
    const row={route,position:i+1};
    for(const recovery of [false,true]){
      const label=recovery?"recovery":"independent";
      try{
        const results=spec.rows.slice(0,i).flatMap(p=>Array.from({length:p.goals?.length??1},()=>({outcome:"independent"})));
        LessonRuns.storage.setItem(key,JSON.stringify({resume:index,stages:{[index]:{item:i,round:0,results,intro:9}}}));
        lesson.route(root,index,()=>{},false);
        for(let round=0;round<(q.goals?.length??1);round++){
          const count=read().results.length;
          for(const phase of phases){
            if(recovery){
              const errors=read().issues.length;
              respond(q,phase,true);if(phase!=="rule")click("check");
              must(read().issues.length===errors+1&&!read().done,"wrong response not tracked: "+phase);
              if(get("hint")){
                click("hint");must(help(),"hint did not open");
                click("hint");must(!help(),"hint did not close");
                click("hint");
              }else row.hintUnavailable="independent-stage-suppresses-optional-hints";
              row.variantUnavailable="controller-corrects-current-item-before-next";
            }
            respond(q,phase,false);if(phase!=="rule")click("check");
            must(!help(),"old help survived correct answer: "+phase);
          }
          const result=read().results[count];
          must(result&&read().done,"valid solution not recorded");
          must(Boolean(result.issues.length)===recovery,"wrong classification of recorded attempts");
          if(!recovery&&result.outcome==="practice")row.independentUnavailable="designated-guided-practice";
          click("next");must(read().complete||!help(),"next carried old help");
        }
        row[label]=true;
      }catch(error){row[label]=false;row[label+"Issue"]=error.message;}
    }
    return row;
  });
}
run(routes,stage);
