"use strict";

const FairStudyPlanData=(()=>{
  const title="公平な 調査の 計画";
  const topic="tb-d5-stat-plan";
  const item=(subject,measure,groups,limit,rule,changed,offset)=>({subject,measure,groups,limit,rule,changed,offset});
  const example=item("紙の しかけを 作る","作る 時間",["工作A","工作B"],"sample","材料を 受け取ってから 完成まで","作り方を 読む 前から 完成まで",0);
  const stages=[
    {title:"だれに どう 調べるか",topics:[topic],rows:[
      item("鉛筆を とがらせる","とがらせる 時間",["5年1組","5年2組"],"all","削り始めから 先が とがるまで","鉛筆を 取りに行く 時間も 入れる",0),
      item("風で 進む 車を 作る","車が 進む 距離",["図工A","図工B"],"sample","同じ 床で、止まった 位置まで","最後に 手で 押した 位置まで",1),
      item("折り紙を 折る","作品を 折る 時間",["折り紙A","折り紙B"],"all","折り始めから 最後の 折り目まで","先生が 説明し始めた 時から",2),
    ]},
    {title:"比べられる 計画を 自分で 選ぶ",topics:[topic],solo:true,rows:[
      item("ストローで タワーを 作る","タワーの 高さ",["5年3組","5年4組"],"sample","机の 面から いちばん 上まで","教室の 床から いちばん 上まで",1),
      item("水を 容器に うつす","こぼさずに うつした 水の 量",["実験A","実験B"],"all","受ける 容器に 入った 水だけ","トレーに こぼれた 分も 含める",2),
      item("色を ぬった 面を 調べる","ぬった 面積",["美術A","美術B"],"sample","同じ 大きさの 方眼で 数える","別の 大きさの 方眼で 数える",0),
    ]},
  ];
  const choices={
    all:"両方の 組で、対象の 全員に 声を かける",
    sample:"両方の 組で、全員が 入った くじから 2人ずつ 選ぶ",
    bias:"片方の 組だけ、経験が ある 人から 選ぶ",
  };
  const people=q=>q.limit==="all"?"今回は、どちらの 組も 4人 全員を 調べます。":
    "時間の 都合で、どちらの 組も 2人ずつ 調べます。全員に 選ばれる 機会を 作ります。";
  const methodKeys=["same","mixed","changed"];
  const arrange=(a,index)=>a.map((_,i)=>a[(i-index+a.length)%a.length]);
  function options(q){
    const who=arrange([q.limit,q.limit==="all"?"sample":"all","bias"],q.offset);
    const how=arrange(methodKeys,(q.offset+1)%3);
    return {who,how};
  }
  const methodLabels=(q,k)=>({
    same:"両方とも「"+q.rule+"」",
    mixed:q.groups[0]+"は「"+q.rule+"」。"+q.groups[1]+"は「"+q.changed+"」",
    changed:"両方とも「"+q.changed+"」",
  })[k];
  function preview(key,group){
    if(key==="all")return [0,1,2,3];
    if(key==="sample")return group===0?[0,2]:[1,3];
    return group===0?[0,1]:[0,3];
  }
  return {title,topic,example,stages,choices,people,options,methodLabels,preview};
})();
if(typeof module!=="undefined")module.exports=FairStudyPlanData;

