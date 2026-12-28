"use strict";
const {run}=require("./fixed-hint-runner.cjs");
const routes=()=>["written","written-multiply"].flatMap((unit,i)=>
  (i?WrittenMultiplyData:WrittenData).stages.map((_,n)=>unit+"/"+(n+1)));
function stage(route){
  const [unit,step]=route.split("/"), mult=unit==="written-multiply", index=Number(step)-1;
  const {stages,phases}=mult?WrittenMultiplyData:WrittenData;
  const lesson=mult?WrittenMultiplyLesson:WrittenLesson, spec=stages[index];
  const prefix=mult?"wm-":"written-", flag=mult?"open":"hint";
  const key="sansu-hitotsuzutsu-"+unit+"-v1", root=document.querySelector("#app");
  const read=()=>JSON.parse(LessonRuns.storage.getItem(key))[index];
  const get=id=>root.querySelector("#"+prefix+id);
  const must=(test,message)=>{if(!test)throw Error(message);};
  function click(element){must(element&&!element.disabled,"control missing or disabled");element.click();}
  function choice(name,value,wrong){
    const buttons=[...root.querySelectorAll("button[data-"+name+"]")];
    const button=buttons.find(b=>!b.disabled&&((b.dataset[name]===String(value))!==wrong));
    if(!button&&wrong)return false;
    click(button);
    return true;
  }
  function number(value){
    const field=get("value");
    must(field,"numeric field missing");
    field.value=String(value);
    field.dispatchEvent(new Event("input",{bubbles:true}));
    click(field.form.querySelector('button[type="submit"]'));
    return true;
  }
  function answer(phase,wrong=false,problem){
    if(mult&&phase.type==="line"&&WrittenMultiplyData.guidesCell(index,phase.type)){
      const cells=WrittenMultiplyData.partialCells(problem,phase.row);
      if(wrong) return number((cells[0].digit+1)%10);
      for(const cell of cells) number(cell.digit);
      return true;
    }
    if(mult&&phase.type==="total"&&WrittenMultiplyData.guidesCell(index,phase.type)){
      const cells=WrittenMultiplyData.sumCells(problem);
      if(wrong) return number((cells[0].digit+1)%10);
      for(const cell of cells){
        number(cell.digit);
        if(cell.next) number(cell.next);
      }
      return true;
    }
    switch(phase.type){
      case "align":
      case "factor":
      case "shift":return choice("place",mult?phase.answer:phase.place,wrong);
      case "sign":
      case "inverse":return choice("op",phase.answer,wrong);
      case "exchange":
        if(wrong)return choice("move",phase.from,true);
        choice("move",phase.from,false);return choice("move",phase.to,false);
      case "bundle":
        if(wrong)return choice("bundle",phase.answer,true);
        choice("bundle",phase.answer,false);return choice("bundle",phase.to,false);
      default:return number(phase.answer+Number(wrong));
    }
  }
  return spec.rows.map((problem,i)=>{
    const row={route,position:i+1};
    for(const recovery of [false,true]){
      const mode=recovery?"recovery":"independent";
      try{
        const saved=Array.from({length:i},()=>({support:0,retries:[],trace:[]}));
        LessonRuns.storage.setItem(key,JSON.stringify({[index]:{
          results:saved,keys:false,part:0,answers:[],value:"",source:null,selected:null,level:0,max:0,
          hint:false,open:false,wrong:"",tries:[],traced:[],trace:false,done:false,
        }}));
        lesson.route(root,index,()=>{},false);
        const parts=phases(spec.kind,problem);
        const pending=parts.findIndex(p=>!["align","factor","shift","bundle","exchange"].includes(p.type));
        for(const [part,phase] of parts.entries()){
          if(recovery&&part===(pending<0?0:pending)){
            if(answer(phase,true,problem))must(read().wrong&&read().part===part,"invalid answer advanced");
            else row.wrongUnavailable="no-invalid-first-choice";
            if(get("hint")){
              click(get("hint"));must(read()[flag]&&get("help"),"help did not open");
              if(get("more")){click(get("more"));must(read().level===2&&get("help"),"second help did not open");}
              click(get("hint"));must(!read()[flag]&&!get("help"),"help did not close");
              click(get("hint"));
            }else row.hintUnavailable="independent-stage-suppresses-optional-hints";
            const data=mult?WrittenMultiplyData:WrittenData;
            if(!data.independent(index,i)) row.variantUnavailable="controller-corrects-current-item-before-next";
          }
          answer(phase,false,problem);
          must(!read()[flag]&&!get("help"),"help leaked on correct operation");
        }
        must(read().done&&read().answers.length===parts.length,"correct problem not complete");
        click(get("next"));
        if(read().retry){
          const task=(mult?WrittenMultiplyData:WrittenData).independent(index,i);
          must(task&&task!==problem&&!get("hint")&&!get("help"),"separate independent item missing");
          for(const phase of phases(spec.kind,task)) answer(phase,false,task);
          must(read().done,"independent retry not completed");
          click(get("next"));
          must(read().results[i].retry==="independent","retry evidence missing");
        }
        must(read().results.length===i+1&&!read()[flag]&&!get("help"),"next leaked help or lost result");
        const result=read().results[i];
        if(!recovery)must(result.support===0&&result.retries.length===0,"unassisted answer received help record");
        else if(!row.wrongUnavailable)must(result.retries.length===1,"wrong attempt not retained");
        row[mode]=true;
      }catch(error){row[mode]=false;row[mode+"Issue"]=error.message;}
    }
    return row;
  });
}
run(routes,stage);
