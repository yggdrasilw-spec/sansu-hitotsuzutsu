"use strict";

const QueueLesson = (() => {
  const { stages, title, problem } = QueueData;
  const storageKey = "sansu-hitotsuzutsu-queue-v1";
  const fresh = (outcomes = []) => ({ outcomes, marks: [], chosen: [], levels: [], level: 0, open: false, error: "", demo: false });
  const load = () => {
    try { return JSON.parse(LessonRuns.storage.getItem(storageKey)) || {}; } catch { return {}; }
  };
  let panel, stage, record, speak;
  const active = () => stages[stage];
  const question = () => problem(active(),record.outcomes.length);
  const phase = () => question().phases[record.levels.length];
  const finished = () => record.outcomes.length === active().rows.length;
  const spoken = () => stage === undefined ? "れんしゅうを えらぼう。" :
    record.warmup !== undefined && stage !== 0 ? warmupMessage() :
    record.warmup === 0 ? "てんせんの 人を おそう。そこが まえの はしだよ。" :
    record.warmup === 1 ? "そこから 1ばんめ。となりへ かぞえるよ。" :
    finished() ? "この れんしゅうは おわったよ。" :
    phase() ? question().facts+" "+phase().prompt : "できたよ。つぎへ すすもう。";

  const help = {
    start: ["「まえは」の あとに ある むきを みよう。", "まえの はしを 1ばんめに して かぞえるよ。", "「まえ」の しるしに ちかい 人から はじめよう。"],
    who: ["「はじめ」の しるしに もどろう。", "はしの 人を 1ばんめに して、1人ずつ すすもう。", "はしの 人を 1ばんめ、その となりを 2ばんめと よぶよ。"],
    fore: ["はじめと ミオさんの しるしを みよう。", "ミオさんも かこむか、もんだいの ことばを みよう。", "「〜まで」なら その 人も。「まえの 人だけ」なら その 人の ひとつ まえまで。"],
    center: ["まえと うしろの あいだを みよう。", "ミオさんは まえにも うしろにも いないよ。", "ミオさんの しるしが ある ところを ひとつ えらぼう。"],
    rear: ["ミオさんの しるしから、れつの うしろを みよう。", "ミオさんの すぐ うしろの 人から かぞえよう。", "ミオさんの ところを あけて、となりから うしろの はしまで。"],
    pair: ["ふたつの れつの ひだりはしを みよう。", "たてに ならぶ もの どうしを 1つずつ ペアに しよう。", "ひだりはしの うえと したで 1ペア。つぎも たてに そろえよう。"],
    all: ["うえと したの れつを みよう。", "ペアに なった ものも、ならぶ あいてが いない ものも かぞえるよ。", "うえの れつを はしまで かこんでから、したの れつも かこもう。"],
    gap: ["ならぶ あいてが いない ところを みよう。", "ペアに なった ぶんを のぞくと、ちがいが のこるよ。", "ペアの しるしが ない ものを さがそう。"],
    same: ["まるの れつを はしまで みよう。", "まるの ぶんを そのまま しかくにも つかうよ。", "まるの ひだりはしから しるしを つけよう。"],
    extra: ["もう かこんだ ぶんの となりを みよう。", "くらべる とき、おなじ かずの ぶんと ふえる ぶんに わけられるよ。", "「ふえる ぶん」の れつを はしまで かこもう。"],
    extraEnd: ["「より おおい」の まえの かずを みよう。", "ちがいの ぶんだけを みぎから かぞえよう。", "いちばん みぎを 1こめに して、ひだりへ すすもう。"],
    rest: ["ちがいの しるしが ない ところを みよう。", "おおい ぶんを のぞくと、おなじ かずの ぶんが のこるよ。", "しるしの ない ところを ひだりから かこもう。"],
    equation: ["なにを もとめるか、もんだいの さいごを よもう。", "ぶんを あわせる ときは ＋。ぜんぶから ぶんを のぞく ときは −。", "しきの はじめの かずを、かこんだ ぶんと くらべよう。"],
    answer: ["えらんだ しきと、かこんだ ぶんを みよう。", "かこみの かずを つかって けいさんしよう。", "＋なら つないだ ぶん、−なら のこる ぶんを かぞえよう。"],
  };
  const names = {
    start: "はじめ", who: "ミオさん", fore: "まえの ぶん", center: "ミオさん 1人", rear: "うしろの 人",
    pair: "ペア", all: "ぜんぶ", gap: "ちがい", same: "おなじ かずの ぶん", extra: "ふえる ぶん",
    extraEnd: "おおい ぶん", rest: "のこる ぶん",
  };

  const rangeMark = {
    fore: "｜", rear: "●", center: "★", pair: "＝", all: "｜", gap: "●",
    same: "｜", extra: "●", extraEnd: "●", rest: "｜",
  };
  const isRange = step => ["fore","rear","all","gap","same","extra","extraEnd","rest"].includes(step?.kind);
  const drawing = step => isRange(step) && record.enclosureMode !== "tap";
  const firstRange = q => !record.outcomes.length && !q.phases.slice(0,record.levels.length).some(isRange);

  function save() {
    const saved = load();
    saved[stage] = record;
    try { LessonRuns.storage.setItem(storageKey,JSON.stringify(saved)); } catch {}
  }

  function button(id, label, className, attrs = "") {
    return '<button type="button" id="queue-'+id+'" data-queue="'+id+'" class="'+className+'" '+attrs+'>'+label+'</button>';
  }

  function board(q, step) {
    const pickingEdge = step?.kind === "start";
    const draw = drawing(step);
    const choosing = step && !step.options && !pickingEdge && !draw;
    const showDirection = record.open && record.level >= 2 && record.level < 4 &&
      ["start","who","fore","rear"].includes(step?.kind);
    const cue = showDirection && record.level === 3 ?
      (step.kind === "who" ? q.phases[0].targets[0] : step.targets[0]) : null;
    return '<p id="queue-scroll-note" class="queue-scroll-note" hidden>れつは よこに うごかせるよ。</p>'+
      '<div class="queue-board" role="region" aria-label="れつの ず">'+q.groups.map(({label,count,edge,offset = 0},row) => {
      const tiles = Array.from({ length:count }, (_,i) => {
        const id = row*20+i;
        const tags = q.phases.slice(0,record.levels.length)
          .filter((p,j) => (record.marks[j] || []).includes(id)).map(p => p.kind);
        const tagged = tags.length > 0;
        const ref = edge === "left" ? i+1 : edge === "right" ? count-i : i+1;
        const tagLabel = tags.map(tag => names[tag]).join("、");
        const tileLabel = (edge ? "まえから " : label+" の ")+ref+"ばんめ"+(tagLabel ? "、"+tagLabel : "");
        const kind = edge ? "person" : label === "ロボット" ? "robot" : label === "いす" ? "chair" : label === "まる" ? "circle" : "square";
        const active = record.chosen.includes(id);
        const lastRange = tags.findLast(tag => rangeMark[tag]);
        const shape = '<span class="queue-shape" aria-hidden="true"></span>'+ (lastRange ?
          '<span class="queue-range" aria-hidden="true">'+rangeMark[lastRange]+'</span>' : '');
        const style = 'style="grid-column:'+(i+offset+1)+'"';
        const guided = id === cue && !pickingEdge;
        const classes = 'queue-tile '+kind+(tagged ? ' queue-tagged' : '')+
          (tags.includes("who") ? ' queue-who' : '')+(tags.includes("start") ? ' queue-start' : '')+(guided ? ' queue-guided' : '')+
          (draw && active ? ' queue-enclosed' : '');
        return choosing ? button("tile-"+id,shape,classes,'aria-label="'+tileLabel+(guided?"、ここから みる":"")+'" aria-pressed="'+active+'" '+style) :
          '<span class="'+classes+'" role="img" aria-label="'+tileLabel+(draw && active ? '、かこんだ' : '')+'" '+style+
          (draw ? ' data-enclose-object="'+id+'" data-tile-label="'+tileLabel+'"' : '')+'>'+shape+'</span>';
      }).join("");
      const direction = showDirection && edge ? '<span class="queue-direction" aria-label="かぞえる むき">'+
        (edge === "left" ? "まえから →" : "← まえから")+'</span>' : "";
      const edges = pickingEdge ? '<div class="queue-start-actions" role="group" aria-label="かぞえはじめる はし">'+
        [["ひだりの はし",row*20],["みぎの はし",row*20+count-1]].map(([name,id])=>
          button("tile-"+id,name,"quiet-button"+(id === cue ? " queue-guided" : ""),
            'aria-pressed="'+record.chosen.includes(id)+'"')).join("")+'</div>' : "";
      const pad = draw ? '<svg id="queue-enclosure-'+row+'" class="queue-enclosure" viewBox="0 0 1000 1000" preserveAspectRatio="none" aria-hidden="true">'+
        '<polyline fill="none" stroke="#185966" stroke-width="3" vector-effect="non-scaling-stroke" stroke-linecap="round"/></svg>' : '';
      return '<div class="queue-group"><p>'+label+'</p>'+direction+(draw ? '<div class="queue-draw-row">' : '')+
        '<div class="queue-tiles" role="group" aria-label="'+label+'">'+tiles+'</div>'+pad+(draw ? '</div>' : '')+edges+'</div>';
    }).join("")+'</div>';
  }

  function rangeTools(q,s) {
    if (!isRange(s)) return '';
    const draw = drawing(s);
    const model = draw && firstRange(q) && !record.open ? '<figure class="queue-draw-model"><figcaption>みほん。えの まわりを ぐるっと かく。ふたつの れつは べつべつに かこめるよ。</figcaption>'+
      '<svg width="112" height="65" viewBox="0 0 112 65" aria-hidden="true"><g fill="#407c87"><circle cx="18" cy="17" r="6"/><circle cx="36" cy="17" r="6"/>'+
      '<circle cx="78" cy="17" r="6"/><circle cx="18" cy="47" r="6"/><circle cx="36" cy="47" r="6"/></g>'+
      '<g fill="none" stroke="#185966" stroke-width="2"><rect x="5" y="4" width="44" height="26" rx="12"/><rect x="5" y="34" width="44" height="26" rx="12"/></g></svg></figure>' : '';
    return model+'<p>いまは '+(draw ? 'せんで かこむ' : 'おして えらぶ（てだすけ）')+'。</p>'+
      button("enclose-mode",draw ? "おして えらぶ（てだすけ）" : "せんで かこむ","quiet-button")+
      (draw ? '<p data-action-cue="trace">はじめの ところへ もどって、わを とじよう。</p>' : '')+
      '<div id="queue-scroll-buttons" hidden>'+button("scroll-left","← ひだりへ","quiet-button")+
      button("scroll-right","みぎへ →","quiet-button")+'</div>';
  }

  function attachRanges() {
    for (const pad of panel.querySelectorAll(".queue-enclosure")) {
      EnclosureInput.attach(pad,pad.parentElement.querySelectorAll("[data-enclose-object]"),ids=>{
        const feedback = panel.querySelector("#queue-feedback");
        record.error = ids===null ? "はじめへ もどって、わを とじよう。" :
          ids.length===0 ? "えが なかに はいる ように かこもう。" : "";
        const next = ids?.filter(id=>!record.chosen.includes(id)) || [];
        if (next.length) {
          (record.enclosureUndo ||= []).push([...record.chosen]);
          record.chosen.push(...next);
          for (const id of next) {
            const tile = panel.querySelector('[data-enclose-object="'+id+'"]');
            tile.classList.add("queue-enclosed");
            tile.setAttribute("aria-label",tile.dataset.tileLabel+"、かこんだ");
          }
          panel.querySelector("#queue-draw-count").textContent = "かこんだ え "+record.chosen.length+"こ";
          panel.querySelector("#queue-undo").disabled = false;
        }
        feedback.textContent = record.error;
        save();
      });
    }
  }

  function example(q) {
    const ordinal = !!q.groups[0].edge;
    const subtract = q.formula.includes("−");
    const middle = active().kind === "middle";
    const kept = middle ? "●" : "●●";
    const explained = middle ? "まえの 1人、しるしの 人、うしろの 2人を あわせると 4人。1＋1＋2＝4。" :
      ordinal && subtract ? "ぜんぶで 4人。まえから しるしの 人までの 3人を ひくと、うしろに 1人。4−3＝1。" :
      ordinal ? "まえから しるしの 人までの 3人と、うしろの 1人で 4人。3＋1＝4。" :
      subtract ? "うえに 3こ、したに 2こ。2つ ペアが できる。ペアの ない うえの 1こが ちがい。3−2＝1。" :
        "うえに 3こ、したに 2こ。ペアに ならない 1こも いれて ぜんぶで 5こ。3＋2＝5。";
    const line = '<span class="queue-example-part">'+kept+'</span><span class="queue-example-part">★</span>'+
      '<span class="queue-example-part">'+(middle ? "●●" : "●")+'</span>';
    const rows = '<span class="queue-example-pair">●　●　●<br>■　■</span>';
    return '<p>べつの れい'+(ordinal ? "。★が しるしの 人。" : "")+'</p>'+
      '<div class="queue-example'+(record.demo ? ' queue-example-show' : '')+'" aria-hidden="true">'+(ordinal ? line : rows)+'</div>'+
      (record.demo ? '<p>'+explained+'</p>' : '')+button("demo",record.demo ? "はじめを みる" : "どう かぞえるか みる","quiet-button");
  }

  function result() {
    const count = record.outcomes.filter(levels => levels.every(level => level === 0)).length;
    return '<p>じぶんで '+count+'もん ／ てだすけあり '+(record.outcomes.length-count)+'もん</p>'+
      (stages[stage+1] ? '<a href="#queue/'+(stage+2)+'">つぎの れんしゅうへ</a>' : '');
  }

  const stageCases = {
    1:["まえから しるしの 人までを みよう。","ぜんぶの 6人から、まえの はしから ★までの 2人を のぞくと うしろは 4人。","6 − 2 ＝ 4"],
    2:["たての ペアと、その となりの 1こを みよう。","ペアの ない 1こも、ぜんぶに はいる。","3 ＋ 2 ＝ 5"],
    3:["ロボットと いすを、たてに ペアに しよう。","いすの ない ロボットは 1たい。","3 − 2 ＝ 1"],
    6:["★の 人の まえと うしろを みよう。","まえの 2人、★の 1人、うしろの 3人を あわせる。","2 ＋ 1 ＋ 3 ＝ 6"],
  };
  const warmupMessage = () => stageCases[stage][record.warmup];
  function stageExample() {
    const tried = record.warmup === 1;
    const rows = stage === 2 || stage === 3;
    const people = stage === 1 ? "●★●●●●" : "●●★●●●";
    const strips = rows ? ["●●●","■■"] : [people];
    const diagram = strips.map((strip,i)=>'<div class="queue-starter-line">'+[...strip].map((shape,j)=>
      '<span'+(tried && (rows ? j < 2 : stage === 1 ? j < 2 : j === 2) ? ' data-marked' : '')+'>'+shape+'</span>').join("")+'</div>').join("");
    const label = rows ? "うえ 3こ、した 2こ。たての 2くみと、うえに あまり 1こ。" :
      stage === 1 ? "まえから 2ばんめに しるし。うしろは 4人。" : "まえに 2人。しるしの 人。うしろに 3人。";
    return '<small>べつの みほん</small><h3 id="queue-prompt" tabindex="-1">'+warmupMessage()+'</h3>'+
      '<div class="queue-starter" role="img" aria-label="'+label+'">'+(rows ? '' : '<small aria-hidden="true">ひだりが まえ。みぎへ かぞえる →</small>')+
      diagram+'</div>'+(tried ? '<p class="queue-equation">'+stageCases[stage][2]+'</p>'+button("begin","れんしゅうへ","primary") :
        button("try",rows ? "たての ペアに しるし" : "しるしの 人を みる","quiet-button"));
  }

  function renderWarmup() {
    if (stage !== 0) return stageExample();
    const tried = record.warmup === 1;
    const shape = '<span class="queue-shape" aria-hidden="true"></span>';
    const first = tried ? '<span class="queue-tile person queue-start" role="img" aria-label="1ばんめの 人">'+shape+'</span>' :
      button("try",shape,"queue-tile person queue-guided",'aria-label="てんせんの まえの 人"');
    return '<p>おためし。まえは ひだりの はし。</p><h3 id="queue-prompt" tabindex="-1">'+spoken()+'</h3>'+
      '<div class="queue-tiles queue-intro" role="group" aria-label="3人の れつ">'+first+
      '<span class="queue-tile person" aria-hidden="true">'+shape+'</span>'.repeat(2)+'</div>'+
      (tried ? button("begin","れんしゅうへ","primary") : "");
  }

  function render(focus) {
    const q = finished() ? null : question();
    const s = q && phase();
    const scroller = panel.querySelector(".queue-board");
    const scroll = scroller?.scrollLeft || 0;
    const markSummary = q ? q.phases.slice(0,record.levels.length).map((p,j) =>
      p.options || p.kind === "start" || p.kind === "who" ? "" : rangeMark[p.kind]+" "+names[p.kind]+" "+(record.marks[j]?.length || 0))
      .filter(Boolean).join(" ／ ") : "";
    panel.innerHTML = '<a class="back-link" href="#queue">れんしゅうを えらぶ</a>'+
      '<h2 id="stage-title" tabindex="-1">'+active().title+'</h2>'+
      (record.warmup !== undefined ? renderWarmup() : !q ? '<h3 id="queue-prompt" tabindex="-1">この れんしゅうは おわったよ</h3>'+result() :
        '<p class="queue-progress">'+(record.outcomes.length+1)+' / '+active().rows.length+'もん</p>'+
        '<p class="queue-facts">'+q.facts+'</p><h3 id="queue-prompt" tabindex="-1">'+(s?.prompt || "できたよ。")+'</h3>'+
        rangeTools(q,s)+board(q,s)+'<p class="queue-count">'+(markSummary || '')+'</p>'+
        (isRange(s) ? '<p id="queue-draw-count" role="status">かこんだ え '+record.chosen.length+'こ</p>' : '')+
        (record.levels.length > q.phases.length-2 ? '<p class="queue-equation">'+q.formula+'＝'+(s ? "□" : q.answer+q.unit)+'</p>' : '')+
        (s?.options ? '<div class="queue-options" role="group" aria-label="えらぶ">'+s.options.map((option,i) =>
          button("option-"+i,option,"option",'aria-pressed="'+record.chosen.includes(option)+'"')).join("")+'</div>' : '')+
        '<p id="queue-feedback" class="queue-feedback" role="status">'+record.error+'</p><div class="queue-actions">'+
        (s ? button("check","たしかめる","primary")+(isRange(s) ? button("undo","ひとつ もどす","quiet-button",record.enclosureUndo?.length ? '' : 'disabled') : '')+button("hint",record.open ? "ヒントを とじる" : "ヒント","quiet-button",
          'aria-expanded="'+record.open+'" aria-controls="queue-help"') : button("next","つぎへ","primary"))+'</div>'+
        (s ? '<div id="queue-help" tabindex="-1"'+(record.open ? "" : " hidden")+'>'+
          (record.level === 4 ? example(q) : record.level ? '<p>'+help[s.kind][record.level-1]+'</p>'+
            button("more","つぎの ヒント","quiet-button") : '')+'</div>' : ''));
    const nextBoard = panel.querySelector(".queue-board");
    if (nextBoard) {
      nextBoard.scrollLeft = scroll;
      const canScroll = nextBoard.scrollWidth > nextBoard.clientWidth;
      panel.querySelector("#queue-scroll-note").hidden = !canScroll;
      if (canScroll) {
        nextBoard.tabIndex = 0;
        nextBoard.setAttribute("aria-describedby","queue-scroll-note");
      }
      const arrows = panel.querySelector("#queue-scroll-buttons");
      if (arrows) arrows.hidden = !canScroll;
    }
    attachRanges();
    if (focus) {
      const target = panel.querySelector(focus);
      target?.focus({ preventScroll:true });
      if (focus === ".queue-guided") target?.scrollIntoView({ block:"nearest", inline:"nearest" });
    }
  }

  function mistake(s, q) {
    if (!record.chosen.length) return s.options ? "まず ひとつ えらぼう。" : "まず 図に しるしを つけよう。";
    if (s.targets.length === record.chosen.length && s.targets.every(value => record.chosen.includes(value))) return "";
    if (s.kind === "equation" && record.chosen[0].includes("＋") !== q.formula.includes("＋")) {
      return "もとめるのは、あわせた ぶんかな。それとも のこる ぶんかな。";
    }
    if (s.kind === "fore" || s.kind === "rear") {
      const [who] = q.phases[1].targets;
      if (record.chosen.includes(who) !== s.targets.includes(who)) {
        return s.targets.includes(who) ? "ミオさんまで いれるよ。" : "ミオさんは かこみから はずそう。";
      }
    }
    if (s.kind === "pair" && record.chosen.some(id => !record.chosen.includes(id < 20 ? id+20 : id-20))) {
      return "たてに そろう うえと したを、どちらも えらぼう。";
    }
    if (!s.options && record.chosen.length < s.targets.length) return "かこみに はいる ものが まだ あるよ。";
    if (!s.options && record.chosen.length > s.targets.length) return "かこみに はいる ものだけに しよう。";
    return s.options ? "図の かこみと かずを くらべよう。" : "どこから どこまでか、図を みて たしかめよう。";
  }

  function handle(event) {
    const control = event.target.closest("[data-queue]");
    if (!control) return;
    const action = control.dataset.queue;
    const s = phase();
    if (action === "scroll-left" || action === "scroll-right") {
      panel.querySelector(".queue-board").scrollBy({left:action === "scroll-left" ? -128 : 128});
      return;
    }
    let focus = "#"+control.id;
    let announce = false;
    if (action === "try") {
      record.warmup = 1;
      focus = "#queue-begin";
      announce = true;
    } else if (action === "begin") {
      delete record.warmup;
      focus = "#queue-prompt";
      announce = true;
    } else if (action.startsWith("tile-")) {
      if (isRange(s)) {
        (record.enclosureUndo ||= []).push([...record.chosen]);
        record.enclosureAssist = true;
      }
      const id = Number(action.slice(5));
      if (s.targets.length === 1) record.chosen = record.chosen.includes(id) ? [] : [id];
      else record.chosen = record.chosen.includes(id) ? record.chosen.filter(n => n !== id) : [...record.chosen,id];
      record.error = "";
    } else if (action === "enclose-mode") {
      record.enclosureMode = drawing(s) ? "tap" : "draw";
      record.error = "";
    } else if (action === "undo") {
      record.chosen = record.enclosureUndo?.pop() || record.chosen;
      record.error = "";
    } else if (action.startsWith("option-")) {
      record.chosen = [s.options[Number(action.slice(7))]];
      record.error = "";
    } else if (action === "check") {
      record.error = mistake(s,question());
      if (!record.error) {
        const assisted = isRange(s) && (record.enclosureAssist || firstRange(question()));
        record.levels.push(assisted ? Math.max(1,record.level) : record.level);
        record.marks.push(record.chosen);
        Object.assign(record,{ chosen:[], level:0, open:false, demo:false, enclosureUndo:[], enclosureAssist:false });
        focus = "#queue-prompt";
        announce = true;
      } else if (record.chosen.length) {
        record.level = Math.max(1,record.level);
        record.open = true;
      }
    } else if (action === "hint") {
      record.open = !record.open;
      record.level = Math.max(1,record.level);
    } else if (action === "more") {
      record.level = Math.min(4,record.level+1);
      focus = record.level === 3 && ["start","who","fore","rear"].includes(s.kind) ? ".queue-guided" : "#queue-help";
    } else if (action === "demo") {
      record.demo = !record.demo;
    } else if (action === "next") {
      record = fresh([...record.outcomes,record.levels]);
      focus = "#queue-prompt";
      announce = true;
    }
    save();
    render(focus);
    if (announce) speak(spoken());
  }

  function route(app, index, say, shouldFocus) {
    stage = index;
    speak = say;
    app.innerHTML = '<section class="queue lesson-panel" aria-label="'+title+'"></section>';
    panel = app.firstElementChild;
    if (stage === undefined) {
      const saved = load();
      panel.innerHTML = '<a class="back-link" href="#home">もくじへ</a><h2 id="stage-title" tabindex="-1">'+title+'</h2>'+
        '<ul class="queue-menu">'+stages.map(({title,rows},i) =>
          '<li><a href="#queue/'+(i+1)+'">'+title+'</a> <small>'+(saved[i]?.outcomes.length || 0)+' / '+rows.length+'もん</small></li>').join("")+'</ul>';
      if (shouldFocus) panel.querySelector("#stage-title").focus({ preventScroll:true });
      return null;
    }
    stage = Math.max(0,Math.min(stages.length-1,stage));
    const previous = load()[stage];
    record = previous || fresh();
    if (!LessonRuns.ordinal && !previous && (stage === 0 || stageCases[stage])) record.warmup = 0;
    panel.addEventListener("click",handle);
    EnclosureInput.bindTouchConfirm(panel,"#queue-check",()=>!finished() && drawing(phase()),handle);
    render(shouldFocus ? "#stage-title" : "");
    if (shouldFocus) speak(spoken());
    return stage;
  }

  return { route, spoken };
})();
