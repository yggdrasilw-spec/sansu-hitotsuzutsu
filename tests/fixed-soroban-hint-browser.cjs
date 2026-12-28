"use strict";
const {run}=require("./fixed-hint-runner.cjs");
const routes=()=>Object.entries(SorobanData.units).flatMap(([unit,c])=>c.steps.map((_,i)=>unit+"/"+(i+1)));
function stage(route){
  const [unit,at]=route.split("/"),index=Number(at)-1;
  const spec=SorobanData.units[unit].steps[index],host=document.querySelector("#app");
  const key="sansu-hitotsuzutsu-"+unit+"-v1",read=()=>JSON.parse(localStorage.getItem(key)).stages[index];
  const el=id=>document.getElementById("sb-"+id);
  const ok=(test,msg)=>{if(!test)throw Error(msg);};
  const click=id=>{const b=el(id);ok(b&&!b.disabled,"missing or disabled "+id);b.click();};
  function path(digit,target){
    const queue=[[digit,[]]],seen=new Set([digit]);
    for(let i=0;i<queue.length;i++){
      const [current,actions]=queue[i];
      if(current===target)return actions;
      for(const bead of [1,2,3,4,5]){
        const next=SorobanData.move(current,bead);
        if(!seen.has(next)){seen.add(next);queue.push([next,[...actions,bead]]);}
      }
    }
    throw Error("bead digit unreachable");
  }
  function setup(i){
    localStorage.setItem(key,JSON.stringify({stages:{[index]:{index:i,results:{}}}}));
    SorobanLesson.route(host,unit,index,()=>{},false);
  }
  return spec.questions.map((q,i)=>{
    const row={route,position:i+1};
    for(const assisted of [false,true]){
      const mode=assisted?"recovery":"independent";
      try{
        setup(i);
        const goals=spec.independent?[q.answer]:q.steps.map(s=>s.after);
        for(const [step,goal] of goals.entries()){
          if(assisted){
            const [rod,bead]=read().rods.flatMap((d,rod)=>[1,2,3,4,5].map(bead=>[rod,bead]))
              .find(([rod,bead])=>SorobanData.valueOf(read().rods.map((d,j)=>j===rod?SorobanData.move(d,bead):d))!==goal);
            click("bead-"+rod+"-"+bead);
            click("check");
            ok(read().checkpoint===step&&read().mistakes.length===step+1,"mistake was not recorded");
            if(el("hint")){
              click("hint");
              ok(el("hint").getAttribute("aria-expanded")==="true","support not open");
              const selected=JSON.stringify(read().rods);
              click("hint");
              ok(el("hint").getAttribute("aria-expanded")==="false"&&!el("help").textContent&&read().usedHint,
                "closed hint or support history missing");
              ok(selected===JSON.stringify(read().rods),"closing changed beads");
              row.hintLevel=1;
            }else row.hintUnavailable="independent-calculation-with-feedback-only";
          }
          const target=SorobanData.board(goal,q.width);
          for(const [rod,digit] of target.entries()) for(const bead of path(read().rods[rod],digit))click("bead-"+rod+"-"+bead);
          click("check");
          ok(read().done||read().checkpoint===step+1,"correct beads did not advance");
          ok(!el("hint")||el("hint").getAttribute("aria-expanded")==="false","hint carried to another place");
        }
        const record=read().results[q.id];
        const expected=spec.independent?(assisted?"retry":"independent"):"practice";
        ok(record?.outcome===expected,"incorrect observation");
        click("next");
        ok(read().finished||read().index===i+1,"next question lost the score");
        if(!spec.independent)row.independentUnavailable="guided-checkpoints-are-part-of-the-task";
        if(assisted)row.variantUnavailable="controller-rechecks-current-question";
        row[mode]=true;
      }catch(e){row[mode]=false;row[mode+"Issue"]=e.message;}
    }
    return row;
  });
}
run(routes,stage).catch(e=>{console.error(e);process.exitCode=1;});
