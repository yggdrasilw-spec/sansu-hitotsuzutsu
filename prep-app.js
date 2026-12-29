"use strict";

const PrepLesson = (() => {
  const { title, stages, followups, problem, issue } = PrepData;
  const key = "sansu-hitotsuzutsu-prep-v1";
  const storage = load();
  const prompts = {
    pick:"2つの 数から、一のくらいの 数字を 1つずつ えらぼう。",
    count:"一の ばらを あわせると、何こ？",
    trade:"ばらを 10こ えらんで、十のくらいへ。10こ なければ、そのまま。",
    write:"十のたばと 一のばらを 数えて、答えの 数字を 入れよう。",
  };
  const feedback = {
    both:"2つの 数から、1つずつ えらぼう。",
    place:"十の たばの 数字を えらんでいるよ。右はしの 数字を 見よう。",
    empty:"空いている わくに 数字を 入れよう。",
    whole:"それは 式ぜんたいの 答え。一の ばらだけを あわせよう。",
    count:"それぞれの 一の ばらを、1回ずつ 数えよう。",
    needsTrade:"ばらが 10こ あるか、もう一度 数えよう。",
    keepLoose:"たばを 作れるのは、ばらが 10こ あるときだよ。",
    ten:"ばらを ぴったり 10こ えらぼう。",
    extraTen:"交かんで ふえた たばも、十のくらいに 入れよう。",
    left:"一のくらいには、今ある ばらの 数が 入るよ。",
    tens:"十の たばを 数えよう。",
  };
  const hints = {
    pick:["2つの 数を 一つずつ 見よう。","右はしは 一の ばらの 数を あらわすよ。","左の 数の 一のくらいに 線を つけたよ。右の 数でも 見つけよう。"],
    count:["えらんだ 数字を 見よう。","2つの 数字の ぶんだけ ばらを 出したよ。あわせて 数えよう。","左の 数の ばらを 先に 数えたよ。そこから 右の ばらを 数えよう。"],
    trade:["一の ばらを 数えよう。","10こで たば1本に なるよ。10こに とどかなければ ばらの ままだよ。","はじめの ばらに 印を つけたよ。そこから 数えてみよう。"],
    write:["十の たばと 一の ばらを 分けて 見よう。","たばを 十の わくに、ばらを 一の わくに 書くよ。何もなければ 0だよ。","十の わくと 一の わくを くらべよう。数字は 自分で 入れよう。"],
  };
  let view, stage, item, say, demo, mode;

  function load() {
    try {
      const saved = JSON.parse(LessonRuns.storage.getItem(key));
      if (saved?.stages && Number.isInteger(saved.resume)) return saved;
    } catch {}
    return { resume:0, stages:{} };
  }

  function save() {
    storage.resume = stage;
    if (mode) (storage.followups ||= {})[mode] = item;
    else storage.stages[stage] = item;
    storage.mode = mode;
    try { LessonRuns.storage.setItem(key, JSON.stringify(storage)); } catch {}
  }

  function fresh(outcomes = []) {
    return { outcomes, step:0, picks:[null,null], number:"", digits:["",""], tiles:[], level:0,
      open:false, error:null, checks:[], done:false };
  }

  const lesson = () => mode ? followups[mode] : stages[stage];
  const phase = () => lesson().phases[item.step];
  const current = () => {
    const row = lesson().rows[item.outcomes.length];
    return row ? problem(row) : null;
  };
  const introductionText=[
    ["27と5の、いちばん 右を 見よう。","27の7と、5の5。どちらも 一の ばらの 数だね。"],
    ["18と9は、一の ばらを あわせると17こ。","10こを 十の たば1本に すると、ばらは7こ。"],
    ["32＋15。十の たばが4本、一の ばらが7こ。","十に4、一に7を 書くと、答えは47。"],
  ];
  const introStep=()=>item.intro??0;
  const showIntro=()=>!mode&&introStep()<2&&!item.done&&!item.outcomes.length&&!item.step&&!item.level&&item.picks.every(p=>p===null);
  function introduction() {
    const placed=introStep()===1;
    const text=introductionText[stage][introStep()];
    const example=stage===0 ? '<p class="prep-partial" data-read-question>2'+(placed?'<mark>7</mark>':'7')+' ＋ '+(placed?'<mark>5</mark>':'5')+'</p>' :
      '<div class="prep-board"><div><strong>十のくらい</strong><div class="prep-rods">'+tile(10).repeat(stage===2?4:placed?2:1)+'</div></div>'+
      '<div><strong>一のくらい</strong><div class="prep-example-loose">'+tile(1).repeat(stage===2||placed?7:17)+'</div></div></div>';
    return '<div class="question"><small>べつの 見本</small><p id="prep-prompt" tabindex="-1" class="prompt">'+text+'</p>'+
      example+button("intro",placed?"れんしゅうへ":["右の 数字を えらぶ","10こを たばに する","答えに 数字を 書く"][stage],
        'class="primary" data-action-cue="action"')+'</div>';
  }

  function spoken() {
    if(showIntro()) return introductionText[stage][introStep()];
    const q = current();
    return q ? q.parts.join(" たす ")+"。"+(item.done ? "できたね。" : prompts[phase()]) : lesson().rows.length+"もん おわったね。";
  }

  function button(action, label, attrs = "") {
    return '<button id="prep-'+action+'" type="button" data-prep="'+action+'" '+attrs+'>'+label+'</button>';
  }

  function expression(q, picking, level) {
    return '<div class="prep-expression" role="group" aria-label="横の 式">'+q.parts.map((part, n) =>
      '<span class="prep-operand">'+Array.from(part, (digit, i) => {
        const chosen = item.picks[n] === i;
        const guide = level >= 3 && n === 0 && i === part.length-1 ? " prep-guide" : "";
        const id = "digit-"+n+"-"+i;
        return picking ? button(id, digit, 'class="option'+guide+'" data-operand="'+n+'" data-index="'+i+
          '" aria-label="'+(n === 0 ? "左" : "右")+'の 数、左から '+(i+1)+'ばんめ、'+digit+'" aria-pressed="'+chosen+'"') :
          '<span class="'+(chosen ? "prep-picked" : "")+'">'+digit+'</span>';
      }).join("")+'</span>').join('<span aria-label="たす">＋</span>')+'</div>';
  }

  function tile(value) {
    return '<span aria-hidden="true" class="place-tile p'+(value === 10 ? "1" : "0")+'"></span>';
  }

  function diagram(q, mode, level) {
    const finished = mode === "after";
    const interactive = mode === "trade";
    return '<div class="prep-board" role="group" aria-label="十と一の 図">'+
      '<div class="prep-tens"><strong>十のくらい</strong><div class="prep-rods" aria-label="たば '+(q.tens+(finished?q.carry:0))+
      '本">'+tile(10).repeat(q.tens)+(finished && q.carry ? '<span class="prep-new">'+tile(10)+'</span>' : "")+'</div></div>'+
      '<div class="prep-ones"><strong>一のくらい</strong><div class="prep-tiles" aria-label="ばら '+(finished?q.left:q.loose)+
      'こ">'+Array.from({length:q.loose}, (_,i) => {
        const picked = item.tiles.includes(i);
        if (finished && (picked || (mode === "solo" && q.carry && i < 10))) return "";
        if (!interactive) return tile(1);
        const guide = level >= 3 && i === 0 ? " prep-guide" : "";
        return button("tile-"+i, tile(1), 'data-tile="'+i+'" class="option'+guide+'" aria-label="ばら '+(i+1)+
          'こめ" aria-pressed="'+picked+'"');
      }).join("")+((finished?q.left:q.loose) ? "" : '<span>0こ</span>')+'</div></div></div>';
  }

  function field(id, value, label, max, placeholder = "") {
    return '<input id="prep-'+id+'" inputmode="numeric" type="text" maxlength="'+max+'" value="'+value+
      '" aria-label="'+label+'" autocomplete="off" placeholder="'+placeholder+'">';
  }

  function work(q, step, level) {
    const partial = q.ones.join(" ＋ ")+' ＝ ';
    if (step === "pick") return '<button type="submit" class="primary" id="prep-check">たしかめる</button>';
    if (step === "count") {
      const tiles = '<div class="prep-count" role="group" aria-label="左と右の 数の ばら">'+q.ones.map((n,i) =>
        '<div aria-label="'+(i===0 ? "左" : "右")+'の 数の ばら '+n+'こ">'+tile(1).repeat(n)+(n?"":"0こ")+
        (i===0 && level>=3 ? '<strong>'+n+'こ</strong>' : "")+'</div>').join("")+'</div>';
      return '<p class="prep-partial">'+partial+field("number",item.number,"あわせた ばらの 数",2)+'</p>'+(level>=2 ? tiles : "")+
        '<button type="submit" class="primary" id="prep-check">たしかめる</button>';
    }
    if (step === "trade") return '<p class="prep-partial" data-read-question>'+partial+q.loose+'（ばら）</p>'+diagram(q,"trade",level)+
      '<p class="prep-selection" aria-live="polite">えらんだ ばら '+item.tiles.length+'こ</p><div class="prep-actions">'+
      button("exchange","十のくらいへ",'class="primary"')+button("keep","そのまま",'class="quiet-button"')+
      button("clear","えらび直す",'class="quiet-button"')+'</div>';
    const aid = mode !== "solo" || level ? diagram(q,"after",level) : "";
    const mark = index => level>=3 && index === (item.error === "left" ? 1 : 0) ? ' class="prep-guide"' : "";
    return aid+'<p class="prep-partial">'+q.parts.join(" ＋ ")+' ＝ </p>'+
      '<div class="prep-answer"><label'+mark(0)+'>十のくらい'+field("tens",item.digits[0],"答えの 十のくらい",1)+
      '</label><label'+mark(1)+'>一のくらい'+field("ones",item.digits[1],"答えの 一のくらい",1)+
      '</label></div><button type="submit" class="primary" id="prep-check">たしかめる</button>';
  }

  function example() {
    const gathered = demo === 1 ? " prep-gathered" : "";
    const quantity = '<span class="prep-example-group'+gathered+'">'+tile(1).repeat(10)+'</span>'+tile(1).repeat(7);
    const tens = tile(10)+(demo === 2 ? '<span class="prep-example-move">'+tile(10)+'</span>' : "");
    const descriptions = ["18 ＋ 9。右はしの 数を たすと、ばらは 17こ。",
      "17この うち、10こを かこむよ。のこりは 7こ。","10こを 十の たば1本に かえると、たばは 2本。18 ＋ 9 ＝ 27。"];
    return '<div class="prep-model"><p>べつの れい</p><p id="prep-model-text">'+descriptions[demo]+'</p>'+
      '<div class="prep-board"><div><strong>十のくらい</strong><div class="prep-rods">'+tens+'</div></div>'+
      '<div><strong>一のくらい</strong><div class="prep-example-loose">'+(demo===2 ? tile(1).repeat(7) : quantity)+'</div></div></div>'+
      '<div class="prep-actions">'+button("demo-back","まえへ",'class="quiet-button"'+(demo===0?" disabled":""))+
      button("demo-next","つぎへ",'class="quiet-button"'+(demo===2?" disabled":""))+'</div></div>';
  }

  function support(step) {
    const level = item.open ? item.level : 0;
    return level ? '<div id="prep-support" class="prep-support" tabindex="-1">'+
      (level === 4 ? example() : '<p>'+hints[step][level-1]+'</p>'+button("more","つぎの ヒント",'class="quiet-button"'))+'</div>' : "";
  }

  function render(focusId) {
    const q = current();
    const level = item.open ? item.level : 0;
    const step = phase();
    const independent = item.outcomes.filter(result => result.every(check => check === 0)).length;
    const total = lesson().rows.length;
    const progress=view.querySelector("#prep-progress");
    progress.hidden=showIntro();
    progress.textContent = q ? (item.outcomes.length+1)+" / "+total : total+"もん おわり";
    let body = "";
    if (!q) {
      const next = stage+1<stages.length ? '<a class="primary" href="#prep/'+(stage+2)+'">つぎの れんしゅう</a>' :
        '<a class="back-link" href="#column/4">ひっ算で くらいを そろえる</a>';
      const options = stage === 2 ? Object.entries(followups).filter(([name])=>name!==mode).map(([name,round])=>
        button("mode-"+name,round.title,'class="quiet-button"')).join("") : "";
      body = '<p id="prep-prompt" data-stage-complete tabindex="-1">じぶんで '+independent+'もん／てだすけあり '+(total-independent)+'もん</p>'+
        '<div class="prep-actions">'+options+next+button("again","もう一度",'class="quiet-button"')+'</div>';
    } else if(showIntro()) {
      body=introduction();
    } else {
      body = '<form id="prep-form"><p id="prep-prompt" tabindex="-1" class="prompt">'+
        (item.done ? "できたね。" : prompts[step])+'</p>'+expression(q,!item.done && step==="pick",level)+
        (item.done ? (q.carry && step==="write" ? diagram(q,"after",0) : "")+
          '<p class="prep-partial" data-read-question>'+(step==="write" ? q.parts.join(" ＋ ")+" ＝ "+q.answer :
            q.ones.join(" ＋ ")+" ＝ "+q.loose+"（ばら）")+'</p>'+
          button("next","つぎへ",'class="primary"') :
          work(q,step,level)+'<p id="prep-result">'+(feedback[item.error] || "")+'</p>'+
          button("hint",item.open ? "ヒントを とじる" : "ヒント",'class="quiet-button" aria-expanded="'+item.open+'"')+
          support(step))+'</form>';
    }
    view.querySelector("#prep-body").innerHTML = (mode ? '<p>'+lesson().title+'</p>'+
      button("mode-main","もとの れんしゅうへ",'class="quiet-button"') : "")+body;
    const status = view.querySelector("#prep-status");
    const announcement = feedback[item.error] || (item.done ? "できたね。" : "");
    if (status.textContent !== announcement) status.textContent = announcement;
    if (focusId) {
      const target = document.getElementById(focusId) || document.getElementById("prep-prompt");
      target?.focus({preventScroll:true});
      if (focusId === "prep-support") target?.scrollIntoView({block:"nearest"});
    }
  }

  function check(action) {
    const error = issue(current(),phase(),item,action);
    if (error) {
      item.error = error;
      item.level = Math.max(1,item.level);
      return "prep-result";
    }
    if (phase() === "trade" && action === "keep") item.tiles = [];
    item.checks.push(item.level);
    item.level = 0;
    item.open = false;
    item.error = null;
    demo = 0;
    if (item.step+1 === lesson().phases.length) {
      item.done = true;
      return "prep-next";
    }
    item.step++;
    return "prep-prompt";
  }

  function onClick(event) {
    const control = event.target.closest("[data-prep]");
    if (!control) return;
    const { prep:action, operand, index, tile:tileIndex } = control.dataset;
    let focusId = control.id;
    if (operand !== undefined) {
      const n = Number(operand), i = Number(index);
      item.picks[n] = item.picks[n] === i ? null : i;
    } else if (tileIndex !== undefined) {
      const i = Number(tileIndex);
      item.tiles = item.tiles.includes(i) ? item.tiles.filter(n => n!==i) : [...item.tiles,i];
    } else if (action === "intro" && showIntro()) {
      item.intro=introStep()+1;
      focusId="prep-prompt";
    } else if (action === "exchange" || action === "keep") {
      focusId = check(action);
    } else if (action === "clear") {
      item.tiles = [];
    } else if (action === "hint") {
      item.open = !item.open;
      if (item.open) {
        item.level = Math.max(item.level,1);
        focusId = "prep-support";
      }
    } else if (action === "more") {
      item.level = Math.min(item.level+1,4);
      if (item.level===4) focusId = "prep-demo-next";
    } else if (action.startsWith("demo-")) {
      demo += action==="demo-next" ? 1 : -1;
      if (demo===2) focusId = "prep-demo-back";
      if (demo===0) focusId = "prep-demo-next";
    } else if (stage === 2 && action.startsWith("mode-")) {
      const next = action.slice(5);
      mode = Object.hasOwn(followups,next) ? next : "";
      item = (mode ? storage.followups?.[mode] : storage.stages[stage]) || fresh();
      demo = 0;
      focusId = "prep-prompt";
    } else if (action === "next" || action === "again") {
      item = fresh(action==="next" ? [...item.outcomes,item.checks] : []);
      if(action==="again") item.intro=2;
      focusId = "prep-prompt";
    }
    save();
    render(focusId === "prep-result" ? control.id : focusId);
    if (focusId === "prep-prompt") say(spoken());
  }

  function route(root, requested, speak, speechAvailable, focus) {
    view = root;
    say = speak;
    stage = Math.min(stages.length-1,Math.max(0,requested ?? storage.resume));
    mode = stage === 2 && Object.hasOwn(followups,storage.mode) ? storage.mode : "";
    item = (mode ? storage.followups?.[mode] : storage.stages[stage]) || fresh();
    demo = 0;
    root.innerHTML = '<div class="unit-bar"><a class="back-link" href="#home">もくじ</a><h1>'+title+'</h1></div>'+
      '<section class="lesson-panel prep-panel" aria-labelledby="stage-title"><div class="lesson-header"><h2 id="stage-title">'+
      lesson().title+'</h2><div id="prep-progress" class="progress"></div></div>'+
      (speechAvailable ? button("listen","よむ",'class="quiet-button"') : "")+'<div id="prep-body"></div><p id="prep-status" class="visually-hidden" role="status"></p></section>'+
      '<details class="steps"><summary>やる ところを えらぶ</summary><div class="step-list">'+stages.map(({title},i) =>
        '<a class="step-button" href="#prep/'+(i+1)+'"'+(stage===i?' aria-current="step"':"")+'>'+title+'</a>').join("")+
      '</div></details>';
    const panel = root.querySelector(".prep-panel");
    panel.addEventListener("click", event => {
      if (event.target.closest("#prep-listen")) say(spoken(),true);
      else onClick(event);
    });
    panel.addEventListener("input", event => {
      const input = event.target;
      input.value = input.value.replace(/[０-９]/g,d => String(d.charCodeAt(0)-65296)).replace(/[^0-9]/g,"").slice(0,input.maxLength);
      if (input.id === "prep-number") item.number = input.value;
      else if (input.id === "prep-tens") item.digits[0] = input.value;
      else if (input.id === "prep-ones") item.digits[1] = input.value;
      save();
    });
    panel.addEventListener("submit", event => {
      event.preventDefault();
      const target = check();
      save();
      render(target === "prep-result" ? "prep-check" : target);
      if (target === "prep-prompt") say(spoken());
    });
    save();
    render(focus ? "prep-prompt" : "");
    if (focus) say(spoken());
    return stage;
  }

  return { route, spoken, resumeIndex:() => storage.resume };
})();
