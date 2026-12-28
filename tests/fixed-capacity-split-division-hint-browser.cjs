"use strict";
const {run}=require("./fixed-hint-runner.cjs");
const routes=()=>CapacityData.stages.map((_,i)=>"capacity/"+(i+1)).concat(SplitDivisionData.stages.map((_,i)=>"split-division/"+(i+1)));
function stage(route){
  const [id,path]=route.split("/"), index=Number(path)-1, capacity=id==="capacity";
  const data=capacity?CapacityData:SplitDivisionData, spec=data.stages[index], root=document.querySelector("#app");
  const key="sansu-hitotsuzutsu-"+id+"-v1";
  const get=action=>root.querySelector("#"+(capacity?"capacity":"sd")+"-"+action);
  const read=()=>{const state=JSON.parse(LessonRuns.storage.getItem(key));return capacity?state[index]:state.stages[index];};
  const help=()=>get("help")&&!get("help").hidden;
  const must=(v,m)=>{if(!v)throw Error(m);};
  function click(id){const b=get(id);must(b&&!b.disabled,"blocked "+id);b.click();}
  function put(id,value){const f=get(id);must(f,"missing field "+id);f.value=String(value);f.dispatchEvent(new Event("input",{bubbles:true}));}
  function respond(q,phase,wrong){
    if(phase==="pour"){
      if(!wrong)for(const i of q.keys())if(!read().poured.includes(i)){click("source-"+i);click("target-"+i);}
    }else if(phase==="pair"){
      if(!wrong)for(let i=read().pairs.length;i<Math.min(...q);i++){click("cup-0-"+i);click("cup-1-"+i);}
    }else if(phase==="mark"){
      const wanted=data.remaining(q,read().pairs);
      if(wanted.length){
        if(!wrong)for(const id of wanted)if(!read().marks.includes(id))click("cup-"+id);
      }else if(!wrong&&!read().none)click("none");
    }else if(phase==="rank"){
      if(!wrong)for(const i of data.order(q))click("rank-"+i);
    }else if(phase==="difference")put("value",data.difference(q)+Number(wrong));
    else{
      const correct={reason:"water",compare:data.more(q),sign:"minus"}[phase];
      const value=wrong?{reason:"rim",compare:correct==="same"?"0":"same",sign:"plus"}[phase]:correct;
      click("choice-"+value);
    }
    click("check");
  }
  return spec.rows.map((q,i)=>{
    const row={route,position:i+1};
    for(const recovery of [false,true]){
      const label=recovery?"recovery":"independent";
      try{
        if(capacity){
          const results=Array.from({length:i},()=>[]);
          LessonRuns.storage.setItem(key,JSON.stringify({[index]:{results,keypad:false,at:0,levels:[],poured:[],source:"",
            pairs:[],cup:"",marks:[],none:false,choice:"",rank:[],value:"",level:0,open:false,issue:""}}));
          CapacityLesson.route(root,index,()=>{},false);
          for(const [n,phase] of spec.phases.entries()){
            if(recovery){
              respond(q,phase,true);must(read().issue&&help(),"bad activity lacked specific help");
              click("more");must(read().level===2,"second hint did not appear");
              click("hint");must(!help(),"hint did not close");
              click("hint");row.variantUnavailable="controller-corrects-current-item-before-next";
            }
            respond(q,phase,false);must(read().levels.length===n+1&&!help(),"valid response did not clear help");
          }
          click("next");
          must(read().results.length===i+1&&!help(),"next lost record or carried help");
          if(!i&&!recovery&&spec.phases.includes("pour"))row.independentUnavailable="first-operation-has-a-model";
        }else{
          const results={};
          LessonRuns.storage.setItem(key,JSON.stringify({resume:index,stages:{[index]:{item:i,results}}}));
          SplitDivisionLesson.route(root,index,()=>{},false);
          if(!spec.independent)for(const [kind,n] of [["tens",q.perTens],["ones",q.perOnes]]){
            click("mode-"+kind);
            for(let j=0;j<q.divisor;j++)for(let t=0;t<n;t++)click("group-"+j);
          }
          if(recovery){
            for(const [n,value] of [q.perTens,q.perOnes,q.answer+1].entries())put("answer-"+n,value);
            click("check");
            must(read().issues.length===1&&!read().done&&get("help").textContent.trim(),"bad result did not show error feedback");
            row.hintUnavailable="only-error-feedback-with-prerequisite-lesson-link";
            row.variantUnavailable="controller-corrects-current-item-before-next";
          }
          for(const [n,value] of [q.perTens,q.perOnes,q.answer].entries())put("answer-"+n,value);
          click("check");must(read().done&&get("help").dataset.kind==="success","old error survived correct response");
          const result=read().results[q.total+":"+q.divisor];
          must(result&&Boolean(result.issues.length)===recovery,"bad outcome record");
          if(!spec.independent&&!recovery)row.independentUnavailable="designated-guided-practice";
          click("next");must(read().complete||!get("help").textContent.trim(),"next retained old feedback");
        }
        row[label]=true;
      }catch(error){row[label]=false;row[label+"Issue"]=error.message;}
    }
    return row;
  });
}
run(routes,stage);
