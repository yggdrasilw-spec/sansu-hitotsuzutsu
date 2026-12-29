"use strict";

const WeightLesson = (() => {
  const {title,stages,choices,dialKind,numeric,mixed,readAnswer,error} = WeightData;
  const key = "sansu-hitotsuzutsu-weight-v1";
  const names = ["ア","イ","ウ"];
  const errors = {
    blank:"答えを 入れてから たしかめよう。",
    format:"数字と 単位の 書き方を たしかめよう。",
    load:"二つの 品物を 皿に のせよう。",
    estimateRange:"手に 持った とき、分かっている 重さの 物と くらべよう。",
    chooseScale:"品物を のせられる 最大の 重さと、目盛りの 細かさを たしかめよう。",
    move:"針を 動かしてから たしかめよう。",
    balance:"てんびんで 下がった 皿の 品物が 重いよ。同じ 高さなら 同じ 重さだよ。",
    estimate:"手に 持った ときの 重さを 思いうかべよう。1kgは 1gの 1000こ分だよ。",
    ticks:"線と 線の あいだが 一目盛り。線の 本数と くらべてみよう。",
    labelGap:"その 数は、数字が 書かれた 二つの 線の あいだ 全体の 重さだよ。",
    labelValue:"その 数は、太い 線の 重さだよ。大きい 数から 小さい 数を ひいて、あいだの 重さを 見よう。",
    interval:"数字の 差を、同じ 大きさの 何こ分に 分けるかな。",
    origin:"数字が 書かれた 線から 進んだ ぶんを、その 線の 重さに 足そう。",
    labelOnly:"近くの 数字は 読めたね。そこから 針までの 分を 足そう。",
    needle:"針の 先が さす 線まで、いくつ分 進むか たどろう。",
    short:"目あての 重さまで、もう少し 右回りに 進もう。",
    past:"目あての 重さを 通りすぎたよ。針を もどそう。",
    missingKg:"kgの まとまりも 合わせよう。",
    missingGrams:"gの ばらも 合わせよう。",
    regroup:"gが 1000以上だね。1000gを 1kgに まとめよう。",
    convert:"kgを gに 入れかえてから、もとの gと 合わせよう。",
    mixed:"1000gずつ まとめて、のこった gも 書こう。",
    add:"kgどうし、gどうしを 合わせよう。",
    relation:"単位を 見て、何こ 集めるか、何こに 分けるかを たしかめよう。",
    traceFirst:"目盛りの あいだを 先に たどろう。",
    retry:"答えを もう一度 たしかめよう。",
  };
  const hints = {
    relation:["もとの 単位と、答えの 単位を 見くらべよう。",
      "キロは もとの 単位を 1000こ 集めた 大きさ。ミリは もとの 単位を 1000こに 分けた 一つ分。",
      "1tは 1000kg。kgから tに 直すときは、1000kgの まとまりを 数えよう。",
      "別の 例。5tは 1000kgが 5こで 5000kg。"],
    balance:["てんびんの 二つの 皿の 高さを 見よう。","二つを のせて、皿と 横の 点線の 高さを くらべよう。",
      "片方の 皿が 下がれば、その 皿の 品物が 重いよ。横に そろえば 同じ 重さだよ。","別の 例。右の 皿が 下がったら、右の 品物が 重いね。"],
    estimate:["どれくらい 手に 重さを 感じるか 思いうかべよう。","1Lの 水は およそ 1kg。小さな 紙の かけらなら 1gより かるいよ。",
      "数が 同じなら、gより kgの 方が 重いよ。単位から くらべよう。","別の 例。米が 入った 小さな ふくろは、1gより 1kgに 近いね。"],
    interval:["数字の ある となり合う 二つの 線を 見よう。","二つの 数字の あいだを なぞろう。線と 線の あいだを 一つずつ 数えるよ。",
      "二つの 数字の 差を、数えた 区間の 数で わろう。","別の 例。0gから 120gまで 4区間なら、120 ÷ 4で 一目盛りは 30g。"],
    read:["針の 先と、その 手前に ある 数字を 見よう。","数字から 針までを なぞって、何目盛り 進むか 数えよう。",
      "手前の 数字に、一目盛りの 重さ × 進んだ 区間の 数を 足そう。","別の 例。一目盛りが 40gで、160gから 2区間 進んだら、160gと 80gで 240g。"],
    set:["目あての 数に 近くて 小さい 数字を 見つけよう。","一目盛りずつ 針を 進めよう。進んだ 線を たどれるよ。",
      "目あての 数と 手前の 数字の 差は、一目盛りの 何こ分かな。","別の 例。一目盛りが 40gの はかりで 120gを 表すには、0から 3区間 進めるよ。"],
    convert:["kgの まとまりと、gの ばらを 見よう。","1kgを 1000gに 替えてみよう。重さは 同じだよ。",
      "kgの 数だけ 1000gが あるよ。もとの gも そのまま 足そう。","別の 例。1kg75gは、1000gと 75gで 1075g。"],
    mixed:["1000gの まとまりを 見つけよう。","1000gを 一つずつ 1kgに 替えよう。のこった gは そのまま。",
      "答えは □kg □g。gの 欄は 1000より 小さく なるよ。","別の 例。1850gは、1000gが 一つと 850gで、1kg850g。"],
    add:["kgどうし、gどうしを 見よう。","二つを 同じ 単位ごとに 集めて、1000gあったら 1kgに 替えよう。",
      "gが 1000になったら kgに 1を 足すよ。のこりが 0gの ことも あるね。","別の 例。1kg850gと 650gを 合わせると 1kg1500g。1000gを 替えると 2kg500g。"],
  };
  const exampleDial = {kind:"read",step:40,mark:6,count:12};
  const intervalExample = {kind:"interval",step:30,count:12,intervalStart:4};
  const fresh = (results = [], keyboard = false) => ({
    results, keyboard, text:"", answer:null, issue:"", hint:0, level:0, done:false,
    loaded:0, mark:0, moved:false, trace:null, traded:0, joined:false, retried:false,
    ...(stage?.intervalPractice ? {intervalPractice:true} : {}),
  });
  let panel, stage, index, state, say, gesture, original;
  const practiceRows = p => {
    if (p?.plan) return null;
    if (p?.kind === "interval") return [
      {...p,step:10,correct:10},{...p,step:35,correct:35},
    ];
    if (p?.kind === "read") return [
      {...p,step:20,mark:6,correct:120},{...p,step:25,mark:14,correct:350},
    ];
    return null;
  };
  const row = () => original ? practiceRows(stage.rows[original.results.length])[state.results.length] :
    stage?.rows[state.results.length];
  const solo = () => stage.solo && (!original || state.results.length > 0);
  const eligible = p => stage.solo && !original && Boolean(practiceRows(p));
  const span = p => p.kind === "interval" ? [p.intervalStart || 0,(p.intervalStart || 0)+4] : [Math.floor(p.mark/4)*4,p.mark];
  const intervalTask = () => stage.intervalPractice && state.intervalPractice;
  const guidedInterval = () => intervalTask() && state.results.length < 2;
  const showIntervalStrip = () => intervalTask() && (guidedInterval() || state.hint >= 2);
  const hasTrace = p => {
    const [start,end] = span(p);
    return state.trace && Math.min(...state.trace) === start && Math.max(...state.trace) === end;
  };
  const load = () => {
    try { return JSON.parse(LessonRuns.storage.getItem(key)) || {}; } catch { return {}; }
  };
  const save = () => {
    const snapshot = original ? {...original,practiceOpen:true,practiceDraft:state} : state;
    try { LessonRuns.storage.setItem(key,JSON.stringify({...load(),[index]:snapshot})); } catch {}
  };
  const button = (id,label,attrs="",cls="quiet-button") =>
    '<button type="button" class="'+cls+'" id="weight-'+id+'"'+attrs+'>'+label+'</button>';
  const pressed = value => ' aria-pressed="'+value+'"';
  const disabled = value => value ? " disabled" : "";
  const line = ([a,b],[c,d],cls="") => '<line class="'+cls+'" x1="'+a+'" y1="'+b+'" x2="'+c+'" y2="'+d+'"/>';
  const textAt = ([x,y],label,cls="") => '<text class="'+cls+'" x="'+x+'" y="'+y+'">'+label+'</text>';
  const point = (i,count,r) => {
    const angle = (150+i*240/count)*Math.PI/180;
    return [160+r*Math.cos(angle),124+r*Math.sin(angle)];
  };
  const setup = p => p?.plan ? state.setup??0 : 3;
  const prompt = p => {
    const phase=setup(p);
    if (phase===0) return p.plan.item+"の 重さは どれくらい？";
    if (phase===1) return "その 重さを はかれる、いちばん 目盛りの 細かい はかりは？";
    if (phase===2) return "針が 0を さしているね。"+p.plan.item+"を のせよう。";
    switch (p.kind) {
      case "balance": return p.left+"と "+p.right+"。どちらが 重いかな。";
      case "estimate": return p.item+"の 重さに いちばん 近いのは どれかな。";
      case "relation": return p.context+" "+p.prompt;
      case "interval": return guidedInterval() ?
        span(p).map(n=>n*p.step+"g").join("と ")+ "の 間を たどろう。一目盛りは 何gかな。" :
        "はかりの 一目盛りは 何gかな。";
      case "read": return "針が さしているのは 何gかな。";
      case "set": return "針を 動かして "+p.correct+"gを 表そう。";
      case "convert": return p.kg+"kg"+(p.grams ? " "+p.grams+"g" : "")+"は 何gかな。";
      case "mixed": return p.correct+"gは 何kg 何gかな。";
      default: {
        const [a,b,c,d] = p.values;
        return a+"kg "+b+"gと "+c+"kg "+d+"g。合わせて 何kg 何gかな。";
      }
    }
  };
  const instructions = {
    balance:"品物を 皿に 動かそう。ボタンでも のせられるよ。",
    interval:"数字から 数字までの あいだを なぞろう。下の ボタンでも たどれるよ。",
    read:"手前の 数字から 針までを たどろう。下の ボタンでも たどれるよ。",
    set:"針を 目盛りに そって 動かそう。下の ボタンでも 動かせるよ。",
    convert:"kgの まとまりを おして、gに 入れかえよう。",
    mixed:"1000gを おして、kgの まとまりに 入れかえよう。",
    add:"重さを 合わせて、1000gの まとまりが できるか 見よう。",
  };
  const spoken = () => !stage ? title : !row() ? "れんしゅう おしまい。" :
    state.done ? "できたね。" : prompt(row());

  function arc(p,a,b,r,cls) {
    const start = point(a,p.count,r);
    const end = point(b,p.count,r);
    return '<path class="'+cls+'" d="M '+start.join(" ")+' A '+r+' '+r+' 0 '+(b-a>p.count*0.75?1:0)+' 1 '+end.join(" ")+'"/>';
  }

  function dial(p, mark, trace, guided = false, example = false) {
    const needle = p.kind!=="interval";
    const base = Math.floor(mark/4)*4;
    const delta = mark-base;
    const desc = "gの はかり。数字は "+Array.from({length:p.count/4+1},(_,i)=>i*4*p.step).join("、")+
      "。数字と 数字の 間は 4区間。"+(needle ? "針は "+base*p.step+"gの 線"+(delta ? "から "+delta+"区間 進んだ 線。" : "。") : "");
    let art = '<rect x="14" y="6" width="292" height="190" rx="24" class="weight-face"/>';
    art += arc(p,0,p.count,93,"weight-track");
    if (guided && p.kind==="interval") art += arc(p,...span(p),66,"weight-guide");
    if (guided && p.kind==="read") art += arc(p,base,Math.min(p.count,base+1),66,"weight-guide");
    if (guided && p.kind==="set") art += arc(p,mark,Math.min(p.count,mark+1),66,"weight-guide");
    if (trace) {
      const [a,b] = [...trace].sort((x,y)=>x-y);
      if (a!==b) art += arc(p,a,b,77,"weight-trace");
      const [x,y] = point(trace[0],p.count,77);
      art += '<circle cx="'+x+'" cy="'+y+'" r="5" class="weight-anchor"/>';
    }
    for (let i=0;i<=p.count;i++) {
      const major = i%4===0;
      art += line(point(i,p.count,major?79:84),point(i,p.count,96),major?"weight-major":"");
      if (major) {
        const [x,y] = point(i,p.count,116);
        art += textAt([x,Math.max(17,y)],i*p.step);
      }
    }
    if (needle) {
      art += line([160,124],point(mark,p.count,86),"weight-needle");
      art += '<circle cx="160" cy="124" r="5" class="weight-hub"/>';
    }
    art += textAt([160,167],"g");
    if (example) art += textAt([160,187],"160g ＋ 40g × 2 ＝ 240g","weight-example-label");
    return '<svg viewBox="0 0 320 204" role="img" aria-label="'+desc+'">'+art+'</svg>';
  }

  function intervalStrip(p, trace) {
    const [start,end] = span(p);
    const [low,high] = trace ? [...trace].sort((a,b)=>a-b) : [0,0];
    const traced = Math.max(0,Math.min(end,high)-Math.max(start,low));
    const gaps = Array.from({length:end-start},(_,i) => {
      const marked = start+i>=low && start+i<high;
      return '<span'+(marked ? ' class="traced"' : '')+'>'+ (marked ? i+1 : '')+'</span>';
    }).join("");
    return '<div class="weight-interval-strip" role="img" aria-label="'+ start*p.step+'g から '+end*p.step+
      'g。たどった 間は '+traced+'つ。"><div aria-hidden="true" class="weight-interval-gaps">'+gaps+
      '</div><div aria-hidden="true" class="weight-interval-labels"><b>'+start*p.step+'g</b><b>'+end*p.step+'g</b></div></div>';
  }

  function intervalExampleFrames() {
    const sample = intervalExample;
    const frame = trace => '<div class="weight-board">'+dial(sample,0,trace,true)+'</div>'+intervalStrip(sample,trace);
    return [
      [frame(null),"120gと 240gの 太い 線を 見つける。"],
      [frame([4,5]),"まず、となりの 線まで。一つの 間を たどる。"],
      [frame([4,8]),"線は 5本、間は 4つ。120gの 差を 4つに 分けると、一目盛りは 30g。"],
    ];
  }

  function balance(p, loaded = solo() ? 3 : state.loaded) {
    const tilt = loaded===3 ? [18,-18,0][p.correct] : loaded===1 ? 18 : loaded===2 ? -18 : 0;
    const height = [60+tilt,60-tilt];
    const art = '<path d="M135 129H185 M160 58V128 M90 '+height[0]+' L230 '+height[1]+'"/>'+
      '<line x1="40" x2="280" y1="112" y2="112" class="weight-reference"/>'+
      height.map((y,i) => {
        const x = 90+i*140;
        const block = (loaded & (1<<i)) ? '<rect class="weight-object" x="'+(x-27)+'" y="'+(y+23)+'" width="54" height="22" rx="5"/>'+
          textAt([x,y+35],names[i]) : "";
        return '<path d="M'+x+' '+y+' l-37 46 h74 Z M'+(x-40)+' '+(y+46)+' q40 17 80 0"/>'+block;
      }).join("");
    const position = loaded===3 ? ["左の 皿が 下","右の 皿が 下","二つの 皿が 同じ 高さ"][p.correct] :
      loaded===0 ? "てんびんの 皿は 空" : "一つの 皿に のっている";
    return '<svg viewBox="0 0 320 145" role="img" aria-label="'+position+'">'+art+'</svg>';
  }

  function exchange(p) {
    const breaking = p.kind==="convert";
    if (p.kind==="add" && !state.joined) {
      const [a,b,c,d] = p.values;
      return '<div class="weight-pairs"><span>'+a+'kg <b>'+b+'g</b></span><span aria-hidden="true">＋</span><span>'+c+'kg <b>'+d+'g</b></span></div>'+
        button("join","同じ 単位ごとに 集める");
    }
    const kg = breaking ? p.kg-state.traded : (p.kind==="add" ? p.kg : 0)+state.traded;
    const grams = breaking ? p.grams+state.traded*1000 : (p.kind==="add" ? p.grams : p.correct)-state.traded*1000;
    return '<div class="weight-exchange"><div><strong>kgの まとまり</strong><span>'+kg+'kg</span>'+
      (breaking && kg ? button("trade","1kgを 1000gに") : "")+'</div><div><strong>gの ばら</strong><span>'+grams+'g</span>'+
      (!breaking && grams>=1000 ? button("trade","1000gを 1kgに") : "")+'</div></div>'+
      button("undo-trade","入れかえを もどす",disabled(!state.traded));
  }

  function picture(p) {
    if (dialKind(p)) {
      const mark = p.kind==="set" ? state.mark : p.mark;
      const interactive = intervalTask() ? showIntervalStrip() : p.kind==="set" || !solo() || p.plan;
      const gestureName = !state.done && interactive ? ' data-dial="true"' : "";
      return '<div class="weight-board"'+gestureName+'>'+dial(p,mark,state.trace,guidedInterval() || state.hint>=2)+'</div>'+
        (!state.done && showIntervalStrip() ? intervalStrip(p,state.trace) : "");
    }
    if (p.kind==="balance") {
      const tools = solo() || state.done ? "" : '<div class="weight-controls">'+[p.left,p.right].map((label,i) =>
        button("load-"+i,names[i]+" "+(state.loaded & (1<<i) ? "のせた（おろす）" : "のせる"),pressed(Boolean(state.loaded & (1<<i))))).join("")+'</div>';
      return '<div class="weight-board">'+balance(p)+'</div>'+tools;
    }
    return !solo() && !state.done && ["convert","mixed","add"].includes(p.kind) ? exchange(p) : "";
  }

  function dialTools(p) {
    if (intervalTask() && !showIntervalStrip()) return "";
    if (!dialKind(p) || solo() && p.kind!=="set" && !p.plan) return "";
    if (p.kind==="set") {
      return '<div class="weight-controls">'+button("back","針を もどす",disabled(state.mark===0))+
        button("forward","針を 進める",disabled(state.mark===p.count))+
        button("clear","針を 0に もどす",disabled(!state.moved))+'</div>';
    }
    return '<div class="weight-controls">'+button("trace","一目盛り たどる",disabled(intervalTask() && hasTrace(p)))+
      button("clear","なぞりを 消す",disabled(!state.trace))+'</div>';
  }

  function help(p) {
    if (solo() || state.done) return "";
    const example = state.hint===4 && intervalTask() ? intervalExampleFrames()[2] : null;
    const detail = state.hint ? '<div id="weight-help" class="carry-help" tabindex="-1"><p>'+
      (example ? "別の 例。"+example[1] : state.hint===1 && errors[state.issue] || hints[p.kind][state.hint-1])+'</p>'+
      (example ? example[0] : "")+
      (state.hint===4 && p.kind==="read" ?
        '<div class="weight-board">'+dial(exampleDial,6,[4,6],false,true)+'</div>' : "")+
      (state.hint<4 ? button("more",state.hint===3 ? "べつの れい" : "つぎの ヒント") : "")+'</div>' : "";
    return button("hint",state.hint ? "ヒントを とじる" : "ヒント",' aria-expanded="'+Boolean(state.hint)+'"')+detail;
  }

  function setupTask(p,progress) {
    const phase=setup(p);
    const options=phase===0?WeightData.estimates:[...WeightData.scales.map(scale=>scale.label),"ものさし"];
    const order=options.map((_,i)=>(i+p.plan.order+phase)%options.length);
    const controls=phase===2 ?
      '<div class="weight-board">'+dial(p,0,null)+'</div>'+button("weigh","品物を 皿に のせる","","primary") :
      '<div class="weight-controls">'+order.map(i=>button("plan-"+i,options[i])).join("")+'</div>';
    const context=phase===1 ? '<p>'+p.plan.item+'　見当 '+WeightData.estimates[p.plan.estimate]+'</p>' : "";
    return '<small class="carry-progress">'+(progress+1)+' / '+stage.rows.length+' もん</small>'+
      '<h3 class="carry-prompt" id="weight-prompt" tabindex="-1">'+prompt(p)+'</h3>'+context+controls+
      '<p id="weight-status" class="carry-status" role="status">'+(errors[state.issue]||"")+'</p>';
  }

  function render(focus) {
    const p = row();
    const progress = state.results.length;
    const done = state.done;
    let body;
    if (!p) {
      body = '<h3 id="weight-prompt" tabindex="-1">れんしゅう おしまい</h3><p>一人で できた 問題 '+
        state.results.filter(result=>result.level===0).length+' / '+progress+'</p><p>はじめの 答えで できた 問題 '+
        state.results.filter(result=>!result.retried).length+' / '+progress+'</p>'+button("restart","はじめから");
    } else if (setup(p)<3) body=setupTask(p,progress);
    else {
      const options = choices(p).map((label,i) => button("choose-"+i,(state.answer===i ? "✓ " : "")+names[i]+" "+label,pressed(state.answer===i))).join("");
      const field = numeric(p) || state.keyboard && options ?
        '<label class="weight-answer" for="weight-value">'+(numeric(p) ? "答え" : "文字で 答える")+
        '<input id="weight-value" '+(numeric(p) && !mixed(p) ? 'inputmode="numeric" ' : "")+
        'maxlength="22" autocomplete="off"'+(mixed(p) ? ' aria-describedby="weight-format"' : "")+'>'+
        (numeric(p) && !mixed(p) ? " g" : "")+'</label>' : "";
      const format = mixed(p) ? '<p id="weight-format">kgと gを つけて 書こう。</p>' : "";
      const pad = numeric(p) ? '<div class="weight-pad" role="group" aria-label="入力ボタン">'+
        Array.from({length:10},(_,i) => button("digit-"+((i+1)%10),String((i+1)%10))).join("")+
        (mixed(p) ? button("digit-kg","kg")+button("digit-g","g") : "")+button("erase","一字けす")+'</div>' : "";
      const reason = original && !solo() && original.firstCheck?.issue ?
        '<p>'+errors[original.firstCheck.issue]+'</p>' : "";
      body = '<small class="carry-progress">'+(progress+1)+' / '+(original ? 2 : stage.rows.length)+' もん</small>'+
        (original ? '<p>'+(solo() ? "あたらしい もんだいを じぶんで" : "べつの もんだいで れんしゅう")+'</p>' : "")+
        '<h3 class="carry-prompt" id="weight-prompt" tabindex="-1">'+(done ? "できたね。" : prompt(p))+'</h3>'+
        (done && p.kind==="relation" ? '<p>'+choices(p)[p.correct]+' です。</p>' : "")+
        (!done && instructions[p.kind] && (!solo() || p.kind==="set") && (!intervalTask() || showIntervalStrip()) ?
          '<p class="weight-instruction"'+(intervalTask() ? ' data-action-cue="trace"' : "")+'>'+instructions[p.kind]+'</p>' : "")+reason+
        (p.plan?'<p>'+p.plan.item+'　'+WeightData.scales[p.plan.tool].label+'</p>':"")+picture(p)+
        (done ? (original ? (solo() ? "" : button("retry","あたらしい もんだいへ","","primary")) :
          button("next",progress+1===stage.rows.length ? "きろくを みる" : "つぎの もんだい","","primary")) :
          dialTools(p)+(options ? '<div class="weight-controls" role="group" aria-label="答えを えらぶ">'+options+'</div>'+
          button("keyboard",state.keyboard ? "文字入力を とじる" : "文字で 答える",' aria-expanded="'+state.keyboard+'"') : "")+
          field+format+pad+'<div class="weight-controls">'+button("check","たしかめる","","primary")+
          (p.kind==="set" ? "" : button("undo","答えを けす",disabled(state.answer===null && !state.text)))+'</div>')+
        '<p id="weight-status" class="carry-status" role="status">'+(errors[state.issue] || "")+'</p>'+help(p);
    }
    const extra = original ? button("return","もとの もんだいに もどる") :
      eligible(p) && !state.done && state.firstCheck?.issue ? button("practice",state.practiceDraft ?
        "べつの れんしゅうを ひらく" : "べつの もんだいで れんしゅう") : "";
    panel.innerHTML = '<a class="back-link" href="#weight">れんしゅうを えらぶ</a><h2 id="stage-title" tabindex="-1">'+stage.title+'</h2>'+body+extra;
    if(p && !stage.solo && !original && !done && !progress){
      const frames = intervalTask() ? intervalExampleFrames() : SansuG3Examples.weight(index,dial,balance);
      SansuG3Examples.attach(panel.querySelector("#weight-prompt"),frames,()=>{state.level=Math.max(1,state.level);save();});
    }
    const input = panel.querySelector("#weight-value");
    if (input) input.value = state.text;
    if (focus) {
      const target = panel.querySelector("#"+focus);
      (target && !target.disabled ? target : panel.querySelector("#weight-prompt")).focus({preventScroll:true});
      if (focus!=="stage-title") document.activeElement.scrollIntoView({block:"nearest"});
    }
  }

  function check() {
    const p = row();
    if (!p || state.done) return;
    const typed = numeric(p) || state.keyboard ? state.text.trim() : "";
    const selected = p.kind==="set" ? state.mark*p.step : typed ? readAnswer(p,typed) : state.answer;
    const issue = (guidedInterval() || original && !solo()) && !hasTrace(p) ? "traceFirst" :
      p.kind==="balance" && !solo() && state.loaded!==3 ? "load" :
      p.kind==="set" && !state.moved ? "move" : typed && selected===null ? "format" : error(p,selected);
    const access = ["blank","format","load","move","traceFirst"].includes(issue);
    if (!access) {
      if (eligible(p)) state.firstCheck ??= {text:state.text,issue};
      else if (original && solo()) state.independentFirst ??= {text:state.text,issue};
    }
    if (issue) {
      if (!access) {
        state.retried = true;
        if (!solo()) state.level = Math.max(state.level,1);
      }
      state.issue = solo() && !access ? "retry" : issue;
      panel.querySelector("#weight-status").textContent = errors[state.issue];
      if (state.hint===1) panel.querySelector("#weight-help p").textContent = errors[state.issue];
      save();
      if (eligible(p) && state.firstCheck?.issue && !panel.querySelector("#weight-practice")) render("weight-practice");
      say(errors[state.issue]);
      return;
    }
    Object.assign(state,{answer:selected,done:true,issue:""});
    save();
    say(spoken());
    render(original ? (solo() ? "weight-return" : "weight-retry") : "weight-next");
  }

  function click(event) {
    const node = event.target.closest("button");
    if (!node?.id.startsWith("weight-")) return;
    const action = node.id.slice(7);
    let focus = node.id;
    const p = row();
    if (setup(p)<3 && (action.startsWith("plan-") || action==="weigh")) {
      const phase=setup(p);
      const correct=phase===0?p.plan.estimate:p.plan.tool;
      const ok=phase===2 ? action==="weigh" : action==="plan-"+correct;
      if (ok) {
        state.setup=phase+1;
        state.issue="";
      } else {
        state.retried=true;
        if (!solo()) state.level=Math.max(state.level,1);
        state.issue=solo()?"retry":phase===0?"estimateRange":"chooseScale";
      }
      save();
      render(ok?"weight-prompt":node.id);
      say(state.issue?errors[state.issue]:spoken());
      return;
    }
    if (!["check","hint","more"].includes(action)) state.issue = "";
    if (action.startsWith("load-")) state.loaded ^= 1<<Number(action.slice(5));
    else if (action.startsWith("choose-")) Object.assign(state,{answer:Number(action.slice(7)),text:""});
    else if (action.startsWith("digit-")) state.text = (state.text+action.slice(6)).slice(0,22);
    else switch (action) {
      case "check": check(); return;
      case "practice": {
        const {practiceDraft,...saved} = state;
        original = saved;
        state = practiceDraft || {...fresh([],saved.keyboard),hint:2,level:2};
        focus = "weight-prompt";
        say(spoken());
        break;
      }
      case "retry":
        state = fresh([{level:state.level,retried:state.retried}],state.keyboard);
        focus = "weight-prompt";
        say(spoken());
        break;
      case "return":
        state = {...original,practiceOpen:false,practiceDraft:state};
        original = null;
        focus = "weight-prompt";
        say(spoken());
        break;
      case "erase": state.text = state.text.replace(/kg$|.$/,""); break;
      case "undo": Object.assign(state,{answer:null,text:""}); focus = numeric(p) ? "weight-value" : "weight-choose-0"; break;
      case "keyboard":
        state.keyboard = !state.keyboard;
        if (state.keyboard) focus = "weight-value";
        break;
      case "back": case "forward":
        state.mark += action==="forward" ? 1 : -1;
        state.moved = true;
        if (!solo() && state.hint>=2) state.trace = [0,state.mark];
        if (state.mark===p.count) focus = "weight-back";
        if (state.mark===0) focus = "weight-forward";
        break;
      case "trace": {
        const [start,end] = span(p);
        const current = state.trace?.[0]===start ? state.trace[1] : start;
        state.trace = [start,current>=end ? start : current+1];
        if (intervalTask()) {
          if (hasTrace(p)) focus = "weight-value";
          say("線の あいだを "+(state.trace[1]-start)+"つ たどったよ。");
        }
        break;
      }
      case "clear":
        Object.assign(state,{trace:null,mark:0,moved:false});
        focus = p.kind==="set" ? "weight-forward" : "weight-trace";
        break;
      case "join": state.joined = true; focus = "weight-value"; break;
      case "trade": state.traded++; focus = "weight-value"; break;
      case "undo-trade": state.traded--; focus = "weight-trade"; break;
      case "hint": case "more":
        state.hint = action==="more" ? state.hint+1 : state.hint ? 0 : 1;
        state.level = Math.max(state.level,state.hint);
        if (state.hint) focus = "weight-help";
        break;
      case "next": {
        const record = {level:state.level,retried:state.retried};
        if (state.firstCheck) record.firstCheck = state.firstCheck;
        if (state.practiceDraft?.independentFirst) record.independentFirst = state.practiceDraft.independentFirst;
        state = fresh([...state.results,record],state.keyboard);
        focus = "weight-prompt";
        say(spoken());
        break;
      }
      case "restart": state = fresh([],state.keyboard); focus = "weight-prompt"; say(spoken()); break;
      default: return;
    }
    save();
    render(focus);
  }

  function dialHit(event, board, count) {
    const matrix=board.querySelector("svg").getScreenCTM();
    if (!matrix) return null;
    const hit=new DOMPoint(event.clientX,event.clientY).matrixTransform(matrix.inverse());
    const x=hit.x-160, y=hit.y-124;
    if (Math.hypot(x,y)<30) return null;
    const relative = (Math.atan2(y,x)*180/Math.PI-150+360)%360;
    if (relative>260 && relative<340) return null;
    return Math.round(Math.max(0,Math.min(240,relative>=340 ? 0 : relative))*count/240);
  }

  function pointerDown(event) {
    if (!event.isPrimary || event.button!==0 || state.done) return;
    const board = event.target.closest("[data-dial]");
    if (board) {
      const mark = dialHit(event,board,row().count);
      if (mark===null) return;
      event.preventDefault();
      gesture = {id:event.pointerId,board,start:mark};
      panel.setPointerCapture(event.pointerId);
      return;
    }
    const object = event.target.closest("[id^='weight-load-']");
    if (!object) return;
    gesture = {id:event.pointerId,object,x:event.clientX,y:event.clientY};
    // Leave an ordinary tap to the native button.
  }

  function pointerMove(event) {
    if (gesture?.id!==event.pointerId || !gesture.board) return;
    const p = row();
    const mark = dialHit(event,gesture.board,p.count);
    if (mark===null) return;
    gesture.mark = mark;
    const trace = p.kind==="set" && !state.hint ? null : [gesture.start,mark];
    gesture.board.innerHTML = dial(p,p.kind==="set" ? mark : p.mark,trace,state.hint>=2);
  }

  function pointerEnd(event) {
    if (gesture?.id!==event.pointerId) return;
    const {board,start,mark,object,x,y} = gesture;
    gesture = null;
    if (event.type!=="pointerup") {
      if (board) render();
      return;
    }
    if (object && Math.hypot(event.clientX-x,event.clientY-y)>15) {
      const hit = document.elementFromPoint(event.clientX,event.clientY)?.closest(".weight-board");
      if (hit) {
        const rect = hit.getBoundingClientRect();
        const side = Number(object.id.slice(-1));
        if (side===Number(event.clientX>rect.left+rect.width/2)) object.click();
      }
      return;
    }
    if (!board) return;
    const p = row();
    const end = dialHit(event,board,p.count) ?? mark ?? start;
    state.issue = "";
    if (p.kind==="set") Object.assign(state,{mark:end,moved:true});
    if (p.kind!=="set" || state.hint>=2) state.trace = [start,end];
    save();
    render();
    if (intervalTask() && hasTrace(p)) say("線の あいだを "+Math.abs(end-start)+"つ たどったよ。");
  }

  function input(event) {
    if (event.target.id!=="weight-value" || event.isComposing) return;
    state.text = event.target.value;
    state.answer = null;
    state.issue = "";
    panel.querySelector("#weight-status").textContent = "";
    panel.querySelector("#weight-undo").disabled = !state.text;
    save();
  }

  function route(app,requested,speak,shouldFocus) {
    say = speak;
    gesture = null;
    original = null;
    const saved = load();
    app.innerHTML = '<section class="lesson-panel carry-lesson weight-lesson" aria-label="'+title+'"></section>';
    panel = app.firstElementChild;
    stage = null;
    if (requested===undefined) {
      panel.innerHTML = '<a class="back-link" href="#home">もくじへ</a><h2 id="stage-title" tabindex="-1">'+title+'</h2>'+
        '<ul class="group-menu">'+stages.map((s,i)=>'<li><a href="#weight/'+(i+1)+'">'+s.title+'</a> <small>'+
          (saved[i]?.results.length || 0)+' / '+s.rows.length+'もん</small></li>').join("")+'</ul>';
      if (shouldFocus) panel.querySelector("#stage-title").focus({preventScroll:true});
      return null;
    }
    index = Math.max(0,Math.min(stages.length-1,requested));
    stage = LessonRuns.order(stages[index]);
    state = saved[index] || fresh();
    if (stage.solo && state.practiceOpen && state.practiceDraft && practiceRows(stage.rows[state.results.length])) {
      const {practiceDraft,...resume} = state;
      original = resume;
      state = practiceDraft;
    }
    panel.addEventListener("click",click);
    panel.addEventListener("input",input);
    panel.addEventListener("compositionend",input);
    panel.addEventListener("keydown",event => {
      if (event.key==="Enter" && event.target.id==="weight-value" && !event.isComposing && event.keyCode!==229) {
        event.preventDefault();
        check();
      }
    });
    panel.addEventListener("pointerdown",pointerDown);
    panel.addEventListener("pointermove",pointerMove);
    panel.addEventListener("pointerup",pointerEnd);
    panel.addEventListener("pointercancel",pointerEnd);
    panel.addEventListener("lostpointercapture",pointerEnd);
    render(shouldFocus ? "stage-title" : "");
    if (shouldFocus) say(spoken());
    return index;
  }

  return {route,spoken};
})();
