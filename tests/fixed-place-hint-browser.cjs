"use strict";
const {run}=require("./fixed-hint-runner.cjs");
const routes=()=>Object.entries(PlaceData.courses).flatMap(([id,c])=>c.stages.map((_,i)=>id+"/"+(i+1)));
function stage(route){
  const [unit,at]=route.split("/"),index=Number(at)-1;
  const course=PlaceData.courses[unit], spec=course.stages[index], host=document.querySelector("#app");
  const read=()=>JSON.parse(localStorage.getItem(course.key)).stages[index];
  const el=id=>document.getElementById("place-"+id);
  const ok=(v,m)=>{if(!v)throw Error(m);};
  const click=id=>{const b=el(id);ok(b&&!b.disabled&&b.getAttribute("aria-disabled")!=="true","missing or disabled "+id);b.click();};
  const submit=()=>el("form").requestSubmit();
  function amount(row,value){
    const input=el("amount-"+row);
    ok(input,"no input "+row);
    input.value=String(value);
    input.dispatchEvent(new Event("input",{bubbles:true}));
  }
  function step(q){
    for(let n=0;n<q.take;n++)click("tile-"+q.from+"-"+n);
    click("to-"+q.to);
  }
  function hint(){
    for(let i=0;i<6;i++){
      const s=read();
      if(!s.shown&&s.level===4){
        ok(el("hint-text").hidden&&s.aids.length,"hint lost after closing");
        return;
      }
      click("hint");
    }
    throw Error("hint has no closing state");
  }
  function solve(q,assisted){
    if(q.kind==="boundary")click("add");
    if(assisted){
      const condition=(q.moves||q.kind==="exchange")&&q.kind!=="relative";
      if(condition||q.kind==="relative")click("to-"+(q.moves?.[0]||q).to);
      else{
        if(q.kind==="compare")click("symbol-"+(["<","=",">"].indexOf(q.symbol)+1)%3);
        if(el("amount-0"))amount(0,999999);
        submit();
      }
      const before=read();
      ok(!before.correct&&before.level>0,"no opportunity for correction");
      hint();
      const after=read();
      for(const name of ["selected","marks","digits","counts","amounts","phase"])
        ok(JSON.stringify(before[name])===JSON.stringify(after[name]),"hint changed "+name);
    }
    switch(q.kind){
      case "boundary":
      case "exchange":
      case "relative":
        for(const move of q.moves||[q])step(move);
        if(q.kind!=="relative")break;
        q.answer.forEach((value,row)=>amount(row,value));
        submit();
        break;
      case "reading":
      case "digits":
      case "compose":
        for(const [i,n] of q.answer.entries()){click("card-"+n);click("to-"+i);}
        submit();
        break;
      case "build":
        for(const [i,n] of q.answer.entries())for(let j=0;j<n;j++)click("more-"+i);
        submit();
        break;
      case "neighbors":
      case "line":
        click("tick-"+q.tick);
        if(q.kind==="line")amount(0,q.step);
        submit();
        break;
      case "compare":
        click(q.different===-1?"compare-same":"compare-"+q.different);
        click("symbol-"+["<","=",">"].indexOf(q.symbol));
        submit();
        break;
      default:
        q.answer.forEach((value,row)=>amount(row,value));
        submit();
    }
    ok(read().correct&&el("hint-text").hidden,"correct response did not dismiss help: "+el("result").textContent);
    click("next");
  }
  const rows=spec.items.map((_,i)=>({route,position:i+1}));
  for(const assisted of [false,true]){
    history.replaceState(null,"",location.pathname+"#"+route);
    PlaceLesson.route(host,unit,index,()=>{},false,false);
    if(assisted) {
      const restart=document.createElement("button");
      restart.dataset.placeAction="restart";
      host.firstElementChild.append(restart);
      restart.click();
      restart.remove();
    }
    else for(let n=0;el("first-example")&&n<10;n++)click("first-example");
    for(let i=0;i<rows.length;i++)try{
      const q=PlaceData.problem(spec,i);
      solve(q,assisted);
      const evidence=read().outcomes[i];
      ok(evidence&&Boolean(evidence.aids.length)===assisted,"wrong saved assistance");
      rows[i][assisted?"recovery":"independent"]=true;
      if(assisted)rows[i].variantUnavailable="controller-rechecks-current-question";
    }catch(error){
      rows[i][assisted?"recoveryIssue":"independentIssue"]=error.message;break;
    }
  }
  return rows;
}
run(routes,stage).catch(e=>{console.error(e);process.exitCode=1;});
