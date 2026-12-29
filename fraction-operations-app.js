"use strict";

const FractionOperationsLesson = (() => {
  const {recoveryRow,practicePhases,units, fraction, reduced, problem, prompts, choices, check} = FractionOperationsData;
  const diagrams = new Set(["columns","rows","unit","groups","share"]);
  const feedback = {
    empty:"まず一つ選ぼう。",
    format:"数字で書こう。分数は 3/7 や 7分の3、帯分数は 2と3/7 と書けます。",
    fractionForm:"分数の形で書こう。例えば 3/7 と入力できます。",
    columns:"左の分数を見よう。分母は横の区切りの数、分子は選ぶ列の数です。",
    rows:"右の分数を見よう。縦の区切りから、分子の数だけ選びます。",
    area:"全体のマスと、二つの模様が重なったマスを別々に数えよう。",
    unit:"それぞれの分母で割り切れる区切りを探そう。その中で最も少ない数を使います。",
    groups:"元の帯の端に合わせよう。一組が入りきらないときは、1目盛りずつ置けます。",
    share:"分けたあとの一つ分と、分ける数を区別しよう。帯を割る数と同じ数に分けます。",
    compare:"基準の 1と、右の 数の 帯の はしを くらべよう。次に、×か ÷かを 見よう。",
    sameSide:"分母どうしを割ると分数の大きさが変わります。分子と分母から一つずつ見よう。",
    noCommon:"二つを同じ整数で割れるか確かめよう。1より大きい整数を探します。",
    numerator:"二つの分数線より上にある数を使おう。",
    denominator:"二つの分数線より下にある数を使おう。",
    reduced:"元の答えと同じ大きさになるか、分子と分母の両方を確かめよう。",
    reduce:"大きさは合っています。上下を同じ整数で割れるか確かめよう。",
    convert:"帯分数なら1をいくつかの同じ分数に、小数なら10分のいくつなどに表そう。",
    role:"元の量を表す左の数はそのままです。何で割るかを表す数を見よう。",
    reciprocal:"割る数の分子と分母を入れ替えると、その数との積が1になります。",
    inverse:"商を一組分の大きさにかけると、元の量に戻るはずです。",
    operation:"割合の分だけ取るときはかけ算。何組分か、または1あたりの量を求めるときはわり算を考えよう。",
    multiplyInstead:"この式はわり算です。右の数を逆数にして、かけ算に直そう。",
    divideInstead:"この式はかけ算です。右の分数をそのまま使おう。",
    answer:"分子と分母の計算を別々に確かめよう。",
  };
  const models = {
    multiply:[
      "横と縦の区切りを別々に数えます。重なる部分だけが、分数のさらに分数にあたります。",
      "別の式 3/10 × 2/7 なら、横は10列中3列、縦は7行中2行を選びます。",
      "別の式 3/10 × 2/7。全体は10 × 7で70マス、重なりは3 × 2で6マス。6/70は3/35です。2/7は1より小さいので、積はもとの3/10より小さくなります。",
    ],
    divide:[
      "両方の長さを同じ1目盛りで表すと、1組を何回取れるか考えられます。組が途中で終わるときは、1組の何分のいくつかを数えます。",
      "別の式 7/10 ÷ 2/5 なら、1/10を目盛りにすると一組は4目盛りです。",
      "別の式 7/10 ÷ 2/5。7目盛りに4目盛りを一組置くと、残りは3目盛りで一組の3/4。商は1と3/4です。式でも 7/10 × 5/2 = 7/4 になり、7/4 × 2/5 = 7/10 で確かめられます。",
    ],
  };
  const support = {
    compare:["元の数は正の数です。右の数が1より小さければ、かけると小さく、割ると大きくなります。",
      "別の例で、右の数が 4/5 なら、4は5より小さいので 4/5 は1より小さい数です。",
      "別の例では 15 × 4/5 = 12、15 ÷ 4/5 = 18.75。同じ右の数でも、元の15と比べると積は小さく、商は大きくなります。"],
    role:["割る数とその逆数をかけると1になります。割られる数はそのままです。",
      "別の式 4/13 ÷ 3/11 では、割る数は右側の 3/11。11/3 をかけると 3/11 × 11/3 = 1 です。",
      "別の式 4/13 ÷ 3/11。商に 3/11 をかけると 4/13 です。両辺に 11/3 をかけると、商は 4/13 × 11/3 = 44/39 と求められます。"],
    cancel:["積の分子と分母から同じ因数を一つずつ取り除くと、値は同じです。",
      "別の式 14/25 × 5/21 なら、左の分子14と右の分母21を7で割れます。",
      "別の式 14/25 × 5/21。14と21を7で割り、5と25を5で割ると 2/5 × 1/3 = 2/15 です。"],
    convert:["帯分数は、整数の部分も同じ分母で表します。小数は、最後の位を見て10や100などを分母にします。",
      "別の例では 2と3/7 の「2」は 14/7。1.26 の最後は百分の一の位です。",
      "別の例では 2と3/7 = 14/7 + 3/7 = 17/7。1.26 = 126/100 = 63/50 です。どちらも元の数と同じ大きさです。"],
    share:["帯を分けても、全部を合わせた長さは元と同じです。見るのは分けたうちの一つ分です。",
      "別の例で 7/9 を2人で分けるなら、1/9 の一つ一つも半分にできます。",
      "別の例で 7/9 を2人に等しく分けると、一人分は 7/18 です。7/18 を二つ合わせると元の 7/9 に戻ります。"],
    reduced:["分数の大きさを保つには、分子と分母を同じ数で割ります。",
      "別の分数 18/42 では、分子と分母の両方が6で割れます。",
      "別の例 18/42。分子の18と分母の42を6で割ると 3/7。3と7は1以外の共通の約数がないのでここで止めます。"],
  };
  let panel, unitId, index, state;
  const unit = () => units[unitId];
  const storageKey = () => "sansu-hitotsuzutsu-"+unitId+"-v1";
  const stage = () => LessonRuns.order(unit()?.stages[index]);
  const mode = () => state?.recovery?.mode;
  const identify = ([a,b,c,d]) => reduced([a,b])+unit().operator+reduced([c,d]);
  const keyAt = offset => identify(recoveryRow(stage().rows[state.results.length],offset));
  const seenQuestions = () => SansuPractice.lessonHistory(unit().stages.map((entry,i)=>i===index?stage():entry),read(),index,state,identify,
    (_stage,original,offset)=>recoveryRow(original,offset));
  const nextRecovery = () => SansuPractice.advance(state.recovery,keyAt,seenQuestions());
  const solo = () => stage().solo && mode()!=="practice";
  const question = () => {
    const original = stage().rows[state.results.length];
    return problem(unit(),state.recovery?.round ? recoveryRow(original,SansuPractice.variation(state.recovery)) : original);
  };
  const activePhases = () => mode()==="practice" ? practicePhases(question(),state.recovery.issue) : stage().phases;
  const phase = () => activePhases()[state.entries.length];
  const complete = () => state.results.length === stage().rows.length;
  const fresh = () => ({results:[],entries:[],draft:"",choice:"",count:null,level:0,showHint:false,error:"",misses:[],used:[]});
  function read() {
    try { return JSON.parse(LessonRuns.storage.getItem(storageKey())) || {}; } catch { return {}; }
  }
  function save() {
    const all = read();
    all[index] = state;
    try { LessonRuns.storage.setItem(storageKey(),JSON.stringify(all)); } catch {}
  }
  function spoken() {
    if (!stage()) return unit()?.title+"。段階を選ぼう。";
    if (complete()) return "この練習はおわりです。";
    const q = question();
    if (!phase()) return "できました。答えは "+reduced(q.product)+"。";
    return (q.story || q.expression)+"。"+prompts[phase()];
  }
  function button(id,text,classes="quiet-button",attrs="") {
    return '<button type="button" id="fo-'+id+'" data-fo="'+id+'" class="'+classes+'" '+attrs+'>'+text+'</button>';
  }

  function valueFrom(steps, key) {
    const position = steps.indexOf(key);
    return position >= 0 ? state.entries[position] : undefined;
  }
  function countFor(key,q) {
    if (key === phase()) return state.count ?? (key === "unit" ? Math.max(q.b,q.d) : key === "share" ? 1 : 0);
    return valueFrom(activePhases(),key) ?? (key === "share" ? 1 : 0);
  }
  function counter(label,count,max,group=0,min=0) {
    const disabled = yes => yes ? "disabled" : "";
    return '<div class="fo-tools" role="group" aria-label="'+label+'">'+
      button("minus","− 1","quiet-button",'data-guide="choice" aria-label="'+label+'を1減らす" '+disabled(count<=min))+
      '<output aria-live="polite">'+label+' '+count+'</output>'+
      button("plus","＋ 1","quiet-button",'data-guide="choice" aria-label="'+label+'を1増やす" '+disabled(count>=max))+
      (group > 1 ? button("group","一組を置く","quiet-button",disabled(count+group>max || count%group!==0)) : "")+'</div>';
  }
  function areaFigure(q,columns,rows) {
    const cells = Array.from({length:q.b*q.d},(_,i)=>{
      const across = i%q.b < columns;
      const down = Math.floor(i/q.b) < rows;
      return '<span class="'+(across?"fo-across ":"")+(down?"fo-down":"")+'"></span>';
    }).join("");
    return '<figure class="fo-figure"><div class="fo-grid" style="--columns:'+q.b+'" role="img" aria-label="横'+q.b+'列、縦'+q.d+
      '行。横の選択'+columns+'列、縦の選択'+rows+'行">'+cells+'</div>'+
      '<figcaption>全体は1。斜線が横の選択、点が縦の選択。</figcaption></figure>';
  }
  function areaBoard(q,key) {
    const columns=countFor("columns",q), rows=countFor("rows",q);
    return areaFigure(q,columns,rows)+
      (key==="columns" ? counter("横の列",columns,q.b) : key==="rows" ? counter("縦の行",rows,q.d) : "");
  }
  function tape(parts,length,filled=0,group=0) {
    const cells = Array.from({length:parts},(_,i)=>
      '<span class="'+(i<filled?"fo-filled ":"")+(group && i<filled && Math.floor(i/group)%2 ? "fo-alt " : "")+
      (group && i<filled && (i+1)%group===0?"fo-end":"")+'"></span>').join("");
    return '<div class="fo-tape" aria-hidden="true" style="--parts:'+parts+';--width:'+length+'">'+cells+'</div>';
  }
  function divideBoard(q,key) {
    if (key === "share" || stage().phases.includes("share")) {
      const cuts = countFor("share",q);
      return '<figure class="fo-figure"><figcaption>元の帯 '+q.textA+' ／ 全体 1</figcaption><div class="fo-track" role="img" aria-label="元の帯を'+cuts+'等分">'+
        tape(cuts,q.a/q.b,cuts,1)+'</div></figure>'+(key==="share" ? counter("等しい部分",cuts,Math.max(q.c+2,6),0,1) : "");
    }
    const parts = countFor("unit",q);
    if (key === "unit") {
      const scales = [q.b,q.d].map((den,i)=>{
        const label = i ? "一組分 "+q.textB : "元の帯 "+q.textA;
        const amount = i ? q.c/q.d : q.a/q.b;
        return '<figcaption>'+label+'</figcaption><div class="fo-overlay" role="img" aria-label="'+label+'、全体に'+parts+'目盛り">'+
          tape(1,amount,1)+tape(parts,1)+'</div>';
      });
      return '<figure class="fo-figure">'+scales.join("")+'</figure>'+counter("全体の目盛り",parts,q.unitCount+2,0,1)+
        '<p>目盛りを 変えなくても「たしかめる」を おせます。</p>';
    }
    const placed = countFor("groups",q);
    const max = q.unitCount + q.group;
    const denominator = max;
    return '<figure class="fo-figure"><figcaption>元の帯 '+q.textA+'</figcaption><div role="img" aria-label="元の帯は'+q.total+'目盛り">'+
      tape(q.total,q.total/denominator,q.total)+'</div><figcaption>一組分 '+q.textB+'</figcaption>'+
      '<div role="img" aria-label="一組分は'+q.group+'目盛り">'+tape(q.group,q.group/denominator,q.group,q.group)+'</div>'+
      '<figcaption>置いた帯。太い線が一組の区切り。</figcaption><div role="img" aria-label="'+placed+'目盛りを置いた">'+
      tape(denominator,1,placed,q.group)+'</div></figure>'+
      (key==="groups" ? counter("置いた目盛り",placed,max,q.group) : "");
  }
  function questionBody(q,key) {
    const phases = activePhases();
    const hasBoard = phases.some(step=>diagrams.has(step));
    const model = key==="compare" ? GradeSixWorkedExamples.fractionScale(q,tape) :
      hasBoard ? (q.divides ? divideBoard(q,key) : areaBoard(q,key)) : "";
    const position = valueFrom(phases,"cancel");
    let note = "";
    if (position) {
      const outer = position === "outer";
      const by = q.cancel[outer?0:1];
      note = "上下を "+by+" で割ると "+fraction([outer?q.a/by:q.a,outer?q.b:q.b/by])+" × "+
        fraction([outer?q.c:q.c/by,outer?q.d/by:q.d])+" になります。";
    }
    const rawDen = valueFrom(phases,"denominator");
    if (rawDen) note = "分子の積 "+valueFrom(phases,"numerator")+"、分母の積 "+rawDen+"。";
    const converted = valueFrom(phases,"convert");
    if (converted) note = q.convertText+" = "+reduced(q.convert)+(note ? "。"+note : "");
    const flip = valueFrom(phases,"reciprocal");
    if (flip) note += (note ? "。" : "")+q.textA+" ÷ "+q.textB+" = "+reduced([q.a,q.b])+" × "+fraction([q.d,q.c]);
    if (key==="convert") note = "直す数は "+q.convertText+"。";
    if (key==="inverse") note = "商 "+reduced(q.product)+" × 割る数 "+q.textB;
    const options = mode()!=="offer" && choices(q,key);
    const isText = mode()!=="offer" && !options && !diagrams.has(key);
    const equation = !q.story || valueFrom(phases,"operation");
    return (q.story ? '<p id="fo-story" class="fo-story">'+q.story+'</p>' : "")+
      (equation ? '<p class="fo-equation" data-read-question>'+q.expression+'</p>' : "")+
      (note ? '<p data-read-question class="fo-note">'+note+'</p>' : "")+
      '<h3 id="fo-prompt" tabindex="-1">'+prompts[key]+'</h3>'+model+
      (options ? '<div class="fo-options" role="group" aria-labelledby="fo-prompt">'+options.map(([id,label])=>
        button("pick-"+id,label,"quiet-button",'aria-pressed="'+(state.choice===id)+'"')).join("")+'</div>' : "")+
      (isText ? '<label class="fo-input">答え <input type="text" autocomplete="off" maxlength="28" spellcheck="false" id="fo-value" aria-describedby="fo-format"></label>'+
        '<p id="fo-format" class="fo-format">分数は 3/7 の形で入力できます。</p>'+
        '<details class="fo-keyboard"><summary>画面の数字ボタン</summary><div class="fo-keys">'+
        [..."1234567890/."].map(char=>button("key-"+(char==="/"?"slash":char==="."?"dot":char),char)).join("")+
        button("key-delete","1字消す")+'</div></details>' : "");
  }

  function showSupport(q,key) {
    if (solo() || !state.showHint) return "";
    const examples = support[key === "reciprocal" || key === "inverse" ? "role" : key] || models[q.divides ? "divide" : "multiply"];
    const issue = state.error || state.misses.findLast(miss=>miss.phase===key)?.issue;
    const first = issue && !["empty","format","fractionForm"].includes(issue) ? feedback[issue] :
      GradeSixWorkedExamples.cue(key) || feedback[key] || (q.divides ? "割る数に注目し、商の大きさを見当づけよう。" : "分数線の上と下を順にたどろう。");
    const title = ["","見るところ","考え方","別の問題の一手","別の問題の解き方"][state.level];
    return '<aside id="fo-hint-text"><strong>'+title+'</strong><p>'+
      (state.level===1 ? first : examples[state.level-2])+'</p>'+
      (state.level<4 ? button("more","次のヒント") : "")+button("close","ヒントをとじる")+'</aside>';
  }
  function summary() {
    const independent = state.results.filter(result=>result.outcome === "independent").length;
    const assisted = state.results.filter(result=>result.outcome==="assisted" && !result.practice).length;
    const retried = state.results.filter(result=>result.outcome==="retried").length;
    return '<h3 id="fo-prompt" tabindex="-1">この練習はおわり</h3><p>初回に自分でできた問題 '+independent+'問</p>'+
      (assisted ? '<p>支援を使ってできた問題 '+assisted+'問</p>' : "")+
      (retried ? '<p>解き直してできた問題 '+retried+'問</p>' : "")+
      SansuPractice.summary(state.results)+'<div class="action-row">'+(unit().stages[index+1] ? '<a class="back-link" href="#'+unitId+'/'+(index+2)+'">次の段階へ</a>' : "")+
      button("restart","もう一度取り組む")+'</div>';
  }
  function render(focus) {
    const current = stage();
    const finished = complete();
    const q = finished ? null : question();
    const key = finished ? null : phase();
    const accepted = key === undefined;
    const error = state.error;
    const oldKeyboard = panel.querySelector(".fo-keyboard")?.open;
    const recovery = mode();
    const review = recovery==="retry" && state.recovery.repeated;
    const reviewNext = recovery==="practice" && accepted && nextRecovery().repeated;
    const prerequisite = review || reviewNext ?
      '<a class="back-link" href="#'+unitId+'/'+index+'">前の 段階を 練習する</a>' : "";
    const title = recovery==="practice" ? "ヒントつきの 練習" : current.title;
    panel.innerHTML = '<div class="lesson-header"><h2 id="stage-title" tabindex="-1">'+title+'</h2>'+
      '<span class="progress">'+(finished ? current.rows.length : state.results.length+1)+' / '+current.rows.length+' 問</span></div>'+
      (recovery==="retry" ? '<p>'+(review?"もう一度、自分で":"新しい 問題を 自分で")+'</p>' : "")+
      '<a class="back-link" href="#grade/6/'+unitId+'">段階をえらぶ</a>'+
      (finished ? summary() : accepted ?
        '<h3 id="fo-prompt" tabindex="-1">できました</h3><p role="status">'+(q.story ? "答えは " : q.expression+" = ")+
        reduced(q.product)+(q.answerUnit ? " "+q.answerUnit : "")+'。</p>'+
        button("next",reviewNext?"もう一度、自分で":recovery==="practice"?"新しい 問題へ":"次へ","primary")+prerequisite :
        '<form id="fo-form" novalidate>'+questionBody(q,key)+
        (recovery==="offer"?SansuPractice.showAttempt(state.recovery.attempt):"")+
        '<p id="fo-help" role="status">'+(error ? (recovery==="offer"?recoveryCue(q,error):feedback[error]) :
        (state.entries.length ? "ここまで合っています。" : ""))+'</p>'+
        '<div class="action-row">'+(recovery==="offer"?button("practice","練習する","primary"):
          '<button class="primary" type="submit" id="fo-check">たしかめる</button>'+
          (solo() ? '<a class="back-link" href="#grade/6/'+unitId+'">練習する段階へ</a>' : button("hint","ヒント"))+
          button("undo","今の入力を消す","quiet-button",state.draft || state.choice || state.count!==null ? "" : "disabled")+prerequisite)+
        '</div>'+showSupport(q,key)+'</form>');
    if (!finished && !accepted && !solo() && !recovery && !state.results.length && !state.entries.length) {
      const attempt=state;
      const frames=GradeSixWorkedExamples.fraction(q,key,areaFigure,tape);
      GradeSixWorkedExamples.attach(panel.querySelector("#fo-prompt"),frames,()=>{
        if (state!==attempt || !panel.isConnected || attempt.used.some(item=>item.phase===key && item.level===1)) return;
        attempt.used.push({phase:key,level:1});
        save();
      });
    }
    const input = panel.querySelector("#fo-value");
    if (input) {
      input.value = state.draft;
      if (error) input.setAttribute("aria-invalid","true");
      panel.querySelector(".fo-keyboard").open = Boolean(oldKeyboard);
    }
    const target = focus && panel.querySelector("#"+focus);
    if (target && !target.disabled) target.focus({preventScroll:focus!=="fo-prompt" && focus!=="fo-practice"});
    else if (focus) panel.querySelector("#fo-check")?.focus({preventScroll:true});
  }
  function recoveryCue(q,issue) {
    if (q.story) return "何を 求めるかを 読み直して、使う 式を 練習しよう。";
    if (q.convertText) return "帯分数や 小数を 分数に 直してから、計算する 練習を しよう。";
    if (issue==="multiplyInstead" || issue==="divideInstead") return feedback[issue];
    return q.divides ? "割る 数の 逆数と、かけ算に 直した 式を 練習しよう。" :
      "分子どうし、分母どうしの かけ算を 分けて 練習しよう。";
  }

  function submit() {
    const q = question();
    const key = phase();
    if (!key || mode()==="offer") return;
    const value = diagrams.has(key) ? countFor(key,q) : choices(q,key) ? state.choice : state.draft;
    const issue = check(q,key,value);
    if (issue) {
      state.error = issue;
      if (!["empty","format","fractionForm"].includes(issue)) {
        state.misses.push({phase:key,issue});
        if (solo()) {
          SansuPractice.miss(state,issue);
          const attempt=choices(q,key)?.find(([id])=>id===state.choice)?.[1] || state.draft;
          if (!Object.hasOwn(state.recovery,"firstAttempt")) state.recovery.firstAttempt=state.recovery.attempt ?? attempt;
          state.recovery.attempt=attempt;
        } else if (!state.showHint) {
          state.level = Math.max(1,state.level);
          state.showHint = true;
          state.used.push({phase:key,level:state.level});
        }
      }
      save();
      render(mode()==="offer" ? "fo-practice" : panel.querySelector("#fo-value") ? "fo-value" : "fo-check");
      return;
    }
    state.entries.push(value);
    Object.assign(state,{draft:"",choice:"",count:null,error:"",showHint:false,level:0});
    save();
    render(phase() ? "fo-prompt" : "fo-next");
  }

  function interact(event) {
    const control = event.target.closest("[data-fo]");
    if (!control) return;
    const action = control.dataset.fo;
    if (action==="practice" || action==="next" && mode()==="practice") {
      const recovery = nextRecovery();
      state = {...fresh(),results:state.results,previousResults:state.previousResults,seen:state.seen,recovery};
      if (action==="practice") {
        state.showHint=true;
        state.level=1;
        state.used.push({phase:phase(),level:1});
      }
      save();
      render("fo-prompt");
      return;
    }
    if (action === "next") {
      const {results,used,misses,previousResults,seen,recovery} = state;
      const outcome = recovery || used.length ? "assisted" : misses.length ? "retried" : "independent";
      state = {...fresh(),previousResults,seen,results:[...results,{outcome,used,misses,transfer:stage().solo,
        ...SansuPractice.outcome(recovery)}]};
    } else if (action==="restart") {
      state = {...fresh(),previousResults:state.results,seen:seenQuestions()};
    } else if (action==="hint" || action==="more" || action==="close") {
      state.showHint = action !== "close";
      if (state.showHint) {
        state.level = action==="more" ? Math.min(4,state.level+1) : Math.max(1,state.level);
        state.used.push({phase:phase(),level:state.level});
      }
    } else if (action==="undo") {
      Object.assign(state,{draft:"",choice:"",count:null,error:""});
    } else if (action.startsWith("pick-")) {
      state.choice = action.slice(5);
      state.error = "";
    } else if (action.startsWith("key-")) {
      const input = panel.querySelector("#fo-value");
      const key = action.slice(4);
      const start = input.selectionStart, end = input.selectionEnd;
      const cursor = key==="delete" && start===end ? Math.max(0,start-1) : start;
      const char = key==="delete" ? "" : key==="slash" ? "/" : key==="dot" ? "." : key;
      if (input.value.length - (end-cursor) + char.length > input.maxLength) return;
      input.setRangeText(char,cursor,end,"end");
      input.dispatchEvent(new Event("input",{bubbles:true}));
      return;
    } else {
      const q = question(), key = phase();
      state.count = countFor(key,q) + (action==="group" ? q.group : action==="plus" ? 1 : -1);
      state.error = "";
    }
    save();
    render(action==="next" || action==="restart" ? "fo-prompt" : action==="undo" && panel.querySelector("#fo-value") ? "fo-value" :
      action==="close" ? "fo-hint" : control.id);
  }
  function route(app,id,requested,shouldFocus) {
    unitId = id;
    index = requested;
    app.innerHTML = '<section class="lesson-panel fo-lesson"></section>';
    panel = app.firstElementChild;
    if (!stage()) {
      const records = read();
      panel.innerHTML = '<a class="back-link" href="#grade/6">6年生の目次へ</a>'+
        '<h2 id="stage-title" tabindex="-1">'+unit().title+'</h2><ul class="group-menu">'+
        unit().stages.map((step,i)=>'<li><a href="#'+unitId+'/'+(i+1)+'">'+step.title+'</a> <small>'+
        (records[i]?.results.length || 0)+' / '+step.rows.length+' 問</small></li>').join("")+'</ul>';
      if (shouldFocus) panel.querySelector("#stage-title").focus();
      return null;
    }
    const saved = read()[index];
    state = saved || fresh();
    const restored = SansuPractice.restore(state.recovery,keyAt,seenQuestions());
    if (restored!==state.recovery) {
      state.recovery=restored;
      save();
    } else if (!saved) save();
    panel.addEventListener("click",interact);
    function edit(event) {
      if (event.target.id !== "fo-value" || event.isComposing) return;
      state.draft = event.target.value;
      state.error = "";
      event.target.removeAttribute("aria-invalid");
      panel.querySelector("#fo-help").textContent = "";
      const undo = panel.querySelector("#fo-undo");
      if (undo) undo.disabled = !state.draft;
      save();
    }
    panel.addEventListener("input",edit);
    panel.addEventListener("compositionend",edit);
    panel.addEventListener("submit",event=>{ event.preventDefault(); submit(); });
    render(shouldFocus ? "stage-title" : "");
    return index;
  }

  return {route,spoken};
})();
