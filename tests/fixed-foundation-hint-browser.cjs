"use strict";
const {run}=require("./fixed-hint-runner.cjs");
const routes=()=>Object.keys(FoundationOperationsData).map(unit=>unit+"/1");
function stage(route){
  const unit=route.split("/")[0], spec=FoundationOperationsData[unit], host=document.querySelector("#app");
  const key="sansu-hitotsuzutsu-foundation-operations-v1",read=()=>JSON.parse(localStorage.getItem(key))[unit];
  const ok=(v,m)=>{if(!v)throw Error(m);};
  const act=id=>{
    const b=host.querySelector('[data-action="'+id+'"]');
    ok(b&&!b.disabled,"missing or blocked "+id);
    b.click();
  };
  const put=(name,value)=>{
    const f=host.querySelector('[data-answer="'+name+'"]');
    ok(f,"missing field "+name);
    f.value=String(value);
    f.dispatchEvent(new Event("input",{bubbles:true}));
  };
  function begin(i,q){
    localStorage.setItem(key,JSON.stringify({[unit]:{index:i,intro:2,results:Array.from({length:i},(_,n)=>({item:n,observation:"first-independent"})),
      draft:FoundationOperationsLesson.draft(q,i===0)}}));
    FoundationOperationsLesson.route(host,unit,()=>{},false);
  }
  function solve(q,wrong){
    if(q.kind==="share"){
      const each=q.total/q.trays;
      for(let i=0;i<q.trays;i++){
        while(read().draft.trays[i]>each)act("share-back-"+i);
        while(read().draft.trays[i]<each)act("share-add-"+i);
      }
      put("each",each+Number(wrong));
    }else if(q.kind==="relative"){
      act("place-"+(wrong?2-q.put:q.put));act("read-"+q.other);
    }else if(q.kind==="scene"){
      if(wrong&&!q.options){
        act("check");
        return "demo-requires-completing-moves";
      }
      if(q.options)act("scene-"+q.options.findIndex(([starts,change])=>((starts===q.start&&change===q.change)!==wrong)));
      for(let j=read().draft.sceneStep;j<3;j++)act("act-scene");
    }else if(q.kind==="strip"){
      const correct=Array.from({length:q.length/q.size},(_,i)=>q.start+i*q.size);
      for(const piece of read().draft.pieces)if(!correct.includes(piece))act("piece-"+piece);
      for(const piece of correct)if(!read().draft.pieces.includes(piece))act("piece-"+piece);
      put("tiles",q.length/q.size+Number(wrong));
    }else if(q.kind==="area"){
      for(const [board,selected] of [q.left,q.right].entries())
        for(let i=0;i<9;i++)if(read().draft.tiles[board].includes(i)!==selected.includes(i))act("tile-"+board+"-"+i);
      const index=Math.sign(q.left.length-q.right.length)+1;
      act("compare-"+(wrong?(index+1)%3:index));
    }else if(q.kind==="operation"){
      const answer=[q.a+q.b,q.a-q.b,q.a*q.b][q.op];
      const placed=read().draft.storyGroups;
      if(placed)for(let i=0;i<q.b;i++)if(!placed.includes(i))act("storytray-"+i);
      act("operation-"+(wrong?(q.op+1)%3:q.op));
      put("total",answer);
    }else if(q.kind==="bundle"){
      const n=Math.floor(q.total/q.unit);
      for(let group=read().draft.groups.length;group<n;group++){
        const used=new Set(read().draft.groups.flat());
        const ids=Array.from({length:q.total},(_,i)=>i).filter(i=>!used.has(i)).slice(0,q.unit);
        for(const id of ids)act("token-"+id);
        act("bundle");
      }
      put("groups",n);
      put("loose",q.total%q.unit+Number(wrong));
    }else throw Error("no adapter for "+q.kind);
    act("check");
    return "";
  }
  return spec.items.map((q,i)=>{
    const row={route,position:i+1,kind:q.kind};
    for(const assisted of [false,true]){
      const mode=assisted?"recovery":"independent";
      try{
        begin(i,q);
        if(assisted){
          const blocked=solve(q,true);
          if(blocked)row.wrongUnavailable=blocked;
          else ok(!read().draft.done&&read().draft.tried,"incorrect result not tracked");
          if(i===0){
            const before=JSON.stringify(read().draft.answers);
            act("hint");ok(read().draft.help,"hint failed to open");
            act("hint");ok(!read().draft.help&&before===JSON.stringify(read().draft.answers),"hint changed answer or failed to close");
            row.hintLevel=1;
          }else row.hintUnavailable="later-problems-are-independent";
          row.variantUnavailable="controller-rechecks-current-question-before-next";
        }
        solve(q,false);
        ok(read().draft.done&&!host.querySelector('[data-action="hint"]'),"correct problem did not close help");
        act("next");
        const result=read().results[i];
        ok(result?.observation===(i===0?"practice":assisted&&!row.wrongUnavailable?"retry":"first-independent"),"unexpected observation");
        if(!i)row.independentUnavailable="first-problem-is-guided-practice";
        row[mode]=true;
      }catch(e){row[mode]=false;row[mode+"Issue"]=e.message;}
    }
    return row;
  });
}
run(routes,stage).catch(e=>{console.error(e);process.exitCode=1;});
