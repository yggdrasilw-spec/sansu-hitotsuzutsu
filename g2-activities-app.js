"use strict";

const G2ActivitiesLesson=(()=>{
  const data=G2ActivitiesData;
  const errors={
    outside:"わくから はみ出すよ。場所か 向きを かえてみよう。",
    overlap:"となりの ピースと かさなるよ。",gap:"まだ 空いている マスが あるよ。",
    two:"一つ分と、いくつ分を えらぼう。",product:"全部の 数と 合っているかな。",
    reverse:"順を 入れかえても 同じ 組だよ。別の まとまりを 作ろう。",
  };
  const button=(id,label,attr="",main=false)=>'<button type="button" id="g2a-'+id+'" data-g2a="'+id+
    '" class="'+(main?"primary":"quiet-button")+'" '+attr+'>'+label+'</button>';
  const pressed=x=>' aria-pressed="'+x+'"';
  const rect=(x,y,w,h,cls)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" class="'+cls+'"></rect>';

  function route(host,key,requested,speak,shouldFocus){
    const unit=data.units[key],tile=key==="g2-tiling",storage="sansu-hitotsuzutsu-"+key+"-v1";
    let book={};
    try{book=JSON.parse(localStorage.getItem(storage))||{};}catch{}
    const index=Math.max(0,Math.min(unit.stages.length-1,requested??book.resume??0));
    const stage=unit.stages[index],guided=!stage.solo;
    book.resume=index;book.stages??={};
    const s=book.stages[index]??={item:0,results:[]};
    const row=()=>stage.rows[s.item];
    const prompt=()=>tile?(row().square?"正方形":"長方形")+"で わくを しきつめよう。":
      row().total+"こに なる かけ算を、ちがう まとまりで 二つ 作ろう。";
    function begin(){
      Object.assign(s,{placed:row().seeded?[[0,0,false]]:[],x:0,y:0,turned:false,
        answers:[],draft:[],actions:[],issues:[],hint:false,open:false,note:"",done:false});
    }
    if(!s.actions)begin();
    const save=()=>{try{localStorage.setItem(storage,JSON.stringify(book));}catch{}};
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

    function render(focus){
      host.querySelector("#g2a-progress").textContent=(s.item+1)+" / "+stage.rows.length;
      if(s.complete){
        const count=type=>s.results.filter(v=>v.outcome===type).length;
        exercise.innerHTML='<div class="complete"><h3 id="g2a-prompt" tabindex="-1">れんしゅう おしまい</h3>'+
          (guided?"":'<p>自力 '+count("independent")+'問 ・ 見直し '+count("retry")+'問</p>')+'<div class="action-row">'+
          button("again","もう一度")+(index+1<unit.stages.length?'<a class="primary" href="#'+key+'/'+(index+2)+'">次の ステップ</a>':
          '<a class="primary" href="#grade/2/'+key+'">れんしゅうを えらぶ</a>')+'</div></div>';
      }else{
        const hint=tile?"○の マスを ふくむように ピースを 置いてみよう。":"一つ分を かえると、同じ 全部の 数でも 組の 数が かわるよ。";
        exercise.innerHTML='<div class="question"><h3 id="g2a-prompt" tabindex="-1">'+prompt()+'</h3>'+
          (tile?tileBoard(row()):factors(row()))+'<p id="g2a-status" role="status" class="result-slot">'+s.note+'</p>'+
          '<div class="action-row">'+(s.done?button("next","次へ","",true):
            (tile?button("check","たしかめる"):"")+(guided?button("hint","手がかり",'aria-expanded="'+s.open+'"'):""))+
          '</div>'+(guided&&s.open&&!s.done?'<p>'+hint+'</p>':"")+'</div>';
      }
      if(focus)exercise.querySelector("#g2a-"+focus)?.focus({preventScroll:true});
    }

    function fail(code){s.issues.push(code);s.note=errors[code];}
    function success(){
      s.done=true;s.open=false;
      s.note=tile?"すき間も かさなりも ないね。":"同じ 数を ちがう まとまりで 作れたね。";
      s.results.push({outcome:guided?"practice":s.issues.length?"retry":"independent",
        hint:s.hint,issues:s.issues,actions:s.actions,response:tile?s.placed:s.answers});
    }

    exercise.addEventListener("click",event=>{
      const id=event.target.closest("[data-g2a]")?.dataset.g2a;
      if(!id)return;
      const q=row();
      let focus=id;
      if(id==="again"){
        s.item=0;s.complete=false;s.results=[];begin();focus="prompt";
      }else if(id==="next"&&s.done){
        if(s.item+1===stage.rows.length)s.complete=true;
        else{s.item++;begin();}
        focus="prompt";
      }else if(s.done)return;
      else if(id==="hint"&&guided){s.open=!s.open;s.hint ||= s.open;}
      else if(id.startsWith("cell-")){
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
      if(focus==="prompt"&&!s.complete)speak(prompt());
    });
    save();render(shouldFocus?"prompt":null);
    if(shouldFocus&&!s.complete)speak(prompt());
    return index;
  }

  return {route};
})();
