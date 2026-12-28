"use strict";
const {run}=require("./fixed-hint-runner.cjs");
const routes=()=>DivisionData.stages.map((_,i)=>"division/"+(i+1));
function stage(route){
  const index=Number(route.split("/")[1])-1;
  const {stages,total,phases,quantities,variant}=DivisionData, spec=stages[index];
  const key="sansu-hitotsuzutsu-division-v1", root=document.querySelector("#app");
  const read=()=>JSON.parse(LessonRuns.storage.getItem(key))[index];
  const get=id=>root.querySelector("#dv-"+id);
  const must=(v,m)=>{if(!v)throw Error(m);};
  function click(id){const b=get(id);must(b&&!b.disabled,"blocked "+id);b.click();}
  function input(value){
    const field=get("value");must(field,"missing number field");
    field.value=String(value);field.dispatchEvent(new Event("input",{bubbles:true}));
    get("form").requestSubmit();
  }
  function task(p,phase,wrong){
    switch(phase){
      case "board":
        if(wrong){click("board-check");return;}
        if(p.mode==="share"){
          for(let n=0;n<total(p);n++)click("person-"+(n%p.d));
        }else{
          for(let n=0;n<total(p);n++){
            click("piece-"+n);
            if((n+1)%p.d===0)click("circle");
          }
        }
        click("board-check");
        return;
      case "subtract":
        if(wrong){click("take-check");return;}
        for(let n=0;n<p.q;n++)click("take-"+p.d);
        click("take-check");return;
      case "role":click("role-"+(wrong?(p.mode==="share"?"group":"share"):p.mode));return;
      case "equation":
        if(!spec.solo&&!read().recovery&&p.mode&&
          (phases(spec,p).includes("board")||index===7&&read().results.length<2)){
          for(const [i,q] of quantities(p).entries()){
            if(get("match-"+q.key))click("match-"+q.key);
            input(q.value+Number(wrong));
            if(wrong)return;
            must(read().bridgeStep===i+1,"bridge did not advance");
          }
        }
        input(total(p)+"/"+p.d+"="+(p.q+Number(wrong)));return;
      default:input((phase==="inverse"?total(p):p.q)+Number(wrong));
    }
  }
  function solve(p){
    for(const phase of phases(spec,p)){

      task(p,phase,false);
      must(!read().open&&!get("help"),"old assistance survived a correct action");
    }
    must(read().done,"correct solution not recorded");
  }
  return spec.rows.map((p,i)=>{
    const row={route,position:i+1};
    for(const recovery of [false,true]){
      const label=recovery?"recovery":"independent";
      try{
        LessonRuns.storage.setItem(key,JSON.stringify({[index]:{
          results:Array.from({length:i},()=>({support:0,retried:false})),keys:false,part:0,value:"",level:0,
          support:0,open:false,error:"",retried:false,done:false,placements:[],groups:[],selected:[],
        }}));
        DivisionLesson.route(root,index,()=>{},false);
        if(!recovery){solve(p);}
        else{
          const first=phases(spec,p)[0];
          task(p,first,true);
          must(read().error&&read().retried&&!read().done,"wrong input not tracked");
          if(get("practice")){
            const draft=read().recovery;
            click("practice");must(get("help")&&read().open,"practice hint did not open");
            click("hint");must(!get("help"),"practice hint did not close");
            const supported=variant(p,read().recovery.round,true,draft.phase);
            solve(supported);
            click("retry");must(!get("help")&&read().recovery.mode==="retry","new item carried hint");
            const retry=variant(p,read().recovery.round,false,draft.phase);
            must(retry.d!==p.d||retry.q!==p.q,"retry reused original quantities");
            solve(retry);
          }else{
            click("hint");must(get("help"),"hint did not open");
            if(get("more")){click("more");must(read().level===2,"second hint not tracked");}
            click("hint");must(!get("help"),"hint did not close");
            click("hint");
            solve(p);
            row.variantUnavailable="guided-stage-corrects-current-item-before-next";
          }
        }
        click("next");const after=read();
        must(after.results.length===i+1&&!get("help"),"next lost result or kept old help");
        if(!recovery)must(after.results[i].support===0&&!after.results[i].retried,"unassisted answer recorded as helped");
        row[label]=true;
      }catch(e){row[label]=false;row[label+"Issue"]=e.message;}
    }
    return row;
  });
}
run(routes,stage);
