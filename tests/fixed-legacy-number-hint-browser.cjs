"use strict";
const {run}=require("./fixed-hint-runner.cjs");
const routes=()=>units.numbers.stages.flatMap((_,i)=>NumbersPracticeData.lessons[i]?[]:["numbers/"+(i+1)]);
function stage(path){
  const key="sansu-legacy-draft:"+path;
  history.replaceState(null,"",location.pathname+"#"+path);
  const el=id=>document.getElementById(id);
  const assert=(ok,message)=>{if(!ok)throw Error(message);};
  const click=id=>{const b=el(id);assert(b&&!b.disabled,"missing or disabled "+id);b.click();};
  function begin(i){
    localStorage.setItem(key,JSON.stringify({item:i,results:Array.from({length:i},()=>({firstIndependent:true})),recovery:null,
      choice:null,hint:0,hintClosed:false,feedback:null,groups:0,wrong:false,model:false,starterOpen:false,starterUsed:false}));
    route(false);
  }
  function attempt(correct){
    const q=question();
    const i=sortedOptions(q).findIndex(o=>(o.value===q.correct)===correct);
    assert(i>=0,"no appropriate answer option");
    document.querySelector('[data-choice="'+i+'"]').click();
    click("check");
  }
  return Array.from({length:3},(_,i)=>{
    const row={route:path,position:i+1};
    for(const assisted of [false,true]){
      const mode=assisted?"recovery":"independent";
      try{
        begin(i);
        assert(el("hint").getAttribute("aria-expanded")==="false","hint before response");
        if(assisted){
          attempt(false);
          assert(state.wrong&&state.hint===1,"incorrect answer did not open first hint");
          click("hint");
          click("hint");
          assert(el("legacy-example-help"),"missing worked example");
          click("close-hint");
          assert(!el("legacy-example-help")&&!el("feedback").textContent&&state.hintClosed,"worked example not closed");
          route(false);
          assert(!el("legacy-example-help")&&!el("feedback").textContent&&state.hintClosed,"closed state not restored");
          click("hint");
          row.hintLevel=2;
        }
        attempt(true);
        assert(!el("legacy-example-help")&&!el("close-hint"),"support left after success");
        click("next");
        if(assisted){
          assert(state.recovery==="retry"&&el("hint").getAttribute("aria-expanded")==="false","missing independent variant");
          attempt(true);
          click("next");
        }
        const saved=JSON.parse(localStorage.getItem(key)).results[i];
        assert(saved&&saved.firstIndependent===!assisted&&saved.supported===assisted&&saved.retryIndependent===assisted,
          "incorrect saved first or retry result");
        row[mode]=true;
      }catch(e){row[mode]=false;row[mode+"Issue"]=e.message;}
    }
    return row;
  });
}
run(routes,stage).catch(e=>{console.error(e);process.exitCode=1;});
