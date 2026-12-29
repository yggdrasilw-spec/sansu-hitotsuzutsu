"use strict";

const SubtractionCheckData = (() => {
  const title="ひき算の 答えを たしかめる";
  const topic="tb-x-all-reflect";
  const q=(whole,taken,given,slot)=>({whole,taken,given,slot});
  const examples=[q(24,7,17,0),q(24,7,18,0)];
  const stages=[
    {title:"ひいた 分を たして もどす",topics:[topic],rows:[
      q(32,14,18,1),q(43,16,28,0),q(54,19,34,2),
    ]},
    {title:"自分で 検算する",topics:[topic],solo:true,rows:[
      q(62,25,38,2),q(51,23,28,1),q(73,18,54,0),
    ]},
  ];
  const sum=q=>q.given+q.taken;
  const matches=q=>sum(q)===q.whole;
  function formulas(q){
    const wrong=[q.given+" − "+q.taken,q.whole+" ＋ "+q.taken];
    wrong.splice(q.slot,0,q.given+" ＋ "+q.taken);
    return wrong;
  }
  const parse=raw=>{
    const s=raw.normalize("NFKC").trim();
    return /^\d{1,3}$/.test(s)?Number(s):null;
  };
  return {title,stages,examples,sum,matches,formulas,parse};
})();
if(typeof module!=="undefined")module.exports=SubtractionCheckData;

