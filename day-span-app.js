"use strict";
const DaySpanLesson=(()=>{
  const data=DaySpanData;
  const messages={
    "incomplete-day":"次の 日の 午前0時まで 帯を つなごう。",
    short:"まだ 足りないよ。進めた 時間を たしかめよう。",
    long:"進みすぎたよ。一つ もどして たしかめよう。",
    blank:"空いている ところに 答えを 入れよう。",
    format:"数字を 入れよう。",
    day:"日が 変わったか、1日分が あるかを 見よう。",
    hour:"1日分を 分けた あとの 時間を たしかめよう。",
    minute:"時が 変わった あとの 分を たしかめよう。",
  };
  const button=(id,text,primary=false,attrs="")=>'<button type="button" data-day="'+id+'" id="day-'+id+
    '" class="'+(primary?"primary":"quiet-button")+'" '+attrs+'>'+text+'</button>';
  const escape=value=>value.replace(/[&<>"]/g,char=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[char]));
  function route(host,requested,speak,shouldFocus) {
    const key="sansu-hitotsuzutsu-day-span-v1", stages=data.stages;
    let book={};
    try {book=JSON.parse(LessonRuns.storage.getItem(key))||{};} catch {}
    const index=Math.max(0,Math.min(stages.length-1,requested??book.resume??0));
    const stage=LessonRuns.order(stages[index]);
    book.resume=index;
    book.stages??={};
    const saved=book.stages[index]??={item:0,results:[]};
    const row=()=>stage.rows[saved.item];
    function begin() {
      Object.assign(saved,{cursor:row().start??0,values:["","",""],moves:[],issues:[],hint:false,open:false,note:"",done:false});
    }
    if(!saved.moves)begin();
    const persist=()=>{try{LessonRuns.storage.setItem(key,JSON.stringify(book));}catch{}};
    host.innerHTML='<div class="unit-bar day-unit"><a class="back-link" href="#home">もくじ</a><h1>'+data.title+'</h1></div>'+
      '<section class="lesson-panel" aria-labelledby="stage-title"><div class="lesson-header"><h2 id="stage-title">'+stage.title+
      '</h2><div class="progress" id="day-progress"></div></div><div id="day-exercise"></div></section>'+
      '<details class="steps"><summary>やる ところを えらぶ</summary><div class="step-list">'+
      stages.map((step,i)=>'<a class="step-button" href="#day-span/'+(i+1)+'"'+(i===index?' aria-current="step"':'')+'>'+step.title+'</a>').join("")+
      '</div></details>';
    const exercise=host.querySelector("#day-exercise");

    function prompt(q) {
      if(q.kind==="whole")return q.prompt;
      if(q.kind==="duration")return q.hours+"時間"+(q.extra?q.extra+"分":"")+"は 何日と 何時間 何分？";
      return data.clock(q.start)+"から "+q.minutes+"分 進むと、いつ？";
    }
    function band(label,from,to,marked,{min=0,max=1440,ticks=["午前0時","昼12時","次の0時"]}={}) {
      const percent=minute=>100*(minute-min)/(max-min);
      const range='<span class="day-band-fill" aria-hidden="true" style="left:'+percent(from)+'%;width:'+
        (percent(to)-percent(from))+'%"></span>';
      return '<div class="day-band-label">'+label+(marked?' <strong>ここ</strong>':'')+'</div><div class="day-band">'+range+
        '</div><div class="day-ticks" aria-hidden="true">'+ticks.map(tick=>'<span>'+tick+'</span>').join("")+'</div>';
    }
    const demoStep=()=>saved.example??0;
    const showDemo=()=>index<2&&!saved.complete&&!saved.done&&!saved.item&&!saved.moves.length&&
      !saved.hint&&!saved.issues.length&&!saved.values.some(Boolean)&&demoStep()<3;
    function example() {
      const step=demoStep(), crossing=index===1;
      const messages=crossing?[
        "午後11時40分から 20分 すすむと、今日の おわり。",
        "今日の おわりと、次の日の 午前0時は 同じ ばしょ。",
        "次の日に 20分。今日の20分と あわせて 40分 すすんだね。",
      ]:[
        "午前0時から お昼の12時まで、12時間 すすもう。",
        "お昼の12時から 次の 午前0時へ、もう12時間。",
        "12時間と 12時間で 24時間。午前0時から 次の 午前0時までが 1日。",
      ];
      const tape=crossing?
        band("今日の さいごの 1時間",1420,step?1440:1420,step===0,{min:1380,max:1440,ticks:["午後11時","30分","今日のおわり"]})+
        band("次の日の はじめの 1時間",0,step===2?20:0,step>0,{min:0,max:60,ticks:["午前0時","30分","午前1時"]}):
        band("午前0時から はじまる 帯",0,720*step,true);
      return '<div class="question day"><small>べつの お手本</small><h3 id="day-prompt" tabindex="-1">'+messages[step]+
        '</h3><div class="day-model day-example">'+tape+'</div>'+
        button("example",step===2?"れんしゅうへ":crossing?"20分 すすむ":"12時間 つなぐ",true)+'</div>';
    }
    function board(q) {
      const whole=q.kind==="whole", current=whole?q.blocks.slice(0,saved.cursor).reduce((sum,n)=>sum+n,0)*60:saved.cursor;
      const today=Math.min(current,1440), after=Math.max(0,current-1440), start=whole?0:q.start;
      const indicator=current>=1440?"次の日の ":"今日の ";
      const elapsed=current-start;
      const midnight=!whole&&current>=1440 ? '<p>今日 '+(1440-start)+'分 と、次の日 '+after+'分</p>' : "";
      const moves=whole?button("segment","次の まとまりを つなぐ",true,saved.cursor<q.blocks.length?"":"disabled"):
        button("step-60","+1時間")+button("step-10","+10分")+button("step-5","+5分")+button("step-1","+1分");
      return '<div class="day-model" role="group" aria-label="'+indicator+data.clock(current)+'まで 進んだ">'+
        band("今日",start,today,current<1440)+(whole?"":band("次の日",0,after,current>=1440))+
        '<p class="day-position">'+indicator+data.clock(current)+'<br>進めた 時間 '+Math.floor(elapsed/60)+'時間 '+elapsed%60+'分</p>'+midnight+'</div>'+
        (saved.done?"":'<div class="day-moves">'+moves+button("undo","一つ もどす",false,saved.moves.length?"":"disabled")+'</div>');
    }
    function inputs(q) {
      const arrival=q.kind==="walk"||q.kind==="arrival";
      const labels=q.kind==="whole"?["日","時間"]:arrival?["日を えらぶ","時（0～23）","分"]:["日","時間","分"];
      const entry=labels.map((label,i)=>{
        const raw=saved.values[i]||"";
        const field=arrival&&i===0?
          '<select id="day-value-0" data-day-value="0"'+(saved.done?" disabled":"")+'><option value=""'+(raw===""?" selected":"")+'>えらぶ</option>'+
            '<option value="0"'+(raw==="0"?" selected":"")+'>今日</option><option value="1"'+(raw==="1"?" selected":"")+'>次の日</option></select>':
          '<input type="text" id="day-value-'+i+'" data-day-value="'+i+'" inputmode="numeric" maxlength="2" autocomplete="off" value="'+escape(raw)+'"'+
            (saved.done?" readonly":"")+'>';
        return '<label>'+label+field+'</label>';
      }).join("");
      return '<div class="day-fields'+(arrival?" day-arrival":"")+'">'+entry+'</div>';
    }
    function render(focus) {
      const inDemo=showDemo();
      const progress=host.querySelector("#day-progress");
      progress.hidden=inDemo;
      progress.textContent=(saved.item+1)+" / "+stage.rows.length;
      if(inDemo)exercise.innerHTML=example();
      else if(saved.complete){
        const count=kind=>saved.results.filter(r=>r.outcome===kind).length;
        exercise.innerHTML='<div class="complete"><h3 id="day-prompt" tabindex="-1">できたこと</h3><p>自力 '+count("independent")+
          '問 ・ 見直して正解 '+count("retry")+'問 ・ 練習 '+count("practice")+'問</p><div class="action-row">'+button("again","もう一度")+
          (index<stages.length-1?'<a class="primary" href="#day-span/'+(index+2)+'">次のステップ</a>':'<a class="primary" href="#grade/2/day-span">れんしゅうを えらぶ</a>')+
          '</div></div>';
      }else{
        const q=row(), guided=!stage.independent;
        exercise.innerHTML='<form class="question day"><h3 id="day-prompt" tabindex="-1" data-read-question>'+prompt(q)+'</h3>'+
          (guided?board(q):"")+inputs(q)+'<p class="result-slot" role="status" id="day-note"'+(saved.done?' data-kind="success"':'')+'>'+saved.note+'</p>'+
          '<div class="action-row">'+(saved.done?button("next","次へ",true):
            (guided?button("hint","手がかり",false,'aria-expanded="'+saved.open+'" aria-controls="day-guide"'):"")+
            '<button type="submit" class="primary" id="day-check">たしかめる</button>')+'</div>'+
          (guided&&!saved.done?'<p id="day-guide"'+(saved.open?"":" hidden")+'>'+
            (q.kind==="whole"?"昼の 前と あとを 合わせよう。午前0時から 次の 午前0時までが 1日。":"60分で 1時間。午前0時を 通ると 次の日に なるよ。")+"</p>":"")+
          '</form>';
      }
      if(focus)exercise.querySelector("#day-"+focus)?.focus({preventScroll:true});
    }
    function saveInput(event) {
      const id=event.target.dataset.dayValue;
      if(id===undefined||saved.done)return;
      saved.values[Number(id)]=event.target.value;
      persist();
    }
    exercise.addEventListener("input",saveInput);
    exercise.addEventListener("change",saveInput);
    exercise.addEventListener("submit",event=>{
      event.preventDefault();
      if(saved.done)return;
      const q=row(), length=q.kind==="whole"?2:3;
      const values=saved.values.slice(0,length);
      const code=data.issue(q,values,saved.cursor);
      if(code){saved.issues.push(code);saved.note=messages[code];}
      else{
        const [days,hours,minutes]=data.expected(q);
        saved.note=q.kind==="whole"?"午前0時から 次の 午前0時まで。1日 ＝ 24時間。":
          q.kind==="duration"?days+"日と "+hours+"時間 "+minutes+"分。1日は 24時間だね。":
          (days?"次の日の ":"今日の ")+data.clock(q.start+q.minutes)+"（"+hours+"時 "+minutes+"分）";
        saved.results.push({id:q.id,outcome:stage.independent?(saved.issues.length?"retry":"independent"):"practice",
          hint:saved.hint,moves:saved.moves,issues:saved.issues,response:values});
        saved.done=true;
      }
      persist();render(saved.done?"next":"check");
    });
    exercise.addEventListener("click",event=>{
      const action=event.target.closest("[data-day]")?.dataset.day;
      if(!action)return;
      let focus=action;
      if(action==="example"&&showDemo()){
        saved.example=demoStep()+1;focus="prompt";
      }else if(action==="again"){
        saved.item=0;saved.complete=false;saved.results=[];saved.example=3;begin();focus="prompt";
      }else if(action==="next"&&saved.done){
        if(saved.item+1===stage.rows.length)saved.complete=true;
        else {saved.item++;begin();}
        focus="prompt";
      }else if(saved.done)return;
      else if(action==="hint"&&!stage.independent) {
        saved.open=!saved.open;saved.hint ||= saved.open;
      }else if(action==="segment"&&saved.cursor<row().blocks.length){
        saved.moves.push({from:saved.cursor,to:saved.cursor+1});saved.cursor++;
        focus=saved.cursor===row().blocks.length?"value-0":"segment";
      }else if(action.startsWith("step-")){
        const to=saved.cursor+Number(action.slice(5));
        if(to>=2880)return;
        saved.moves.push({from:saved.cursor,to});saved.cursor=to;
      }else if(action==="undo"){
        const last=saved.moves.pop();
        if(!last)return;
        saved.cursor=last.from;focus=row().kind==="whole"?"segment":"step-60";
      }else return;
      if(action!=="hint")saved.note="";
      persist();render(focus);
      if(focus==="prompt")speak(exercise.querySelector("#day-prompt").textContent);
    });
    persist();render(shouldFocus?"prompt":null);
    if(shouldFocus)speak(exercise.querySelector("#day-prompt").textContent);
    return index;
  }
  return {route};
})();
