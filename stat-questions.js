"use strict";

const StatQuestionsData=(()=>{
  const title="問いに 合う 記録";
  const topic="tb-d5-stat-problem";
  const scenario=(scope,period,measure,unit,records,missing,offset)=>({scope,period,measure,unit,records,missing,offset});
  const example=scenario("5年1組","今日","紙ひこうきが 飛んだ 長さ","m",
    [["赤",6],["青",8],["白",5]],
    {question:"5年2組では、どの 紙ひこうきが いちばん 長く 飛んだ？",kind:"scope",scope:"5年2組",period:"今日",
      action:"5年2組で、今日の 紙ひこうきが 飛んだ 長さを 記録する。"},0);
  const stages=[
    {title:"この 表で 分かる 問いを さがす",topics:[topic],rows:[
      scenario("音楽クラブ","今朝","演奏に かかった 時間","秒",[["ア",45],["イ",36],["ウ",58]],
        {question:"来週の 朝、演奏に いちばん 時間が かかる 曲は どれ？",kind:"period",scope:"音楽クラブ",period:"来週の 朝",
          action:"来週の 朝、音楽クラブで 同じ 曲の 演奏時間を はかる。"},1),
      scenario("園芸係","今日","花だんで さいた 花の 数","こ",[["赤",9],["黄",13],["白",7]],
        {question:"どうして、黄色い 花が いちばん 多く さいた？",kind:"measure",scope:"園芸係",period:"今日",
          action:"花の 種類ごとの 植えた 数や 手入れの 条件も 記録する。"},2),
      scenario("5年3組","今日","一分間に なわとびを とんだ 回数","回",[["赤",28],["白",37],["青",23]],
        {question:"5年4組では、どの 班が いちばん 多く とんだ？",kind:"scope",scope:"5年4組",period:"今日",
          action:"5年4組でも、同じ 一分間で とんだ 回数を 班ごとに 記録する。"},0),
    ]},
    {title:"問いに 必要な 記録を 自分で 選ぶ",topics:[topic],solo:true,rows:[
      scenario("5年2組","今日","ボールが 転がった 長さ","cm",[["ア",52],["イ",61],["ウ",49]],
        {question:"明日、いちばん 長く 転がる ボールは どれ？",kind:"period",scope:"5年2組",period:"明日",
          action:"明日、5年2組で 同じ ボールが 転がる 長さを はかる。"},0),
      scenario("工作クラブ","今日","一つ 作るのに かかった 時間","分",[["箱",13],["船",19],["車",16]],
        {question:"船が いちばん 時間が かかったのは、どの 作業の ため？",kind:"measure",scope:"工作クラブ",period:"今日",
          action:"船を 作るとき、作業ごとに かかった 時間を 記録する。"},2),
      scenario("5年1組","今週","集めた ペットボトルの 数","本",[["東",16],["中央",22],["西",18]],
        {question:"5年2組では、今週 どの 班が いちばん 多く 集めた？",kind:"scope",scope:"5年2組",period:"今週",
          action:"5年2組の 今週の ペットボトルの 数を、班ごとに 記録する。"},1),
    ]},
  ];
  const label={scope:"だれの 記録",period:"いつの 記録",measure:"何の 記録"};
  const relates=q=>q.period+"の "+q.scope+"で、「"+q.measure+"」が いちばん 大きいのは どれ？";
  const outside=q=>q.period+"の ほかの 組では、「"+q.measure+"」が いちばん 大きいのは どれ？";
  const cause=q=>q.scope+"で、結果が 異なった 理由は 何？";
  const maximum=q=>q.records.reduce((a,b)=>a[1]>b[1]?a:b);
  function alternatives(q){
    const same="今の "+q.scope+"で、「"+q.measure+"」を もう一度 記録する。";
    const wrong={
      scope:q.missing.scope+"で、別の日の 「"+q.measure+"」を 記録する。",
      period:"ほかの 組で、"+q.missing.period+"の 「"+q.measure+"」を 記録する。",
      measure:q.scope+"で、「どれが 好きか」だけを たずねる。",
    };
    return [same,wrong[q.missing.kind]];
  }
  function options(q,step){
    const bridge=q.missing.kind==="scope" ? cause(q) : outside(q);
    const data=[
      [relates(q),q.missing.question,bridge],
      [q.missing.action,...alternatives(q)],
    ][step];
    const right=(q.offset+step)%data.length;
    return {choices:data.map((_,i)=>data[(i-right+data.length)%data.length]),right};
  }
  const explanation=q=>{
    const [item,n]=maximum(q);
    return q.period+"の "+q.scope+"の 表で 最も 大きいのは「"+item+"」の "+n+q.unit+"。表で 分かる 範囲は ここまで。";
  };
  const why=q=>({scope:"表に あるのは "+q.scope+"。問いの "+q.missing.scope+"の 記録が 必要です。",
    period:"表に あるのは "+q.period+"。問いの "+q.missing.period+"の 記録が 必要です。",
    measure:"表に あるのは 「"+q.measure+"」。理由を 調べるには それに 合う 条件や 作業の 記録が 必要です。その 記録でも、理由を 一つに 決められるとは 限りません。"}[q.missing.kind]);
  return {title,topic,example,stages,label,relates,maximum,options,explanation,why};
})();
if(typeof module!=="undefined")module.exports=StatQuestionsData;

