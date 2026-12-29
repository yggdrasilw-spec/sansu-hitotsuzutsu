"use strict";

const MeasureLengthLesson = (() => {
  const {title,stages,parse,issue} = MeasureLengthData;
  const storage = "sansu-hitotsuzutsu-measure-length-v1";
  const id = "measure-length";
  const errors = {
    blank:"答えを 入れよう。", unit:"答えの となりの たんいを 見よう。",
    before:"0が 左はしより 手前だよ。右へ 動かそう。", after:"0が 左はしを すぎたよ。左へ もどそう。",
    gap:"数字から 次の 数字までには、いくつの あいだが あるかな。",
    count:"せんの 本数と、せんの あいだの 数を くらべよう。",
    tickCount:"あいだの 数を 数えたね。一つの あいだは 何cmかな。",
    start:"右はしの 数を 読めたね。左はしの 数も たしかめよう。",
    end:"左はしの 数を 読めたね。そこから 右はしまで たどろう。",
    read:"左はしと 右はしを 指で たしかめよう。",
    estimate:"身近な 長さと くらべて、たんいを えらび直そう。",
    exchange:"kmの まとまりと mの はしたに 分けよう。",
    remainder:"kmの まとまりの ほかに、のこりの mも あるね。",
    group:"1000mの まとまりは、1kmに 入れかえよう。",
    second:"はじめの 道のりは 出たね。あとの 道のりも 合わせよう。",
    sum:"二つの 道のりを mに そろえて 合わせよう。",
    traceFirst:"目盛りの あいだを 先に たどろう。",
    traceEnds:"青い 帯の 左はしから 右はしまで なぞり直そう。帯の 外は ふくめないよ。",
    intervalFirst:"数字から 次の 数字までの 中で、目盛りの あいだを 一つ なぞろう。",
    intervalTrace:"となり合う 二本の 目盛りの 間だけを なぞり直そう。",
    retry:"もういちど たしかめよう。",
    estimateRange:"よく 知っている 物の 長さと くらべよう。",
    chooseTool:"はかる 長さまで とどくか、1cmごとに 読めるかを たしかめよう。",
  };
  const help = {
    unit:["何の 長さを はかるのか 見よう。","1mmは うすい カードの あつさ、1mは 大きく 開いた 両うでの はばくらい。","道のりなら、1mを 何回も つなげる たんいを 考えよう。","消しゴムの 長さが 4くらいなら、4cm。4mmは 5mmの 目盛りより みじかいね。"],
    align:["帯の 左はしを 見よう。","巻きじゃくを 動かして、0の 線を 帯の 左はしに 近づけよう。","0の 線から 上へ まっすぐ たどると、帯の どこに とどくかな。","べつの 例。0が 左はしより 2目盛り 左なら、右に 2目盛り 動かすと そろうよ。"],
    interval:["数字の ついた 二つの 目盛りを 見よう。","数字から 次の 数字まで、線の あいだを なぞろう。","最初の 一区間を 囲んだよ。同じ 幅が いくつ ならぶかな。","べつの 例。0から 12cmまでに あいだが 3こなら、一つは 4cm。"],
    read:["どこが 0で、どこが 帯の 右はしか 見よう。","0から 右はしまで、一区間ずつ たどろう。","最初の 一区間の あと、自分で 右はしまで たどろう。","べつの 例。一目盛りが 2cmなら、0から 3区間で 6cm。"],
    offset:["帯の 左はしと 右はしの 目盛りを 見よう。","左はしから 右はしまで たどろう。左はしより 前の 長さは ふくめないよ。","左はしの 次の 一区間を 囲んだよ。その先は 自分で たどろう。","べつの 例。左はしが 6cm、右はしが 17cm。17−6で 11cm。"],
    convert:["答えに 使う たんいを 見よう。","1000mずつを ひとまとまりと 考えよう。ボタンで まとまりの 表し方を 変えられるよ。","1kmの まとまりだけを 1000mに 入れかえる。はしたの mは そのまま。","べつの 例。1080mは 1000mと 80m。1km 80mと 書けるよ。"],
    route:["道のりが 二つ あるね。たんいを 見よう。","はじめの 道のりを mで 表してから、あとの 道のりを 合わせよう。","1kmの ぶんを 1000mに 直す。のこりは 自分で 合わせよう。","べつの 例。1km 60mと 130mなら、1060m＋130mで 1190m。"],
  };
  const tailored = {
    before:"左から 右へ 1目盛りずつ 動かして、二つの 線が そろう ところを さがそう。",
    after:"右から 左へ 1目盛りずつ もどして、帯の 左はしを さがそう。",
    gap:"大きな 数字の 差を、同じ はばの あいだの 数で 分けよう。",
    count:"二本の 線で 一つの あいだに なるよ。線ではなく その すきまを たどろう。",
    tickCount:"たどった 一区間が 何cmかを、数字の ついた 目盛りから 調べよう。",
    start:"右はしから 左はしまで もどって なぞろう。帯の 外は 数えないよ。",
    end:"左はしを 選び、右はしまで 目盛りを たどろう。",
    exchange:"まとまりの 表し方を 変えて、1000mと 1kmを 見くらべよう。",
    remainder:"まとまりを 表したら、のこっている mを 合わせよう。",
    group:"1000mの まとまりを 一つずつ 取り出し、のこりが 1000mより 小さくなるように しよう。",
    second:"道の 図で 二つ目の 区間を 見よう。はじめの 区間に たすよ。",
  };

  let panel, stage, index, state, say, gesture, original;
  const practiceRows = p => {
    if (p?.kind !== "offset" || p.scene) return null;
    return [{...p,step:10,start:2,end:6,correct:40},{...p,step:25,start:3,end:10,correct:175}];
  };
  const mainRow = () => stage?.rows[state.results.length];
  const row = () => original ? practiceRows(stage.rows[original.results.length])[state.results.length] :
    state.exchangeFirst ? mainRow().exchangeCheck : mainRow();
  const needsExchangeCheck = () => !original && !state.exchangeFirst && Boolean(mainRow()?.exchangeCheck && state.level);
  const solo = () => Boolean(row()?.independent || stage.solo && (!original || state.results.length > 0));
  const eligible = p => stage.solo && !original && Boolean(practiceRows(p));
  const span = p => [p.start,p.end];
  const hasTrace = p => {
    const [start,end] = span(p);
    return state.trace && Math.min(...state.trace) === start && Math.max(...state.trace) === end;
  };
  const endpointText = q => hasTrace(q) ? "左はし "+q.start*q.step+"cm ／ 右はし "+q.end*q.step+"cm" : "";
  const hasSingleInterval = q => Boolean(state.trace &&
    Math.abs(state.trace[0]-state.trace[1]) === 1 &&
    Math.min(...state.trace) >= q.start && Math.max(...state.trace) <= q.end);
  const intervalText = q => hasSingleInterval(q) ?
    "なぞったのは 1区間。数字と 数字の 間には "+(q.end-q.start)+"区間。" : "";
  const traceStatus = q => q.intervalBeforeAnswer ? intervalText(q) : endpointText(q);
  const scale = q => Number.isInteger(q.count);
  const tools = q => scale(q) && (!solo() || q.kind === "align" || Boolean(q.scene));
  const plan = q => q?.scene && q.kind==="offset" ? (state.plan??0) : 2;
  const fresh = (results = [], keyboard = false) => ({
    results, keyboard, text:"", selected:null, cursor:0, anchor:null, trace:null,
    traded:0, hint:0, level:0, retried:false, issue:"", done:false,
  });
  function load() {
    try { return JSON.parse(LessonRuns.storage.getItem(storage)) || {}; } catch { return {}; }
  }
  function save() {
    const snapshot = original ? {...original,practiceOpen:true,practiceDraft:state} : state;
    try { LessonRuns.storage.setItem(storage, JSON.stringify({...load(),[index]:snapshot})); } catch {}
  }
  const button = (action,label,attrs = "",primary = false) =>
    '<button type="button" id="ml-'+action+'" class="'+(primary ? "primary" : "quiet-button")+'"'+attrs+'>'+label+'</button>';
  const units = q => q.unit === "km-m" ? "□km □m" : "□"+q.unit;
  const mixed = q => q.km+"km"+(q.m ? " "+q.m+"m" : "");
  function prompt(q) {
    if (state.done) return "できたね。";
    if (plan(q)===0) return q.scene+"は どれくらい？";
    if (plan(q)===1) return q.scene+"を "+(q.tool===0?"1cmごと":"10cmごと")+"に はかる 道具は？";
    switch (q.kind) {
      case "unit": return q.scene+"は "+q.value+"□ くらい。□に 合う たんいは？";
      case "align": return "巻きじゃくを 動かして、0を 帯の 左はしに 合わせよう。";
      case "interval": return q.start*q.step+"cmから "+q.end*q.step+"cmまでを 見て、一目盛りは 何cm？";
      case "read": case "offset": return "青い 帯の 長さは 何cm？";
      case "convert": return (q.unit === "km-m" ? q.correct+"m" : mixed(q))+"を "+units(q)+"で 表そう。";
      case "route": return q.scene+"。"+mixed(q)+"と "+q.extra+"mの 道のりを 合わせると 何m？";
    }
  }
  const spoken = () => row() ? prompt(row()) : stage ? "れんしゅう おしまい。" : title;

  // The ruler and the strip share the same positions. The ruler can slide under the fixed strip.
  const x = mark => 24 + 18*mark;
  function ruler(q, cursor = state.cursor, trace = state.trace, anchor = state.anchor, example = false) {
    const align = q.kind === "align";
    const shift = align ? cursor : 0;
    const interval = q.kind === "interval";
    const visibleTicks = Array.from({length:q.count+1}, (_,i) => {
      const n = i+shift;
      if (n>q.count) return "";
      const major = i%4 === 0;
      return '<path d="M'+x(n)+' 48v'+(major ? 18 : 11)+'" />'+
        (major ? '<text x="'+x(n)+'" y="84">'+i*q.step+'</text>' : "");
    }).join("");
    const segment = (a,b,klass) => '<rect class="'+klass+'" x="'+x(Math.min(a,b))+'" y="48" width="'+
      (Math.abs(a-b)*18 || 2)+'" height="19" />';
    const mark = (i,klass) => '<path class="'+klass+'" d="M'+x(i)+' 27v43" />';
    let label = align ? "青い 帯の 下に 巻きじゃく。0は 左から "+(cursor+1)+"ばん目の 位置。帯の 左はしは "+(q.start+1)+"ばん目の 位置。" :
      "ものさし。大きい 目盛りの 数は "+[0,4,8,12].map(i=>i*q.step).join("、")+"cm。"+
      (interval ? "数字と 次の 数字の あいだに 同じ 幅が 4こ。" :
        "帯の 左はしは 0から "+q.start+"区間、右はしは "+q.end+"区間の 位置。");
    const guide = !example && state.hint>=1 && !solo();
    if (trace && !align) label += " なぞった 区間は "+Math.abs(trace[1]-trace[0])+"こ。";
    return '<svg viewBox="0 0 264 96" role="img" aria-label="'+label+'">'+
      (!interval ? '<rect class="ml-strip" x="'+x(q.start)+'" y="13" width="'+(x(q.end)-x(q.start))+'" height="15" rx="3" />' : "")+
      '<rect class="ml-tape" x="'+(x(shift)-8)+'" y="47" width="'+(x(q.count)-x(shift)+16)+'" height="41" rx="5" />'+
      (!example && !solo() && interval && (q.intervalBeforeAnswer || state.hint>=2) ? segment(q.start,q.end,"ml-range") : "")+
      (!example && !solo() && state.hint>=3 && !align ? segment(q.start,q.start+1,"ml-example") : "")+
      (trace && !align ? segment(...trace,"ml-trace") : "")+
      '<g class="ml-ticks">'+visibleTicks+'</g><text class="ml-cm" x="250" y="42">cm</text>'+
      (guide && (!interval || state.hint>=2) ? mark(q.start,"ml-guide") : "")+
      (guide && !align && state.issue!=="start" ? mark(q.end,"ml-guide") : "")+
      (align ? mark(cursor,"ml-zero") : "")+
      (!align && anchor!==null ? mark(anchor,"ml-anchor") : "")+
      (!example && !align && tools(q) && !state.done ? mark(cursor,"ml-cursor") : "")+'</svg>';
  }

  function scaleBoard(q) {
    const active = tools(q) && !state.done;
    return '<div class="ml-board'+(active ? " ml-active" : "")+'" id="ml-board">'+ruler(q)+'</div>'+
      (q.traceBeforeAnswer || q.intervalBeforeAnswer ? '<div id="ml-endpoints" role="status">'+traceStatus(q)+'</div>' : '')+
      (active ? '<div class="ml-controls ml-ruler-controls">'+button("back","← もどす",state.cursor===0?" disabled":"")+
        '<label class="ml-slider"><span class="visually-hidden">'+(q.kind==="align" ? "巻きじゃくの 位置" : "目盛りの 位置")+
        '</span><input id="ml-cursor" type="range" min="0" max="'+max(q)+'" value="'+state.cursor+
        '" aria-valuetext="左から '+(state.cursor+1)+'ばん目"></label>'+
        button("forward","すすむ →",state.cursor===max(q)?" disabled":"")+'</div>'+
        (q.kind==="align" ? "" : '<div class="ml-controls">'+button("anchor",state.anchor===null?"ここから なぞる":"始めの 位置を えらび直す")+
          button("clear","なぞりを けす",state.anchor===null && !state.trace?" disabled":"")+'</div>') : "");
  }

  function exchangeBoard(q) {
    if (solo()) return "";
    const fromMeters = q.unit === "km-m";
    const chunks = Array.from({length:q.km},(_,i) =>
      '<span class="ml-chunk">'+((fromMeters ? i<state.traded : i>=state.traded) ? "1km" : "1000m")+'</span>').join("");
    return '<div class="ml-conversion">'+chunks+(q.m ? '<span class="ml-chunk ml-extra">'+q.m+'m</span>' : "")+'</div>'+
      (q.kind==="route" ? '<p class="ml-route">はじめの 道のり '+mixed(q)+'　→　あとの 道のり '+q.extra+'m</p>' : "")+
      (state.done ? "" : '<div class="ml-controls">'+button("trade","一つ かきかえる",state.traded===q.km?" disabled":"")+
        button("untrade","一つ もどす",state.traded===0?" disabled":"")+'</div>');
  }

  function helpPanel(q) {
    if (!state.hint) return "";
    const content = state.hint===1 && state.issue ? errors[state.issue] :
      state.hint===2 && tailored[state.issue] ? tailored[state.issue] : help[q.kind][state.hint-1];
    return '<aside id="ml-help" tabindex="-1"><p>'+content+'</p>'+
      (state.hint<4 ? button("more","つぎの ヒント") : "")+'</aside>';
  }

  function planTask(q){
    const options=plan(q)===0?MeasureLengthData.estimates:MeasureLengthData.tools;
    const order=options.map((_,i)=>(i+q.order+plan(q))%options.length);
    return '<small class="carry-progress">'+(state.results.length+1)+' / '+stage.rows.length+' もん</small>'+
      '<h3 class="carry-prompt" id="ml-prompt" tabindex="-1">'+prompt(q)+'</h3>'+
      '<div class="ml-controls">'+order.map(i=>button("plan-"+i,options[i])).join("")+'</div>'+
      '<p id="ml-status" role="status">'+(errors[state.issue]||"")+'</p>';
  }

  function render(focus = "") {
    const q = row();
    let body;
    if (!q) {
      const first = state.results.filter(result=>!result.retried && result.level===0).length;
      const checks = state.results.filter(result=>result.exchangeChecked);
      const independent = checks.filter(result=>result.independentFirst?.issue==="").length;
      body = '<h3 class="carry-prompt" id="ml-prompt" tabindex="-1">れんしゅう おしまい。</h3>'+
        '<p>はじめから じぶんで できた：'+first+' / '+state.results.length+'もん</p>'+
        (checks.length ? '<p>べつの 問題を 一度目で じぶんで できた：'+independent+' / '+checks.length+'もん</p>' : "")+
        button("restart","この れんしゅうを もういちど");
    } else if (plan(q)<2) body=planTask(q);
    else {
      const numeric = q.kind!=="unit" && q.kind!=="align";
      const options = !state.done && q.options ? '<div class="ml-controls" role="group" aria-label="たんい">'+
        q.options.map((option,i)=>button("unit-"+i,option,' aria-pressed="'+(state.selected===option)+'"')).join("")+'</div>'+
        button("keyboard",state.keyboard?"文字入力を とじる":"文字で 答える",' aria-expanded="'+state.keyboard+'"') : "";
      const field = !state.done && (numeric || (q.options && state.keyboard)) ?
        '<label class="ml-answer" for="ml-value">答え <input id="ml-value" maxlength="24" autocomplete="off"'+
        (numeric && q.unit!=="km-m"?' inputmode="numeric"':"")+'>'+ (numeric ? units(q).replaceAll("□"," ").trim() : "")+'</label>' : "";
      const pad = numeric && !state.done ? '<div class="ml-pad" role="group" aria-label="入力ボタン">'+
        Array.from({length:10},(_,i)=>button("digit-"+((i+1)%10),String((i+1)%10))).join("")+
        (q.unit==="km-m" ? button("digit-km","km")+button("digit-m","m") : "")+button("erase","一字けす")+'</div>' : "";
      const instruction = scale(q) && q.kind!=="align" && !solo() && !state.done ?
        (q.traceBeforeAnswer ? '<p class="ml-instruction" data-action-cue>帯の 左はしから 右はしまで なぞろう。矢じるしでも たどれるよ。</p>' :
          q.intervalBeforeAnswer ? '<p class="ml-instruction" data-action-cue>色の ついた ところで、となりの 目盛りまで なぞろう。矢じるしでも たどれるよ。</p>' :
          '<p class="ml-instruction">図を なぞれるよ。ボタンや 矢じるしキーでも 目盛りを たどれるよ。</p>') : "";
      const reason = original && !solo() && original.firstCheck?.issue ?
        '<p>'+errors[original.firstCheck.issue]+'</p>' : "";
      body = '<small class="carry-progress">'+(state.results.length+1)+' / '+(original ? 2 : stage.rows.length)+' もん</small>'+
        (state.exchangeFirst ? '<p>べつの 問題で じぶんで たしかめよう。</p>' :
          original ? '<p>'+(solo() ? "あたらしい もんだいを じぶんで" : "べつの もんだいで れんしゅう")+'</p>' : "")+
        '<h3 class="carry-prompt" id="ml-prompt" tabindex="-1">'+prompt(q)+'</h3>'+instruction+reason+
        (q.kind==="offset" && q.scene ? '<p>'+q.scene+'　'+MeasureLengthData.tools[q.tool]+'</p>' : "")+
        (scale(q) ? scaleBoard(q) : ["route","convert"].includes(q.kind) ? exchangeBoard(q) : "")+
        (state.done ? (original ? (solo() ? "" : button("retry","あたらしい もんだいへ","",true)) :
          button("next",needsExchangeCheck() ? "べつの 問題で じぶんで たしかめる" :
            state.results.length+1===stage.rows.length?"きろくを みる":"つぎの もんだい","",true)) :
          options+field+pad+'<div class="ml-controls">'+button("check","たしかめる","",true)+
          (q.kind==="align" ? button("reset","0を もとの 位置へ") : button("undo","答えを けす"))+
          (!solo() ? button("hint",state.hint?"ヒントを とじる":"ヒント",' aria-expanded="'+Boolean(state.hint)+'"') : "")+
          '</div><p id="ml-status" role="status">'+(errors[state.issue]||"")+'</p>'+helpPanel(q));
    }
    const extra = original ? button("return","もとの もんだいに もどる") :
      eligible(q) && !state.done && state.firstCheck?.issue ? button("practice",state.practiceDraft ?
        "べつの れんしゅうを ひらく" : "べつの もんだいで れんしゅう") : "";
    panel.innerHTML = '<a class="back-link" href="#'+id+'">長さの もくじへ</a><h2 id="stage-title" tabindex="-1">'+stage.title+'</h2>'+body+extra;
    if(q && !solo() && !original && !state.done && !state.results.length){
      const frames=SansuG3Examples.length(index,(item,cursor,trace)=>ruler(item,cursor,trace,null,true));
      SansuG3Examples.attach(panel.querySelector("#ml-prompt"),frames,()=>{state.level=Math.max(1,state.level);save();});
    }
    const field = panel.querySelector("#ml-value");
    if (field) field.value = state.text;
    const target = focus ? panel.querySelector("#"+focus) : null;
    if (target?.disabled) panel.querySelector("#ml-cursor, #ml-value, #ml-check")?.focus({preventScroll:true});
    else target?.focus({preventScroll:true});
  }

  function check() {
    const q = row();
    if (!q || state.done) return;
    const answer = q.kind==="align" ? state.cursor : state.selected ?? parse(q,state.text);
    const traceNeeded = q.traceBeforeAnswer || original && !solo();
    const result = q.intervalBeforeAnswer && !hasSingleInterval(q) ? (state.trace ? "intervalTrace" : "intervalFirst") :
      traceNeeded && !hasTrace(q) ? (q.traceBeforeAnswer && state.trace ? "traceEnds" : "traceFirst") : issue(q,answer);
    const access = ["blank","unit","traceFirst","traceEnds","intervalFirst","intervalTrace"].includes(result);
    if (!access) {
      if (eligible(q)) state.firstCheck ??= {text:state.text,issue:result};
      else if (state.exchangeFirst || original && solo()) state.independentFirst ??= {text:state.text,issue:result};
    }
    if (result) {
      if (!access) {
        state.retried = true;
        if (!solo()) state.level = Math.max(state.level,1);
      }
      state.issue = solo() && !access ? "retry" : result;
      panel.querySelector("#ml-status").textContent = errors[state.issue];
      if (state.hint===1) panel.querySelector("#ml-help p").textContent = errors[state.issue];
      save();
      if (eligible(q) && state.firstCheck?.issue && !panel.querySelector("#ml-practice")) render("ml-practice");
      say(errors[state.issue]);
      return;
    }
    state.done = true;
    state.issue = "";
    save();
    say(spoken());
    render(original ? (solo() ? "ml-return" : "ml-retry") : "ml-next");
  }

  const max = q => q.kind==="align" ? q.count-2 : q.count;
  function position(q, mark) {
    state.cursor = Math.max(0,Math.min(max(q),mark));
    if (state.anchor!==null) state.trace = [state.anchor,state.cursor];
  }
  function click(event) {
    const node = event.target.closest("button[id^='ml-']");
    if (!node) return;
    const action = node.id.slice(3);
    const q = row();
    let focus = node.id;
    if (action.startsWith("plan-") && plan(q)<2) {
      const current=plan(q);
      const correct=current===0?q.estimate:q.tool;
      if (Number(action.slice(5))===correct) {
        state.plan=current+1;
        state.issue="";
        focus="ml-prompt";
      } else {
        state.retried=true;
        state.issue=solo()?"retry":current===0?"estimateRange":"chooseTool";
      }
      save();
      render(focus);
      say(state.issue?errors[state.issue]:spoken());
      return;
    }
    if (action.startsWith("unit-")) Object.assign(state,{selected:q.options[Number(action.slice(5))],text:"",issue:""});
    else if (action.startsWith("digit-")) {
      state.text = (state.text+action.slice(6)).slice(0,24);
      state.issue = "";
    } else switch (action) {
      case "check": check(); return;
      case "practice": {
        const {practiceDraft,...saved} = state;
        original = saved;
        state = practiceDraft || {...fresh([],saved.keyboard),hint:2,level:2};
          if (!practiceDraft) state.cursor = row().start;
        focus = "ml-prompt";
        say(spoken());
        break;
      }
      case "retry":
        state = fresh([{level:state.level,retried:state.retried}],state.keyboard);
        focus = "ml-prompt";
        say(spoken());
        break;
      case "return":
        state = {...original,practiceOpen:false,practiceDraft:state};
        original = null;
        focus = "ml-prompt";
        say(spoken());
        break;
      case "back": case "forward": position(q,state.cursor+(action==="back"?-1:1)); break;
      case "anchor": state.anchor = state.cursor; state.trace = [state.cursor,state.cursor]; focus = "ml-cursor"; break;
      case "clear": Object.assign(state,{anchor:null,trace:null}); focus = "ml-anchor"; break;
      case "reset": state.cursor = 0; state.issue = ""; focus = "ml-cursor"; break;
      case "trade":
        state.traded++;
        state.level = Math.max(state.level,1);
        break;
      case "untrade": state.traded--; break;
      case "keyboard":
        state.keyboard = !state.keyboard;
        if (state.keyboard) focus = "ml-value";
        break;
      case "undo": Object.assign(state,{text:"",selected:null,issue:""}); focus = q.options && !state.keyboard ? "ml-unit-0" : "ml-value"; break;
      case "erase": state.text = state.text.replace(/km$|.$/u,""); state.issue = ""; break;
      case "hint": case "more":
        state.hint = action==="more" ? state.hint+1 : state.hint ? 0 : 1;
        state.level = Math.max(state.level,state.hint);
        if (state.hint) focus = "ml-help";
        break;
      case "next": {
        const record = {level:state.level,retried:state.retried};
        if (state.firstCheck) record.firstCheck = state.firstCheck;
        if (state.practiceDraft?.independentFirst) record.independentFirst = state.practiceDraft.independentFirst;
        if (needsExchangeCheck()) {
          state = {...fresh(state.results,state.keyboard),exchangeFirst:record};
        } else {
          const completed = state.exchangeFirst ?
            {...state.exchangeFirst,exchangeChecked:true,independentFirst:state.independentFirst} : record;
          state = fresh([...state.results,completed],state.keyboard);
        }
        focus = "ml-prompt";
        say(spoken());
        break;
      }
      case "restart": state = fresh([],state.keyboard); focus = "ml-prompt"; say(spoken()); break;
      default: return;
    }
    save();
    render(focus);
  }

  function input(event) {
    if (event.isComposing) return;
    const field = event.target;
    if (field.id==="ml-value") {
      state.text = field.value;
      state.selected = null;
      state.issue = "";
      panel.querySelector("#ml-status").textContent = "";
      panel.querySelectorAll("[id^='ml-unit-']").forEach(option=>option.setAttribute("aria-pressed","false"));
    } else if (field.id==="ml-cursor") {
      position(row(),Number(field.value));
      field.setAttribute("aria-valuetext","左から "+(state.cursor+1)+"ばん目");
      panel.querySelector("#ml-back").disabled = state.cursor===0;
      panel.querySelector("#ml-forward").disabled = state.cursor===max(row());
      panel.querySelector("#ml-board").innerHTML = ruler(row());
      const q = row();
      if (q.traceBeforeAnswer || q.intervalBeforeAnswer) panel.querySelector("#ml-endpoints").textContent = traceStatus(q);
    } else return;
    save();
  }

  function hit(event, board, q) {
    const box = board.querySelector("svg").getBoundingClientRect();
    return Math.max(0,Math.min(max(q),Math.round(((event.clientX-box.left)*264/box.width-24)/18)));
  }
  function pointer(event) {
    if (event.type==="pointerdown") {
      const board = event.target.closest(".ml-active");
      if (!board || !event.isPrimary || event.button!==0) return;
      event.preventDefault();
      const q = row();
      gesture = {board, q, id:event.pointerId, start:hit(event,board,q)};
      panel.setPointerCapture(event.pointerId);
      return;
    }
    if (gesture?.id!==event.pointerId) return;
    const {board,q,start} = gesture;
    if (event.type==="pointermove") {
      const at = hit(event,board,q);
      board.innerHTML = ruler(q,at,q.kind==="align"?null:[start,at],q.kind==="align"?null:start);
      return;
    }
    gesture = null;
    if (event.type==="pointerup") {
      const at = hit(event,board,q);
      if (q.kind!=="align") state.anchor = start;
      position(q,at);
      save();
    }
    render();
  }

  function route(app, requested, speak, shouldFocus) {
    say = speak;
    gesture = null;
    original = null;
    const saved = load();
    app.innerHTML = '<section class="lesson-panel carry-lesson ml-lesson" aria-label="'+title+'"></section>';
    panel = app.firstElementChild;
    stage = null;
    if (requested===undefined) {
      panel.innerHTML = '<a class="back-link" href="#home">もくじへ</a><h2 id="stage-title" tabindex="-1">'+title+'</h2>'+
        '<ul class="group-menu">'+stages.map((s,i)=>'<li><a href="#'+id+'/'+(i+1)+'">'+s.title+'</a> <small>'+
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
    // Old drafts can still show exchanged labels after updating.
    if (row()?.exchangeCheck && state.traded && !state.level) {
      state.level = 1;
      save();
    }
    panel.addEventListener("click",click);
    panel.addEventListener("input",input);
    panel.addEventListener("compositionend",input);
    panel.addEventListener("keydown",event => {
      if (event.key==="Enter" && event.target.id==="ml-value" && !event.isComposing && event.keyCode!==229) {
        event.preventDefault();
        check();
      }
    });
    for (const event of ["pointerdown","pointermove","pointerup","pointercancel","lostpointercapture"]) panel.addEventListener(event,pointer);
    render(shouldFocus?"stage-title":"");
    if (shouldFocus) say(spoken());
    return index;
  }
  return {route,spoken};
})();