const FairStudyPlanLesson=(()=>{
  const {title,example,stages,choices,people,options,methodLabels,preview}=FairStudyPlanData;
  const key="sansu-hitotsuzutsu-fair-study-plan-v1";
  let panel,index,state,say;
  const read=()=>{try{return JSON.parse(LessonRuns.storage.getItem(key))||{};}catch{return {};}};
  const save=()=>{try{LessonRuns.storage.setItem(key,JSON.stringify({...read(),[index]:state}));}catch{}};
  const stage=()=>stages[index];
  const row=()=>state.model?example:stage()?.rows[state.results.length];
  const fresh=(results=[],model=false)=>({
    results,model,who:model?"bias":"",how:model?"mixed":"",
    status:"",helped:false,visibleHint:false,confirmed:false,trial:0,
  });
  const button=(id,text,cls="quiet-button",attrs="")=>
    '<button type="button" id="fair-'+id+'" class="'+cls+'"'+attrs+'>'+text+'</button>';
  const pressed=val=>' aria-pressed="'+val+'"';
  function spoken(){
    if(index===undefined)return title;
    if(!row())return "れんしゅう おしまい。";
    if(state.confirmed)return "比べられる 計画が できたね。";
    return "だれを 選ぶ？ どんな 決め方で 記録する？";
  }
  function scenario(q){
    return '<div class="fair-scenario"><p><strong>調べたい こと</strong>　'+q.subject+'ときの '+q.measure+'</p>'+
      '<p>'+people(q)+'</p>'+(!stage().solo?'<p><strong>今回の 決め方</strong>　'+q.rule+'</p>':'')+'</div>';
  }
  function plan(q){
    const list=options(q);
    return '<fieldset class="fair-options"><legend>1　だれを 調べる？</legend>'+list.who.map(k=>
      button("who-"+k,choices[k],"quiet-button",pressed(state.who===k))).join("")+'</fieldset>'+
      '<fieldset class="fair-options"><legend>2　どう 記録する？</legend>'+list.how.map(k=>
      button("how-"+k,methodLabels(q,k),"quiet-button",pressed(state.how===k))).join("")+'</fieldset>';
  }
  function board(q){
    if(!state.who&&!state.how)return "";
    const peopleList=q.groups.map((name,i)=>{
      const picked=state.who?preview(state.who,i):[];
      return '<div class="fair-group"><strong>'+name+'</strong>'+
        (state.who?'<ol aria-label="'+name+' 選んだ 人の 例">'+[0,1,2,3].map(j=>{
          const selected=picked.includes(j);
          const experience=i===0?j<2:j%2===1;
          return '<li class="'+(selected?"fair-picked":"")+'" aria-label="'+(j+1)+'番 '+(experience?"経験あり ":"経験なし ")+(selected?"選んだ":"選んでいない")+'">'+(experience?"☆ ":"")+(selected?"✓ ":"")+(j+1)+'</li>';
        }).join("")+'</ol>':"")+
        (state.how?'<p>'+((state.how==="same"||state.how==="mixed"&&i===0)?q.rule:q.changed)+'</p>':"")+'</div>';
    }).join("");
    return '<section class="fair-compare" aria-label="二つの 組の 計画を 見くらべる">'+
      (state.who?'<p><small>選ばれた 人の 一例（✓）。☆は 経験が ある 人。</small></p>':"")+peopleList+'</section>';
  }
  const helpText=q=>state.who!==q.limit?"人数だけでなく、両方の 組の 人に 同じ 機会が あるか 見よう。":
    "二つの 組で、今回の 決め方を 同じように 使っているか 見よう。";
  function response(q){
    if(!state.who||!state.how)return "調べる 人と、記録の 決め方を 一つずつ 選ぼう。";
    if(state.who!==q.limit){
      state.helped=true;
      return state.who==="bias"?"片方で 経験の ある 人ばかりだと、組全体を 比べにくいね。":
        "今回は、何人 調べる 計画か もう一度 見よう。";
    }
    if(state.how!=="same"){
      state.helped=true;
      return state.how==="mixed"?"二つの 組で、記録に 入れる ものが ちがうね。":
        "両方で 同じでも、今回の 問いと 決め方に 合うか 見よう。";
    }
    state.confirmed=true;state.visibleHint=false;
    return "";
  }
  function controls(q){
    if(state.confirmed)return '<p>調べる 人の 選び方と 記録の 決め方を そろえたので、二つの 結果を 比べられます。</p>'+
      (q.limit==='sample'?'<p>くじで 選んだ 4人の 記録です。組全体については、まだ けんとうです。</p>':'')+
      button("next",state.model?"れんしゅうへ":"つぎへ","primary");
    if(state.model){
      const captions=[
        "片方だけ 経験が ある 人に 限ると、ほかの 人に 機会が ありません。",
        "両方の 全員から くじで 選ぶことに しました。次は、決め方も 比べます。",
        "記録する 範囲も そろいました。",
      ];
      return '<p class="fair-model">'+captions[state.trial]+'</p>'+button("model",
        ["人の 選び方を そろえる","記録の 決め方を そろえる","計画を たしかめる"][state.trial],"primary");
    }
    return '<div class="fair-actions">'+button("check","計画を たしかめる","primary")+
      (!stage().solo?button("hint",state.visibleHint?"ヒントを とじる":"ヒント","quiet-button",' aria-expanded="'+state.visibleHint+'"'):"")+'</div>'+
      (state.visibleHint?'<p class="carry-help" id="fair-help" tabindex="-1">'+helpText(q)+'</p>':"");
  }
  function render(focus){
    const q=row(),s=stage();
    panel.innerHTML='<a class="back-link" href="#fair-study-plan">れんしゅうを えらぶ</a>'+
      '<h2 id="stage-title" tabindex="-1">'+s.title+'</h2>'+
      (q?'<small>'+(state.model?"べつの みほん":(state.results.length+1)+" / "+s.rows.length+"もん")+'</small>':"")+
      '<h3 id="fair-prompt" tabindex="-1">'+spoken()+'</h3>'+
      (q?scenario(q)+(!state.model&&!state.confirmed?plan(q):"")+board(q)+controls(q)+
        '<p class="carry-status" role="status">'+state.status+'</p>':
        '<p>さいしょから じぶんで できた '+state.results.filter(Boolean).length+' / '+s.rows.length+'もん</p>'+
        (!s.solo?'<a class="primary" href="#fair-study-plan/2">自分で 計画を 選ぶ</a> ':"")+button("restart","はじめから"));
    if(focus)(panel.querySelector("#"+focus)||panel.querySelector("#fair-prompt")).focus();
  }
  function click(event){
    const control=event.target.closest("button[id^=fair-]");
    if(!control||control.disabled)return;
    const id=control.id.slice(5);
    const q=row();
    let focus=control.id;
    state.status="";
    if(id.startsWith("who-"))state.who=id.slice(4);
    else if(id.startsWith("how-"))state.how=id.slice(4);
    else switch(id){
      case "model":
        if(state.trial===0){state.who=q.limit;state.trial=1;}
        else if(state.trial===1){state.how="same";state.trial=2;}
        else {state.confirmed=true;focus="fair-next";}
        break;
      case "check":state.status=response(q);if(state.confirmed)focus="fair-next";break;
      case "hint":
        state.helped=true;state.visibleHint=!state.visibleHint;
        if(state.visibleHint)focus="fair-help";
        break;
      case "next":
        state=state.model?fresh():fresh([...state.results,!state.helped]);
        focus="fair-prompt";say(spoken());break;
      case "restart":state=fresh();focus="fair-prompt";say(spoken());break;
      default:return;
    }
    if(state.status)say(state.status);
    save();render(focus);
  }

  function route(app,requested,speak,shouldFocus){
    say=speak;
    index=requested===undefined?undefined:Math.max(0,Math.min(requested,stages.length-1));
    const saved=read();
    app.innerHTML='<section class="lesson-panel fair-lesson" aria-label="'+title+'"></section>';
    panel=app.firstElementChild;
    if(index===undefined){
      panel.innerHTML='<a class="back-link" href="#home">もくじへ</a><h2 id="stage-title" tabindex="-1">'+title+'</h2>'+
        '<ul class="group-menu">'+stages.map((s,i)=>'<li><a href="#fair-study-plan/'+(i+1)+'">'+s.title+'</a> <small>'+
          (saved[i]?.results.length||0)+' / '+s.rows.length+'もん</small></li>').join("")+'</ul>';
      if(shouldFocus)panel.querySelector("#stage-title").focus({preventScroll:true});
      return null;
    }
    state=saved[index]||fresh([],!stage().solo);
    panel.addEventListener("click",click);
    render(shouldFocus?"stage-title":"");
    if(shouldFocus)say(spoken());
    return index;
  }
  return {route,spoken};
})();
