"use strict";

const StrategyLesson = (() => {
  const {title,stages,sign,expression,target,preferredPair,instruction,work,operationIssue,labels,answerIssue,practiceRows,confirmationRow} = StrategyData;
  const key = "sansu-hitotsuzutsu-strategy-v1";
  const notes = {
    choose:"先に たす 数を 二つ えらぼう。",
    exchange:"ばらが 10こ そろったよ。十の たば 1本に かえよう。",
    adjacent:"順は かえずに、となり合う 二つを えらぼう。",
    reorder:"先に たしたい 二つが となり合うように、カードを 入れかえよう。",
    tens:"一のくらいが 0の 数を 見つけよう。",
    place:"後ろの 数を 見よう。十の まとまりだけを 先に 使うよ。",
    make:"二つの 一のくらいを たして 10に なるかな？",
    divide:"先に 使う 数と、あとで 使う 数の 二つに 分けよう。",
    bridge:"はじめの 数に、えらんだ 分だけ たすか ひくと、何十に なるかな？",
    blank:"□を ぜんぶ うめよう。",
    number:"すうじで 入れよう。",
    middle:"さいしょに 使う 数だけで 計算しよう。",
    rest:"まだ 使って いない 数を 見よう。",
    direction:"ひき算では、のこりの 分も ひこう。",
    end:"さいしょの 計算に、まだ 使って いない 数を つなごう。",
    retry:"もういちど たしかめよう。",
  };
  const examples = {
    pair:"たとえば 18＋7＋12。18と12で30。まだ 使っていない 7を たして 37。",
    tens:"たとえば 10＋9＋60。10と60で70。あとから 9を たして 79。",
    split:"たとえば 63−25。25を20と5に 分ける。63−20は43、43−5は38。",
    add:"たとえば 29＋13。13を1と12に 分ける。29＋1は30、30＋12は42。",
    sub:"たとえば 54−16。16を4と12に 分ける。54−4は50、50−12は38。",
  };
  let panel, stage, index, state, say;
  const original = () => stage && stage.rows[state.results.length];
  const row = () => state?.confirmation ? confirmationRow(original()) : original();
  const solo = () => stage.solo || Boolean(state.confirmation);
  const confirmationKey = () => original()?.confirmation?.join("+");
  const confirmationHistory = "sansu-hitotsuzutsu-strategy-confirmations-v1";
  function seenConfirmations() {
    try {
      const seen=JSON.parse(localStorage.getItem(confirmationHistory));
      return Array.isArray(seen)?seen:[];
    } catch { return []; }
  }
  const canConfirm = () => !extra && !state.confirmation && Boolean(confirmationKey());
  const repeatedConfirmation = () => seenConfirmations().includes(confirmationKey());
  const bundled = () => index===0 && state.exchange!==undefined && !extra && !solo();
  const reordering = () => index===1 && Array.isArray(state.order) && !extra && !solo();
  const takingOnes = () => index===5 && Array.isArray(state.removedOnes) && !extra && !solo();
  const models = [
    {kind:"pair",numbers:[27,13,8], first:"となりの 27と13を 先に まとめよう。"},
    {kind:"pair",numbers:[18,7,12], first:"18と12を 先に たすために、7と12を 入れかえるよ。"},
    {kind:"pair",numbers:[10,9,60], tens:true, first:"一の くらいが 0の 二つを 先に まとめよう。"},
    {kind:"add",numbers:[42,25], first:"25を、何十と いくつに 分けて みよう。"},
    {kind:"add",numbers:[29,13], bridge:true, first:"29から 30まで あと1。13から 1だけ 取ろう。"},
    {kind:"sub",numbers:[54,16], bridge:true, first:"54から 50まで 4。16から 4だけ 先に ひこう。"},
  ];
  const modelStep = () => state.modelExample ?? 0;
  const showExample = q => q && !extra && index<models.length && !state.results.length &&
    state.phase==="work" && !state.wrong && !state.hint && !state.issue && state.undo===null &&
    (q.kind==="pair" ? !state.choice.length : !state.choice) && modelStep()<3;
  const sampleResult = q => work(q,q.kind==="pair" ? preferredPair(q) : target(q));
  function sampleText(q,result) {
    if(!modelStep())return q.first;
    if(modelStep()===1)return "はじめの 答えは "+result.middle+"。まだ 使って いない 数は "+result.rest+"。";
    return result.middle+"から "+result.rest+"を "+(q.kind==="sub" ? "ひいて" : "たして")+"、"+result.end+"だね。";
  }
  const spoken = () => row() ? showExample(row()) ? sampleText(models[index],sampleResult(models[index])) :
    StrategyData.spoken(row()) : stage ? "れんしゅう おしまい。" : title;
  const button = (id,label,primary = false,attrs = "") =>
    '<button type="button" id="strategy-'+id+'" class="'+(primary ? "primary" : "quiet-button")+'" '+attrs+'>'+label+'</button>';
  const fieldId = i => "strategy-value-"+i;
  const practiceKey = "sansu-hitotsuzutsu-strategy-extra-v1";
  let extra;

  function loadExtra() {
    try { return JSON.parse(LessonRuns.storage.getItem(practiceKey)); } catch { return null; }
  }

  function saveExtra() {
    try { LessonRuns.storage.setItem(practiceKey,JSON.stringify(extra)); } catch {}
  }

  function openPractice(source, previous = null) {
    const original = LessonRuns.order(stages[index]).rows[source];
    stage = {...stages[index], solo:false, title:"おなじ やりかたを れんしゅう", rows:practiceRows(original)};
    state = previous || fresh([],state?.keys || false);
    extra = {source,state};
  }

  function closePractice() {
    extra.active = false;
    saveExtra();
    extra = null;
    stage = LessonRuns.order(stages[index]);
    state = load()[index] || fresh();
  }

  function load() {
    try { return JSON.parse(LessonRuns.storage.getItem(key)) || {}; } catch { return {}; }
  }
  function save() {
    if (extra) {
      extra.state = state;
      extra.active = true;
      saveExtra();
      return;
    }
    try { LessonRuns.storage.setItem(key,JSON.stringify({...load(),[index]:state})); } catch {}
  }
  function fresh(results = [],keys = false) {
    const q = stage.rows[results.length];
    return {results,keys,...(index===0?{exchange:false}:index===1?{order:[0,1,2]}:index===5?{removedOnes:[]}:{}),phase:stage.solo ? "answer" : "work",choice:q?.kind === "pair" ? [] : 0,
      undo:null,values:q ? labels(q,stage.solo).map(() => "") : [], field:0,hint:0,level:0,issue:"",wrong:false};
  }
  function splitStrip(q,used=state.choice) {
    const other = q.numbers[1]-used;
    const current = q.numbers[0]+(q.kind === "sub" ? -used : used);
    return '<div class="strategy-strip" aria-hidden="true" style="--used:'+
      (used/q.numbers[1]*100)+'%"><span></span></div>'+
      '<div class="strategy-parts"><strong>先に 使う '+used+'</strong><strong>あとで 使う '+other+'</strong></div>'+
      '<p class="strategy-path">'+q.numbers[0]+' '+sign(q)+' '+used+' ＝ '+current+'</p>';
  }
  function counters(tens,ones) {
    return '<span class="strategy-counters" role="img" aria-label="十のたば '+tens+'本、ばら '+ones+'こ">'+
      '<span class="strategy-rods" aria-hidden="true">'+'<i></i>'.repeat(tens)+'</span>'+
      '<span class="strategy-ones" aria-hidden="true">'+'<i></i>'.repeat(ones)+'</span></span>';
  }
  const quantity = n => counters(Math.floor(n/10),n%10);

  function grouped(q,selected) {
    return q.numbers.map((n,i)=>{
      if(!selected.includes(i))return String(n);
      return (i===selected[0]?"（":"")+n+(i===selected.at(-1)?"）":"");
    }).join(" ＋ ");
  }

  function example() {
    const q=models[index], result=sampleResult(q), step=modelStep();
    const pair=q.kind==="pair";
    const selected=pair&&step ? preferredPair(q) : [];
    const sampleOrder=index===1 && step?[0,2,1]:q.numbers.map((_,i)=>i);
    const image=pair ? '<div class="strategy-tiles strategy-sample-tiles">'+sampleOrder.map(i=>
      '<span'+(selected.includes(i)?' data-grouped'+(index===0?' data-bundled':''):'')+'>'+
      q.numbers[i]+(index<=1?quantity(q.numbers[i]):"")+'</span>').join("")+'</div>'+
      (step ? (index===0 ? '<p data-read-question>'+grouped(q,selected)+'</p>'+quantity(result.middle):
        index===1?'<p data-read-question>（18 ＋ 12）＋ 7</p>':"")+
        '<p data-read-question>（'+result.first.join(" ＋ ")+'）＝ '+result.middle+'</p>' : "") :
      index===5?'<p>のこっている 数</p>'+quantity(step?result.middle:q.numbers[0])+
        (step?'<p>先に とった 分</p>'+quantity(result.used):""):
      step ? splitStrip(q,result.used) : '<p class="strategy-whole">'+q.numbers[1]+'を 分ける</p>';
    return '<small>べつの お手本</small><h3 id="strategy-prompt" tabindex="-1">'+sampleText(q,result)+'</h3>'+
      '<div class="strategy-model strategy-example"><p data-read-question>'+expression(q)+'</p>'+image+
      (step===2?'<p class="strategy-path">'+result.middle+' '+sign(q)+' '+result.rest+' ＝ '+result.end+'</p>':"")+
      button("example",step===2?"れんしゅうへ":step?"のこりも 計算する":pair?"二つを まとめる":"先に 使う 数を 分ける",true)+'</div>';
  }
  const movablePair = selected => selected.length===2 && Math.abs(selected[0]-selected[1])===1;

  function bundleWork(q) {
    const chosen=[...state.choice].sort((a,b)=>a-b);
    if(chosen.length!==2)return '<p>二つの 数を えらぶと、ここに まとまるよ。</p>';
    if(!movablePair(chosen))return '<p>'+notes.adjacent+'</p>';
    const nums=chosen.map(i=>q.numbers[i]);
    const tens=nums.reduce((sum,n)=>sum+Math.floor(n/10),0);
    const ones=nums.reduce((sum,n)=>sum+n%10,0);
    return '<p class="strategy-path">'+grouped(q,chosen)+'</p>'+
      '<p>先に まとめる 二つ</p>'+counters(tens+Number(state.exchange),state.exchange?0:ones)+
      (state.exchange?'<p role="status">ばら10こを 十のたば1本に かえたよ。</p>':
        ones===10?button("exchange","ばら10こを 十のたば1本に かえる",true):"");
  }

  function orderExpression(q) {
    const selected=state.choice.map(i=>state.order.indexOf(i)).sort((a,b)=>a-b);
    const arranged={numbers:state.order.map(i=>q.numbers[i])};
    return movablePair(selected)?grouped(arranged,selected):expression({...q,numbers:arranged.numbers});
  }

  function reorderBoard(q) {
    return '<p data-action-cue="tap">カードを 入れかえ、となり合った 二つを おそう。</p>'+
      '<div id="strategy-tiles" class="strategy-tiles" tabindex="-1">'+state.order.map((id,slot)=>
        button("tile-"+id,q.numbers[id]+quantity(q.numbers[id]),false,
          'data-tile="'+id+'" aria-label="'+(slot+1)+'ばんめ '+q.numbers[id]+
          '" aria-pressed="'+state.choice.includes(id)+'"')).join("")+'</div>'+
      '<p class="strategy-path" id="strategy-move" role="status">'+orderExpression(q)+'</p>'+
      '<div class="strategy-actions">'+button("swap-left","左と まんなかを 入れかえる")+
        button("swap-right","まんなかと 右を 入れかえる")+'</div>';
  }

  function onesStatus(q) {
    const [start,subtract]=q.numbers;
    const taken=state.removedOnes.length;
    return '<p>先に とった 分：'+taken+'こ</p>'+
      '<p>あとで ひく 分：'+subtract+' − '+taken+'</p>'+
      (taken===start%10?'<p>ばらが なくなり、十の たばだけに なったよ。</p>':"");
  }

  const oneLabel=(id,taken)=>(id+1)+"ばん目の ばらを "+(taken?"もどす":"とる");

  function subtractBoard(q) {
    const start=q.numbers[0];
    return '<p data-action-cue="tap">はじめの 数から ばらを おして 取ろう。おし直すと もどるよ。</p>'+
      quantity(start-start%10)+'<div class="strategy-take-ones" role="group" aria-label="はじめの 数の ばら">'+
      Array.from({length:start%10},(_,i)=>{
        const taken=state.removedOnes.includes(i);
        return button("take-"+i,'<span aria-hidden="true">'+(taken?"↶":"●")+'</span>',false,
          'data-take-one="'+i+'" aria-pressed="'+taken+'" aria-label="'+oneLabel(i,taken)+'"');
      }).join("")+'</div>'+
      '<div id="strategy-move" role="status">'+onesStatus(q)+'</div>';
  }

  function model(q) {
    const pair = q.kind === "pair";
    const selected = state.choice;
    const interactive = takingOnes()?subtractBoard(q):reordering()?reorderBoard(q):pair ?
      '<p>数を 二つ なぞるか、おそう。</p><div id="strategy-tiles" class="strategy-tiles">'+q.numbers.map((n,i) =>
        button("tile-"+i,n+(bundled()?quantity(n):""),false,'data-tile="'+i+'" aria-label="'+(i+1)+'ばんめ '+n+'" aria-pressed="'+selected.includes(i)+'"'+
          (bundled()&&movablePair(selected)&&selected.includes(i)?' data-bundled':""))).join("")+'</div>'+
      (bundled()?'<div id="strategy-move">'+bundleWork(q)+'</div>':'<p id="strategy-move">'+pairReadout(q)+'</p>') :
      '<div id="strategy-move">'+splitStrip(q)+'</div><p data-action-cue="action">ボタンで 1こずつ 動かして 分けよう。</p>'+
      '<div class="strategy-actions">'+button("less","← 1 もどす")+button("more","1 うごかす →")+'</div>';
    return '<div class="strategy-model">'+interactive+
      button("undo","ひとつ もどす",false,'aria-disabled="'+(state.undo === null && !state.undoOrder)+'"')+'</div>';
  }
  function pairReadout(q) {
    const used = state.choice.map(i => q.numbers[i]);
    const rest = q.numbers.filter((_,i) => !state.choice.includes(i));
    return used.length ? '先に たす '+used.join(' ＋ ')+(used.length === 2 ? ' ＝ '+(used[0]+used[1]) : '')+
      ' ／ あとで たす '+rest.join('、') : "えらんだ 数が ここに ならぶよ。";
  }
  function equations(q) {
    const selected=reordering()?state.order.filter(i=>state.choice.includes(i)):
      bundled()?[...state.choice].sort((a,b)=>a-b):state.choice;
    const result = work(q,selected);
    const first = result.first?.join(" ＋ ") || q.numbers[0]+" "+sign(q)+" "+result.used;
    const model=takingOnes()?'<p class="strategy-path">'+q.numbers[1]+' ＝ '+state.choice+' ＋ □</p>':
      reordering()?'<p class="strategy-path">'+expression(q)+' ＝ '+orderExpression(q)+'</p>':
      bundled()?'<p class="strategy-path">'+grouped(q,selected)+'</p>'+quantity(result.middle):"";
    return model+
      '<p class="strategy-path">'+first+' ＝ □ <span>→</span> □ '+sign(q)+' □ ＝ □</p>';
  }
  function form(q) {
    return '<form class="ruler-form">'+(solo() ? "" : equations(q))+
      '<div class="strategy-fields">'+labels(q,solo()).map((label,i) =>
        '<label><span>'+label+'</span><input id="'+fieldId(i)+'" type="text" '+(solo() && i === 0 && q.kind === "pair" ? "" : 'inputmode="numeric" ')+
        'autocomplete="off" maxlength="36"></label>').join("")+'</div>'+
      (state.keys ? '<div class="ruler-keys" aria-label="すうじボタン">'+
        [1,2,3,4,5,6,7,8,9,0].map(n => button("digit-"+n,n)).join("")+
        (solo() && q.kind === "pair" ? button("plus","＋") : "")+button("erase","けす")+'</div>' : "")+
      '<button type="submit" class="primary" id="strategy-check">たしかめる</button>'+
      button("keys",state.keys ? "すうじボタンを とじる" : "すうじボタン",false,'aria-expanded="'+state.keys+'"')+'</form>';
  }
  function help(q) {
    const pair = q.kind === "pair";
    const answer = state.phase === "answer";
    if (state.hint === 1) {
      if(takingOnes()&&!answer)return "十の たばは そのまま。ばらを 取って、十の たばだけに しよう。";
      return notes[state.issue] || (answer ? "先に 使った 数を 見よう。" : instruction(q));
    }
    if (state.hint === 2) return pair ? index===0?"数の 順は そのまま。となりの 二つを 先に たし、のこりも たそう。":
      "数の 順を かえても、三つ とも 使うよ。先に たす 二つと、あとで たす 一つに 分けよう。" :
      "二つに 分けても、合わせると 後ろの 数と 同じ。先に 使う 分と、あとで 使う 分を 見よう。";
    if (state.hint === 3) return answer ? "太い わくの □から 入れよう。さいしょの 計算、まだ 使って いない 数、答えの じゅんだよ。" :
      pair ? "太い わくの 二つを えらぼう。" : takingOnes() ?
        (state.choice===target(q)?"ばらは 全部 取れたよ。たしかめよう。":"太い わくの ばらを おして 取ろう。"):
        "太い わくの ボタンで「先に 使う 数」を "+target(q)+"に しよう。";
    return index===0?"たとえば （27＋13）＋8。ばら10こを たば1本に かえると、先に たす 二つで40。あとで8を たすよ。":
      examples[pair ? q.tens ? "tens" : "pair" : q.bridge ? q.kind : "split"];
  }
  function guide(q) {
    panel.querySelectorAll("[data-guide]").forEach(el => el.removeAttribute("data-guide"));
    if (state.hint !== 3) return;
    let ids;
    if (state.phase === "answer") {
      const at = {rest:1,end:2,direction:2}[state.issue] || 0;
      ids = [fieldId(at)];
    } else if (q.kind === "pair") {
      ids = preferredPair(q).map(i => "strategy-tile-"+i);
    } else if(takingOnes() && state.choice!==target(q)) {
      ids=Array.from({length:q.numbers[0]%10},(_,i)=>i).filter(i=>!state.removedOnes.includes(i)).map(i=>"strategy-take-"+i);
    } else {
      ids = ["strategy-"+(state.choice === target(q) ? "check" : state.choice < target(q) ? "more" : "less")];
    }
    ids.forEach(id => panel.querySelector("#"+id)?.setAttribute("data-guide",""));
  }
  function render(focus) {
    const q = row();
    let body;
    if (!q) {
      const independent = state.results.filter(result => !result.wrong && !result.level).length;
      body = '<h3 id="strategy-prompt" tabindex="-1">れんしゅう おしまい</h3><p>はじめに じぶんで できた もんだいは '+
        independent+' / '+state.results.length+' もん。</p>'+
        (state.results.some(result=>result.confirmation) ? '<p>別の 問題を 一度で できたのは '+
          state.results.filter(result=>result.confirmation && !result.confirmation.wrong && !result.confirmation.repeated).length+' もん。</p>' : "")+
        button("restart","はじめから");
    } else if(showExample(q)) body=example();
    else {
      const done = state.phase === "done";
      const offer=done && canConfirm();
      body = '<small class="carry-progress">'+(state.confirmation?(state.confirmationRepeated?"もう一度 自分で":"別の 問題を 自分で"):(state.results.length+1)+' / '+stage.rows.length+' もん')+'</small>'+
        '<h3 id="strategy-prompt" class="carry-prompt" tabindex="-1">'+expression(q)+'</h3>'+
        (q.scene ? '<p>'+q.scene+'</p>' : '')+
        (done ? '<p class="ruler-result" role="status">できたね。答えは '+(q.kind === "sub" ?
          q.numbers[0]-q.numbers[1] : q.numbers.reduce((a,b) => a+b))+'。</p>'+
          (offer?button("independent",repeatedConfirmation()?"もう一度 自分で":"別の 問題を 自分で",true):"")+
          button("next",state.results.length+1 === stage.rows.length ? "きろくを みる" : "つぎの もんだい",!offer) :
          '<p class="strategy-instruction">'+instruction(q)+'</p>'+
          (state.phase === "work" ? model(q)+button("check","たしかめる",!bundled()||state.exchange) : form(q)))+
        '<p class="carry-status" id="strategy-status" role="status">'+(!state.hint ? notes[state.issue] || "" : "")+'</p>'+
        (!done && !solo() ? button("hint",state.hint ? "ヒントを とじる" : "ヒント",false,'aria-expanded="'+!!state.hint+'"')+
          (state.hint ? '<div class="carry-help" id="strategy-help" tabindex="-1"><p>'+help(q)+'</p>'+
            (state.hint < 4 ? button("hint-more",state.hint === 3 ? "べつの れい" : "つぎの ヒント") : "")+'</div>' : "") : "")+
        (!done && stage.solo && state.wrong ? button("practice","べつの 2もんで れんしゅう") : "");
    }
    panel.innerHTML = '<a class="back-link" href="#strategy">れんしゅうを えらぶ</a><h2 id="stage-title" tabindex="-1">'+stage.title+'</h2>'+
      (extra ? button("practice-close","もとの もんだいに もどる",state.results.length===stage.rows.length) : "")+body;
    panel.querySelectorAll(".strategy-fields input").forEach((input,i) => {
      input.value = state.values[i];
      input.toggleAttribute("data-target",state.keys && i === state.field);
    });
    if (q) guide(q);
    if (focus) (panel.querySelector("#"+focus) || panel.querySelector("#strategy-prompt")).focus({preventScroll:focus !== "strategy-help"});
  }
  function refresh(q) {
    const move = panel.querySelector("#strategy-move");
    if (q.kind === "pair") {
      panel.querySelectorAll("[data-tile]").forEach(el => {
        const chosen=state.choice.includes(Number(el.dataset.tile));
        el.setAttribute("aria-pressed",String(chosen));
        el.toggleAttribute("data-bundled",bundled() && chosen && movablePair(state.choice));
      });
      if (bundled()) move.innerHTML = bundleWork(q);
      else move.textContent = reordering()?orderExpression(q):pairReadout(q);
    } else if(takingOnes()) {
      panel.querySelectorAll("[data-take-one]").forEach(el=>{
        const id=Number(el.dataset.takeOne), taken=state.removedOnes.includes(id);
        el.setAttribute("aria-pressed",String(taken));
        el.setAttribute("aria-label",oneLabel(id,taken));
        el.firstElementChild.textContent=taken?"↶":"●";
      });
      move.innerHTML=onesStatus(q);
    } else {
      move.innerHTML = splitStrip(q);
    }
    panel.querySelector("#strategy-undo").setAttribute("aria-disabled",String(state.undo === null && !state.undoOrder));
    panel.querySelector("#strategy-status").textContent = "";
    const hint = panel.querySelector("#strategy-help p");
    if (hint) hint.textContent = help(q);
    guide(q);
    save();
  }
  function change(choice,record = true) {
    if (record) state.undo = state.choice;
    state.choice = choice;
    if (bundled()) state.exchange = false;
    state.issue = "";
    refresh(row());
  }
  function toggleTile(i) {
    const current = state.choice;
    return current.includes(i) ? current.filter(n => n !== i) : current.length === 2 ? [i] : [...current,i];
  }
  function judge() {
    if (state.phase === "done") return;
    const q = row();
    const working = state.phase === "work";
    const separated=bundled() && state.choice.length===2 && !movablePair(state.choice);
    const ungrouped=reordering() && state.choice.length===2 && !movablePair(state.choice.map(i=>state.order.indexOf(i)));
    const issue = working ? (separated?"adjacent":ungrouped?"reorder":operationIssue(q,state.choice)) ||
      (bundled()&&!state.exchange?"exchange":"") :
      answerIssue(q,state.values,solo(),state.choice);
    if (issue) {
      state.wrong = true;
      state.issue = solo() ? "retry" : issue;
      if (!solo()) state.hint = 1;
      state.level = Math.max(state.level,state.hint);
      save();
      render(solo() ? "strategy-check" : "strategy-help");
      say(notes[state.issue]);
      return;
    }
    Object.assign(state,{phase:working ? "answer" : "done",hint:0,issue:""});
    save();
    render(working ? fieldId(0) : canConfirm() ? "strategy-independent" : "strategy-next");
    say(working ? "さいしょの 計算から 入れよう。" : "できたね。");
  }
  function edit(input) {
    state.values[Number(input.id.slice(-1))] = input.value;
    panel.querySelector("#strategy-status").textContent = "";
    save();
  }
  function digit(action) {
    const input = panel.querySelector("#"+fieldId(state.field));
    const erase = action === "erase";
    const end = input.selectionEnd;
    const start = erase && input.selectionStart === end ? Math.max(0,end-1) : input.selectionStart;
    const value = erase ? "" : action === "plus" ? "＋" : action.slice(-1);
    if (input.value.length-(end-start)+value.length > input.maxLength) return;
    input.setRangeText(value,start,end,"end");
    edit(input);
  }
  function click(event) {
    const el = event.target.closest("button[id^=strategy-]");
    if (!el || el.type === "submit") return;
    const action = el.id.slice(9);
    let focus = el.id;
    if (action.startsWith("tile-")) { change(toggleTile(Number(el.dataset.tile))); return; }
    if (action.startsWith("take-") && takingOnes() && state.phase==="work") {
      const id=Number(el.dataset.takeOne), previous=state.removedOnes;
      state.undoOnes=previous;
      state.removedOnes=previous.includes(id)?previous.filter(i=>i!==id):[...previous,id];
      change(state.removedOnes.length);
      return;
    }
    if (action.startsWith("digit-") || action === "plus" || action === "erase") { digit(action); return; }
    switch (action) {
      case "example":
        if(!showExample(row()))return;
        state.modelExample=modelStep()+1;focus="strategy-prompt";
        break;
      case "check": judge(); return;
      case "exchange":
        if(!bundled() || state.phase!=="work" || state.exchange || operationIssue(row(),state.choice))return;
        state.exchange=true;state.issue="";focus="strategy-check";break;
      case "more":
      case "less": {
        const n = state.choice+(action === "more" ? 1 : -1);
        if (n >= 0 && n <= row().numbers[1]) change(n);
        return;
      }
      case "swap-left":
      case "swap-right": {
        if(!reordering() || state.phase!=="work")return;
        const a=action==="swap-left"?0:1, b=a+1;
        state.undoOrder=state.order;
        const order=[...state.order];
        [order[a],order[b]]=[order[b],order[a]];
        Object.assign(state,{order,undo:null,issue:""});
        break;
      }
      case "undo": {
        if (reordering() && state.undo===null && state.undoOrder) {
          Object.assign(state,{order:state.undoOrder,undoOrder:null,issue:""});
          focus="strategy-tiles";
          break;
        }
        if (bundled() && state.exchange) {
          state.exchange=false;state.issue="";refresh(row());return;
        }
        if (state.undo === null) return;
        if(takingOnes() && state.undoOnes) {
          state.removedOnes=state.undoOnes;
          state.undoOnes=null;
        }
        const previous = state.undo;
        state.undo = null;
        change(previous,false);
        return;
      }
      case "hint":
        state.hint = state.hint ? 0 : 1;
        if (state.hint) focus = "strategy-help";
        break;
      case "hint-more": state.hint++; focus = "strategy-help"; break;
      case "keys": state.keys = !state.keys; break;
      case "independent": {
        if(state.phase!=="done" || !canConfirm())return;
        const evidence={level:state.level,wrong:state.wrong};
        const repeated=repeatedConfirmation();
        if(!repeated)try { localStorage.setItem(confirmationHistory,JSON.stringify([...seenConfirmations(),confirmationKey()])); } catch {}
        state={...fresh(state.results,state.keys),phase:"answer",confirmation:evidence,confirmationRepeated:repeated,
          values:labels(confirmationRow(original()),true).map(()=>"")};
        focus="strategy-prompt";
        break;
      }
      case "next": {
        if(state.phase!=="done")return;
        const outcome={level:state.level,wrong:state.wrong};
        const evidence=state.confirmation?{...state.confirmation,confirmation:{...outcome,repeated:state.confirmationRepeated}}:outcome;
        state = fresh([...state.results,evidence],state.keys);
        focus = "strategy-prompt";
        break;
      }
      case "practice": {
        const source = state.results.length;
        const previous = loadExtra();
        openPractice(source,previous?.source===source ? previous.state : null);
        focus = "strategy-prompt";
        break;
      }
      case "practice-close":
        closePractice();
        focus = "strategy-check";
        break;
      case "restart": state = fresh([],state.keys); state.modelExample=3; focus = "strategy-prompt"; break;
      default: return;
    }
    state.level = Math.max(state.level,state.hint);
    save();
    render(focus);
    if (focus === "strategy-prompt") {
      panel.querySelector("#strategy-prompt").scrollIntoView({block:"nearest"});
      say(spoken());
    }
  }
  function bindInputs() {
    let trace;
    let suppressTileClick = false;
    panel.addEventListener("pointerdown",event => {
      const tile = event.target.closest("[data-tile]");
      if (tile && event.isPrimary && event.button === 0) {
        suppressTileClick = false;
        trace = {id:event.pointerId,first:Number(tile.dataset.tile),last:null};
        tile.setPointerCapture(event.pointerId);
      }
    });
    panel.addEventListener("pointermove",event => {
      if (trace?.id !== event.pointerId) return;
      const tile = document.elementFromPoint(event.clientX,event.clientY)?.closest("[data-tile]");
      if (!tile) return;
      const end = Number(tile.dataset.tile);
      if (end === trace.first || end === trace.last) return;
      change([trace.first,end],trace.last === null);
      trace.last = end;
      suppressTileClick = true;
    });
    for (const type of ["pointerup","pointercancel","lostpointercapture"]) panel.addEventListener(type,event => {
      if (trace?.id !== event.pointerId) return;
      if (type === "pointercancel" && trace.last !== null) {
        const previous = state.undo;
        state.undo = null;
        change(previous,false);
      }
      trace = null;
    });
    // A pointer click after a trace lands on the captured start tile. Keyboard clicks are unaffected.
    panel.addEventListener("click",event => {
      if (event.target.closest("[data-tile]") && event.detail && suppressTileClick) return;
      click(event);
    });
    const onInput = event => {
      const input = event.target;
      if (input.matches(".strategy-fields input") && !event.isComposing) edit(input);
    };
    panel.addEventListener("input",onInput);
    panel.addEventListener("compositionend",onInput);
    panel.addEventListener("focusin",event => {
      if (!event.target.matches(".strategy-fields input")) return;
      state.field = Number(event.target.id.slice(-1));
      panel.querySelector("[data-target]")?.removeAttribute("data-target");
      if (state.keys) event.target.setAttribute("data-target","");
      save();
    });
    panel.addEventListener("submit",event => { event.preventDefault(); judge(); });
  }
  function route(app,requested,speak,shouldFocus) {
    say = speak;
    stage = null;
    extra = null;
    app.innerHTML = '<section class="lesson-panel carry-lesson ruler-lesson strategy-lesson" aria-label="'+title+'"></section>';
    panel = app.firstElementChild;
    const saved = load();
    if (requested === undefined) {
      panel.innerHTML = '<a class="back-link" href="#home">もくじへ</a><h2 id="stage-title" tabindex="-1">'+title+'</h2>'+
        '<ul class="group-menu">'+stages.map((s,i) => '<li><a href="#strategy/'+(i+1)+'">'+s.title+'</a> <small>'+
          (saved[i]?.results.length || 0)+' / '+s.rows.length+'もん</small></li>').join("")+'</ul>'+
        '<details><summary>おさらい</summary><p><a href="#make-ten">10を つくろう</a></p>'+
        '<p><a href="#three">3つの かずの けいさん</a></p><p><a href="#review">2年生の まとめ</a></p></details>';
      if (shouldFocus) panel.querySelector("#stage-title").focus({preventScroll:true});
      return null;
    }
    index = Math.max(0,Math.min(stages.length-1,requested));
    stage = LessonRuns.order(stages[index]);
    state = saved[index] || fresh();
    const previous = stage.solo && loadExtra();
    if (previous?.active && previous.source === state.results.length && row()) openPractice(previous.source,previous.state);
    bindInputs();
    render(shouldFocus ? "stage-title" : "");
    if (shouldFocus) say(spoken());
    return index;
  }
  return {route,spoken};
})();
