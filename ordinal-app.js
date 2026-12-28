"use strict";

const OrdinalLesson = (() => {
  const { title, stages, directions, fromStart, range, check } = OrdinalData;
  const storageKey = "sansu-hitotsuzutsu-ordinal-v1";
  const fresh = (outcomes = []) => ({ outcomes, levels: [], response: null, level: 0, open: false, issue: "", demo: 0 });
  const icons = { A: ["●","まる"], B: ["▲","さんかく"], C: ["◆","ひしがた"], D: ["☾","つき"], E: ["■","しかく"] };
  let panel, index, state, speak;

  function load() {
    try { return JSON.parse(LessonRuns.storage.getItem(storageKey)) || {}; } catch { return {}; }
  }

  function save() {
    const all = load();
    all[index] = state;
    try { LessonRuns.storage.setItem(storageKey,JSON.stringify(all)); } catch {}
  }

  const stage = () => stages[index];
  const row = () => stage().rows[state.outcomes.length];
  const phase = () => stage().phases[state.levels.length];
  const quantity = () => state.levels.length >= 3;
  const drawing = () => phase() === "range" && state.rangeMode !== "tap";
  const word = q => directions[q.side];
  const sideNames = q => q.front ? [q.front === "left" ? "まえ" : "うしろ",q.front === "right" ? "まえ" : "うしろ"] :
    q.side === "top" || q.side === "bottom" ? ["うえ","した"] : ["ひだり","みぎ"];
  const question = q => word(q)+"から "+q.rank+(quantity() ? "人" : "ばんめ");
  function spoken() {
    if (index === undefined) return "れんしゅうを えらぼう。";
    if (state.intro !== undefined) return introCaption();
    if (!row()) return "この れんしゅうは おわったよ。";
    const q = row();
    switch (phase()) {
      case "start": return word(q)+"から かぞえるよ。どちらの はしから？";
      case "mode": return question(q)+"。どう しるしを つける？";
      case "point": return question(q)+"に ✓を つけよう。";
      case "range": return question(q)+(drawing() ? "を、はしから せんで かこもう。" : "。はしから どこまでか、さいごの 人を おそう。");
      case "read": return "★は "+word(q)+"から なんばんめ？ すうじを いれよう。";
      default: return "できたね。";
    }
  }

  const feedback = {
    blank: "えらぶか、すうじを いれてから たしかめよう。",
    start: "はしの ことばと、もんだいの「から」の まえの ことばを くらべよう。",
    needPoint: "「ばんめ」は じゅんばん。そこに いる ひとつに しるしを つけるよ。",
    needRange: "「人」は 人の かず。はじめから その かずの 人を まとめて かこむよ。",
    opposite: "はんたいの はしから かぞえた ばしょだよ。やじるしの はしから たどろう。",
    short: "ひとつ てまえだよ。やじるしの はしの ひとつめから たどろう。",
    long: "ひとつ すすみすぎたよ。はじめの ひとつも「1」と かぞえよう。",
    count: "やじるしから ならびに そって、ひとつずつ たどろう。",
    rangeStart: "やじるしの はしに いる 1人めも、なかに いれよう。",
    rangeGap: "はしから 1人ずつ。ぬけた 人や、はいりすぎた 人が いないかな。",
    openLoop: "せんの はじめに もどって、わを とじよう。",
    emptyLoop: "人が なかに はいる ように かこもう。",
  };

  const button = (id,label,css = "",attrs = "") =>
    '<button type="button" id="ordinal-'+id+'" class="'+css+'" '+attrs+'>'+label+'</button>';
  const picture = (icon, person) => '<span aria-hidden="true" class="ordinal-icon'+(person ? " ordinal-person" : "")+
    '">'+icons[icon][0]+'</span>';
  const heading = (text,cls="") => '<p class="ordinal-end '+cls+'">'+text+'</p>';

  function line(q, { passive = false, demoStep = 0, mark = null, enclosed = [], numberThrough = 0 } = {}) {
    const vertical = q.side === "top" || q.side === "bottom";
    const [near, far] = sideNames(q);
    const initial = fromStart(q,0);
    const atStart = !passive && phase() === "start";
    const start = atStart ? state.response : initial;
    const guide = !passive && state.open && state.level === 3;
    const recount = !passive && phase() === "point" && state.issue && state.issue !== "blank";
    function end(label,i) {
      const marked = start === i && (!passive || demoStep >= 1);
      const arrow = vertical ? i === 0 ? "↓" : "↑" : i === 0 ? "→" : "←";
      const content = (marked ? '<span aria-label="ここから" role="img">'+arrow+' </span>' : "")+label+"の はし";
      if (!atStart) return heading(content,marked ? "ordinal-origin" : "");
      return button("start-"+i,content,"quiet-button ordinal-end"+(marked ? " ordinal-origin" : ""),
        'aria-pressed="'+marked+'"');
    }
    function pieces(pattern, active) {
      const draw = active && !passive && drawing();
      const body = [...pattern].map((icon,i) => {
        const target = active && q.other && i === fromStart(q,q.rank-1);
        const tick = active && mark === i;
        const inside = active && enclosed.includes(i);
        const rank = fromStart(q,i)+1;
        const recount = !passive && phase() === "point" && state.issue && state.issue !== "blank";
        const showRank = active && (rank <= numberThrough ||
          i === initial && ((recount || guide && !atStart) && q.rank !== 1 || demoStep >= 1));
        const glyph = picture(icon,Boolean(q.front))+
          (target ? '<span class="ordinal-target" aria-hidden="true">★</span>' : "")+
          (tick ? '<span class="ordinal-target" aria-hidden="true">✓</span>' : "")+
          (showRank ? '<span class="ordinal-first" aria-hidden="true">'+rank+'</span>' : "");
        const name = icons[icon][1]+(q.front ? "の 人" : "")+(target ? "、★の しるし" : "")+
          (tick ? "、しるしを つけた" : "")+(inside ? "、わくの なか" : "")+(showRank ? "、"+rank+"ばんめ" : "");
        const css = "ordinal-piece"+(target || tick ? " ordinal-mark" : "")+(draw && inside ? " ordinal-enclosed" : "");
        const position = ' style="--ordinal-cell:'+(i+1)+'"';
        if (draw) return '<span class="'+css+'"'+position+' role="img" aria-label="'+name+'" data-enclose-object="'+i+
          '" data-base-label="'+icons[icon][1]+'の 人">'+glyph+'</span>';
        return active && !passive && ["point","range"].includes(phase()) ?
          button("piece-"+i,glyph,css,position+' aria-label="'+name+'" aria-pressed="'+(tick || inside)+
            '" aria-describedby="ordinal-count-cue"') :
          '<span class="'+css+'"'+position+' role="img" aria-label="'+name+'">'+glyph+'</span>';
      }).join("");
      let outline = "";
      if (active && enclosed.length && !draw) {
        const first = Math.min(...enclosed)+1;
        const last = Math.max(...enclosed)+2;
        outline = '<span class="ordinal-outline" aria-hidden="true" style="grid-column:'+first+'/'+last+'"></span>';
      }
      const pad = draw ? '<svg id="ordinal-enclosure" viewBox="0 0 1000 1000" preserveAspectRatio="none" aria-hidden="true">'+
        '<polyline fill="none" stroke="#165e57" stroke-width="3" vector-effect="non-scaling-stroke" stroke-linecap="round"/></svg>' : '';
      return '<div class="ordinal-line'+(active ? " ordinal-active" : "")+'" role="group" aria-label="'+
        (q.other ? active ? "かぞえる れつ" : "となりの れつ" : "ならび")+'">'+body+outline+pad+'</div>';
    }

    const main = pieces(q.pieces,true);
    const grid = q.other ? q.lane ? pieces(q.other,false)+main : main+pieces(q.other,false) : main;
    return '<div class="ordinal-board'+(vertical ? " ordinal-vertical" : "")+'" style="--ordinal-size:'+q.pieces.length+'">'+
      (q.front ? '<p class="ordinal-front">いりぐち '+(q.front==="left" ? "←" : "→")+' が まえ</p>' : "")+
      '<div class="ordinal-ends">'+end(near,0)+end(far,q.pieces.length-1)+'</div>'+
      '<div class="ordinal-grid">'+grid+'</div></div>';
  }

  const starterRows = [
    {side:"right",rank:2,pieces:"DCBEA"},
    {side:"bottom",rank:3,pieces:"BADC"},
    {side:"front",rank:2,pieces:"CBDEA",front:"right"},
    {side:"left",rank:3,pieces:"DCAB",other:"BACD",lane:1},
  ];
  const introCaption = () => {
    if (index === 4) return "なんばんめと なんにんの ちがいを みよう。";
    const q = starterRows[index];
    const direction = word(q);
    if (!state.intro) return direction+"から かぞえるよ。どちらの はしから？";
    if (state.intro === 1) return direction+"の はしが 1ばんめ。となりへ すすもう。";
    return direction+"から "+q.rank+"ばんめ。"+(q.other ? "★の ばしょを すうじで かくよ。" : "ここに ✓ を つけたよ。");
  };
  function introduction() {
    const q = starterRows[index];
    const step = state.intro;
    const heading = '<small>べつの みほん</small><h3 id="ordinal-prompt" tabindex="-1">'+introCaption()+'</h3>';
    if (index === 4) return heading+sameNumberModel()+button("begin","れんしゅうへ","primary");
    return heading+line(q,{passive:true,demoStep:step,numberThrough:step === 2 ? q.rank : 0,mark:step === 2 && !q.other ? fromStart(q,q.rank-1) : null})+
      (step === 2 ? button("begin","れんしゅうへ","primary") :
        button("intro",step ? "ひとつずつ たどる" : word(q)+"の はしから","quiet-button","data-guide"));
  }

  function sameNumberModel() {
    const sample = {side:"right",rank:2,pieces:"EDCB",front:"right"};
    const second = fromStart(sample,1);
    return '<figure class="ordinal-count-model"><figcaption>みほん。同じ「2」でも、ばんめは ひとり、人数は はしからの ふたり。</figcaption>'+
      '<div><p>みぎから 2ばんめ</p>'+line(sample,{passive:true,demoStep:2,mark:second})+'</div>'+
      '<div><p>みぎから 2人</p>'+line(sample,{passive:true,demoStep:2,enclosed:range(sample,second)})+'</div></figure>';
  }

  function example(q) {
    const side = q.side === "top" || q.side === "bottom" ? "bottom" : "right";
    const exampleRow = { side, rank: 2, pieces: "DCB" };
    const end = fromStart(exampleRow,1);
    const frames = Boolean(q.front) && quantity();
    const mark = state.demo === 2 && !frames ? end : null;
    const enclosed = state.demo === 2 && frames ? range(exampleRow,end) : [];
    const words = directions[side];
    const messages = ["べつの ならびを "+words+"から かぞえるよ。",
      words+"の はしが 1ばんめ。つぎは どこかな。",
      frames ? "「"+words+"から 2こ」は はしから ここまでを かこむよ。" :
        "「"+words+"から 2ばんめ」は、つぎの ひとつに ✓を つけるよ。"];
    return line(exampleRow,{ passive:true, demoStep:state.demo, mark, enclosed })+
      '<p role="status">'+messages[state.demo]+'</p>'+
      button("demo",state.demo===2 ? "はじめから みる" : "つぎの てを みる","quiet-button");
  }

  function feedbackText() {
    if (phase() === "range" && state.issue === "blank") return drawing() ?
      "やじるしの はしから、きかれた かずの 人を せんで かこもう。" :
      "やじるしの はしから かぞえて、さいごの 人を おそう。";
    if (phase() === "range" && ["rangeStart","rangeGap"].includes(state.issue)) {
      if (!drawing()) return "やじるしの はしから かぞえて、さいごの 人を おしなおそう。";
      const selected = state.drawn ?? [];
      const expected = range(row(),fromStart(row(),row().rank-1));
      if (selected.some(i=>!expected.includes(i))) return "はいりすぎたよ。「ひとつ もどす」を おして、かこみなおそう。";
      return feedback[state.issue]+(state.issue === "rangeStart" ? "" : " まだの 人を、せんで かこもう。");
    }
    return feedback[state.issue] || "";
  }

  function firstHint(q) {
    if (state.issue) return feedbackText();
    if (phase() === "start") return "もんだいの「"+word(q)+"から」と、おなじ ことばの はしを さがそう。";
    if (phase() === "mode") return "すうじの あとの ことばを みよう。";
    return "やじるしの はしから みよう。";
  }

  function refreshFeedback() {
    panel.querySelector("#ordinal-feedback").textContent = feedbackText();
    if (state.open && state.level === 1) panel.querySelector("#ordinal-help p").textContent = firstHint(row());
  }

  function setRange(next) {
    const current = state.drawn ?? [];
    if (next.length === current.length && next.every(i=>current.includes(i))) return;
    (state.rangeUndo ||= []).push(current);
    state.drawn = next;
  }

  function hint(q) {
    const kind = phase();
    if (state.level === 4) return '<h4>べつの れい</h4>'+example(q);
    const first = firstHint(q);
    const second = kind === "start" ? "はしを ひとつ きめると、そこが 1ばんめに なるよ。" :
      kind === "mode" ? "「ばんめ」は ばしょ。「人」は かず。しるしと わくの どちらを つかうかな。" :
      "やじるしの はしを「1」と いって、となりへ すすむたびに ひとつ ふやそう。";
    const third = kind === "start" ? "「"+word(q)+"」と かいて ある はしが、かぞえはじめだよ。" :
      kind === "mode" ? "すうじの あとは「"+(quantity() ? "人" : "ばんめ")+"」。"+second :
      "1ばんめに「1」を つけたよ。そこから つぎを たどろう。";
    return '<p>'+[first,second,third][state.level-1]+'</p>'+
      button("more",state.level===3 ? "べつの れい" : "つぎの ヒント","quiet-button");
  }

  function controls(kind) {
    if (kind === "mode") return '<div class="ordinal-modes" role="group" aria-label="しるしの つけかた">'+
      button("point",'✓ ひとつに しるし',"option",'aria-pressed="'+(state.response==="point")+'"')+
      button("range",'□ はしからの 人を かこむ',"option",'aria-pressed="'+(state.response==="range")+'"')+'</div>';
    if (kind === "read") return '<label class="ordinal-answer">こたえ <input id="ordinal-number" type="text" inputmode="numeric" '+
      'maxlength="1" autocomplete="off" value="'+(state.response ?? "")+'" aria-label="なんばんめの すうじ"> ばんめ</label>';
    return "";
  }

  function countCue(kind) {
    const fromFirst = "やじるしの はしを「1」と かぞえて、となりへ ひとつずつ たどろう。";
    const message = {
      start:"もんだいと おなじ ことばの はしを おそう。",
      point:fromFirst,
      read:fromFirst+" なんばんめか、わくに かこう。",
      range:drawing() ? "せんを かいて、はじめに もどろう。" :
        "やじるしの はしから かぞえて、さいごの 人を おそう。",
    }[kind];
    const action = kind==="range"&&drawing()?"trace":kind==="start"?"choose":kind==="read"?"type":"tap";
    return message?'<p id="ordinal-count-cue" data-action-cue="'+action+'">'+message+'</p>':"";
  }

  function problem(q) {
    const kind = phase();
    const correct = fromStart(q,q.rank-1);
    const mark = kind === "point" ? state.response : !kind && !quantity() && !q.other ? correct : null;
    const enclosed = kind === "range" ? (state.drawn ?? []) : [];
    const inputMode = kind === "range" ? '<p>いまは '+(drawing() ? 'せんで かこむ' : 'さいごの 人を おす（てだすけ）')+'。</p>'+
      button("method",drawing() ? "さいごの 人を おす（てだすけ）" : "せんで かこむ","quiet-button") : '';
    const diagram = !kind && quantity() ?
      '<div class="ordinal-compare"><div><p>'+word(q)+'から '+q.rank+'ばんめ</p>'+line(q,{mark:correct})+
      '</div><div><p>'+word(q)+'から '+q.rank+'人</p>'+line(q,{enclosed:range(q,correct)})+'</div></div>' :
      line(q,{mark,enclosed});
    return '<p>'+ (state.outcomes.length+1)+' / '+stage().rows.length+'もん</p>'+
      '<h3 id="ordinal-prompt" tabindex="-1">'+spoken()+'</h3>'+inputMode+countCue(kind)+diagram+
      (kind === "range" ? '<p id="ordinal-count" role="status">えらんだ 人 '+enclosed.length+'人</p>' : '')+
      (!kind && q.other ? '<p>'+word(q)+'から '+q.rank+'ばんめ</p>' : "")+controls(kind)+
      '<p id="ordinal-feedback" role="status" tabindex="-1">'+feedbackText()+'</p>'+
      (kind ? '<div class="ordinal-actions">'+button("check","たしかめる","primary")+
        (kind === "range" ? button("undo","ひとつ もどす","quiet-button",state.rangeUndo?.length ? "" : "disabled") : '')+
        button("hint",state.open ? "ヒントを とじる" : "ヒント","quiet-button",
          'aria-expanded="'+state.open+'" aria-controls="ordinal-help"')+'</div>'+
        '<aside id="ordinal-help" tabindex="-1"'+(state.open ? "" : " hidden")+'>'+
        (state.open ? hint(q) : "")+'</aside>' : button("next","つぎへ","primary"));
  }

  function render(target) {
    const self = state.outcomes.filter(levels=>levels.every(level=>level===0)).length;
    const allLevels = state.outcomes.flat();
    const steps = allLevels.filter(level=>level===0).length;
    panel.innerHTML = '<a class="back-link" href="#ordinal">れんしゅうを えらぶ</a>'+
      '<h2 id="stage-title" tabindex="-1">'+stage().title+'</h2>'+
      (state.intro !== undefined ? introduction() : row() ? problem(row()) : '<h3 id="ordinal-prompt" tabindex="-1">'+spoken()+'</h3>'+
        '<p>じぶんで '+self+'もん ／ てだすけあり '+(state.outcomes.length-self)+'もん</p>'+
        '<p>じぶんで '+steps+'かい ／ てだすけあり '+(allLevels.length-steps)+'かい</p>'+
        (stages[index+1] ? '<a href="#ordinal/'+(index+2)+'">つぎの れんしゅうへ</a>' : ""));
    if (target) panel.querySelector(target)?.focus({ preventScroll:!["#ordinal-prompt","#ordinal-feedback","#ordinal-help"].includes(target) });
    const pad = panel.querySelector("#ordinal-enclosure");
    if (!pad) return;
    const people = panel.querySelectorAll("[data-enclose-object]");
    EnclosureInput.attach(pad,people,ids=>{
      state.issue = ids===null ? "openLoop" : ids.length===0 ? "emptyLoop" : "";
      if (ids?.length) {
        setRange([...new Set([...(state.drawn ?? []),...ids])]);
        for (const [i,person] of people.entries()) {
          const selected = state.drawn.includes(i);
          person.classList.toggle("ordinal-enclosed",selected);
          person.setAttribute("aria-label",person.dataset.baseLabel+(selected ? "、かこんだ" : ""));
        }
        panel.querySelector("#ordinal-count").textContent = "えらんだ 人 "+state.drawn.length+"人";
        panel.querySelector("#ordinal-undo").disabled = false;
      }
      refreshFeedback();
      save();
    });
  }

  function handle(event) {
    const control = event.target.closest("button[id^=ordinal-]");
    if (!control) return;
    const [, action, position] = control.id.split("-");
    let focus = "#"+control.id;
    switch (action) {
      case "intro":
        state.intro++;
        if (state.intro === 2) focus = "#ordinal-begin";
        speak(spoken());
        break;
      case "begin":
        delete state.intro;
        focus = "#ordinal-prompt";
        speak(spoken());
        break;
      case "start":
      case "piece": {
        const next = Number(position);
        if (phase() === "range") {
          setRange(range(row(),next));
          state.rangeAssist = true;
        } else {
          state.response = state.response === next ? null : next;
        }
        state.issue = "";
        break;
      }
      case "point":
      case "range": state.response = action; state.issue = ""; break;
      case "method": state.rangeMode = drawing() ? "tap" : "draw"; state.issue = ""; break;
      case "undo": state.drawn = state.rangeUndo?.pop() || []; state.issue = ""; break;
      case "check": {
        const issue = check(row(),phase(),phase()==="range" ? state.drawn : state.response,quantity());
        state.issue = issue === "blank" && drawing() && ["openLoop","emptyLoop"].includes(state.issue) ? state.issue : issue;
        if (state.issue) {
          if (!["blank","openLoop","emptyLoop"].includes(state.issue)) state.level = Math.max(state.level,1);
          focus = "#ordinal-feedback";
        } else {
          state.levels.push((phase() === "range" && state.rangeAssist) ? Math.max(1,state.level) : state.level);
          Object.assign(state,{ response:null, level:0, open:false, demo:0 });
          focus = "#ordinal-prompt";
        }
        speak(feedbackText() || spoken());
        break;
      }
      case "hint": state.open = !state.open; state.level = Math.max(1,state.level); break;
      case "more": state.level = Math.min(4,state.level+1); focus = "#ordinal-help"; break;
      case "demo": state.demo = (state.demo+1)%3; break;
      case "next":
        state = fresh([...state.outcomes,state.levels]);
        focus = "#ordinal-prompt";
        speak(spoken());
        break;
    }
    save();
    render(focus);
  }

  function route(app, stageIndex, say, shouldFocus) {
    index = stageIndex;
    speak = say;
    app.innerHTML = '<section class="lesson-panel ordinal-lesson" aria-label="'+title+'"></section>';
    panel = app.firstElementChild;
    if (index === undefined) {
      const prior = load();
      panel.innerHTML = '<a class="back-link" href="#home">もくじへ</a><h2 id="stage-title" tabindex="-1">'+title+'</h2>'+
        '<ul class="ordinal-menu">'+stages.map(({ title, rows },i)=>'<li><a href="#ordinal/'+(i+1)+'">'+title+'</a> <small>'+
          (prior[i]?.outcomes.length || 0)+' / '+rows.length+'もん</small></li>').join("")+'</ul>';
      if (shouldFocus) panel.querySelector("#stage-title").focus({preventScroll:true});
      return null;
    }
    index = Math.max(0,Math.min(stages.length-1,index));
    const prior = load()[index];
    state = prior || fresh();
    if (!prior) state.intro = 0;
    if (phase() === "range" && typeof state.response === "number" && !state.drawn) {
      state.drawn = range(row(),state.response);
      state.rangeAssist = true;
    }
    if (phase() === "range") state.response = null;
    panel.addEventListener("click",handle);
    EnclosureInput.bindTouchConfirm(panel,"#ordinal-check,#ordinal-undo:not(:disabled),#ordinal-method",drawing,handle);
    panel.addEventListener("input",event=>{
      if (event.target.id !== "ordinal-number") return;
      const digits = event.target.value.normalize("NFKC").replace(/[^0-9]/g,"").slice(0,1);
      event.target.value = digits;
      state.response = digits || null;
      state.issue = "";
      refreshFeedback();
      save();
    });
    panel.addEventListener("keydown",event=>{
      if (event.key !== "Enter" || event.isComposing || event.target.id !== "ordinal-number") return;
      event.preventDefault();
      panel.querySelector("#ordinal-check").click();
    });
    render(shouldFocus ? "#stage-title" : "");
    if (shouldFocus) speak(spoken());
    return index;
  }

  return { route, spoken };
})();
