"use strict";

const StatStudyStepsData=(()=>{
  const title="調査の 次の 一手";
  const topic="tb-d5-stat-cycle";
  const phases=["問い","計画","集める","比べる","まとめる"];
  const scene=(scope,purpose,items,groups,start,positions)=>({scope,purpose,items,groups,start,positions});
  const example=scene("5年1組","休み時間の 遊び",["なわとび","ドッジボール"],[[2,1],[1,2],[3,1]],0,[0,2,1,0,2]);
  const stages=[
    {title:"順を たどって 調べる",topics:[topic],rows:[
      scene("5年2組","読みたい 本の 種類",["物語","図鑑"],[[1,3],[2,2],[3,1]],0,[1,0,2,0,1]),
      scene("図書係","次の おすすめコーナー",["科学","歴史"],[[1,2],[2,2],[1,3]],1,[0,2,1,0,2]),
      scene("5年3組","教室で 育てたい 花",["ひまわり","あさがお"],[[3,2],[2,2],[3,1]],2,[1,0,0,2,1]),
    ]},
    {title:"次に することを 自分で 決める",topics:[topic],solo:true,rows:[
      scene("5年4組","学級会で やりたい 活動",["クイズ","しおり作り"],[[2,1],[1,3],[2,3]],1,[0,1,2,0,2]),
      scene("図工クラブ","使いたい 材料",["色紙","毛糸"],[[4,2],[2,3],[3,1]],2,[0,2,1,0,1]),
      scene("放送委員会","次の 放送で 紹介したい 話題",["給食","行事"],[[2,2],[2,3],[2,1]],3,[1,0,1,2,0]),
    ]},
  ];
  const totals=(q,groups=q.groups.map((_,i)=>i))=>q.items.map((_,i)=>groups.reduce((n,j)=>n+q.groups[j][i],0));
  const winner=q=>{
    const [a,b]=totals(q);
    return a===b?-1:Number(b>a);
  };
  const question=q=>q.scope+"では、「"+q.items.join("」と「")+"」の どちらを 選ぶ人が 多い？";
  const plan=q=>q.scope+"で、同じ 質問をし、1人1票ずつ 集める。";
  const result=q=>winner(q)<0?q.scope+"では、二つの 票は 同じ 数だった。":
    q.scope+"では、「"+q.items[winner(q)]+"」を 選んだ人が 多かった。";
  function actions(q,phase){
    const pairs=[
      [question(q),"何を 調べるか 決めずに、票を 数える。","まだ 聞いていないのに、結果を 発表する。"],
      [plan(q),"答えが 同じ人にだけ 聞く。","質問を 決めずに、答えを 集め始める。"],
      ["班ごとの 票を 集め、表に 記録する。","表を 作る前に、答えが 多そうな 方を 決める。","集めた 票を 数えずに、まとめを 書く。"],
      ["項目ごとに 票の 合計を 出して 比べる。","最後の 班の 票だけで、全体を 比べる。","どちらが 多いか 調べずに、理由を 書く。"],
      [result(q),"ほかの 学校でも、同じ 結果だと 言える。","選んだ 理由まで 分かったと 言える。"],
    ][phase];
    const right=q.positions[phase];
    return {options:pairs.map((_,i)=>pairs[(i-right+pairs.length)%pairs.length]),right};
  }
  return {title,topic,phases,example,stages,totals,winner,question,plan,result,actions};
})();
if(typeof module!=="undefined")module.exports=StatStudyStepsData;

