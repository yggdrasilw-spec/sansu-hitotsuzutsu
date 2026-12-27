"use strict";
const GraphPerspectiveLesson=(()=>{
  const data=GraphPerspectiveData;
  const phases=["axis","sort","table","graph","claim"];
  const directions={
    axis:"何で 分けると、知りたいことが 分かる？",
    sort:"札を えらんで、なかまの わくに おこう。",
    table:"なかまの 数を 表に 書こう。",
    graph:"表を 見て、1まいに しるしを 1つ つけよう。",
    claim:"いちばん 多い なかまを すべて えらび、数を 書こう。",
  };
  const feedback={
    absent:"えらぶものと、書くところを たしかめよう。",
    criterion:"何を 同じにして まとめるか、問題を もう一度 読もう。",
    missing:"まだ うまっていない ところが あるよ。",
    sort:"今の 分け方で、札の 同じ ところを 見よう。",
    zero:"ない なかまは、何まいになるかな。",
    double:"同じ 札を 2回 数えていないか、たしかめよう。",
    table:"なかまと 数を もう一度 たしかめよう。",
    format:"数字を 一つ 入れよう。",
    graph:"表の 数と、しるしの 数を 見くらべよう。",
    gap:"左から つめて、すき間を あけずに つけよう。",
    tie:"いちばん 多い 数と 同じ なかまも えらぼう。",
    conclusion:"しるしが いちばん 多い なかまを 見直そう。",
    evidence:"えらんだ なかまの しるしを 一つずつ 数えよう。",
  };
  const hints={
    axis:"はこや ふくろに 入れるとき、そろえるのは 色かな、形かな。",
    sort:"色で 分けるときは 色の 名前、形で 分けるときは 形の 名前を 見よう。",
    table:"一つの わくだけを 数えて、その なまえの 行に 書こう。",
    graph:"なまえの 行を そろえよう。表が 3なら、左から しるしを 3つ。",
    claim:"左からの しるしが いちばん 長い 行を 見よう。同じ 長さの 行も あるかな。",
  };
  const button=(id,label,main=false,attrs="")=>'<button id="view-'+id+'" type="button" class="'+
    (main?"primary":"quiet-button")+'" data-view="'+id+'" '+attrs+'>'+label+'</button>';
  const selected=value=>'aria-pressed="'+value+'"';
  const escape=value=>value.replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
  function route(host,requested,speak,shouldFocus) {
    const key="sansu-hitotsuzutsu-graph-perspective-v1";
    let book={};
    try{book=JSON.parse(LessonRuns.storage.getItem(key))||{};}catch{}
    const index=Math.max(0,Math.min(data.stages.length-1,requested??book.resume??0));
    const stage=LessonRuns.order(data.stages[index]), guided=!stage.independent;
    book.resume=index;
    book.stages??={};
    const saved=book.stages[index]??={item:0,round:0,results:[]};
    const row=()=>stage.rows[saved.item];
    const goal=()=>row().goals[saved.round];
    const phase=()=>phases[saved.phase];
    const model=()=>data.problem(row(),goal().axis);
    function begin() {
      Object.assign(saved,{phase:0,axis:null,card:null,sorted:row().cards.map(()=>null),numbers:["","",""],
        grid:[data.emptyColumn(),data.emptyColumn(),data.emptyColumn()],choices:[],amount:"",
        moves:[],issues:[],hint:false,open:false,note:"",done:false});
    }
    if(!saved.moves)begin();
    const write=()=>{try{LessonRuns.storage.setItem(key,JSON.stringify(book));}catch{}};
    host.innerHTML='<div class="unit-bar view-unit"><a class="back-link" href="#home">もくじ</a><h1>'+data.title+'</h1></div>'+
      '<section class="lesson-panel" aria-labelledby="stage-title"><div class="lesson-header"><h2 id="stage-title">'+stage.title+
      '</h2><div class="progress" id="view-progress"></div></div><div id="view-exercise"></div></section>'+
      '<details class="steps"><summary>やる ところを えらぶ</summary><div class="step-list">'+data.stages.map((s,i)=>
        '<a class="step-button" href="#graph-perspective/'+(i+1)+'"'+(i===index?' aria-current="step"':'')+'>'+s.title+'</a>').join("")+'</div></details>';
    const exercise=host.querySelector("#view-exercise");

    function card(q,i) {
      const [color,shape]=q.cards[i];
      return '<b class="view-mark view-color-'+color+'" aria-hidden="true">'+data.marks[shape]+'</b><span>'+
        data.colors[color]+'・'+data.shapes[shape]+'</span>';
    }
    const exampleSet={cards:[[0,0],[0,1],[1,1],[2,1]]};
    const exampleStep=()=>saved.intro??0;
    const showIntro=()=>guided&&exampleStep()<2&&!saved.complete&&!saved.item&&!saved.round&&!saved.phase&&
      saved.axis===null&&!saved.moves.length&&!saved.issues.length&&!saved.hint;
    function workedExample() {
      const axis=index===0?Number(exampleStep()===0):exampleStep();
      const introText=index===0?
        ["形の たなを 調べるなら、色が ちがっても 同じ 形の 札を まとめるよ。","色の はこを 調べるときは、同じ 色を まとめるよ。"]:
        ["この 4まいを 色で 分けると、赤が 2まいで いちばん 多いね。","同じ 4まいを 形で 分けると、三角が 3まい。分け方で けっかが かわるよ。"];
      const m=data.problem(exampleSet,axis);
      const bins=m.names.map((name,group)=>'<div class="view-bin"><strong>'+name+' '+m.counts[group]+'まい</strong><div class="view-sorted">'+
        exampleSet.cards.map((values,i)=>values[axis]===group?'<span class="view-card">'+card(exampleSet,i)+'</span>':"").join("")+'</div></div>').join("");
      return '<div class="question graph-perspective"><small>べつの 札の 見本</small><h3 id="view-prompt" tabindex="-1">'+introText[exampleStep()]+'</h3>'+
        '<div class="view-bins" aria-label="'+data.axes[axis]+'で 分けた 札">'+bins+'</div>'+
        button("intro",exampleStep()?"れんしゅうへ":index===0?"色の はこも 見る":"形で 分け直す",true,'data-action-cue="action"')+'</div>';
    }
    function stock(q,interactive) {
      const cards=q.cards.map((_,i)=>interactive
        ? saved.sorted[i]===null?button("card-"+i,card(q,i),false,selected(saved.card===i)):""
        : '<span class="view-card">'+card(q,i)+'</span>').join("");
      return '<div class="view-stock" aria-label="もとの札">'+(cards||'<p>ぜんぶの 札を おいたよ。</p>')+'</div>';
    }
    function bins(q,p,interactive) {
      return '<div class="view-bins">'+p.names.map((name,i)=>'<div class="view-bin">'+
        (interactive?button("bin-"+i,name+"に おく"):'<strong>'+name+'</strong>')+
        '<div class="view-sorted">'+q.cards.map((_,n)=>saved.sorted[n]!==i?"":interactive?
          button("undo-"+n,card(q,n),false,'aria-label="'+data.colors[q.cards[n][0]]+'・'+data.shapes[q.cards[n][1]]+'の札をもどす"'):
          '<span class="view-card">'+card(q,n)+'</span>').join("")+'</div></div>').join("")+'</div>';
    }
    function table(p,interactive) {
      return '<table class="view-table"><caption>札の 数（まい）</caption><thead><tr><th scope="col">なかま</th><th scope="col">数</th></tr></thead><tbody>'+
        p.names.map((name,i)=>'<tr><th scope="row">'+name+'</th><td>'+(interactive?
          '<input type="text" id="view-value-'+i+'" aria-label="'+name+'の数" inputmode="numeric" autocomplete="off" maxlength="2" data-number="'+i+'" value="'+escape(saved.numbers[i])+'">':
          escape(saved.numbers[i]))+'</td></tr>').join("")+'</tbody></table>';
    }
    function chart(p,editable) {
      return '<div class="view-chart" role="group" aria-label="札の 数の 図">'+p.names.map((name,i)=>{
        const marks=saved.grid[i];
        const label=editable?name:name+" "+marks.filter(Boolean).length+"まい";
        return '<div class="view-bar"><strong>'+label+'</strong><div>'+marks.map((on,j)=>editable?
          button("dot-"+i+"-"+j,on?"●":"○",false,selected(on)+' aria-label="'+name+'の '+(j+1)+'番めの しるし"'):
          '<span class="view-dot" aria-hidden="true">'+(on?"●":"○")+'</span>').join("")+'</div></div>';
      }).join("")+'</div>';
    }
    function task(q,p) {
      switch(phase()){
      case "axis":
        return stock(q,false)+'<fieldset class="view-field"><legend>分け方</legend><div class="action-row">'+
          data.axes.map((axis,n)=>button("axis-"+n,axis+"で 分ける",false,selected(saved.axis===n))).join("")+'</div></fieldset>';
      case "sort":
        return stock(q,true)+bins(q,p,true);
      case "table":
        return bins(q,p,false)+table(p,true);
      case "graph":
        return table(p,false)+chart(p,true);
      default:
        return chart(p,false)+(saved.done?"":'<fieldset class="view-field"><legend>いちばん 多い なかま</legend><div class="action-row">'+
          p.names.map((name,n)=>button("claim-"+n,name,false,selected(saved.choices.includes(n)))).join("")+
          '</div><label class="view-amount">その 数（まい）<input id="view-amount" type="text" inputmode="numeric" maxlength="2" autocomplete="off" value="'+escape(saved.amount)+'"></label></fieldset>');
      }
    }
    function render(focus) {
      const q=row();
      const progress=host.querySelector("#view-progress");
      progress.hidden=showIntro();
      progress.textContent=(saved.item+1)+" / "+stage.rows.length+
        (q.goals.length>1?" ・ 分け方 "+(saved.round+1)+" / "+q.goals.length:"");
      if(saved.complete) {
        const count=label=>saved.results.filter(record=>record.outcome===label).length;
        exercise.innerHTML='<div class="complete"><h3 id="view-prompt" tabindex="-1">できたこと</h3><p>自力 '+count("independent")+
          '回 ・ 見直して正解 '+count("retry")+'回 ・ 練習 '+count("practice")+'回</p><div class="action-row">'+button("again","もう一度")+
          (index<data.stages.length-1?'<a class="primary" href="#graph-perspective/'+(index+2)+'">次のステップ</a>':
            '<a class="primary" href="#grade/2/graph-perspective">れんしゅうを えらぶ</a>')+'</div></div>';
      }else if(showIntro()){
        exercise.innerHTML=workedExample();
      }else{
        exercise.innerHTML='<form class="question graph-perspective"><p class="view-context">'+q.context+'</p><h3 id="view-prompt" tabindex="-1" data-read-question>'+goal().prompt+
          '</h3><p class="view-direction" id="view-direction" tabindex="-1">'+directions[phase()]+'</p>'+
          task(q,model())+'<p id="view-status" class="result-slot" role="status"'+(saved.done?' data-kind="success"':'')+'>'+saved.note+'</p>'+
          '<div class="action-row">'+(saved.done?button("next",saved.round+1<q.goals.length?"別の 分け方へ":"次へ",true):
            (guided?button("hint","手がかり",false,'aria-expanded="'+saved.open+'" aria-controls="view-help"'):"")+
            '<button id="view-check" type="submit" class="primary">たしかめる</button>')+'</div>'+
          (guided&&!saved.done?'<p id="view-help"'+(saved.open?"":" hidden")+'>'+hints[phase()]+'</p>':"")+'</form>';
      }
      if(focus)exercise.querySelector("#view-"+focus)?.focus({preventScroll:true});
    }
    function fail(code){
      saved.issues.push({phase:phase(),code});
      saved.note=feedback[code];
    }
    function check(){
      const result=data.verdict(row(),phase(),saved,goal());
      if(result.code!=="ok"){fail(result.code);return "check";}
      if(phase()!=="claim"){
        saved.phase++;saved.open=false;saved.note="";
        return "direction";
      }
      const p=model();
      saved.note=saved.choices.map(i=>p.names[i]).join("と")+"が いちばん 多く、"+saved.amount.normalize("NFKC").trim()+"まい。";
      saved.results.push({id:row().id,axis:saved.axis,round:saved.round,outcome:guided?"practice":saved.issues.length?"retry":"independent",
        hint:saved.hint,issues:saved.issues,moves:saved.moves,sorted:saved.sorted,numbers:saved.numbers,
        grid:saved.grid,conclusion:{groups:saved.choices,amount:saved.amount}});
      saved.done=true;
      return "next";
    }
    exercise.addEventListener("input",event=>{
      if(saved.done)return;
      if(event.target.id==="view-amount")saved.amount=event.target.value;
      else if(event.target.dataset.number!==undefined)saved.numbers[Number(event.target.dataset.number)]=event.target.value;
      else return;
      write();
    });
    exercise.addEventListener("submit",event=>{
      event.preventDefault();
      if(saved.done)return;
      const focus=check();
      write();render(focus);
      if(focus==="direction")speak(directions[phase()]);
    });
    exercise.addEventListener("click",event=>{
      const action=event.target.closest("[data-view]")?.dataset.view;
      if(!action)return;
      let focus=action;
      const [type,a,b]=action.split("-");
      if(action==="intro"&&showIntro()){
        saved.intro=exampleStep()+1;focus="prompt";
      }else if(action==="again"){
        saved.item=0;saved.round=0;saved.complete=false;saved.results=[];saved.intro=2;begin();focus="prompt";
      }else if(action==="next"&&saved.done){
        if(saved.round+1<row().goals.length){saved.round++;begin();}
        else if(saved.item+1<stage.rows.length){saved.item++;saved.round=0;begin();}
        else saved.complete=true;
        focus="prompt";
      }else if(saved.done)return;
      else if(action==="hint"&&guided){
        saved.open=!saved.open;saved.hint ||= saved.open;
      }else if(type==="axis"&&phase()==="axis"){
        saved.axis=Number(a);saved.moves.push({axis:saved.axis});
      }else if(type==="card"&&phase()==="sort"){
        saved.card=Number(a);
      }else if(type==="bin"&&phase()==="sort"){
        if(saved.card===null)fail("absent");
        else{
          saved.sorted[saved.card]=Number(a);
          saved.moves.push({card:saved.card,group:Number(a)});
          saved.card=null;saved.note="";
          const next=saved.sorted.indexOf(null);
          focus=next<0?"check":"card-"+next;
        }
      }else if(type==="undo"&&phase()==="sort"){
        saved.sorted[Number(a)]=null;saved.moves.push({undo:Number(a)});saved.card=Number(a);
        focus="card-"+a;
      }else if(type==="dot"&&phase()==="graph"){
        saved.grid[Number(a)][Number(b)]=!saved.grid[Number(a)][Number(b)];
        saved.moves.push({mark:[Number(a),Number(b)],on:saved.grid[Number(a)][Number(b)]});
      }else if(type==="claim"&&phase()==="claim"){
        const n=Number(a);
        saved.choices=saved.choices.includes(n)?saved.choices.filter(choice=>choice!==n):[...saved.choices,n];
      }else return;
      write();render(focus);
      if(focus==="prompt")speak(exercise.querySelector("#view-prompt").textContent);
    });
    write();render(shouldFocus?"prompt":null);
    if(shouldFocus)speak(exercise.querySelector("#view-prompt").textContent);
    return index;
  }
  return {route};
})();
