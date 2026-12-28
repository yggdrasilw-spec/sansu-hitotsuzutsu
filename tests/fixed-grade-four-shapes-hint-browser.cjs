"use strict";
const {run}=require("./fixed-hint-runner.cjs");
const routes=()=>Object.entries(GradeFourData.courses).flatMap(([u,c])=>c.stages.map((_,i)=>u+"/"+(i+1)));

function stage(route) {
  const [unit,at]=route.split("/"),index=Number(at)-1;
  const spec=GradeFourData.courses[unit].stages[index],host=document.querySelector("#app");
  const key="sansu-hitotsuzutsu-"+unit+"-v1",read=()=>JSON.parse(localStorage.getItem(key))[index];
  const el=id=>document.getElementById("g4-"+id);
  const need=(x,msg)=>{if(!x)throw Error(msg);};
  const click=id=>{const b=el(id);need(b&&!b.disabled,"missing or disabled "+id);b.click();};
  function setup(i) {
    localStorage.setItem(key,JSON.stringify({[index]:{
      results:Array.from({length:i},()=>({original:"independent",retries:[],attempts:[]})),keys:false,retry:0,
      intro:false,attempts:[],answer:null,hint:0,level:0,wrong:false,tool:false,marked:[],done:false,note:"",
    }}));
    GradeFourLesson.route(host,unit,index,()=>{},false);
  }
  function answer(q,wrong) {
    if(q.options){
      const i=q.options.findIndex((_,i)=>Boolean(GradeFourData.issue(q,i))===wrong);
      if(i<0&&wrong)return "every-option-matches";
      click("option-"+i);
    }else{
      const f=el("value");
      const value=wrong?q.answer+1:q.answer;
      f.value=String(value);
      f.dispatchEvent(new Event("input",{bubbles:true}));
    }
    el("check").form.requestSubmit();
    return "";
  }
  return spec.questions.map((q,i)=>{
    const row={route,position:i+1};
    for(const assisted of [false,true]){
      const mode=assisted?"recovery":"independent";
      try{
        setup(i);
        if(assisted){
          row.wrongUnavailable=answer(q,true);
          if(!row.wrongUnavailable)need(read().wrong&&!read().done,"wrong answer did not trigger feedback");
          if(el("hint")){
            if(!read().hint)click("hint");
            while(el("hint-more"))click("hint-more");
            const before=read();
            need(before.hint===4&&el("help").textContent.trim(),"hint sequence failed");
            click("hint");
            const after=read();
            need(!after.hint&&el("help").hidden&&after.answer===before.answer&&after.level===4,"closing changed response or history");
            row.hintLevel=4;
          }else row.hintUnavailable="independent-task-with-no-wrong-option";
        }
        answer(q,false);
        need(read().done&&!read().hint&&!el("help"),"correct answer left optional help visible");
        click("next");
        const state=read();
        if(state.retry>0){
          const retry=spec.retries[state.retry-1][i];
          need(retry&&JSON.stringify(q)!==JSON.stringify(retry),"no distinct retry");
          need(!state.hint,"retry carried hints from first attempt");
          answer(retry,false);
          click("next");
          need(read().results[i].retries.includes("independent"),"retry not credited");
        }else if(assisted)row.variantUnavailable="controller-did-not-require-another-question";
        const obs=read().results[i];
        need(obs?.original===(assisted&&(!row.wrongUnavailable||row.hintLevel)?"supported":"independent"),"unexpected outcome");
        row[mode]=true;
      }catch(e){row[mode]=false;row[mode+"Issue"]=e.message;}
    }
    return row;
  });
}
run(routes,stage).catch(e=>{console.error(e);process.exitCode=1;});
