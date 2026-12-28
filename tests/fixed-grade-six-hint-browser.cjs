"use strict";
const {run}=require("./fixed-hint-runner.cjs");
const routes=()=>Object.entries(GradeSixGeometryLesson.units).flatMap(([id,c])=>c.stages.map((_,i)=>id+'/'+(i+1)));

function stage(route){
  const [unit,at]=route.split("/"), index=Number(at)-1;
  const definition=GradeSixGeometryLesson.units[unit].stages[index];
  const host=document.querySelector("#app"), key="sansu-hitotsuzutsu-"+unit+"-v1";
  const read=()=>JSON.parse(localStorage.getItem(key))?.[index]||{};
  const el=id=>document.getElementById("g6-"+id);
  const ok=(test,message)=>{if(!test)throw Error(message);};
  const click=id=>{const b=el(id);ok(b&&!b.disabled,"missing or gated "+id);b.click();};
  const data=[GradeSixGeometryData,GradeSixVolumeRatioData,GradeSixRelationsStatsData,
    GradeSixScaleCasesData,GradeSixEstimatesFractionsData,GradeSixLettersData,GradeSixDistributive];
  const dataFor=k=>k==="balance" ? GradeSixRelationsStatsData :
    data.find(d=>d.units[unit]&&d.targets?.[k])||data.find(d=>d.targets?.[k])||GradeSixDistributive;
  const cases=GradeSixScaleCasesData;
  function begin(i){
    localStorage.setItem(key,JSON.stringify({[index]:{
      results:Array.from({length:i},()=>({type:"independent",uses:[],misses:[],solo:!!definition.solo})),
      ...(unit==="data-investigation" && index===2?{rangeVersion:1}:{}),
      done:[],draft:"",pick:"",amount:null,error:"",level:0,hint:false,uses:[],misses:[],
    }}));
    GradeSixGeometryLesson.route(host,unit,index,false);
  }
  function itemAt(i){
    const q=GradeSixRelationsStatsData.directRange(definition.rows[i]), r=read().recovery;
    if(r?.round && unit==="data-investigation" && (index===2||index===4))
      return GradeSixRelationsStatsData.practiceVariant(q,r.offset);
    if(!r?.round)return q;
    if(unit==="ratio")return GradeSixVolumeRatioData.ratioRecovery(q,r.offset,r.mode==="practice");
    if(unit==="fraction-distributive")return GradeSixDistributive.variant(q,r.round,r.mode==="practice");
    return GradeSixGeometryData.circleVariant(q,r.round,r.mode==="practice",r.issue,r.offset);
  }
  function keys(q,k){
    const d=GradeSixRelationsStatsData.rangeKeys.includes(k)?GradeSixRelationsStatsData:dataFor(k), s=read();
    const n=d===GradeSixRelationsStatsData?s.done.length:s.done.filter(x=>x.key==="point").length;
    return {d,n,expected:d.targets?.[k]?.(q,n)};
  }
  function check(){const b=el("check");ok(b&&!b.disabled,"verification disabled");b.form.requestSubmit();}
  function setValue(value){
    const input=el("value");
    input.value=String(value);
    input.dispatchEvent(new Event("input",{bubbles:true}));
  }
  function putCards(q,row){
    for(const [i,answer] of row.entries()){
      const option=cases.cardsAt(q,i).indexOf(answer);
      ok(option>=0,"card absent from row");
      click("case-card-"+option);
    }
  }
  function submit(q,k,wrong){
    const {d,n,expected}=keys(q,k);
    if(k==="caseDemo"){
      const row=wrong ? cases.casesFor(q).find(x=>d.check(q,k,x,n)) : expected;
      if(!row)return "no-alternate-case";
      if(read().caseDraft?.length)click("undo");
      putCards(q,row);
    }else if(k==="caseList"){
      if(!wrong) for(const row of expected){putCards(q,row);click("case-add");}
    }else if(k==="balance"){
      if(!wrong){
        const mean=d.average(q);
        for(let moves=0;moves<200;moves++){
          const piles=read().statsPiles||q.values;
          const donor=piles.findIndex(a=>a>mean),dst=piles.findIndex(a=>a<mean);
          if(donor<0&&dst<0)break;
          ok(donor>=0&&dst>=0,"balance has no integer solution");
          click("stats-pile-"+donor);
          click("stats-pile-"+dst);
        }
      }
    }else if(k==="sortValues"){
      if(wrong && q.values.every((value,i)=>i===0||q.values[i-1]<=value)){
        click("stats-sort-0");
        click("stats-sort-"+(q.values.length-1));
        if(read().amount===1)return "all-cards-have-the-same-value";
      }
      if(!wrong){
        const values=[...(read().statsOrder||q.values)], sorted=d.sorted(values);
        for(let i=0;i<values.length;i++){
          if(values[i]===sorted[i])continue;
          const j=values.findIndex((value,at)=>at>i&&value===sorted[i]);
          ok(j>i,"matching value card missing");
          click("stats-sort-"+i);
          click("stats-sort-"+j);
          [values[i],values[j]]=[values[j],values[i]];
        }
        ok(read().amount===1,"card swaps did not sort the values");
      }
    }else if(d===GradeSixRelationsStatsData && d.rangeKeys.includes(k)){
      if(read().pick)click("undo");
      const points=d.rangeSeries(q,k);
      const left=Math.min(...points),right=Math.max(...points);
      click("range-point-"+(wrong?right:left));
      click("range-point-"+(wrong?left:right));
    }else if(el("value")){
      let normal=k==="letterExpression"?d.expression(q):String(expected);
      if(d.check(q,k,normal,n)&&typeof expected==="number") {
        for(let denominator=1;denominator<=1000;denominator++){
          const numerator=Math.round(expected*denominator);
          if(Math.abs(numerator/denominator-expected)>1e-10)continue;
          const fraction=numerator+"/"+denominator;
          if(!d.check(q,k,fraction,n)){normal=fraction;break;}
        }
      }
      const alternate=[k==="letterExpression"?d.wrong(q):null,"0","1","2","2:3","2/7","999999"]
        .filter(x=>x!=null).find(x=>!["","empty","format","letterFormat","ratioFormat","formValue","dimensions"].includes(d.check(q,k,String(x),n)));
      if(wrong&&alternate===undefined)return "no-valid-incorrect-format";
      setValue(wrong?alternate:normal);
    }else if(host.querySelector("[data-cell]")){
      const cell=[...host.querySelectorAll("[data-cell]")].find(b=>Boolean(d.check(q,k,b.dataset.cell,n))===wrong);
      ok(cell,"no matching coordinate");
      cell.click();
    }else if(host.querySelector('[data-geometry^="pick-"]')){
      const choice=[...host.querySelectorAll('[data-geometry^="pick-"]:not(:disabled)')].find(b=>Boolean(d.check(q,k,b.dataset.geometry.slice(5),n))===wrong);
      if(!choice&&wrong)return "invalid-option-prevented";
      ok(choice,"no matching option");
      choice.click();
    }else if(el("plus")||el("minus")){
      const increment=k==="slice"?4:1, start=k==="slice"?4:k==="splitBase"?1:0;
      const amount=()=>read().amount??start;
      if(wrong&&el("check")?.disabled)return "incomplete-operation-prevents-check";
      if(wrong&&d.check(q,k,amount(),n)==="") {
        const id=el("plus")?.disabled?"minus":"plus";
        if(!el(id)||el(id).disabled)return "invalid-operation-prevented";
        click(id);
      }
      if(!wrong){
        for(let turn=0;amount()!==expected&&turn<100;turn++){
          const id=amount()<expected||increment===1&&!el("minus")?"plus":"minus";
          click(id);
        }
        ok(amount()===expected,"board answer unreachable: "+expected);
      }
    }else throw Error("missing input adapter for "+k);
    check();
    return "";
  }
  function hints(){
    if(!el("hint"))return 0;
    const snapshot=read();
    if(!snapshot.hint)click("hint");
    while(el("more"))click("more");
    const open=read();
    ok(open.hint&&open.level===4,"missing opened hint state");
    click("close");
    const closed=read();
    ok(!closed.hint&&!el("close")&&closed.uses.length>snapshot.uses.length,"closed hint or evidence missing");
    for(const name of ["done","draft","pick","amount","caseDraft","caseRows","statsPiles","statsOrder","statsFrom","ratioModel"])
      ok(JSON.stringify(snapshot[name])===JSON.stringify(closed[name]),"hint changed "+name);
    return open.level;
  }
  function solve(i){
    const q=itemAt(i);
    for(const [n,k] of q.phases.entries()){
      ok(!el("close")&&!read().hint,"previous hint remained");
      submit(q,k,false);
      const s=read();
      ok(s.done.length===n+1&&!s.hint,"correct did not advance "+k+" ("+s.error+")");
    }
  }
  return definition.rows.map((original,i)=>{
    const result={route,position:i+1,kind:original.mode||original.kind||original.phases[0]};
    for(const assisted of [false,true]){
      const name=assisted?"recovery":"independent";
      try{
        begin(i);
        if(assisted){
          const q=itemAt(i), k=q.phases[0], unable=submit(q,k,true);
          if(unable)result.wrongUnavailable=unable;
          else {
            ok(read().done.length===0&&read().error,"incorrect input not tracked");
            // Clear changed working values using the learner's undo action before attempting the same task.
            if(el("undo")&&!el("undo").disabled)click("undo");
          }
          if(read().recovery?.mode==="offer")click("practice");
          result.hintLevel=hints();
          if(!result.hintLevel)result.hintUnavailable=definition.solo?"independent-stage-suppresses-optional-help":"no-hint-control";
        }
        const pendingRetry=read().recovery?.mode==="practice";
        const medianReview=assisted && original.phases[0]==="sortValues";
        const ratioFollowup=assisted && unit==="ratio" && [3,6].includes(index);
        solve(i);
        click(medianReview?"representative-review":"next");
        const retry=read().recovery;
        if(pendingRetry||medianReview||ratioFollowup){
          ok(read().results.length===i,"result saved before independent confirmation");
          ok(retry?.mode==="retry"&&!read().hint&&!el("hint"),"retry did not reset support");
          const originalIdentity=medianReview?GradeSixRelationsStatsData.practiceIdentity:
            ratioFollowup?GradeSixVolumeRatioData.ratioIdentity:null;
          if(originalIdentity){
            ok(originalIdentity(itemAt(i))!==originalIdentity(original),"retry reused original data");
          }
          solve(i);
          click("next");
        }
        const record=read().results[i];
        if(medianReview||ratioFollowup){
          ok(record?.retryIndependent&&record.visits?.length,"missing fresh independent evidence");
          ok(record.misses?.length&&record.uses?.length,"original mistake or support was lost");
        }
        ok(record&&record.type===(assisted&&(result.hintLevel||record.visits?.length)?"supported":
          assisted&&record.misses?.length?"retry":"independent"),"incorrect outcome: "+JSON.stringify(record));
        if(assisted&&!record.visits?.length&&!record.retryIndependent)
          result.variantUnavailable="controller-rechecks-current-question";
        result[name]=true;
      }catch(error){result[name]=false;result[name+"Issue"]=error.message;}
    }
    return result;
  });
}
run(routes,stage).catch(error=>{console.error(error);process.exitCode=1;});
