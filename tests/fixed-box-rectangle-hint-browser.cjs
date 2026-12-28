"use strict";
const {run}=require("./fixed-hint-runner.cjs");
const routes=()=>[...RectangleData.stages,{}].map((_,i)=>"rectangle/"+(i+1)).concat(BoxData.stages.map((_,i)=>"box/"+(i+1)));
function stage(route){
  const [id,path]=route.split("/"), index=Number(path)-1, box=id==="box", grid=!box&&index===RectangleData.stages.length;
  const data=box?BoxData:RectangleData, lesson=box?BoxLesson:RectangleLesson, spec=LessonRuns.order(data.stages[index]);
  const prefix=box?"box":grid?"rect-grid":"rect";
  const key="sansu-hitotsuzutsu-"+(grid?"rectangle-grid":id)+"-v1", root=document.querySelector("#app");
  const read=()=>{
    const saved=JSON.parse(LessonRuns.storage.getItem(key));
    return grid?saved:saved[index];
  };
  const get=id=>root.querySelector("#"+prefix+"-"+id);
  const must=(v,m)=>{if(!v)throw Error(m);};
  function click(id){const b=get(id);must(b&&!b.disabled,"blocked "+id);b.click();}
  function type(value){
    const f=get("value");must(f,"missing number entry");f.value=String(value);
    f.dispatchEvent(new Event("input",{bubbles:true}));
  }
  function point(coords){click("point-"+coords.join("-"));click("place");}
  function build(q,wrong) {
    if(!read().build.opening){
      for(const [slot,entry] of read().build.slots.entries()){
        if(entry)continue;
        const used=read().build.slots.filter(Boolean).map(v=>v.panel);
        const panel=q.panels.findIndex((_,i)=>!used.includes(i)&&(data.fits(q,slot,i,false)||data.fits(q,slot,i,true)));
        must(panel>=0,"no compatible panel");
        click("build-panel-"+panel);click("build-slot-"+slot);
        if(!data.fits(q,slot,panel,false))click("build-rotate");
        click("build-put");
      }
      click("build-open");
    }
    const desired=wrong?[q.remove[0]]:q.remove;
    for(const n of [0,1,2,3,4,5])if(read().build.removed.includes(n)!==desired.includes(n))click("build-remove-"+n);
  }
  function response(q,part,wrong,local=read){
    if(box){
      if(part==="build")build(q,wrong);
      else if(data.isMark(part)){
        const mark=back=>data.visible(part,back).filter(i=>!read().marks.includes(i));
        for(const n of mark(read().back))click("piece-"+n);
        if(!wrong){click("turn");for(const n of mark(read().back))click("piece-"+n);}
      }else if(part==="number")type(data.totals[q.part||q.kind]+Number(wrong));
      else if(part==="name")click("choice-"+(wrong?(q.part==="edge"?"face":"edge"):q.part));
      else {
        const choice=wrong?q.face:q.face^1;
        if(!get("piece-"+choice)&&get("turn"))click("turn");
        click("piece-"+choice);
      }
    }else if(part==="gauge"){
      if(!local().placed)click("place");
      while(local().turn!==0)click("turn");
      click("choice-"+(data.corners(q.vertices).includes(0)!==wrong?"yes":"no"));
    }else if(part==="trace"){
      if(!wrong)for(let n=local().marks.length;n<q.vertices.length;n++)click("edge-"+n);
    }else if(part==="name"){
      click("choice-"+(wrong?(q.answer==="square"?"rectangle":"square"):q.answer));
    }else if(part==="total")type(data.total(q)+Number(wrong));
    else{
      const answer=part==="corners"?data.corners(q.vertices):data.matching(q);
      const choices=Array.from({length:q.vertices.length},(_,i)=>i).filter(i=>part!=="edges"||i!==q.base);
      const desired=wrong?(answer.length?answer.slice(0,-1):choices.slice(0,1)):answer;
      for(const n of choices)if(local().marks.includes(n)!==desired.includes(n))click((part==="corners"?"point-":"edge-")+n);
    }
    click("check");
  }
  function hints(){
    click("hint");must(get("help"),"hint did not open");
    if(get("more"))click("more");
    click("hint");must(!get("help"),"hint did not close");
    click("hint");
  }
  const questions=grid?RectangleGridLesson.questions:spec.rows;
  return questions.map((q,i)=>{
    const row={route,position:i+1};
    for(const recovery of [false,true]){
      const mode=recovery?"recovery":"independent";
      try{
        const results=Array.from({length:i},()=>[]);
        const snapshot=grid?{results:results.map((_,j)=>({usedHint:false,first:j>=2?{correct:true}:null})),points:[],candidate:null,hint:false,usedHint:false,first:null,done:false}:
          {[index]:{results,keys:false,levels:[],marks:[],end:0,placed:false,turn:q.turn||0,back:!!q.back,
            choice:"",value:"",hint:0,level:0,issue:"",first:null,attempts:[],fold:false,...(q.kind==="build"?{build:data.buildState(q)}:{})}};
        LessonRuns.storage.setItem(key,JSON.stringify(snapshot));
        lesson.route(root,index,()=>{},false);
        if(grid){
          const [x,y]=q.start;
          if(recovery&&q.goal){
            point([x,y===4?3:y+1]);must(!read().points.length&&get("status").textContent.trim(),"invalid start did not show guidance");
            click("hint");must(read().hint,"guide did not open");
            click("hint");must(!read().hint,"guide did not close");
            click("hint");
            row.wrongUnavailable="guide-prevents-incorrect-drawing-from-reaching-final-grading";
          }
          if(recovery&&!q.goal){
            point(q.start);
            for(const p of [[x+1,y],[x+1,y+1],[x,y+1],q.start])point(p);
            click("check");must(read().first?.correct===false&&!read().done,"wrong shape not recorded");
            for(let j=0;j<5;j++)click("undo");
            row.hintUnavailable="independent-stage-suppresses-optional-hints";
          }
          const goal=q.goal||[[x+q.sides[0],y],[x+q.sides[0],y+q.sides[1]],[x,y+q.sides[1]],q.start];
          for(const p of [q.start,...goal])point(p);
          click("check");must(read().done&&!read().hint,"correct grid shape not recorded or old hint remained");
          if(q.goal&&!recovery)row.independentUnavailable="two-guided-drawing-exercises";
          if(recovery)row.variantUnavailable="controller-corrects-current-item-before-next";
        }else for(const [n,part] of data.phases(q).entries()){
          if(recovery){
            response(q,part,true);must(read().issue&&read().levels.length===n,"wrong answer not tracked");
            if(get("hint")){hints();row.variantUnavailable="guided-stage-corrects-current-item-before-next";}
            else if(get("practice")&&!get("practice").hidden){
              const alternate=data.practiceFor(q);
              click("practice");
              const practice=()=>read().practice;
              for(const [j,p] of alternate.rows.entries()){
                for(const kind of data.phases(p)){
                  if(j===0&&practice().levels.length===0)hints();
                  response(p,kind,false,practice);
                  must(!get("help"),"practice retained old help");
                }
                if(j<alternate.rows.length-1)click("next");
              }
              must(alternate.rows.at(-1)!==q&&!get("help"),"distinct independent practice not reached");
              click("return");must(read().first?.correct===false,"original error lost when returning");
            }else{
              row.hintUnavailable="independent-stage-suppresses-optional-hints";
              row.variantUnavailable="controller-corrects-current-item-before-next";
            }
          }
          response(q,part,false);
          must(read().levels.length===n+1&&!get("help"),"correct answer not recorded or help leaked");
        }
        click("next");must(read().results.length===i+1&&!get("help"),"next lost result or carried hint");
        if(!recovery&&!grid)must(read().results[i].every(level=>!level),"unassisted result was recorded as helped");
        row[mode]=true;
      }catch(error){row[mode]=false;row[mode+"Issue"]=error.message;}
    }
    return row;
  });
}
run(routes,stage);
