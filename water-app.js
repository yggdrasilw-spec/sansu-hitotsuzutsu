"use strict";

const WaterLesson = (() => {
  const {title, stages, units, expected, initial, move, modelIssue, nextAction, numberIssue} = WaterData;
  const storage = "sansu-hitotsuzutsu-water-v1";
  const trial = "https://yggdrasilw-spec.github.io/shogakusansu-trial/?topic=";
  const notes = {
    blank:"□に 数を 入れよう。", number:"数字で 入れよう。", unit:"□の となりの たんいを 見よう。",
    measureLow:"水の 高さまで、まだ すきまが あるよ。", measureHigh:"水の 高さを こえているよ。",
    read:"0から 水の 高さまでの、1dLの 間を かぞえよう。",
    choose:"たんいを 一つ えらぼう。", scale:"同じ 数でも、たんいで かさが かわるよ。入れものの 大きさを 見よう。",
    finishMove:"まだ うつす 水が のこっているよ。", finishExchange:"□に 書く たんいに そろえよう。",
    needTen:"1Lに まとめるには、1dLが 10こ いるよ。", needOpen:"dLが たりないね。1Lを dLに わけよう。",
    moved:"この たんいは うつし おわったよ。", empty:"わけられる 水が ないよ。",
    normalize:"dLが 10こ あると、1Lに まとめられるよ。",
    convert:"たんいを かえた あとの 水を かぞえよう。",
    mlUnchanged:"はじめから あった mLだね。うつした 水も 入れた あとの 水位を 見よう。",
    mlRemainder:"うつした ぶんだね。はじめから あった mLも ふくめよう。",
    dlLeft:"1dLの ますに 水が のこっているよ。mLの ますに うつそう。",
    calculate:"Lと dL、それぞれの わくを もう一度 見よう。",
    retry:"もう一度 たしかめよう。",
  };
  const help = {
    measure:["水の 高さと、1dLの 目もりを 見くらべよう。","1目もりぶんで 1dL。0からの 間を かぞえよう。","ますの「＋ 1dL いれる」で、同じ 高さに 近づけよう。"],
    unit:["入れものは 手で もてる？ どのくらい 大きい？","mLは 少しの しずくから、dLは コップくらい、Lは 大きな 入れものに つかうよ。","スプーンより コップ、コップより なべの ほうが たくさん 入るよ。"],
    change:["□の となりに ある たんいを 見よう。","かさは そのまま。入れものの 大きさと 数が かわるよ。","点線の ボタンを おすと、同じ かさを べつの 入れものに うつせるよ。"],
    calc:["式の Lと dLを わけて 見よう。","同じ たんい どうしを あわせたり、ひいたり するよ。10dLと 1Lは 同じ かさ。","点線の ボタンから、水を 一つずつ うつそう。"],
  };
  const exchangeLabels = {pack:"10dLを 1Lに まとめる",openL:"1Lを 10dLに わける",openDl:"1dLを 100mLに わける",openMl:"1Lを 1000mLに わける"};
  const litreExchange = q => q.kind === "change" && ["pack","openL"].includes(q.exchange);
  let panel, index, stage, state, say, original;
  const practiceRows = q => {
    if (q?.kind === "change" && q.fields[0] === 2 && q.left[0]) return [
      {...q,left:[1,0,20],exchange:"openMl"},
      {...q,left:[2,0,470]},
    ];
    if (q?.kind !== "calc") return null;
    if (q.sign === "+") return [
      {...q,left:[1,8,0],right:[1,4,0],exchange:"pack",scene:"二つの ますの 水を あわせる。"},
      {...q,left:[2,7,0],right:[1,6,0],scene:"二つの バケツの 水を あわせる。"},
    ];
    return [
      {...q,left:[3,1,0],right:[1,4,0],exchange:"openL",scene:"じょうろから 水を くみ出す。"},
      {...q,left:[4,2,0],right:[1,8,0],scene:"バケツから 水を すくい出す。"},
    ];
  };
  const row = () => original ? practiceRows(stage.rows[original.results.length])[state.results.length] :
    stage?.rows[state.results.length];
  const solo = () => Boolean(row()?.independent || stage.solo && (!original || state.results.length > 0));
  const recoveryEligible = q => stage.solo && !original && practiceRows(q);
  const canPractice = q => recoveryEligible(q) && state.firstCheck?.issue;
  const correctable = issue => ["blank","number","unit","choose","compare"].includes(issue);
  const button = (id,label,attrs = "",cls = "quiet-button") => '<button type="button" id="water-'+id+'" class="'+cls+'"'+attrs+'>'+label+'</button>';
  const pressed = value => ' aria-pressed="'+value+'"';
  function load() {
    try { return JSON.parse(LessonRuns.storage.getItem(storage)) || {}; } catch { return {}; }
  }
  function save() {
    const snapshot = original ? {...original,practiceActive:true,practiceDraft:state} : state;
    try { LessonRuns.storage.setItem(storage,JSON.stringify({...load(),[index]:snapshot})); } catch {}
  }
  const fresh = (q,results = [],keys = false,guided = false) => ({
    results, keys, phase:(stage.solo || q?.independent) && !guided ? "answer" : "try", hint:guided ? 3 : 0, level:guided ? 3 : 0, issue:"",
    poured:0, choice:null, values:[], target:0, model:q?.left ? initial(q) : null, history:[],
  });
  const format = (amount, fields = units.map((_,i) => i).filter(i => amount[i])) =>
    fields.length ? fields.map(i => amount[i]+units[i]).join(" ") : "0mL";
  const ask = q => q.fields.length === 1 ? "何"+units[q.fields[0]]+"ですか。" : "何L 何dLですか。";
  function prompt(q) {
    if (state.phase === "done") return "できたね。";
    if (q.kind === "unit") return q.scene+" たんいを えらぼう。";
    if (state.phase === "answer") {
      if (q.kind === "measure") return "水の かさは "+ask(q);
      if (q.kind === "change") return format(q.left)+" は、"+ask(q);
      return (solo() ? q.scene+" " : "")+format(q.left,[0,1])+" "+q.sign+" "+format(q.right,[0,1])+"。"+ask(q);
    }
    if (q.kind === "measure") return "じぶんの ますを おそう。1dLずつ 入れて、水の 高さを そろえよう。";
    if (q.exchange === "openDl") return "1dLの ますを おして、mLの ますに 水を うつそう。";
    if (litreExchange(q)) {
      if (!modelIssue(q,state.model)) return "Lと dLに そろったね。たしかめよう。";
      return format(q.left)+" の 水を、"+
        (q.exchange === "openL" ? "1Lの ますを おして dLに わけよう。" : "10この ますを おして 1Lに まとめよう。");
    }
    if (q.kind === "change") return format(q.left)+" を "+q.fields.map(i => units[i]).join("と ")+"で あらわそう。";
    return q.scene+" "+(q.sign === "+" ? "水を うつそう。" : "使う ぶんを くみ出そう。");
  }
  // Separate examples reuse the same moves as the exercises.
  const modelDemos = [
    {left:[1,3,0], exchange:"openL", fields:[0,1], action:"exchange",
      intro:"1Lぶんを 1dLの ますに わけて みよう。", result:"1Lは 10この 1dLに。はじめの 3こは そのまま。"},
    {left:[2,1,0], right:[0,1,0], sign:"+", fields:[0,1], action:1,
      intro:"1dLを dLの ますに うつそう。", result:"dLが 1こ ふえたね。Lの ますは そのまま。"},
    {left:[0,12,0], exchange:"pack", fields:[0,1], action:"exchange",
      intro:"1dLを 10こ まとめよう。", result:"10こぶんは 1Lに。2この 1dLは そのまま。"},
  ];
  const demoSteps = [3,1,2,2,2];
  const showDemo = () => index<demoSteps.length && !state.results.length && state.phase==="try" &&
    !state.poured && state.choice===null && !state.hint && !state.level &&
    !state.history?.length && (state.demo ?? 0)<demoSteps[index];
  const demoText = () => index===0 ? ["ますを おして、1dL 入れて みよう。","1つぶん 入ったね。もう1つ 入れよう。","水の 高さが そろったね。2dLだよ。"][state.demo ?? 0] :
    index===1 ? "入れものの 大きさで、つかう たんいが かわるよ。" :
    modelDemos[index-2][state.demo ? "result" : "intro"];
  const showMlDemo = () => row()?.exchange === "openDl" && state.phase === "try" && !state.history?.length &&
    !state.level && (state.mlDemo ?? 0)<2;
  const mlDemoText = () => state.mlDemo ? "1dLを うつすと、100mL ふえたね。" :
    "1dLの ますを おして、もとから 水が 入った mLの ますに うつそう。";
  const spoken = () => !stage ? title : showDemo() ? demoText() : showMlDemo() ? mlDemoText() : row() ? prompt(row()) : "れんしゅう おしまい。";
  const guide = (action,focus) => action === focus ? ' data-guide' : '';

  function gauge(label, value, marked = false, control = null) {
    const description = "0から 1dLずつの めもり。"+
      (label === "じぶんの ます" ? value+"dL" : Array.from({length:10},(_,i) => i < value ? "水" : "空き").join("、"));
    const face = '<span class="water-meter"><span class="water-scale">'+
      Array.from({length:10},(_,i) => '<i'+(i < value ? ' class="water-filled"' : '')+
        (marked && i === value-1 ? ' data-end' : '')+'></i>').join("")+
      '</span><span class="water-ends"><span>0</span><span>5</span><span>10dL</span></span></span>';
    return '<div class="water-gauge"><span>'+label+'</span>'+
      (control ? button(control.id,face+'<span class="water-pour-label">＋ 1dL いれる</span>',
        ' aria-label="じぶんの ますは '+value+'dL。1dL いれる"'+control.attrs,"quiet-button water-meter-button") :
        '<div role="img" aria-label="'+description+'">'+face+'</div>')+'</div>';
  }
  function measure(q, action) {
    if (q.independent) return '<div class="water-gauges water-gauge-single">'+gauge("はかる 水",q.amount,true)+'</div>';
    const control = state.phase === "try" ? {id:"pour",
      attrs:guide("pour",action)+(state.poured === 10 ? " disabled" : "")} : null;
    return '<div class="water-gauges">'+gauge("はかる 水",q.amount,true)+gauge("じぶんの ます",state.poured,true,control)+'</div>'+
      (state.phase === "try" ? '<div class="water-actions">'+
        button("unpour","1dL もどす",guide("unpour",action)+(state.poured === 0 ? " disabled" : ""))+"</div>" : "");
  }
  function mlCylinder(value) {
    const y = volume=>137-volume*.3;
    const ticks = Array.from({length:41},(_,i)=>{
      const height=y(i*10);
      return '<path d="M37 '+height+'h'+(i%10 ? 5 : 11)+'"/>'+
        (i%10 ? "" : '<text x="51" y="'+(height+3)+'">'+i*10+'</text>');
    }).join("");
    return '<svg class="water-ml-cylinder" viewBox="0 0 90 151" role="img" aria-label="mLの ます。水位 '+value+'mL">'+
      '<path class="water-ml-outline" d="M5 17v120h32V17"/><rect class="water-ml-level" x="6" y="'+y(value)+'" width="30" height="'+(value*.3)+'"/>'+
      '<g class="water-ml-ticks">'+ticks+'</g><text x="50" y="10">mL</text></svg>';
  }
  function mlTransfer(tank, control = null) {
    const [ ,dl,ml] = tank;
    const cups = '<span class="water-ml-cups" aria-hidden="true">'+
      '<span class="water-piece cup"></span>'.repeat(dl)+(dl ? "" : "から")+'</span>';
    return '<div class="water-transfer"><div><span>1dLの ます</span>'+
      (control ? button(control.id,cups+'<span>1つ うつす</span>',
        ' aria-label="のこり '+dl+'こ。1dLの ますから 水を 1つ うつす"'+control.attrs,"quiet-button water-dl-transfer") :
        cups+'<span class="visually-hidden">'+dl+'こ</span>')+
      '</div><div><span>mLの ます</span>'+mlCylinder(ml)+'</div></div>';
  }
  function tray(title, values, fields, showBundles = false) {
    return '<section class="water-tray"><h4>'+title+'</h4>'+fields.map(i => {
      const n = values[i];
      // mL amounts on the model are multiples of 10. Each rectangular cell holds 10 mL.
      const bundles = i === 2 && showBundles ? Math.floor(n/100) : 0;
      const cells = i === 2 ? (n-bundles*100)/10 : n;
      const shape = ["bottle","cup","drop"][i];
      return '<div class="water-tray-row"><strong>'+units[i]+'</strong><div class="water-pieces" aria-hidden="true">'+
        '<span class="water-piece ml-bundle">100mL</span>'.repeat(bundles)+
        Array.from({length:cells},() => '<span class="water-piece '+shape+'"></span>').join("")+
        '</div><span class="visually-hidden">'+n+units[i]+'</span></div>';
    }).join("")+'</section>';
  }
  function litreTray(title, amount, control = null) {
    const [litres, dl] = amount;
    const open = control?.exchange === "openL", pack = control?.exchange === "pack";
    const pieces = (shape,count) => '<span class="water-litres-pieces" aria-hidden="true">'+
      ('<span class="water-piece '+shape+'"></span>').repeat(count)+(count ? "" : "なし")+'</span>';
    const transform = (shape,count,caption) => button(control.id,pieces(shape,count)+'<span>'+caption+'</span>',
      control.attrs,"quiet-button water-litres-exchange");
    const bottle = open ? transform("bottle",litres,"1Lを 10dLに わける") : pieces("bottle",litres);
    const tens = Math.floor(dl/10);
    const group = '<div class="water-tencups">'+pieces("cup",10)+'<span>10dL</span></div>';
    const first = pack ? transform("cup",Math.min(dl,10),"10dLを 1Lに まとめる") : "";
    const remainder = dl-10*tens;
    return '<section class="water-tray water-litre-exchange"><h4>'+title+'</h4>'+
      '<div class="water-tray-row"><strong>L</strong><div>'+bottle+'</div><span class="visually-hidden">'+litres+'L</span></div>'+
      '<div class="water-tray-row"><strong>dL</strong><div class="water-dl-groups">'+
      first+group.repeat(pack ? Math.max(0,tens-1) : tens)+
      (!pack && !tens || tens && remainder ? pieces("cup",remainder) : "")+
      '</div><span class="visually-hidden">'+dl+'dL</span></div></section>';
  }
  function modelView(q, action) {
    const {tank,pending} = state.model;
    if (q.exchange === "openDl") {
      const active = state.phase === "try";
      return mlTransfer(tank,active ? {id:"exchange",attrs:guide("exchange",action)+(tank[1] ? "" : " disabled")} : null)+
        (active ? button("undo","1dL もどす",state.history.length ? "" : " disabled") : "");
    }
    if (litreExchange(q)) {
      const active = state.phase === "try";
      return litreTray("同じ かさの 水",tank,active ? {id:"exchange",exchange:q.exchange,attrs:guide("exchange",action)} : null)+
        (active ? button("undo","ひとつ もどす",state.history.length ? "" : " disabled") : "");
    }
    const fields = q.kind === "calc" ? [0,1] : [0,1,2].filter(i => q.left[i] || q.fields.includes(i));
    const current = tray(q.kind === "change" ? "同じ かさの 水" : q.sign === "+" ? "あわせる ます" : "のこりの 水",tank,fields,q.exchange === "openMl");
    if (state.phase !== "try") return current;
    const other = q.kind === "calc" ? tray(q.sign === "+" ? "まだ うつして いない 水" : "あと くみ出す ぶん",pending,fields) : "";
    const actions = q.kind === "calc" ? fields.map(i => button("move-"+i,"1"+units[i]+(q.sign === "+" ? " うつす" : " くみ出す"),
      guide("move-"+i,action)+(pending[i] ? "" : " disabled"))).join("") : "";
    return (q.kind === "calc" ? '<p class="water-equation">'+format(q.left,[0,1])+" "+q.sign+" "+format(q.right,[0,1])+'</p>' : "")+
      current+other+'<div class="water-actions">'+actions+
      (q.exchange ? button("exchange",exchangeLabels[q.exchange],guide("exchange",action)) : "")+
      button("undo","ひとつ もどす",state.history.length ? "" : " disabled")+'</div>';
  }
  function unitExamples() {
    const pairs = [["drop","目薬","8mL"],["cup","ジュースの パック","3dL"],["bottle","大きな ボトル","2L"]];
    return '<ul class="water-unit-examples">'+pairs.map(([shape,label,value])=>
      '<li><span class="water-piece '+shape+'" aria-hidden="true"></span><span>'+label+'</span><strong>'+value+'</strong></li>').join("")+'</ul>';
  }
  function demo() {
    const progress=state.demo ?? 0;
    let display, action="れんしゅうへ";
    if (index===0) {
      display='<div class="water-gauges">'+gauge("はかる 水",2,true)+
        gauge("じぶんの ます",progress,true,progress<2 ? {id:"demo",attrs:""} : null)+'</div>';
      if (progress<2) action="";
    } else if (index===1) display=unitExamples();
    else {
      const sample=modelDemos[index-2];
      const after=move(sample,initial(sample),sample.action).tank;
      const extra=sample.right ? tray("うつす 水",sample.right,[1]) : "";
      if (index===2) {
        display='<div class="water-model-demo">'+(progress ?
          litreTray("はじめの 水",sample.left)+litreTray("うつした あとの 水",after) :
          litreTray("はじめの 水",sample.left,{id:"demo",exchange:"openL",attrs:""}))+'</div>';
        if (!progress) action="";
      } else {
        display='<div class="water-model-demo">'+tray("はじめの 水",sample.left,sample.fields)+
          (progress ? tray("うつした あとの 水",after,sample.fields) : extra)+'</div>';
        if (!progress) action=sample.exchange ? exchangeLabels[sample.exchange] : "1dL うつす";
      }
    }
    return '<small>べつの お手本</small><h3 id="water-prompt" class="carry-prompt" tabindex="-1"'+
      (index===0 && progress<2 || index===2 && !progress ? " data-action-cue" : "")+'>'+demoText()+'</h3>'+
      display+(action ? button("demo",action,"","primary") : "");
  }
  function example(q) {
    if (q.kind === "measure") return gauge("べつの れい。2dL",2);
    if (q.kind === "unit") return unitExamples();
    if (q.kind === "calc" && !q.exchange) {
      const adding = q.sign === "+";
      return tray("はじめの ます",[1,2,0],[0,1])+
        '<p>1dLを '+(adding ? '足す。' : 'ひく。')+' Lは そのまま。</p>'+
        tray("うつした あとの ます",[1,adding ? 3 : 1,0],[0,1]);
    }
    if (q.exchange === "openMl") return tray("1Lと 同じ かさ",[0,0,1000],[2],true)+
      '<p>100mLが 10こで 1000mL。1Lと 同じ かさ。</p>';
    if (q.exchange === "openDl") return mlTransfer([0,0,100])+'<p>1dL = 100mL</p>';
    return tray("10この 1dL",[0,10,0],[1])+'<p>10dL = 1L</p>'+tray("一つの 1L",[1,0,0],[0]);
  }
  const answerHelp = "□の となりの たんいの ますを 見て、一つずつ かぞえよう。";
  function hints(q) {
    const n = state.hint;
    if (!n) return "";
    const lines = help[q.kind];
    const message = n === 4 ? "べつの れいで 見よう。" : n === 1 && state.issue ? notes[state.issue] :
      state.phase === "answer" && n >= 2 ? answerHelp : lines[n-1];
    return '<div class="carry-help" id="water-help" tabindex="-1"><p>'+message+'</p>'+
      (n === 4 ? example(q) : button("more",n === 3 ? "べつの れい" : "つぎの ヒント"))+'</div>';
  }
  function form(q,action) {
    return '<form class="carry-answer"><div class="water-fields">'+q.fields.map((i,j) =>
      '<label><span class="visually-hidden">'+units[i]+'の 数</span>'+
      '<input type="text" id="water-value-'+j+'" inputmode="numeric" maxlength="12" autocomplete="off"'+
      guide("value-0",j ? "" : action)+'><span aria-hidden="true">'+units[i]+'</span></label>').join("")+'</div>'+
      button("keys",state.keys ? "すうじボタンを とじる" : "すうじボタン",' aria-expanded="'+state.keys+'"')+
      (state.keys ? '<div class="carry-keys" role="group" aria-label="すうじボタン">'+
        [1,2,3,4,5,6,7,8,9,0].map(n => button("digit-"+n,n)).join("")+button("erase","けす")+'</div>' : "")+
      '<button type="submit" id="water-check" class="primary">たしかめる</button></form>';
  }
  function guidance(q) {
    if (state.hint !== 3) return "";
    if (state.phase === "answer") return "value-0";
    if (q.kind === "measure") return state.poured < q.amount ? "pour" : state.poured > q.amount ? "unpour" : "check";
    return q.kind === "unit" ? "" : nextAction(q,state.model);
  }
  function render(focus) {
    const q = row();
    let body;
    if (!q) {
      const results = state.results.flat();
      const freshChecks = (state.checks || []).filter(check => check?.independent).length;
      const practiceSummary = freshChecks ? '<p>べつの 問題で はじめの こたえで できたのは '+freshChecks+'問。</p>' : "";
      body = '<h3 id="water-prompt" tabindex="-1">れんしゅう おしまい</h3><p>じぶんで できた ところ '+
        results.filter(n => n === 0).length+' / '+results.length+'</p><p>ヒントや やりなおし '+
        results.filter(n => n > 0).length+'</p>'+practiceSummary+button("restart","はじめから");
    } else if (showDemo()) body=demo();
    else if (showMlDemo()) {
      body='<small>べつの お手本</small><h3 id="water-prompt" class="carry-prompt" tabindex="-1" data-action-cue>'+mlDemoText()+'</h3>'+
        (state.mlDemo ? mlTransfer([0,0,120])+button("ml-demo","れんしゅうへ","","primary") :
          mlTransfer([0,1,20],{id:"ml-demo",attrs:""}));
    }
    else {
      const action = guidance(q);
      const done = state.phase === "done";
      const choices = '<div class="water-actions" role="group" aria-label="たんいを えらぶ">'+units.map((u,i) =>
        button("unit-"+i,u,' data-answer-kind="choice"'+pressed(state.choice === i)+(done ? " disabled" : ""))).join("")+'</div>';
      const board = q.kind === "measure" ? measure(q,action) : q.mlReading ? mlTransfer(q.left) : solo() ? "" :
        q.kind === "unit" ? choices : modelView(q,action);
      const result = q.kind === "unit" ? q.scene.replace(" くらい。",units[q.unit]+" くらい。") :
        q.fields.map((i,j) => expected(q)[j]+units[i]).join(" ");
      const controls = done ? '<p class="water-result">'+result+'</p>'+
        (original ? (solo() ? "" : button("retry","あたらしい もんだいへ","","primary")) :
          button("next",state.results.length+1 === stage.rows.length ? "きろくを みる" : "つぎの もんだい","","primary")) :
        state.phase === "answer" ? form(q,action) : button("check","たしかめる",guide("check",action),"primary");
      body = '<small class="carry-progress">'+(state.results.length+1)+' / '+(original ? 2 : stage.rows.length)+' もん</small>'+
        (original ? '<p>'+(solo() ? "あたらしい もんだいを じぶんで" : "べつの もんだいで れんしゅう")+'</p>' : "")+
        '<h3 id="water-prompt" class="carry-prompt" tabindex="-1"'+
        ((q.kind === "measure" || q.exchange === "openDl" || litreExchange(q)) && state.phase === "try" ? " data-action-cue" : "")+'>'+prompt(q)+'</h3>'+board+controls+
        '<p id="water-status" class="carry-status" role="status">'+(notes[state.issue] || "")+'</p>'+
        (!done && !solo() ? button("hint",state.hint ? "ヒントを とじる" : "ヒント",' aria-expanded="'+!!state.hint+'"')+hints(q) : "");
    }
    const extra = original ? button("return","もとの もんだいに もどる") :
      canPractice(q) && state.phase !== "done" ? button("practice",state.practiceDraft ?
        "べつの れんしゅうを ひらく" : "べつの もんだいで れんしゅう") : "";
    panel.innerHTML = '<a class="back-link" href="#water">れんしゅうを えらぶ</a><h2 id="stage-title" tabindex="-1">'+stage.title+'</h2>'+body+extra;
    panel.querySelectorAll("input").forEach((input,i) => {
      input.value = state.values[i] || "";
      input.closest("label").toggleAttribute("data-target",state.keys && i === state.target);
    });
    if (focus) {
      const target = panel.querySelector("#"+focus);
      const element = target && !target.disabled ? target : panel.querySelector("#water-prompt");
      element.focus({preventScroll:true});
      if (focus !== "stage-title") element.scrollIntoView({block:"nearest"});
    }
  }
  function report(issue) {
    const empty = ["blank","number","choose"].includes(issue);
    state.issue = solo() && !empty ? "retry" : issue;
    if (!empty) state.level = Math.max(1,state.level);
    panel.querySelector("#water-status").textContent = notes[state.issue];
    if (state.hint === 1) panel.querySelector("#water-help p").textContent = notes[state.issue];
    save();
    if (canPractice(row()) && !panel.querySelector("#water-practice")) render("water-practice");
    say(notes[state.issue]);
  }
  function judge() {
    const q = row();
    if (!q || state.phase === "done") return;
    let issue;
    if (state.phase === "answer") issue = numberIssue(q,state.values);
    else if (q.kind === "unit") issue = state.choice === null ? "choose" : state.choice !== q.unit ? "scale" : "";
    else if (q.kind === "measure") issue = state.poured < q.amount ? "measureLow" : state.poured > q.amount ? "measureHigh" : "";
    else if (q.exchange === "openDl" && state.model.tank[1]) issue = "dlLeft";
    else issue = modelIssue(q,state.model);
    if (!correctable(issue)) {
      if (recoveryEligible(q)) state.firstCheck ??= {values:[...state.values],issue};
      else if (original && solo()) state.independentFirst ??= {values:[...state.values],issue};
    }
    if (issue) { report(issue); return; }
    const levels = [...state.levels || [],state.level];
    const done = state.phase === "answer" || q.kind === "unit";
    Object.assign(state,{levels, phase:done ? "done" : "answer", hint:0, level:0, issue:""});
    save();
    render(done ? (original ? (solo() ? "water-return" : "water-retry") : "water-next") : "water-prompt");
    say(spoken());
  }
  function edit(input,i) {
    state.values[i] = input.value;
    state.issue = "";
    panel.querySelector("#water-status").textContent = "";
    save();
  }
  function keypad(action) {
    const input = panel.querySelector("#water-value-"+state.target);
    const {selectionStart,selectionEnd} = input;
    const start = action === "erase" && selectionStart === selectionEnd ? Math.max(0,selectionStart-1) : selectionStart;
    const digit = action === "erase" ? "" : action.slice(6);
    input.value = (input.value.slice(0,start)+digit+input.value.slice(selectionEnd)).slice(0,input.maxLength);
    input.setSelectionRange(start+digit.length,start+digit.length);
    edit(input,state.target);
  }
  function click(event) {
    const control = event.target.closest("button");
    if (!control || control.type === "submit") return;
    const action = control.id.slice(6);
    let focus = control.id;
    if (action.startsWith("digit-") || action === "erase") { keypad(action); return; }
    if (action.startsWith("unit-")) state.choice = Number(action.slice(5));
    else if (action.startsWith("move-") || action === "exchange") {
      const result = move(row(),state.model,action === "exchange" ? action : Number(action.slice(5)));
      if (result.issue) { report(result.issue); return; }
      state.history.push(state.model);
      state.model = result;
      if (action.startsWith("move-") && !result.pending[Number(action.slice(5))]) {
        const next = nextAction(row(),result);
        focus = "water-"+next;
      }
    } else {
      switch (action) {
        case "ml-demo":
          if (!showMlDemo()) return;
          state.mlDemo=(state.mlDemo ?? 0)+1;
          focus="water-prompt";
          break;
        case "demo":
          if (!showDemo()) return;
          state.demo=(state.demo ?? 0)+1;
          focus="water-prompt";
          break;
        case "check": judge(); return;
        case "practice": {
          const {practiceDraft,...saved} = state;
          original = saved;
          state = practiceDraft || fresh(practiceRows(stage.rows[original.results.length])[0],[],saved.keys,true);
          focus = "water-prompt";
          break;
        }
        case "retry":
          state = fresh(practiceRows(stage.rows[original.results.length])[1],[state.levels],state.keys);
          focus = "water-prompt";
          break;
        case "return":
          state = {...original,practiceActive:false,practiceDraft:state};
          original = null;
          focus = "water-prompt";
          break;
        case "pour": state.poured++; if (state.poured === 10) focus = "water-check"; break;
        case "unpour": state.poured--; if (!state.poured) focus = "water-pour"; break;
        case "undo": state.model = state.history.pop(); break;
        case "keys": state.keys = !state.keys; break;
        case "hint":
          state.hint = state.hint ? 0 : 1;
          if (state.hint) focus = "water-help";
          break;
        case "more": state.hint++; focus = "water-help"; break;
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
          focus = "water-prompt";
          break;
        }
        case "restart": state = fresh(stage.rows[0],[],state.keys); state.demo=3; focus = "water-prompt"; break;
        default: return;
      }
    }
    if (!["hint","more","keys"].includes(action)) state.issue = "";
    state.level = Math.max(state.level,state.hint);
    save();
    render(focus);
    if (["demo","ml-demo","next","restart","practice","retry","return"].includes(action)) say(spoken());
  }
  function route(app, requested, speak, shouldFocus) {
    say = speak;
    const saved = load();
    stage = null;
    original = null;
    app.innerHTML = '<section class="lesson-panel carry-lesson water-lesson" aria-label="'+title+'"></section>';
    panel = app.firstElementChild;
    if (requested === undefined) {
      panel.innerHTML = '<a class="back-link" href="#home">もくじへ</a><h2 id="stage-title" tabindex="-1">'+title+'</h2>'+
        '<ul class="group-menu">'+stages.map((s,i) => '<li><a href="#water/'+(i+1)+'">'+s.title+'</a> <small>'+
          (saved[i]?.results.length || 0)+' / '+s.rows.length+'もん</small></li>').join("")+'</ul>'+
        '<details><summary>おさらい・もっと れんしゅう</summary><p><a class="back-link" href="#capacity">'+
        'どちらが おおい（1年生）</a></p>'+
        [["dl","Lと dLの かんけい"],["ml","mLに そろえる"],["add","水のかさの たし算"],["sub","水のかさの ひき算"]].map(([id,label]) =>
          '<p><a class="back-link" href="'+trial+'s2-capacity-'+id+'">'+label+'（さんすうステップ）</a></p>').join("")+'</details>';
      if (shouldFocus) panel.querySelector("#stage-title").focus({preventScroll:true});
      return null;
    }
    index = Math.max(0,Math.min(stages.length-1,requested));
    stage = LessonRuns.order(stages[index]);
    state = saved[index] || fresh(stage.rows[0]);
    if (row()?.independent && state.phase === "try") state.phase = "answer";
    if (row()?.exchange === "openDl" && state.mlDemo === undefined && state.history?.length) state.mlDemo = 2;
    if (stage.solo && state.practiceActive && state.practiceDraft && practiceRows(stage.rows[state.results.length])) {
      const {practiceDraft,...resume} = state;
      original = resume;
      state = practiceDraft;
    }
    panel.addEventListener("click",click);
    const onInput = event => {
      if (event.target.matches("input") && !event.isComposing) edit(event.target,Number(event.target.id.slice(-1)));
    };
    panel.addEventListener("input",onInput);
    panel.addEventListener("compositionend",onInput);
    panel.addEventListener("focusin",event => {
      if (!event.target.matches("input")) return;
      state.target = Number(event.target.id.slice(-1));
      panel.querySelector(".water-fields [data-target]")?.removeAttribute("data-target");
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
