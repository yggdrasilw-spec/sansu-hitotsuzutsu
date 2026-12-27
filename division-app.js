"use strict";

const DivisionLesson = (() => {
  const {title,roles,stages,total,phases,quantities,diagramCounts,parseNumber,checkEquation,checkNumber} = DivisionData;
  const storage = "sansu-hitotsuzutsu-division-v1";
  const {button,form,insert} = WrittenInput.create("dv-");
  const messages = {
    subtractSize:"一組分と 同じ 数を ひこう。",
    subtractLeft:"のこりから、まだ 一組 作れるよ。",
    missing: "まだ 配っていない 玉が あるよ。",
    unequal: "人数は そのまま。どの 人も 同じ数に なるように、もどして 配り直そう。",
    size: "一組に する 数と、えらんだ 玉の 数を くらべよう。",
    ungrouped: "まだ 組に 入っていない 玉が あるよ。",
    role: "問題の さいごの 一文を 読んで、何を 聞かれたか 見よう。",
    formatNumber: "数を 書こう。全角でも 書けるよ。",
    formatEquation: "「数 ÷ 数 ＝ 数」の 形で 書こう。÷の かわりに / も 使えるよ。",
    total: "÷の 左は、はじめに あった 全部の 数だよ。",
    divisor: "÷の 右は、問題に 出てくる 人数か 一組分の 数だよ。",
    quotient: "一人分の 数か、できた 組の 数かを たしかめよう。",
    bridgeRole: "文と 図で、いま 式に 入れる 数の いみを たしかめよう。",
    inverse: "かけると、はじめの 全部の 数に もどるよ。",
  };
  let panel,stage,index,state,say;
  const row = () => {
    const original = stage?.rows[state.results.length];
    const recovery = state?.recovery;
    if (!original || !recovery || recovery.mode==="offer" && recovery.round===0) return original;
    return DivisionData.variant(original,recovery.round,recovery.mode==="practice",recovery.phase);
  };
  const solo = () => stage.solo && state.recovery?.mode!=="practice";
  const phase = () => row() && phases(stage,row())[state.part];
  const bridgeStep = () => state.bridgeStep ?? 0;
  const bridgeActive = () => !state.done && !state.recovery && !solo() && phase()==="equation" && row().mode &&
    bridgeStep()<3 && (phases(stage,row()).includes("board") || index===7&&state.results.length<2) &&
    (state.bridgeStep!==undefined || !state.value);
  const matchRole = () => phases(stage,row()).includes("board") && state.results.length<2;
  const bridgeRole = () => matchRole() && !state.bridgeRole;
  const emptyBoard = () => ({placements:[],groups:[],selected:[]});
  const fresh = (results=[],keys=false) => ({
    results,keys,part:0,value:"",level:0,support:0,open:false,error:"",retried:false,done:false,
    ...emptyBoard(),
  });
  function read() {
    try { return JSON.parse(LessonRuns.storage.getItem(storage)) || {}; } catch { return {}; }
  }
  function save() {
    try { LessonRuns.storage.setItem(storage,JSON.stringify({...read(),[index]:state})); } catch {}
  }
  function prompt() {
    if (!row()) return "れんしゅう おしまい";
    if (state.done) return "できたね。";
    const p = row();
    if (bridgeActive()) {
      const place=["÷の 左","÷の 右","＝の 右"][bridgeStep()];
      return bridgeRole() ? place+"に 入るのは、何の 数？" : place+"に 入る 数を 書こう。";
    }
    switch (phase()) {
      case "subtract": return "一組分ずつ ひこう。もう 一組 作れない ときに、たしかめよう。";
      case "number": return p.repeat?"同じ 数を 何回 ひいた？":p.mode?"答えを 数で 書こう。":"わり算の 答えを 書こう。";
      case "board": return p.mode==="share" ? "配る 先を えらんで、玉を 1こずつ 配ろう。" :
        "同じ 数ずつ 玉を えらんで、一組に しよう。";
      case "role": return "何を もとめますか。";
      case "equation": return "わり算の 式と 答えを 書こう。";
      case "inverse": return "□に 入る 数を 書こう。";
      default: return p.mode ? "答えを 数で 書こう。" : "わり算の 答えを 書こう。";
    }
  }
  const expression = (p,answer) => total(p)+" ÷ "+p.d+(answer===undefined?"":" ＝ "+answer);
  function spoken() {
    const p = row();
    if (!p) return stage ? prompt() : title;
    const relation = phase()==="inverse" ? p.d+" かける "+p.q+" は しかく" :
      !p.story ? total(p)+" わる "+p.d : p.repeat && phase()==="subtract" ?
        "のこり "+DivisionData.subtraction(p,state.takeCount??0).at(-1)+"こ" : "";
    const role = bridgeActive() && !bridgeRole() && (matchRole() || state.open) ? quantities(p)[bridgeStep()].label : "";
    return [p.story,relation,prompt(),role].filter(Boolean).join(" ");
  }
  function dot() { return '<span class="dv-dot" aria-hidden="true"></span>'; }
  function dots(count) { return dot().repeat(count); }
  function board(p,active) {
    const share = p.mode==="share";
    const used = share ? state.placements.length : state.groups.flat().length;
    const available = Array.from({length:total(p)},(_,i)=>i).filter(i =>
      share ? i>=used : !state.groups.some(group=>group.includes(i)));
    const boats = share ? Array.from({length:p.d},(_,i)=>{
      const count = state.placements.filter(slot=>slot===i).length;
      const label = (i+1)+"人目　"+count+"こ";
      return active ? button("person-"+i,label+dots(count),' data-person="'+i+'"'+(available.length?"":" disabled"),
        "quiet-button dv-box") : '<div class="dv-box">'+label+dots(count)+'</div>';
    }) : state.groups.map((group,i)=>'<div class="dv-box">'+(i+1)+'組目　'+group.length+'こ'+dots(group.length)+'</div>');
    const pool = active && !share ? available.map(i=>button("piece-"+i,dot(),
      ' data-piece="'+i+'" aria-label="のこりの 玉 '+(i+1)+'" aria-pressed="'+state.selected.includes(i)+'"',
      "quiet-button dv-piece")).join("") : dots(available.length);
    const action = !active ? "" : '<div class="written-tools">'+
      (share?"":button("circle","えらんだ 玉を 一組に する"," data-circle","quiet-button"))+
      button("undo","一手 もどす",used||state.selected.length?"":" disabled")+
      button("board-check","図を たしかめる","","primary")+'</div>';
    return '<div class="dv-board" role="group" aria-label="玉の 図"><div class="dv-pool"><p>まだ '+available.length+'こ'+
      (!share&&active?' <span id="dv-selected">（えらんだ 玉 '+state.selected.length+'こ）</span>':"")+
      '</p><div class="dv-pieces">'+pool+'</div></div>'+
      (boats.length?'<div class="dv-boxes">'+boats.join("")+'</div>':"")+action+'</div>';
  }
  function quantityDiagram(p,focus) {
    const {groups,dots:count}=diagramCounts(p);
    const columns=Math.min(groups,4);
    const width=columns*80, height=Math.ceil(groups/columns)*56;
    const share=p.mode==="share";
    const highlightOne=focus===(share?"quotient":"divisor");
    const highlightSet=focus===(share?"divisor":"quotient");
    const labels=share?"人に 同じ数ずつ 配った 図":"同じ大きさの 組を 作った 図";
    const blocks=Array.from({length:groups},(_,i)=>{
      const frame='<rect x="3" y="4" width="74" height="47" rx="9"/>';
      const dots=Array.from({length:count},(_,j)=>'<circle cx="'+(16+j%4*16)+'" cy="'+(15+Math.floor(j/4)*13)+'" r="4.8"/>').join("");
      return '<g data-group="'+i+'"'+(highlightSet?' class="dv-set"':i===0&&highlightOne?' class="dv-one"':"")+
        ' transform="translate('+(i%columns*80)+' '+(Math.floor(i/columns)*56)+')">'+frame+dots+'</g>';
    }).join("");
    return '<svg class="dv-quantity-diagram" role="img" aria-label="'+labels+'。'+groups+
      (share?"人に 一人 ":"組に 一組 ")+count+'こ。" viewBox="0 0 '+width+' '+height+'"'+
      (focus==="total"?' data-total':"")+'>'+blocks+'</svg>';
  }

  function quantityTask(p) {
    const entries=quantities(p), n=bridgeStep(), target=entries[n];
    const withBoard=phases(stage,p).includes("board");
    const highlight=(matchRole()&&!bridgeRole())||state.open;
    const display=entries.map(({key,value},i) => i<n ? value : i===n?"□":"＿");
    const choices=[
      ["total",entries[0].label],["divisor",entries[1].label],["quotient",entries[2].label],
    ];
    const order=(p.d+p.q)%choices.length;
    return (withBoard||state.open?quantityDiagram(p,highlight?target.key:""):"")+
      '<p class="written-equation dv-slots" data-read-text="'+display.map((x,i)=>i>n?"あとで 書く 数":x).join("、")+'">'+
      display.map((x,i)=>(i===1?"<span>÷</span>":i===2?"<span>＝</span>":"")+
        '<span'+(i===n?' aria-current="step"':"")+'>'+x+'</span>').join("")+
      '</p>'+
      (bridgeRole()?'<div class="written-tools">'+[...choices.slice(order),...choices.slice(0,order)].map(([key,label])=>
        button("match-"+key,label,' data-quantity="'+key+'"')).join("")+'</div>':
        form({...state,wrong:state.error},{label:highlight?target.label+"（"+target.unit+"）":"□に 入る 数"}));
  }

  function acceptQuantity() {
    state.bridgeStep=bridgeStep()+1;
    if (state.bridgeStep===3) state.bridgeFinished=true;
    Object.assign(state,{bridgeRole:false,value:"",error:"",open:false,level:0});
    update("dv-prompt");
    say(spoken());
  }

  function hint(p) {
    if (!state.open || solo() || state.done) return "";
    const isShare = p.mode==="share";
    if (bridgeActive()) {
      const target=quantities(p)[bridgeStep()];
      const explanation=bridgeStep()===0?"はじめに あった 玉を 全部 数える。":
        bridgeStep()===1?(isShare?"配った 先の 人を 数える。":"一つの 組に 入った 玉を 数える。"):
          (isShare?"一人が もらった 玉を 数える。":"できた 組を 数える。");
      return '<div class="written-help" id="dv-help" tabindex="-1"><p>'+target.label+'。'+explanation+'</p></div>';
    }
    if (p.repeat) {
      const text=phase()==="subtract" ? "一組が 何こかを 文で 見つけよう。ひくたびに 一組 できます。" :
        phase()==="number" ? "のこりの 数ではなく、ひいた 回数を 数えよう。" :
        "はじめの 全部 ÷ 一組分 ＝ ひいた 回数。";
      return '<div class="written-help" id="dv-help" tabindex="-1"><p>'+text+'</p></div>';
    }
    let text;
    if (state.level===1) {
      text = messages[state.error] || (p.mode ?
        "問題の 文で、はじめから わかっている 二つの 数を 見つけよう。" :
        "わる 数を 何倍 すると、はじめの 数に なるかな。");
    } else if (state.level===2) {
      text = !p.mode ? "同じ数を くり返し 足す かわりに、九九で 全部の 数を 作ってみよう。" :
        isShare ? "配る 先の 人数は そのまま。一人に 1こずつ 順に 配り、一人分を 数えよう。" :
          "一組の 大きさは そのまま。同じ 数の 玉で 組を 作ってから、組の 数を 数えよう。";
    } else if (state.level===3) {
      text = p.mode ?
        "「全部 ÷ "+(isShare?"人数 ＝ 一人分":"一組分 ＝ 組の数")+"」の 順に 書くよ。" :
        "わる 数 × わり算の 答え ＝ はじめの 数。□の 場所を 見よう。";
    } else {
      text = isShare ? "見本。27この 玉を 3人に 同じ数ずつ 配ると、一人に 9こ。27 ÷ 3 ＝ 9。" :
        "見本。27この 玉を 3こずつ 一組に すると 9組。27 ÷ 3 ＝ 9。3 × 9 ＝ 27で たしかめられる。";
    }
    return '<div class="written-help" id="dv-help" tabindex="-1"><p>'+text+'</p>'+
      (state.level<4?button("more","つぎの ヒント"):"")+'</div>';
  }
  function repeatedSubtraction(p){
    const count=state.takeCount??0;
    const numbers=DivisionData.subtraction(p,count);
    const remaining=numbers.at(-1);
    const trace=state.done || !solo() || phase()==="subtract" ?
      '<div id="dv-subtraction" role="group" aria-label="ひいた 式">'+
      (count ? numbers.slice(1).map((left,i)=>'<div>'+numbers[i]+" − "+p.d+" ＝ "+left+'</div>').join("") : "<div>はじめ "+numbers[0]+"こ</div>")+"</div>" : "";
    if (phase()!=="subtract" || state.done) return trace;
    const choices=[p.d-1,p.d,p.d+1];
    const offset=(p.d+p.q)%choices.length;
    return trace+'<p class="dv-guide">のこり '+remaining+'こ</p><div class="written-tools">'+
      (remaining===0?"":[...choices.slice(offset),...choices.slice(0,offset)].map(n=>
        button("take-"+n,n+"こ ひく",' data-take="'+n+'"')).join(""))+
      button("take-undo","一手 もどす",count?"":" disabled")+
      button("take-check","たしかめる","","primary")+'</div>';
  }
  function task(p) {
    const kind = phase();
    const story = p.story ? '<p class="dv-story">'+p.story+'</p>' : "";
    if (bridgeActive()) return story+quantityTask(p);
    const compareDiagram=p.contrast?quantityDiagram(p,state.done||state.open?"quotient":""):"";
    const comparison = p.contrast ? '<p class="written-equation">'+expression(p,p.q)+'</p>' : "";
    const model = !solo() && !state.bridgeStep && phases(stage,p).includes("board") ? board(p,kind==="board"&&!state.done) : "";
    const notation = !p.story ? '<p class="written-equation">'+
      (kind==="inverse"?p.d+' × '+p.q+' ＝ '+(state.done?total(p):"□"):expression(p,state.done?p.q:undefined))+'</p>' : "";
    const guidance = !solo() && !state.bridgeStep && !state.done && kind==="equation" && phases(stage,p).includes("board") ?
      '<p class="dv-guide">全部の 数 ÷ '+(p.mode==="share"?"人数":"一組分")+' ＝ □</p>' : "";
    const offer = state.recovery?.mode==="offer";
    const choices = Object.entries(roles).map(([id,label])=>button("role-"+id,label,' data-role="'+id+'"'+(offer?" disabled":""))).join("");
    const input = state.done || kind==="board" || kind==="subtract" ? "" : kind==="role" ?
      '<div class="written-tools">'+choices+'</div>' : form({...state,wrong:state.error},{
        label:kind==="inverse"?"□に 入る 数":kind==="equation"?"式と 答え":"答え"+(p.unit?"（"+p.unit+"）":""),
        expression:kind==="equation",
      });
    const revealed = state.done && p.mode ? '<p class="dv-answer">'+
      (kind==="equation"?expression(p,p.q)+'。':"")+roles[p.mode]+"は "+p.q+p.unit+"。"+
      (!p.contrast?"":p.mode==="share"?" 一組分を 2つ目の 数に する 場面なら、答えは 組の 数。":
        " 人数を 2つ目の 数に する 場面なら、答えは 一人分の 数。")+'</p>' : "";
    const completedParts=state.bridgeStep===3&&!state.done&&state.bridgeFinished?
      '<p class="dv-guide">たしかめた 数：'+quantities(p).map(entry=>entry.value+entry.unit).join("、")+
      '。わり算の 式に まとめよう。</p>':"";
    return story+comparison+compareDiagram+notation+model+guidance+completedParts+
      (p.repeat?repeatedSubtraction(p):"")+input+revealed;
  }
  function render(focus) {
    const p = row();
    const completion = state.results.filter(result=>!result.retried).length;
    const mode = state.recovery?.mode;
    panel.innerHTML = '<a class="back-link" href="#home">もくじへ</a> <a class="back-link" href="#division">単元の 入口</a>'+
      '<h2 id="stage-title" tabindex="-1">'+stage.title+'</h2>'+
      (p?'<p class="written-progress">'+(state.results.length+1)+' / '+stage.rows.length+' 問</p>':"")+
      (mode==="practice"?'<p>別の 問題で 練習</p>':mode==="retry"?'<p>新しい 問題を 自分で</p>':"")+
      '<h3 id="dv-prompt" tabindex="-1">'+prompt()+'</h3>'+
      (p?task(p)+'<p class="result-slot" id="dv-status" role="status">'+
        (mode==="offer"?"別の 問題で 練習してから、自分で たしかめよう。":state.error?response(state.error):state.done?"できたね。":"")+'</p>'+
        '<div class="written-tools">'+(mode==="offer"?button("practice","練習する","","primary"):
          state.done?(mode==="practice"?button("retry","新しい 問題へ","","primary"):button("next","つぎへ","","primary")):solo()?"":
          button("hint","ヒント",' aria-expanded="'+state.open+'" aria-controls="dv-help"'))+
        '</div>'+hint(p):
        (stage.solo?'<p>最初の 一回で できた 問題は '+completion+' / '+state.results.length+' 問。</p>'+SansuPractice.summary(state.results):"")+
        (stages[index+1]?'<a class="primary" href="#division/'+(index+2)+'">つぎの ステップ</a>':"")+button("restart","もう一度"));
    if(p && !solo() && !state.done && state.results.length===0 && state.part===0 && !bridgeStep() && !mode){
      const frames=SansuG3Examples.division(index,quantityDiagram,n=>'<div class="g3-example-loose" role="img" aria-label="'+n+'個の玉">'+dots(n)+'</div>');
      SansuG3Examples.attach(panel.querySelector("#dv-prompt"),frames,()=>{state.support=Math.max(1,state.support);save();});
    }
    if (mode==="offer") panel.querySelector("#dv-form [type=submit]")?.setAttribute("disabled","");
    const input = panel.querySelector("#dv-value");
    if (input) input.setSelectionRange(input.value.length,input.value.length);
    if (focus) (panel.querySelector("#"+focus)||panel.querySelector("#dv-prompt")).focus({preventScroll:true});
  }
  function response(code) {
    return solo() && !code.startsWith("format") ? "もう一度、問題と 答えを たしかめよう。" : messages[code];
  }
  function fail(code,focus) {
    if (solo() && !code.startsWith("format")) {
      SansuPractice.miss(state,code);
      state.recovery.phase = phase();
    }
    Object.assign(state,{error:code,retried:state.retried || !code.startsWith("format")});
    save();
    const offer = state.recovery?.mode==="offer";
    render(offer?"dv-practice":focus);
    say(offer?panel.querySelector("#dv-status").textContent:response(code));
  }
  function accept() {
    const done = state.part===phases(stage,row()).length-1;
    if (!done) state.part++;
    Object.assign(state,{done,value:"",error:"",level:0,open:false});
    save();
    render(done?(state.recovery?.mode==="practice"?"dv-retry":"dv-next"):"dv-prompt");
    say(spoken());
  }
  function update(focus) {
    state.error = "";
    save();
    render(focus);
  }
  function boardAction(id,b) {
    const p = row(), share = p.mode==="share";
    if (id==="board-check") {
      if (!share) return state.groups.flat().length===total(p)?accept():fail("ungrouped",b.id);
      if (state.placements.length!==total(p)) return fail("missing",b.id);
      const same = Array.from({length:p.d},(_,i)=>state.placements.filter(slot=>slot===i).length).every(n=>n===p.q);
      return same?accept():fail("unequal",b.id);
    }
    let focus = b.id;
    if (id==="undo") {
      if (share) state.placements.pop();
      else if (state.selected.length) state.selected.pop();
      else state.groups.pop();
    } else if (id==="circle") {
      if (state.selected.length!==p.d) return fail("size",b.id);
      state.groups.push(state.selected);
      state.selected = [];
      if (state.groups.flat().length===total(p)) focus = "dv-board-check";
    } else if (b.dataset.person!==undefined) {
      state.placements.push(Number(b.dataset.person));
      if (state.placements.length===total(p)) focus = "dv-board-check";
    } else if (b.dataset.piece!==undefined) {
      const piece = Number(b.dataset.piece);
      state.selected = state.selected.includes(piece) ? state.selected.filter(n=>n!==piece) : [...state.selected,piece];
    } else return;
    if (focus==="dv-undo"&&!state.selected.length&&!state.groups.length&&!state.placements.length) {
      focus = share?"dv-person-0":"dv-piece-0";
    }
    update(focus);
  }
  function click(event) {
    const b = event.target.closest("button[id^=dv-]");
    if (!b || b.type==="submit") return;
    const id = b.id.slice(3);
    if (b.dataset.key!==undefined || id==="erase") {
      if (bridgeActive()) state.bridgeStep=bridgeStep();
      return insert(panel,state,b.dataset.key??"",save);
    }
    if (b.dataset.quantity && bridgeActive() && bridgeRole()) {
      if (b.dataset.quantity!==quantities(row())[bridgeStep()].key) return fail("bridgeRole",b.id);
      state.bridgeRole=true;
      state.bridgeStep=bridgeStep();
      update("dv-value");
      say(spoken());
      return;
    }
    if (b.dataset.role) return b.dataset.role===row().mode?accept():fail("role",b.id);
    if (id==="practice" || id==="retry") {
      const recovery = SansuPractice.advance(state.recovery);
      state = {...fresh(state.results,state.keys),recovery,retried:true};
      if (id==="practice") Object.assign(state,{open:true,level:1,support:1,error:recovery.issue});
      save();
      render("dv-prompt");
      say(spoken());
    } else if (id==="next" || id==="restart") {
      const results = id==="next" ? [...state.results,{support:state.support,retried:state.retried,
        ...SansuPractice.outcome(state.recovery)}] : [];
      state = fresh(results,state.keys);
      update("dv-prompt");
      say(spoken());
    } else if (id==="keys") {
      state.keys = !state.keys;
      save();
      render(b.id);
    } else if (id==="hint" || id==="more") {
      state.open = id==="more" || !state.open;
      state.level = id==="more" ? Math.min(4,state.level+1) : Math.max(1,state.level);
      state.support = Math.max(state.support,state.level);
      save();
      render(state.open?"dv-help":"dv-hint");
    } else if (phase()==="subtract"&&!state.done && id.startsWith("take-")) {
      const count=state.takeCount??0;
      if (id==="take-check") return count===row().q ? accept() : fail("subtractLeft",b.id);
      if (id==="take-undo") state.takeCount=Math.max(0,count-1);
      else if (Number(b.dataset.take)!==row().d) return fail("subtractSize",b.id);
      else if (count<row().q) state.takeCount=count+1;
      update(state.takeCount===row().q?"dv-take-check":id==="take-undo"&&!state.takeCount?"dv-take-check":b.id);
      say(spoken());
    } else if (phase()==="board"&&!state.done) boardAction(id,b);
  }

  function bindSweep() {
    let gesture, sweptPointer, circleTap, handledCirclePointer;
    panel.addEventListener("click",event=>{
      const sweptClick=event.pointerId===sweptPointer && event.target.closest("[data-piece]");
      if (sweptClick || event.pointerId===handledCirclePointer) event.stopImmediatePropagation();
    },true);
    panel.addEventListener("pointerdown",event=>{
      if (!event.isPrimary) return;
      const circle=event.target.closest("[data-circle]");
      // Some touch sequences suppress the click immediately after a sweep.
      circleTap=sweptPointer!==undefined && event.pointerType==="touch" && circle ? {id:event.pointerId,circle} : undefined;
      sweptPointer=undefined;
      handledCirclePointer=undefined;
      const piece = event.target.closest("[data-piece]");
      if (!piece || !event.isPrimary || event.button!==0) return;
      gesture = {id:event.pointerId,first:piece,visited:new Set([piece]),moved:false};
      piece.setPointerCapture(event.pointerId);
    });
    panel.addEventListener("pointermove",event=>{
      if (gesture?.id!==event.pointerId) return;
      const piece = document.elementFromPoint(event.clientX,event.clientY)?.closest("[data-piece]");
      if (!piece || (piece===gesture.first && !gesture.moved)) return;
      gesture.moved = true;
      gesture.visited.add(piece);
      for (const node of gesture.visited) node.setAttribute("aria-pressed","true");
      const pieces = new Set(state.selected);
      for (const node of gesture.visited) pieces.add(Number(node.dataset.piece));
      panel.querySelector("#dv-selected").textContent = "（えらんだ 玉 "+pieces.size+"こ）";
    });
    function finish(event,commit) {
      if (circleTap?.id===event.pointerId) {
        const {circle}=circleTap;
        circleTap=undefined;
        if (commit && circle.contains(document.elementFromPoint(event.clientX,event.clientY))) {
          handledCirclePointer=event.pointerId;
          circle.click();
        }
      }
      if (gesture?.id!==event.pointerId) return;
      const {moved,visited} = gesture;
      gesture = undefined;
      if (!moved) return;
      if (commit) {
        sweptPointer=event.pointerId;
        state.selected=[...new Set([...state.selected,...Array.from(visited,node=>Number(node.dataset.piece))])];
        state.error="";
        save();
        panel.querySelector("#dv-status").textContent="";
        panel.querySelector("#dv-undo").disabled=false;
      }
      // Keep the pointer target alive through the compatibility click after a sweep.
      for (const node of visited) node.setAttribute("aria-pressed",String(state.selected.includes(Number(node.dataset.piece))));
      panel.querySelector("#dv-selected").textContent="（えらんだ 玉 "+state.selected.length+"こ）";
    }
    panel.addEventListener("pointerup",event=>finish(event,true));
    panel.addEventListener("pointercancel",event=>finish(event,false));
  }

  function route(app,requested,speak,shouldFocus) {
    say = speak;
    const saved = read();
    app.innerHTML = '<section class="lesson-panel written-lesson dv-lesson" aria-label="'+title+'"></section>';
    panel = app.firstElementChild;
    stage = stages[requested];
    if (!stage) {
      panel.innerHTML = '<a class="back-link" href="#home">もくじへ</a><h2 id="stage-title" tabindex="-1">'+title+'</h2>'+
        '<ul class="group-menu">'+stages.map((step,i)=>'<li><a href="#division/'+(i+1)+'">'+step.title+'</a> <small>'+
          (saved[i]?.results?.length||0)+' / '+step.rows.length+' 問</small></li>').join("")+'</ul>'+
        '<p><a href="#multiply">かけ算を おさらい</a></p>';
      if (shouldFocus) panel.querySelector("#stage-title").focus();
      return null;
    }
    index = requested;
    state = saved[index] || fresh();
    if (state.bridgeStep===undefined && state.value && phase()==="equation") state.bridgeStep=3;
    panel.addEventListener("click",click);
    const edit = event=>{
      if (event.target.id!=="dv-value" || event.isComposing) return;
      if (bridgeActive()) state.bridgeStep=bridgeStep();
      state.value = event.target.value;
      event.target.removeAttribute("aria-invalid");
      save();
    };
    panel.addEventListener("input",edit);
    panel.addEventListener("compositionend",edit);
    panel.addEventListener("submit",event=>{
      event.preventDefault();
      if (event.target.id!=="dv-form" || state.done || state.recovery?.mode==="offer") return;
      if (bridgeActive()) {
        const target=quantities(row())[bridgeStep()];
        const raw=state.value.normalize("NFKC").trim();
        const number=target.unit==="人" ? parseNumber(raw.replace(/人$/,"")) : parseNumber(raw,target.unit);
        state.bridgeStep=bridgeStep();
        if (number===null) return fail("formatNumber","dv-value");
        if (number!==target.value) return fail(target.key,"dv-value");
        return acceptQuantity();
      }
      const code = phase()==="equation" ? checkEquation(row(),state.value) : checkNumber(row(),phase(),state.value);
      if (code) fail(code,"dv-value");
      else accept();
    });
    bindSweep();
    render(shouldFocus?"stage-title":"");
    if (shouldFocus) say(spoken());
    return index;
  }
  return {route,spoken};
})();
