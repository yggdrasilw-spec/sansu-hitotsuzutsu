"use strict";
const assert=require("node:assert/strict");
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||"playwright");
const {pathToFileURL}=require("node:url");
const {resolve}=require("node:path");
const {writeFileSync}=require("node:fs");
const start=process.env.LESSON_URL||pathToFileURL(resolve(__dirname,"../index.html")).href;

async function visit(page,route,supported){
  await page.evaluate(route=>{location.hash=route;},route);
  await page.waitForFunction(route=>location.hash==="#"+route&&document.querySelector(".g4next-lesson #g4next-prompt"),route);
  return page.evaluate(({route,supported})=>{
    const [unit,position]=route.split("/");
    const stage=GradeFourNextLesson.courses[unit].stages[Number(position)-1];
    const stageKey="sansu-hitotsuzutsu-"+unit+"-v1";
    const read=()=>JSON.parse(localStorage.getItem(stageKey))?.[Number(position)-1];
    const el=name=>document.querySelector("#g4next-"+name);
    const need=(ok,msg)=>{if(!ok)throw Error(route+" "+msg);};
    const act=name=>{need(el(name),"missing "+name);el(name).click();};
    const verify=()=>{need(el("check"),"missing check");el("check").form.requestSubmit();};
    const enter=(step,value)=>{
      if(step.options) act("option-"+value);
      else if(step.kind==="dec-fill"){
        for(const [i,cell] of [...document.querySelectorAll("#g4next-visual [data-paint-cell]")].entries())
          if((i<value)!==(cell.getAttribute("aria-pressed")==="true"))cell.click();
      }else if(step.kind==="g4-plot"){
        document.querySelector('[data-g4-plot="'+value+'"]').dispatchEvent(new MouseEvent("click",{bubbles:true}));
      }else {
        const input=el(step.range?"range":"value");
        need(input,"missing input for "+step.kind);
        input.value=value;
        input.dispatchEvent(new Event("input",{bubbles:true}));
      }
    };
    function wrong(step){
      if(step.options) return step.options.length>1 ? (step.answer+1)%step.options.length : null;
      if(step.fraction) return (step.fraction[0]+step.fraction[1])+"/"+step.fraction[1];
      if(step.range) return [step.range.min??0,step.range.max].find(n=>n!==step.answer);
      if(step.exact) return String(BigInt(String(step.answer).replace(/[ ,]/g,""))+1n);
      return Number(step.answer)===0?1:0;
    }
    function question(seed,askForHelp){
      const q=stage.build(seed);
      if(stage.solo) need(!el("hint"),"optional help appeared before the first mistake");
      for(const [move,step] of q.steps.entries()){
        need(!el("help"),"previous hint remained at seed "+seed+" step "+move);
        if(askForHelp){
          const other=wrong(step);
          need(other!==undefined,"no wrong response for "+step.kind);
          if(other!==null)enter(step,other);
          verify();
          const draft=read();
          need(draft.move===move&&(other===null ? draft.note==="blank" : draft.wrong),
            "incorrect or blank answer was not tracked at "+seed+"/"+move);
          if(!stage.solo || draft.wrong){
            act("hint");
            for(let level=1;level<=4;level++){
              need(el("help")&&read().hint===level,"hint level "+level);
              if(level<4)act("more");
            }
            need(read().move===move&&read().answer===draft.answer,"hint changed the answer or phase");
            act("hint");
            const closed=read();
            need(!el("help")&&closed.used===4,"closing lost evidence or left the hint visible");
          } else need(!el("hint"),"independent stage exposed optional support");
        }
        enter(step,step.fraction?step.fraction.join("/"):step.answer);
        verify();
        const snapshot=read();
        need(snapshot.move===move+1&&!el("help"),"correct answer did not clear support at "+seed+"/"+move);
      }
      act("next");
      return q.steps.length;
    }
    if(!stage.solo){
      for(const _ of stage.build(0).steps)act("trace");
      act("next");
    }
    const counters={route,steps:0,retrySteps:0,count:0,retries:0};
    for(let seed=1;seed<=3;seed++){
      const recovery=supported;
      counters.steps+=question(seed,recovery);
      if(recovery){
        let snapshot=read();
        need(snapshot.mode==="retry"&&snapshot.before.kind==="supported","missing independent retry");
        const retry=seed+3;
        const original=stage.build(seed),different=stage.build(retry);
        need(JSON.stringify(original)!==JSON.stringify(different),"same retry seed content");
        counters.retrySteps+=question(retry,false);
        counters.retries++;
      }
      const result=read().results[seed-1];
      need(result.first.kind===(recovery?"supported":"independent"),"incorrect first-attempt evidence");
      need(!recovery||result.retry.kind==="independent","incorrect retry evidence");
      counters.count++;
    }
    need(read().mode==="end","stage did not complete");
    return counters;
  },{route,supported});
}

(async()=>{
  const browser=await chromium.launch({channel:"chrome"});
  try{
    const first=await browser.newPage();
    const localOnly=r=>start.startsWith("https:")&&new URL(start).origin===new URL(r.request().url()).origin?r.continue():r.abort();
    await first.route(/^https?:/,localOnly);
    await first.goto(start);
    const routes=await first.evaluate(()=>Object.entries(GradeFourNextLesson.courses).flatMap(([id,c])=>c.stages.map((_,i)=>id+"/"+(i+1))));
    await first.close();
    const results=[],failures=[];
    const tasks=routes.filter(r=>!process.env.QA_ROUTES||process.env.QA_ROUTES.split(",").includes(r)).flatMap(route=>[false,true].map(supported=>({route,supported})));
    async function worker(){
      const p=await browser.newPage({viewport:{width:390,height:844}});
      await p.route(/^https?:/,localOnly);
      try {
        await p.goto(start);
        for(let task;(task=tasks.shift());){
          try{
            const [id,position]=task.route.split("/");
            await p.evaluate(id=>new Promise(done=>{
              localStorage.removeItem("sansu-hitotsuzutsu-"+id+"-v1");
              if(location.hash==="#home"){done();return;}
              window.addEventListener("hashchange",done,{once:true});
              location.hash="home";
            }),id);
            const result=await visit(p,task.route,task.supported);
            const reload = position==="1" || !!process.env.QA_ROUTES;
            if(reload) {
              await p.reload();
              await p.locator(".g4next-lesson #g4next-prompt").waitFor();
              const resultCount=await p.evaluate(([id,position])=>JSON.parse(localStorage.getItem("sansu-hitotsuzutsu-"+id+"-v1"))[Number(position)-1].results.length,[id,position]);
              assert.equal(resultCount,result.count);
            }
            results.push({...task,...result,reload});
          }catch(e){failures.push({...task,error:e.message});}
        }
      }finally{await p.close();}
    }
    await Promise.all(Array.from({length:Number(process.env.QA_WORKERS||4)},worker));
    if(process.argv[2])writeFileSync(process.argv[2],JSON.stringify({results,failures},null,2)+"\n");
    console.log(JSON.stringify({passes:results.length,questions:results.reduce((n,r)=>n+r.count,0),
      recoveryQuestions:results.reduce((n,r)=>n+r.retries,0),reloads:results.filter(r=>r.reload).length,failures},null,2));
    assert.deepEqual(failures,[]);
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
