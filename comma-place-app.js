"use strict";

const CommaPlaceLesson = (() => {
  const data = CommaPlaceData;
  const reasons = {
    blank:"数字を 入れよう。",
    format:"数字と コンマだけで 書こう。",
    digits:"数字の順番や、途中の0が 変わっていないか 見よう。",
    unmarked:"区切りを 入れよう。",
    four:"万や億のまとまりは 4けた。コンマは 右から 3けたごと。",
    left:"数え始めは 右はしだよ。",
    cuts:"右から 3けたずつに なっているか 見直そう。",
    read:"同じ数字でも、位が違うと 大きさが違うよ。右から 位を見直そう。",
  };
  function route(host, requested, speak, shouldFocus) {
    const key = "sansu-hitotsuzutsu-comma-place-v1";
    let book = {};
    try { book = JSON.parse(LessonRuns.storage.getItem(key)) || {}; } catch {}
    const index = Math.min(2,Math.max(0,requested ?? book.resume ?? 0));
    const stage = data.stages[index];
    book.resume = index;
    book.stages ??= {};
    const saved = book.stages[index] ??= {item:0,results:[]};
    const row = () => stage.rows[saved.item];
    function begin() {
      Object.assign(saved,{marks:[], moves:[], cursor:row().digits.length, value:"", selected:null,
        issueCodes:[], note:"", done:false, hint:false});
    }
    if (!saved.marks) begin();
    const persist = () => { try { LessonRuns.storage.setItem(key,JSON.stringify(book)); } catch {} };
    host.innerHTML = '<div class="unit-bar cp-unit"><a class="back-link" href="#home">もくじ</a><h1>'+data.title+'</h1></div>'+
      '<section class="lesson-panel" aria-labelledby="stage-title"><div class="lesson-header"><h2 id="stage-title">'+stage.title+'</h2>'+
      '<div id="cp-progress" class="progress"></div></div><div id="cp-exercise"></div></section>'+
      '<details class="steps"><summary>やる ところを えらぶ</summary><div class="step-list">'+stageLinks()+'</div></details>';
    function stageLinks() {
      return data.stages.map((step,i)=>'<a class="step-button" href="#comma-place/'+(i+1)+'"'+
        (i===index?' aria-current="step"':'')+'>'+step.title+'</a>').join("");
    }
    const exercise = host.querySelector("#cp-exercise");
    const button = (action,label,attrs="",style="quiet-button") => '<button type="button" class="'+style+
      '" id="cp-'+action+'" data-cp="'+action+'" '+attrs+'>'+label+'</button>';

    function board(q) {
      const position = q.digits.length-saved.cursor;
      const cells = [...q.digits].map((n,i)=>'<span class="cp-cell">'+n+
        '<span class="cp-cut'+(saved.cursor===i+1?' cp-cursor':'')+
        (saved.marks.includes(i+1)?' cp-marked':'')+'">'+(saved.marks.includes(i+1)?',':'')+'</span></span>').join("");
      const markedPositions = saved.marks.map(i=>q.digits.length-i).sort((a,b)=>a-b);
      const description = markedPositions.length ? "右から "+markedPositions.join("、")+"けたの ところ" : "なし";
      return '<div class="cp-number" aria-hidden="true">'+cells+'</div><p class="cp-cursor-description">カーソルの右に '+position+
        'けた・区切り '+description+'</p>'+
        (saved.done?'':'<div class="action-row cp-move">'+button("left","← 左へ")+
          button("toggle",saved.marks.includes(saved.cursor)?"ここを消す":"ここを区切る",'aria-pressed="'+
            saved.marks.includes(saved.cursor)+'"')+button("right","右へ →")+'</div>');
    }
    const hintText = () => row().kind==="read"?"コンマを消して考えると、万・億・兆の位は 右から 4けたずつ。":
      "右はしから 左へ 3つ数え、次の数字との間に コンマを入れよう。";
    const hintOpen = () => saved.hint && saved.note === hintText();

    function render(focus) {
      host.querySelector("#cp-progress").textContent=(saved.item+1)+" / "+stage.rows.length;
      if (saved.complete) {
        const count = label => saved.results.filter(r=>r.outcome===label).length;
        exercise.innerHTML='<div class="complete"><h3 id="cp-prompt" tabindex="-1">できたこと</h3><p>自力 '+count("independent")+
          '問 ・ 見直して正解 '+count("retry")+'問 ・ 練習 '+count("practice")+'問</p><div class="action-row">'+
          button("again","もう一度")+(index===2?'<a class="primary" href="#grade/4/comma-place">もくじへ</a>':
            '<a class="primary" href="#comma-place/'+(index+2)+'">次のステップ</a>')+'</div></div>';
      } else {
        const q=row(), read=q.kind==="read", mark=q.kind==="mark";
        const headline=read?"この数を 億や兆の 単位で読むと？":mark?"3けたごとに コンマを入れよう。":"数字はそのまま。コンマを入れて書こう。";
        exercise.innerHTML='<div class="question cp"><h3 id="cp-prompt" tabindex="-1">'+headline+'</h3>'+
          (mark?'<p class="visually-hidden" data-read-question>'+q.digits+'</p>'+board(q):
            '<p class="cp-number" data-read-question>'+ (read?data.commas(q.digits):q.digits)+'</p>')+
          '<form id="cp-form">'+
          (read?'<div class="cp-choices">'+q.choices.map((choice,i)=>button("pick-"+i,choice,'aria-pressed="'+
              (saved.selected===i)+'"'+(saved.done?' disabled':''))).join("")+'</div>':
              mark?"":'<label class="cp-input">コンマを入れた 数<input id="cp-value" type="text" inputmode="text" autocomplete="off" maxlength="23"'+
                (saved.done?' readonly':'')+'></label>')+
          '<p id="cp-help" class="result-slot" role="status"'+(saved.done?' data-kind="success"':'')+'>'+saved.note+'</p>'+
          '<div class="action-row">'+(saved.done?button("next","次へ",'data-action="next"',"primary"):
            (stage.independent?'':button("hint",hintOpen()?"手がかりを とじる":"手がかり",'data-action="hint" aria-expanded="'+hintOpen()+'"'))+
            '<button type="submit" id="cp-check" class="primary" data-action="check">たしかめる</button>')+'</div></form></div>';
        if (!read&&!mark) exercise.querySelector("#cp-value").value=saved.value;
      }
      if (focus) exercise.querySelector("#"+focus)?.focus({preventScroll:true});
    }
    function check() {
      const q=row(), mark=q.kind==="mark", read=q.kind==="read";
      const code=read?(saved.selected===null?"pick":saved.selected===q.answer?"":"read"):
        data.issue(q.digits,mark?data.marked(q.digits,saved.marks):saved.value);
      if (code) {
        saved.issueCodes.push(code);
        saved.note=code==="pick"?"一つ えらぼう。":
          stage.independent&&read?"それぞれの 数字の 位を もう一度 見よう。":
          stage.independent&&!["blank","format"].includes(code)?"数字と 区切りを もう一度 見よう。":reasons[code];
        return;
      }
      saved.results.push({digits:q.digits,kind:q.kind,outcome:stage.independent?(saved.issueCodes.length?"retry":"independent"):"practice",
        codes:saved.issueCodes,hint:saved.hint,moves:saved.moves,marks:saved.marks,
        response:read?q.choices[saved.selected]:mark?data.marked(q.digits,saved.marks):saved.value});
      saved.done=true;
      saved.note=data.commas(q.digits)+" は "+data.units(q.digits)+"。数字を変えずに 区切れるね。";
    }
    exercise.addEventListener("input", e=>{
      if (e.target.id==="cp-value") { saved.value=e.target.value; persist(); }
    });
    exercise.addEventListener("submit",e=>{
      e.preventDefault();
      if (!saved.done) check();
      persist(); render(saved.done?"cp-next":"cp-check");
    });
    exercise.addEventListener("click",e=>{
      const el=e.target.closest("[data-cp]");
      if(!el)return;
      const action=el.dataset.cp;
      let focus=el.id;
      if(action==="again"){
        saved.item=0; saved.results=[]; saved.complete=false; begin(); focus="cp-prompt";
      }else if(action==="next"&&saved.done){
        if(saved.item+1===stage.rows.length)saved.complete=true;
        else {saved.item++;begin();}
        focus="cp-prompt";
      }else if(!saved.done){
        if(action==="left"||action==="right"){
          saved.cursor=Math.min(row().digits.length,Math.max(1,saved.cursor+(action==="left"?-1:1)));
        }else if(action==="toggle"){
          if(saved.cursor===row().digits.length)saved.note="数字の 間へ カーソルを 動かそう。";
          else{
            const present=saved.marks.includes(saved.cursor);
            saved.marks=present?saved.marks.filter(i=>i!==saved.cursor):[...saved.marks,saved.cursor].sort((a,b)=>a-b);
            saved.moves.push({position:saved.cursor,marked:!present});
            saved.note="";
          }
        }else if(action.startsWith("pick-")) {
          saved.selected=Number(action.slice(5));
          saved.note="";
        }else if(action==="hint"&&!stage.independent){
          saved.note=hintOpen()?"":hintText();
          saved.hint=true;
        }
      }
      persist();render(focus);
      if(focus==="cp-prompt")speak(exercise.querySelector("#cp-prompt").textContent);
    });
    persist();render(shouldFocus?"cp-prompt":null);
    if(shouldFocus)speak(exercise.querySelector("#cp-prompt").textContent);
    return index;
  }
  return {route};
})();
