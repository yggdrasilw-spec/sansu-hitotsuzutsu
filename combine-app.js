"use strict";

const CombineLesson = (() => {
  const { title, stages, counts, starting, total, check } = CombineData;
  const key = "sansu-hitotsuzutsu-combine-v1";
  const shapes = {
    bow: "⋈", button: "⊙", star: "★", moon: "☾", flower: "✿", dot: "●", square: "■", diamond: "◆",
  };
  const fresh = (outcomes = []) => ({
    outcomes, levels: [], selected: [], moved: [], picked: null, ring: false,
    parts: ["", ""], sign: "", total: "", level: 0, open: false, issue: "", demo: 0,
  });
  const feedback = {
    unrelated: "おはなしで きかれた まとまりを えらぼう。いらない まとまりは もういちど おすと はずせるよ。",
    two: "まだ ふたつ そろって いないよ。もう ひとつ えらぼう。",
    unmoved: "まだ そとに まとまりが あるよ。えらんで、大きな わくを おそう。",
    unringed: "大きな わくの「ぜんぶを えらぶ」を おそう。",
    blank: "あいている ところに いれよう。",
    time: "おはなしの じゅんに、はじめの かず、あとからの かずを いれよう。",
    swapped: "わくの なまえと おなじ なまえの ところに、それぞれの かずを いれよう。",
    empty: "なにも ない わくは 0こ。そこの かずを もういちど みよう。",
    whole: "そこは ひとつの まとまりの かず。ふたつを あわせた かずは さいごに いれるよ。",
    first: "さいしょの わくの なかだけを かぞえよう。",
    second: "つぎの わくの なかだけを かぞえよう。",
    subtract: "どちらの まとまりも 大きな わくに はいったね。たす しるしを えらぼう。",
    emptyTotal: "ふたつとも から。大きな わくに はいった ものは あるかな。",
    partOnly: "ひとつの まとまりの かずだね。大きな わくの なかを ぜんぶ かぞえよう。",
    over: "おなじ ものを 2かい かぞえて いないか、わくの なかを たどろう。",
    under: "かぞえて いない ものが ないか、わくの なかを たどろう。",
  };
  let panel, index, state, speak;
  const stage = () => stages[index];
  const row = () => stage()?.rows[state.outcomes.length];
  const phase = () => stage()?.phases[state.levels.length];
  const circled = () => state.ring || !stage().phases.includes("ring") && state.levels.length >= 2;

  function load() {
    try { return JSON.parse(LessonRuns.storage.getItem(key)) || {}; } catch { return {}; }
  }

  function save() {
    const all = load();
    all[index] = state;
    try { LessonRuns.storage.setItem(key, JSON.stringify(all)); } catch {}
  }

  function story(q) {
    if (q.story) return q.story;
    if (q.growth) return q.item+"が ありました。あとから "+q.item+"が きました。いま なんこ？";
    return (q.only || q.item)+"を あわせると なんこ？";
  }

  function spoken() {
    if (state?.intro !== undefined && index !== undefined) return introCaption();
    const q = row();
    if (!q) return index === undefined ? "れんしゅうを えらぼう。" : "この れんしゅうは おわったよ。";
    return {
      choose: q.growth ? "はじめと あとからの まとまりを えらぼう。" : "あわせる ふたつを えらぼう。",
      move: "まとまりを おしてから、いれる わくを おそう。",
      ring: "ひとつの わくに はいった ぜんぶを えらぼう。",
      parts: "わくごとに かぞえて、しきに いれよう。",
      sign: "しきの しるしを えらぼう。",
      total: "ぜんぶで なんこ？",
    }[phase()] || "ぜんぶ たしかめたね。";
  }

  const button = (id, label, css = "", attrs = "") =>
    '<button type="button" id="combine-'+id+'" class="'+css+'" '+attrs+'>'+label+'</button>';

  function pieces(q, i, first = false) {
    const [, count, shape] = q.groups[i];
    if (count === 0) return '<span class="combine-empty">から</span>';
    return '<span class="combine-pieces">'+Array.from({ length: count }, (_, j) =>
      '<span class="combine-piece" role="img" aria-label="'+q.item+'">'+shapes[shape]+
      (first && j === 0 ? '<small>1</small>' : "")+'</span>').join("")+'</span>';
  }

  function group(q, i, { control, marked = false, hiddenPieces = false, first = false, newGroup = false } = {}) {
    const content = '<span class="combine-label">'+q.groups[i][0]+(marked ? ' <span aria-hidden="true">✓</span>' : "")+'</span>'+
      (hiddenPieces ? "" : pieces(q, i, first));
    const cls = "combine-group"+(marked ? " combine-picked" : "")+(newGroup ? " combine-enter" : "");
    if (control) return button("group-"+i, content, cls, 'aria-pressed="'+marked+'"');
    return '<div class="'+cls+'">'+content+'</div>';
  }

  function board(q, arrived = null) {
    const kind = phase();
    const moved = state.moved;
    const choosing = kind === "choose";
    const moving = kind === "move";
    const sources = q.groups.map((_, i) => {
      if (moved.includes(i) || (!choosing && !moving)) return "";
      return group(q, i, {
        control: choosing || state.selected.includes(i),
        marked: choosing ? state.selected.includes(i) : state.picked === i,
        hiddenPieces: choosing && Boolean(q.story),
      });
    }).join("");
    if (choosing) return '<div class="combine-sources">'+sources+'</div>';
    const guides = state.open && state.level >= 2;
    const visible = q.targets.filter(i => moved.includes(i));
    const inside = visible.map(i => group(q, i, {
      first: kind === "total" && guides && i === visible.find(id => q.groups[id][1] > 0),
      newGroup: arrived === i,
    })).join("");
    const label = q.growth && moving ? "ここに いれる" : moving ? "ひとつの わくに いれる" : "ぜんぶ";
    const ring = circled();
    const canPlace = moving && state.picked !== null;
    const canRing = kind === "ring";
    const frameButton = canPlace || canRing ?
      button("tray", canRing ? (ring ? "ぜんぶの しるしを はずす" : "ぜんぶを えらぶ") : label,
        "quiet-button", canRing ? 'aria-pressed="'+ring+'"' : "") : '<p class="combine-frame-label">'+label+'</p>';
    return (sources ? '<div class="combine-sources">'+sources+'</div>' : "")+
      '<div class="combine-tray'+(ring ? " combine-ring" : "")+'" role="group" aria-label="'+(ring ? "えらんだ ぜんぶ" : "大きな わく")+'">'+
      frameButton+'<div class="combine-groups">'+(inside || '<span class="combine-empty">まだ から</span>')+'</div></div>';
  }

  function input(name, value, label) {
    return '<label class="combine-field"><span>'+label+'</span><input id="combine-'+name+'" type="text" inputmode="numeric" '+
      'autocomplete="off" value="'+value+'" aria-label="'+label+'"></label>';
  }

  function expression(q) {
    const kind = phase();
    const active = ["parts", "sign", "total", undefined].includes(kind);
    if (!active) return "";
    if (!stage().phases.includes("parts")) {
      return kind ? input("total", state.total, "ぜんぶの かず") : '<p>ぜんぶで <strong>'+state.total+'</strong>こ</p>';
    }
    const names = q.targets.map(i => q.groups[i][0]);
    const term = (name, value) =>
      '<span class="combine-term"><span>'+name+'</span><strong>'+(value || "□")+'</strong></span>';
    return '<div class="combine-equation" role="group" aria-label="しき">'+
      (kind === "parts" ? input("part0", state.parts[0], names[0]) : term(names[0], state.parts[0]))+
      '<span class="combine-symbol">'+(state.sign || "□")+'</span>'+
      (kind === "parts" ? input("part1", state.parts[1], names[1]) : term(names[1], state.parts[1]))+
      '<span class="combine-symbol">＝</span>'+
      (kind === "total" ? input("total", state.total, "ぜんぶ") : term("ぜんぶ", state.total))+
      '</div>'+
      (kind === "sign" ? '<div class="combine-signs" role="group" aria-label="しきの しるし">'+
        button("plus", "＋", "option", 'aria-label="たす" aria-pressed="'+(state.sign === "＋")+'"')+
        button("minus", "−", "option", 'aria-label="ひく" aria-pressed="'+(state.sign === "−")+'"')+'</div>' : "");
  }

  function example(q) {
    const empty = counts(q).includes(0);
    const demo = { item: "チップ", groups: [["まるの チップ", empty ? 0 : 2, "dot"], ["ひしがたの チップ", 2, "diamond"]] };
    const groups = demo.groups.map((_, i) => group(demo, i)).join("");
    const messages = ["ふたつの まとまりが あるよ。どちらも つかうよ。",
      "ふたつとも ひとつの わくに いれたよ。まとまりの かずは おなじ。",
      "ぜんぶを えらぶと、大きな わくに しるしが つくよ。"];
    return '<h4>べつの れい</h4><div class="'+(state.demo === 0 ? "" : "combine-tray")+
      (state.demo === 2 ? " combine-ring" : "")+'"><div class="combine-groups">'+groups+'</div></div>'+
      '<p role="status">'+messages[state.demo]+'</p>'+
      (state.demo === 2 ? '<p>'+demo.groups[0][1]+' ＋ 2 ＝ '+(demo.groups[0][1]+2)+'</p>' : "")+
      button("demo", state.demo === 2 ? "はじめから みる" : "つぎの てを みる", "quiet-button");
  }

  function hint(q) {
    if (state.level === 4) return example(q);
    const kind = phase();
    const firstName = q.groups[q.targets[0]][0];
    const where = {
      choose: "おはなしに でてくる まとまりの なまえを みよう。",
      move: "大きな わくの そとに のこる まとまりを みよう。",
      ring: "ふたつが はいった わくを みよう。",
      parts: "しきの らんと、わくの なまえを みよう。",
      sign: "ふたつの まとまりを どう したか おもいだそう。",
      total: "大きな わくの なかを みよう。",
    };
    const why = {
      choose: q.growth ? "はじめに あった ぶんと、あとから きた ぶんで ふたつだよ。" :
        "ぜんぶを しらべる ものを ふたつ さがそう。",
      move: "わくに いれても、ひとつずつの まとまりの かずは かわらないよ。",
      ring: "大きな わくには、ふたつの まとまりが どちらも はいって いるよ。",
      parts: "わくの なまえを たよりに、ひとつの わくずつ かぞえよう。からなら 0だよ。",
      sign: "ふたつとも わくの なかに あるね。かずが あわさる しるしは どれかな。",
      total: "ひとつめを かぞえたら、その つづきから もう ひとつも かぞえよう。",
    };
    const model = {
      choose: "「"+firstName+"」は つかうよ。もう ひとつは どれかな。",
      move: "まとまりを おすと ✓ が つくよ。それから 大きな わくを おしてね。",
      ring: "「ぜんぶを えらぶ」を おすと、ふたつが はいった わくに しるしが つくよ。",
      parts: "「"+firstName+"」は "+counts(q)[0]+"こ。おなじ なまえの らんに いれよう。",
      sign: "あわせるときは「＋」を つかうよ。しきの まんなかに おこう。",
      total: total(q) ? "さいしょの ひとつを「1」と かぞえよう。つぎは いくつ？" :
        "からの わくを ふたつ あわせても、ものは ふえないね。",
    };
    return '<p>'+[feedback[state.issue] || where[kind], why[kind], model[kind]][state.level-1]+'</p>'+
      button("more", state.level === 3 ? "べつの れい" : "つぎの ヒント", "quiet-button");
  }

  const starterRows = [
    {item:"タイル",groups:[["まる",2,"dot"],["しかく",4,"square"]],targets:[0,1]},
    {item:"つみき",groups:[["はじめ",3,"square"],["あとから",2,"square"]],targets:[0,1]},
    {item:"カード",groups:[["アキの ぶん",2,"star"],["ヒロの ぶん",3,"star"],["はこの なか",1,"star"]],targets:[0,1]},
    {item:"タイル",groups:[["ひだり",0,"dot"],["みぎ",2,"dot"]],targets:[0,1]},
  ];
  const introCaption = () => [
    ["まとまりごとに かぞえよう。","2つの まとまりを ひとつの わくに いれたよ。","わくごとの かずを たすと、ぜんぶの かず。"],
    ["はじめは 3こ。あとから 2こ きたよ。","はじめの ぶんに、あとからの 2こを いれたよ。","はじめ、あとから、ぜんぶの じゅんで かこう。"],
    ["アキと ヒロの カードを あわせるよ。","アキと ヒロの ぶんが はいったよ。はこの ぶんは のこる。","おはなしで きかれた ふたりの ぶんだけ たすよ。"],
    ["ひだりの わくには なにも ないよ。","からの わくを あわせても、ものは ふえないよ。","からの わくは 0こ と かくよ。"],
  ][index-1][state.intro];
  function introduction() {
    const q = starterRows[index-1];
    const turn = state.intro;
    const groups = q.targets.map(i=>group(q,i,{})).join("");
    const [a,b] = counts(q);
    const separate = q.groups.length > 2 ? group(q,2,{}) : "";
    return '<small>べつの みほん</small><h3 id="combine-prompt" tabindex="-1">'+introCaption()+'</h3>'+
      '<div class="combine-groups'+(turn ? " combine-tray" : "")+'">'+groups+'</div>'+separate+
      (turn === 2 ? '<p class="combine-equation">'+a+' ＋ '+b+' ＝ '+(a+b)+'</p>'+button("begin","れんしゅうへ","primary") :
        button("intro",turn ? "しきに する" : index === 2 ? "あとからの ぶんを いれる" : "ふたつを あわせる","quiet-button","data-guide"));
  }

  const firstModel = () => index === 0 && phase() === "choose" && !state.outcomes.length;

  function problem(q, arrived) {
    const kind = phase();
    return '<p>'+(state.outcomes.length+1)+' / '+stage().rows.length+'もん</p>'+
      '<p id="combine-story">'+story(q)+'</p><h3 id="combine-prompt" tabindex="-1">'+spoken()+'</h3>'+
      (firstModel() && !state.open ? '<aside class="combine-starter" aria-label="みほん">'+example(q)+'</aside>' : '')+
      board(q, arrived)+expression(q)+'<p id="combine-feedback" role="status" tabindex="-1">'+
      (feedback[state.issue] || "")+'</p>'+
      (kind ? '<div class="combine-actions">'+button("check", "たしかめる", "primary")+
        button("hint", state.open ? "ヒントを とじる" : "ヒント", "quiet-button",
          'aria-expanded="'+state.open+'" aria-controls="combine-help"')+'</div>'+
        '<aside id="combine-help" tabindex="-1"'+(state.open ? "" : " hidden")+'>'+
        (state.open ? hint(q) : "")+'</aside>' : button("next", "つぎへ", "primary"));
  }

  function render(target, arrived) {
    const levels = state.outcomes.flat();
    const independent = state.outcomes.filter(attempt => attempt.every(level => level === 0)).length;
    const independentPhases = levels.filter(level => level === 0).length;
    panel.innerHTML = '<a class="back-link" href="#combine">れんしゅうを えらぶ</a>'+
      '<h2 id="stage-title" tabindex="-1">'+stage().title+'</h2>'+
      (state.intro !== undefined ? introduction() : row() ? problem(row(), arrived) : '<h3 id="combine-prompt" tabindex="-1">'+spoken()+'</h3>'+
        '<p>じぶんで '+independent+'もん ／ てだすけあり '+(state.outcomes.length-independent)+'もん</p>'+
        '<p>じぶんで '+independentPhases+'かい ／ てだすけあり '+(levels.length-independentPhases)+'かい</p>'+
        (stages[index+1] ? '<a href="#combine/'+(index+2)+'">つぎの れんしゅうへ</a>' : ""));
    if (target) panel.querySelector(target)?.focus({ preventScroll: target === "#stage-title" });
  }

  function handle(event) {
    const control = event.target.closest("button[id^=combine-]");
    if (!control) return;
    const [, action, position] = control.id.split("-");
    let focus = "#"+control.id;
    let arrived;
    switch (action) {
      case "intro":
        state.intro++;
        if (state.intro === 2) focus = "#combine-begin";
        speak(spoken());
        break;
      case "begin":
        delete state.intro;
        focus = "#combine-prompt";
        speak(spoken());
        break;
      case "group": {
        const id = Number(position);
        if (phase() === "choose") state.selected = state.selected.includes(id) ?
          state.selected.filter(i => i !== id) : [...state.selected, id];
        else if (phase() === "move") {
          state.picked = state.picked === id ? null : id;
          if (state.picked !== null) focus = "#combine-tray";
        }
        state.issue = "";
        break;
      }
      case "tray":
        if (phase() === "ring") state.ring = !state.ring;
        else {
          arrived = state.picked;
          state.moved.push(state.picked);
          state.picked = null;
          const remaining = row().targets.find(i => !state.moved.includes(i));
          focus = remaining === undefined ? "#combine-check" : "#combine-group-"+remaining;
        }
        state.issue = "";
        break;
      case "plus":
      case "minus": state.sign = action === "plus" ? "＋" : "−"; state.issue = ""; break;
      case "check": {
        const kind = phase();
        state.issue = check(row(), kind, state);
        if (state.issue) {
          if (state.issue !== "blank") {
            state.level = Math.max(1, state.level);
            state.open = true;
          }
          focus = "#combine-feedback";
        } else {
          state.levels.push(firstModel() ? Math.max(1,state.level) : state.level);
          if (kind === "choose") state.moved = starting(row());
          Object.assign(state, { level: 0, open: false, demo: 0 });
          focus = "#combine-prompt";
        }
        speak(feedback[state.issue] || spoken());
        break;
      }
      case "hint": state.open = !state.open; state.level = Math.max(1, state.level); break;
      case "more": state.level = Math.min(4, state.level+1); focus = "#combine-help"; break;
      case "demo": state.demo = (state.demo+1)%3; break;
      case "next": state = fresh([...state.outcomes, state.levels]); focus = "#combine-prompt"; speak(spoken()); break;
    }
    save();
    render(focus, arrived);
  }

  function route(app, stageIndex, say, shouldFocus) {
    index = stageIndex;
    speak = say;
    app.innerHTML = '<section class="lesson-panel combine-lesson" aria-label="'+title+'"></section>';
    panel = app.firstElementChild;
    if (index === undefined) {
      const prior = load();
      panel.innerHTML = '<a class="back-link" href="#home">もくじへ</a><h2 id="stage-title" tabindex="-1">'+title+'</h2>'+
        '<ul class="group-menu">'+stages.map(({ title, rows }, i) => '<li><a href="#combine/'+(i+1)+'">'+title+'</a> <small>'+
          (prior[i]?.outcomes.length || 0)+' / '+rows.length+'もん</small></li>').join("")+'</ul>';
      if (shouldFocus) panel.querySelector("#stage-title").focus({ preventScroll: true });
      return null;
    }
    index = Math.max(0, Math.min(stages.length-1, index));
    const prior = load()[index];
    state = prior || fresh();
    if (!prior && index > 0) state.intro = 0;
    panel.addEventListener("click", handle);
    panel.addEventListener("input", event => {
      const field = event.target;
      const match = /^combine-(part[01]|total)$/.exec(field.id);
      if (!match || event.isComposing) return;
      const digits = field.value.normalize("NFKC").replace(/[^0-9]/g, "").slice(0, 2);
      field.value = digits;
      if (match[1] === "total") state.total = digits;
      else state.parts[Number(match[1].at(-1))] = digits;
      state.issue = "";
      panel.querySelector("#combine-feedback").textContent = "";
      save();
    });
    panel.addEventListener("keydown", event => {
      if (event.key !== "Enter" || event.isComposing || event.target.tagName !== "INPUT") return;
      event.preventDefault();
      if (event.target.id === "combine-part0") panel.querySelector("#combine-part1").focus();
      else panel.querySelector("#combine-check").click();
    });
    render(shouldFocus ? "#stage-title" : "");
    if (shouldFocus) speak(spoken());
    return index;
  }

  return { route, spoken };
})();
