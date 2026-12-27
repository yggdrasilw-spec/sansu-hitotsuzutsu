"use strict";
const RecordContextLesson=(()=>{
  const data=RecordContextData;
  const phases=["criterion","sort","table","graph","read"];
  const messages={
    choose:"一つ えらぼう。",
    criterion:"調べる 二つの なまえは、札の どこに 書いてあるかな。",
    unplaced:"分けていない 札が あるよ。",
    classification:"分け方に 合う ことばを、札と 表の 両方で 見よう。",
    blank:"空いている ところに 数を 書こう。",
    format:"数字だけで 書こう。",
    zero:"札が ない なかまも、表に 数を 書こう。",
    count:"同じ 行の 札だけを 数えよう。",
    "chart-axis":"表と 棒グラフの なまえを 見くらべよう。",
    "chart-values":"表の 数と、同じ なまえの 棒の 長さを 見くらべよう。",
    evidence:"二つの 棒を、目盛りが 表す 数で 読もう。",
    relation:"書いた 二つの 数を 見くらべよう。",
    difference:"二つの 数の 差を たしかめよう。",
  };
  const prompts={
    criterion:"札の どの ことばで 分ける？",
    sort:"同じ なかまの ところに 札を 一枚ずつ おこう。",
    table:"札を 数え、表に 数を 書こう。",
    graph:"できた 表と なまえも 数も 同じ 棒グラフは？",
    read:"二つの 数と、くらべた 結果を 書こう。",
  };
  const hints={
    criterion:"たとえば 曜日を くらべるなら、札の「いつ」を 見るよ。",
    sort:"今の 分け方で、札から 一つの ことばを 取り出そう。",
    table:"同じ なかまだけを 数えよう。ない なかまも 表に 書くよ。",
    graph:"表の 行と 棒の なまえを そろえ、先の 目盛りが 表の 数か 見よう。",
    read:"棒の 先が 表す 二つの 数を 読み、大きい方から 小さい方を ひこう。",
  };
  const button=(id,label,main=false,attributes="")=>'<button type="button" id="records-'+id+'" data-records="'+id+'" class="'+
    (main?"primary":"quiet-button")+'" '+attributes+'>'+label+'</button>';
  const pressed=state=>'aria-pressed="'+state+'"';
  const escape=value=>value.replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
  function route(host,requested,speak,shouldFocus){
    const key="sansu-hitotsuzutsu-record-context-v1";
    let book={};
    try{book=JSON.parse(LessonRuns.storage.getItem(key))||{};}catch{}
    const stages=data.stages;
    const index=Math.min(stages.length-1,Math.max(0,requested??book.resume??0));
    const stage=LessonRuns.order(stages[index]);
    book.resume=index;
    book.stages??={};
    const saved=book.stages[index]??={item:0,results:[]};
    const row=()=>stage.rows[saved.item];
    const phase=()=>phases[saved.phase];
    function begin(){
      Object.assign(saved,{phase:stage.trial?1:0,axis:stage.trial?row().axis:null,card:0,placed:row().records.map(()=>null),
        counts:["","",""],chart:null,answers:["","",""],relation:null,moves:[],issues:[],hint:false,open:false,note:"",done:false});
    }
    if(!saved.moves)begin();
    const store=()=>{try{LessonRuns.storage.setItem(key,JSON.stringify(book));}catch{}};
    host.innerHTML='<div class="unit-bar records-unit"><a class="back-link" href="#home">もくじ</a><h1>'+data.title+'</h1></div>'+
      '<section class="lesson-panel" aria-labelledby="stage-title"><div class="lesson-header"><h2 id="stage-title">'+stage.title+
      '</h2><div class="progress" id="records-progress"></div></div><div id="records-exercise"></div></section>'+
      '<details class="steps"><summary>やる ところを えらぶ</summary><div class="step-list">'+stages.map((s,i)=>
        '<a class="step-button" href="#record-context/'+(i+1)+'"'+(i===index?' aria-current="step"':'')+'>'+s.title+'</a>').join("")+'</div></details>';
    const panel=host.querySelector("#records-exercise");
    const pair=q=>q.pair.map(i=>q.fields[q.axis][1][i]);
    const question=q=>stage.trial? q.title+"を「"+q.fields[q.axis][0]+"」で 分けよう。":
      q.title+"。"+pair(q).join("と ")+"の 記録の 件数を くらべよう。";
    function input(group,i,name,value){
      return '<input type="text" id="records-'+group+'-'+i+'" inputmode="numeric" maxlength="2" autocomplete="off" aria-label="'+name+
        '" data-entry="'+group+'" data-index="'+i+'" value="'+escape(value)+'">';
    }
    function slip(q,i){
      const record=q.records[i];
      return '<div class="records-slip" aria-live="polite"><strong>札 '+(i+1)+'</strong><ul>'+
        q.fields.map(([name,labels],n)=>'<li>'+name+' <b>'+labels[record[n]]+'</b></li>').join("")+'</ul></div>';
    }
    function bins(q){
      const names=q.fields[saved.axis][1];
      return '<div class="records-deck" role="group" aria-label="札をえらぶ">'+q.records.map((_,i)=>
        button("card-"+i,String(i+1)+(saved.placed[i]===null?"":" ✓"),false,'aria-label="札 '+(i+1)+'" '+pressed(saved.card===i))).join("")+
        '</div>'+slip(q,saved.card)+'<div class="records-bins">'+names.map((label,group)=>{
          const ids=saved.placed.flatMap((mark,i)=>mark===group?[i+1]:[]);
          return '<div class="records-bin">'+button("put-"+group,label,false,'aria-label="'+label+'に おく"')+
            '<span aria-label="札 '+ids.join("、")+'">'+ids.join("・")+'</span></div>';
        }).join("")+'</div>'+button("undo","一つ もどす",false,saved.moves.some(move=>move.put&&!move.undone)?"":"disabled");
    }
    function table(q,editable){
      const [axis,names]=q.fields[saved.axis];
      return '<table class="records-table"><caption>'+axis+'で 分けた 表</caption><thead><tr><th scope="col">なまえ</th>'+
        '<th scope="col">札の 番号</th><th scope="col">件数</th></tr></thead><tbody>'+names.map((name,i)=>{
          const records=saved.placed.flatMap((group,k)=>group===i?[k+1]:[]);
          return '<tr><th scope="row">'+name+'</th><td>'+(records.join("・")||"なし")+'</td><td>'+
            (editable?input("counts",i,name+"の 件数",saved.counts[i]):escape(saved.counts[i]))+'</td></tr>';
        }).join("")+(editable?"":'<tr><th scope="row">合計</th><td></td><td>'+q.records.length+'</td></tr>')+'</tbody></table>';
    }
    function barChart(graph,cap,tick){
      const ticks=Array.from({length:cap/tick+1},(_,i)=>tick*i);
      const description=graph.labels.map((label,i)=>label+" "+graph.values[i]+"件").join("、")+"。1目盛り "+tick+"件。";
      return '<span class="records-chart" style="--tick:'+100/(ticks.length-1)+'%" role="img" aria-label="'+description+'">'+
        graph.labels.map((label,i)=>'<span class="records-bar-row"><b>'+label+'</b><span class="records-bar-track"><span class="records-bar" style="width:'+
          graph.values[i]/cap*100+'%"></span></span></span>').join("")+
        '<span class="records-scale"><span>件</span><span>'+ticks.map(n=>'<small>'+n+'</small>').join("")+'</span></span></span>';
    }
    function charts(q,active){
      const options=data.graphs(q);
      const cap=Math.ceil(Math.max(4,...options.flatMap(option=>option.values))/q.tick)*q.tick;
      if(!active)return barChart(options[saved.chart],cap,q.tick);
      return '<div class="records-options">'+options.map((graph,i)=>button("chart-"+i,
        '<strong>図 '+(i+1)+'</strong>'+barChart(graph,cap,q.tick),false,pressed(saved.chart===i))).join("")+'</div>';
    }
    function task(q){
      switch(phase()){
      case "criterion":
        return slip(q,0)+'<div class="action-row">'+q.fields.map(([name],i)=>
          button("axis-"+i,name,false,pressed(saved.axis===i))).join("")+'</div>';
      case "sort":
        return bins(q);
      case "table":
        return table(q,!saved.done);
      case "graph":
        return table(q,false)+charts(q,true);
      default:{
        const labels=pair(q);
        return charts(q,false)+(saved.done?"":'<fieldset class="records-read"><legend>棒が 表す 数</legend><div class="records-inputs">'+
          labels.map((label,i)=>'<label>'+label+input("answers",i,label+"の 件数",saved.answers[i])+'</label>').join("")+
          '</div></fieldset><fieldset class="records-read"><legend>どちらが 多い？</legend><div class="action-row">'+
          [["first",labels[0]],["second",labels[1]],["same","同じ"]].map(([n,label])=>button("relation-"+n,label,false,pressed(saved.relation===n))).join("")+
          '</div><label class="records-gap">ちがい（件）'+input("answers",2,"数の ちがい",saved.answers[2])+'</label></fieldset>');
      }
      }
    }
    function render(focus){
      const q=row();
      host.querySelector("#records-progress").textContent=(saved.item+1)+" / "+stage.rows.length;
      if(saved.complete){
        const count=label=>saved.results.filter(result=>result.outcome===label).length;
        panel.innerHTML='<div class="complete"><h3 id="records-prompt" tabindex="-1">できたこと</h3><p>自力 '+count("independent")+
          '問 ・ 見直して正解 '+count("retry")+'問 ・ 練習 '+count("practice")+'問</p><div class="action-row">'+button("again","もう一度")+
          (index<stages.length-1?'<a class="primary" href="#record-context/'+(index+2)+'">次のステップ</a>':
            '<a class="primary" href="#grade/3/record-context">れんしゅうを えらぶ</a>')+'</div></div>';
      }else{
        panel.innerHTML='<form class="question records"><h3 id="records-prompt" tabindex="-1" data-read-question>'+question(q)+
          '</h3><p id="records-instruction" tabindex="-1">'+prompts[phase()]+'</p>'+task(q)+
          '<p id="records-note" class="result-slot" role="status"'+(saved.done?' data-kind="success"':'')+'>'+saved.note+'</p>'+
          '<div class="action-row">'+(saved.done?button("next","次へ",true):(!stage.solo?
            button("hint","手がかり",false,'aria-expanded="'+saved.open+'" aria-controls="records-help"'):"")+
            '<button type="submit" class="primary" id="records-check">たしかめる</button>')+'</div>'+
          (!stage.solo&&!saved.done?'<p id="records-help"'+(saved.open?"":" hidden")+'>'+hints[phase()]+'</p>':"")+'</form>';
      }
      if(focus)panel.querySelector("#records-"+focus)?.focus({preventScroll:true});
    }
    function fail(code){
      saved.issues.push({phase:phase(),code});saved.note=messages[code];
    }
    function check(){
      const q=row(), code=data.assess(q,phase(),saved);
      if(code){fail(code);return "check";}
      const trialDone=stage.trial&&phase()==="table";
      if(phase()!=="read"&&!trialDone){
        saved.phase++;saved.open=false;saved.note="";return "instruction";
      }
      saved.done=true;
      if(trialDone)saved.note="全部で "+q.records.length+"件の 記録を 分けられたね。";
      else{
        const [a,b]=pair(q), result=data.read(q);
        saved.note=a+"は "+result.a+"件、"+b+"は "+result.b+"件。ちがいは "+result.gap+"件。";
      }
      saved.results.push({id:q.id,axis:saved.axis,placements:saved.placed,table:saved.counts,chart:saved.chart,answers:saved.answers,
        relation:saved.relation,moves:saved.moves,issues:saved.issues,hint:saved.hint,outcome:stage.solo?(saved.issues.length?"retry":"independent"):"practice"});
      return "next";
    }
    panel.addEventListener("input",event=>{
      const {entry,index}=event.target.dataset;
      if(!entry||saved.done)return;
      saved[entry][Number(index)]=event.target.value;store();
    });
    panel.addEventListener("submit",event=>{
      event.preventDefault();
      if(saved.done)return;
      const focus=check();
      store();render(focus);
      if(focus==="instruction")speak(prompts[phase()]);
    });
    panel.addEventListener("click",event=>{
      const action=event.target.closest("[data-records]")?.dataset.records;
      if(!action)return;
      let focus=action;
      const [name,parameter]=action.split("-");
      const n=Number(parameter);
      if(action==="again"){
        saved.item=0;saved.complete=false;saved.results=[];begin();focus="prompt";
      }else if(action==="next"&&saved.done){
        if(saved.item+1===stage.rows.length)saved.complete=true;
        else {saved.item++;begin();}
        focus="prompt";
      }else if(saved.done)return;
      else if(action==="hint"&&!stage.solo){
        saved.open=!saved.open;saved.hint ||= saved.open;
      }else if(name==="axis"&&phase()==="criterion"){
        saved.axis=n;saved.moves.push({axis:n});
      }else if(name==="card"&&phase()==="sort"){
        saved.card=n;
      }else if(name==="put"&&phase()==="sort"){
        const i=saved.card;
        saved.moves.push({put:true,card:i,from:saved.placed[i],to:n});saved.placed[i]=n;
        const next=saved.placed.indexOf(null);
        if(next>=0)saved.card=next;
        else focus="check";
        saved.note="";
      }else if(action==="undo"&&phase()==="sort"){
        const last=saved.moves.findLast(move=>move.put&&!move.undone);
        if(!last)return;
        last.undone=true;saved.card=last.card;saved.placed[last.card]=last.from;
        saved.moves.push({undo:last.card});focus="card-"+last.card;
      }else if(name==="chart"&&phase()==="graph"){
        saved.chart=n;saved.moves.push({graph:n});
      }else if(name==="relation"&&phase()==="read"){
        saved.relation=parameter;
      }else return;
      store();render(focus);
      if(focus==="prompt")speak(panel.querySelector("#records-prompt").textContent);
    });
    store();render(shouldFocus?"prompt":null);
    if(shouldFocus)speak(panel.querySelector("#records-prompt").textContent);
    return index;
  }
  return {route};
})();