const StatStudyStepsLesson=(()=>{
  const {title,phases,example,stages,totals,winner,question,plan,result,actions}=StatStudyStepsData;
  const key="sansu-hitotsuzutsu-stat-study-steps-v1";
  let panel,index,state,say;
  const read=()=>{
    try{return JSON.parse(LessonRuns.storage.getItem(key))||{};}catch{return {};}
  };
  const save=()=>{
    try{LessonRuns.storage.setItem(key,JSON.stringify({...read(),[index]:state}));}catch{}
  };
  const stage=()=>stages[index];
  const row=()=>state.model?example:stage()?.rows[state.results.length];
  function fresh(results=[],model=false){
    const item=model?example:stage().rows[results.length];
    const phase=item?.start||0;
    return {results,model,phase,batches:phase>=3?item.groups.map((_,i)=>i):[],mode:"choose",
      pick:null,selection:null,status:"",helped:false,done:false,visibleHint:false};
  }
  const button=(id,label,cls="quiet-button",attrs="")=>
    '<button type="button" id="study-'+id+'" class="'+cls+'"'+attrs+'>'+label+'</button>';
  const pressed=value=>' aria-pressed="'+value+'"';

  function spoken(){
    if(index===undefined)return title;
    if(!row())return "れんしゅう おしまい。";
    if(state.done)return "調べたことが まとまったね。";
    if(state.mode==="collect")return "各班の 票を 表に 入れよう。";
    if(state.mode==="compare")return "二つの 合計を 比べよう。同じなら「同じ」を えらぼう。";
    if(state.model)return actions(row(),state.phase).options[actions(row(),state.phase).right];
    return "今の ところから、次に 何を する？";
  }

  function timeline(){
    return '<ol class="study-timeline" aria-label="調査の 順番">'+phases.map((label,i)=>
      '<li'+(i===state.phase?' aria-current="step"':"")+'>'+label+'</li>').join("")+'</ol>';
  }
  function table(item){
    if(state.phase<2)return "";
    const columns=item.items.map(name=>'<th scope="col">'+name+'</th>').join("");
    const completed=state.batches.length===item.groups.length;
    const rows=item.groups.map((group,i)=>{
      const there=state.batches.includes(i);
      return '<tr><th scope="row">'+(i+1)+'班</th>'+group.map(n=>'<td>'+(there?n:"―")+'</td>').join("")+'</tr>';
    }).join("");
    return '<table class="study-table"><caption>選んだ 人数（人）</caption><thead><tr><th scope="col">班</th>'+columns+
      '</tr></thead><tbody>'+rows+'</tbody><tfoot><tr><th scope="row">合計</th>'+
      item.items.map((_,i)=>'<td>'+(completed?totals(item,state.batches)[i]:"―")+'</td>').join("")+'</tr></tfoot></table>';
  }
  function context(item){
    const parts=[
      '<p><strong>調べること</strong>　'+item.purpose+'（'+item.scope+'）</p>',
      state.phase>=1?'<p><strong>問い</strong>　'+question(item)+'</p>':"",
      state.phase>=2?'<p><strong>計画</strong>　'+plan(item)+'</p>':"",
      table(item),
    ];
    return '<section class="study-context" aria-label="今までに できたこと">'+parts.join("")+'</section>';
  }
  const hint=[
    "先に、誰の 何を 調べたいか を 問いに しよう。",
    "答えを 集める 前に、誰に どう聞くかを 決めよう。",
    "決めた 聞き方で、実際の 答えを 集めて 記録しよう。",
    "そろった 票を、項目ごとに 合計して 比べよう。",
    "比べた 結果を、調べた 人の 範囲で 言葉に しよう。",
  ];
  const compareFeedback="表の いちばん 下にある 二つの 合計を 比べよう。";

  function controls(item){
    if(state.done)return button("next",state.model?"れんしゅうへ":"つぎへ","primary");
    if(state.mode==="collect")return '<div class="study-actions">'+item.groups.map((_,i)=>
      button("batch-"+i,(i+1)+"班の 票を 記録する","quiet-button",state.batches.includes(i)?" disabled":"")).join("")+
      button("collected","記録を たしかめる","primary")+'</div>';
    if(state.mode==="compare"){
      const labels=[...item.items,"同じ"];
      return '<div class="study-actions" role="group" aria-label="合計の 比較">'+labels.map((label,i)=>
         button("compare-"+i,label,"quiet-button",pressed(state.selection===i))).join("")+
         button("compared","たしかめる","primary")+'</div>';
    }
    if(state.model)return button("model-action","この 手順を やってみる","primary");
    return '<div class="study-choices" role="group" aria-label="次の 行動">'+actions(item,state.phase).options.map((label,i)=>
      button("pick-"+i,label,"quiet-button",pressed(state.pick===i))).join("")+'</div>'+
      '<div class="study-actions">'+button("check","たしかめる","primary")+
        (!stage().solo?button("hint",state.visibleHint?"ヒントを とじる":"ヒント","quiet-button",' aria-expanded="'+state.visibleHint+'"'):"")+'</div>';
  }

  function render(focus){
    const item=row(),s=stage();
    const helpers=state.visibleHint&&!state.done?'<p class="carry-help" id="study-help" tabindex="-1">'+hint[state.phase]+'</p>':"";
    panel.innerHTML='<a class="back-link" href="#stat-study-steps">れんしゅうを えらぶ</a>'+
      '<h2 id="stage-title" tabindex="-1">'+s.title+'</h2>'+
      (item?'<small>'+(state.model?"べつの みほん":(state.results.length+1)+" / "+s.rows.length+"もん")+'</small>':"")+
      '<h3 id="study-prompt" tabindex="-1">'+spoken()+'</h3>'+
      (item?(!s.solo?timeline():"")+context(item)+(state.done?'<p>'+result(item)+'</p>':"")+
        controls(item)+helpers+'<p class="carry-status" role="status">'+state.status+'</p>':
        '<p>さいしょから じぶんで できた '+state.results.filter(Boolean).length+' / '+s.rows.length+'もん</p>'+
        (!s.solo?'<a class="primary" href="#stat-study-steps/2">次の 一手を 自分で 決める</a> ':"")+button("restart","はじめから"));
    if(focus)(panel.querySelector("#"+focus)||panel.querySelector("#study-prompt")).focus();
  }

  function advance(){
    if(state.phase===4){state.done=true;say(spoken());return "study-next";}
    state.phase++;state.mode="choose";state.pick=null;state.visibleHint=false;
    say(spoken());
    return "study-prompt";
  }
  function takeAction(){
    if(state.phase===2){state.mode="collect";say(spoken());return "study-batch-0";}
    if(state.phase===3){state.mode="compare";say(spoken());return "study-compare-0";}
    return advance();
  }

  function click(event){
    const target=event.target.closest("button[id^=study-]");
    if(!target||target.disabled)return;
    const id=target.id.slice(6);
    let focus=target.id;
    const item=row();
    state.status="";
    if(id.startsWith("pick-"))state.pick=Number(id.at(-1));
    else if(id.startsWith("compare-"))state.selection=Number(id.at(-1));
    else if(id.startsWith("batch-")){
      state.batches.push(Number(id.at(-1)));
      const next=item.groups.findIndex((_,i)=>!state.batches.includes(i));
      focus=next<0?"study-collected":"study-batch-"+next;
    } else switch(id){
      case "hint":
        state.helped=true;state.visibleHint=!state.visibleHint;
        if(state.visibleHint)focus="study-help";
        break;
      case "model-action":focus=takeAction();break;
      case "check":
        if(state.pick===null){state.status="次に することを 一つ えらぼう。";break;}
        if(state.pick!==actions(item,state.phase).right){
          state.helped=true;state.status=stage().solo?"今ある 問いや 記録を 見て、もう一度 考えよう。":hint[state.phase];
          break;
        }
        focus=takeAction();break;
      case "collected":
        if(state.batches.length!==item.groups.length){state.status="表に 入れていない 班が あるね。";break;}
        focus=advance();break;
      case "compared":{
        if(state.selection===null){state.status="合計を比べて 一つ えらぼう。";break;}
        const expected=winner(item)<0?2:winner(item);
        if(state.selection!==expected){state.helped=true;state.status=compareFeedback;break;}
        focus=advance();break;
      }
      case "next":
        state=state.model?fresh():fresh([...state.results,!state.helped]);
        focus="study-prompt";say(spoken());break;
      case "restart":state=fresh();focus="study-prompt";say(spoken());break;
      default:return;
    }
    if(state.status)say(state.status);
    save();render(focus);
  }

  function route(app,requested,speak,shouldFocus){
    say=speak;
    index=requested===undefined?undefined:Math.max(0,Math.min(requested,stages.length-1));
    const saved=read();
    app.innerHTML='<section class="lesson-panel study-lesson" aria-label="'+title+'"></section>';
    panel=app.firstElementChild;
    if(index===undefined){
      panel.innerHTML='<a class="back-link" href="#home">もくじへ</a><h2 id="stage-title" tabindex="-1">'+title+'</h2>'+
        '<ul class="group-menu">'+stages.map((s,i)=>'<li><a href="#stat-study-steps/'+(i+1)+'">'+s.title+'</a> <small>'+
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
