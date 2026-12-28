"use strict";
const {run}=require("./fixed-hint-runner.cjs");
const routes=()=>[...HalfClockData.stages.map((_,i)=>"half/"+(i+1)),...MinuteClockData.stages.map((_,i)=>"minutes/"+(i+1))];
function stage(route){
  const [unit,at]=route.split("/"), index=Number(at)-1,half=unit==="half";
  const bank=half?HalfClockData:MinuteClockData, spec=bank.stages[index],host=document.querySelector("#app");
  const key="sansu-hitotsuzutsu-"+unit+"-v1",read=()=>JSON.parse(localStorage.getItem(key))[index];
  const prefix=half?"hc-":"mc-", el=id=>document.getElementById(prefix+id);
  const ok=(x,m)=>{if(!x)throw Error(m);};
  const click=id=>{const b=el(id);ok(b&&!b.disabled&&b.getAttribute("aria-disabled")!=="true","missing or blocked "+id);b.click();};
  function setup(i){
    const results=Array.from({length:i},()=>({firstIndependent:true}));
    localStorage.setItem(key,JSON.stringify({[index]:half?{item:i,used:0,results,phase:"base",values:{},active:"short"}:
      {item:i,results,values:{},hint:0,wrong:false,retry:false}}));
    if(half)HalfClockLesson.route(host,index,()=>{},false);
    else MinuteClockLesson.route(host,index,()=>{},false);
  }
  function field(id,value){
    const input=el("value-"+id);
    ok(input,"missing field "+id);
    input.value=String(value);
    input.dispatchEvent(new Event("input",{bubbles:true}));
  }
  const hourAfter=h=>h===12?1:h+1;
  function answerHalf(kind,h,m,wrong){
    if(bank.isReading(kind)){
      field("short",wrong?hourAfter(h):h);
      field("long",m);
    }else{
      if(kind!=="long"){
        if(kind==="both")click("hand-short");
        click(m?"align-between":"align-on");
        click("position-"+(wrong?hourAfter(h):h));
      }
      if(kind!=="short"){
        if(kind==="both")click("hand-long");
        click("position-"+((m===30)!==(wrong&&kind==="long")?6:12));
      }
    }
    el("form").requestSubmit();
  }
  function answerMinute(kind,h,m,wrong){
    if(kind==="choose")click("at-"+(wrong?bank.choices(m).find(v=>v!==m):m));
    else if(kind==="place"){
      const number=wrong?(bank.faceNumber(m)%12+1):bank.faceNumber(m);
      click("at-"+number);
      if(!wrong)for(let i=0;i<m%5;i++)click("forward");
    }else{
      if(kind==="trace"&&el("stop")){
        if(wrong){click("stop");return;}
        for(let i=bank.anchor(m);i<m;i++)click("forward");
        click("stop");
      }
      if(kind==="read")field("hour",h);
      field("minute",wrong?(m+1)%60:m);
    }
    el("form").requestSubmit();
  }
  const answer=half?answerHalf:answerMinute;
  return spec.rows.map((q,i)=>{
    const entry={route,position:i+1};
    for(const assisted of [false,true]){
      const mode=assisted?"recovery":"independent";
      try{
        setup(i);
        const [h,m]=half?q:q[0];
        if(assisted){
          answer(spec.kind,h,m,true);
          ok(read().issue&&!read().correct,"wrong clock did not receive corrective feedback");
          click("hint");
          if(half){
            ok(el("close"),"hint close control missing");
            click("close");
            ok(read().clueClosed&&!el("close"),"hint still visible after closing");
          }else{
            click("hint-close");
            ok(read().hintClosed&&!el("hint-close"),"hint still visible after closing");
          }
          entry.hintLevel=1;
        }
        answer(spec.kind,h,m,false);
        ok(read().correct&&!el("hint"),"correct answer left help visible");
        click("next");
        const s=read();
        if(half&&s.phase==="retry"){
          answerHalf(spec.kind,...bank.alternatives[s.variant],false);
          click("next");
        }else if(!half&&s.retry){
          const kind=spec.kind==="trace"?"minute":spec.kind;
          answerMinute(kind,...q[2],false);
          click("next");
        }else if(assisted)entry.variantUnavailable="controller-rechecks-current-question";
        const result=read().results[i];
        ok(result,"result was not saved");
        if(!assisted&&!result.firstIndependent)entry.independentUnavailable="required-guided-first-clock";
        if(assisted)ok(!result.firstIndependent,"corrected response counted as independent first attempt");
        entry[mode]=true;
      }catch(error){entry[mode]=false;entry[mode+"Issue"]=error.message;}
    }
    return entry;
  });
}
run(routes,stage).catch(e=>{console.error(e);process.exitCode=1;});
