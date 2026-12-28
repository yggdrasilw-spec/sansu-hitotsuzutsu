"use strict";
const {run}=require("./fixed-hint-runner.cjs");
const routes=()=>Object.entries({combine:CombineData,remain:RemainData,review:ReviewData})
  .flatMap(([id,data])=>data.stages.map((_,i)=>id+"/"+(i+1)));
function stage(route){
  const [id,path]=route.split("/"), index=Number(path)-1;
  const spec=({combine:CombineData,remain:RemainData,review:ReviewData}[id]).stages[index];
  const lesson={combine:CombineLesson,remain:RemainLesson,review:ReviewLesson}[id];
  const root=document.querySelector("#app"), key="sansu-hitotsuzutsu-"+id+"-v1";
  const get=idPart=>root.querySelector("#"+id+"-"+idPart);
  const read=()=>JSON.parse(LessonRuns.storage.getItem(key))[index];
  const help=()=>{const el=get("help");return el&&!el.hidden;};
  const must=(v,m)=>{if(!v)throw Error(m);};
  function click(id){const b=get(id);must(b&&!b.disabled,"blocked "+id);b.click();}
  function put(id,value){
    const f=get(id);must(f,"missing entry "+id);f.value=String(value);f.dispatchEvent(new Event("input",{bubbles:true}));
  }
  function select(prefix,wanted,chosen){
    for(const n of chosen)if(!wanted.includes(n))click(prefix+n);
    for(const n of wanted)if(!chosen.includes(n))click(prefix+n);
  }
  function respond(q,phase,wrong){
    const s=read(), n=Number(wrong);
    if(id==="combine"){
      if(phase==="choose")select("group-",q.targets.slice(0,2-n),s.selected);
      else if(phase==="move"){if(!wrong)for(const i of q.targets)if(!s.moved.includes(i)){click("group-"+i);click("tray");}}
      else if(phase==="ring"&&!wrong)click("tray");
      else if(phase==="parts")CombineData.counts(q).forEach((a,i)=>put("part"+i,a+Number(wrong&&i===0)));
      else if(phase==="sign")click(wrong?"minus":"plus");
      else if(phase==="total")put("total",CombineData.total(q)+n);
    }else if(id==="remain"){
      const [start,taken]=q;
      if(phase==="take")select("piece-",Array.from({length:taken-n},(_,i)=>i),s.taken);
      else if(phase==="mark"){
        const rest=start-taken;
        if(wrong&&!rest)return "no-remaining-object-can-be-marked";
        select("piece-",Array.from({length:rest-n},(_,i)=>taken+i),s.marks);
      }else put("value",phase==="count"?start-taken+n:start+"-"+taken+"="+(start-taken+n));
    }else if(phase===0){
      const buttons=[...root.querySelectorAll('[data-review^="mark-"]')].map(b=>Number(b.dataset.review.slice(5)));
      const answer=q.target.picks||buttons.slice(0,q.target.count);
      const extra=buttons.find(i=>!answer.includes(i));
      const selected=wrong?(extra!==undefined?[extra]:answer.slice(0,-1)):answer;
      select("mark-",selected,s.picked);
    }else click("choice-"+q.options.findIndex(item=>Boolean(item.correct)!==wrong));
    click("check");return "";
  }
  return spec.rows.map((source,i)=>{
    const row={route,position:i+1};
    for(const recovery of [false,true]){
      const label=recovery?"recovery":"independent";
      try{
        const previous=Array.from({length:i},()=>id==="review"?{levels:[]}:[]);
        const state={results:previous,outcomes:previous,levels:[],selected:[],moved:[],picked:id==="review"?[]:null,ring:false,
          parts:["",""],sign:"",total:"",level:0,open:false,issue:"",demo:0,keys:false,
          taken:[],marks:[],value:"",hint:0,choice:null,phase:0,error:"",solved:false};
        LessonRuns.storage.setItem(key,JSON.stringify({[index]:state}));
        lesson.route(root,index,()=>{},false);
        const q=id==="review"?ReviewData.question(spec.key,source,i):source;
        for(const [n,phase] of (id==="review"?[0,1]:spec.phases).entries()){
          if(recovery){
            const skipped=respond(q,phase,true);
            if(skipped)row.wrongUnavailable=skipped;
            else must((read().issue||read().error)&&read().levels.length===n,"wrong response not tracked");
            if(get("hint")){
              if(!help())click("hint");
              must(help(),"hint did not open");
              if(get("more"))click("more");
              click("hint");must(!help(),"hint did not close");
              click("hint");
            }else row.hintUnavailable="independent-stage-suppresses-optional-hints";
            row.variantUnavailable="controller-corrects-current-item-before-next";
          }
          respond(q,phase,false);
          must(read().levels.length===n+1&&!help(),"old help survived correct response");
        }
        click("next");
        const result=(id==="remain"?read().results:read().outcomes)[i];
        must(result&&!help(),"next lost results or kept help");
        if(!recovery&&!i&&(id==="remain"&&!spec.solo||id==="combine"&&index===0))row.independentUnavailable="first-operation-has-a-model";
        row[label]=true;
      }catch(error){row[label]=false;row[label+"Issue"]=error.message;}
    }
    return row;
  });
}
run(routes,stage);
