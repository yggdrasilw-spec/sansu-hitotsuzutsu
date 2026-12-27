"use strict";

const G5TreatmentLesson = (() => {
  const data = G5TreatmentData;
  const messages = {
    blank:"答えを 入れよう。必要な 位に 数字を 入れよう。",
    digit:"割・分・厘に 入る 数字は、一つずつだよ。",
    wari:"割の 数字を たしかめよう。",
    bu:"分の 数字を たしかめよう。",
    rin:"厘の 数字を たしかめよう。",
    "percent-format":"％の 手前の 数を、数字と 小数点で 書こう。",
    "percent-scale":"歩合の 単位と ％の 大きさを たしかめよう。",
    occupied:"すでに おいてある 場所だよ。",
    overlap:"辺の 内側が 重なっているよ。向きを 見よう。",
    edge:"外わくや となりの 辺に 合う 向きを 見よう。",
    corner:"外わくの 角を 一つずつ 見よう。",
  };
  const unitNames=["割","分","厘"];
  const button=(id,label,style="quiet-button",attr="")=>'<button type="button" id="g5t-'+id+'" data-g5t="'+id+'" class="'+style+'" '+attr+'>'+label+'</button>';
  const polygon=(points,cls)=>'<polygon class="'+cls+'" points="'+points.map(p=>p.join(",")).join(" ")+'"/>';
  const hintText=(tiling)=>tiling?"同じ形を 半回転すると 辺の 向きが 逆に なるよ。外わくと となりの 辺を 合わせよう。":
    "全体を 1とすると、1割は 0.1、1分は 0.01、1厘は 0.001。百分率では 10％・1％・0.1％だよ。";

  function route(host,key,requested,speak,shouldFocus) {
    const unit=data.units[key], tiling=key==="g5-tile" || unit.tiling;
    const storeKey="sansu-hitotsuzutsu-"+key+"-v1";
    let book={};
    try {book=JSON.parse(LessonRuns.storage.getItem(storeKey))||{};} catch {}
    const index=Math.min(unit.stages.length-1,Math.max(0,requested??book.resume??0));
    const stage=unit.stages[index], guided=!stage.independent;
    book.resume=index;
    book.stages??={};
    const saved=book.stages[index]??={item:0,results:[]};
    const row=()=>stage.rows[saved.item];
    function begin() {
      const q=row();
      Object.assign(saved,{placed:tiling&&q.seeded>=0?[q.seeded]:[],selected:0,angle:0,actions:[],
        values:stage.mode==="build"?["0","0","0"]:["","",""],percent:"",issues:[],hint:false,hintOpen:false,
        note:"",done:false,corner:null});
      if (tiling) saved.selected=nextPin();
    }
    function nextPin() {
      return row().pockets.findIndex((_,i)=>!saved.placed.includes(i));
    }
    if (!saved.actions) begin();
    const persist=()=>{try{LessonRuns.storage.setItem(storeKey,JSON.stringify(book));}catch{}};
    host.innerHTML='<div class="unit-bar g5t-unit"><a class="back-link" href="#home">もくじ</a><h1>'+unit.title+'</h1></div>'+
      '<section class="lesson-panel" aria-labelledby="stage-title"><div class="lesson-header"><h2 id="stage-title">'+stage.title+
      '</h2><div class="progress" id="g5t-progress"></div></div><div id="g5t-exercise"></div></section>'+
      '<details class="steps"><summary>やる ところを えらぶ</summary><div class="step-list">'+
      unit.stages.map((s,i)=>'<a class="step-button" href="#'+key+'/'+(i+1)+'"'+(index===i?' aria-current="step"':'')+'>'+s.title+'</a>').join("")+
      '</div></details>';
    const exercise=host.querySelector("#g5t-exercise");

    function board(q) {
      const placed=saved.placed.map(i=>polygon(q.pieces[i],i===q.seeded?"g5t-seed":"g5t-placed")).join("");
      const proposed=saved.selected<0?[]:data.placement(q.shape,q.pockets[saved.selected].pin,saved.angle);
      const points=[...q.outline,...q.pockets.flatMap(p=>[0,180].flatMap(angle=>data.placement(q.shape,p.pin,angle)))];
      const x=points.map(p=>p[0]), y=points.map(p=>p[1]);
      const originX=Math.min(...x,0)-1,originY=Math.min(...y,0)-1;
      const bounds=[originX,originY,Math.max(...x)+1-originX,Math.max(...y)+1-originY];
      const gradeFour=key==="g4-tile";
      const labels=saved.selected<0 && !gradeFour ? "" : q.pockets.map(({pin:[a,b]},i)=>{
        if (gradeFour && saved.placed.includes(i)) return "";
        return '<text x="'+a+'" y="'+b+'">'+(i+1)+'</text>';
      }).join("");
      const preview=proposed.length?polygon(proposed,"g5t-proposed"):"";
      const description=q.shapeName+"。置いた枚数 "+saved.placed.length+" / 4"+
        (saved.selected<0?"":"。仮置き "+(saved.selected+1)+"番、向き "+saved.angle+"度");
      return '<svg class="g5t-board" role="img" aria-label="'+description+'" viewBox="'+bounds.join(" ")+'">'+
        polygon(q.outline,"g5t-outline")+placed+preview+labels+'</svg>'+
        '<p class="g5t-piece-count">置いた枚数 '+saved.placed.length+' / 4</p>';
    }
    function tileControls(q) {
      if (saved.placed.length===4) {
        return '<fieldset class="g5t-fields"><legend>外わくには 直角が 4つ ある？</legend><div class="action-row">'+
          button("corner-yes","ある","quiet-button",'aria-pressed="'+(saved.corner==="yes")+'"')+
          button("corner-no","ない","quiet-button",'aria-pressed="'+(saved.corner==="no")+'"')+'</div></fieldset>'+
          button("undo","1枚 もどす");
      }
      const pins=q.pockets.map((_,i)=>button("pin-"+i,String(i+1),"quiet-button",
        'aria-label="置く場所 '+(i+1)+'" aria-pressed="'+(saved.selected===i)+'"'+(saved.placed.includes(i)?" disabled":""))).join("");
      const hasMoves=saved.placed.some(p=>p!==q.seeded);
      const cue=key==="g4-tile" ? '<p data-action-cue="action">'+(saved.selected<0 ?
        "図の 番号と ボタンを 合わせ、空いている 場所を えらぼう。" :
        "図の 番号で 置く 場所を かえられます。仮の 形と ふちを 見くらべ、向きが ちがえば 回そう。")+'</p>' : "";
      return cue+'<fieldset class="g5t-fields"><legend>置く 場所</legend><div class="g5t-pins">'+pins+'</div></fieldset>'+
        '<div class="action-row">'+button("turn","180° 回す")+button("put","ここに 置く","primary")+
        button("undo","1枚 もどす","quiet-button",hasMoves?"":"disabled")+'</div>';
    }
    function rateMeter() {
      const parts=saved.values.map((value,i)=>/^\d$/.test(value.normalize("NFKC"))?Number(value.normalize("NFKC"))*10**(2-i):0);
      const sum=parts.reduce((a,b)=>a+b,0);
      return '<div class="g5t-meter" aria-hidden="true">'+parts.map((part,i)=>'<span class="g5t-share-'+i+'" style="width:'+part/10+'%"></span>').join("")+
        '</div><p class="g5t-total">組み合わせた 割合 <output id="g5t-total">'+data.asDecimal(sum)+'</output></p>';
    }
    function rateControls(q) {
      const flags=saved.done?" readonly":"";
      const input=(name,label,value,mode)=>'<label>'+label+'<input id="g5t-'+name+'" data-entry="'+name+
        '" type="text" inputmode="'+mode+'" autocomplete="off" maxlength="'+(mode==="decimal"?12:1)+'" value="'+escapeValue(value)+'"'+flags+'></label>';
      const fields=q.kind==="percent"?input("percent","百分率（％）",saved.percent,"decimal"):
        unitNames.map((label,i)=>input(i,label,saved.values[i],"numeric")).join("");
      return '<div class="g5t-rate">'+fields+'</div>'+
        (stage.mode==="build"?'<div id="g5t-meter">'+rateMeter()+'</div>':"");
    }
    function escapeValue(value) {
      return value.replace(/[&<>"]/g,char=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[char]));
    }
    function prompt(q) {
      if (tiling) return "同じ"+q.shapeName+"で わくを すき間なく うめよう。";
      if (q.kind==="percent") return q.source+" は 何％？";
      return q.source+(stage.mode==="build"?" を 割・分・厘で 作ろう。":" を、割・分・厘で 表そう。");
    }
    function render(focus) {
      const q=row();
      host.querySelector("#g5t-progress").textContent=(saved.item+1)+" / "+stage.rows.length;
      if (saved.complete) {
        const count=label=>saved.results.filter(result=>result.outcome===label).length;
        exercise.innerHTML='<div class="complete"><h3 id="g5t-prompt" tabindex="-1">できたこと</h3><p>自力 '+count("independent")+
          '問 ・ 見直して正解 '+count("retry")+'問 ・ 練習 '+count("practice")+'問</p><div class="action-row">'+button("again","もう一度")+
          (guided?'<a class="primary" href="#'+key+'/2">次のステップ</a>':'<a class="primary" href="#home">もくじへ</a>')+'</div></div>';
      } else {
        const task=tiling?board(q)+(saved.done?"":tileControls(q)):rateControls(q);
        const check=(!tiling||saved.placed.length===4)?'<button type="submit" id="g5t-check" class="primary">たしかめる</button>':"";
        exercise.innerHTML='<form class="question g5t"><h3 id="g5t-prompt" tabindex="-1">' +prompt(q)+'</h3>'+(q.context?'<p>'+q.context+'</p>':'')+task+
          '<p class="result-slot g5t-status" id="g5t-status" role="status"'+(saved.done?' data-kind="success"':'')+'>'+saved.note+'</p>'+
          '<div class="action-row">'+(saved.done?button("next","次へ","primary"):
            (guided?button("hint","手がかり","quiet-button",'aria-expanded="'+saved.hintOpen+'" aria-controls="g5t-hint-text"'):"")+check)+'</div>'+
          (guided&&!saved.done?'<p class="g5t-hint" id="g5t-hint-text"'+(saved.hintOpen?"":" hidden")+'>'+hintText(tiling)+'</p>':"")+'</form>';
      }
      if (focus) exercise.querySelector("#g5t-"+focus)?.focus({preventScroll:true});
    }
    function fail(code) {
      saved.issues.push(code);
      saved.note=messages[code];
    }
    function check() {
      const q=row();
      if (tiling) {
        if (saved.placed.length!==q.pockets.length) return;
        if (!saved.corner) {saved.note="角の 答えを 一つ えらぼう。";saved.issues.push("blank");return;}
        if ((saved.corner==="yes")!==(q.kind==="rectangle")) {fail("corner");return;}
        saved.note=q.kind==="rectangle"?"直角が 4つ。外わくに 長方形が できたね。":
          "ななめの向かい合う 辺も 平行。外わくに 平行四辺形が できたね。";
      } else {
        const issue=data.rateIssue(q,saved.values,saved.percent);
        if(issue){fail(issue);return;}
        saved.note=data.asDecimal(q.milli)+" ＝ "+data.asWalk(q.milli)+" ＝ "+data.asPercent(q.milli)+"％";
      }
      saved.results.push({id:q.id,outcome:guided?"practice":saved.issues.length?"retry":"independent",
        hint:saved.hint,issues:saved.issues,actions:saved.actions,
        response:tiling?{positions:saved.placed,corner:saved.corner}:q.kind==="percent"?saved.percent:saved.values});
      saved.done=true;
    }
    exercise.addEventListener("input",event=>{
      const input=event.target.dataset.entry;
      if (saved.done||input===undefined) return;
      if(input==="percent")saved.percent=event.target.value;
      else saved.values[Number(input)]=event.target.value;
      if(stage.mode==="build") {
        const meter=exercise.querySelector("#g5t-meter");
        meter.innerHTML=rateMeter();
        saved.actions.push({digit:Number(input),value:event.target.value});
      }
      persist();
    });
    exercise.addEventListener("submit",event=>{
      event.preventDefault();
      if(saved.done) return;
      check(); persist();
      render(saved.done?"next":"check");
    });
    exercise.addEventListener("click",event=>{
      const action=event.target.closest("[data-g5t]")?.dataset.g5t;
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
        saved.hintOpen=!saved.hintOpen;
        saved.hint ||= saved.hintOpen;
      }else if(action==="undo"&&tiling){
        if(saved.placed.at(-1)===row().seeded||!saved.placed.length)return;
        saved.selected=saved.placed.pop();
        saved.actions.push({undo:saved.selected});
        saved.angle=0;saved.corner=null;saved.note="1枚 もどしたよ。";focus="turn";
      }else if(action.startsWith("pin-")&&tiling){
        saved.selected=Number(action.slice(4));
        saved.note="";
      }else if(action==="turn"&&tiling){
        saved.angle=180-saved.angle;
        saved.note="向き "+saved.angle+"度。";
        saved.actions.push({turn:saved.angle,position:saved.selected});
      }else if(action==="put"&&tiling){
        const issue=data.tileIssue(row(),saved.placed,saved.selected,saved.angle);
        if(issue)fail(issue==="position"?"edge":issue);
        else{
          saved.placed.push(saved.selected);
          saved.actions.push({put:saved.selected,angle:saved.angle});
          saved.selected=nextPin();saved.angle=0;
          saved.note=saved.selected<0?"すき間が うまったよ。外わくの 角を 見よう。":"1枚 置いたよ。";
          focus=saved.selected<0?"corner-yes":"turn";
        }
      }else if(action.startsWith("corner-")&&tiling&&saved.placed.length===4){
        saved.corner=action.slice(7);saved.note="";
      }else return;
      persist();render(focus);
      if(focus==="prompt")speak(exercise.querySelector("#g5t-prompt").textContent);
    });
    persist();render(shouldFocus?"prompt":null);
    if(shouldFocus)speak(exercise.querySelector("#g5t-prompt").textContent);
    return index;
  }
  return {route};
})();
