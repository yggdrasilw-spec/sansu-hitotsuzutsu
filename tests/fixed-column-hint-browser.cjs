"use strict";
const {run}=require("./fixed-hint-runner.cjs");
const routes=()=>ColumnArithmetic.stages.map((_,i)=>"column/"+(i+1));

function stage(route) {
  const index=Number(route.split("/")[1])-1;
  const spec=ColumnArithmetic.stages[index];
  const host=document.querySelector("#app"), key="sansu-hitotsuzutsu-column-v1";
  const read=()=>JSON.parse(localStorage.getItem(key))[spec.id];
  const el=name=>document.getElementById("column-"+name);
  const need=(ok,msg)=>{if(!ok)throw Error(msg);};
  function click(name){
    const b=el(name);need(b&&!b.disabled,"missing or disabled "+name);b.click();
  }
  function send(q,wrong){
    if(q.type==="choice"){
      const i=q.options.findIndex(value=>(value!==q.answer)===wrong);
      need(i>=0,"answer choice unavailable");
      click("choice-"+i);
    }else{
      const field=el("value");
      field.value=String(wrong?q.answer+1:q.answer);
      field.dispatchEvent(new Event("input",{bubbles:true}));
    }
    el("form").requestSubmit();
  }
  function work(q,tryWrong){
    const w=q.work,from=w.from,to=w.kind==='place'?2:w.to;
    if(w.kind==="place")click("work-first");
    else {
      for(let tile=0;tile<w.model.before[from]-w.model.after[from];tile++){
        const b=host.querySelector('[data-column-action=work-tile][data-place="'+from+'"][data-tile="'+tile+'"]');
        need(b,"exchange token unavailable");
        b.click();
      }
    }
    if(tryWrong){
      const revision=[0,1,2].find(i=>i!==to&&el("work-to-"+i)&&!el("work-to-"+i).disabled);
      if(revision===undefined)return "invalid-place-is-unselectable";
      click("work-to-"+revision);
      need(!read().verified&&!read().work.done&&read().retry,"wrong transfer did not offer corrective feedback");
      return "";
    }
    click("work-to-"+to);
    need(read().work.done,"valid transfer did not complete");
    if(q.writing==="borrow")click("cancel");
    return "";
  }
  function hints(q) {
    const before=read();
    click("hint");
    need(el("hint-text"),"hint not opened");
    for(let i=0;i<(q.work&&!before.work.done?4:1);i++)click("hint");
    const closed=read();
    need(!el("hint-text")&&closed.used,"closing hint lost evidence or display");
    need(closed.value===before.value&&closed.phase===before.phase&&
      JSON.stringify(closed.work.tiles)===JSON.stringify(before.work.tiles),"hint changed working response");
    return true;
  }
  const evidence=Array.from({length:spec.count},(_,i)=>({route,position:i+1}));
  for(const supported of [false,true]){
    history.replaceState(null,"",location.pathname+"#"+route);
    ColumnLesson.route(host,index,()=>{},false,false);
    if(supported){
      const restart=document.createElement("button");
      restart.dataset.columnAction="restart";
      host.append(restart);
      ColumnLesson.onClick({target:restart});
      restart.remove();
    }
    for(let steps=0;el("example-next")&&steps<8;steps++)click("example-next");
    for(let i=0;i<spec.count;i++){
      const record=evidence[i];
      try{
        const p=ColumnArithmetic.problem(spec.id,i);
        for(const q of p.phases){
          need(!el("hint-text"),"previous phase left hint open");
          if(q.work){
            if(supported){
              const unavailable=work(q,true);
              if(unavailable)record.wrongUnavailable=unavailable;
              hints(q);
              // The attempted placement retains selected tokens. Re-select only when needed.
              const w=q.work;
              click("work-to-"+(w.kind==="place"?2:w.to));
              need(read().work.done,"corrected transfer did not complete");
              if(q.writing==="borrow")click("cancel");
            }else work(q,false);
          }
          if(q.work?.kind!=="place"){
            if(supported){
              send(q,true);
              need(!read().verified&&read().retry,"incorrect arithmetic was not tracked");
              hints(q);
              click("hint");
            }
            send(q,false);
          }
          need(read().verified,"correct response was not verified");
          need(!el("hint-text"),"optional hint stayed visible after a correct response");
          click("next");
        }
        const outcome=read().outcomes[i];
        need(supported?outcome==="support":outcome==="solo"||outcome==="support","wrong saved observation");
        if(!supported&&outcome==="support")record.independentUnavailable="built-in-phase-model";
        if(supported)record.variantUnavailable="controller-rechecks-current-question";
        record[supported?"recovery":"independent"]=true;
      }catch(e){
        record[supported?"recoveryIssue":"independentIssue"]=e.message;
        break;
      }
    }
  }
  return evidence;
}
run(routes,stage).catch(e=>{console.error(e);process.exitCode=1;});
