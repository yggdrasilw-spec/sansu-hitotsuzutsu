"use strict";

const G2ActivitiesLesson=(()=>{
  const data=G2ActivitiesData;
  const errors={
    outside:"わくから はみ出すよ。場所か 向きを かえてみよう。",
    overlap:"となりの ピースと かさなるよ。",gap:"まだ 空いている マスが あるよ。",
    two:"一つ分と、いくつ分を えらぼう。",product:"全部の 数と 合っているかな。",
    reverse:"順を 入れかえても 同じ 組だよ。別の まとまりを 作ろう。",
    jump:"前に 進んだ はばと そろえよう。",
    ten:"小さい 十と 大きい 十の どちらに 近いかな。",
    sum:"えらんだ 二つの 十を たしてみよう。",
  };
  const button=(id,label,attr="",main=false)=>'<button type="button" id="g2a-'+id+'" data-g2a="'+id+
    '" class="'+(main?"primary":"quiet-button")+'" '+attr+'>'+label+'</button>';
  const pressed=x=>' aria-pressed="'+x+'"';
  const rect=(x,y,w,h,cls)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" class="'+cls+'"></rect>';

  const introductions={
    "g2-equal-jumps": {
      text:["2から 3ずつ 進むよ。ひとつ目は 5。","5からも 同じ はばで 進むと 8。矢じるし 2本で 2回。"],
      diagram:["2　→ 3すすむ →　5","2　→ 3すすむ →　5　→ 3すすむ →　8"],
      action:"同じ はばで もう 1回",
    },
    "g2-add-estimate": {
      text:["24は 20と30の、どちらに 近いかな。17も 10と20で くらべよう。","24は20に、17は20に 近い。20＋20で、およそ40だね。"],
      diagram:[
        ["24から 20まで 4、30まで 6","17から 10まで 7、20まで 3"],
        ["24 → 20","17 → 20","20 ＋ 20 ≈ 40"],
      ],
      action:"近い 十に そろえる",
    },
    "g2-factor-pairs": {
      text:["16こを、2こずつ まとめると 8くみ。","いまの 16こを、4こずつに まとめ直すと 4くみ。全部は 同じ 16こ。"],
      diagram:["[●●] [●●] [●●] [●●] [●●] [●●] [●●] [●●]","[●●●●] [●●●●] [●●●●] [●●●●]"],
      action:"4こずつに まとめ直す",
    },
  };

  function route(host,key,requested,speak,shouldFocus){
    const unit=data.units[key],tile=key==="g2-tiling",operation=unit.operation,storage="sansu-hitotsuzutsu-"+key+"-v1";
    let book={};
    try{book=JSON.parse(LessonRuns.storage.getItem(storage))||{};}catch{}
    const index=Math.max(0,Math.min(unit.stages.length-1,requested??book.resume??0));
    const stage=unit.stages[index];
    book.resume=index;book.stages??={};
    const s=book.stages[index]??={item:0,results:[]};
    const row=()=>stage.rows[s.item];
    const guided=()=>operation?s.item===0:!stage.solo;
    const prompt=()=>operation==="jumps"?row().start+"から "+row().size+"ずつ、"+row().count+"回 進もう。":
      operation==="estimate"?row().addends.join(" ＋ ")+" の こたえは およそ いくつ？":tile?(row().square?"正方形":"長方形")+"で わくを しきつめよう。":
      row().total+"こに なる かけ算を、ちがう まとまりで 二つ 作ろう。";
    function begin(){
      Object.assign(s,{placed:row().seeded?[[0,0,false]]:[],x:0,y:0,turned:false,
        answers:[],draft:[],actions:[],issues:[],hint:false,open:false,note:"",done:false});
    }
    if(!s.actions)begin();
    const save=()=>{try{LessonRuns.storage.setItem(storage,JSON.stringify(book));}catch{}};
    host.innerHTML='<div class="unit-bar g2a-unit"><a class="back-link" href="#home">もくじ</a><h1>'+unit.title+'</h1></div>'+
      '<section class="lesson-panel g2a" aria-labelledby="stage-title"><div class="lesson-header"><h2 id="stage-title">'+stage.title+
      '</h2><div class="progress" id="g2a-progress"></div></div><div id="g2a-exercise"></div></section>'+
      '<details class="steps"><summary>やる ところを えらぶ</summary><div class="step-list">'+unit.stages.map((v,i)=>
        '<a class="step-button" href="#'+key+'/'+(i+1)+'"'+(i===index?' aria-current="step"':'')+'>'+v.title+'</a>').join("")+
      '</div></details>';
    const exercise=host.querySelector("#g2a-exercise");

    function tileBoard(q){
      const cells=Array.from({length:q.width*q.height},(_,i)=>[i%q.width,Math.floor(i/q.width)]);
      const used=new Set(s.placed.flatMap(p=>data.cells(q,p).map(c=>c.join(","))));
      const hint=s.open?data.firstEmpty(q,s.placed):null;
      const isHint=(x,y)=>hint?.[0]===x&&hint?.[1]===y;
      const piece=([x,y,turned],cls)=>rect(x,y,q.square||!turned?2:1,q.square||turned?2:1,cls);
      const board=cells.map(([x,y])=>rect(x,y,1,1,"g2a-cell")).join("")+
        s.placed.map((p,i)=>piece(p,q.seeded&&i===0?"g2a-seed":"g2a-piece")).join("")+
        (hint?rect(...hint,1,1,"g2a-mark"):"")+
        (s.done?"":piece([s.x,s.y,s.turned],"g2a-preview"));
      const anchors=cells.map(([x,y])=>button("cell-"+x+"-"+y,isHint(x,y)?"○":String(x+1),
        pressed(s.x===x&&s.y===y)+' aria-label="'+(y+1)+'行 '+(x+1)+'列'+(used.has(x+","+y)?"、ピースあり":"、空き")+
        (isHint(x,y)?"、手がかり":"")+'"')).join("");
      return '<p>置いた ピース '+s.placed.length+' / '+q.width*q.height/(q.square?4:2)+' 枚</p>'+
        '<div class="g2a-grid" style="--cols:'+q.width+';--rows:'+q.height+'">'+
        '<svg aria-hidden="true" viewBox="0 0 '+q.width+' '+q.height+'">'+board+'</svg>'+
        (s.done?"":'<div class="g2a-anchors" role="group" aria-label="ピースの 左上を えらぶ">'+anchors+'</div>')+'</div>'+
        (s.done?"":'<div class="action-row">'+(q.square?"":button("turn","向き："+(s.turned?"たて":"よこ")+"。回す"))+
          button("put","ここに 置く","",true)+button("undo","1枚 もどす",s.placed.length>Number(Boolean(q.seeded))?"":"disabled")+
          '</div>');
    }

    function factors(q){
      const model=([a,b])=>'<span class="g2a-array" aria-hidden="true">'+Array.from({length:b},()=>
        '<span>'+"<i></i>".repeat(a)+'</span>').join("")+'</span>';
      const pairs=s.answers.map(([a,b])=>'<li>'+a+' × '+b+' ＝ '+q.total+model([a,b])+'</li>').join("");
      return (pairs?'<ol class="g2a-pairs">'+pairs+'</ol>':"")+
        (s.done?"":'<p>一つ分 '+(s.draft[0]??"□")+'こ × '+(s.draft[1]??"□")+' 組</p>'+
          '<div class="g2a-numbers" role="group" aria-label="'+(s.draft.length===0?"一つ分":"組の 数")+'">'+
          Array.from({length:9},(_,i)=>button("number-"+(i+1),i+1)).join("")+'</div><div class="action-row">'+
          button("erase","数を 入れなおす",s.draft.length?"":"disabled")+button("add","この かけ算を 入れる","",true)+'</div>');
    }

    function operationBoard(q){
      const moves=s.draft, phase=moves.length;
      const buttons=(values,prefix)=>'<div class="g2a-numbers">'+values.map(n=>button(prefix+"-"+n,String(n))).join("")+"</div>";
      const undo=phase&&!s.done?button("operation-undo","1つ もどす"):"";
      if(operation==="jumps"){
        const at=moves.at(-1)??q.start;
        const next=data.jumpEnd(q,phase+1);
        const options=guided()?[next]:[at+1,at+2,at+3,at+4];
        const scale=Array.from({length:data.jumpEnd(q,q.count)+3},(_,n)=>'<span'+
          (n===at?' class="g2a-at" aria-label="いまは '+n+'"':"")+">"+n+"</span>").join("");
        return '<div class="g2a-numberline" style="--ticks:'+(data.jumpEnd(q,q.count)+3)+'" aria-label="すうちょくせん">'+scale+"</div>"+
          '<p aria-live="polite">進んだ ところ　'+[q.start,...moves].join(" → ")+"　（"+phase+"回）</p>"+
          (s.done?"":'<p>つぎに 着く 数は？</p>'+buttons(options,"jump")+undo);
      }
      const [left,right]=q.addends;
      const rounded=left+" → "+(moves[0]??"□")+"　　"+right+" → "+(moves[1]??"□");
      if(s.done)return "<p>"+rounded+"</p>";
      if(phase===2){
        const sum=moves[0]+moves[1];
        return "<p>"+rounded+"</p><p>十を たすと およそ？</p>"+buttons(guided()?[sum]:s.item===1?[sum,sum+10,sum-10]:[sum+10,sum-10,sum],"sum")+undo;
      }
      const n=q.addends[phase], [low,high]=data.nearbyTens(n);
      return "<p>"+rounded+"</p><p>"+n+"は どの 十に 近い？</p>"+
        (guided()&&s.open?"<p>"+n+"から "+low+"までは "+(n-low)+"。"+high+"までは "+(high-n)+"。</p>":"")+
        buttons(guided()?[data.nearestTen(n)]:[low,high],"ten")+undo;
    }

    const sample=introductions[key];
    const introStep=()=>s.intro??0;
    const showIntro=()=>sample&&guided()&&introStep()<2&&!s.item&&!s.results.length&&!s.draft.length&&!s.actions.length&&!s.issues.length&&!s.hint;
    function workedExample() {
      const step=introStep();
      return '<div class="question"><small>べつの 見本</small><h3 id="g2a-prompt" tabindex="-1">'+sample.text[step]+'</h3>'+
        '<p class="fo-expression">'+[].concat(sample.diagram[step]).join("<br>")+'</p>'+button("intro",step?"れんしゅうへ":sample.action,'data-action-cue="action"',true)+'</div>';
    }

    function render(focus){
      const progress=host.querySelector("#g2a-progress");
      progress.hidden=Boolean(showIntro());
      progress.textContent=(s.item+1)+" / "+stage.rows.length;
      if(s.complete){
        const count=type=>s.results.filter(v=>v.outcome===type).length;
        exercise.innerHTML='<div class="complete"><h3 id="g2a-prompt" tabindex="-1">れんしゅう おしまい</h3>'+
          (guided()&&!operation?"":'<p>自力 '+count("independent")+'問 ・ 見直し '+count("retry")+'問</p>')+'<div class="action-row">'+
          (operation?"":button("again","もう一度"))+(index+1<unit.stages.length?'<a class="primary" href="#'+key+'/'+(index+2)+'">次の ステップ</a>':
          '<a class="primary" href="#grade/2/'+key+'">れんしゅうを えらぶ</a>')+'</div></div>';
      }else if(showIntro()){
        exercise.innerHTML=workedExample();
      }else{
        const hint=operation==="jumps"?"いまの 数から、同じ はばの 目もりを 数えよう。矢じるし 1本が 1回だよ。":operation==="estimate"?"小さい 十までと 大きい 十までの きょりを くらべよう。":tile?"○の マスを ふくむように ピースを 置いてみよう。":"一つ分を かえると、同じ 全部の 数でも 組の 数が かわるよ。";
        exercise.innerHTML='<div class="question"><h3 id="g2a-prompt" tabindex="-1">'+prompt()+'</h3>'+
          (operation?operationBoard(row()):tile?tileBoard(row()):factors(row()))+'<p id="g2a-status" role="status" class="result-slot">'+s.note+'</p>'+
          '<div class="action-row">'+(s.done?button("next","次へ","",true):
            (tile?button("check","たしかめる"):"")+(guided()?button("hint","手がかり",'aria-expanded="'+s.open+'"'):""))+
          '</div>'+(guided()&&s.open&&!s.done?'<p>'+hint+'</p>':"")+'</div>';
      }
      if(focus)exercise.querySelector("#g2a-"+focus)?.focus({preventScroll:true});
    }

    function fail(code){s.issues.push(code);s.note=errors[code];}
    function success(){
      s.done=true;s.open=false;
      s.note=operation?"できたよ。":tile?"すき間も かさなりも ないね。":"同じ 数を ちがう まとまりで 作れたね。";
      s.results.push({outcome:guided()?"practice":s.issues.length?"retry":"independent",
        hint:s.hint,issues:s.issues,actions:s.actions,response:operation?s.draft:tile?s.placed:s.answers});
    }

    exercise.addEventListener("click",event=>{
      const id=event.target.closest("[data-g2a]")?.dataset.g2a;
      if(!id)return;
      const q=row();
      let focus=id;
      if(id==="intro"&&showIntro()){
        s.intro=introStep()+1;focus="prompt";
      }else if(id==="again"){
        s.item=0;s.complete=false;s.results=[];s.intro=2;begin();focus="prompt";
      }else if(id==="next"&&s.done){
        if(s.item+1===stage.rows.length)s.complete=true;
        else{s.item++;begin();}
        focus="prompt";
      }else if(s.done)return;
      else if(id==="hint"&&guided()){s.open=!s.open;s.hint ||= s.open;}
      else if(operation&&id==="operation-undo"){
        s.actions.push({undo:s.draft.pop()});s.note="1つ もどしたよ。";focus="prompt";
      }else if(operation&&/^(jump|ten|sum)-/.test(id)){
        const [move,n]=id.split("-"), value=Number(n), phase=s.draft.length;
        const expected=move==="jump"?data.jumpEnd(q,phase+1):
          move==="ten"?data.nearestTen(q.addends[phase]):s.draft[0]+s.draft[1];
        s.actions.push({[move]:value});
        if(value!==expected)fail(move);
        else{
          s.draft.push(value);s.note="";
          if(move==="sum"||move==="jump"&&s.draft.length===q.count){success();focus="next";}
          else focus="prompt";
        }
      }else if(id.startsWith("cell-")){
        const [,x,y]=id.split("-");
        s.x=Number(x);s.y=Number(y);s.note="";
      }else if(id==="turn"){s.turned=!s.turned;s.note="";}
      else if(id==="put"){
        const p=[s.x,s.y,s.turned],issue=data.issue(q,s.placed,p);
        if(issue)fail(issue);
        else{
          s.placed.push(p);s.actions.push({place:p});s.note="";
          if(!data.firstEmpty(q,s.placed))focus="check";
        }
      }else if(id==="undo"){
        s.actions.push({undo:s.placed.pop()});s.note="1枚 もどしたよ。";focus="put";
      }else if(id==="check"){
        if(data.firstEmpty(q,s.placed))fail("gap");
        else{success();focus="next";}
      }else if(id.startsWith("number-")){
        if(s.draft.length===2)s.draft=[];
        s.draft.push(Number(id.slice(7)));s.note="";
        if(s.draft.length===2)focus="add";
      }else if(id==="erase"){s.draft=[];s.note="";focus="number-1";}
      else if(id==="add"){
        const issue=data.factorIssue(q,s.answers,s.draft);
        if(issue)fail(issue);
        else{
          s.answers.push(s.draft);s.actions.push({pair:s.draft});s.draft=[];s.note="";
          if(s.answers.length===2){success();focus="next";}
          else focus="number-1";
        }
      }else return;
      save();render(focus);
      if(focus==="prompt"&&!s.complete)speak(showIntro()?sample.text[introStep()]:prompt());
    });
    save();render(shouldFocus?"prompt":null);
    if(shouldFocus&&!s.complete)speak(showIntro()?sample.text[introStep()]:prompt());
    return index;
  }

  return {route};
})();
