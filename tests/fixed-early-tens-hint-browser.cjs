"use strict";
const {run}=require("./fixed-hint-runner.cjs");
const routes=()=>Object.entries({"early-tens":EarlyTensData,"make-ten":EarlyTensData.makeTen,"take-ten":EarlyTensData.takeTen})
  .flatMap(([id,course])=>course.stages.map((_,i)=>id+"/"+(i+1)));
function stage(route){
  const [id,path]=route.split("/"), index=Number(path)-1;
  const data=EarlyTensData, spec=(id==="early-tens"?data:id==="make-ten"?data.makeTen:data.takeTen).stages[index];
  const key="sansu-hitotsuzutsu-"+id+"-v1", root=document.querySelector("#app");
  const get=id=>root.querySelector("#early-tens-"+id);
  const read=()=>JSON.parse(LessonRuns.storage.getItem(key))[index];
  const help=()=>get("help")&&!get("help").hidden;
  const must=(v,m)=>{if(!v)throw Error(m);};
  function click(id){const b=get(id);must(b&&!b.disabled&&b.getAttribute("aria-disabled")!=="true","blocked "+id);b.click();}
  function put(i,value){
    const f=get("value-"+i);f.value=String(value);f.dispatchEvent(new Event("input",{bubbles:true}));
  }
  function enclose(amount){
    const objects=[...root.querySelectorAll("[data-enclose-object]")].slice(0,amount);
    const rows=new Map();
    for(const item of objects){
      const r=item.getBoundingClientRect(), x=r.left+r.width/2,y=r.top+r.height/2;
      rows.set(y,Math.max(x,rows.get(y)??0));
    }
    const r=objects[0].getBoundingClientRect(), left=r.left+r.width/2-10;
    const sorted=[...rows].sort((a,b)=>a[0]-b[0]);
    const points=[[left,sorted[0][0]-10],[sorted[0][1]+10,sorted[0][0]-10]];
    for(const [[y,x],[nextY,nextX]] of sorted.slice(0,-1).map((row,i)=>[row,sorted[i+1]]))
      points.push([x+10,(y+nextY)/2],[nextX+10,(y+nextY)/2]);
    const [lastY,lastX]=sorted.at(-1);
    points.push([lastX+10,lastY+10],[left,lastY+10],points[0]);
    const pad=get("enclosure");pad.setPointerCapture=()=>{};
    for(const [i,[clientX,clientY]] of points.entries()){
      const type=i===0?"pointerdown":i===points.length-1?"pointerup":"pointermove";
      pad.dispatchEvent(new PointerEvent(type,{pointerId:1,button:0,isPrimary:true,pointerType:"mouse",clientX,clientY}));
    }
    must(read().marked.length===amount,"enclosure did not select intended count");
  }
  function adjust(button, current,target){
    for(let n=current;n<target;n++)click(button+"-add");
    for(let n=current;n>target;n--)click(button+"-sub");
  }
  function mark(button,amount){
    for(const n of read().marked)if(n>=amount)click(button+"-"+n);
    for(let n=0;n<amount;n++)if(!read().marked.includes(n))click(button+"-"+n);
  }
  function respond(q,phase,wrong){
    const n=Number(wrong);
    switch(phase){
      case "circle":enclose(10-n);break;
      case "trade":if(wrong)return "exchange-only-enabled-after-correct-enclosure";break;
      case "build":
        adjust("bundles",read().bundles,data.tens(q.total)-n);
        adjust("loose",read().loose,data.ones(q.total));break;
      case "digits":put(0,data.tens(q.total)+n);put(1,data.ones(q.total));break;
      case "start":
      case "jump":
      case "locate":{
        const target=phase==="start"?q.from:phase==="jump"?read().landings.at(-1)+q.stride:read().landings.length?q.right:q.left;
        const option=wrong?[...root.querySelectorAll('button[id^="early-tens-point-"]')]
          .find(b=>b.id!=="early-tens-point-"+target)?.id.slice("early-tens-point-".length):target;
        click("point-"+option);break;
      }
      case "compare":click("choice-"+(wrong?(data.relation(q)==="equal"?"more":"equal"):data.relation(q)));break;
      case "fillTen":{
        const goal=10-q.given-(q.given===10?-n:n);
        for(let j=read().added;j<goal;j++)click("addBlock");
        for(let j=read().added;j>goal;j--)click("undoBlock");
        break;
      }
      case "takeFromTen":mark("take",q.taken+(q.taken===0?n:-n));break;
      case "moveOnes":mark("transfer",Math.abs(q.change)-n);break;
      case "tenPart":put(0,10-q.given+(q.given===0?-n:n));break;
      case "tenRest":put(0,10-q.taken+(q.taken===0?-n:n));break;
      case "sumOrDifference":put(0,q.start+q.change+n);break;
      default:put(0,q.total+n);
    }
    click("check");
    return "";
  }
  return spec.rows.map((q,i)=>{
    const row={route,position:i+1};
    for(const recovery of [false,true]){
      const mode=recovery?"recovery":"independent";
      try{
        const outcomes=Array.from({length:i},()=>[]);
        LessonRuns.storage.setItem(key,JSON.stringify({[index]:{outcomes,levels:[],phaseIndex:0,marked:[],added:0,
          bundles:0,loose:0,values:["",""],point:null,landings:[],choice:"",level:0,open:false,issue:""}}));
        EarlyTensLesson.route(root,index,()=>{},false,id);
        for(const phase of spec.phases){
          const times=phase==="jump"?q.jumps:phase==="locate"?2:1;
          for(let n=0;n<times;n++){
            const prior=read().levels.length;
            if(recovery){
              const blocked=respond(q,phase,true);
              if(blocked)row.wrongUnavailable=blocked;
              else must(read().issue&&read().levels.length===prior,"wrong input not tracked");
              if(!help())click("hint");
              must(help(),"hint did not open");
              if(get("more")){click("more");must(read().level===2,"second hint not tracked");}
              click("hint");must(!help(),"hint did not close");
              click("hint");
              row.variantUnavailable="controller-corrects-current-item-before-next";
            }
            respond(q,phase,false);
            must(read().levels.length===prior+1&&!help(),"valid response did not clear old hint");
          }
        }
        click("next");const result=read().outcomes[i];
        must(result&&!help(),"next lost results or kept hint");
        if(!recovery&&!i&&spec.phases.includes("circle"))row.independentUnavailable="first-enclosure-has-a-model";
        if(recovery)must(result.every(n=>n>0),"help record lost");
        row[mode]=true;
      }catch(error){row[mode]=false;row[mode+"Issue"]=error.message;}
    }
    return row;
  });
}
run(routes,stage);