const StatQuestionsLesson=(()=>{
  const {title,label,example,stages,options,explanation,why}=StatQuestionsData;
  const key="sansu-hitotsuzutsu-stat-questions-v1";
  let panel,index,state,say;
  const read=()=>{
    try{return JSON.parse(LessonRuns.storage.getItem(key))||{};}catch{return {};}
  };
  const save=()=>{
    try{LessonRuns.storage.setItem(key,JSON.stringify({...read(),[index]:state}));}catch{}
  };
  const stage=()=>stages[index];
  const row=()=>state.model?example:stage()?.rows[state.results.length];
  const fresh=(results=[],model=false)=>({
    results,model,step:0,pick:null,status:"",helped:false,visibleHint:false,confirmed:false,
  });
  const button=(id,text,cls="quiet-button",attrs="")=>
    '<button type="button" id="statq-'+id+'" class="'+cls+'"'+attrs+'>'+text+'</button>';
  const pressed=(value)=>' aria-pressed="'+value+'"';
  function spoken(){
    if(index===undefined)return title;
    if(!row())return "れんしゅう おしまい。";
    if(state.confirmed)return "どんな 記録なら 答えられるか、たしかめたね。";
    return state.step===0?"この 表だけで 答えられる 問いは？":"この 問いに 答えるには、次に 何を 集める？";
  }
  function record(q){
    return '<section class="statq-record" aria-label="いま ある 記録">'+
      '<dl><div><dt>だれ</dt><dd>'+q.scope+'</dd></div>'+
      '<div><dt>いつ</dt><dd>'+q.period+'</dd></div>'+
      '<div><dt>何の 数</dt><dd>'+q.measure+'</dd></div></dl>'+
      '<table><caption>いま ある 記録</caption><thead><tr><th scope="col">しるし</th><th scope="col">'+q.measure+
      '（'+q.unit+'）</th></tr></thead><tbody>'+q.records.map(([name,value])=>'<tr><th scope="row">'+name+
      '</th><td>'+value+'</td></tr>').join("")+'</tbody></table></section>';
  }
  function insight(q){
    if(state.step===0)return "表の「だれ」「いつ」「何の 数」が 問いに 合っているか、くらべよう。";
    return why(q);
  }
  function choices(q){
    if(state.confirmed)return '<p>'+explanation(q)+'</p><p>'+why(q)+'</p><p><strong>次に 集める 記録</strong>　'+
      q.missing.action+'</p>'+button("next",state.model?"れんしゅうへ":"つぎへ","primary");
    const copy=options(q,state.step);
    if(state.model)return '<p class="statq-insight">'+(state.step===0?copy.choices[copy.right]+" "+explanation(q):
      why(q)+" "+q.missing.action)+'</p>'+button("model-next",state.step===0?"次の 問いを 見る":"たしかめる","primary");
    const list='<div class="statq-options" role="group" aria-label="答えの 選択">'+copy.choices.map((text,i)=>
      button("pick-"+i,text,"quiet-button",pressed(state.pick===i))).join("")+'</div>';
    const help='<div class="statq-actions">'+button("check","たしかめる","primary")+
      (!stage().solo?button("hint",state.visibleHint?"ヒントを とじる":"ヒント","quiet-button",
        ' aria-expanded="'+state.visibleHint+'"'):"")+'</div>';
    return list+help+(state.visibleHint?'<p class="carry-help" id="statq-help" tabindex="-1">'+insight(q)+'</p>':"");
  }
  function render(focus){
    const q=row(),s=stage();
    panel.innerHTML='<a class="back-link" href="#stat-questions">れんしゅうを えらぶ</a>'+
      '<h2 id="stage-title" tabindex="-1">'+s.title+'</h2>'+
      (q?'<small>'+(state.model?"べつの みほん":(state.results.length+1)+" / "+s.rows.length+"もん")+'</small>':"")+
      '<h3 id="statq-prompt" tabindex="-1">'+spoken()+'</h3>'+
      (q?(state.step===1?'<p class="statq-new" data-read-question><strong>別の 問い</strong>　'+q.missing.question+'</p>':"")+
        record(q)+choices(q)+'<p class="carry-status" role="status">'+state.status+'</p>':
        '<p>さいしょから じぶんで できた '+state.results.filter(Boolean).length+' / '+s.rows.length+'もん</p>'+
        (!s.solo?'<a class="primary" href="#stat-questions/2">問いに 必要な 記録を 自分で 選ぶ</a> ':"")+
        button("restart","はじめから"));
    if(focus)(panel.querySelector("#"+focus)||panel.querySelector("#statq-prompt")).focus();
  }
  function advance(){
    if(state.step===1){
      state.confirmed=true;state.visibleHint=false;
      say(spoken());
      return "statq-next";
    }
    state.step=1;state.pick=null;state.visibleHint=false;
    say(spoken());
    return "statq-prompt";
  }
  function click(event){
    const control=event.target.closest("button[id^=statq-]");
    if(!control||control.disabled)return;
    const id=control.id.slice(6),q=row();
    let focus=control.id;
    state.status="";
    if(id.startsWith("pick-"))state.pick=Number(id.at(-1));
    else switch(id){
      case "model-next":focus=advance();break;
      case "check":
        if(state.pick===null){state.status="一つ えらぼう。";break;}
        if(state.pick!==options(q,state.step).right){
          state.helped=true;
          state.status=stage().solo?"問いと 表を 見くらべて、もう一度 考えよう。":insight(q);
          break;
        }
        focus=advance();break;
      case "hint":
        state.helped=true;state.visibleHint=!state.visibleHint;
        if(state.visibleHint)focus="statq-help";
        break;
      case "next":
        state=state.model?fresh():fresh([...state.results,!state.helped]);
        focus="statq-prompt";say(spoken());break;
      case "restart":state=fresh();focus="statq-prompt";say(spoken());break;
      default:return;
    }
    if(state.status)say(state.status);
    save();render(focus);
  }
  function route(app,requested,speak,shouldFocus){
    say=speak;
    index=requested===undefined?undefined:Math.max(0,Math.min(requested,stages.length-1));
    const saved=read();
    app.innerHTML='<section class="lesson-panel statq-lesson" aria-label="'+title+'"></section>';
    panel=app.firstElementChild;
    if(index===undefined){
      panel.innerHTML='<a class="back-link" href="#home">もくじへ</a><h2 id="stage-title" tabindex="-1">'+title+'</h2>'+
        '<ul class="group-menu">'+stages.map((s,i)=>'<li><a href="#stat-questions/'+(i+1)+'">'+s.title+'</a> <small>'+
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
