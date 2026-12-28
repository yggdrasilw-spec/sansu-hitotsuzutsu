"use strict";

const NumberStructureLesson = (() => {
  const {fmt,places,digits,parseNumber,shiftValue} = NumberStructureData;
  const courses = {...NumberStructureData.courses,...ComparisonData.courses,...ReviewDecimalData.courses,...DecimalFractionData.courses};
  const {button,form,insert} = WrittenInput.create("ns-");
  let host,course,id,index,stage,state,say;

  const key = () => "sansu-hitotsuzutsu-"+id+"-v1";
  function read() {
    try { return JSON.parse(LessonRuns.storage.getItem(key())) || {}; } catch { return {}; }
  }
  function save() {
    try { LessonRuns.storage.setItem(key(),JSON.stringify({...read(),resume:index,[index]:state})); } catch {}
  }
  const fresh = (results=[],keys=false) => ({
    results,keys,part:0,value:"",selected:null,marked:0,level:0,seen:0,open:false,error:"",retried:false,done:false,
  });
  const barStage = () => id==="bar-table" && [2,3].includes(index);
  const solo = () => stage.solo || Boolean(state.barReview);
  const original = () => stage?.rows[state.results.length];
  const row = () => state.barReview ? ComparisonData.barReview(original(),state.barReview.offset) : original();
  function freshBarReview() {
    if (!barStage() || !state.done || state.barReview) return null;
    for (let offset=1;offset<=20;offset++) {
      const candidate=ComparisonData.barReview(original(),offset);
      if (!stage.rows.some(q=>q.key===candidate.key) && !(state.barVisits||[]).includes(candidate.key)) return {offset,key:candidate.key};
    }
    return null;
  }
  const task = () => row()?.steps[state.part];
  const spoken = () => !stage ? course.title : !row() ? "れんしゅう おしまい。" :
    state.done ? row().reason : [row().story,task().prompt,pictureDescription(row().picture)].filter(Boolean).join(" ")
      .replaceAll("÷","わる").replace("　□　"," と ");
  const pictureDescription = p => p?.kind==="line" ? "左はしは "+p.from+"、右はしは "+p.to+
    "。間は "+p.count+"つ。三角は 左から "+p.index+"つ目の 間の 先です。" : ComparisonModel.describe(p)||ReviewDecimalModel.describe(p)||DecimalFractionModel.describe(p);

  function marker(i,label,{active=false,marked=false,guide=false,symbol="✓"}={}) {
    const content = '<span aria-hidden="true">'+(marked ? symbol : guide ? "○" : "・")+'</span>';
    const attrs = (marked ? ' data-marked' : "")+(guide ? ' data-guide' : "");
    return active ? button("mark-"+i,content,' data-mark="'+i+'" aria-label="'+label+'" aria-pressed="'+marked+'"'+attrs,
      "quiet-button ns-marker") : '<span class="ns-marker"'+attrs+' aria-hidden="true">'+content+'</span>';
  }

  function axis(p,active=false,marked=0,guide=false,display=fmt) {
    const indices = Array.from({length:p.count+1},(_,i)=>i);
    return '<div class="ns-axis" role="group" aria-label="数直線。左はし '+display(p.from)+'、右はし '+display(p.to)+
      '。▲は 左から '+p.index+'つ目の 間の 先です。">'+
      '<div class="ns-ticks" style="--ticks:'+(p.count+1)+'" aria-hidden="true">'+indices.map(i=>
        '<span>'+(i===p.index?'▲':"")+'</span>').join("")+'</div>'+
      (active?'<div class="ns-intervals" style="--ticks:'+p.count+'">'+indices.slice(1).map((_,i)=>
        marker(i,(i+1)+"つ目の 間",{active:true,marked:i<marked,guide:guide&&i===marked&&i<p.index})).join("")+'</div>':"")+
      '<div class="ns-endpoints"><span>'+display(p.from)+'</span><span>'+display(p.to)+'</span></div></div>';
  }

  function table(p) {
    const high = digits(p.high), low = digits(p.low,4);
    const cells = [...high,...low];
    return '<table class="ns-place"><caption>万の まとまりと、右の 4けた</caption><thead><tr>'+
      cells.map((_,i)=>'<th scope="col"'+(i===high.length?' class="ns-split"':"")+'>'+places[cells.length-i-1]+'</th>').join("")+
      '</tr></thead><tbody><tr>'+cells.map((n,i)=>'<td'+(i===high.length?' class="ns-split"':"")+'>'+
        (i<high.length?n:n||"□")+'</td>').join("")+'</tr></tbody></table>';
  }

  function bundleBoard(p,active,marked,guide) {
    const boxes = Array.from({length:p.divisor},(_,i)=>{
      const count = Math.floor(marked/p.divisor)+Number(i<marked%p.divisor);
      const text = (i+1)+"人目　"+count+"たば";
      return active ? button("mark-"+i,text,' data-mark="'+i+'"'+(guide&&i===marked%p.divisor?' data-guide':""),
        "quiet-button ns-recipient") : '<span class="ns-recipient">'+text+'</span>';
    });
    const miniCount = p.size===10 ? "十の たば" : "百の たば";
    return '<p>'+miniCount+'　'+(active ? "のこり "+(p.bundles-marked) : "はじめ "+p.bundles)+'たば</p>'+
      (active||marked ? '<div class="ns-boxes" role="group" aria-label="配る 先">'+boxes.join("")+'</div>' :
        '<div class="ns-bundle-hint" aria-hidden="true">'+"<i></i>".repeat(p.bundles)+'</div>');
  }

  function shiftBoard(p,active,marked,guide) {
    const shown=shiftValue(p.source,p.step,marked);
    const width=Math.max(String(p.source).length,String(shiftValue(p.source,p.step,p.target)).length);
    const cells=digits(shown,width);
    const moved=marked===p.target;
    const controls=active?'<div class="written-tools" role="group" aria-label="数字を うつす">'+
      [0,1].map((direction)=>button("mark-"+direction,direction===0?"上の 位へ":"下の 位へ",
        ' data-mark="'+direction+'"'+(moved?" disabled":"")+(guide&&direction===Number(p.step<0)?" data-guide":""))).join("")+'</div>':"";
    return '<table class="ns-place"><caption>位取り表　今の 数 '+fmt(shown)+'</caption><thead><tr>'+
      cells.map((_,i)=>'<th scope="col">'+places[cells.length-i-1]+'</th>').join("")+'</tr></thead><tbody><tr>'+
      cells.map((n,i)=>'<td>'+(i<width-String(shown).length?"":n)+'</td>').join("")+
      '</tr></tbody></table>'+controls+'<p>うつした 回数 '+marked+'</p>';
  }

  function picture(p,{active=false,guide=false,marked=0,chartStep,previewSelection,barGuide}={}) {
    if (ComparisonModel.known(p)) return ComparisonModel.render(p,{active,guide,marked,selected:previewSelection===undefined?state.selected:previewSelection,chartStep,barGuide,marker,button});
    const review = ReviewDecimalModel.render(p,{active,guide,marked,marker,axis});
    if (review!==null) return review;
    const fraction = DecimalFractionModel.render(p,{active,guide,marked,marker,axis,button});
    if (fraction!==null) return fraction;
    switch(p.kind) {
      case "power-shift": return shiftBoard(p,active,marked,guide);
      case "line": return axis(p);
      case "lineWalk": return axis(p,active,marked,guide);
      case "place": return table(p);
      case "compare": {
        const nums = [digits(p.a,p.width),digits(p.b,p.width)];
        return '<table class="ns-place"><caption>位を そろえて くらべる</caption><thead><tr>'+nums[0].map((_,i)=>
          '<th scope="col">'+places[p.width-i-1]+'</th>').join("")+
          '</tr></thead><tbody>'+nums.map((ds,j)=>'<tr aria-label="'+(j?"右の 数":"左の 数")+'">'+
            ds.map(n=>'<td>'+n+'</td>').join("")+'</tr>').join("")+'</tbody></table>';
      }
      case "bundles": return bundleBoard(p,active,marked,guide);
      case "strip": {
        const cells = Array.from({length:p.d},(_,i)=>marker(i,(i+1)+"つ目の 部分",
          {active,marked:i<marked,guide:guide&&i===marked&&i<p.n}));
        return '<p>ぜんぶで 1 m</p><div class="ns-strip" role="group" aria-label="1 mを '+p.d+'つに 等分">'+cells.join("")+
          '</div>'+(active?'<p>ぬった 部分 '+marked+'つ</p>':"");
      }
      case "exchange": {
        const cells = Array.from({length:p.count},(_,i)=>marker(i,(i+1)+"つ目の "+p.unit+"の まとまり",
          {active,marked:i<marked,guide:guide&&i===marked&&i<p.target}));
        if (!active && marked===p.target) return '<p>'+p.next+'の まとまり 1こ、'+p.unit+
          'の まとまり '+(p.count-marked)+'こ</p>';
        return '<div class="ns-boxes" role="group" aria-label="'+p.unit+'の まとまり '+p.count+'こ">'+cells.join("")+'</div>'+
          '<p>印 '+marked+'こ'+(marked===p.target ? "。"+p.next+"の まとまり 1こに なるよ。" : "")+'</p>';
      }
    }
    return "";
  }

  function fractionNotation(p) {
    if (!p.fraction || stage.solo || task().type==="model") return "";
    const denominator = p.steps[state.part-1]?.type==="number" ? p.steps[state.part-1].answer : "□";
    return '<p><span class="ns-fraction" aria-label="分子は 空欄。分母は '+denominator+'。"><span>□</span><span>'+
      denominator+'</span></span> m</p>';
  }

  function modelPanel(p) {
    const q = task();
    if (q.type==="model" && !state.done) {
      return '<div class="ns-board">'+picture(q.model,{active:true,marked:state.marked,guide:state.open&&state.level>=2})+
        '<div class="written-tools">'+(!["bundles","classify","decimalBorrow","fractionCut","power-shift","fractionPlus","fractionMinus"].includes(q.model.kind) ? button("mark-next","次に 印を つける",state.marked===q.model.target?" disabled":"") : "")+
        button("undo","一つ もどす",state.marked?"":" disabled")+
        button("model-check","図を たしかめる","",ComparisonModel.known(q.model)&&state.marked<q.model.target?"quiet-button":"primary")+'</div></div>';
    }
    const used = p.steps.slice(0,state.part).findLast(step=>step.model)?.model;
    if (used && !solo()) {
      return '<div class="ns-board">'+picture(used,{marked:used.target})+'</div>';
    }
    if (!p.picture) return "";
    const description = ComparisonModel.describe(p.picture)||ReviewDecimalModel.describe(p.picture)||DecimalFractionModel.describe(p.picture);
    const chartStep=barStage() && !solo() && p.picture.kind==="bars" ? state.part===0?"scale":"read" : "";
    return '<div class="ns-board">'+picture(p.picture,{chartStep,barGuide:state.barGuide})+
      (description ? '<p class="visually-hidden">'+description+'</p>' : "")+'</div>';
  }

  function hint(p,q) {
    if (!state.open || solo() || state.done) return "";
    let body = '<p>'+q.clue+'</p>';
    if (state.level>=2 && state.level<=3 && q.type!=="model" && p.aid && p.aid!==p.picture) {
      body += barStage() && p.picture.kind==="bars" ? picture({...p.picture,exampleInterval:1}) : picture(p.aid);
    }
    if (state.level===3 && q.type==="model") body += '<p>点線の ところへ、つぎの 一手を ためそう。</p>';
    if (state.level===4) body = '<p>'+(p.example||course.example)+'</p>';
    return '<aside class="written-help" id="ns-help" tabindex="-1">'+body+
      (state.level<4?button("more","つぎの ヒント"):"")+'</aside>';
  }

  function answerForm(q) {
    if (q.type==="model") return "";
    if (q.type==="number") return form({...state,wrong:state.error},{
      label:q.unit ? "答え（"+q.unit+"）" : "答え",decimal:q.format==="tenths",fraction:q.format==="fraction",
    });
    if (row().picture?.kind==="drawBars") return button("choice-check","たしかめる","","primary");
    return '<div class="ns-options" role="group" aria-label="答えを 一つ えらぶ">'+q.labels.map((text,i)=>
      button("option-"+i,text,' data-option="'+i+'" aria-pressed="'+(state.selected===i)+'"')).join("")+
      '</div>'+button("choice-check","たしかめる","","primary");
  }
  function reviewLinks() {
    const missed = new Map();
    state.results.forEach((result,i)=>{
      const link = stage.rows[i].practice;
      if (result.retried && link) missed.set(...link);
    });
    if (!missed.size) return "";
    return '<div class="rd-review-links" aria-label="もう一度 たしかめる ところ">'+Array.from(missed,
      ([route,label])=>'<a class="back-link" href="#'+route+'">'+label+'</a>').join("")+'</div>';
  }

  function independentLog() {
    if (!course.trackSolo) return "";
    const entries = state.results.map((result,i)=>'<li>'+(i+1)+'問目　'+
      (result.support || result.retried ? "やり直して できた" : "自分で できた")+'</li>').join("");
    return '<details class="df-solo-log"><summary>問題ごとの きろく</summary><ul>'+entries+'</ul></details>';
  }

  function render(focus="") {
    const p = row(), q = task();
    const alternate=p&&freshBarReview();
    const tools = state.done ? (alternate?button("bar-review","別の グラフで 自分で たしかめる","","primary"):"")+
      button("next","つぎへ","",alternate?"quiet-button":"primary") :
      solo() ? "" : button("hint",state.open?"ヒントを とじる":"ヒント",' aria-expanded="'+state.open+'"');
    const complete = state.results.filter(result=>!result.support&&!result.retried).length;
    host.innerHTML = '<a class="back-link" href="#home">もくじへ</a> <a class="back-link" href="#'+id+'">単元の 入口</a>'+
      '<h2 id="stage-title" tabindex="-1">'+stage.title+'</h2>'+
      (p ? '<p class="written-progress">'+(state.results.length+1)+' / '+stage.rows.length+' 問</p>'+
        (state.barReview?'<p>別の グラフで 自分で たしかめよう。</p>':"")+'<p class="ns-story">'+p.story+'</p>'+
        '<h3 id="ns-prompt" tabindex="-1">'+(state.done?"できたね。":q.prompt)+'</h3>'+
        (state.done?(p.complete?picture(p.complete):"")+'<p class="ns-reason">'+p.reason+'</p>':modelPanel(p)+fractionNotation(p)+answerForm(q))+
        '<p class="result-slot" id="ns-status" role="status">'+state.error+'</p>'+
        '<div class="written-tools">'+tools+'</div>'+hint(p,q) :
        '<h3 id="ns-prompt" tabindex="-1">れんしゅう おしまい。</h3>'+
        (barStage() ? '<p>別の グラフで はじめに 自分で できた '+state.results.filter(result=>result.barConfirmation?.independent).length+'問</p>':"")+
        (stage.solo?'<p>はじめに 自分で できた '+complete+'問／'+stage.rows.length+'問</p>'+independentLog()+
          (complete<stage.rows.length?reviewLinks()+'<a class="back-link" href="#'+id+'">れんしゅうに もどる</a>':""):"")+
        (course.stages[index+1]?'<a class="primary" href="#'+id+'/'+(index+2)+'">次の ステップへ</a>':"")+
        button("restart","はじめから"));
    if(p && !solo() && !state.done && !state.results.length && !state.part && !state.marked){
      const frames=SansuG3Examples.number(id,index,picture);
      SansuG3Examples.attach(host.querySelector("#ns-prompt"),frames,()=>{state.seen=Math.max(1,state.seen);save();});
    }
    if (focus) {
      const item = host.querySelector("#"+focus) ?? host.querySelector("#ns-prompt");
      item.focus();
    }
  }

  function fail(message,focus,judged=true) {
    state.error = message;
    state.retried ||= judged;
    save();
    render(focus);
    say(message);
  }
  function advance() {
    const done = state.part+1===row().steps.length;
    if (!done) state.part++;
    Object.assign(state,{done,value:"",selected:null,open:false,level:0,error:"",marked:0,barGuide:null});
    save();
    render(done?"ns-next":"ns-prompt");
    say(spoken());
  }

  const retryMessage = "問題と 答えを もう一度 たしかめよう。";
  function mark(i,focus) {
    const model = task().model;
    const next = model.kind==="power-shift" ? Number(model.step<0) : model.kind==="bundles" ? state.marked%model.divisor : DecimalFractionModel.nextMark(model,state.marked)??ComparisonModel.nextMark(model,state.marked);
    if (state.marked===model.target) return;
    if (i!==next) return fail(model.kind==="power-shift"?"位を うつす 向きを たしかめよう。":model.kind==="bundles"?"順番に 一人ずつ わたそう。":model.kind==="classify"?"いまの カードの 名まえを 見よう。":model.kind==="fractionCut"?"同じ はばに なる ように、2ます分を 数えよう。":model.kind==="fractionPlus"?"色の すぐ 右へ 足そう。":model.kind==="fractionMinus"?"色の 右はしから 取ろう。":"左から 順に たどろう。",focus);
    state.marked++;
    update(state.marked===model.target?"ns-model-check":focus);
  }
  function update(focus) {
    state.error = "";
    save();
    render(focus);
  }
  function edit(e) {
    if (e.target.id!=="ns-value" || e.isComposing) return;
    state.value = e.target.value;
    e.target.removeAttribute("aria-invalid");
    save();
  }

  function click(e) {
    const b = e.target.closest("button[id^=ns-]");
    if (!b || b.type==="submit") return;
    const action = b.id.slice(3), q = task();
    if (b.dataset.key!==undefined || action==="erase") return insert(host,state,b.dataset.key??"",save);
    if (action==="bar-review") {
      const variant=freshBarReview();
      if (!variant) return;
      const barReview={...variant,support:state.seen,retried:state.retried};
      state={...fresh(state.results,state.keys),barReview,barVisits:[...(state.barVisits||[]),variant.key]};
      update("ns-prompt");
      say(spoken());
      return;
    }
    if (b.dataset.barGuide!==undefined) {
      const guide=Number(b.dataset.barGuide);
      state.barGuide=state.barGuide===guide?null:guide;
      return update(b.id);
    }
    if (action==="choice-check") {
      if (state.selected===null) return fail("答えを 一つ えらぼう。","ns-option-0",false);
      return q.labels[state.selected]===q.answer?advance():fail(retryMessage,b.id);
    }
    if (action==="model-check") {
      return state.marked===q.model.target?advance():fail("まだ とちゅうだよ。つぎの ところを たどろう。",b.id);
    }
    if (b.dataset.mark!==undefined) return mark(Number(b.dataset.mark),b.id);
    if (action==="mark-next") return mark(state.marked,b.id);
    if (b.dataset.option!==undefined) state.selected = Number(b.dataset.option);
    else if (action==="undo") state.marked--;
    else if (action==="next" || action==="restart") {
      const review=state.barReview;
      const result=review ? {support:review.support,retried:review.retried,barConfirmation:{key:review.key,independent:!state.retried}} :
        {support:state.seen,retried:state.retried};
      const results=action==="restart"?[]:[...state.results,result];
      const visits=state.barVisits;
      state=fresh(results,state.keys);
      if (visits) state.barVisits=visits;
      update("ns-prompt");
      say(spoken());
      return;
    } else if (action==="hint" || action==="more") {
      state.open = action==="more" || !state.open;
      state.level = action==="more" ? Math.min(4,state.level+1) : Math.max(1,state.level);
      state.seen = Math.max(state.seen,state.level);
      save();
      render(state.open?"ns-help":"ns-hint");
      return;
    } else if (action==="keys") {
      state.keys = !state.keys;
      save();
      render(b.id);
      return;
    } else return;
    const moveFocus = action==="undo" && !state.marked ?
      "ns-mark-0" : b.id;
    update(moveFocus);
  }

  function bindTrace() {
    let gesture;
    let tracedPointer;
    host.addEventListener("click",e=>{
      if(tracedPointer===undefined || e.detail===0 || !e.target.closest(".ns-marker[data-mark]"))return;
      tracedPointer=undefined;
      e.stopImmediatePropagation();
    },true);
    host.addEventListener("pointerdown",e=>{
      tracedPointer=undefined;
      const b = e.target.closest(".ns-marker[data-mark]");
      if (!b || !e.isPrimary || e.button!==0) return;
      const next = Number(b.dataset.mark);
      if (next!==state.marked || next>=task().model.target) return;
      b.setPointerCapture(e.pointerId);
      gesture = {id:e.pointerId,mark:next+1,moved:false};
    });
    host.addEventListener("pointermove",e=>{
      if (gesture?.id!==e.pointerId) return;
      const b = document.elementFromPoint(e.clientX,e.clientY)?.closest(".ns-marker[data-mark]");
      if (!b || Number(b.dataset.mark)!==gesture.mark || gesture.mark>=task().model.target) return;
      gesture.moved = true;
      gesture.mark++;
      for (const node of host.querySelectorAll(".ns-marker[data-mark]")) if (Number(node.dataset.mark)<gesture.mark) {
        node.dataset.marked = "";
        node.firstElementChild.textContent = "✓";
      }
    });
    host.addEventListener("pointerup",e=>{
      if (gesture?.id!==e.pointerId) return;
      const {mark,moved} = gesture;
      gesture = undefined;
      // A tap is committed by the ordinary click handler. A trace commits once on release.
      if(!moved)return;
      tracedPointer=e.pointerId;
      state.marked = mark;
      update(mark===task().model.target?"ns-model-check":"ns-mark-"+mark);
    });
    host.addEventListener("pointercancel",()=>{
      const moved = gesture?.moved;
      gesture = undefined;
      if (moved) render();
    });
  }

  function route(app,unit,requested,speak,shouldFocus) {
    id = unit;
    course = courses[unit];
    stage = course.stages[requested];
    say = speak;
    const records = read();
    app.innerHTML = '<section class="lesson-panel written-lesson ns-lesson'+(Object.hasOwn(ComparisonData.courses,unit)?" cp-lesson":Object.hasOwn(DecimalFractionData.courses,unit)?" df-lesson":"")+'" aria-label="'+course.title+'"></section>';
    host = app.firstElementChild;
    if (!stage) {
      const [link,label] = course.prerequisite;
      host.innerHTML = '<a class="back-link" href="#home">もくじへ</a><h2 id="stage-title" tabindex="-1">'+course.title+
        '</h2><ul class="group-menu">'+course.stages.map((s,i)=>'<li><a href="#'+id+'/'+(i+1)+'">'+s.title+
        '</a> <small>'+(records[i]?.results?.length||0)+' / '+s.rows.length+' 問</small></li>').join("")+'</ul>'+
        '<p><a href="#'+link+'">'+label+'</a></p>';
      if (shouldFocus) host.querySelector("#stage-title").focus();
      return null;
    }
    index = requested;
    state = records[index] || fresh();
    host.addEventListener("click",click);
    host.addEventListener("input",edit);
    host.addEventListener("compositionend",edit);
    host.addEventListener("submit",e=>{
      if (e.target.id!=="ns-form" || state.done) return;
      e.preventDefault();
      const q = task();
      const parse = q.format==="tenths" ? ReviewDecimalData.parseTenths : q.format==="fraction" ? DecimalFractionData.parseFraction : parseNumber;
      const parsed = parse(state.value,q.unit);
      if (parsed===null) return fail(q.format==="tenths"?"数字と 小数点を たしかめよう。":q.format==="fraction"?"分子と 分母を / で つなごう。":"数字で 書こう。全角でも 書けるよ。","ns-value",false);
      if (parsed!==q.answer) return fail(retryMessage,"ns-value");
      advance();
    });
    bindTrace();
    render(shouldFocus?"stage-title":"");
    if (shouldFocus) say(spoken());
    return index;
  }
  return {route,spoken};
})();
