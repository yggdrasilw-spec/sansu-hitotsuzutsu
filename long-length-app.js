"use strict";

const LongLengthLesson = (() => {
  const {title,stages,units,expected,initial,move,modelIssue,nextAction,numberIssue,exchanging} = LongLengthData;
  const storage = "sansu-hitotsuzutsu-long-length-v1";
  const trial = "https://yggdrasilw-spec.github.io/shogakusansu-trial/?topic=";
  const notes = {
    blank:"□に 数を 入れよう。", number:"数字で 入れよう。", unit:"□の となりの たんいを 見よう。",
    choose:"近い 長さを 一つ えらぼう。", compare:"1mの 帯を おいて、えらんだ 長さと くらべよう。",
    estimate:"えらんだ 長さと 青い 帯の 右はしは 近いかな。",
    short:"右はしまで まだ あいだが あるよ。", long:"右はしを すぎたよ。少し もどそう。",
    meters:"0からの 1mの まとまりを 見よう。", centimeters:"さいごの 1mの まとまりから、のこりの cmを 見よう。",
    relation:"1mは 100cm。入れかえた あとの 帯と、□の たんいを 見よう。",
    group:"100cmぶんは 1mに まとめよう。", pending:"まだ うつす 帯が のこっているよ。",
    exchange:"帯を 入れかえよう。1mと 100cmは 同じ 長さだよ。",
    noMeter:"分けられる 1mの 帯が ないよ。", needHundred:"1mに まとめるには 100cm いるよ。",
    needOpen:"ひく cmが たりないね。1mの 帯を 100cmに 分けよう。",
    moved:"この たんいは うつし おわったよ。", calculate:"mの 帯と cmの 帯を べつべつに たしかめよう。",
    retry:"もういちど たしかめよう。",
  };
  const help = {
    estimate:["青い 帯の 右はしを 見よう。","1mの 帯を 同じ はしから ならべると、どの 長さに 近いか わかるよ。","近い 長さを えらび、1mの 帯を おいて くらべよう。"],
    read:["0から 青い 帯の 右はしを 見よう。","大きい めもりの あいだは 1m。小さい あいだは 10cm。","右はしまで たどり、1mの まとまりと のこりの cmを 見よう。"],
    convert:["□の となりの たんいを 見よう。","1mは 10cmの 帯 10こぶん。100cmと 同じ 長さだよ。","点線の ボタンで 帯を 入れかえよう。"],
    calc:["式の mと cmを べつべつに 見よう。","mどうし、cmどうしで うつそう。100cmと 1mは 同じ 長さだよ。","点線の ボタンで 帯を 一つ うつそう。"],
  };
  let panel,stage,index,state,say, original;
  const practiceRows = q => {
    if (q?.kind === "read") return [{...q,length:110},{...q,length:330}];
    if (q?.kind === "convert") return [{...q,left:[0,120]},{...q,left:[0,460]}];
    if (q?.kind === "calc" && q.exchange) return q.sign === "+" ?
      [{...q,left:[1,80],right:[0,30]},{...q,left:[2,70],right:[1,60]}] :
      [{...q,left:[2,10],right:[0,30]},{...q,left:[4,20],right:[1,60]}];
    return null;
  };
  const row = () => original ? practiceRows(stage.rows[original.results.length])[state.results.length] :
    stage?.rows[state.results.length];
  const solo = () => stage.solo && (!original || state.results.length > 0);
  const recoveryEligible = q => stage.solo && !original && practiceRows(q);
  const canPractice = q => recoveryEligible(q) && state.firstCheck?.issue;
  const correctable = issue => ["blank","number","unit","choose","compare"].includes(issue);
  const button = (id,label,{pressed,guide = false,primary = false,disabled = false} = {}) =>
    '<button type="button" id="long-'+id+'" class="'+(primary ? "primary" : "quiet-button")+'"'+
    (pressed === undefined ? "" : ' aria-pressed="'+pressed+'"')+(guide ? " data-guide" : "")+
    (disabled ? " disabled" : "")+'>'+label+'</button>';
  function load() {
    try { return JSON.parse(LessonRuns.storage.getItem(storage)) || {}; } catch { return {}; }
  }
  function save() {
    const snapshot = original ? {...original,practiceActive:true,practiceDraft:state} : state;
    try { LessonRuns.storage.setItem(storage,JSON.stringify({...load(),[index]:snapshot})); } catch {}
  }
  function fresh(q,results = [],keys = false,guided = false) {
    const direct = stage.solo && !guided && q?.kind !== "estimate";
    return {results,keys,phase:direct ? "answer" : "try",hint:guided ? 3 : 0,level:guided ? 3 : 0,levels:[],issue:"",
      position:0,showReference:false,choice:null,values:[],target:0,model:q?.left && !direct ? initial(q) : null,history:[]};
  }
  const format = ([m,cm],both = false) => both || (m && cm) ? m+"m "+cm+"cm" : m ? m+"m" : cm+"cm";
  const blanks = q => units(q).map(unit => "□"+unit).join(" ");
  const expression = q => format(q.left,q.kind === "calc")+(q.right ? " "+q.sign+" "+format(q.right,true) : "");
  function prompt(q) {
    if (state.phase === "done") return "できたね。";
    if (q.kind === "estimate") return "どの 長さに いちばん 近い？";
    if (state.phase === "answer") return (q.kind === "read" ? "青い 帯の 長さ" : expression(q))+" は、"+blanks(q)+" です。";
    if (q.kind === "read") return "0から 青い 帯の 右はしまで たどろう。";
    if (q.kind === "convert") return expression(q)+"を、"+blanks(q)+" に あらわそう。";
    return expression(q)+"。"+(q.sign === "+" ? "帯を あわせよう。" : "ひく ぶんの 帯を 取ろう。");
  }
  const demoPositions = [[0,100,200,300],[0,100,110,120,130,140]];
  const modelDemos = [
    {q:{kind:"convert",left:[1,20],toCm:true}, actions:["exchange"],
      labels:["1mを 100cmに 分ける"], messages:["1mの 帯だけを、10cmの 帯に 分けよう。","100cmと 20cmで 120cm。はしの ばしょは そのまま。"]},
    {q:{kind:"calc",left:[2,30],right:[0,10],sign:"+"}, actions:["centimeter"],
      labels:["10cm たす"], messages:["短い 10cmの 帯を、cmの ところに たそう。","cmだけが ふえたね。2mの まとまりは そのまま。"]},
    {q:{kind:"calc",left:[1,90],right:[0,20],sign:"+",exchange:true}, actions:["centimeter","centimeter","exchange"],
      labels:["10cm たす","10cm たす","100cmを 1mに まとめる"],
      messages:["10cmずつ たそう。","もう 10cm たそう。","100cmぶんを、1mの 帯に まとめよう。","2mと のこりの 10cmに なったね。全体の 長さは そのまま。"]},
  ];
  const demoStep = () => state.demo ?? 0;
  const demoLength = () => index<2 ? demoPositions[index].length : modelDemos[index-2]?.messages.length;
  const showDemo = q => q && index<5 && !original && !state.results.length && state.phase==="try" &&
    !state.position && state.choice===null && !state.showReference && !state.level && !state.hint &&
    !state.history.length && demoStep()<demoLength();
  function demoText() {
    const done=demoStep()===demoLength()-1;
    if(index===0) return done ? "青い 帯の 右はしは、3mの すこし 手前だね。" :
      "同じ はしから、1mの 帯を つづけて おこう。";
    if(index===1) return done ? "1mと 10cmの あいだが 4つ。1m 40cmだね。" :
      demoStep()===0 ? "大きい めもりまでの 1mを たどろう。" : "1mから 先は、10cmずつ たどろう。";
    return modelDemos[index-2].messages[demoStep()];
  }
  const spoken = () => row() ? showDemo(row()) ? demoText() :
    (row().object ? row().object+"。 " : "")+prompt(row()) : stage ? "れんしゅう おしまい。" : title;

  // All strips in a picture use the same scale. Tick labels express position from zero.
  const percent = (n,max) => n/max*100+"%";
  function tape(length,max,{marks = false,position = 0,reference = false,guide = false,example = false,referenceOnly = false} = {}) {
    const labelled = example ? "べつの れい。" : "";
    const difference = position-length;
    const comparison = difference === 0 ? "青い 帯と 同じ 長さ。" :
      "青い 帯より "+Math.abs(difference)+"cm "+(difference > 0 ? "長い。" : "みじかい。");
    const description = labelled + (marks
      ? "0から "+max/100+"mまでの ものさし。1mの あいだに 小さい あいだが 10こ。青い 帯の 右はしは、0から 小さい あいだを "+length/10+"こ すすんだ ところ。"
      : referenceOnly ? "青い 帯と くらべる 1mの 帯を、同じ はしに そろえています。" :
        position ? "下の 帯は "+position/100+"m。"+comparison : "くらべる 青い 帯。");
    const at = n => ' style="--at:'+percent(n,max)+'"';
    const cells = Array.from({length:position/(reference ? 100 : 10)},(_,i) => {
      const step = reference ? 100 : 10;
      const unit = (i+1)*step <= Math.floor(position/100)*100 ? "meter" : "centimeter";
      return '<i class="long-cell '+unit+'"'+at(i*step)+'></i>';
    }).join("");
    const ticks = marks ? Array.from({length:max/10+1},(_,i) => {
      const n = i*10;
      return '<i class="long-tick'+(n%100 === 0 ? " major" : "")+'"'+at(n)+'></i>'+
        (n%100 === 0 ? '<span class="long-tick-label"'+at(n)+'>'+(n ? n/100+"m" : "0")+'</span>' : "");
    }).join("") : "";
    return '<div class="long-tape'+(reference ? " reference" : "")+'" role="img" aria-label="'+description+
      '" style="--step:'+percent(reference ? 100 : 10,max)+'"><div class="long-track">'+
      '<div class="long-object" style="width:'+percent(length,max)+'"></div>'+cells+ticks+
      (guide ? '<i class="long-guide"'+at(length)+'></i>' : "")+'</div></div>';
  }
  function demo() {
    const step=demoStep(), done=step===demoLength()-1;
    let picture, label;
    if(index<2){
      const position=demoPositions[index][step];
      picture=index===0 ? tape(280,400,{reference:true,position,example:true}) :
        tape(140,200,{marks:true,position,example:true});
      label=index===0 ? "1mの 帯を おく" : step===0 ? "1m すすむ" : "10cm すすむ";
    } else {
      const sample=modelDemos[index-2];
      const movesTo = end => sample.actions.slice(0,end).reduce((model,action)=>move(sample.q,model,action),initial(sample.q));
      const current=movesTo(step);
      const packing=index===4 && done;
      const before=packing ? pieces("まとめる まえの 帯",movesTo(step-1).pieces,300) :
        pieces("はじめの 帯",sample.q.left,300);
      picture='<div class="long-model-demo">'+before+
        (step ? pieces(packing ? "まとめた あとの 帯" : "うごかした あとの 帯",current.pieces,300) : "")+
        (current.pending.some(Boolean) ? pieces("これから うつす 帯",current.pending,300) : "")+'</div>';
      label=sample.labels[step];
    }
    if(done) label="れんしゅうへ";
    return '<small>べつの お手本</small><h3 id="long-prompt" class="carry-prompt" tabindex="-1">'+demoText()+
      '</h3>'+picture+button("demo",label,{primary:true});
  }
  function tracePicture(q) {
    return tape(q.length,Math.max(200,Math.ceil(q.length/100)*100),{
      marks:true,position:state.position,guide:state.hint >= 2,
    });
  }
  function trace(q) {
    return '<div id="long-picture">'+tracePicture(q)+'</div>'+
      (state.phase === "try" ? '<div class="ruler-actions">'+button("less","10cm もどる")+
        '<label class="ruler-slider"><span class="visually-hidden">たどった 長さ</span><input id="long-position" type="range" min="0" max="'+
        Math.max(200,Math.ceil(q.length/100)*100)+'" step="10" value="'+state.position+'" aria-valuetext="'+state.position+'cm"></label>'+
        button("more","10cm すすむ")+"</div>" : "");
  }
  function estimation(q) {
    const active = state.phase !== "done";
    const picture = solo() ? "" :
      tape(q.length,400,{reference:true,position:state.showReference ? state.choice*100 : 100,referenceOnly:!state.showReference})+
      (active ? '<p class="long-readout">'+(state.showReference ? state.choice+'mの 帯を おいたよ。' : '下の 帯は 1m。')+'</p>' : "");
    return '<p class="long-scene">'+q.object+'</p>'+
      (solo() ? '<p>1mの ぼうを 3本 ならべた 長さより、すこし みじかいよ。</p>' : picture)+
      (active ? '<div class="ruler-actions" role="group" aria-label="近い 長さ">'+[1,2,3,4].map(n =>
        button("choice-"+n,n+"m",{pressed:state.choice === n})).join("")+"</div>"+
        (!solo() && !state.showReference ? button("compare","えらんだ 長さの 帯を おく",{guide:state.hint === 3 && state.choice !== null}) : "") : "");
  }
  function pieces(label,[m,cm],max) {
    return '<section class="long-pieces"><h4>'+label+'</h4><div class="long-strip" role="img" aria-label="'+"1mの 帯 "+m+
      "本、cmの 帯 "+cm+'cm" style="--unit:'+percent(100,max)+'">'+
      Array.from({length:m},() => '<i class="meter"></i>').join("")+
      Array.from({length:cm/10},() => '<i class="centimeter"></i>').join("")+'</div>'+
      '<p>'+m+'m　'+cm+'cm</p></section>';
  }
  function model(q) {
    if (!state.model) return "";
    const {pieces:current,pending} = state.model;
    const adding = q.sign === "+";
    const max = Math.max(200,Math.ceil((q.left[0]*100+q.left[1]+(adding ? q.right[0]*100+q.right[1] : 0))/100)*100);
    const step = state.hint === 3 ? nextAction(q,state.model) : "";
    return pieces(q.kind === "convert" ? "入れかえる 帯" : adding ? "あわせる 帯" : "のこりの 帯",current,max)+
      (state.phase !== "try" ? "" :
        (q.right ? pieces(adding ? "あとで たす 帯" : "あとで ひく ぶん",pending,max) : "")+
        '<div class="ruler-actions">'+
        (q.right ? ["meter","centimeter"].map((action,i) =>
          button(action,(i ? "10cm" : "1m")+(adding ? " たす" : " ひく"),{guide:step === action,disabled:!pending[i]})).join("") : "")+
        (q.kind === "convert" || q.exchange ? button("exchange",exchanging(q) === "open" ? "1mを 100cmに 分ける" : "100cmを 1mに まとめる",{guide:step === "exchange"}) : "")+
        button("undo","ひとつ もどす",{disabled:!state.history.length})+"</div>");
  }
  function example(q) {
    if (q.kind === "estimate") return tape(390,400,{reference:true,position:400,example:true})+"<p>4mの すこし 手前。だいたい 4m。</p>";
    if (q.kind === "read") return tape(170,200,{marks:true,position:170,example:true})+"<p>1mと、10cmの あいだが 7こ。1m 70cm。</p>";
    if (q.kind === "calc" && !q.exchange) {
      const adding = q.sign === "+";
      return pieces("はじめの 帯",[1,30],200)+"<p>10cmを "+(adding ? "たす。" : "ひく。")+" mの 帯は そのまま。</p>"+
        pieces("計算した あと",[1,adding ? 40 : 20],200);
    }
    if (q.kind === "calc") return q.sign === "+" ?
      pieces("cmを たして 120cm",[0,120],200)+pieces("100cmを まとめた あと",[1,20],200) :
      pieces("はじめの 帯",[2,10],300)+pieces("1mを 分けた あと",[1,110],300)+"<p>ここから cmを ひけるね。</p>";
    return pieces("一つの 1mの 帯",[1,0],100)+pieces("同じ 長さの 100cm",[0,100],100);
  }
  function hints(q) {
    if (!state.hint) return "";
    const lines = help[q.kind];
    const answerHelp = state.phase === "answer" && state.hint === 3 ? "□の となりの たんいと、帯の まとまりを みくらべよう。" : "";
    return '<div class="carry-help" id="long-help" tabindex="-1"><p id="long-help-line">'+
      (state.hint === 4 ? "べつの れいで 見よう。" : (state.hint === 1 && notes[state.issue]) || answerHelp || lines[state.hint-1])+'</p>'+
      (state.hint === 4 ? example(q) : button("hint-more",state.hint === 3 ? "べつの れい" : "つぎの ヒント"))+"</div>";
  }
  function form(q) {
    return '<form class="ruler-form"><div class="ruler-fields">'+units(q).map((unit,i) =>
      '<label><span class="visually-hidden">'+unit+'の 数</span><input id="long-value-'+i+'" inputmode="numeric" maxlength="12" autocomplete="off"'+
      (state.hint === 3 && i === 0 ? " data-guide" : "")+'><span aria-hidden="true">'+unit+'</span></label>').join("")+"</div>"+
      (state.keys ? '<div class="ruler-keys" role="group" aria-label="すうじボタン">'+
        [1,2,3,4,5,6,7,8,9,0].map(n => button("digit-"+n,n)).join("")+button("erase","けす")+"</div>" : "")+
      '<button type="submit" id="long-check" class="primary">たしかめる</button>'+
      '<button type="button" id="long-keys" class="quiet-button" aria-expanded="'+state.keys+'">'+
      (state.keys ? "すうじボタンを とじる" : "すうじボタン")+"</button></form>";
  }
  function traceGuide(q) {
    if (q.kind !== "read" || state.phase !== "try") return;
    const aim = state.position < q.length ? "more" : state.position > q.length ? "less" : "check";
    for (const id of ["more","less","check"]) panel.querySelector("#long-"+id).toggleAttribute("data-guide",state.hint === 3 && aim === id);
  }
  function render(focus) {
    const q = row();
    const demoOn=showDemo(q);
    let body;
    if (!q) {
      const results = state.results.flat();
      const freshChecks = (state.checks || []).filter(check => check?.independent).length;
      const practiceSummary = freshChecks ? '<p>べつの 問題で はじめの こたえで できたのは '+freshChecks+'問。</p>' : "";
      body = '<h3 id="long-prompt" tabindex="-1">れんしゅう おしまい</h3><p>じぶんで できた ところ '+
        results.filter(level => level === 0).length+" / "+results.length+"</p>"+practiceSummary+button("restart","はじめから");
    } else if (demoOn) body=demo();
    else {
      const done = state.phase === "done";
      const controls = done ? '<p class="ruler-result">'+expected(q).map((n,i) => n+units(q)[i]).join(" ")+
        (q.kind === "estimate" ? " くらい" : "")+"</p>"+
        (original ? (solo() ? "" : button("retry","あたらしい もんだいへ",{primary:true})) :
          button("next",state.results.length+1 === stage.rows.length ? "きろくを みる" : "つぎの もんだい",{primary:true})) :
        state.phase === "answer" ? form(q) : button("check","たしかめる",{primary:true,guide:state.hint === 3 &&
          (q.kind === "estimate" ? state.showReference : state.model ? !modelIssue(q,state.model) : false)});
      body = '<small class="carry-progress">'+(state.results.length+1)+" / "+(original ? 2 : stage.rows.length)+" もん</small>"+
        (original ? '<p>'+(solo() ? "あたらしい もんだいを じぶんで" : "べつの もんだいで れんしゅう")+'</p>' : "")+
        '<h3 id="long-prompt" class="carry-prompt" tabindex="-1">'+prompt(q)+"</h3>"+
        (q.kind === "estimate" ? estimation(q) : q.kind === "read" ? trace(q) : model(q))+controls+
        '<p id="long-status" class="carry-status" role="status">'+(notes[state.issue] || "")+"</p>"+
        (!done && !solo() ? '<button type="button" id="long-hint" class="quiet-button" aria-expanded="'+!!state.hint+'">'+
          (state.hint ? "ヒントを とじる" : "ヒント")+"</button>"+hints(q) : "");
    }
    const extra = original ? button("return","もとの もんだいに もどる") :
      canPractice(q) && state.phase !== "done" ? button("practice",state.practiceDraft ?
        "べつの れんしゅうを ひらく" : "べつの もんだいで れんしゅう") : "";
    panel.innerHTML = '<a class="back-link" href="#long-length">れんしゅうを えらぶ</a><h2 id="stage-title" tabindex="-1">'+stage.title+"</h2>"+body+extra;
    panel.querySelectorAll(".ruler-fields input").forEach((input,i) => {
      input.value = state.values[i] || "";
      input.closest("label").toggleAttribute("data-target",state.keys && i === state.target);
    });
    if (q&&!demoOn) traceGuide(q);
    if (focus) {
      const control = panel.querySelector("#"+focus);
      const target = control && !control.disabled ? control : panel.querySelector("#long-prompt");
      target.focus({preventScroll:true});
      if (focus !== "stage-title") target.scrollIntoView({block:"nearest"});
    }
  }
  function report(issue) {
    const empty = ["blank","number","choose","compare"].includes(issue);
    state.issue = solo() && !empty ? "retry" : issue;
    if (!empty) state.level = Math.max(1,state.level);
    panel.querySelector("#long-status").textContent = notes[state.issue];
    if (state.hint === 1) panel.querySelector("#long-help-line").textContent = notes[state.issue];
    save();
    if (canPractice(row()) && !panel.querySelector("#long-practice")) render("long-practice");
    say(notes[state.issue]);
  }
  function judge() {
    const q = row();
    if (!q || state.phase === "done") return;
    const answer = state.phase === "answer";
    let issue;
    if (answer) issue = numberIssue(q,state.values);
    else if (q.kind === "estimate") issue = state.choice === null ? "choose" :
      !solo() && !state.showReference ? "compare" : numberIssue(q,[String(state.choice)]);
    else if (q.kind === "read") issue = state.position < q.length ? "short" : state.position > q.length ? "long" : "";
    else issue = modelIssue(q,state.model);
    if (!correctable(issue)) {
      if (recoveryEligible(q)) state.firstCheck ??= {values:[...state.values],issue};
      else if (original && solo()) state.independentFirst ??= {values:[...state.values],issue};
    }
    if (issue) { report(issue); return; }
    const done = answer || q.kind === "estimate";
    state.levels.push(state.level);
    Object.assign(state,{phase:done ? "done" : "answer",hint:0,level:0,issue:""});
    save();
    render(done ? (original ? (solo() ? "long-return" : "long-retry") : "long-next") : "long-prompt");
    say(spoken());
  }
  function edit(input) {
    if (input.id === "long-position") {
      state.position = Number(input.value);
      input.setAttribute("aria-valuetext",state.position+"cm");
      panel.querySelector("#long-picture").innerHTML = tracePicture(row());
      traceGuide(row());
    } else {
      state.values[Number(input.id.slice(-1))] = input.value;
    }
    state.issue = "";
    panel.querySelector("#long-status").textContent = "";
    save();
  }
  function keypad(action) {
    const input = panel.querySelector("#long-value-"+state.target);
    const {selectionStart,selectionEnd} = input;
    const start = action === "erase" && selectionStart === selectionEnd ? Math.max(0,selectionStart-1) : selectionStart;
    const digit = action === "erase" ? "" : action.slice(6);
    input.value = (input.value.slice(0,start)+digit+input.value.slice(selectionEnd)).slice(0,input.maxLength);
    input.setSelectionRange(start+digit.length,start+digit.length);
    edit(input);
  }
  function click(event) {
    const control = event.target.closest("button");
    if (!control || control.type === "submit") return;
    const action = control.id.slice(5);
    let focus = control.id;
    if (action.startsWith("digit-") || action === "erase") { keypad(action); return; }
    if (action.startsWith("choice-")) {
      state.choice = Number(action.slice(7));
      state.issue = "";
    } else if (["meter","centimeter","exchange"].includes(action)) {
      const result = move(row(),state.model,action);
      if (result.issue) { report(result.issue); return; }
      state.history.push(state.model);
      state.model = result;
      state.issue = "";
      if (action !== "exchange" && !result.pending[action === "meter" ? 0 : 1]) focus = "long-"+nextAction(row(),result);
    } else {
      switch (action) {
        case "demo":
          if (!showDemo(row())) return;
          state.demo=demoStep()+1;
          focus="long-prompt";
          break;
        case "check": judge(); return;
        case "practice": {
          const {practiceDraft,...saved} = state;
          original = saved;
          state = practiceDraft || fresh(practiceRows(stage.rows[original.results.length])[0],[],saved.keys,true);
          focus = "long-prompt";
          break;
        }
        case "retry":
          state = fresh(practiceRows(stage.rows[original.results.length])[1],[state.levels],state.keys);
          focus = "long-prompt";
          break;
        case "return":
          state = {...original,practiceActive:false,practiceDraft:state};
          original = null;
          focus = "long-prompt";
          break;
        case "less":
        case "more": {
          const input = panel.querySelector("#long-position");
          if (action === "less") input.stepDown();
          else input.stepUp();
          edit(input);
          return;
        }
        case "compare":
          if (state.choice === null) { report("choose"); return; }
          state.showReference = true;
          state.issue = "";
          focus = "long-check";
          break;
        case "undo":
          state.model = state.history.pop();
          state.issue = "";
          if (!state.history.length) focus = "long-"+nextAction(row(),state.model);
          break;
        case "keys": state.keys = !state.keys; break;
        case "hint":
          state.hint = state.hint ? 0 : 1;
          if (state.hint) focus = "long-help";
          break;
        case "hint-more": state.hint++; focus = "long-help"; break;
        case "next": {
          const results = [...state.results,state.levels];
          const checks = [...(state.checks || [])];
          if (stage.solo) {
            const draft = state.practiceDraft;
            const completed = draft?.results.length === 1 && draft.phase === "done";
            checks[state.results.length] = {first:state.firstCheck || null,
              independentFirst:draft?.independentFirst || null,
              independent:completed && draft.independentFirst?.issue === ""};
          }
          state = fresh(stage.rows[results.length],results,state.keys);
          if (stage.solo) state.checks = checks;
          focus = "long-prompt";
          break;
        }
        case "restart": state = fresh(stage.rows[0],[],state.keys); state.demo=demoLength(); focus = "long-prompt"; break;
        default: return;
      }
    }
    state.level = Math.max(state.level,state.hint);
    save();
    render(focus);
    if (["demo","next","restart","practice","retry","return"].includes(action)) say(spoken());
  }
  function route(app,requested,speak,shouldFocus) {
    say = speak;
    const saved = load();
    stage = null;
    original = null;
    app.innerHTML = '<section class="lesson-panel carry-lesson ruler-lesson long-lesson" aria-label="'+title+'"></section>';
    panel = app.firstElementChild;
    if (requested === undefined) {
      panel.innerHTML = '<a class="back-link" href="#home">もくじへ</a><h2 id="stage-title" tabindex="-1">'+title+"</h2>"+
        '<ul class="group-menu">'+stages.map((s,i) => '<li><a href="#long-length/'+(i+1)+'">'+s.title+"</a> <small>"+
          (saved[i]?.results.length || 0)+" / "+s.rows.length+"もん</small></li>").join("")+"</ul>"+
        '<details><summary>おさらい・もっと れんしゅう</summary>'+
        '<p><a href="#length">はしを そろえる（1年生）</a></p>'+
        '<p><a href="#ruler">cmと mmの ものさし</a></p>'+
        '<p><a href="#review/4">0から はじめられない とき</a></p>'+
        '<p><a href="'+trial+'tb-me2-estimate-unit">ぴったりの たんい（さんすうステップ）</a></p></details>';
      if (shouldFocus) panel.querySelector("#stage-title").focus({preventScroll:true});
      return null;
    }
    index = Math.max(0,Math.min(stages.length-1,requested));
    stage = LessonRuns.order(stages[index]);
    state = saved[index] || fresh(stage.rows[0]);
    if (stage.solo && state.practiceActive && state.practiceDraft && practiceRows(stage.rows[state.results.length])) {
      const {practiceDraft,...resume} = state;
      original = resume;
      state = practiceDraft;
    }
    panel.addEventListener("click",click);
    const onInput = event => { if (event.target.matches("input") && !event.isComposing) edit(event.target); };
    panel.addEventListener("input",onInput);
    panel.addEventListener("compositionend",onInput);
    panel.addEventListener("focusin",event => {
      if (!event.target.matches(".ruler-fields input")) return;
      state.target = Number(event.target.id.slice(-1));
      panel.querySelector(".ruler-fields [data-target]")?.removeAttribute("data-target");
      if (state.keys) event.target.closest("label").setAttribute("data-target","");
      save();
    });
    panel.addEventListener("submit",event => { event.preventDefault(); judge(); });
    render(shouldFocus ? "stage-title" : "");
    if (shouldFocus) say(spoken());
    return index;
  }
  return {route,spoken};
})();
