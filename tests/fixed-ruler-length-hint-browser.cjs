"use strict";
const {run}=require("./fixed-hint-runner.cjs");
const routes=()=>RulerData.stages.map((_,i)=>"ruler/"+(i+1)).concat(LengthData.stages.map((_,i)=>"length/"+(i+1)));
function stage(route){
  const [id,path]=route.split("/"), index=Number(path)-1, ruler=id==="ruler";
  const data=ruler?RulerData:LengthData, spec=LessonRuns.order(data.stages[index]);
  const root=document.querySelector("#app"), key="sansu-hitotsuzutsu-"+id+"-v1";
  const get=idPart=>root.querySelector("#"+id+"-"+idPart);
  const help=()=>Boolean(get("help")&&!get("help").hidden);
  const read=()=>JSON.parse(LessonRuns.storage.getItem(key))[index];
  const live=()=>read().practice??read();
  const must=(v,m)=>{if(!v)throw Error(m);};
  function click(id){const b=get(id);must(b&&!b.disabled,"blocked "+id);b.click();}
  function put(input,n){input.value=String(n);input.dispatchEvent(new Event("input",{bubbles:true}));}
  function hint(){
    click("hint");must(help(),"hint did not open");
    const more=ruler?"hint-more":"more";
    if(get(more))click(more);
    click("hint");must(!help(),"hint did not close");
    click("hint");
  }
  function length(q,phase,wrong){
    if(phase==="align"){
      if(q.kind==="copy"&&!live().copy)click("copy");
      const target=wrong?[0,1,2,3,4,5,6,7].find(n=>!data.alignment(q,n,false)):q.fixed;
      for(let n=live().position;n<target;n++)click("right");
      for(let n=live().position;n>target;n--)click("left");
    }else if(phase==="compare"){
      const answer=data.longer(q.sizes);
      click("choice-"+(wrong?(answer==="same"?"a":"same"):answer));
    }else if(phase==="gapAnswer"){
      if(!live().aligned)click("lineUp");
      if(!live().covered)click("cover");
      put(get("value"),Math.abs(q.sizes[0]-q.sizes[1])+Number(wrong));
    }else{
      const i=phase==="a"?0:1,target=q.sizes[i]-Number(wrong);
      for(let n=live().tiles[i];n<target;n++)click("add");
      for(let n=live().tiles[i];n>target;n--)click("remove");
    }
    click("check");
  }
  function measure(q,wrong){
    if(live().phase==="board"){
      const slider=get("position");must(slider,"missing ruler control");
      const target=q.kind==="align"?0:q.kind==="angle"?q.angle:q.length;
      const step=Number(slider.step)||1;
      put(slider,wrong?(target-step>=Number(slider.min)?target-step:target+step):target);
    }else for(const [i,n] of data.expected(q).entries())put(get("value-"+i),n+Number(wrong&&i===0));
    click("check");
  }
  function rulerPractice(q){
    if(q.start){
      const nums=q.unit==="cm"?[10,10,10,40,30,20]:[10,4,5,11,9,7];
      return nums.filter((_,i)=>i%2===0).map((start,i)=>({kind:i===2?"read":"trace",unit:q.unit,start,length:nums[2*i+1]}));
    }
    const draw=q.kind==="draw";
    return [{kind:"align",offset:-1,length:12,unit:"mm"},
      {kind:draw?"draw":"trace",length:draw?23:17,unit:"both"},
      {kind:draw?"draw":"read",length:draw?31:24,unit:"both"}];
  }
  function solve(q) {
    for(let i=0;i<2&&live().phase!=="done";i++){
      measure(q,false);
      must(!help(),"old help survived a correct measurement");
    }
    must(live().phase==="done","measurement did not complete");
  }
  return spec.rows.map((q,i)=>{
    const row={route,position:i+1};
    for(const recovery of [false,true]){
      const label=recovery?"recovery":"independent";
      try{
        const results=Array.from({length:i},()=>[]);
        LessonRuns.storage.setItem(key,JSON.stringify({[index]:{results,levels:[],hint:0,level:0,issue:"",open:false,
          keys:false,target:0,values:[],position:ruler?q.offset||0:q.start,phase:ruler?(q.kind==="read"?"answer":"board"):0,
          first:[],attempts:[],copy:false,choice:"",tiles:[0,0],demo:9}}));
        (ruler?RulerLesson:LengthLesson).route(root,index,()=>{},false);
        if(ruler){
          if(recovery){
            measure(q,true);must(live().issue,"wrong ruler response not recorded");
            if(get("hint")){hint();row.variantUnavailable="guided-stage-corrects-current-answer";}
            else if(get("practice")&&!get("practice").hidden){
              click("practice");
              for(const [n,p] of rulerPractice(q).entries()){
                if(n===0)hint();
                solve(p);
                if(n<2)click("next");
              }
              must(!help(),"independent variant retained help");
              click("return");must(read().first.some(v=>v.correct===false),"original failed attempt was lost");
            }else{
              row.hintUnavailable="independent-stage-suppresses-optional-hints";
              row.variantUnavailable="controller-corrects-current-item-before-next";
            }
          }
          solve(q);
        }else for(const [n,phase] of data.phasesFor(q).entries()){
          if(recovery){
            length(q,phase,true);must(live().issue&&live().levels.length===n,"wrong comparison not recorded");
            if(get("hint"))hint();
            else row.hintUnavailable="independent-stage-suppresses-optional-hints";
            row.variantUnavailable="controller-corrects-current-item-before-next";
          }
          length(q,phase,false);
          must(live().levels.length===n+1&&!help(),"old hint survived valid response");
        }
        click("next");
        const result=read().results[i];
        must(result&&!help(),"next lost results or kept hint");
        if(!recovery){
          if(route==="length/1"&&i===0){
            must(result.length===2&&result[0]===1&&result[1]===0,"the first dotted guide must only support alignment");
            row.builtInGuidance="first-alignment-dotted-guide";
          }else must(result.every(n=>!n),"unassisted response recorded as helped");
        }
        row[label]=true;
      }catch(error){row[label]=false;row[label+"Issue"]=error.message;}
    }
    return row;
  });
}
run(routes,stage);
