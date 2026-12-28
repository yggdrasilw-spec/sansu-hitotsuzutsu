"use strict";
const {run}=require("./fixed-hint-runner.cjs");
const routes=()=>PrepData.stages.map((_,i)=>"prep/"+(i+1)).concat(StrategyData.stages.map((_,i)=>"strategy/"+(i+1)));
function stage(route){
  const [id,path]=route.split("/"), index=Number(path)-1, strategy=id==="strategy";
  const model=strategy?StrategyData:PrepData, spec=LessonRuns.order(model.stages[index]);
  const root=document.querySelector("#app"), key="sansu-hitotsuzutsu-"+id+"-v1", extraKey="sansu-hitotsuzutsu-strategy-extra-v1";
  const get=action=>root.querySelector("#"+id+"-"+action);
  const read=()=>{
    const data=JSON.parse(LessonRuns.storage.getItem(key));
    return strategy?data[index]:data.stages[index];
  };
  const live=()=>get("practice-close")?JSON.parse(LessonRuns.storage.getItem(extraKey)).state:read();
  const help=()=>get(strategy?"help":"support");
  const must=(v,m)=>{if(!v)throw Error(m);};
  function click(id){const b=get(id);must(b&&!b.disabled,"blocked "+id);b.click();}
  function put(id,value){const f=get(id);must(f,"missing field "+id);f.value=String(value);f.dispatchEvent(new Event("input",{bubbles:true}));}
  function hints(){
    if(!help())click("hint");
    must(help(),"hint did not open");
    const more=strategy?"hint-more":"more";
    if(get(more))click(more);
    click("hint");must(!help(),"hint did not close");
    click("hint");
  }
  function prep(q,phase,wrong){
    if(phase==="pick"){
      if(wrong&&q.parts.every(n=>n.length===1))return "only-ones-digits-are-present";
      const n=q.parts.findIndex(x=>x.length>1);
      q.parts.forEach((p,i)=>{
        const target=p.length-1-Number(wrong&&i===n);
        if(read().picks[i]!==target)click("digit-"+i+"-"+target);
      });
    }else if(phase==="count")put("number",q.loose+Number(wrong));
    else if(phase==="write"){put("tens",q.tens+q.carry);put("ones",q.left+Number(wrong));}
    else if(wrong){click(q.carry?"keep":"exchange");return "";}
    else{
      if(q.carry)for(let i=0;i<10;i++)if(!read().tiles.includes(i))click("tile-"+i);
      click(q.carry?"exchange":"keep");return "";
    }
    click("check");
    return "";
  }
  function plan(q,wrong){
    const choice=q.kind==="pair"?model.preferredPair(q):model.target(q);
    if(q.kind==="pair"){
      const target=wrong?[choice[0]]:choice;
      if(!wrong && get("swap-right") && Math.abs(live().order.indexOf(choice[0])-live().order.indexOf(choice[1]))>1)click("swap-right");
      for(const n of [0,1,2])if(live().choice.includes(n)!==target.includes(n))click("tile-"+n);
      if(!wrong&&get("exchange"))click("exchange");
    }else if(get("take-0")){
      for(let i=0;i<q.numbers[0]%10;i++)if(live().removedOnes.includes(i)!==!wrong)click("take-"+i);
    }else {
      const target=wrong?0:choice;
      while(live().choice<target)click("more");
      while(live().choice>target)click("less");
    }
    click("check");
  }
  function answer(q,solo,wrong){
    const choice=q.kind==="pair"?model.preferredPair(q):model.target(q);
    const {middle,rest,end}=model.work(q,choice), start=q.kind==="pair"?choice.map(i=>q.numbers[i]).join("+"):choice;
    const values=solo?[start,middle,rest,end]:[middle,rest,end];
    values.forEach((n,i)=>put("value-"+i,i===values.length-1&&wrong?n+1:n));
    click("check");
  }
  function solve(q,solo=false){
    if(live().phase==="work"){plan(q,false);must(!help(),"work success carried help");}
    answer(q,solo,false);
    must(live().phase==="done"&&!help(),"answer success carried help");
  }
  const rows=spec.rows.map((_,i)=>({route,position:i+1}));
  if(!strategy){
    PrepLesson.route(root,index,()=>{},false,false);
    for(let i=0;get("intro-next")&&i<5;i++)click("intro-next");
    for(let i=0;get("intro")&&i<5;i++)click("intro");
  }
  for(const recovery of [false,true]){
    const label=recovery?"recovery":"independent";
    if(!strategy&&recovery)click("again");
    for(const [i,row] of rows.entries()){
      try{
        if(strategy){
          const q=spec.rows[i];
          const results=Array.from({length:i},()=>({level:0,wrong:false}));
          LessonRuns.storage.setItem(extraKey,"null");
          LessonRuns.storage.setItem(key,JSON.stringify({[index]:{results,keys:false,...(index===0?{exchange:false}:index===1?{order:[0,1,2]}:index===5?{removedOnes:[]}:{}),phase:spec.solo?"answer":"work",
            choice:q.kind==="pair"?[]:0,undo:null,values:model.labels(q,spec.solo).map(()=>""),field:0,hint:0,level:0,
            issue:"",wrong:false,modelExample:9}}));
          StrategyLesson.route(root,index,()=>{},false);
          if(recovery){
            if(spec.solo)answer(q,true,true);else plan(q,true);
            must(live().wrong&&live().issue,"incorrect strategy not recorded");
            if(get("practice")&&!get("practice").disabled){
              click("practice");
              const alternates=model.practiceRows(q);
              hints();solve(alternates[0]);click("next");
              must(!help()&&alternates[1].numbers.join("/")!==q.numbers.join("/"),"next practice repeated or carried hint");
              solve(alternates[1]);click("next");click("practice-close");
              must(read().wrong,"original attempt lost when returning");
              row.variantUnavailable="alternate-practice-uses-guided-work-controls";
            }else {
              hints();row.variantUnavailable="guided-stage-corrects-current-item-before-next";
            }
          }
          solve(q,spec.solo);
          click("next");
          const result=read().results[i];
          must(result&&result.wrong===recovery&&!help(),"next lost record or carried help");
        }else{
          const q=model.problem(spec.rows[i]);
          for(const [n,phase] of spec.phases.entries()){
            if(recovery){
              const skipped=prep(q,phase,true);
              if(skipped)row.wrongUnavailable=skipped;
              else must(read().error&&read().step===n,"incorrect response advanced");
              hints();row.variantUnavailable="controller-corrects-current-item-before-next";
            }
            prep(q,phase,false);
            must(read().checks.length===n+1&&!help(),"correct response carried old hint");
          }
          click("next");const result=read().outcomes[i];
          must(result&&result.every(n=>(n>0)===recovery)&&!help(),"next lost record or carried help");
        }
        row[label]=true;
      }catch(error){row[label]=false;row[label+"Issue"]=error.message;if(!strategy)break;}
    }
    if(!strategy&&!rows.every(row=>row[label]))break;
  }
  return rows;
}
run(routes,stage);
