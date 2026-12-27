"use strict";

const DiagramLesson = (() => {
  const { title, roles, stages, problem } = DiagramData;
  const key = "sansu-hitotsuzutsu-diagram-v1";
  const phases = ["ぜんぶ", "図", "式", "計算"];
  const storage = read();
  let view, index, item, say, sound, message;

  function read() {
    try {
      const saved = JSON.parse(LessonRuns.storage.getItem(key));
      if (saved?.stages) return saved;
    } catch {}
    return { resume: 0, stages: {} };
  }

  function save() {
    storage.resume = index;
    storage.stages[index] = item;
    try { LessonRuns.storage.setItem(key, JSON.stringify(storage)); } catch {}
  }

  function fresh(outcomes = []) {
    return { outcomes, phase: 0, whole: null, slots: [null, null, null], card: null,
      equation: null, number: "", level: 0, open: false, demo: 0,
      marks: [], aids: [], checks: [] };
  }

  // Each example places the unknown in the same part as its lesson, with separate quantities.
  const introductions = [
    {parts:[6,4], names:["あとの 数","はじめの 数","入れた 数"], blank:0, story:"はじめは6こ。4こ 入れたよ。あとは 何こかな。", clue:"入れた あとが ぜんぶ。上の 帯に □を おこう。"},
    {parts:[7,5], names:["あとの 数","はじめの 数","入れた 数"], blank:2, story:"はじめは7こ。入れた あとは12こ。何こ 入れたかな。", clue:"12こが ぜんぶ。下の「入れた 数」に □を おこう。"},
    {parts:[8,4], names:["あとの 数","はじめの 数","入れた 数"], blank:1, story:"4こ 入れると12こに なったよ。はじめは 何こかな。", clue:"12こが ぜんぶ。下の「はじめの 数」に □を おこう。"},
    {parts:[9,4], names:["はじめの 数","あとの 数","出した 数"], blank:1, story:"はじめは13こ。4こ 出したよ。あとは 何こかな。", clue:"出す まえの13こが ぜんぶ。下の「あと」に □を おこう。"},
    {parts:[8,5], names:["はじめの 数","あとの 数","出した 数"], blank:2, story:"はじめは13こ。出した あとは8こ。何こ 出したかな。", clue:"13こが ぜんぶ。下の「出した 数」に □を おこう。"},
    {parts:[9,5], names:["はじめの 数","あとの 数","出した 数"], blank:0, story:"5こ 出すと9こに なったよ。はじめは 何こかな。", clue:"出した5こと、のこった9こ。出す まえの 上の 帯に □を おこう。"},
  ];
  const introStep = () => item.intro ?? 0;
  const showIntro = () => Boolean(introductions[index])&&introStep()<2&&item.outcomes.length===0&&
    item.phase===0&&item.whole===null&&item.aids.length===0;

  function intro() {
    const sample=introductions[index], placed=introStep()===1, [left,right]=sample.parts;
    const counts=[left+right,left,right];
    const slots=sample.names.map((name,i)=>{
      const unknown=i===sample.blank;
      const cls=unknown&&placed?" diagram-target":"";
      return '<div class="diagram-slot'+cls+'"><span>'+name+'</span><strong>'+
        (unknown?(placed?"□":"…"):counts[i]+"こ")+'</strong></div>';
    }).join("");
    return '<div class="question"><small>べつの お話の 見本</small><h3 id="diagram-prompt" tabindex="-1">'+
      (placed?sample.clue:sample.story)+'</h3><div class="diagram-band" role="group" aria-label="ぜんぶと 2つの 部分" style="grid-template-columns:'+
      left+'fr '+right+'fr">'+slots+'</div><button type="button" id="diagram-intro-next" data-diagram="intro" data-action-cue="action" class="primary">'+
      (placed?"れんしゅうへ":"聞かれた 数に □を おく")+'</button></div>';
  }

  function current() {
    return item.outcomes.length < stages[index].rows.length ? problem(stages[index], item.outcomes.length) : null;
  }

  function spoken() {
    const q = current();
    if(showIntro()) return introStep() ? introductions[index].clue : introductions[index].story;
    return q ? q.subject+"。"+q.order.map(role => q.sentences[role]).join("") : "";
  }

  function cardText(q, role) {
    return role === q.unknown ? "□" : q.values[role]+q.unit;
  }

  function slotNames(q) {
    return ["ぜんぶ · "+roles[q.whole], roles[q.slots[1]], q.direction === 1 ? "ふえた 分" : "へった 分"];
  }

  function target(q) {
    return q.slots.findIndex((role, slot) => item.slots[slot] !== role);
  }

  function guide(q) {
    const increasing = q.direction === 1;
    const part = increasing ? "ふえた 分" : "へった 分";
    if (item.phase === 0) {
      return [
        "「はじめ」と「あと」。"+part+"も 入って いるのは どちら？",
        increasing ? "あとに ある ものを 思いうかべよう。はじめから あった 分と、入れた 分が あるよ。図で ぜんぶに なる 数を えらぼう。" :
          "へった 分は、どちらの ときに あった？ その 分も ふくむ 数を えらぼう。",
        "見本：ぜんぶの 帯は「"+roles[q.whole]+"」。下の 2つの 部分を ふくむよ。"
      ][Math.min(item.level,3)-1];
    }
    if (item.phase === 1) {
      const slot = target(q);
      if (slot < 0) return "図の ならびが できたね。たしかめよう。";
      const name = slotNames(q)[slot];
      const role = q.slots[slot];
      return [
        name+"の わくを 見よう。お話の どの 数が 入る？",
        "色の ついた 文から "+(role === q.unknown ? "聞いている 数の □" : "数の カード")+"を えらんで、囲んだ わくに おこう。",
        "見本：この わくには「"+cardText(q,role)+"」。カードを 取って おこう。"
      ][Math.min(item.level,3)-1];
    }
    if (item.phase === 2) {
      return [
        "図の □を 見よう。ぜんぶ と 部分の どちらに ある？",
        q.unknown === q.whole ? "下の 2つの 部分を あわせると、上の ぜんぶに なるよ。" :
          "上の ぜんぶから、数が わかる 部分を のぞくと、□の 部分が のこるよ。",
        q.unknown === q.whole ? "式の はじめに、下の どちらかの 数を 書くよ。" : "式の はじめに、上の ぜんぶの 数を 書くよ。"
      ][Math.min(item.level,3)-1];
    }
    return [
      "えらんだ 式の しるしを 見て、もう一度 計算しよう。",
      "1つ目の 数を 十と 一に 分けて、2つ目の 数を たすか、ひこう。",
      "計算した 数が 入る 場所は 図の □。ほかの 2つの 数と あうか たしかめよう。"
    ][Math.min(item.level,3)-1];
  }

  function demo(q) {
    const increasing = q.direction === 1;
    const inside = increasing ? item.demo === 2 : item.demo !== 2;
    const description = (increasing ? [
      "はじめは 4こ。となりの 2こを 入れるよ。",
      "入れる 2こだけを 点線で かこむよ。",
      "2こを 入れたら、4こと 2こが ぜんぶ。"
    ] : [
      "はじめは 9こ。3こを 出すよ。",
      "出す 3こだけを 点線で かこむよ。",
      "3こを 出したら、のこる 分と 出した 分を あわせると、はじめの 9こ。"
    ])[item.demo];
    const block = (count, css) => '<span class="'+css+'">'+Array.from({length: count}, () => '<i></i>').join("")+'</span>';
    return '<div class="diagram-demo" aria-label="べつの お話の 見本"><p>'+description+'</p>'+
      '<div class="diagram-demo-board" aria-hidden="true"><div class="diagram-demo-box"></div>'+
      block(increasing ? 4 : 6, "diagram-demo-base")+
      block(increasing ? 2 : 3, "diagram-demo-move"+(inside ? " in-box" : "")+(item.demo ? " marked" : ""))+'</div>'+
      '<div class="action-row"><button class="quiet-button" id="diagram-demo-back" type="button" data-diagram="demoBack"'+
      (item.demo === 0 ? " disabled" : "")+'>まえ</button><button class="quiet-button" id="diagram-demo-next" type="button" data-diagram="demoNext">'+
      (item.demo === 2 ? "もう一度" : "すすむ")+'</button></div></div>';
  }

  function diagram(q, focusSlot) {
    const edit = item.phase === 1;
    const names = slotNames(q);
    return '<div class="diagram-band" role="group" aria-label="全体と 2つの 部分">'+names.map((name, slot) => {
      const role = item.slots[slot];
      const filled = role === null ? "おく" : cardText(q, role);
      const guideClass = slot === focusSlot ? " diagram-target" : "";
      const model = slot === focusSlot && item.level >= 3 && role !== q.slots[slot] ?
        '<small>見本 '+cardText(q,q.slots[slot])+'</small>' : "";
      const tag = edit ? "button" : "div";
      return '<'+tag+' class="diagram-slot'+guideClass+'"'+(edit ?
        ' type="button" id="diagram-slot-'+slot+'" data-diagram="slot" data-index="'+slot+
        '" aria-label="'+name+'、'+filled+(model ? "、見本 "+cardText(q,q.slots[slot]) : "")+'"' : "")+
        '><span>'+name+'</span><strong>'+filled+'</strong>'+model+'</'+tag+'>';
    }).join("")+'</div>';
  }

  function activity(q) {
    if (item.phase === 0) {
      return '<p class="diagram-instruction">どの 数が ぜんぶ？</p><div class="diagram-choices">'+roles.map((role, i) =>
        '<button type="button" class="option diagram-choice'+(item.open && item.level >= 3 && i === q.whole ? " diagram-target" : "")+
        '" id="diagram-whole-'+i+'" data-diagram="whole" data-index="'+i+'" aria-pressed="'+(item.whole === i)+'">'+role+'</button>').join("")+'</div>';
    }
    const focusSlot = item.open && item.level && item.phase === 1 ? target(q) : -1;
    const band = diagram(q, focusSlot);
    if (item.phase === 1) {
      const cards = q.cards.map(role => '<button type="button" class="option diagram-choice" data-work-drag id="diagram-card-'+role+
        '" data-diagram="card" data-index="'+role+'" aria-pressed="'+(item.card === role)+'"'+(item.slots.includes(role) ? " disabled" : "")+
        '>'+cardText(q,role)+'</button>').join("");
      return '<p class="diagram-instruction">カードを えらんで、図の わくに おこう。</p><div class="diagram-choices" role="group" aria-label="数の カード">'+
        cards+'</div>'+band+'<p class="diagram-repair">おいた カードは、もう一度 おすと もどるよ。</p>';
    }
    if (item.phase === 2) {
      return band+'<p class="diagram-instruction">□を 求める 式を えらぼう。</p><div class="diagram-choices">'+q.options.map((text, i) =>
        '<button type="button" class="option diagram-choice" id="diagram-equation-'+i+'" data-diagram="equation" data-index="'+i+
        '" aria-pressed="'+(item.equation === i)+'">'+text+'</button>').join("")+'</div>';
    }
    const done = item.phase === phases.length;
    return band+'<p class="diagram-instruction">'+q.equation+' ＝ '+(done ? q.answer+q.unit : "□")+'</p>'+
      (done ? "" : '<label class="diagram-answer">こたえ <input id="diagram-number" form="diagram-form" type="text" inputmode="numeric" maxlength="3" value="'+
        item.number+'"> '+q.unit+'</label>');
  }

  function summary() {
    const solo = item.outcomes.filter(row => !row.aids.length).length;
    return '<div class="complete"><h3 id="diagram-prompt" tabindex="-1">'+item.outcomes.length+'もん おわったね</h3>'+
      '<p>じぶんで '+solo+'もん　てだすけあり '+(item.outcomes.length-solo)+'もん</p>'+
      '<dl class="diagram-summary">'+phases.map((name, phase) => {
        const count = item.outcomes.filter(row => row.checks[phase].result === "solo").length;
        return '<div><dt>'+name+'</dt><dd>じぶんで '+count+'　てだすけあり '+(item.outcomes.length-count)+'</dd></div>';
      }).join("")+'</dl><div class="action-row"><button type="button" class="quiet-button" data-diagram="restart">もう いちど</button>'+
      (index+1 < stages.length ? '<a class="primary" href="#diagram/'+(index+2)+'">つぎの ステップ</a>' :
        '<a class="primary" href="#home">もくじへ</a>')+'</div></div>';
  }

  function render(focus) {
    const q = current();
    const body = view.querySelector("#diagram-body");
    const progress=view.querySelector("#diagram-progress");
    progress.hidden=showIntro();
    progress.textContent = q ?
      (item.outcomes.length+1)+" / "+stages[index].rows.length : item.outcomes.length+"もん おわり";
    if (!q) body.innerHTML = summary();
    else if(showIntro()) body.innerHTML=intro();
    else {
      const done = item.phase === phases.length;
      const visibleAid = item.open && !done;
      const clue = visibleAid && item.level >= 2 && item.phase === 1 ? q.slots[target(q)] : null;
      const prior = stages[index].paired && item.outcomes.length % 2 ?
        '<p class="diagram-repair">さっきの □は「'+roles[problem(stages[index],item.outcomes.length-1).unknown]+'」。この お話では どこ？</p>' : "";
      body.innerHTML = '<div class="question"><h3 id="diagram-prompt" tabindex="-1">'+q.subject+'</h3><p class="diagram-story">'+
        q.order.map(role => '<span'+(role === clue ? ' class="diagram-reading-clue"' : '')+'>'+q.sentences[role]+'</span>').join("")+
        '</p>'+prior+activity(q)+'<p id="diagram-result" class="result-slot"'+(done ? ' data-kind="success"' : '')+'>'+message+'</p>'+
        '<form id="diagram-form" class="action-row">'+
        (sound ? '<button type="button" class="quiet-button" id="diagram-read" data-diagram="read">よみあげ</button>' : "")+
        (done ? '<button type="button" class="primary" id="diagram-next" data-diagram="next">つぎへ</button>' :
          '<button type="button" class="quiet-button" id="diagram-hint" data-diagram="hint" aria-controls="diagram-support" aria-expanded="'+visibleAid+'">'+
          (visibleAid ? "ヒントを とじる" : "ヒント")+'</button><button type="submit" id="diagram-check" class="primary">たしかめる</button>')+
        '</form><div class="column-hint" id="diagram-support"'+(visibleAid ? "" : " hidden")+'>'+
        (visibleAid ? '<p>'+guide(q)+'</p>'+(item.level === 4 ? demo(q) :
          '<button type="button" class="quiet-button" id="diagram-more" data-diagram="more">'+(item.level === 3 ? "べつの お話を 見る" : "つぎの ヒント")+'</button>') : "")+
        '</div></div>';
    }
    const status = view.querySelector("#diagram-status");
    const announcement = message || (q && item.open && item.phase < phases.length ? guide(q) : "");
    if (status.textContent !== announcement) status.textContent = announcement;
    if (focus) (view.querySelector("#"+focus) ?? view.querySelector("#diagram-prompt"))?.focus();
    save();
  }

  function aid(level) {
    item.open = true;
    item.level = level;
    if (!item.aids.some(entry => entry.phase === item.phase && entry.level === level)) item.aids.push({ phase: item.phase, level });
  }

  function verify() {
    const q = current();
    if (!q || item.phase >= phases.length) return;
    const empty = [item.whole === null, item.slots.includes(null), item.equation === null, !item.number][item.phase];
    if (empty) {
      message = ["数の 名前を 1つ えらぼう。","3つの わくに カードを おこう。","式を 1つ えらぼう。","こたえの 数を 入れよう。"][item.phase];
      render("diagram-check");
      return;
    }
    const correct = [item.whole === q.whole, target(q) === -1, q.options[item.equation] === q.equation,
      Number(item.number) === q.answer][item.phase];
    if (!correct) {
      item.marks[item.phase] = (item.marks[item.phase] ?? 0)+1;
      aid(Math.max(item.level,1));
      message = item.phase === 1 ? slotNames(q)[target(q)]+"を たしかめよう。" :
        ["ぜんぶに なる 数を さがそう。", "", "図の □に あう 式を さがそう。", "式を もう一度 計算しよう。"][item.phase];
      render("diagram-check");
      return;
    }
    item.checks.push({ result: item.level ? "support" : "solo", mistakes: item.marks[item.phase] ?? 0 });
    item.phase++;
    item.level = 0;
    item.open = false;
    item.demo = 0;
    message = ["", "ぜんぶが わかったね。", "図が できたね。", "式が できたね。", "できたね。"][item.phase];
    render(["", "diagram-card-"+q.cards[0], "diagram-equation-0", "diagram-number", "diagram-next"][item.phase]);
  }

  function place(slot, role = item.card) {
    if (item.phase !== 1) return;
    if (role === null && item.slots[slot] === null) {
      message = "さきに カードを えらぼう。";
      render("diagram-slot-"+slot);
      return;
    }
    if (item.slots.includes(role) && role !== null) return;
    const replaced = item.slots[slot];
    item.slots[slot] = role;
    item.card = null;
    message = role === null ? cardText(current(),replaced)+"の カードを もどしたよ。" :
      slotNames(current())[slot]+"に "+cardText(current(),role)+"を おいたよ。";
    render("diagram-slot-"+slot);
  }

  function click(event) {
    const button = event.target.closest("[data-diagram]");
    if (!button || button.disabled) return;
    const { diagram: action, index: value } = button.dataset;
    const selected = Number(value);
    let focus = button.id;
    message = "";
    switch (action) {
      case "intro": if(!showIntro()) return; item.intro=introStep()+1; focus="diagram-prompt"; break;
      case "read": say(spoken(), true); return;
      case "whole": item.whole = selected; break;
      case "card": item.card = item.card === selected ? null : selected; break;
      case "slot": place(selected); return;
      case "equation": item.equation = selected; break;
      case "hint":
        if (item.open) item.open = false;
        else aid(Math.max(1,item.level));
        break;
      case "more":
        aid(item.level+1);
        if (item.level === 4) focus = "diagram-demo-next";
        break;
      case "demoBack":
        item.demo--;
        if (item.demo === 0) focus = "diagram-demo-next";
        break;
      case "demoNext": item.demo = (item.demo+1)%3; break;
      case "next":
        if (item.phase !== phases.length) return;
        item = fresh([...item.outcomes, { aids: item.aids, checks: item.checks }]);
        focus = "diagram-prompt";
        break;
      case "restart": item = fresh(); item.intro=2; focus = "diagram-prompt"; break;
    }
    render(focus);
    if (action === "hint" && item.open) view.querySelector("#diagram-support").scrollIntoView({ block: "nearest" });
    if (action === "next" || action === "restart" || action === "intro") say(spoken());
    if (action === "demoNext" && item.demo === 2 && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const moving = view.querySelector(".diagram-demo-move");
      const board = view.querySelector(".diagram-demo-board").getBoundingClientRect();
      moving.animate([{transform:"translateX("+(current().direction === 1 ? board.width*.3 : -board.width*.3)+"px)"},
        {transform:"translateX(0)"}], {duration:500, easing:"ease-in-out"});
    }
  }

  function route(host, requested, speak, canSpeak, focus) {
    index = Math.min(stages.length-1, Math.max(0, requested ?? storage.resume));
    item = storage.stages[index] ?? fresh();
    say = speak;
    sound = canSpeak;
    message = item.phase === phases.length ? "できたね。" : "";
    host.innerHTML = '<div class="diagram-lesson"><div class="unit-bar"><a class="back-link" href="#home">もくじ</a><h1>'+title+
      '</h1></div><section class="lesson-panel" aria-labelledby="stage-title"><div class="lesson-header"><h2 id="stage-title">'+stages[index].title+
      '</h2><div class="progress" id="diagram-progress"></div></div><div id="diagram-body"></div><p id="diagram-status" class="visually-hidden" role="status" aria-atomic="true"></p>'+
      '</section><details class="steps"><summary>やる ところを えらぶ</summary><div class="step-list">'+stages.map((stage, i) =>
        '<a class="step-button" href="#diagram/'+(i+1)+'"'+(i === index ? ' aria-current="step"' : "")+'>'+stage.title+'</a>').join("")+'</div></details></div>';
    view = host.firstElementChild;
    view.addEventListener("click", click);
    view.addEventListener("submit", event => { event.preventDefault(); verify(); });
    view.addEventListener("input", event => {
      if (event.target.id !== "diagram-number") return;
      const input = event.target;
      input.value = input.value.normalize("NFKC").replace(/[^0-9]/g,"");
      item.number = input.value;
      save();
    });
    ColumnWork.bindPlacement(view, (token, slot) => place(Number(slot.dataset.index), Number(token.dataset.index)), "[data-diagram=slot]");
    render(focus ? "diagram-prompt" : null);
    if (focus) say(spoken());
    return index;
  }

  return { route, spoken, resumeIndex: () => storage.resume };
})();
