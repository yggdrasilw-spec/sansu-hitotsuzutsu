"use strict";

const WrittenMultiplyLesson = (() => {
  const {title,stages,names,digit,product,part,width,phases,parse,error,hints,independent,guidesCell,partialCells,sumCells}=WrittenMultiplyData;
  const routeId="written-multiply";
  const prefix="wm-";
  const storage="sansu-hitotsuzutsu-written-multiply-v1";
  const {button,field,form,insert,bindTrace}=WrittenInput.create(prefix);
  const place=i=>names[i]+"の位";
  let panel,stage,index,state,say;

  const problem=()=>state.retry?independent(index,state.results.length):stage.rows[state.results.length];
  const steps=()=>problem() ? phases(stage.kind,problem()) : [];
  const current=()=>steps()[state.part];
  const solo=()=>stage.kind==="solo";
  const supportAllowed=()=>!solo()&&!state.retry;
  const inCell=q=>q&&!state.done&&!state.legacyLine&&guidesCell(index,q.type);
  const cellsFor=(p,q)=>q.type==="total"?sumCells(p):partialCells(p,q.row);
  const activeCell=(p,q)=>cellsFor(p,q)[state.lineDone];
  const fresh=(results=[],keys=false)=>({
    results,keys,part:0,answers:[],value:"",selected:null,level:0,max:0,open:false,
    wrong:"",tries:[],traced:[],trace:false,done:false,lineDone:0,legacyLine:false,retry:false,sumCarry:false,sumMemos:{},cellVersion:2,
  });
  function load() {
    try { return JSON.parse(LessonRuns.storage.getItem(storage)) || {}; } catch { return {}; }
  }
  function save() {
    try { LessonRuns.storage.setItem(storage,JSON.stringify({...load(),[index]:state})); } catch {}
  }
  const prompt=q=>{
    if (!q) return "れんしゅう おしまい";
    if (state.done) return "できたね。";
    switch(q.type) {
      case "align": return "下の数を 置く 位を えらぼう。";
      case "factor": return (q.row===0?"一行目":"二行目")+"で 使う、下の数の 位を えらぼう。";
      case "shift": return "二行目は、右から どの 位に 書き始めますか。";
      case "bundle": return state.selected===null?"10こを まとめる 位を えらぼう。":"えらんだ 10こを、どの 位へ うつしますか。";
      case "fact": return "一の位の かけ算は いくつですか。";
      case "digit": return place(q.place)+"に のこる 数字を 書こう。";
      case "memo": return place(q.place)+"に くり上げる 数を 小さく 書こう。";
      case "last": return place(q.place)+"に のこった まとまりを 書こう。";
      case "line":
        if(inCell(q)) return (q.row===0?"一行目":"二行目")+"の "+place(activeCell(problem(),q).place)+"に 一けた 書こう。";
        return (q.row===0?"一行目":"二行目")+"の 部分積を、数で 書こう。";
      case "total":
        if(inCell(q)) {
          const at=activeCell(problem(),q).place;
          return state.sumCarry?place(at+1)+"に、足し算の くり上がりを 書こう。":
            place(at)+"の 上下を 足して、一けた 書こう。";
        }
        return solo()?"筆算で 答えを もとめよう。":"二つの 行を 足して、答えを 書こう。";
    }
  };
  const equation=p=>p.a+" × "+p.b;
  function spoken() {
    const p=stage && problem();
    if (!p) return stage?"れんしゅう おしまい":title;
    return [p.story,!p.story||state.done?equation(p).replace("×","かける"):"",prompt(current())].filter(Boolean).join(" ");
  }
  const shownDigit=(n,i)=>n>=10**i || (i===0&&n===0) ? digit(n,i) : "";
  function board(p,q) {
    const history=steps().slice(0,state.answers.length);
    const memo=new Map(), written=new Map();
    let first,second,lower,shifted=false;
    history.forEach((step,i)=>{
      const value=state.answers[i];
      if (step.type==="memo") memo.set(step.place,value);
      if (step.type==="digit" || step.type==="last") written.set(step.place,value);
      if (step.type==="factor") lower=value;
      if (step.type==="shift") shifted=true;
      if (step.type==="line" && step.row===0) first=value;
      if (step.type==="line" && step.row===1) second=value;
    });
    const positions=Array.from({length:width(p)},(_,i)=>width(p)-1-i);
    const focusPlace=inCell(q)&&q.type==="total"?state.lineDone+Number(state.sumCarry):q.place;
    const row=(operator,content,cls="")=>'<div class="written-row '+cls+'"><span aria-hidden="true">'+operator+'</span>'+
      positions.map(i=>'<div class="written-cell"'+(!state.done&&focusPlace===i?' data-current':'')+'>'+content(i)+'</div>').join("")+'</div>';
    const choice=(i,text)=>button("place-"+i,text,' data-place="'+i+'" aria-label="'+
      (q.type==="align"?p.b+"を "+place(i)+"に 置く":place(i))+'"'+
      (state.open&&state.level===3&&i===q.answer?' data-guide':""));
    const entry=label=>field(state,{embedded:true,limit:2,label});
    const activeLine=q.type==="line"&&inCell(q);
    const line=(r,i)=>{
      if(!activeLine||q.row!==r) return "";
      const cells=partialCells(p,r);
      const at=cells.findIndex(cell=>cell.place===i);
      if(at===state.lineDone) return entry((r===0?"一行目":"二行目")+" "+place(i));
      return at>=0&&at<state.lineDone?cells[at].digit:"";
    };
    const labels=row("",i=>names[i],"written-labels");
    const activeTotal=q.type==="total"&&inCell(q);
    const totalCell=activeTotal?activeCell(p,q):null;
    const showSumMemo=q.type==="total"&&(state.sumCarry||Object.keys(state.sumMemos||{}).length>0);
    const sumNotes=showSumMemo?row("",i=>{
      if(activeTotal&&state.sumCarry&&i===totalCell.place+1) return entry(place(i)+"の 足し算の くり上がり");
      const value=state.sumMemos?.[i];
      return value===undefined?"":'<small aria-label="'+place(i)+'へ 足し算で '+value+'">'+value+'</small>';
    },"written-memo wm-sum-memo"):"";
    const notes=memo.size || q.type==="memo" ? row("",i=>{
      if(q.type==="memo"&&q.place===i&&inCell(q)) return entry(place(i)+"の 繰り上がり");
      return memo.has(i)?'<small aria-label="'+place(i)+'へ '+memo.get(i)+'">'+memo.get(i)+'</small>':"";
    },"written-memo"):"";
    const bottom=row("×",i=>{
      if (q.type==="align"&&!state.done) return choice(i,"□");
      const value=shownDigit(p.b,i);
      if (q.type==="factor"&&value!==""&&!state.done) return choice(i,value);
      return i===lower && value!=="" ? '<span class="wm-circled">'+value+'</span>':value;
    });
    const one=row("",i=>{
      if(["digit","last"].includes(q.type)&&q.place===i&&inCell(q)) return entry(place(i)+"の 答え");
      return first!==undefined?shownDigit(first,i):written.get(i)??line(0,i);
    },"written-result");
    const ten=p.b<10 || stage.kind==="first" ? "" : row("+",i=>{
      if(q.type==="shift"&&!state.done) return choice(i,"□");
      if (second!==undefined) return i>0?shownDigit(second,i):'<span aria-label="一の位は0">0</span>';
      if(activeLine&&q.row===1&&i>0) return line(1,i);
      return shifted&&i===0?'<span aria-label="一の位は0">0</span>':"";
    });
    const total=activeTotal?row("",i=>{
      if(!state.sumCarry&&i===totalCell.place) return entry(place(i)+"の 合計");
      return i<state.lineDone||state.sumCarry&&i===totalCell.place?shownDigit(product(p),i):"";
    },"written-result"):
      state.done && ["sum","zero"].includes(stage.kind) ?
      row("",i=>shownDigit(product(p),i),"written-result"):"";
    const text=p.story?'<p>'+p.story+'</p>':"";
    if (solo()) return text+(p.story&&!state.done?"":'<p class="written-equation">'+equation(p)+(state.done?" ＝ "+product(p):"")+'</p>');
    return text+'<p class="'+(q.type==="align"?"written-equation":"visually-hidden")+'">'+equation(p)+'</p>'+
      '<div class="written-paper wm-board" style="--places:'+positions.length+'" role="group" aria-label="筆算">'+
      labels+notes+row("",i=>shownDigit(p.a,i))+bottom+one+ten+sumNotes+total+'</div>';
  }

  function bundle(q) {
    const selected=state.selected!==null;
    const column=(i,count)=>{
      const mark=i===state.selected;
      const pieces=Array.from({length:count},(_,j)=>'<i class="written-block block-'+i+
        '"'+(mark&&j<10?' data-picked':"")+'></i>').join("");
      return button("bundle-"+i,'<strong>'+place(i)+"　"+count+'こ</strong><span class="written-pieces" aria-hidden="true">'+pieces+'</span>',
        ' data-bundle="'+i+'" aria-pressed="'+mark+'"'+(state.open&&state.level===3&&i===(selected?q.to:q.answer)?' data-guide':""),"quiet-button written-block-column");
    };
    return '<div class="written-blocks wm-bundle" style="--places:2" role="group" aria-label="位ごとの まとまり">'+
      column(q.to,0)+column(q.place,q.amount)+'</div>'+
      (selected?'<p class="written-selected">10こを えらんだよ。</p>'+button("undo","えらび直す"):"");
  }

  function model(p,q) {
    if(state.retry) return "";
    if(q.type==="total"&&inCell(q)&&state.open&&state.level>=2) {
      const work=activeCell(p,q);
      const groups=digit(p.b,0),tens=digit(p.b,1);
      const instruction=state.sumCarry?"10こずつを 一まとまりに して、左の 位に 書こう。":
        place(work.place)+"： "+work.upper+" ＋ "+work.lower+(work.carry?" ＋ "+work.carry:"")+" ＝ □";
      const boxes=(n,cls)=>('<i class="'+cls+'"></i>').repeat(n);
      return '<div class="wm-model"><p>一行目は '+p.a+' が '+groups+'組、二行目は '+p.a+' が '+tens*10+'組。'+
        '分けた 組を 両方 足すと '+p.b+'組。</p><div class="wm-product-groups" aria-hidden="true">'+
        boxes(groups,"units")+boxes(tens,"tens")+'</div>'+
        '<p>'+instruction+'</p></div>';
    }
    if(q.type==="line"&&inCell(q)&&state.open&&state.level>=2) {
      const work=activeCell(p,q);
      const expression=work.zero?"0組なので、この 行は 0。":work.upper===undefined?"残った 繰り上がりを この 位に 書こう。":
        work.upper+" × "+work.factor+(work.carry?" ＋ "+work.carry:"")+" ＝ □";
      return '<p class="wm-model">'+p.a+' × '+digit(p.b,q.row)*10**q.row+' の 行。 '+expression+'</p>';
    }
    const supported=state.open&&state.level>=2;
    if([3,4].includes(index)&&q.type==="memo"&&supported) {
      const full=Math.floor(q.amount/10);
      const groups=Array.from({length:Math.ceil(q.amount/10)},(_,i)=>{
        const count=Math.min(10,q.amount-i*10);
        return '<div class="wm-carry-group"'+(i<full?' data-ten-bundle':"")+'>'+
          '<i></i>'.repeat(count)+'</div>';
      }).join("");
      return '<p class="wm-model">'+q.amount+'こを 10こずつ。できた まとまりを 数えよう。</p>'+
        '<div class="wm-carry-groups" aria-hidden="true">'+groups+'</div>';
    }
    const early=["digits","bundle","carry"].includes(stage.kind);
    if (q.type==="digit"&&stage.kind==="bundle"&&q.place===0) {
      const loose=q.amount-10;
      return '<div class="wm-exchanged" role="group" aria-label="十の位に 1まとまり、一の位に '+loose+'こ">'+
        '<div><strong>十の位へ</strong><span class="wm-exchanged-ten" aria-hidden="true">10</span></div>'+
        '<div><strong>一の位に のこった</strong><span class="wm-exchanged-loose" aria-hidden="true">'+
        '<i></i>'.repeat(loose)+'</span></div></div>';
    }
    if (q.type==="digit"&&(early||supported)) return '<p class="wm-model">'+
      digit(p.a,q.place)+' × '+p.b+(q.carry?' ＋ '+q.carry:'')+' ＝ □</p>';
    if (q.type==="memo"&&(stage.kind==="bundle"||supported)) return '<p class="wm-model">'+q.amount+'こを 10こずつに まとめよう。</p>';
    if (q.type==="line"&&supported) return '<p class="wm-model">'+p.a+' × '+digit(p.b,q.row)*10**q.row+' ＝ □</p>';
    return "";
  }

  function clue(q) {
    if (!state.open) return "";
    const code=state.wrong || q.type;
    const text=state.level<=2?hints[code][state.level-1]:
      state.level===3?(
        q.type==="line"&&q.row===1?"十の位から 書くので、一の位には 0を 置くよ。":
        q.type==="memo"&&q.answer===1?"「なぞって 書く」で 小さい数字の 書き方を ためせるよ。":
        ["align","factor","shift","bundle"].includes(q.type)?"点線が ついた 位を 見よう。":
        q.place!==undefined?place(q.place)+"の 一欄に 注目しよう。":"先に 一の位を たしかめよう。"
      ):problem().b<10?"28 × 4では、8 × 4 ＝ 32。2を 書いて、十に3を くり上げる。2 × 4 ＋ 3 ＝ 11 だから、答えは112。":
        "31 × 23では、一行目は31 × 3 ＝ 93。二行目は31 × 20 ＝ 620。位を そろえて 足すと713。";
    return '<div class="written-help" id="wm-help" tabindex="-1"><p>'+text+'</p>'+
      (state.level<4?button("more","つぎの ヒント"):"")+'</div>';
  }

  function render(focus) {
    const p=problem(),q=current();
    const embedded=inCell(q);
    const formVisible=q&&!["align","factor","shift","bundle"].includes(q.type);
    panel.innerHTML='<a class="back-link" href="#home">もくじへ</a> <a class="back-link" href="#'+routeId+'">単元の 入口</a>'+
      '<h2 id="stage-title" tabindex="-1">'+stage.title+'</h2>'+
      (!p?'<h3 id="wm-prompt" tabindex="-1">れんしゅう おしまい</h3>'+
        (stages[index+1]?'<a class="primary" href="#'+routeId+'/'+(index+2)+'">つぎの ステップ</a>':"")+button("restart","もう一度")+PositionLesson.link("written-multiply","/"+(index+1)):
        '<p class="written-progress">'+(state.results.length+1)+' / '+stage.rows.length+' 問'+(state.retry?"　別の 問題で 自力確認":"")+'</p>'+
        '<h3 id="wm-prompt" tabindex="-1">'+prompt(q)+'</h3>'+
        (embedded?'<p data-action-cue="type">枠の □に 一けた 書こう。</p>':"")+board(p,q)+
        (state.done?"":q.type==="bundle"?bundle(q):formVisible?model(p,q)+form(state,{
          label:q.type==="memo"?place(q.place)+"の メモ":q.type==="line"?"部分積":q.type==="fact"?"九九の 答え":"答え",
          embedded,traceable:supportAllowed()&&q.type==="memo"&&q.answer===1,
        }):"")+
        '<p id="wm-status" class="result-slot" role="status">'+(state.wrong?feedback(state.wrong):"")+'</p>'+
        '<div class="written-tools">'+(state.done?button("next",!state.retry&&(state.max||state.tries.length)&&independent(index,state.results.length)?"別の 問題で たしかめる":"つぎへ","","primary"):
          !supportAllowed()?"":button("hint","ヒント",' aria-expanded="'+state.open+'"'))+'</div>'+
        (state.done?"":clue(q)));
    if(p && supportAllowed() && !state.done && state.results.length===0 && state.part===0){
      SansuG3Examples.attach(panel.querySelector("#wm-prompt"),SansuG3Examples.multiply(index),()=>{state.max=Math.max(1,state.max);save();});
    }
    const input=panel.querySelector("#wm-value");
    if (input) input.setSelectionRange(input.value.length,input.value.length);
    if(focus) (panel.querySelector("#"+focus)||panel.querySelector("#wm-prompt"))?.focus({preventScroll:true});
  }
  const feedback=code=>solo()&&code!=="format"?"もう一度 たしかめよう。":hints[code][0];
  function fail(code,focus) {
    state.wrong=code;
    if (!state.tries.includes(state.part)) state.tries.push(state.part);
    if (supportAllowed()) state.max=Math.max(1,state.max);
    save();
    render(focus);
    say(feedback(code));
  }
  function advanceCell() {
    Object.assign(state,{value:"",wrong:"",open:false,level:0});
    save();
    render("wm-value");
    say(spoken());
  }

  function accept(value) {
    const done=state.part+1===steps().length;
    state.answers.push(value);
    if (!done) state.part++;
    Object.assign(state,{done,value:"",wrong:"",selected:null,trace:false,open:false,level:0,lineDone:0,legacyLine:false});
    save();
    render(done?"wm-next":inCell(current())?"wm-value":"wm-prompt");
    say(spoken());
  }
  function act(event) {
    const b=event.target.closest("button[id^=wm-]");
    if (!b || b.type==="submit") return;
    const id=b.id.slice(prefix.length),q=current();
    const {place:slot,bundle:column,key}=b.dataset;
    if(key!==undefined || id==="erase") return insert(panel,state,key??"",save);
    if(slot!==undefined) return Number(slot)===q.answer?accept(Number(slot)):fail(q.type,b.id);
    let focus=b.id;
    if(column!==undefined) {
      const i=Number(column);
      if(state.selected!==null) return i===q.to?accept([q.place,i]):fail("move",b.id);
      if(i!==q.answer) return fail("bundle",b.id);
      state.selected=i;
      state.wrong="";
    } else if(id==="undo") {
      focus="wm-bundle-"+state.selected;
      state.selected=null;
      state.wrong="";
    } else if(id==="hint" || id==="more") {
      state.open=id==="more"||!state.open;
      state.level=id==="more"?Math.min(4,state.level+1):Math.max(1,state.level);
      state.max=Math.max(state.level,state.max);
      if(state.open) focus="wm-help";
    } else if(id==="keys") state.keys=!state.keys;
    else if(id==="trace") {
      state.trace=!state.trace;
      if(state.trace) state.max=Math.max(3,state.max);
    } else if(id==="next" || id==="restart") {
      if(id==="restart") state=fresh([],state.keys);
      else {
        const evidence={support:state.max,retries:state.tries,trace:state.traced};
        const {results,keys}=state;
        if(state.retry) {
          state=fresh([...results,{...state.prior,retry:state.tries.length?"retried":"independent",retryEvidence:evidence}],keys);
        } else if((state.max||state.tries.length)&&independent(index,results.length)) {
          state={...fresh(results,keys),retry:true,prior:evidence};
        } else {
          state=fresh([...results,evidence],keys);
        }
      }
      focus="wm-prompt";
    } else return;
    save();
    render(focus);
    if(column!==undefined || id==="next" || id==="restart") say(spoken());
  }

  function route(app,requested,speak,shouldFocus) {
    say=speak;
    const records=load();
    app.innerHTML='<section class="lesson-panel written-lesson wm-lesson" aria-label="'+title+'"></section>';
    panel=app.firstElementChild;
    stage=stages[requested];
    if(!stage) {
      panel.innerHTML='<a class="back-link" href="#home">もくじへ</a><h2 id="stage-title" tabindex="-1">'+title+'</h2>'+
        '<ul class="group-menu">'+stages.map((s,i)=>'<li><a href="#'+routeId+'/'+(i+1)+'">'+s.title+
        '</a> <small>'+(records[i]?.results.length||0)+' / '+s.rows.length+' 問</small></li>').join("")+
        '</ul><p><a href="#multiply">かけ算を おさらい</a></p><p><a href="https://yggdrasilw-spec.github.io/suji-ninshiki/3nen_kakezan_hissan.html">かけ算の筆算⑴の 説明アプリ</a></p>';
      panel.insertAdjacentHTML("beforeend",PositionLesson.link("written-multiply"));
      if(shouldFocus) panel.querySelector("#stage-title").focus();
      return null;
    }
    index=requested;
    state=records[index]||fresh();
    const upgradingEarly=state.cellVersion!==2&&[0,1,2,4].includes(index);
    if(state.lineDone===undefined||!state.cellVersion&&[7,8].includes(index)||upgradingEarly) {
      state.lineDone=0;
      const type=current()?.type;
      state.legacyLine=Boolean(state.value)&&(["line","total"].includes(type)||upgradingEarly&&guidesCell(index,type));
    }
    if(!state.cellVersion) {
      state.cellVersion=1;
      state.sumMemos={};
      state.sumCarry=false;
    }
    state.cellVersion=2;
    panel.addEventListener("click",act);
    const edited=event=>{
      if(event.target.id!=="wm-value"||event.isComposing) return;
      state.value=event.target.value;
      event.target.removeAttribute("aria-invalid");
      save();
    };
    panel.addEventListener("input",edited);
    panel.addEventListener("compositionend",edited);
    panel.addEventListener("submit",event=>{
      event.preventDefault();
      const p=problem(),q=current();
      const raw=state.value.normalize("NFKC").trim();
      const value=inCell(q)&&!/^\d$/.test(raw)?null:parse(raw);
      if(inCell(q)&&q.type==="total"){
        const cells=cellsFor(p,q), work=cells[state.lineDone];
        if(state.sumCarry){
          if(value!==work.next) return fail(value===null?"format":"sum-carry","wm-value");
          state.sumMemos[work.place+1]=value;
          state.sumCarry=false;
        }else{
          if(value!==work.digit) return fail(value===null?"format":"sum-cell","wm-value");
          if(work.next){
            state.sumCarry=true;
            return advanceCell();
          }
        }
        if(state.lineDone+1===cells.length) return accept(q.answer);
        state.lineDone++;
        return advanceCell();
      }
      if(inCell(q)&&q.type==="line"){
        const cells=cellsFor(p,q);
        if(value!==cells[state.lineDone].digit) return fail(value===null?"format":cells[state.lineDone].zero?"zero-cell":"line-cell","wm-value");
        if(state.lineDone+1===cells.length) return accept(q.answer);
        state.lineDone++;
        return advanceCell();
      }
      if(value===q.answer) accept(value);
      else fail(error(p,q,value),"wm-value");
    });
    bindTrace(panel,()=>{
      if (!state.traced.includes(state.part)) state.traced.push(state.part);
      state.value="1";
      state.wrong="";
      save();
    });
    render(shouldFocus?"stage-title":"");
    if(shouldFocus) say(spoken());
    return index;
  }
  return {route,spoken};
})();
