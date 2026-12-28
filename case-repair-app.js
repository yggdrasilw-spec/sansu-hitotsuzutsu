"use strict";
const CaseRepairLesson=(()=>{
  const data=CaseRepairData;
  const button=(id,text,main=false,attributes="")=>'<button type="button" class="'+(main?"primary":"quiet-button")+
    '" id="case-repair-'+id+'" data-case-repair="'+id+'" '+attributes+'>'+text+'</button>';
  function route(host,requested,speak,shouldFocus) {
    const key="sansu-hitotsuzutsu-case-repair-v1";
    let book={};
    try{book=JSON.parse(LessonRuns.storage.getItem(key))||{};}catch{}
    const index=Math.min(data.stages.length-1,Math.max(0,requested??book.resume??0));
    const stage=LessonRuns.order(data.stages[index]), guided=!stage.independent;
    book.resume=index;
    book.stages??={};
    const saved=book.stages[index]??={item:0,results:[]};
    const row=()=>stage.rows[saved.item];
    function begin() {
      const template=row().rows;
      Object.assign(saved,{records:template.map((pair,id)=>({id,pair})),nextId:template.length,first:"",second:"",rule:null,
        view:"",moves:[],undo:[],issues:[],hint:false,open:false,note:"",done:false});
    }
    if(!saved.records)begin();
    const persist=()=>{try{LessonRuns.storage.setItem(key,JSON.stringify(book));}catch{}};
    host.innerHTML='<div class="unit-bar repair-unit"><a class="back-link" href="#home">もくじ</a><h1>'+data.title+'</h1></div>'+
      '<section class="lesson-panel" aria-labelledby="stage-title"><div class="lesson-header"><h2 id="stage-title">'+stage.title+
      '</h2><div class="progress" id="case-repair-progress"></div></div><div id="case-repair-exercise"></div></section>'+
      '<details class="steps"><summary>やる ところを えらぶ</summary><div class="step-list">'+data.stages.map((step,i)=>
        '<a class="step-button" href="#case-repair/'+(i+1)+'"'+(i===index?' aria-current="step"':'')+'>'+step.title+'</a>').join("")+'</div></details>';
    const exercise=host.querySelector("#case-repair-exercise");
    const names=(q,pair)=>pair.map(i=>q.labels[i]).join(q.ordered?" → ":" ・ ");
    const options=(q,value,first)=>'<option value="">'+first+'</option>'+q.labels.map((label,i)=>
      '<option value="'+i+'"'+(String(i)===value?" selected":"")+'>'+label+'</option>').join("");
    const select=(q,id,label,value,first)=>'<label>'+label+'<select id="case-repair-'+id+'" data-case-select="'+id+'">'+options(q,value,first)+'</select></label>';
    const visible=q=>saved.records.filter(({pair})=>saved.view===""||(q.ordered?pair[0]===Number(saved.view):pair.includes(Number(saved.view))));

    function table(q) {
      const records=visible(q);
      const rows=records.map(({id,pair})=>'<li><span>'+names(q,pair)+'</span>'+
        (saved.done?"":button("drop-"+id,"消す",false,'aria-label="'+names(q,pair)+' の行を消す"'))+'</li>').join("");
      return (saved.done?"":select(q,"view",q.ordered?"先頭の札で しぼる":"ふくまれる札で しぼる",saved.view,"すべて"))+
        '<ul class="repair-list" aria-label="場合の記録">'+(rows||"<li>この しぼり方で 表示する 行は ありません。</li>")+'</ul>';
    }
    function editor(q) {
      if(saved.rule===null){
        return '<fieldset class="repair-rule"><legend>同じ2枚の 順番を 入れ替えると？</legend><div class="action-row">'+
          button("ordered","別の 場合になる")+button("unordered","同じ 場合になる")+'</div></fieldset>';
      }
      return '<p class="repair-current-rule">'+(saved.rule?"順番が 違えば 別の 場合":"同じ2枚なら 同じ 場合")+'</p>'+table(q)+
        (saved.done?"":'<fieldset class="repair-add"><legend>記録を 足す</legend><div class="repair-inputs">'+
          select(q,"first",q.ordered?"一番め":"1枚め",saved.first,"えらぶ")+
          select(q,"second",q.ordered?"二番め":"2枚め",saved.second,"えらぶ")+
          button("add","1行 足す")+'</div></fieldset>');
    }
    function render(focus) {
      host.querySelector("#case-repair-progress").textContent=(saved.item+1)+" / "+stage.rows.length;
      if(saved.complete){
        const count=label=>saved.results.filter(r=>r.outcome===label).length;
        exercise.innerHTML='<div class="complete"><h3 id="case-repair-prompt" tabindex="-1">できたこと</h3><p>自力 '+count("independent")+
          '問 ・ 見直して正解 '+count("retry")+'問 ・ 練習 '+count("practice")+'問</p><div class="action-row">'+button("again","もう一度")+
          (guided?'<a class="primary" href="#case-repair/2">次のステップ</a>':'<a class="primary" href="#grade/6/case-repair">れんしゅうを えらぶ</a>')+'</div></div>';
      }else{
        const q=row();
        exercise.innerHTML='<div class="question case-repair"><h3 id="case-repair-prompt" tabindex="-1" data-read-question>'+q.context+'</h3>'+
          '<p>使う 札 '+q.labels.join(" ・ ")+'</p>'+editor(q)+'<p class="result-slot" role="status" id="case-repair-note"'+
          (saved.done?' data-kind="success"':'')+'>'+saved.note+'</p><div class="action-row">'+
          (saved.done?button("next","次へ",true):
            (guided?button("hint","手がかり",false,'aria-expanded="'+saved.open+'" aria-controls="case-repair-guide"'):"")+
            (saved.rule===null?"":button("undo","一つ もどす",false,saved.undo.length?"":"disabled")+button("check","たしかめる",true)))+'</div>'+
          (guided&&!saved.done?'<p id="case-repair-guide"'+(saved.open?"":" hidden")+'>'+
            (saved.rule===null?"入れ替えると 役目や 場所が 変わるかを 考えよう。":"先頭や ふくまれる札で しぼって、相手の札を 一つずつ 確かめよう。重なったら 一つ残すよ。")+'</p>':"")+'</div>';
      }
      if(focus)exercise.querySelector("#case-repair-"+focus)?.focus({preventScroll:true});
    }
    function fail(code,message) {
      saved.issues.push(code);saved.note=message;
    }
    function check() {
      const q=row();
      const review=data.analyze(q,saved.records.map(r=>r.pair));
      if(review.invalid.length){fail("invalid","条件に 合わない 行が 残っているよ。");return;}
      if(review.duplicate.length){fail("duplicate","同じ 場合が 二つ以上 あるよ。");return;}
      if(review.missing.length){fail("missing","まだ 記録に ない 場合が あるよ。");return;}
      saved.done=true;
      saved.note="ぬけと 重なりを 直せたよ。全部で "+saved.records.length+"通り。";
      saved.results.push({id:q.id,rule:saved.rule,outcome:guided?"practice":saved.issues.length?"retry":"independent",
        hint:saved.hint,issues:saved.issues,moves:saved.moves,records:saved.records.map(r=>r.pair)});
    }
    exercise.addEventListener("change",event=>{
      const id=event.target.dataset.caseSelect;
      if(!id||saved.done)return;
      saved[id]=event.target.value;
      if(id==="view"){
        saved.moves.push({filter:saved.view});
        persist();render(id);
      }else persist();
    });
    exercise.addEventListener("click",event=>{
      const action=event.target.closest("[data-case-repair]")?.dataset.caseRepair;
      if(!action)return;
      let focus=action;
      if(action==="again"){
        saved.item=0;saved.complete=false;saved.results=[];begin();focus="prompt";
      }else if(action==="next"&&saved.done){
        if(saved.item+1===stage.rows.length)saved.complete=true;
        else {saved.item++;begin();}
        focus="prompt";
      }else if(saved.done)return;
      else if(action==="hint"&&guided){
        saved.open=!saved.open;saved.hint ||= saved.open;
      }else if(saved.rule===null&&(action==="ordered"||action==="unordered")){
        const rule=action==="ordered";
        if(rule!==row().ordered)fail("rule","順番が 変わると、役目や 場所も 変わるか考えよう。");
        else {saved.rule=rule;saved.open=false;saved.note="";focus="view";}
      }else if(saved.rule!==null){
        if(action==="check"){
          check();focus=saved.done?"next":"check";
        }else if(action==="undo"){
          const prior=saved.undo.pop();
          if(!prior)return;
          saved.records=prior;saved.moves.push({undo:true});saved.note="一つ もどしたよ。";
          if(!saved.undo.length)focus="check";
        }else if(action==="add"){
          if(saved.first===""||saved.second==="")fail("blank","札を 二つ えらぼう。");
          else{
            const pair=[Number(saved.first),Number(saved.second)];
            saved.undo.push(saved.records);saved.records=[...saved.records,{id:saved.nextId++,pair}];
            saved.moves.push({add:pair});saved.first="";saved.second="";saved.view="";
            saved.note="1行 足したよ。";focus="first";
          }
        }else if(action.startsWith("drop-")){
          const id=Number(action.slice(5));
          const record=saved.records.find(r=>r.id===id);
          if(!record)return;
          saved.undo.push(saved.records);saved.records=saved.records.filter(r=>r.id!==id);
          saved.moves.push({remove:record.pair});saved.note="1行 消したよ。";
          const remaining=visible(row())[0];
          focus=remaining?"drop-"+remaining.id:"view";
        }else return;
      }else return;
      persist();render(focus);
      if(focus==="prompt")speak(exercise.querySelector("#case-repair-prompt").textContent);
    });
    persist();render(shouldFocus?"prompt":null);
    if(shouldFocus)speak(exercise.querySelector("#case-repair-prompt").textContent);
    return index;
  }
  return {route};
})();
