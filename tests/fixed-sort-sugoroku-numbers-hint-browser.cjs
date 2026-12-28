"use strict";
const {run}=require("./fixed-hint-runner.cjs");
const routes=()=>SortData.stages.map((_,i)=>"sort/"+(i+1)).concat(SugorokuData.stages.map((_,i)=>"sugoroku/"+(i+1)),
  Object.keys(NumbersPracticeData.lessons).map(i=>"numbers/"+(Number(i)+1)));
function stage(route){
  const [id,path]=route.split("/"), index=Number(path)-1, numbers=id==="numbers", sort=id==="sort";
  const data=sort?SortData:numbers?NumbersPracticeData:SugorokuData;
  const prefix=numbers?"np":id,key="sansu-hitotsuzutsu-"+(numbers?"numbers-practice":id)+"-v1";
  const root=document.querySelector("#app"),spec=numbers?data.lessons[index]:data.stages[index];
  const get=id=>root.querySelector("#"+prefix+"-"+id), read=()=>JSON.parse(LessonRuns.storage.getItem(key))[index];
  const help=()=>numbers?Boolean(get("close")):Boolean(get("help")&&!get("help").hidden);
  const must=(v,m)=>{if(!v)throw Error(m);};
  function click(id){const b=get(id);must(b&&!b.disabled,"blocked "+id);b.click();}
  function put(id,n){const f=get(id);must(f,"missing field "+id);f.value=String(n);f.dispatchEvent(new Event("input",{bubbles:true}));}
  function hints(){
    if(numbers){
      if(!help())click("hint");
      must(help(),"hint did not open");
      click("close");must(!help(),"hint did not close");click("hint");
    }else{
      if(!help())click("hint");
      must(help(),"hint did not open");if(get("more"))click("more");
      click("hint");must(!help(),"hint did not close");click("hint");
    }
  }
  function order(q,phase,wrong){
    if(phase==="sort"||phase==="align"){
      if(!wrong)for(const kind of q.kinds.keys()){
        const count=data.count(q,kind);
        for(let i=0;i<count;i++){
          const slot=data.position(kind,i);
          if(read().spots.includes(slot))continue;
          const card=q.cards.findIndex((k,j)=>k===kind&&(read().spots[j]===null||read().spots[j]%data.size>=count));
          const now=read().spots[card];
          click(now===null?"card-"+card:"spot-"+now);
          click(spec.compact?"lane-"+kind:"spot-"+slot);
        }
      }
    }else if(phase==="count")for(const kind of q.kinds.keys())put("count-"+kind,data.count(q,kind)+Number(wrong&&kind===0));
    else if(phase==="match"){
      const answer=data.unmatched(q,read().spots);
      const desired=wrong?[q.cards.findIndex((_,i)=>!answer.includes(i))]:answer;
      for(const i of q.cards.keys())if(read().marked.includes(i)!==desired.includes(i))click("spot-"+read().spots[i]);
    }else {
      const correct=data.winner(q);
      click("choice-"+(wrong?(correct+2)%3:correct+1));
    }
    click("check");return "";
  }
  function board(q,phase,wrong){
    const [start,moves]=q;
    if(phase==="start")click("cell-"+(start-Number(wrong)));
    else if(phase==="move"){
      if(wrong&&moves===0)return "zero-move-activity-prevents-invalid-movement";
      const target=start+moves-Number(wrong);
      for(let i=read().position;i<target;i++)click("forward");
      for(let i=read().position;i>target;i--)click("back");
    }else if(phase==="land")put("value",start+moves+Number(wrong));
    else put("value",start+"+"+moves+"="+(start+moves+Number(wrong)));
    click("check");return "";
  }
  function numeric(q,wrong,working=false){
    const n=Number(wrong);
    if(spec.kind==="bundle"){
      while(q-read().bundled.length>=10){
        const chosen=Array.from({length:q},(_,i)=>i).filter(i=>!read().bundled.includes(i)).slice(0,10);
        for(const i of chosen)if(!read().selected.includes(i))click("dot-"+i);
        click("bundle");must(!help(),"old bundling help survived the correct group");
      }
      put("digit-0",q+n);
    }else if(spec.kind==="place"){
      const {tens,ones}=data.split(q);put("digit-0",(tens+n)%10);put("digit-1",ones);
    }else if(working)put("digit-0",q[0]%10-q[1]+n);
    else put("value",q[0]+"-"+q[1]+"="+(q[0]-q[1]+n));
    click("check");
  }
  return spec.rows.map((source,i)=>{
    const row={route,position:i+1};
    for(const recovery of [false,true]){
      const label=recovery?"recovery":"independent";
      try{
        const results=Array.from({length:i},()=>[]);
        const q=numbers?source[0]:source;
        const state={results,outcomes:results,keys:false,levels:[],position:sort?null:!numbers&&spec.phases[0]==="move"?q[0]:null,
          value:"",level:0,hint:0,open:false,issue:"",spots:sort?data.initial(q):[],answers:sort?q.kinds.map(()=>""):[],
          picked:null,marked:[],choice:null,demo:0,retry:false,selected:[],bundled:[],digits:["",""],wrong:false};
        LessonRuns.storage.setItem(key,JSON.stringify({[index]:state}));
        if(numbers){
          NumbersPracticeLesson.route(root,index,units.numbers,()=>{},false);
          if(recovery&&spec.kind==="bundle"){
            click("dot-0");click("bundle");must(read().wrong&&help(),"short bundle did not open hint");
            hints();
          }
          const worked=spec.kind==="equation"&&!i;
          if(recovery){
            numeric(q,true,worked);must(read().wrong&&help(),"wrong input did not open hint");
            hints();
          }
          if(worked){
            numeric(q,false,true);must(read().worked,"guided answer not accepted");
            if(recovery)must(!help(),"guided-answer help stayed open in the equation");
          }
          numeric(q,false);
          must(read().correct&&!help(),"correct result retained help");
          click("next");
          if(recovery||worked){
            must(read().retry&&!help(),"new item inherited support");
            must(JSON.stringify(q)!==JSON.stringify(source[2]),"recovery question reused original");
            numeric(source[2],false);must(read().correct&&!help(),"new question did not complete");
            click("next");
            must(read().results[i]?.retryIndependent,"new unassisted result not recorded");
          }else must(read().results[i]?.firstIndependent,"unassisted result not recorded");
          if(worked&&!recovery)row.independentUnavailable="first-equation-has-guided-work";
        }else{
          (sort?SortLesson:SugorokuLesson).route(root,index,()=>{},false);
          const respond=sort?order:board;
          for(const [n,phase] of spec.phases.entries()){
            if(recovery){
              const skipped=respond(q,phase,true);
              if(skipped)row.wrongUnavailable=skipped;
              else must(read().issue&&read().levels.length===n,"wrong operation not tracked");
              if(get("hint"))hints();
              else row.hintUnavailable="independent-stage-suppresses-optional-hints";
              row.variantUnavailable="controller-corrects-current-item-before-next";
            }
            respond(q,phase,false);
            must(read().levels.length===n+1&&!help(),"valid step failed or carried an old hint");
          }
          click("next");
          const result=(sort?read().outcomes:read().results)[i];
          must(result&&!help(),"next lost result or carried old help");
          if(!i&&!recovery&&result.some(Boolean))row.independentUnavailable="first-operation-has-a-model";
        }
        row[label]=true;
      }catch(error){row[label]=false;row[label+"Issue"]=error.message;}
    }
    return row;
  });
}
run(routes,stage);