const SubtractionCheckLesson = (() => {
  const {title,stages,examples,sum,matches,formulas,parse}=SubtractionCheckData;
  const key="sansu-hitotsuzutsu-subtraction-check-v1";
  let panel,index,state,say;
  const stage=()=>stages[index];
  const row=()=>state.model>=0?examples[state.model]:stage()?.rows[state.results.length];
  const read=()=>{
    try{return JSON.parse(LessonRuns.storage.getItem(key))||{};}catch{return {};}
  };
  const save=()=>{
    try{LessonRuns.storage.setItem(key,JSON.stringify({...read(),[index]:state}));}catch{}
  };
  const fresh=(results=[],model=-1,showChart=true)=>({
    results,model,showChart,restored:false,step:0,choice:null,text:"",verdict:null,helped:false,done:false,status:"",
  });
  const button=(action,label,cls="quiet-button",attrs="")=>
    '<button type="button" class="'+cls+'" id="subcheck-'+action+'"'+attrs+'>'+label+'</button>';
  const pressed=active=>' aria-pressed="'+active+'"';
  const equation=q=>q.whole+" − "+q.taken+" ＝ "+q.given;
  function spoken(){
    if(index===undefined)return title;
    if(!row())return "れんしゅう おしまい。";
    if(state.done)return matches(row())?"元の 数に もどったね。":"検算で、答えの ずれを 見つけたね。";
    if(state.model>=0)return "引いた 数を もどして、もとの 数に なるか くらべます。";
    return ["検算に 使う 式を えらぼう。","たした 答えを 書こう。","はじめの 数と くらべると、引き算の 答えは？"][state.step];
  }

  function chart(q){
    const restored=state.restored;
    const span=232/Math.max(q.whole,sum(q));
    const layer=(start,count,y,cls)=>'<rect class="'+cls+'" x="'+(66+start*span)+'" y="'+y+
      '" width="'+count*span+'" height="22" rx="2"/>';
    const totalEnd=66+q.whole*span;
    const endGuide='<path class="subcheck-guide" d="M'+totalEnd+' 16V85"/>';
    const svg='<text x="5" y="31">はじめ</text><text x="5" y="69">もどす</text>'+
      layer(0,q.whole,17,"subcheck-whole")+layer(0,q.given,55,"subcheck-given")+
      (restored?layer(q.given,q.taken,55,"subcheck-taken"):"")+endGuide;
    const label="はじめは "+q.whole+"。答えとして出た "+q.given+"。"+
      (restored?"引いた "+q.taken+"を もどした。":"");
    return '<figure class="subcheck-diagram"><svg viewBox="0 0 320 93" role="img" aria-label="'+label+'">'+svg+'</svg>'+
      '<figcaption>はじめ '+q.whole+' ／ 答えとして 出た数 '+q.given+
      (restored?' ＋ 引いた数 '+q.taken:'')+'</figcaption></figure>';
  }

  function modelActions(q){
    if(!state.restored)return button("restore","引いた "+q.taken+"を もどす","primary");
    return '<p>'+q.given+' ＋ '+q.taken+' ＝ '+sum(q)+'。'+
      (matches(q)?"はじめの 数に もどった。答えは 合っている。":"はじめの 数と ちがう。答えを 見なおす。")+'</p>'+
      (state.model===0?button("example-next","ちがう 答えも ためす","primary"):
        button("begin","れんしゅうへ","primary"));
  }

  function actions(q){
    if(state.done)return button("next","つぎへ","primary");
    if(state.model>=0)return modelActions(q);
    const chartAction=state.showChart&&!state.restored?button("restore","引いた 数を もどす"):
      !state.showChart?button("diagram","図で たしかめる"):"";
    const field=state.step===1?'<label for="subcheck-answer" class="subcheck-field">たした 答え '+
      '<input id="subcheck-answer" inputmode="numeric" maxlength="3" autocomplete="off"></label>':"";
    const group=state.step===0?formulas(q).map((text,i)=>button("formula-"+i,text,"quiet-button",pressed(state.choice===i))).join(""):
      state.step===2?button("yes","合っている","quiet-button",pressed(state.verdict===true))+
        button("no","見なおす","quiet-button",pressed(state.verdict===false)):"";
    const previous=state.step?"<p>検算の 式　"+formulas(q)[q.slot]+(state.step===2?" ＝ "+sum(q):"")+"</p>":"";
    return previous+field+(group?'<div class="subcheck-actions" role="group" aria-label="答えの 選択">'+group+'</div>':"")+
      '<div class="subcheck-actions">'+button("check","たしかめる","primary")+chartAction+'</div>';
  }

  function correction(q){
    const checked=q.given+" ＋ "+q.taken+" ＝ "+sum(q);
    const original=q.whole+" − "+q.taken+" ＝ "+(q.whole-q.taken);
    const note=matches(q)?"たした 数が 元の 数と 同じなので、答えは 合っています。":
      "たすと "+sum(q)+"になり、元の 数 "+q.whole+"に もどりません。出ていた 答え "+q.given+"は 直します。";
    return '<div class="subcheck-summary"><p>'+note+'</p><p>検算した 式　'+checked+'</p>'+
      '<p class="subcheck-equation" data-read-question>正しい 式　'+original+'</p></div>';
  }

  function render(focus){
    const q=row(),s=stage();
    panel.innerHTML='<a class="back-link" href="#subtraction-check">れんしゅうを えらぶ</a>'+
      '<h2 id="stage-title" tabindex="-1">'+s.title+'</h2>'+
      (q?'<small>'+(state.model>=0?"べつの みほん":(state.results.length+1)+" / "+s.rows.length+"もん")+'</small>':"")+
      '<h3 id="subcheck-prompt" tabindex="-1">'+spoken()+'</h3>'+
      (q?(state.done?correction(q):'<p class="subcheck-equation" data-read-question>'+equation(q)+'</p>')+
        (state.showChart?chart(q):"")+actions(q)+'<p class="carry-status" role="status">'+state.status+'</p>':
        '<p>さいしょから じぶんで できた '+state.results.filter(Boolean).length+' / '+s.rows.length+'もん</p>'+
        (!s.solo?'<a class="primary" href="#subtraction-check/2">自分で 検算する</a> ':"")+button("restart","はじめから"));
    const input=panel.querySelector("#subcheck-answer");if(input)input.value=state.text;
    if(focus)(panel.querySelector("#"+focus)||panel.querySelector("#subcheck-prompt")).focus();
  }

  function check(q){
    if(state.step===0){
      if(state.choice===null){state.status="式を 一つ えらぼう。";return "subcheck-formula-0";}
      if(state.choice!==q.slot){
        state.status="答えとして 出た数に、引いた 数を もどす 式を さがそう。";
      } else {state.step=1;say(spoken());return "subcheck-answer";}
    } else if(state.step===1){
      const n=parse(state.text);
      if(n===null){state.status="たした 答えを 数字で 書こう。";return "subcheck-answer";}
      if(n!==sum(q)){state.status="二つの 数を たし直そう。";}
      else{state.step=2;say(spoken());return "subcheck-yes";}
    } else {
      if(state.verdict===null){state.status="答えが 合っているか、えらぼう。";return "subcheck-yes";}
      if(state.verdict!==matches(q)){state.status="たした 答えと はじめの 数が、同じか くらべよう。";}
      else{state.done=true;say(spoken());return "subcheck-next";}
    }
    state.helped=true;
    say(state.status);
    return state.step===0?"subcheck-formula-"+state.choice:state.step===1?"subcheck-answer":"subcheck-yes";
  }

  function click(event){
    const control=event.target.closest("button[id^=subcheck-]");
    if(!control||control.disabled)return;
    const action=control.id.slice(9);
    let focus=control.id;
    state.status="";
    if(action.startsWith("formula-"))state.choice=Number(action.at(-1));
    else switch(action){
      case "restore":state.restored=true;focus=state.model===0?"subcheck-example-next":state.model===1?"subcheck-begin":"subcheck-check";break;
      case "example-next":state=fresh([],1);focus="subcheck-prompt";say(spoken());break;
      case "begin":state=fresh();focus="subcheck-prompt";say(spoken());break;
      case "diagram":state.showChart=true;state.helped=true;focus="subcheck-restore";break;
      case "yes":case "no":state.verdict=action==="yes";break;
      case "check":focus=check(row());break;
      case "next":state=fresh([...state.results,!state.helped],-1,!stage().solo);focus="subcheck-prompt";say(spoken());break;
      case "restart":state=fresh([],-1,!stage().solo);focus="subcheck-prompt";say(spoken());break;
      default:return;
    }
    save();render(focus);
  }

  function route(app,requested,speak,shouldFocus){
    say=speak;
    index=requested===undefined?undefined:Math.max(0,Math.min(requested,stages.length-1));
    const saved=read();
    app.innerHTML='<section class="lesson-panel subcheck-lesson" aria-label="'+title+'"></section>';
    panel=app.firstElementChild;
    if(index===undefined){
      panel.innerHTML='<a class="back-link" href="#home">もくじへ</a><h2 id="stage-title" tabindex="-1">'+title+'</h2>'+
        '<ul class="group-menu">'+stages.map((s,i)=>'<li><a href="#subtraction-check/'+(i+1)+'">'+s.title+'</a> <small>'+
          (saved[i]?.results.length||0)+' / '+s.rows.length+'もん</small></li>').join("")+'</ul>';
      if(shouldFocus)panel.querySelector("#stage-title").focus({preventScroll:true});
      return null;
    }
    const solo=stage().solo;
    state=saved[index]||fresh([],solo?-1:0,!solo);
    panel.addEventListener("click",click);
    panel.addEventListener("input",event=>{
      if(event.target.id==="subcheck-answer"){state.text=event.target.value;save();}
    });
    panel.addEventListener("keydown",event=>{
      if(event.target.id==="subcheck-answer"&&event.key==="Enter"&&!event.isComposing){
        event.preventDefault();panel.querySelector("#subcheck-check").click();
      }
    });
    render(shouldFocus?"stage-title":"");
    if(shouldFocus)say(spoken());
    return index;
  }
  return {route,spoken};
})();
