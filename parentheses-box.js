"use strict";

const BoxInParenthesesData = (() => {
  const title = "かっこの 中の □";
  const topic = "tb-x2-parens-box";
  const example = {total:12,left:5,known:3,first:false};
  const item = (total,left,known,first=false) => ({total,left,known,first});
  const stages = [
    {title:"とった まとまりを 分ける",topics:[topic],rows:[item(11,4,3),item(13,6,2,true),item(16,9,4)]},
    {title:"□を じぶんで もとめる",topics:[topic],solo:true,rows:[
      item(14,6,2,true),item(17,8,5),item(18,9,6,true),
    ]},
  ];
  const taken = q => q.total-q.left;
  const missing = q => taken(q)-q.known;
  const equation = (q,fill="□") => {
    const terms = q.first ? [fill,q.known] : [q.known,fill];
    return q.total+" −（"+terms.join(" ＋ ")+"）＝ "+q.left;
  };
  const parse = raw => {
    const text=raw.normalize("NFKC").trim();
    return /^\d{1,2}$/.test(text) ? Number(text) : null;
  };
  return {title,stages,example,taken,missing,equation,parse};
})();
if(typeof module!=="undefined") module.exports=BoxInParenthesesData;

const BoxInParenthesesLesson = (() => {
  const {title,stages,example,taken,missing,equation,parse}=BoxInParenthesesData;
  const key="sansu-hitotsuzutsu-parentheses-box-v1";
  let panel,index,state,say;
  const stage=()=>stages[index];
  const row=()=>state.model?example:stage()?.rows[state.results.length];
  const read=()=>{
    try{return JSON.parse(LessonRuns.storage.getItem(key))||{};}catch{return {};}
  };
  const save=()=>{
    try{LessonRuns.storage.setItem(key,JSON.stringify({...read(),[index]:state}));}catch{}
  };
  const fresh=(results=[],model=false,showSteps=true)=>({
    results,model,showSteps,version:2,left:0,known:0,step:0,text:"",status:"",helped:false,done:false,
  });
  const button=(action,label,cls="quiet-button",attrs="")=>
    '<button type="button" class="'+cls+'" id="pbox-'+action+'"'+attrs+'>'+label+'</button>';
  const youngerText= q=>"カードが "+q.total+"まい。 赤と 青の カードを とると、 "+q.left+
    "まい のこった。 赤は "+q.known+"まい。 青は 何まい とった？";
  function spoken(){
    if(index===undefined)return title;
    if(!row())return "れんしゅう おしまい。";
    if(state.done)return "できたね。";
    if(!state.showSteps)return youngerText(row());
    return ["のこった "+row().left+"まいを 左に 分けよう。","とった 中から、赤の "+row().known+
      "まいを よけよう。","青は 何まい？ □に 入れよう。"][state.step];
  }

  const cards=(count,kind,control="")=>Array.from({length:count},(_,i)=>
    control && !i ? button(control,"",'pbox-card '+kind,' aria-label="'+
      (control==="move-left"?"カードを 1まい のこりへ うつす":"カードを 1まい 赤に うつす")+'"') :
      '<span class="pbox-card '+kind+'" aria-hidden="true"></span>').join("");
  const tray=(label,cells,count,cls="")=>'<div class="pbox-tray '+cls+'"><p>'+label+' '+count+'まい</p>'+
    '<div class="pbox-cards">'+cells+'</div></div>';

  function picture(q){
    const n=q.total-state.left;
    if(state.step===0)return '<div class="pbox-trays">'+tray("のこり",cards(state.left,"white"),state.left)+
      tray("まだ 分けて いない",cards(n,"white",n?"move-left":""),n)+'</div>';
    const red=state.known, other=taken(q)-red, knownFirst=!q.first;
    const group='<div class="pbox-taken"><p>とった ぜんぶ '+taken(q)+'まい</p><div class="pbox-trays">'+
      (knownFirst?tray("赤",cards(red,"red"),red):"")+
      tray(state.step===1?"まだ 分けて いない":"青",cards(other,state.step===1?"white":"blue",state.step===1&&other?"move-red":""),other)+
      (knownFirst?"":tray("赤",cards(red,"red"),red))+'</div></div>';
    return '<div class="pbox-outside"><p>のこり '+state.left+'まい</p></div>'+group;
  }
  function controls(q){
    if(state.done)return button("next","つぎへ","primary");
    if(state.model&&state.step===2)return '<p class="pbox-demo-end">青は '+missing(q)+'まい。□に '+missing(q)+
      'が 入るね。</p>'+button("begin","れんしゅうへ","primary");
    if(state.showSteps&&state.step<2){
      const left=state.step===0, turn=left?"left":"red";
      return '<div class="pbox-actions">'+button("add-"+turn,left?"のこりへ 1まい":"赤に 1まい","quiet-button",
        (left?state.left===q.total:state.known===taken(q))?" disabled":"")+
        button("undo-"+turn,"1まい もどす","quiet-button",(left?state.left:state.known)?"":" disabled")+
        button("step","ここまで たしかめる","primary")+'</div>';
    }
    return '<label class="pbox-input" for="pbox-answer">□ <input id="pbox-answer" inputmode="numeric" maxlength="2" autocomplete="off"> まい</label>'+
      '<div class="pbox-actions">'+button("check","たしかめる","primary")+
      (!state.showSteps?button("diagram","カードで たしかめる"):"")+'</div>';
  }
  function render(focus){
    const q=row(),s=stage();
    const text=q?youngerText(q):"れんしゅう おしまい。";
    const stepIntro=q&&state.showSteps&&!state.done?"<p>"+spoken()+"</p>":"";
    panel.innerHTML='<a class="back-link" href="#parentheses-box">れんしゅうを えらぶ</a>'+
      '<h2 id="stage-title" tabindex="-1">'+s.title+'</h2>'+
      (q?'<small>'+(state.model?"べつの みほん":(state.results.length+1)+" / "+s.rows.length+"もん")+'</small>':"")+
      '<h3 id="pbox-prompt" tabindex="-1">'+text.split(' ').map(word=>'<span class="pbox-word">'+word+'</span>').join(' ')+'</h3>'+
      (q?'<p class="pbox-equation">'+equation(q,state.done||state.model&&state.step===2?missing(q):"□")+'</p>'+
        stepIntro+(state.showSteps?picture(q):"")+controls(q)+'<p class="carry-status" role="status">'+state.status+'</p>':
        '<p>さいしょから じぶんで できた '+state.results.filter(Boolean).length+' / '+s.rows.length+'もん</p>'+
        (!s.solo?'<a class="primary" href="#parentheses-box/2">じぶんで たしかめる</a> ':"")+button("restart","はじめから"));
    const input=panel.querySelector("#pbox-answer");if(input)input.value=state.text;
    if(focus)(panel.querySelector("#"+focus)||panel.querySelector("#pbox-prompt")).focus();
  }

  function check(){
    const q=row(), value=parse(state.text);
    if(value===null){state.status="□に 入る 数を 入れよう。";return "pbox-answer";}
    if(value!==missing(q)){
      state.helped=true;
      state.status=value===taken(q)?"それは とった ぜんぶ。赤と 青の うち、□は 青だよ。":
        "赤と 青を あわせて とった ぜんぶに なるか、たしかめよう。";
      return "pbox-answer";
    }
    state.done=true;state.status="";say(spoken());
    return "pbox-next";
  }

  function click(event){
    const target=event.target.closest("button[id^=pbox-]");
    if(!target||target.disabled)return;
    const action=target.id.slice(5);
    let focus=target.id;
    const q=row();
    state.status="";
    switch(action){
      case "move-left":case "add-left":
        state.left++;if(state.left===q.total)focus="pbox-step";break;
      case "move-red":case "add-red":
        state.known++;if(state.known===taken(q))focus="pbox-step";break;
      case "undo-left":state.left--;focus=state.left?focus:"pbox-add-left";break;
      case "undo-red":state.known--;focus=state.known?focus:"pbox-add-red";break;
      case "step":{
        const left=state.step===0;
        if((left?state.left:state.known)!==(left?q.left:q.known)){
          state.helped=true;
          state.status=left?"のこりの まい数を おはなしで 見なおそう。":"赤は 何まい とったか 見なおそう。";
          say(state.status);
          break;
        }
        state.step++;focus=state.step===2?(state.model?"pbox-begin":"pbox-answer"):"pbox-add-red";
        say(spoken());
        break;
      }
      case "diagram":state.showSteps=true;state.helped=true;focus="pbox-add-left";say(spoken());break;
      case "check":focus=check();if(state.status)say(state.status);break;
      case "begin":state=fresh();focus="pbox-prompt";say(youngerText(row()));break;
      case "next":state=fresh([...state.results,!state.helped],false,!stage().solo);focus="pbox-prompt";
        say(row()?youngerText(row()):spoken());break;
      case "restart":state=fresh([],false,!stage().solo);focus="pbox-prompt";say(youngerText(row()));break;
      default:return;
    }
    save();render(focus);
  }

  function route(app,requested,speak,shouldFocus){
    say=speak;
    index=requested===undefined?undefined:Math.max(0,Math.min(requested,stages.length-1));
    const saved=read();
    app.innerHTML='<section class="lesson-panel pbox-lesson" aria-label="'+title+'"></section>';
    panel=app.firstElementChild;
    if(index===undefined){
      panel.innerHTML='<a class="back-link" href="#home">もくじへ</a><h2 id="stage-title" tabindex="-1">'+title+'</h2>'+
        '<ul class="group-menu">'+stages.map((s,i)=>'<li><a href="#parentheses-box/'+(i+1)+'">'+s.title+'</a> <small>'+
          (saved[i]?.results.length||0)+' / '+s.rows.length+'もん</small></li>').join("")+'</ul>';
      if(shouldFocus)panel.querySelector("#stage-title").focus({preventScroll:true});
      return null;
    }
    const solo=stage().solo;
    const previous=saved[index];
    // Only the first guided problem changed. Keep completed work and all other positions.
    state=!previous ? fresh([],!solo,!solo) :
      !solo && previous.version!==2 && !previous.model && previous.results.length===0 ?
        fresh(previous.done?[!previous.helped]:[]) : previous;
    panel.addEventListener("click",click);
    panel.addEventListener("input",event=>{
      if(event.target.id==="pbox-answer"){state.text=event.target.value;save();}
    });
    panel.addEventListener("keydown",event=>{
      if(event.target.id==="pbox-answer" && event.key==="Enter" && !event.isComposing){
        event.preventDefault();panel.querySelector("#pbox-check").click();
      }
    });
    render(shouldFocus?"stage-title":"");
    if(shouldFocus)say(row()?youngerText(row()):spoken());
    return index;
  }
  return {route,spoken};
})();
