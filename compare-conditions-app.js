"use strict";
const CompareConditionsLesson=(()=>{
  const data=CompareConditionsData;
  const phases=["method","select","calculate","conclude"];
  const names={mean:"平均値",median:"中央値",A:"A班",B:"B班",same:"同じ"};
  const instructions={
    method:"問いに使う 代表値は？",
    select:"A班・B班から 同じ条件の記録を すべて えらぼう。",
    calculate:"えらんだ記録から、A班・B班の 代表値を 求めよう。",
    conclude:"計算を根拠に、はじめの発表を 見直そう。",
  };
  const advice={
    method:"1回に ならすなら 平均値。順に並べた 真ん中なら 中央値。",
    select:"比べる条件と、記録の条件を 一つずつ 合わせて見よう。",
    calculate:"平均値は合計÷回数。中央が二つなら、その二つの平均が中央値。",
    conclude:"そろえた条件での二つの値を見よう。調べた範囲も答えに入れるよ。",
  };
  const errors={
    choose:"空いている えらび方を 確かめよう。",
    method:"問いでは、何を 表す値が必要か 見直そう。",
    both:"両方の班から 記録を えらぼう。",
    condition:"比べる条件と 合わない記録が 入っているよ。",
    omit:"同じ条件で、まだ えらんでいない記録が あるよ。",
    blank:"両方の値を 書こう。",
    format:"数か、数に問題の単位を付けて 書こう。",
    value:"えらんだ記録の数と 求め方を 確かめよう。",
    relation:"求めた二つの値を 比べよう。",
    revision:"はじめの発表と、条件をそろえた結果の 大小を 比べよう。",
    scope:"この記録で調べた班や条件を こえて言えるか、見直そう。",
  };
  const button=(id,label,checked=null,main=false)=>'<button type="button" id="conditions-'+id+'" data-conditions="'+id+'" class="'+
    (main?"primary":"quiet-button")+'"'+(checked===null?"":' aria-pressed="'+checked+'"')+'>'+label+'</button>';
  const escape=value=>value.replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
  function route(host,requested,speak,shouldFocus){
    const key="sansu-hitotsuzutsu-compare-conditions-v1";
    let book={};
    try{book=JSON.parse(LessonRuns.storage.getItem(key))||{};}catch{}
    const stages=data.stages,index=Math.min(stages.length-1,Math.max(0,requested??book.resume??0)),stage=LessonRuns.order(stages[index]);
    book.resume=index;book.stages??={};
    const s=book.stages[index]??={item:0,results:[]};
    const row=()=>stage.rows[s.item];
    const phase=()=>phases[s.step];
    function begin(){
      Object.assign(s,{step:stage.trial?1:0,metric:stage.trial?row().metric:null,selected:row().groups.map(g=>g.map(()=>false)),
        values:["",""],result:null,revision:null,scope:null,hint:false,open:false,actions:[],issues:[],note:"",done:false});
    }
    if(!s.actions)begin();
    const persist=()=>{try{LessonRuns.storage.setItem(key,JSON.stringify(book));}catch{}};
    host.innerHTML='<div class="unit-bar conditions-unit"><a class="back-link" href="#home">もくじ</a><h1>'+data.title+'</h1></div>'+
      '<section class="lesson-panel" aria-labelledby="stage-title"><div class="lesson-header"><h2 id="stage-title">'+stage.title+
      '</h2><div id="conditions-progress" class="progress"></div></div><div id="conditions-panel"></div></section>'+
      '<details class="steps"><summary>やる ところを えらぶ</summary><div class="step-list">'+stages.map((st,i)=>
        '<a class="step-button" href="#compare-conditions/'+(i+1)+'"'+(i===index?' aria-current="step"':'')+'>'+st.title+'</a>').join("")+'</div></details>';
    const panel=host.querySelector("#conditions-panel");
    const title=q=>q.title+"。「"+q.labels[0]+"」の記録で、"+(q.metric==="mean"?"1回あたりの値":"順に並べた中央の値")+"を 比べよう。";
    function table(q,editable){
      const rows=q.groups.flatMap((g,i)=>g.map((record,j)=>{
        if(!editable&&!s.selected[i][j])return "";
        const value=record.value+" "+q.unit;
        return '<tr><th scope="row">'+(i?"B班":"A班")+'</th><td>'+q.labels[record.condition]+'</td><td>'+value+'</td>'+
          (editable?'<td>'+button("mark-"+i+"-"+j,s.selected[i][j]?"選択中":"えらぶ",s.selected[i][j])+'</td>':"")+'</tr>';
      })).join("");
      return '<table class="conditions-table"><caption>'+(editable?"元の記録":"えらんだ記録")+'</caption><thead><tr><th scope="col">班</th>'+
        '<th scope="col">条件</th><th scope="col">値</th>'+(editable?'<th scope="col">使う</th>':"")+'</tr></thead><tbody>'+rows+'</tbody></table>';
    }
    const choices=(group,label,items,value)=>'<fieldset><legend>'+label+'</legend><div class="action-row">'+
      items.map(([id,text])=>button(group+"-"+id,text,value===id)).join("")+'</div></fieldset>';
    function headline(q){
      const start=data.initial(q), lead=data.compare(start);
      return '<p class="conditions-claim">はじめの発表（各班の先頭2件） '+names[q.metric]+'は A班 '+data.format(start[0])+' '+q.unit+
        '、B班 '+data.format(start[1])+' '+q.unit+'。'+(lead==="same"?"同じ。":names[lead]+"の方が大きい。")+'</p>';
    }
    function task(q){
      switch(phase()){
      case "method":return choices("metric","代表値",[["mean","平均値"],["median","中央値"]],s.metric);
      case "select":return table(q,true);
      case "calculate":return table(q,false)+(s.done?"":'<div class="conditions-answers">'+s.values.map((value,i)=>'<label>'+(i?"B班":"A班")+
        'の '+names[s.metric]+'<input id="conditions-value-'+i+'" data-value="'+i+'" type="text" inputmode="decimal" autocomplete="off" maxlength="14" value="'+
        escape(value)+'"> '+q.unit+'</label>').join("")+'</div>');
      default:{
        const [a,b]=data.observed(q).map(data.format);
        return table(q,false)+'<p>計算結果　A班 '+a+' '+q.unit+'、B班 '+b+' '+q.unit+'</p>'+
          (s.done?"":choices("result","そろえた記録では？",[["A","A班が大きい"],["B","B班が大きい"],["same","同じ"]],s.result)+
          choices("revision","はじめの発表は？",[["keep","大小は変わらない"],["revise","大小が変わる"]],s.revision)+
          choices("scope","どこまで言える？",[["observed","調べた条件・記録の範囲"],["all","ほかの条件や日もすべて"]],s.scope));
      }
      }
    }
    function render(focus){
      host.querySelector("#conditions-progress").textContent=(s.item+1)+" / "+stage.rows.length;
      const q=row();
      if(s.complete){
        const count=type=>s.results.filter(r=>r.outcome===type).length;
        panel.innerHTML='<div class="complete"><h3 id="conditions-prompt" tabindex="-1">できたこと</h3><p>自力 '+count("independent")+
          '問 ・ 見直して正解 '+count("retry")+'問 ・ 練習 '+count("practice")+'問</p><div class="action-row">'+button("again","もう一度")+
          (index<stages.length-1?'<a class="primary" href="#compare-conditions/'+(index+2)+'">次のステップ</a>':
            '<a class="primary" href="#grade/6/compare-conditions">れんしゅうを えらぶ</a>')+'</div></div>';
      }else{
        panel.innerHTML='<form class="question conditions"><h3 id="conditions-prompt" tabindex="-1" data-read-question>'+title(q)+'</h3>'+
          (stage.trial?"":headline(q))+'<p id="conditions-instruction" tabindex="-1">'+instructions[phase()]+'</p>'+task(q)+
          '<p id="conditions-note" class="result-slot" role="status"'+(s.done?' data-kind="success"':'')+'>'+s.note+'</p><div class="action-row">'+
          (s.done?button("next","次へ",null,true):(!stage.solo?button("hint",s.open ? "手がかりを とじる" : "手がかり",s.open):"")+
            '<button id="conditions-check" class="primary" type="submit">たしかめる</button>')+'</div>'+
          (!stage.solo&&!s.done&&s.open?'<p class="conditions-help">'+advice[phase()]+'</p>':"")+'</form>';
      }
      if(focus)panel.querySelector("#conditions-"+focus)?.focus({preventScroll:true});
    }
    panel.addEventListener("input",e=>{
      if(e.target.dataset.value===undefined||s.done)return;
      s.values[Number(e.target.dataset.value)]=e.target.value;persist();
    });
    panel.addEventListener("submit",e=>{
      e.preventDefault();
      if(s.done)return;
      const q=row(), step=phase(), issue=data.assess(q,step,s);
      let focus="check";
      if(issue){s.issues.push({phase:step,code:issue});s.note=errors[issue];}
      else if(step!=="conclude"&&!(stage.trial&&step==="calculate")){
        s.step++;s.note="";s.open=false;focus="instruction";
      }else{
        s.done=true;focus="next";
        s.note=stage.trial?"同じ条件の記録で 値を 求められたね。":
          "「"+q.labels[0]+"」の観察では、"+(s.result==="same"?"代表値は同じ。":names[s.result]+"の値が大きい。");
        s.results.push({id:q.id,metric:s.metric,selection:s.selected,values:s.values,result:s.result,revision:s.revision,scope:s.scope,
          actions:s.actions,issues:s.issues,hint:s.hint,outcome:stage.solo?(s.issues.length?"retry":"independent"):"practice"});
      }
      persist();render(focus);
      if(focus==="instruction")speak(instructions[phase()]);
    });
    panel.addEventListener("click",e=>{
      const id=e.target.closest("[data-conditions]")?.dataset.conditions;
      if(!id)return;
      let focus=id;
      if(id==="again"){
        s.item=0;s.complete=false;s.results=[];begin();focus="prompt";
      }else if(id==="next"&&s.done){
        if(s.item+1===stage.rows.length)s.complete=true;
        else {s.item++;begin();}
        focus="prompt";
      }else if(s.done)return;
      else if(id==="hint"&&!stage.solo){s.open=!s.open;s.hint ||= s.open;}
      else{
        const [field,a,b]=id.split("-");
        if(field==="mark"&&phase()==="select"){
          const i=Number(a),j=Number(b);
          s.selected[i][j]=!s.selected[i][j];s.actions.push({group:i,record:j,selected:s.selected[i][j]});
        }else if(field==="metric"&&phase()==="method")s.metric=a;
        else if(["result","revision","scope"].includes(field)&&phase()==="conclude")s[field]=a;
        else return;
      }
      persist();render(focus);
      if(focus==="prompt")speak(panel.querySelector("#conditions-prompt").textContent);
    });
    persist();render(shouldFocus?"prompt":null);
    if(shouldFocus)speak(panel.querySelector("#conditions-prompt").textContent);
    return index;
  }
  return {route};
})();
