"use strict";
const PairedBarsLesson=(()=>{
  const d=PairedBarsData, phases=["find","scale","read"];
  const prompt={
    find:"くらべる 二つの 棒を、①・②の 順に えらぼう。",
    scale:"軸の 数を 見て、1目盛り分の 数を 書こう。",
    read:"①と②を 読んで、大小と ちがいを 答えよう。",
  };
  const hints={
    find:"先に なかまの 名前を さがし、次に 同じ 組や 時間の 棒を 見よう。",
    scale:"0の となりの 線までが 1目盛り。",
    read:"線の 間の 数と、1目盛り分の 数を 使おう。0から のびない 棒は 0。",
  };
  const errors={
    choose:"くらべる ところを えらぼう。",legend:"なかまの 名前と、組や 時間の 名前を 両方 たしかめよう。",
    blank:"空いている ところに 数を 書こう。",format:"数か、問題の 単位を 付けた 数を 書こう。",
    scale:"となりどうしの 目盛りの 数の ちがいを 見よう。",difference:"大きい 数から 小さい 数を ひこう。",
    zero:"0から 棒が のびているか たしかめよう。","tick-count":"目盛りの 間の 数を、そのまま 答えにしていないかな。",
    value:"棒の 先が、軸の どの 数と そろうかを 見よう。",relation:"①と②の 数を くらべよう。",
  };
  const button=(id,text,checked=null,main=false,extra="")=>'<button type="button" id="paired-'+id+'" data-paired="'+id+
    '" class="'+(main?"primary":"quiet-button")+'"'+(checked===null?"":' aria-pressed="'+checked+'"')+' '+extra+'>'+text+'</button>';
  const escape=value=>value.replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
  function route(host,requested,speak,shouldFocus){
    const key="sansu-hitotsuzutsu-paired-bars-v1";
    let book={};
    try{book=JSON.parse(LessonRuns.storage.getItem(key))||{};}catch{}
    const stages=d.stages,index=Math.min(stages.length-1,Math.max(0,requested??book.resume??0)),stage=LessonRuns.order(stages[index]);
    book.resume=index;book.stages??={};
    const s=book.stages[index]??={item:0,results:[]};
    const row=()=>stage.rows[s.item],phase=()=>phases[s.step];
    function begin(){
      Object.assign(s,{step:0,selected:[null,null],active:0,tick:"",answers:["","",""],relation:null,actions:[],issues:[],hint:false,open:false,note:"",done:false});
    }
    if(!s.actions)begin();
    const save=()=>{try{LessonRuns.storage.setItem(key,JSON.stringify(book));}catch{}};
    host.innerHTML='<div class="unit-bar paired-unit"><a class="back-link" href="#home">もくじ</a><h1>'+d.title+'</h1></div>'+
      '<section class="lesson-panel" aria-labelledby="stage-title"><div class="lesson-header"><h2 id="stage-title">'+stage.title+
      '</h2><div id="paired-progress" class="progress"></div></div><div id="paired-panel"></div></section>'+
      '<details class="steps"><summary>やる ところを えらぶ</summary><div class="step-list">'+stages.map((x,i)=>
      '<a class="step-button" href="#paired-bars/'+(i+1)+'"'+(i===index?' aria-current="step"':'')+'>'+x.title+'</a>').join("")+'</div></details>';
    const panel=host.querySelector("#paired-panel");
    const targets=q=>q.pair.map((point,i)=>["①","②"][i]+d.description(q,point));
    function chart(q){
      const cap=d.cap(q);
      const ticks=Array.from({length:cap+1},(_,i)=>'<span>'+i*q.tick+'</span>').join("");
      const groups=q.categories.map((label,i)=>{
        const bars=q.series.map((series,j)=>{
          const point=[i,j], selected=s.selected.findIndex(value=>d.equal(value,point)), n=q.heights[i][j];
          const title=series+(selected>=0?" "+["①","②"][selected]:"");
          const body='<span class="paired-series">'+title+'</span><span class="paired-track"><span class="paired-length series-'+j+
            '" style="width:'+100*n/cap+'%"></span></span>';
          const aria=d.description(q,point)+"。0から "+n+"目盛り分。";
          return phase()==="find"?button("bar-"+i+"-"+j,body,selected>=0,false,'aria-label="'+aria+'"'):
            '<div class="paired-bar" aria-label="'+aria+'">'+body+'</div>';
        }).join("");
        return '<section class="paired-group"><h4>'+label+'</h4>'+bars+'</section>';
      }).join("");
      return '<div class="paired-chart" style="--tick:'+100/cap+'%">'+groups+'<div class="paired-axis"><span>'+q.unit+
        '</span><div>'+ticks+'</div></div></div>';
    }
    function input(id,label,value){
      return '<label>'+label+'<input id="paired-'+id+'" data-paired-entry="'+id+'" type="text" inputmode="numeric" autocomplete="off" maxlength="8" value="'+escape(value)+'"></label>';
    }
    function controls(q){
      const labels=targets(q);
      if(phase()==="find")return '<div class="action-row">'+labels.map((label,i)=>button("slot-"+i,label,s.active===i)).join("")+'</div>';
      if(phase()==="scale")return '<div class="paired-answers">'+input("tick","1目盛り分（"+q.unit+"）",s.tick)+'</div>';
      if(s.done)return "";
      return '<div class="paired-answers">'+s.answers.map((x,i)=>input("answer-"+i,(labels[i]||"ちがい")+"（"+q.unit+"）",x)).join("")+'</div>'+
        '<fieldset><legend>どちらが 多い？</legend><div class="action-row">'+[["first","①"],["second","②"],["same","同じ"]].map(([id,label])=>
          button("relation-"+id,label,s.relation===id)).join("")+'</div></fieldset>';
    }
    function render(focus){
      host.querySelector("#paired-progress").textContent=(s.item+1)+" / "+stage.rows.length;
      if(s.complete){
        const count=x=>s.results.filter(r=>r.outcome===x).length;
        panel.innerHTML='<div class="complete"><h3 id="paired-prompt" tabindex="-1">できたこと</h3><p>自力 '+count("independent")+
          '問 ・ 見直して正解 '+count("retry")+'問 ・ 練習 '+count("practice")+'問</p><div class="action-row">'+button("again","もう一度")+
          (index<stages.length-1?'<a class="primary" href="#paired-bars/'+(index+2)+'">次のステップ</a>':
            '<a class="primary" href="#grade/3/paired-bars">れんしゅうを えらぶ</a>')+'</div></div>';
      }else{
        const q=row(), p=phase(), choices=controls(q);
        panel.innerHTML='<form class="question paired"><h3 id="paired-prompt" tabindex="-1" data-read-question>'+q.title+'。'+
          targets(q).join("と ")+'を くらべよう。</h3><p id="paired-instruction" tabindex="-1">'+prompt[p]+'</p>'+
          (p==="find"?choices:"")+chart(q)+(p==="find"?"":choices)+'<p id="paired-note" class="result-slot" role="status"'+
          (s.done?' data-kind="success"':'')+'>'+s.note+'</p><div class="action-row">'+
          (s.done?button("next","次へ",null,true):(!stage.solo?button("hint",s.open ? "手がかりを とじる" : "手がかり",s.open):"")+
            '<button id="paired-check" type="submit" class="primary">たしかめる</button>')+'</div>'+
          (!stage.solo&&!s.done&&s.open?'<p class="paired-help">'+hints[p]+'</p>':"")+'</form>';
      }
      if(focus)panel.querySelector("#paired-"+focus)?.focus({preventScroll:true});
    }
    panel.addEventListener("input",e=>{
      const id=e.target.dataset.pairedEntry;
      if(!id||s.done)return;
      if(id==="tick")s.tick=e.target.value;
      else s.answers[Number(id.slice(7))]=e.target.value;
      save();
    });
    panel.addEventListener("submit",e=>{
      e.preventDefault();
      if(s.done)return;
      const q=row(), p=phase(), code=d.assess(q,p,s);
      let focus="check";
      if(code){
        s.issues.push({phase:p,code});s.note=errors[code];
        if(p==="find"){s.active=s.selected.findIndex((x,i)=>!d.equal(x,q.pair[i]));focus="slot-"+s.active;}
      }else if(p!=="read"){s.step++;s.note="";s.open=false;focus="instruction";}
      else{
        const [a,b]=d.values(q);
        s.done=true;focus="next";s.note="①は "+a+q.unit+"、②は "+b+q.unit+"。ちがいは "+Math.abs(a-b)+q.unit+"。";
        s.results.push({id:q.id,selected:s.selected,tick:s.tick,answers:s.answers,relation:s.relation,actions:s.actions,
          issues:s.issues,hint:s.hint,outcome:stage.solo?(s.issues.length?"retry":"independent"):"practice"});
      }
      save();render(focus);
      if(focus==="instruction")speak(prompt[phase()]);
    });
    panel.addEventListener("click",e=>{
      const id=e.target.closest("[data-paired]")?.dataset.paired;
      if(!id)return;
      let focus=id;
      const [field,a,b]=id.split("-");
      if(id==="again"){s.item=0;s.complete=false;s.results=[];begin();focus="prompt";}
      else if(id==="next"&&s.done){if(s.item+1===stage.rows.length)s.complete=true;else {s.item++;begin();}focus="prompt";}
      else if(s.done)return;
      else if(id==="hint"&&!stage.solo){s.open=!s.open;s.hint ||= s.open;}
      else if(field==="slot"&&phase()==="find")s.active=Number(a);
      else if(field==="bar"&&phase()==="find"){
        const point=[Number(a),Number(b)];
        const other=1-s.active;
        if(d.equal(s.selected[other],point))s.selected[other]=null;
        s.selected[s.active]=point;s.actions.push({position:s.active,point});
        if(s.selected[other]===null){s.active=other;focus="slot-"+other;}
      }else if(field==="relation"&&phase()==="read")s.relation=a;
      else return;
      save();render(focus);
      if(focus==="prompt")speak(panel.querySelector("#paired-prompt").textContent);
    });
    save();render(shouldFocus?"prompt":null);
    if(shouldFocus)speak(panel.querySelector("#paired-prompt").textContent);
    return index;
  }
  return {route};
})();
