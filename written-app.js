"use strict";

const WrittenLesson = (() => {
  const {title,names,stages,digit,sum,width,phases,parse,issue,guidance,examples,independent,plan} = WrittenData;
  const storage = "sansu-hitotsuzutsu-written-v1";
  const place = i => names[i]+"の位";
  const {button,field,form,insert,bindTrace}=WrittenInput.create("written-");
  let panel,stage,index,state,say;
  const problem = () => state.retry ? independent(index,state.results.length) : stage.rows[state.results.length];
  const activity = () => problem() ? phases(stage.kind,problem()) : [];
  const step = () => activity()[state.part];
  const exactCells = () => Boolean(independent(index,0));
  const inCell = q => exactCells() && ["memo","digit"].includes(q.type);
  const showSupport = () => stage.kind!=="solo" && !state.retry;
  const modelAlways = q => stage.kind==="work" && !state.retry &&
    (!exactCells() || (q.type==="exchange" && !state.results.length));
  const cellLabel = q => place(q.place)+(q.type==="memo"?"の メモ":"の 答え");
  const fresh = (results=[],keys=false) => ({
    results,keys,part:0,answers:[],value:"",source:null,level:0,max:0,hint:false,wrong:"",
    tries:[],traced:[],trace:false,done:false,retry:false,prior:null,
  });
  function load() {
    try { return JSON.parse(LessonRuns.storage.getItem(storage)) || {}; } catch { return {}; }
  }
  function save() {
    try { LessonRuns.storage.setItem(storage,JSON.stringify({...load(),[index]:state})); } catch {}
  }

  function prompt(q) {
    if (!problem()) return "れんしゅう おしまい";
    if (state.done) return "できたね。";
    if (q.type==="align") return "下の数の「"+q.number+"」を 置く 位を えらぼう。";
    if (q.type==="exchange" && exactCells()) return state.source===null ?
      (problem().op==="＋"?"10こを まとめる 位を おそう。":"1つ ほどく 位を おそう。") :
      place(state.source)+"から、うつす 先の 位を おそう。";
    if (q.type==="exchange") return state.source===null ? "どの 位の まとまりを かえますか。" :
      place(state.source)+"から、どの 位へ うつしますか。";
    if (q.type==="memo") return q.role==="carry" ? place(q.place)+"に くり上げた 数を 小さく 書こう。" :
      place(q.place)+(q.role==="from"?"に のこった":"が もらった あとの")+" まとまりの 数を 書こう。";
    if (q.type==="digit") return place(q.place)+"の 答えを 書こう。";
    if (q.type==="sign") return "この お話は、どちらの 計算ですか。";
    if (q.type==="inverse") return "答えから 元の 数に もどすには、どちらの 計算？";
    if (q.type==="check") return "逆の 計算の 答えを 書こう。";
    return "筆算で 答えを もとめよう。";
  }

  function expressions(p,q) {
    if (q?.type==="sign" || (q?.type==="total" && stage.kind==="solo" && p.story)) return "";
    const original = p.a+" "+p.op+" "+p.b;
    if (["inverse","check"].includes(q?.type)) {
      const op = q.type==="inverse" ? "□" : p.op==="＋"?"−":"＋";
      return original+" ＝ "+sum(p)+"。 "+sum(p)+" "+op+" "+p.b+" ＝"+(state.done?" "+p.a:"");
    }
    return original+(state.done ? " ＝ "+sum(p) : "");
  }

  function spoken() {
    const p = stage && problem();
    if (!p) return stage ? "れんしゅう おしまい" : title;
    return [p.story,expressions(p,step()),prompt(step())].filter(Boolean).join(" ");
  }

  function board(p,q) {
    // The problem stays in view while the student changes one column at a time.
    const memos = new Map(), results = new Map(), placed = new Set();
    const steps = activity();
    state.answers.forEach((answer,i) => {
      const entry = steps[i];
      if (entry.type==="align") placed.add(entry.place);
      if (entry.type==="memo") memos.set(entry.place,answer);
      if (entry.type==="digit") results.set(entry.place,answer);
    });
    const visible = !p.story || (q.type!=="sign" && stage.kind!=="solo") || state.done;
    const parts = Array.from({length:width(p)},(_,i) => width(p)-1-i);
    const row = (name,content,cls="") => '<div class="written-row '+cls+'"><span aria-hidden="true">'+name+'</span>'+
      parts.map(i => '<div class="written-cell"'+(q.place===i && q.type!=="align" && !state.done?' data-current':'')+'>'+content(i)+'</div>').join("")+'</div>';
    const number = (n,i) => n>=10**i ? digit(n,i) : "";
    const memoLabel = (value,i) => '<small aria-label="'+place(i)+'の メモ '+value+'">'+value+'</small>';
    const labels = stage.kind!=="solo" ? row("",i => names[i],"written-labels") : "";
    const editing = !state.done && inCell(q);
    const cell = () => field(state,{embedded:true,limit:2,label:cellLabel(q)});
    const notes = memos.size || q.type==="memo" ? row("",i => {
      if(editing && q.type==="memo" && q.place===i) {
        const prior=memos.get(i);
        return (prior===undefined?"":'<s class="written-old-memo" aria-label="前の メモ '+prior+'">'+prior+'</s>')+cell();
      }
      return memos.has(i)?memoLabel(memos.get(i),i):"";
    },"written-memo"):"";
    const lower = row(p.op,i => q.type==="align" && !placed.has(i) ?
      button("place-"+i,"□",' data-place="'+i+'" aria-label="'+place(i)+'に 置く"'+
        (state.hint&&state.level>=3&&i===q.place?' data-guide':"")) :
      stage.kind!=="align" || placed.has(i) ? number(p.b,i) : "");
    const answers = row("",i => editing && q.type==="digit" && q.place===i ? cell() : results.has(i) ? results.get(i) :
      state.done && i<String(sum(p)).length ? digit(sum(p),i) : "","written-result");
    const horizontal = stage.kind==="solo" || ["inverse","check"].includes(q.type);
    const formula = expressions(p,q);
    const original = p.a+" "+p.op+" "+p.b;
    return (p.story ? '<p class="written-story">'+p.story+'</p>' : "") + (!visible ? "" :
      '<p class="written-equation'+(!horizontal && q.type!=="align"?' visually-hidden':'')+'">'+
      (formula || (state.done?original+" ＝ "+sum(p):""))+'</p>'+
      (horizontal?"":'<div class="written-paper'+(q.type==="align"?' written-align':'')+'" style="--places:'+parts.length+
      '" role="group" aria-label="筆算">'+labels+notes+row("",i => {
        const d = number(p.a,i);
        return d!=="" && p.op==="−" && memos.has(i) ? "<s>"+d+"</s>" : d;
      })+lower+answers+'</div>'));
  }

  function tiles(q) {
    const counts = q.before || q.counts;
    if (!counts || (!modelAlways(q) && !(state.hint && state.level>=2))) {
      if (q.type!=="exchange") return "";
      return exchangeButtons(q,counts);
    }
    const selected = state.source;
    return '<div class="written-blocks" style="--places:'+counts.length+'" role="group" aria-label="位ごとの ブロック">'+
      counts.map((_,offset) => {
        const i = counts.length-1-offset, n = counts[i];
        const blocks = Array.from({length:n},(_,j) => '<i class="written-block block-'+i+'"'+
          (i===selected && j<q.n?' data-picked':"")+'></i>').join("");
        const label = place(i)+"、"+n+"こ";
        const content = '<strong>'+names[i]+' '+n+'こ</strong><span class="written-pieces" aria-hidden="true">'+
          blocks+'</span>';
        return q.type==="exchange" ? exchangeButton(i,content,label,q) :
          '<div class="written-block-column" role="img" aria-label="'+label+'">'+content+'</div>';
      }).join("")+'</div>';
  }

  function exchangeButton(i,content,label,q) {
    const choosing = state.source===null;
    const guide = state.hint && state.level>=3 && i===(choosing?q.from:q.to);
    return button("move-"+i,content,' data-move="'+i+'" aria-label="'+label+(choosing?"を えらぶ":"へ うつす")+
      '" aria-pressed="'+(state.source===i)+'"'+(guide?' data-guide':""),"quiet-button written-block-column");
  }

  function exchangeButtons(q,counts) {
    return '<div class="written-blocks" style="--places:'+counts.length+'">'+counts.map((_,offset) => {
      const i=counts.length-1-offset;
      return exchangeButton(i,names[i],place(i),q);
    }).join("")+'</div>';
  }

  function inputs(p,q) {
    if (q.type==="align") return "";
    if (q.type==="exchange") return tiles(q)+(state.source===null?"":'<p class="written-selected">'+
      place(state.source)+'の '+q.n+'こを えらんだ</p>'+button("undo","えらび直す"));
    if (["sign","inverse"].includes(q.type)) {
      return '<div class="written-signs">'+["＋","−"].map((op,i) => button("op-"+i,op,i===0?
        ' data-op="＋" aria-label="たし算"':' data-op="−" aria-label="ひき算"')).join("")+'</div>';
    }
    const traceable = showSupport() && q.type==="memo" && q.role==="carry";
    const label = q.type==="memo"?place(q.place)+"の メモ":q.type==="digit"?place(q.place)+"の 答え":"答え";
    return tiles(q)+form(state,{label,traceable,embedded:inCell(q)});
  }

  function demo() {
    const examplesByStage = {
      1: {a:478,b:315,op:"＋"},
      2: {a:685,b:423,op:"＋"},
      4: {a:4382,b:602,op:"−"},
      5: {a:2314,b:786,op:"−"},
      6: {a:5002,b:374,op:"−"},
    };
    const sample=examplesByStage[index];
    const label=sample.a+" "+sample.op+" "+sample.b;
    return plan(sample).filter(q=>q.type==="exchange").flatMap(q=>[false,true].map(after=>{
      const counts=after?q.after:q.before;
      const diagram='<p>'+label+'</p><div class="written-blocks" style="--places:'+counts.length+'">'+
        counts.map((_,j)=>{
          const i=counts.length-1-j;
          const blocks=('<i class="written-block block-'+i+'"></i>').repeat(counts[i]);
          return '<div class="written-block-column"><strong>'+names[i]+' '+counts[i]+'こ</strong>'+
            '<span class="written-pieces" aria-hidden="true">'+blocks+'</span></div>';
        }).join("")+'</div>';
      const noteRow = after ? '<p class="written-demo-note">'+
        (sample.op==="−" ? place(q.from)+"の メモは "+q.after[q.from]+"。 " : "")+
        place(q.to)+"の メモは "+(sample.op==="＋"?q.take:q.after[q.to])+"。</p>" : "";
      return [diagram+noteRow, after ? place(q.to)+"に "+q.take+"こ ふえたよ。メモは 数字の 上に 書くよ。" :
        place(q.from)+"の "+q.n+"こを、"+place(q.to)+"に うつすよ。"];
    }));
  }

  function clue(p,q) {
    const type = state.wrong || (q.type==="exchange"? (p.op==="＋"?"group":"source") :
      q.role==="from"?"donor":q.role==="to"?"receiver":q.role==="carry"?"carry":
      q.type==="digit"?"total":q.type);
    if (!state.hint) return "";
    const location = q.place===undefined?"使う 数の 位置を 見よう。":place(q.place)+"の 一欄に 注目しよう。";
    const message = state.level<=2 ? guidance[type][state.level-1] : state.level===3 ?
      (q.type==="exchange"?"わくで 示した 位を えらぼう。":location) :
      examples[["align","sign","inverse"].includes(type)?type:
        type==="check"?"inverse":p.op==="＋"?"add":"sub"];
    return '<div class="written-help" id="written-help" tabindex="-1"><p>'+message+'</p>'+
      (state.level<4 ? button("more","つぎの ヒント") : "")+'</div>';
  }

  function render(focus) {
    const p = problem(), q = step();
    panel.innerHTML = '<a class="back-link" href="#home">もくじへ</a> <a class="back-link" href="#written">単元の 入口</a>'+
      '<h2 id="stage-title" tabindex="-1">'+stage.title+'</h2>'+
      (!p ? '<h3 id="written-prompt" tabindex="-1">れんしゅう おしまい</h3>'+
        (stages[index+1]?'<a class="primary" href="#written/'+(index+2)+'">つぎの ステップ</a>':"")+
        button("restart","もう一度")+PositionLesson.link("written","/"+(index+1)) : '<p class="written-progress">'+(state.results.length+1)+' / '+stage.rows.length+' 問'+(state.retry?"　別の 問題で たしかめる":"")+'</p>'+
        '<h3 id="written-prompt" tabindex="-1"'+(!state.done && inCell(q)?' data-action-cue="type"':'')+'>'+prompt(q)+'</h3>'+
        board(p,q)+(!state.done ? inputs(p,q) : "")+
        '<p id="written-status" role="status" class="result-slot">'+(state.wrong?
          feedback(state.wrong):"")+'</p>'+
        '<div class="written-tools">'+(state.done?button("next",retryAvailable()?"別の 問題で たしかめる":"つぎへ","","primary"):
          !showSupport()?"":button("hint","ヒント",' aria-expanded="'+state.hint+'"'))+'</div>'+
        (state.done?"":clue(p,q)));
    if(p && showSupport() && !state.done && !state.results.length && !state.part){
      SansuG3Examples.attach(panel.querySelector("#written-prompt"),exactCells()?demo():SansuG3Examples.written(index),()=>{state.max=Math.max(1,state.max);save();});
    }
    const input=panel.querySelector("#written-value");
    if (input) input.setSelectionRange(input.value.length,input.value.length);
    if (focus) (panel.querySelector("#"+focus) || panel.querySelector("#written-prompt"))?.focus({preventScroll:true});
  }

  const retryAvailable = () => !state.retry && (state.max || state.tries.length) && independent(index,state.results.length);
  const evidence = () => ({support:state.max,retries:state.tries,trace:state.traced});
  const feedback = code => showSupport() || code==="format" ? guidance[code][0] : "もういちど たしかめよう。";

  function fail(code,focus) {
    state.wrong = code;
    if (!state.tries.includes(state.part)) state.tries.push(state.part);
    if (showSupport()) state.max = Math.max(1,state.max);
    save();
    render(focus);
    say(feedback(code));
  }

  function accepted(value) {
    state.answers.push(value);
    if (state.part+1===activity().length) state.done = true;
    else state.part++;
    Object.assign(state,{value:"",wrong:"",source:null,trace:false,hint:false,level:0});
    save();
    render(state.done?"written-next":inCell(step())?"written-value":"written-prompt");
    say(spoken());
  }

  function check() {
    if (!problem() || state.done) return;
    const q=step(), value=parse(state.value);
    if (value===q.answer) accepted(value);
    else fail(issue(problem(),q,value),"written-value");
  }

  function act(event) {
    const b = event.target.closest("button[id^=written-]");
    if (!b || b.type==="submit") return;
    const id = b.id.slice(8), q = step();
    const {move,key,op,place:slot} = b.dataset;
    if (key!==undefined || id==="erase") return insert(panel,state,key ?? "",save);
    if (op) return op===q.answer?accepted(op):fail(q.type,b.id);
    if (slot!==undefined) return Number(slot)===q.place?accepted(q.number):fail("align",b.id);
    let focus=b.id;
    if (move!==undefined) {
      const i=Number(move);
      if (state.source===null) {
        if (i!==q.from) return fail(problem().op==="＋"?"group":"source",b.id);
        state.source=i;
      } else {
        if (i!==q.to) return fail("direction",b.id);
        return accepted([q.from,q.to]);
      }
      state.wrong="";
    } else if (id==="undo") {
      focus="written-move-"+state.source;
      state.source=null;
      state.wrong="";
    } else if (id==="hint" || id==="more") {
      state.hint = id==="more" || !state.hint;
      state.level = id==="more" ? Math.min(4,state.level+1) : Math.max(1,state.level);
      state.max = Math.max(state.level,state.max);
      if (state.hint) focus="written-help";
    } else if (id==="keys") state.keys=!state.keys;
    else if (id==="trace") {
      state.trace=!state.trace;
      if (state.trace) state.max=Math.max(3,state.max);
    } else if (id==="next" || id==="restart") {
      const {results,keys}=state;
      if(id==="restart") state=fresh([],keys);
      else if(state.retry) state=fresh([...results,{...state.prior,
        retry:state.tries.length?"retried":"independent",retryEvidence:evidence()}],keys);
      else if(retryAvailable()) state={...fresh(results,keys),retry:true,prior:evidence()};
      else state=fresh([...results,evidence()],keys);
      focus="written-prompt";
    } else return;
    save();
    render(focus);
    if (id==="next" || id==="restart" || move!==undefined) say(spoken());
  }

  function route(app,requested,speak,shouldFocus) {
    say=speak;
    const records=load();
    app.innerHTML='<section class="lesson-panel written-lesson" aria-label="'+title+'"></section>';
    panel=app.firstElementChild;
    stage=stages[requested];
    if (!stage) {
      panel.innerHTML='<a class="back-link" href="#home">もくじへ</a><h2 id="stage-title" tabindex="-1">'+title+
        '</h2><ul class="group-menu">'+stages.map((s,i) => '<li><a href="#written/'+(i+1)+'">'+s.title+
        '</a> <small>'+(records[i]?.results.length || 0)+' / '+s.rows.length+' 問</small></li>').join("")+
        '</ul><p><a href="#column">2年生の ひっ算を おさらい</a></p>';
      panel.insertAdjacentHTML("beforeend",PositionLesson.link("written"));
      if (shouldFocus) panel.querySelector("#stage-title").focus();
      return null;
    }
    index=requested;
    state=records[index] || fresh();
    panel.addEventListener("click",act);
    const edited = event => {
      if (event.target.id!=="written-value" || event.isComposing) return;
      state.value=event.target.value;
      event.target.removeAttribute("aria-invalid");
      save();
    };
    panel.addEventListener("input",edited);
    panel.addEventListener("compositionend",edited);
    panel.addEventListener("submit",event => { event.preventDefault(); check(); });
    bindTrace(panel,()=>{
      if (!state.traced.includes(state.part)) state.traced.push(state.part);
      state.value="1";
      state.wrong="";
      save();
    });
    render(shouldFocus?"stage-title":"");
    if (shouldFocus) say(spoken());
    return index;
  }

  return {route,spoken};
})();
