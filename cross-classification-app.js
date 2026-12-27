"use strict";
const CrossClassificationLesson=(()=>{
  const data=CrossClassificationData;
  const allPhases=["plan","kind","sort","table","read"];
  const messages={
    two:"記録から使うことを 二つ えらぼう。",
    criteria:"調べたいことに出てくる 二つの手がかりを 見よう。",
    choose:"使う 表やグラフを 一つ えらぼう。",
    kind:"二つの 手がかりが 重なるところを 見つけられるものを えらぼう。",
    unplaced:"まだ 表に おいていない 札が あるよ。",
    intersection:"札の 二つの 手がかりと、行と列の 名前を 見くらべよう。",
    blank:"空いている ところに 数を 入れよう。",
    format:"数字だけで 書こう。",
    zero:"1枚もない ところには、ないことが 分かる 数を 書こう。",
    count:"わくごとに、札の 枚数を 数え直そう。",
    marginal:"一つの 手がかりだけの 合計になっているよ。もう一つの 条件も 合わせて見よう。",
    "read-cell":"二つの 手がかりが 重なる わくを 見よう。",
    "read-total":"一つの 手がかりに 合う ところを 合わせよう。",
  };
  const instructions={
    plan:"調べたいことに 合う 手がかりを 二つ えらぼう。",
    kind:"二つの 手がかりを、何に まとめる？",
    sort:"札を 一つずつ、行と 列が 重なるところに おこう。",
    table:"札の 枚数を 表に 書こう。",
    read:"表を 使って、二つの 問いに 答えよう。",
  };
  const hintText={
    plan:"何を くらべるかを 読み、札に ある 手がかりから 二つ えらぼう。",
    kind:"わくの 上と 左に、別々の 手がかりを 書けるものを 考えよう。",
    sort:"札で、表の 左と 同じ 名前を 一つ、上と 同じ 名前を 一つ さがそう。",
    table:"ほかの わくを まぜずに、一つの わくだけを 数えよう。",
    read:"二つが そろうなら 一つの わく。一つだけが 条件なら、その 行か 列の 合計。",
  };
  const button=(id,label,main=false,attributes="")=>'<button type="button" id="cross-'+id+
    '" data-cross="'+id+'" class="'+(main?"primary":"quiet-button")+'" '+attributes+'>'+label+'</button>';
  const pressed=state=>'aria-pressed="'+state+'"';
  const escape=value=>value.replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
  function route(host,requested,speak,shouldFocus){
    const key="sansu-hitotsuzutsu-cross-classification-v1";
    let book={};
    try{book=JSON.parse(LessonRuns.storage.getItem(key))||{};}catch{}
    const stages=data.stages;
    const index=Math.min(stages.length-1,Math.max(0,requested??book.resume??0));
    const stage=LessonRuns.order(stages[index]), guided=!stage.independent;
    book.resume=index;
    book.stages??={};
    const state=book.stages[index]??={item:0,results:[]};
    const row=()=>stage.rows[state.item];
    const phase=()=>allPhases[state.phase];
    function begin(){
      const q=row();
      Object.assign(state,{phase:stage.trial?2:0,chosen:stage.trial?[...q.axes]:[],kind:null,card:0,
        placed:q.records.map(()=>null),counts:["","","",""],answers:["",""],actions:[],issues:[],
        hint:false,open:false,note:"",done:false});
    }
    if(!state.actions)begin();
    const save=()=>{try{LessonRuns.storage.setItem(key,JSON.stringify(book));}catch{}};
    host.innerHTML='<div class="unit-bar cross-unit"><a class="back-link" href="#home">もくじ</a><h1>'+data.title+'</h1></div>'+
      '<section class="lesson-panel" aria-labelledby="stage-title"><div class="lesson-header"><h2 id="stage-title">'+stage.title+
      '</h2><div class="progress" id="cross-progress"></div></div><div id="cross-exercise"></div></section>'+
      '<details class="steps"><summary>やる ところを えらぶ</summary><div class="step-list">'+stages.map((s,i)=>
        '<a class="step-button" href="#cross-classification/'+(i+1)+'"'+(i===index?' aria-current="step"':'')+'>'+s.title+'</a>').join("")+'</div></details>';
    const exercise=host.querySelector("#cross-exercise");
    const targets=q=>q.axes.map((axis,i)=>q.fields[axis][1][q.targets[i]]);
    const prompt=q=>{
      const [a,b]=targets(q);
      return a+"で、"+b+"の 記録は 何件 あるか 調べよう。";
    };
    function input(id,label,value,group,i){
      return '<input type="text" id="cross-'+id+'" aria-label="'+label+'" data-cross-entry="'+group+'" data-index="'+i+
        '" inputmode="numeric" autocomplete="off" maxlength="2" value="'+escape(value)+'">';
    }
    function card(q,i){
      const record=q.records[i];
      return '<div class="cross-record" aria-live="polite"><strong>札 '+(i+1)+'</strong><ul>'+
        q.fields.map(([field,values],n)=>'<li>'+field+' <b>'+values[record[n]]+'</b></li>').join("")+'</ul></div>';
    }
    function matrix(q,mode){
      const [a,b]=state.chosen;
      const top=q.fields[b][1], left=q.fields[a][1];
      const counts=mode==="read"?data.matrix(q,state.chosen):null;
      const caption=q.fields[a][0]+"と "+q.fields[b][0]+"の 表";
      function content(i,j){
        const k=2*i+j, label=left[i]+"・"+top[j];
        if(mode==="sort"){
          const ids=state.placed.flatMap((value,n)=>value===k?[n+1]:[]);
          return button("put-"+k,"おく",false,'aria-label="'+label+'に おく"')+
            '<span class="cross-tokens" aria-label="札 '+ids.join("、")+'">'+ids.join("・")+'</span>';
        }
        if(mode==="table")return input("count-"+k,label+"の 件数",state.counts[k],"counts",k)+
          '<span class="cross-tokens">'+state.placed.filter(value=>value===k).length+'まい</span>';
        return String(counts[k]);
      }
      const rowContents=left.map((name,i)=>'<tr><th scope="row">'+name+'</th>'+top.map((_,j)=>'<td>'+content(i,j)+'</td>').join("")+
        (counts?'<td>'+String(counts[2*i]+counts[2*i+1])+'</td>':"")+'</tr>').join("");
      const sum=counts?'<tr><th scope="row">合計</th><td>'+String(counts[0]+counts[2])+'</td><td>'+String(counts[1]+counts[3])+
        '</td><td>'+q.records.length+'</td></tr>':"";
      return '<table class="cross-matrix"><caption>'+caption+'</caption><thead><tr><th scope="col">'+q.fields[a][0]+' / '+q.fields[b][0]+
        '</th>'+top.map(name=>'<th scope="col">'+name+'</th>').join("")+(counts?'<th scope="col">合計</th>':"")+'</tr></thead><tbody>'+rowContents+sum+'</tbody></table>';
    }
    function task(q){
      switch(phase()){
      case "plan":
        return card(q,0)+'<fieldset class="cross-options"><legend>使う 手がかり</legend><div class="action-row">'+
          q.fields.map(([label],i)=>button("axis-"+i,label,false,pressed(state.chosen.includes(i)))).join("")+'</div></fieldset>';
      case "kind":
        return '<fieldset class="cross-options"><legend>使う 表し方</legend><div class="action-row">'+
          data.fieldKinds.map((label,i)=>button("kind-"+i,label,false,pressed(state.kind===i))).join("")+'</div></fieldset>';
      case "sort":
        return '<div class="cross-cards" role="group" aria-label="札を えらぶ">'+q.records.map((_,i)=>
          button("card-"+i,String(i+1)+(state.placed[i]===null?"":" ✓"),false,pressed(state.card===i)+' aria-label="札 '+(i+1)+'"')).join("")+
          '</div>'+card(q,state.card)+matrix(q,"sort")+button("undo","一つ もどす",false,state.actions.some(action=>action.move&&!action.undone)?"":"disabled");
      case "table":
        return matrix(q,state.done?"read":"table");
      default: {
        const [a,b]=targets(q);
        return matrix(q,"read")+(state.done?"":'<div class="cross-answers"><label>'+a+'で、'+b+'の 記録'+
          input("answer-0",a+"で"+b+"の 件数",state.answers[0],"answers",0)+'</label><label>'+a+'の 記録の 全部'+
          input("answer-1",a+"の 全部の 件数",state.answers[1],"answers",1)+'</label></div>');
      }
      }
    }
    function render(focus){
      const q=row();
      host.querySelector("#cross-progress").textContent=(state.item+1)+" / "+stage.rows.length;
      if(state.complete){
        const count=outcome=>state.results.filter(result=>result.outcome===outcome).length;
        exercise.innerHTML='<div class="complete"><h3 id="cross-prompt" tabindex="-1">できたこと</h3><p>自力 '+count("independent")+
          '問 ・ 見直して正解 '+count("retry")+'問 ・ 練習 '+count("practice")+'問</p><div class="action-row">'+button("again","もう一度")+
          (index<stages.length-1?'<a class="primary" href="#cross-classification/'+(index+2)+'">次のステップ</a>':
            '<a class="primary" href="#grade/4/cross-classification">れんしゅうを えらぶ</a>')+'</div></div>';
      }else{
        exercise.innerHTML='<form class="question cross"><p>'+q.context+'</p><h3 id="cross-prompt" tabindex="-1" data-read-question>'+
          prompt(q)+'</h3><p tabindex="-1" id="cross-instruction">'+instructions[phase()]+'</p>'+task(q)+
          '<p id="cross-note" class="result-slot" role="status"'+(state.done?' data-kind="success"':'')+'>'+state.note+'</p><div class="action-row">'+
          (state.done?button("next","次へ",true):(guided?button("hint","手がかり",false,'aria-expanded="'+state.open+'" aria-controls="cross-help"'):"")+
          '<button type="submit" class="primary" id="cross-check">たしかめる</button>')+'</div>'+
          (guided&&!state.done?'<p id="cross-help"'+(state.open?"":" hidden")+'>'+hintText[phase()]+'</p>':"")+'</form>';
      }
      if(focus)exercise.querySelector("#cross-"+focus)?.focus({preventScroll:true});
    }
    function fail(code){
      state.issues.push({phase:phase(),code});
      state.note=messages[code];
    }
    function check(){
      const q=row(), issue=data.assess(q,phase(),state);
      if(issue){fail(issue);return "check";}
      const placementTrial=stage.trial&&phase()==="table";
      if(phase()!=="read"&&!placementTrial){state.phase++;state.open=false;state.note="";return "instruction";}
      state.done=true;
      if(placementTrial)state.note="全部で "+q.records.length+"件の 札を、行と 列で 整理できたね。";
      else{
        const [a,b]=targets(q), [part,total]=data.measures(q);
        state.note=a+"で、"+b+"は "+part+"件。"+a+"の 全部は "+total+"件。";
      }
      state.results.push({id:q.id,axes:state.chosen,display:state.kind,placements:state.placed,table:state.counts,answers:state.answers,
        issues:state.issues,hint:state.hint,actions:state.actions,outcome:guided?"practice":state.issues.length?"retry":"independent"});
      return "next";
    }
    exercise.addEventListener("input",event=>{
      const key=event.target.dataset.crossEntry;
      if(!key||state.done)return;
      state[key][Number(event.target.dataset.index)]=event.target.value;
      save();
    });
    exercise.addEventListener("submit",event=>{
      event.preventDefault();
      if(state.done)return;
      const focus=check();
      save();render(focus);
      if(focus==="instruction")speak(instructions[phase()]);
    });
    exercise.addEventListener("click",event=>{
      const action=event.target.closest("[data-cross]")?.dataset.cross;
      if(!action)return;
      const [kind,param]=action.split("-");
      const n=Number(param);
      let focus=action;
      if(action==="again"){
        state.item=0;state.complete=false;state.results=[];begin();focus="prompt";
      }else if(action==="next"&&state.done){
        if(state.item+1===stage.rows.length)state.complete=true;
        else {state.item++;begin();}
        focus="prompt";
      }else if(state.done)return;
      else if(action==="hint"&&guided){
        state.open=!state.open;state.hint ||= state.open;
      }else if(kind==="axis"&&phase()==="plan"){
        state.chosen=state.chosen.includes(n)?state.chosen.filter(i=>i!==n):[...state.chosen,n];
        state.actions.push({axes:[...state.chosen]});
      }else if(kind==="kind"&&phase()==="kind"){
        state.kind=n;state.actions.push({display:n});
      }else if(kind==="card"&&phase()==="sort"){
        state.card=n;
      }else if(kind==="put"&&phase()==="sort"){
        const i=state.card;
        state.actions.push({move:true,card:i,from:state.placed[i],to:n});
        state.placed[i]=n;
        const next=state.placed.indexOf(null);
        if(next>=0)state.card=next;
        else focus="check";
        state.note="";
      }else if(action==="undo"&&phase()==="sort"){
        const prior=state.actions.findLast(entry=>entry.move&&!entry.undone);
        if(!prior)return;
        prior.undone=true;state.placed[prior.card]=prior.from;state.card=prior.card;
        state.actions.push({undo:prior.card});
        focus="card-"+prior.card;
      }else return;
      save();render(focus);
      if(focus==="prompt")speak(exercise.querySelector("#cross-prompt").textContent);
    });
    save();render(shouldFocus?"prompt":null);
    if(shouldFocus)speak(exercise.querySelector("#cross-prompt").textContent);
    return index;
  }
  return {route};
})();
