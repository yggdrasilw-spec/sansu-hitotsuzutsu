"use strict";

function createTimeLesson(data, routeId, extraNotes = {}, extraHelp = {}) {
  const {title,stages,hour,prompt,expected,units,clockTime,operationIssue,numberIssue,solution} = data;
  const key = "sansu-hitotsuzutsu-"+routeId+"-v1";
  const gradeThree = routeId === "time-calc";
  const periodAnswer = data.periodAnswer || (q => q.period);
  const canGroup = data.canGroup || (q => q.kind === "bundle");
  const step = data.step || (() => 5);
  const small = data.small || (() => "分");
  const groupUnit = data.groupUnit || (() => "60分を 1時間に する");
  const notes = {
    choose:"どちらか 一つ えらぼう。", pointSpan:"ある ひとところ？ それとも、あいだの 長さかな？",
    blank:"□に 数を 入れよう。", number:"すうじで 入れよう。", unit:"□の となりの たんいを 見よう。",
    direction:"すすむ 向きが 反対だよ。はじめの 点から、まえは 左、あとは 右。",
    short:"あと すこし。動いた ぶんと もんだいを くらべよう。", long:"行きすぎたよ。はじめの 点の ほうに もどそう。",
    group:"60分を 1時間に まとめ、のこりの 分を 見よう。", needSixty:"まだ 60分に とどいて いないよ。",
    interval:"二つの 時こくの あいだを 数えよう。", hour:"長い はりが 12を 通ると、時も かわるよ。",
    splitBoundary:"おわりの 前に、まだ 通っていない ちょうどの 時が あるよ。手前の 時を 押そう。",
    splitOrder:"一つずつ すすもう。まだ 通っていない 点の うち、いちばん 近い 点を 押そう。",
    backShort:"まだ もどる 分が のこっているよ。もどった 分と くらべよう。",
    backLong:"もどりすぎたよ。「ひとつ もどす」で、前の 操作を 取り消そう。",
    minute:"長い はりが 12から 何分の ところか 見よう。", period:"お昼の 12時から 午後に なるよ。",
    retry:"もういちど たしかめよう。",
    ...extraNotes,
  };
  const help = {
    classify:["点か、あいだの 長さか 見よう。","時こくは 一つの 点。時間は 二つの 点の あいだ。","二つの ボタンの 説明を くらべよう。","学校に ついた 9時は 点。そこまで 歩いた 20分は あいだの 長さ。"],
    elapsed:["はじめと おわりの 点を 見よう。","次の ちょうどの 時で 分けて、二つの あいだを 数えよう。","はじめから おわりへ、点線の ボタンで たどろう。","6時55分 → 7時 → 7時10分。5分と 10分で 15分。"],
    later:["「あと」と はじめの 時こくを 見よう。","あとに なると、時間の 線では 右へ すすむよ。","点線の ボタンで 5分ずつ すすもう。","1時40分の 25分あと。20分で 2時、さらに 5分で 2時5分。"],
    earlier:["「まえ」と はじめの 時こくを 見よう。","まえに なると、時間の 線では 左へ もどるよ。","点線の ボタンで 5分ずつ もどろう。","6時10分の 15分まえ。10分もどって 6時、あと 5分もどって 5時55分。"],
    bundle:["何分 たどるか 見よう。","長い はりの 1まわりが 60分。これが 1時間だよ。","60分を 一つに まとめよう。","70分なら、60分の まとまりが 一つで、10分が のこるよ。"],
    noon:["お昼の 12時の まえか あとか 見よう。","お昼の 12時を さかいに、午前と 午後が かわるよ。","まえなら 左、あとなら 右へ。お昼の 12時の 点を 通ろう。","午前11時55分の 15分あと。5分で お昼の 12時、さらに 10分で 午後12時10分。"],
    ...extraHelp,
  };
  let panel, stage, index, state, say;
  const row = () => {
    const original = stage?.rows[state.results.length];
    const recovery = state?.recovery;
    if (!original || !recovery || recovery.mode === "offer" && recovery.round === 0) return original;
    return variant(original,recovery.round,recovery.mode !== "practice");
  };
  const solo = () => stage.solo && state.recovery?.mode !== "practice";
  const splitActive = () => stage.splitAtHour && state.splitStep !== undefined;
  const jumpActive = () => stage.jumpTime && state.jumpTime;
  const movingBack = q => q.kind === "earlier";
  const chooseJumpDirection = q => jumpActive() && movingBack(q) && !state.jumpPicked && state.phase === "trace";
  const jumpDemo = () => jumpActive() && !state.results.length && !state.recovery && !state.jumpDemoDone;
  const jumpDemoStep = () => state.jumpDemoStep || 0;
  const splitSample = {start:471,offset:21};
  const splitDemo = () => splitActive() && !state.results.length && !state.recovery && !state.splitDemoDone;

  function variant(q,round,retry) {
    const offset = retry ? 2*round : 2*round-1;
    const change = (offset-1)%6+1;
    if (q.kind === "classify") {
      const point = (offset%4<2) !== Boolean(q.point);
      return {kind:"classify",point,scene:point?"図書室が 開いたのは":"図書室で 本を 読んだのは",
        amount:point ? 540+5*change : 20+5*change};
    }
    if (canGroup(q)) return {...q,offset:60+((q.offset-60+5*change)%(gradeThree?95:35))};
    const steps = gradeThree ? change : 5*change;
    if (q.period) {
      const direction = Math.sign(q.offset);
      const distance = Math.max(1,Math.abs(q.start-720));
      const start = 720-direction*(1+(distance+steps-1)%(gradeThree?59:25));
      return {...q,start,offset:direction*(Math.abs(start-720)+5+steps)};
    }
    const start = 60*((Math.floor(q.start/60)+change)%12 || 12)+q.start%60;
    if (q.kind === "elapsed") {
      const across = Math.floor(q.start/60)!==Math.floor((q.start+q.offset)/60);
      const room = 59-q.start%60;
      const length = across ? q.offset+steps : 1+(q.offset+steps-1)%room;
      return {...q,start,offset:length};
    }
    return {...q,start};
  }
  const classifyDemo = q => !gradeThree && index===0 && q?.kind==="classify" && !state.results.length &&
    state.phase==="answer" && !state.wrong && !state.selection && !state.hint && !state.issue &&
    !state.recovery && (state.classifyDemo ?? 0)<2;
  const demoText = () => state.classifyDemo ?
    "9時5分から 9時25分までの 20分。二つの 時こくの あいだが 時間だよ。" :
    "学校に ついたのは 9時5分。この 一つの 点が 時こくだよ。";
  const traceSamples = [
    null,
    {q:{kind:"elapsed",start:530,offset:20}, positions:[0,10,20]},
    {q:{kind:"later",start:455,offset:30}, positions:[0,25,30]},
    {q:{kind:"earlier",start:250,offset:-20}, positions:[0,-10,-20]},
    {q:{kind:"bundle",start:480,offset:70}, positions:[0,60,70,70]},
    {q:{kind:"later",start:700,offset:35,period:true}, positions:[0,20,35]},
  ];
  const sampleStep = () => state.traceExample ?? 0;
  const traceExample = q => !gradeThree && q && traceSamples[index] && !state.results.length &&
    state.phase==="trace" && !state.position && !state.previous && !state.wrong && !state.hint &&
    !state.issue && !state.recovery && sampleStep()<traceSamples[index].positions.length;
  function traceExampleText() {
    const {q,positions}=traceSamples[index], i=sampleStep();
    const here=positions[i];
    if(i===positions.length-1){
      if(index===1) return "9時まで 10分。そのあと 10分。あわせて 20分間。";
      if(index===4) return "70分は 60分と 10分。1時間10分だね。";
      return clockTime(q.start+here,q.period)+"に なったね。";
    }
    if(!i) return index===4 ? "70分の うち、まず 時計を 1まわり させよう。" :
      clockTime(q.start,q.period)+"から "+(q.offset<0 ? "左へ もどろう。" : "右へ すすもう。");
    if(index===5) return "ここが お昼の 12時。ここから 午後だよ。";
    if(index===4) return i===1 ? "時計を 1まわり すすんだね。あと 10分。" : "60分を 1時間に まとめよう。";
    return clockTime(q.start+here)+"で、分けて 見よう。";
  }
  const spoken = () => row() ? (jumpDemo() ? jumpDemoText() : splitDemo() ? splitDemoText() : classifyDemo(row()) ? demoText() :
    traceExample(row()) ? traceExampleText() : prompt(row())) : stage ? "れんしゅう おしまい。" : title;
  const button = (id,label,{primary = false,pressed,choice = false,disabled = false} = {}) =>
    '<button type="button" id="time-'+id+'" class="'+(primary ? "primary" : "quiet-button")+'"'+
    (pressed === undefined ? "" : ' aria-pressed="'+pressed+'"')+(choice ? ' data-answer-kind="choice"' : "")+
    (disabled ? " disabled" : "")+'>'+label+'</button>';
  function load() {
    try { return JSON.parse(LessonRuns.storage.getItem(key)) || {}; } catch { return {}; }
  }
  function save() {
    try { LessonRuns.storage.setItem(key,JSON.stringify({...load(),[index]:state})); } catch {}
  }
  function fresh(results = [],keys = false) {
    const q = stage.rows[results.length];
    const direct = stage.solo || q?.kind === "classify";
    return {results,keys,phase:direct ? "answer" : "trace",position:0,previous:null,grouped:false,
      hint:0,level:0,issue:"",wrong:false,values:["",""],field:0,selection:"",period:"",
      ...(stage.splitAtHour ? {splitStep:0} : {}),
      ...(stage.jumpTime ? {jumpTime:true} : {})};
  }
  // The outside arc follows the same five-minute moves as the line.
  function face(minutes,label,start = minutes,seconds = false) {
    const delta = minutes-start;
    const count = Math.abs(delta);
    const arcPoint = offset => {
      const angle = (start+offset)*Math.PI/30;
      return (120+113*Math.sin(angle))+" "+(120-113*Math.cos(angle));
    };
    const whole = count >= 60 ? '<circle class="time-arc" cx="120" cy="120" r="113"/>' : "";
    const rest = delta%60;
    const partial = rest ? '<path class="time-arc" d="M '+arcPoint(0)+' A 113 113 0 '+
      (Math.abs(rest) > 30 ? 1 : 0)+' '+(rest > 0 ? 1 : 0)+' '+arcPoint(rest)+'"/>' : "";
    const secondHand = seconds ? '<line class="time-second-hand" x1="120" y1="130" x2="120" y2="31" transform="rotate('+
      (minutes%60)*6+' 120 120)"/><circle cx="120" cy="120" r="4" fill="currentColor"/>'+
      '<g class="time-second-labels"><text x="120" y="31">0</text><text x="214" y="125">15</text>'+
      '<text x="120" y="218">30</text><text x="26" y="125">45</text></g>' : "";
    const svg = clock(hour(minutes),minutes%60,{faceOnly:seconds}).replace("</svg>",whole+partial+secondHand+"</svg>");
    const description = seconds ? "秒の はりは "+minutes%60+"秒の 目盛り。" : clockDescription(hour(minutes),minutes%60);
    return '<div class="time-face'+(seconds ? ' time-second-face' : '')+'" role="img" aria-label="'+label+'。'+description+'">'+svg+'</div>';
  }
  function classifyExample() {
    const seen=Boolean(state.classifyDemo);
    const one='<figure>'+face(545,"ついた 時こく")+'<figcaption>9時5分</figcaption></figure>';
    const two='<figure>'+face(565,"おわりの 時こく")+'<figcaption>9時25分</figcaption></figure>';
    return '<small>べつの お手本</small><h3 id="time-prompt" tabindex="-1">'+demoText()+'</h3>'+
      '<div class="time-classify-example'+(seen ? " duration" : "")+'">'+one+(seen ? two : "")+'</div>'+
      (seen ? '<div class="time-span" aria-hidden="true"><i></i><b></b><i></i></div>' : "")+
      button("demo",seen ? "れんしゅうへ" : "あいだの 時間を 見る",{primary:true});
  }
  function comparison(q) {
    if (solo()) return "";
    if (q.point) return face(q.amount,"時こくを しめす とけい");
    return '<div class="time-span" role="img" aria-label="二つの 点の あいだを しめす 太い 線"><i></i><b></b><i></i></div>';
  }
  function limits(q) {
    return data.limits ? data.limits(q) : q.kind === "bundle" ? [0,90] : [-55,55];
  }
  function sliderText(q,position) {
    return position ? Math.abs(position)+small(q)+" "+(position > 0 ? "すすんだ" : "もどった") : "はじめの 点";
  }
  function traceExampleBoard() {
    const {q,positions}=traceSamples[index], i=sampleStep();
    const last=i===positions.length-1;
    const delta=last?0:positions[i+1]-positions[i];
    const act=last?"れんしゅうへ":!delta?"60分を 1時間に する":
      Math.abs(delta)+"分 "+(delta<0?"もどる":"すすむ");
    return '<small>べつの お手本</small><h3 id="time-prompt" tabindex="-1">'+traceExampleText()+'</h3>'+
      '<div class="time-model time-trace-example">'+diagram(q,{position:positions[i],grouped:index===4&&last,hint:2},true)+'</div>'+
      button("trace-demo",act,{primary:true});
  }
  function splitDemoText() {
    return [
      "7時51分から 8時12分まで。まず、ちょうどの 8時で 区切ろう。",
      "8時まで 9分。つぎは「おわり」まで すすもう。",
      "おわりまで 12分。9分と 12分を 合わせて 21分間だね。",
    ][state.splitDemoStep || 0];
  }
  function splitBoard(q, count, preview = false) {
    const stops = data.splitStops(q);
    const landmarks = [0,...stops];
    const at = n => n/q.offset*100+"%";
    const tracing = state.phase === "trace" && !preview;
    const showLengths = preview || state.results.length < 2 || state.hint >= 2;
    const time = n => clockTime(q.start+n);
    const pieces = stops.slice(0,count).map((n,i) =>
      '<span class="time-split-piece" style="--from:'+at(landmarks[i])+';--to:'+at(n)+'"></span>').join("");
    const markers = landmarks.map((n,i) => {
      const end = i === landmarks.length-1;
      const label = end ? "おわり" : i ? hour(q.start+n)+"時" : "はじめ";
      const guide = tracing && state.hint >= 2 && n === stops[count];
      const marker = tracing && i > count ?
        '<button type="button" id="time-stop-'+n+'" aria-label="'+label+(end ? " "+time(n) : "")+'" aria-describedby="time-split-cue"'+
          (guide ? ' data-guide=""' : "")+'>'+label+'</button>' :
        '<span>'+label+'</span>';
      return '<div class="time-split-mark'+(i%2 ? " above" : "")+'" style="--at:'+at(n)+'">'+marker+'</div>';
    }).join("");
    const measured = count && showLengths ? '<p class="time-split-parts">'+
      stops.slice(0,count).map((n,i) => '<span>'+time(landmarks[i])+' から '+time(n)+'まで <b>'+
        (n-landmarks[i])+'分</b></span>').join("")+'</p>' : "";
    const previous = landmarks[Math.max(0,count-1)];
    return '<div class="time-model time-split">'+face(q.start+landmarks[count],"いまの 時計",q.start+previous)+
      '<p class="time-split-current">いま <b>'+time(landmarks[count])+'</b></p>'+
      (tracing ? '<p id="time-split-cue" data-action-cue="tap">ちょうどの 時を じゅんに 押そう。もう なければ「おわり」。</p>' : "")+
      '<div class="time-split-line" role="group" aria-label="時こくの 線">'+pieces+markers+'</div>'+measured+
      (tracing && count ? button("undo","ひとつ もどす") : "")+'</div>';
  }
  function splitDemoBoard() {
    const count = state.splitDemoStep || 0;
    return '<small>べつの お手本</small><h3 id="time-prompt" tabindex="-1">'+splitDemoText()+'</h3>'+
      splitBoard(splitSample,count,true)+button("split-demo",
        ["8時まで すすむ","おわりまで すすむ","れんしゅうへ"][count],{primary:true});
  }
  function jumpDemoText() {
    const text = movingBack(row()) ? [
      "4時13分の 32分まえ。「まえ」は 左へ。まず、ちょうどの 4時まで 13分 もどろう。",
      "13分 もどって 4時。のこりの 19分を 左へ もどろう。",
      "32分 もどると、3時41分。とまった 時計の 時こくを 読むよ。",
    ] : [
      "7時43分の 32分あと。まず、ちょうどの 8時まで 17分 すすもう。",
      "17分 すすんで 8時。のこりの 15分を すすもう。",
      "32分 すすむと、8時15分。着いた 時計の 時こくを 読むよ。",
    ];
    return text[jumpDemoStep()];
  }
  function jumpDemoBoard() {
    const i = jumpDemoStep();
    const back = movingBack(row());
    const sample = back ? {kind:"earlier",start:253,offset:-32} : {kind:"later",start:463,offset:32};
    const positions = back ? [0,-13,-32] : [0,17,32];
    const actions = back ? ["← 13分 もどる","← 19分 もどる","れんしゅうへ"] : ["17分 すすむ","15分 すすむ","れんしゅうへ"];
    return '<small>べつの お手本</small><h3 id="time-prompt" tabindex="-1">'+jumpDemoText()+'</h3>'+
      '<div class="time-model">'+diagram(sample,{position:positions[i]},true)+'</div>'+
      button("jump-demo",actions[i],{primary:true});
  }
  const jumpSteps = [1,5,10,60];
  const jumpLimit = 180;
  const nextHourJump = q => {
    const minute = (q.start+state.position)%60;
    return movingBack(q) ? minute || 60 : 60-minute;
  };
  const jumpBalance = q => Math.abs(q.offset)-Math.abs(state.position);
  function jumpModel(q) {
    const supported = state.results.length < 2;
    const back = movingBack(q);
    const current = clockTime(q.start+state.position);
    const balance = jumpBalance(q);
    const direction = chooseJumpDirection(q);
    const move = back ? " もどる" : " すすむ";
    const diagramMarkup = '<div class="time-model"><div id="time-diagram">'+diagram(q)+'</div>';
    if (direction) return diagramMarkup+
      '<p data-action-cue="tap">「まえ」へ うごく 向きを えらぼう。</p><div class="time-actions" role="group" aria-label="動く 向き">'+
      button("jump-left","← 左へ")+button("jump-right","右へ →")+'</div></div>';
    return diagramMarkup+
      (state.phase === "trace" ?
        (supported ? '<p class="time-jump-progress">いま '+current+' ・ <b>'+
          (balance < 0 ? (-balance)+(back ? "分 もどりすぎ" : "分 すすみすぎ") : (back ? "のこり " : "あと ")+balance+"分")+'</b></p>' : "")+
        '<p data-action-cue="tap">'+(back ? "ボタンで 時計の はりを もどそう。" : "ボタンで 時計の はりを すすめよう。")+'</p>'+
        '<div class="time-actions" role="group" aria-label="時計を 動かす">'+
        jumpSteps.map(n => button("advance-"+n,(back ? "← " : "")+(n === 60 ? "60分（1時間）" : n+"分")+move,
          {disabled:Math.abs(state.position)+n > jumpLimit})).join("")+
        (supported ? button("advance-hour",back ? "← 手前の ちょうどの 時へ" : "つぎの ちょうどの 時へ",
          {disabled:Math.abs(state.position)+nextHourJump(q) > jumpLimit}) : "")+
        button("undo","ひとつ もどす")+'</div>' : "")+'</div>';
  }
  function diagram(q,view=state,example=false) {
    const span = Math.ceil(Math.max(Math.abs(q.offset),Math.abs(view.position))/60)*60;
    const [min,max] = jumpActive() ? movingBack(q) ? [-span,0] : [0,span] : limits(q);
    const percent = n => (n-min)/(max-min)*100+"%";
    const p = view.position;
    const tickValues = Array.from({length:(max-min)/5+1},(_,i) => min+5*i);
    if (gradeThree) {
      for (let n = Math.ceil((q.start+min)/60)*60-q.start; n <= max; n+=60) {
        if (!tickValues.includes(n)) tickValues.push(n);
      }
      if (q.kind === "elapsed" && !tickValues.includes(q.offset)) tickValues.push(q.offset);
    }
    const showParts = example || gradeThree && (view.hint >= 2 || view.phase === "answer");
    const ticks = tickValues.map(n => {
      const boundary = (q.start+n)%60 === 0 && (view.hint >= 2 || showParts || (gradeThree && q.kind !== "elapsed"));
      const end = q.kind === "elapsed" && n === q.offset;
      return '<i class="time-mark'+(end || n === 0 ? " endpoint" : boundary ? " boundary" : "")+
        '" style="--at:'+percent(n)+'">'+(n === 0 ? (gradeThree && q.kind === "earlier" ? "<b>もと</b>" : "<b>はじめ</b>") : end ? "<b>おわり</b>" :
          boundary && q.start+n === 720 && q.period ? (gradeThree ? "<b>正午</b>" : "<b>お昼</b>") :
          (gradeThree || example) && boundary ? "<b>"+(canGroup(q) ? n+small(q) : hour(q.start+n)+"時")+"</b>" : "")+'</i>';
    }).join("");
    const groups = canGroup(q) && view.grouped ?
      Array.from({length:Math.floor(p/60)},() => "<strong>1"+(q.seconds ? "分" : "時間")+"</strong>").join("") : "";
    const remainder = p%60 ? "<span>"+p%60+small(q)+"</span>" : "";
    const clockModel = groups ?
      '<div class="time-exchange">'+groups+remainder+'</div>' : face(q.start+p,"動かした とけい",q.start,q.seconds);
    const boundaries = [];
    if (showParts && !canGroup(q)) {
      const distance = Math.abs(p);
      const first = p > 0 ? 60-q.start%60 : q.start%60 || 60;
      for (let n = first; n < distance; n+=60) boundaries.push(n);
      if (boundaries.length) boundaries.push(distance);
    }
    const jumps = boundaries.map((n,i) => n-(boundaries[i-1] || 0)).map(n => n+"分").join(" ＋ ");
    const landmarks = (gradeThree || example) && !canGroup(q) ?
      '<p class="time-landmarks">'+(q.kind === "earlier" ? "もとの 時こく " : "はじめ ")+clockTime(q.start,q.period)+
      (q.kind === "elapsed" ? ' <span>おわり '+clockTime(q.start+q.offset,q.period)+'</span>' : '')+'</p>' : "";
    return landmarks+clockModel+
      '<div class="time-line" aria-hidden="true">'+
      '<span class="time-fill" style="left:'+percent(Math.min(0,p))+';width:'+Math.abs(p)/(max-min)*100+'%"></span>'+
      ticks+'<span class="time-pin" style="left:'+percent(p)+'"></span></div>'+
      '<p class="time-readout">'+sliderText(q,p)+(jumps ? ' <span>('+jumps+')</span>' : '')+'</p>';
  }
  function model(q) {
    const [min,max] = limits(q);
    return '<div class="time-model"><div id="time-diagram">'+diagram(q)+'</div>'+
      (state.phase === "trace" ?
        '<label class="time-slider"><span>'+"つまみで 時間を たどろう。ボタンで 少しずつ 進めるよ。"+'</span><input id="time-position" type="range" min="'+min+'" max="'+max+
        '" step="'+step(q)+'" value="'+state.position+'" aria-label="時間の 線。矢印キーで '+step(q)+small(q)+'ずつ 動かす" aria-valuetext="'+sliderText(q,state.position)+'"></label>'+
        '<div class="time-actions">'+(min < 0 ? button("less","← "+step(q)+small(q)+" もどる") : "")+button("more",step(q)+small(q)+" すすむ →")+
        (gradeThree && step(q) === 1 ? (min < 0 ? button("less-jump","← 10"+small(q)+" もどる") : "")+
          button("more-jump","10"+small(q)+" すすむ →") : "")+
        (canGroup(q) ? button("group",groupUnit(q),{pressed:state.grouped}) : "")+
        button("undo","ひとつ もどす")+'</div>' : '')+'</div>';
  }
  function form(q) {
    const classifying = q.kind === "classify";
    const fields = classifying ? '<div class="time-actions" role="group" aria-label="時こくか 時間か">'+
      button("point","時こく",{pressed:state.selection === "point",choice:!gradeThree})+button("span","時間",{pressed:state.selection === "span",choice:!gradeThree})+'</div>' :
      (periodAnswer(q) ? '<div class="time-actions" role="group" aria-label="午前か 午後か">'+
        button("am","午前",{pressed:state.period === "午前"})+button("pm","午後",{pressed:state.period === "午後"})+'</div>' : "")+
      '<div class="ruler-fields">'+units(q).map((unit,i) =>
        '<label><span class="visually-hidden">'+unit+'の 数</span><input id="time-value-'+i+
        '" type="text" inputmode="numeric" autocomplete="off" maxlength="24"><span aria-hidden="true">'+unit+'</span></label>').join("")+'</div>'+
      (state.keys ? '<div class="ruler-keys" role="group" aria-label="すうじボタン">'+
        [1,2,3,4,5,6,7,8,9,0].map(n => button("digit-"+n,n)).join("")+button("erase","けす")+'</div>' : "");
    return '<form class="ruler-form">'+fields+'<button type="submit" class="primary" id="time-check"'+(state.recovery?.mode === "offer" ? " disabled" : "")+'>たしかめる</button>'+
      (classifying ? "" : '<button id="time-keys" type="button" class="quiet-button" aria-expanded="'+state.keys+'">'+
        (state.keys ? "すうじボタンを とじる" : "すうじボタン")+'</button>')+"</form>";
  }
  function helpText(q) {
    if (!state.hint) return "";
    if (state.hint === 1 && state.issue) return notes[state.issue];
    if (splitActive() && state.phase === "trace" && state.hint === 3)
      return "線の 上で、点線の わくが ついた 時こくを 押そう。";
    if (jumpActive() && state.phase === "trace" && state.hint === 3)
      return chooseJumpDirection(q) ? "時間の 線で、前の 時こくは 左の ほうだよ。" :
        "わくが ついた ボタンで、時計を 合わせよう。";
    if (state.hint === 3 && state.phase === "answer" && q.kind !== "classify") {
      return gradeThree && canGroup(q) ? "□の となりの たんいを 見て、60の まとまりと のこりを 使おう。" :
        periodAnswer(q) ? "お昼の 12時の まえか あとかを えらび、時と 分を 入れよう。" :
        q.kind === "elapsed" ? "線で たどった あいだの 長さを 分で 入れよう。" :
          "□の となりを 見て、時と 分を 分けて 入れよう。";
    }
    return help[data.helpKind ? data.helpKind(q) : q.period ? "noon" : q.kind][state.hint-1];
  }
  function guide(q) {
    if (splitActive()) return;
    panel.querySelectorAll("[data-guide]").forEach(el => el.removeAttribute("data-guide"));
    if (state.hint !== 3) return;
    if (jumpActive() && state.phase === "trace") {
      const left = jumpBalance(q);
      const action = chooseJumpDirection(q) ? "jump-left" :
        left < 0 ? "undo" : !left ? "check" : "advance-"+jumpSteps.findLast(n => n <= left);
      panel.querySelector("#time-"+action)?.setAttribute("data-guide","");
      return;
    }
    if (state.phase === "trace") {
      const delta = q.offset-state.position;
      const jump = gradeThree && step(q) === 1 && Math.abs(delta) >= 10 ? "-jump" : "";
      const action = q.offset === state.position ? (canGroup(q) && !state.grouped ? "group" : "check") :
        (delta < 0 ? "less" : "more")+jump;
      panel.querySelector("#time-"+action)?.setAttribute("data-guide","");
    } else if (q.kind !== "classify") panel.querySelector("#time-value-0")?.setAttribute("data-guide","");
  }
  function render(focus) {
    const q = row();
    let body;
    if (!q) {
      const independent = state.results.filter(result => !result.wrong && result.level === 0).length;
      body = '<h3 id="time-prompt" tabindex="-1">れんしゅう おしまい</h3><p>はじめに じぶんで できた もんだいは '+
        independent+' / '+state.results.length+' もん。</p>'+SansuPractice.summary(state.results)+button("restart","はじめから");
    } else if (jumpDemo()) body=jumpDemoBoard();
    else if (splitDemo()) body=splitDemoBoard();
    else if (classifyDemo(q)) body=classifyExample();
    else if(traceExample(q)) body=traceExampleBoard();
    else {
      const done = state.phase === "done";
      const mode = state.recovery?.mode;
      body = '<small class="carry-progress">'+(state.results.length+1)+" / "+stage.rows.length+" もん</small>"+
        (mode === "practice" ? '<p>べつの もんだいで れんしゅう</p>' :
          mode === "retry" ? '<p>あたらしい もんだいを じぶんで</p>' : "")+
        '<h3 id="time-prompt" class="carry-prompt" tabindex="-1">'+prompt(q)+'</h3>'+
        (q.kind === "classify" ? comparison(q) : solo() || done ? "" :
          splitActive() ? splitBoard(q,state.splitStep) : jumpActive() ? jumpModel(q) : model(q))+
        (done ? '<p class="ruler-result" role="status">できたね。 '+solution(q)+'</p>'+
          (mode === "practice" ? button("retry","あたらしい もんだいへ",{primary:true}) :
            button("next",state.results.length+1 === stage.rows.length ? "きろくを みる" : "つぎの もんだい",{primary:true})) :
          mode === "offer" ? form(q)+button("practice","れんしゅうする",{primary:true}) :
            state.phase === "trace" ? splitActive() || chooseJumpDirection(q) ? "" : button("check","たしかめる",{primary:true}) : form(q))+
        '<p id="time-status" class="carry-status" role="status">'+
        (mode === "offer" ? "べつの もんだいで れんしゅうしてから、じぶんで たしかめよう。" :
          state.issue && (!state.hint || solo()) ? notes[state.issue] : "")+'</p>'+
        (!done && !solo() ? '<button id="time-hint" type="button" class="quiet-button" aria-expanded="'+!!state.hint+'">'+
          (state.hint ? "ヒントを とじる" : "ヒント")+'</button>'+
          (state.hint ? '<div class="carry-help" id="time-help" tabindex="-1"><p>'+helpText(q)+'</p>'+
            (state.hint < 4 ? button("hint-more",state.hint === 3 ? "べつの れい" : "つぎの ヒント") : "")+'</div>' : "") : "");
    }
    panel.innerHTML = '<a class="back-link" href="#'+routeId+'">れんしゅうを えらぶ</a><h2 id="stage-title" tabindex="-1">'+stage.title+'</h2>'+body;
    if(gradeThree && q && !splitActive() && !jumpActive() && !solo() && state.phase!=="done" && !state.results.length && !state.recovery){
      SansuG3Examples.attach(panel.querySelector("#time-prompt"),SansuG3Examples.time(index,face),()=>{state.level=Math.max(1,state.level);save();});
    }
    panel.querySelectorAll(".ruler-fields input").forEach((input,i) => {
      input.value = state.values[i];
      input.closest("label").toggleAttribute("data-target",state.keys && i === state.field);
    });
    if (q) {
      guide(q);
      syncUndo();
    }
    if (focus) (panel.querySelector("#"+focus) || panel.querySelector("#time-prompt")).focus({preventScroll:focus !== "time-help"});
  }
  function syncUndo() {
    const undo = panel.querySelector("#time-undo");
    if (undo) undo.setAttribute("aria-disabled",String(!state.previous));
  }
  function recordChange() {
    state.previous = {position:state.position,grouped:state.grouped};
  }
  function moveTo(position,focus) {
    if (position === state.position) return;
    state.position = position;
    if (position < 60) state.grouped = false;
    state.issue = "";
    if (jumpActive()) {
      save();
      render(focus);
    } else refreshTrace();
  }
  function refreshTrace() {
    const q = row();
    const slider = panel.querySelector("#time-position");
    slider.value = state.position;
    slider.setAttribute("aria-valuetext",sliderText(q,state.position));
    panel.querySelector("#time-diagram").innerHTML = diagram(q);
    panel.querySelector("#time-status").textContent = "";
    panel.querySelector("#time-group")?.setAttribute("aria-pressed",String(state.grouped));
    if (state.hint) panel.querySelector("#time-help p").textContent = helpText(q);
    guide(q);
    syncUndo();
    save();
  }
  function report(issue) {
    if (solo() && !["blank","number","choose","unit"].includes(issue)) {
      SansuPractice.miss(state,issue);
    }
    state.wrong ||= !["blank","number","choose","unit"].includes(issue);
    state.issue = solo() ? (state.recovery?.mode === "offer" ? "retry" :
      ["blank","number","choose","unit"].includes(issue) ? issue : "retry") : issue;
    if (!solo()) {
      state.hint = 1;
      state.level = Math.max(state.level,1);
    }
    save();
    render(state.recovery?.mode === "offer" ? "time-practice" : solo() ? "time-check" : "time-help");
    say(state.recovery?.mode === "offer" ? panel.querySelector("#time-status").textContent : notes[state.issue]);
  }
  function judge() {
    const q = row();
    if (!q || state.phase === "done" || state.recovery?.mode === "offer") return;
    const tracing = state.phase === "trace";
    const issue = tracing ? operationIssue(q,state.position,state.grouped) :
      q.kind === "classify" ? !state.selection ? "choose" : state.selection !== expected(q) ? "pointSpan" : "" :
        numberIssue(q,state.values,state.period);
    if (issue) {
      const rewind = tracing && jumpActive() && movingBack(q);
      report(rewind && issue === "short" ? "backShort" : rewind && issue === "long" ? "backLong" : issue);
      return;
    }
    Object.assign(state,{phase:tracing ? "answer" : "done",hint:0,issue:""});
    save();
    render(tracing ? "time-prompt" : state.recovery?.mode === "practice" ? "time-retry" : "time-next");
    say(tracing ? spoken() : "できたね。 "+solution(q));
  }
  function edit(input) {
    state.values[Number(input.id.slice(-1))] = input.value;
    state.issue = "";
    panel.querySelector("#time-status").textContent = "";
    if (state.hint) panel.querySelector("#time-help p").textContent = helpText(row());
    save();
  }
  function digit(action) {
    const input = panel.querySelector("#time-value-"+state.field);
    const {selectionStart,selectionEnd} = input;
    const erase = action === "erase";
    const start = erase && selectionStart === selectionEnd ? Math.max(0,selectionStart-1) : selectionStart;
    const value = erase ? "" : action.slice(-1);
    input.value = (input.value.slice(0,start)+value+input.value.slice(selectionEnd)).slice(0,input.maxLength);
    input.setSelectionRange(start+value.length,start+value.length);
    edit(input);
  }
  function click(event) {
    const target = event.target.closest("button[id^=time-]");
    if (!target || target.type === "submit") return;
    const action = target.id.slice(5);
    let focus = target.id;
    if (action.startsWith("digit-") || action === "erase") { digit(action); return; }
    if ((action === "jump-left" || action === "jump-right") && chooseJumpDirection(row())) {
      if (action === "jump-right") { report("direction"); return; }
      Object.assign(state,{jumpPicked:true,issue:"",hint:0});
      save();
      render("time-prompt");
      return;
    }
    if (action.startsWith("advance-") && jumpActive() && state.phase === "trace") {
      const q = row();
      const delta = action === "advance-hour" ? nextHourJump(q) : Number(action.slice(8));
      const end = state.position+(movingBack(q) ? -delta : delta);
      if (Math.abs(end) <= jumpLimit) {
        recordChange();
        moveTo(end,focus);
      }
      return;
    }
    if (action.startsWith("stop-") && splitActive() && state.phase === "trace") {
      const current = row();
      const stops = data.splitStops(current);
      const stop = Number(action.slice(5));
      if (stop !== stops[state.splitStep]) {
        report(stop === current.offset ? "splitBoundary" : "splitOrder");
        return;
      }
      state.splitStep++;
      state.position = stop;
      state.issue = "";
      if (stop === current.offset) {
        state.phase = "answer";
        state.hint = 0;
        focus = "time-value-0";
      } else {
        // Focus the update rather than advancing focus to the correct choice.
        focus = "time-prompt";
      }
      save();
      render(focus);
      say(stop === current.offset ? "何分間か、数を 入れよう。" : clockTime(current.start+stop)+"に ついたよ。");
      return;
    }
    switch (action) {
      case "jump-demo":
        if (!jumpDemo()) return;
        if (jumpDemoStep() === 2) state.jumpDemoDone = true;
        else state.jumpDemoStep = jumpDemoStep()+1;
        state.level = Math.max(1,state.level);
        focus = state.jumpDemoDone ? "time-prompt" : "time-jump-demo";
        break;
      case "split-demo":
        if (!splitDemo()) return;
        if ((state.splitDemoStep || 0) === 2) state.splitDemoDone = true;
        else state.splitDemoStep = (state.splitDemoStep || 0)+1;
        state.level = Math.max(1,state.level);
        focus = state.splitDemoDone ? "time-prompt" : "time-split-demo";
        break;
      case "demo":
        if (!classifyDemo(row())) return;
        state.classifyDemo=(state.classifyDemo ?? 0)+1;
        focus="time-prompt";
        break;
      case "trace-demo":
        if (!traceExample(row())) return;
        state.traceExample=sampleStep()+1;
        focus="time-prompt";
        break;
      case "check": judge(); return;
      case "less":
      case "more":
      case "less-jump":
      case "more-jump": {
        const slider = panel.querySelector("#time-position");
        const count = action.endsWith("-jump") ? 10 : 1;
        if (action.startsWith("less")) slider.stepDown(count);
        else slider.stepUp(count);
        if (Number(slider.value) === state.position) return;
        recordChange();
        moveTo(Number(slider.value));
        return;
      }
      case "group":
        if (state.grouped) return;
        if (state.position < 60) { report(gradeThree ? "needGroup" : "needSixty"); return; }
        recordChange();
        state.grouped = true;
        state.issue = "";
        refreshTrace();
        return;
      case "undo":
        if (splitActive() && state.phase === "trace" && state.splitStep) {
          state.splitStep--;
          state.position = data.splitStops(row())[state.splitStep-1] || 0;
          state.issue = "";
          focus = "time-prompt";
          break;
        }
        if (!state.previous) return;
        Object.assign(state,state.previous,{previous:null,issue:""});
        if (jumpActive()) break;
        refreshTrace();
        return;
      case "am":
      case "pm":
        state.period = action === "am" ? "午前" : "午後";
        state.issue = "";
        break;
      case "point":
      case "span":
        state.selection = action;
        state.issue = "";
        break;
      case "keys": state.keys = !state.keys; break;
      case "hint":
        state.hint = state.hint ? 0 : 1;
        if (state.hint) focus = "time-help";
        break;
      case "hint-more": state.hint++; focus = "time-help"; break;
      case "practice":
      case "retry": {
        const recovery = SansuPractice.advance(state.recovery);
        state = {...fresh(state.results,state.keys),recovery,wrong:true};
        if (action === "practice") {
          state.phase = row().kind === "classify" ? "answer" : "trace";
          state.issue = recovery.issue;
          state.hint = state.level = 1;
        }
        focus = "time-prompt";
        break;
      }
      case "next":
        state = fresh([...state.results,{level:state.level,wrong:state.wrong,...SansuPractice.outcome(state.recovery)}],state.keys);
        focus = "time-prompt";
        break;
      case "restart": state = fresh([],state.keys); state.classifyDemo=2; focus = "time-prompt"; break;
      default: return;
    }
    state.level = Math.max(state.level,state.hint);
    save();
    render(focus);
    if (["demo","trace-demo","split-demo","jump-demo","next","restart","practice","retry"].includes(action)) {
      panel.querySelector("#time-prompt").scrollIntoView({block:"nearest"});
      say(spoken());
    }
  }
  function route(app,requested,speak,shouldFocus) {
    say = speak;
    stage = null;
    app.innerHTML = '<section class="lesson-panel carry-lesson ruler-lesson time-lesson '+routeId+'-lesson" aria-label="'+title+'"></section>';
    panel = app.firstElementChild;
    const saved = load();
    if (requested === undefined) {
      panel.innerHTML = '<a class="back-link" href="#home">もくじへ</a><h2 id="stage-title" tabindex="-1">'+title+'</h2>'+
        '<ul class="group-menu">'+stages.map((s,i) => '<li><a href="#'+routeId+'/'+(i+1)+'">'+s.title+'</a> <small>'+
          (saved[i]?.results.length || 0)+' / '+s.rows.length+'もん</small></li>').join("")+'</ul>'+
        (gradeThree ? '<details><summary>おさらい</summary><p><a href="#time">2年生の 時こくと 時間</a></p></details>' :
        '<details><summary>おさらい</summary><p><a href="#half">なんじ なんじはん</a></p>'+
        '<p><a href="#minutes">なんじ なんぷん</a></p><p><a href="#review/5">同じ 時の 中の あいだ</a></p></details>');
      if (shouldFocus) panel.querySelector("#stage-title").focus({preventScroll:true});
      return null;
    }
    index = Math.max(0,Math.min(stages.length-1,requested));
    stage = LessonRuns.order(stages[index]);
    state = saved[index] || fresh();
    panel.addEventListener("click",click);
    const onEdit = event => {
      const input = event.target;
      if (input.matches(".ruler-fields input") && !event.isComposing) edit(input);
    };
    panel.addEventListener("compositionend",onEdit);
    panel.addEventListener("input",event => {
      if (event.target.id === "time-position") {
        if (!dragging) recordChange();
        moveTo(Number(event.target.value));
      } else onEdit(event);
    });
    let dragging = false;
    panel.addEventListener("pointerdown",event => {
      if (event.target.id !== "time-position") return;
      dragging = true;
      recordChange();
      event.target.setPointerCapture(event.pointerId);
    });
    panel.addEventListener("lostpointercapture",() => { dragging = false; });
    panel.addEventListener("focusin",event => {
      if (!event.target.matches(".ruler-fields input")) return;
      state.field = Number(event.target.id.slice(-1));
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
}

const TimeLesson = createTimeLesson(TimeData,"time");
const TimeCalcLesson = createTimeLesson(TimeCalcData,"time-calc",{
  "boundary": "分だけを 引くと、時を またぐ ところが ぬけるよ。ちょうどの 時で 分けよう。",
  "exchange": "60の まとまりと、のこりを 合わせて 考えよう。",
  "decimal": "100で まとめる たんいと ちがうよ。時計の 一まわりを たしかめよう。",
  "needGroup": "まだ 60の まとまりが ないよ。針を 一まわり 動かそう。"
},{
  "elapsed": [
    "二つの 時こくの 点を 見よう。",
    "はじめの 点を 0分として、その先を 数えるよ。",
    "はじめから おわりへ、線を たどろう。",
    "5時16分から 5時34分までは、34分と16分の 差で 18分。"
  ],
  "later": [
    "「あと」と はじめの 時こくを 見よう。",
    "あとの 時こくへは、時間の 線を 右へ すすむよ。",
    "問題の 分だけ、右へ 動かそう。",
    "1時37分の 31分あと。23分で 2時、さらに 8分で 2時8分。"
  ],
  "earlier": [
    "「前」の もとに なる 時こくを 見よう。",
    "前の 時こくへは、時間の 線を 左へ もどるよ。",
    "問題の 分だけ、左へ 動かそう。",
    "6時12分の 19分前。12分で 6時、さらに 7分で 5時53分。"
  ],
  "across": [
    "二つの 点と、その あいだを 見よう。",
    "ちょうどの 時で 区切り、区間の 長さを 合わせよう。",
    "はじめの 点から、おわりの 点へ 動かそう。",
    "1時48分から 2時9分。2時までの 12分と、その先の 9分で 21分。"
  ],
  "noonElapsed": [
    "午前と 午後の 二つの 点を 見よう。",
    "午前11時の 次は、午後の はじめの 12時だよ。そこが 区切り。",
    "お昼の 12時を 通って、おわりの 点まで 動かそう。",
    "午前11時54分から 午後12時13分。6分と 13分で 19分。"
  ],
  "hours": [
    "時間と 分の どちらで 答えるか 見よう。",
    "分の 針が 一まわりで 60分。これが 1時間。",
    "60分ずつを 1時間に まとめよう。",
    "3時間8分は、60分を 三つと 8分で 188分。"
  ],
  "seconds": [
    "分と 秒の どちらで 答えるか 見よう。",
    "秒の 針が 一まわりで 60秒。これが 1分。",
    "60秒ずつを 1分に まとめよう。",
    "82秒は、60秒が 一つと 22秒だから、1分22秒。"
  ]
});
