"use strict";

const CapacityLesson = (() => {
  const { title, stages, names, shapes, common, height, more, order, difference, remaining } = CapacityData;
  const storage = "sansu-hitotsuzutsu-capacity-v1";
  const prompts = {
    reason: "どうして おなじ いれものに うつしたのかな？",
    pair: "あ と い から、1ぱいずつ えらんで くみに しよう。",
    mark: "くみに なっていない コップを おして、しるしを つけよう。",
    compare: "みずが おおいのは どちら？",
    rank: "みずが おおい じゅんに、コップを おそう。",
    sign: "あまった ぶんを しらべる しるしは どちら？",
    difference: "ちがいは なんばい ぶん？",
  };
  const hints = {
    pour: ["まだ みずが のこっている いれものを みよう。", "おなじ はばの いれものなら、みずの うえの たかさで くらべられるよ。", "てんせんの いれものから、したの おなじ なまえの いれものへ。"],
    reason: ["うつした あと、ふたつの はばを みよう。", "はばが おなじだと、1ぱい ふえた ときの たかさも おなじ。", "うつした あとに くらべられる ところを えらぼう。"],
    pair: ["くみの ばんごうが ない ところを みよう。", "あ と い から ひとつずつ。1ぱいは 1かいだけ つかうよ。", "てんせんの 1ぱいを おして、その あいてを さがそう。"],
    mark: ["くみの ばんごうが ついていない ところを みよう。", "くみの ぶんは おなじ。あいての いない ぶんが ちがいだよ。", "てんせんの ところから しるしを つけよう。なければ『のこり なし』を えらぼう。"],
    compare: ["あ と い の みずの りょうを みくらべよう。", "おなじ はばなら、みずの うえが たかい ほうに たくさん はいるよ。", "うつした みずの うえを ゆびで たどろう。おなじ たかさも あるよ。"],
    rank: ["まだ えらんでいない みずの うえを みよう。", "いちばん おおい ものから。つぎは のこりの なかで おおい ものを えらぶよ。", "まだ えらんでいない いれものを ふたつ くらべよう。"],
    sign: ["ちがいを しらべるよ。", "おおい ほうから くみに した ぶんを とると、あまった ぶんに なるよ。", "しきの ひだりの かずから、みぎの かずだけ ○を けす まねを しよう。"],
    difference: ["おなじ ぶんを とった あとの かずを みよう。", "しきの みぎの かずは、くみに できた ぶんだよ。", "しるしの ついた ところを ひとつずつ かぞえよう。"],
  };
  const feedback = {
    pour: "まだ うつしていない みずが あるよ。",
    destination: "うえと おなじ なまえの いれものへ うつそう。",
    reason: "みずの りょうは うつしても おなじ。はばと みずの うえに ちゅうもく。",
    pair: "まだ あ と い の りょうほうに、くみを つくれる ところが あるよ。",
    mark: "ばんごうが なく、まるも ない コップを おそう。",
    markPaired: "ばんごうが ある コップの まるを おすと、まるを けせるよ。",
    none: "あいてが いない ところが あるか、もういちど みよう。",
    compare: "いれものの ふちで なく、みずの りょうを くらべよう。",
    rank: "おおい ものから ならべよう。「ひとつ もどす」で なおせるよ。",
    rankIncomplete: "まだ じゅんばんの ない コップが あるよ。",
    sign: "ふたつを あわせる ときと、ちがいを しらべる ときを くらべよう。",
    difference: "くみを つくった ぶんを のぞいて、のこりを かぞえよう。",
    blank: "こたえを いれるか、えらぼう。",
  };
  let panel, index, state, say, gesture, suppressClick;
  const stage = () => stages[index];
  const row = () => stage().rows[state.results.length];
  const phase = () => stage().phases[state.at];
  const solo = () => index === stages.length - 1;
  const pressed = value => ' aria-pressed="'+Boolean(value)+'"';
  const highlighted = value => value ? " data-guide" : "";
  const help3 = () => state.open && state.level === 3;
  const initialPour = () => index === 0 && state.results.length === 0 && phase() === "pour";
  const initialRank = () => state.results.length === 0 && phase() === "rank";
  const surfaceHelp = kind => state.open && state.level <= 3 &&
    (kind === "reason" || kind === "rank" || (index === 0 && kind === "compare"));
  const key = (action, value) => "capacity-"+action+(value === "" ? "" : "-"+value);
  const button = (action, value, word, options = {}) =>
    '<button type="button" id="'+key(action,value)+'" class="'+(options.style || "quiet-button")+
    '" data-act="'+action+'" data-value="'+value+'"'+(options.attrs || "")+'>'+word+'</button>';
  const simple = (action, word, options) => button(action, "", word, options);
  const description = text => ' aria-label="'+text+'"';

  function fresh(results = [], keypad = false) {
    return { results, keypad, at: 0, levels: [], poured: [], source: "", pairs: [], cup: "", marks: [],
      none: false, choice: "", rank: [], value: "", level: 0, open: false, issue: "" };
  }

  function load() {
    try { return JSON.parse(LessonRuns.storage.getItem(storage)) || {}; } catch { return {}; }
  }

  function save() {
    const all = load();
    all[index] = state;
    try { LessonRuns.storage.setItem(storage, JSON.stringify(all)); } catch {}
  }

  function task() {
    if (!row()) return "この れんしゅうは おわったよ。";
    if (phase() === "pour") {
      if (state.poured.length === row().length) return "うつせたね。「たしかめる」を おそう。";
      if (state.source !== "") return "したの おなじ なまえの コップを おそう。";
      return "まず、うえの コップを おそう。";
    }
    if (phase() === "pair") {
      if (state.pairs.length === Math.min(...row())) return "くめたね。「たしかめる」を おそう。";
      if (state.cup) return "つぎに、「"+names[1-Number(state.cup[0])]+"」の コップを 1つ おそう。";
    }
    if (solo() && phase() === "sign") return "ちがいを しらべる しきの しるしは？";
    return prompts[phase()] || "みずの かさを くらべられたね。";
  }

  function amounts(q) {
    return names.slice(0, q.length).map((name, i) => name+" は "+q[i]+"はい ぶん").join("、");
  }

  function spoken() {
    if (index === undefined) return title;
    return row() && solo() ? amounts(row())+"。"+task() : task();
  }

  function graphic(shape, units) {
    const fill = units ? height(units, shape.width)+2 : 0;
    return '<span aria-hidden="true" class="capacity-graphic" style="--width:'+shape.width+'px;--wall:'+
      shape.wall+'px;--fill:'+fill+'px"><span class="capacity-water"'+(units ? "" : " data-empty")+'></span></span>';
  }

  function pourExample() {
    return '<figure class="capacity-pour-example">'+
      '<figcaption>'+ (state.level === 4 ? "べつの れい。" : "みほん。")+
      'うえの コップを おす。したの おなじ なまえを おすと、みずが うつる。</figcaption>'+
      '<div aria-hidden="true" class="capacity-transfer-example">'+
      '<span>'+graphic(shapes[0], 3)+'<strong>え</strong></span>'+
      '<span class="capacity-example-arrow">→</span>'+
      '<span>'+graphic(shapes[0], 0)+'<strong>から</strong></span>'+
      '<span>'+graphic(common, 3)+'<strong>え</strong></span></div></figure>';
  }

  function compareExample(ranking, introduction = false) {
    const values = introduction ? [4, 1, 2] : ranking ? [2, 5, 3] : [2, 5];
    const ranks = order(values);
    return '<figure class="capacity-compare-example">'+
      '<figcaption>'+ (introduction ? "みほん。" : "べつの れい。")+
      (ranking ? 'みずの せんが たかい ほうから、1、2、3。' :
        'おなじ はばなら、みずの せんが うえに ある ほうが おおい。みずの せんが そろうと おなじ。')+
      '</figcaption><div class="capacity-mini-vessels">'+values.map((n, i) => {
        const caption = ranking ? (ranks.indexOf(i)+1)+'ばん' : i === ranks[0] ? "おおい" : "";
        return '<div role="img"'+description(n+'はい ぶん '+caption)+'>'+
          graphic(common, n)+'<strong aria-hidden="true">'+caption+'</strong></div>';
      }).join("")+'</div></figure>';
  }

  function vessels(q, kind) {
    const pouring = kind === "pour";
    const focus = state.source === "" ? q.findIndex((_, i) => !state.poured.includes(i)) : Number(state.source);
    return '<div class="capacity-board"'+(pouring ? ' data-pouring' : '')+
      (surfaceHelp(kind) ? ' data-water-guide' : '')+' style="--vessels:'+q.length+'">'+q.map((n, i) => {
      const name = names[i];
      const moved = state.poured.includes(i);
      const shape = shapes[i];
      const source = pouring ? button("source", i, graphic(shape, moved ? 0 : n)+
        '<strong>'+name+'</strong><small>'+ (moved ? "うつした" : "もとの いれもの")+'</small>', {
        style: "quiet-button capacity-sample",
        attrs: pressed(state.source === String(i))+highlighted(help3() && i === focus && state.source === "")+
          description(name+"の もとの いれもの"+(moved ? "。から" : "")),
      }) : "";
      const contents = graphic(common, moved ? n : 0)+'<strong>'+name+'</strong>';
      const targetName = name+"の "+(pouring ? "うつす さき。" : "コップ。")+(moved ? n+"はい ぶん" : "から");
      const selectedSource = pouring && state.source === String(i);
      const guideDestination = selectedSource && (initialPour() || help3());
      const rank = state.rank.indexOf(i)+1;
      const target = pouring ? button("target", i, contents+'<small>うつす さき</small>', {
        style: "quiet-button capacity-target", attrs: description(targetName)+highlighted(guideDestination),
      }) : kind === "rank" ? button("rank", i, contents+
        '<span class="capacity-rank-badge">'+(rank ? rank+"ばん" : "えらぶ")+'</span>', {
        style: "quiet-button capacity-target", attrs: description(targetName+(rank ? "。"+rank+"ばん" : ""))+pressed(rank > 0),
      }) : '<div class="capacity-target" role="img"'+description(targetName)+'>'+contents+'</div>';
      return '<div class="capacity-vessel">'+source+
        (pouring ? '<span class="capacity-pour-arrow" aria-hidden="true">'+(guideDestination ? "↓" : "")+'</span>' : "")+
        target+'</div>';
    }).join("")+'</div>';
  }

  function cupPicture(pair) {
    return '<span class="capacity-unit" aria-hidden="true">'+
      (pair ? '<span class="capacity-pair-number">'+pair+'</span>' : "")+'</span>';
  }

  function cups(q, kind) {
    const pairing = kind === "pair";
    const marking = kind === "mark";
    const free = remaining(q, state.pairs);
    const guideId = pairing && state.cup ? free.find(id => id[0] !== state.cup[0]) :
      free.find(id => !state.marks.includes(id));
    return '<div class="capacity-cups">'+q.map((n, side) =>
      '<div role="group"'+description(names[side]+'の みず')+'><strong>'+names[side]+'</strong>'+
      (pairing ? Array.from({ length: n }, (_, i) => side+"-"+i) :
        [...state.pairs.map(pair => pair.find(id => id[0] === String(side))), ...free.filter(id => id[0] === String(side))]
      ).map(id => {
        const i = Number(id.split("-")[1]);
        const pair = state.pairs.findIndex(ids => ids.includes(id)) + 1;
        const marked = state.marks.includes(id);
        const graphic = cupPicture(pair);
        const label = names[side]+"の "+(i+1)+"ばんめの 1ぱい"+(pair ? "。くみ "+pair : "");
        const badge = (marked ? " data-ring" : "")+(pair ? " data-paired" : "");
        return (pairing && !pair) || marking ? button("cup", id, graphic, {
          style: "quiet-button capacity-cup-control",
          attrs: description(label)+pressed(pairing ? state.cup === id : marked)+badge+
            highlighted(help3() && id === guideId),
        }) : '<span class="capacity-cup" role="img"'+description(label)+badge+'>'+graphic+'</span>';
      }).join("")+'</div>').join("")+'</div>';
  }

  function options(items) {
    return '<div class="capacity-answers">'+items.map(([value, label]) =>
      button("choice", value, label, { style: "option", attrs: pressed(state.choice === value) })).join("")+'</div>';
  }

  function equation(q, kind) {
    const term = (value, label) => '<span>'+value+
      (index === 1 ? '<small>'+label+'</small>' : "")+'</span>';
    return '<p class="capacity-equation">'+term(Math.max(...q), "おおい ほう")+
      (kind === "sign" ? " □ " : " − ")+term(Math.min(...q), "くみに した ぶん")+
      " ＝ "+term("□", "あまり")+"</p>";
  }

  function answer(q, kind) {
    if (kind === "reason") return options([["rim", "いれものの ふちを くらべる"], ["water", "みずの うえを くらべる"]]);
    if (kind === "compare") return options([["0", "あ"], ["1", "い"], ["same", "おなじ"]]);
    if (kind === "mark") return '<div class="capacity-answers">'+simple("none", "のこり なし", {
      attrs: pressed(state.none)+highlighted(help3() && !remaining(q, state.pairs).length),
    })+'</div>';
    if (kind === "sign") return equation(q, kind)+options([["plus", "＋"], ["minus", "−"]]);
    if (kind !== "difference") return "";
    return equation(q, kind)+'<div class="capacity-answers"><label>こたえ <input id="capacity-value" type="text" '+
      'inputmode="numeric" autocomplete="off" maxlength="2" value="'+state.value+'"> はい ぶん</label>'+
      simple("keypad", "すうじの ボタン", { attrs: ' aria-controls="capacity-keys" aria-expanded="'+state.keypad+'"' })+'</div>'+
      '<div id="capacity-keys" class="capacity-keypad"'+(state.keypad ? "" : " hidden")+'>'+
      Array.from({ length: 10 }, (_, i) => button("digit", (i+1)%10, (i+1)%10)).join("")+
      simple("erase", "けす")+'</div>';
  }

  function help(kind) {
    if (state.level === 4 && kind === "pour") return pourExample();
    if (state.level === 4 && (kind === "reason" || kind === "rank" || (index === 0 && kind === "compare"))) {
      return compareExample(kind === "rank");
    }
    if (state.level === 4) return pairingExample(kind, true);
    let tip = hints[kind][state.level-1];
    if (kind === "pair" && state.pairs.length === Math.min(...row())) tip = task();
    else if (kind === "pair" && state.cup) tip = task();
    if (kind === "mark" && state.level === 3 && !remaining(row(), state.pairs).length) {
      tip = "どの コップにも くみの ばんごうが あるよ。「のこり なし」を おそう。";
    }
    if (kind === "rank") {
      const unranked = row().length-state.rank.length;
      if (unranked === 0) tip = [
        "1ばんから、みずの せんが だんだん ひくく なるかな？",
        "まず 1ばんと 2ばんの、みずの せんを くらべよう。",
        "じゅんばんを かえたい ときは、「ひとつ もどす」を おそう。",
      ][state.level-1];
      if (unranked === 1) tip = "まだ ばんごうの ない コップを おそう。";
    }
    if (index === 1 && kind === "compare") tip = [
      "あ と い の しるしを みくらべよう。",
      "くみに なった ぶんは おなじ。あいてが いない ほうに みずが おおく あるよ。",
      "しるしが なければ、ぜんぶ くみが できたか みよう。",
    ][state.level-1];
    if (solo() && kind === "compare" && state.level >= 2) tip = "1ぱいが おなじ おおきさ。はいの かずを くらべよう。";
    if (solo() && kind === "difference" && state.level === 3) tip = "おおい かずから、すくない かずだけ ○を けす まねを しよう。";
    return '<p>'+tip+'</p>'+simple("more", state.level === 3 ? "べつの れい" : "つぎの ヒント");
  }

  const initialCups = () => !state.results.length && ["pair", "mark"].includes(phase());

  function pairingExample(kind, extra = false) {
    const count = extra ? 1 : 2;
    const total = extra ? 4 : 3;
    const pairing = kind === "pair";
    const marking = kind === "mark";
    const instruction = pairing ? "りょうほうを 1つずつ おすと、くみに おなじ ばんごうが つく。" :
      marking ? "ばんごうが ない コップを おすと、まるが つく。" :
        "おおい ほうから、くみに した ぶんを ひく。";
    return '<figure class="capacity-mark-example"><figcaption>'+
      (extra ? "べつの れい。" : "みほん。")+instruction+'</figcaption>'+
      '<div class="capacity-cups capacity-example-pairs" role="img"'+description(count+"くみ。あまりは "+(total-count)+"はい。")+'>'+
      [count, total].map((n, side) => '<div><strong>'+(side ? "お" : "え")+'</strong>'+
        Array.from({ length: n }, (_, i) => '<span class="capacity-cup"'+
          (i < count ? ' data-paired' : !pairing ? ' data-ring' : '')+'>'+
          cupPicture(i < count ? i+1 : 0)+'</span>').join("")+'</div>').join("")+'</div>'+
      (pairing || marking ? "" : '<p>'+total+" − "+count+" ＝ "+(total-count)+'</p>')+'</figure>';
  }

  function render(focus) {
    const q = row();
    const kind = phase();
    const independent = state.results.filter(result => result.every(level => level === 0)).length;
    const checkCount = state.results.flat();
    const cupBoard = !solo() && index === 1 && kind !== "pour";
    panel.innerHTML = '<a class="back-link" href="#capacity">れんしゅうを えらぶ</a>'+
      '<h2 id="stage-title" tabindex="-1">'+stage().title+'</h2>'+
      (q ? '<p>'+(state.results.length+1)+' / '+stage().rows.length+'もん</p>' : "")+
      '<h3 id="capacity-prompt" tabindex="-1"'+(kind === "pour" ? ' data-action-cue="move" aria-live="polite"' :
        ["rank", "pair", "mark"].includes(kind) ? ' data-action-cue="tap"' : "")+'>'+task()+'</h3>'+
      (q && initialPour() ? pourExample() : "")+
      (q && initialCups() ? pairingExample(kind) : "")+
      (q && initialRank() ? compareExample(true, true) : "")+
      (q ? (solo() ? '<p class="capacity-amounts">'+amounts(q)+'</p>' :
        cupBoard ? cups(q, kind) : vessels(q, kind))+

        (kind ? answer(q, kind)+
          '<p id="capacity-feedback" role="status" tabindex="-1">'+(feedback[state.issue] || "")+'</p>'+
          '<div class="capacity-actions">'+simple("check", "たしかめる", { style: "primary" })+
          simple("hint", state.open ? "ヒントを とじる" : "ヒント", {
            attrs: ' aria-expanded="'+state.open+'" aria-controls="capacity-help"',
          })+(["pour", "pair", "mark", "rank"].includes(kind) ? simple("undo", "ひとつ もどす") : "")+'</div>'+
          '<aside id="capacity-help" tabindex="-1"'+(state.open ? '>'+help(kind) : ' hidden>')+'</aside>' :
          simple("next", "つぎへ", { style: "primary" })) :
        '<p>じぶんで '+independent+'もん ／ てだすけあり '+(state.results.length-independent)+'もん</p>'+
        '<p>じぶんで '+checkCount.filter(level => level === 0).length+'かい ／ てだすけあり '+checkCount.filter(Boolean).length+'かい</p>'+
        (stages[index+1] ? '<a href="#capacity/'+(index+2)+'">つぎの れんしゅうへ</a>' : ""));
    if (focus) (panel.querySelector("#"+focus) || panel.querySelector("#capacity-check") ||
      panel.querySelector("#capacity-prompt"))?.focus({ preventScroll: focus !== "capacity-help" });
  }

  function problem(q, kind) {
    if (kind === "pour") return state.poured.length === q.length ? "" : "pour";
    if (kind === "pair") return state.pairs.length === Math.min(...q) ? "" : "pair";
    if (kind === "mark") {
      const free = remaining(q, state.pairs);
      if (state.marks.some(id => !free.includes(id))) return "markPaired";
      if (!free.length) return state.none ? "" : "none";
      return state.marks.length === free.length ? "" : "mark";
    }
    if (kind === "rank") {
      if (state.rank.length < q.length) return "rankIncomplete";
      return state.rank.join() === order(q).join() ? "" : "rank";
    }
    if (kind === "difference") return state.value === "" ? "blank" : Number(state.value) === difference(q) ? "" : "difference";
    if (!state.choice) return "blank";
    const target = { compare: more(q), reason: "water", sign: "minus" }[kind];
    return state.choice === target ? "" : kind;
  }

  function report(issue) {
    state.issue = issue;
    if (issue !== "blank") {
      state.level = Math.max(1, state.level);
      state.open = true;
    }
    say(feedback[issue]);
    return "capacity-feedback";
  }

  function check() {
    const issue = problem(row(), phase());
    if (issue) return report(issue);
    state.levels.push(Math.max(state.level, Number(initialPour() || initialCups() || initialRank())));
    Object.assign(state, { at: state.at+1, issue: "", level: 0, open: false, choice: "", source: "", cup: "" });
    say(spoken());
    return "capacity-prompt";
  }

  function pour(value) {
    if (state.source === "") return report("pour");
    if (state.source !== value) return report("destination");
    const i = Number(value);
    if (!state.poured.includes(i)) state.poured.push(i);
    state.source = "";
    const next = row().findIndex((_, j) => !state.poured.includes(j));
    return next < 0 ? "capacity-check" : key("source", next);
  }

  function cup(value) {
    if (phase() === "mark") {
      state.none = false;
      state.marks = state.marks.includes(value) ? state.marks.filter(id => id !== value) : [...state.marks, value];
      return key("cup", value);
    }
    if (state.cup && state.cup[0] !== value[0]) {
      state.pairs.push([state.cup, value]);
      state.cup = "";
      const next = remaining(row(), state.pairs).find(id => id[0] === value[0]);
      return next && state.pairs.length < Math.min(...row()) ? key("cup", next) : "capacity-check";
    }
    state.cup = state.cup === value ? "" : value;
    return key("cup", value);
  }

  function undo() {
    switch (phase()) {
      case "pour":
        if (state.source === "") state.poured.pop();
        state.source = "";
        break;
      case "pair":
        if (!state.cup) state.pairs.pop();
        state.cup = "";
        break;
      case "mark":
        if (!state.none) state.marks.pop();
        state.none = false;
        break;
      case "rank": state.rank.pop(); break;
    }
  }

  function click(event) {
    const control = event.target.closest("button[data-act]");
    if (!control || (suppressClick && event.detail > 0)) return;
    const { act, value } = control.dataset;
    let focus = control.id;
    if (["source", "target", "cup", "none", "choice", "rank", "digit", "erase", "undo"].includes(act)) state.issue = "";
    switch (act) {
      case "source":
        if (!state.poured.includes(Number(value))) state.source = state.source === value ? "" : value;
        break;
      case "target": focus = pour(value); break;
      case "cup": focus = cup(value); break;
      case "none": state.none = !state.none; state.marks = []; break;
      case "choice": state.choice = value; break;
      case "rank":
        if (state.rank.includes(Number(value))) state.rank = state.rank.slice(0, state.rank.indexOf(Number(value)));
        else state.rank.push(Number(value));
        break;
      case "digit": state.value = (state.value+value).slice(0, 2); break;
      case "erase": state.value = state.value.slice(0,-1); break;
      case "keypad": state.keypad = !state.keypad; break;
      case "undo": undo(); break;
      case "check": focus = check(); break;
      case "hint": state.open = !state.open; state.level = Math.max(1, state.level); break;
      case "more": state.level = Math.min(4, state.level+1); focus = "capacity-help"; break;
      case "next":
        state = fresh([...state.results, state.levels], state.keypad);
        focus = "capacity-prompt";
        say(spoken());
        break;
    }
    save();
    render(focus);
  }

  function pointer(event) {
    if (event.type === "pointerdown") {
      suppressClick = false;
      const control = event.target.closest('button[data-act="cup"], button[data-act="source"]');
      if (control && event.isPrimary && event.button === 0) {
        gesture = { start: control, pointer: event.pointerId, swept: false };
        control.setPointerCapture(event.pointerId);
      }
      return;
    }
    if (!gesture || gesture.pointer !== event.pointerId) return;
    const over = document.elementFromPoint(event.clientX, event.clientY)?.closest("button[data-act]");
    const target = over && panel.contains(over) ? over : null;
    if (event.type === "pointermove" && phase() === "mark" && target?.dataset.act === "cup" &&
        target !== gesture.start) {
      const mark = control => {
        const id = control.dataset.value;
        if (!state.marks.includes(id)) state.marks.push(id);
        control.setAttribute("data-ring", "");
        control.setAttribute("aria-pressed", "true");
      };
      if (!gesture.swept) mark(gesture.start);
      mark(target);
      state.none = false;
      state.issue = "";
      panel.querySelector("#capacity-feedback").textContent = "";
      panel.querySelector("#capacity-none").setAttribute("aria-pressed", "false");
      gesture.swept = true;
      save();
    }
    if (event.type === "pointermove") return;
    const { start, swept } = gesture;
    gesture = null;
    suppressClick = swept;
    if (event.type === "pointercancel" || !target) return;
    if (start === target) {
      if (!swept && event.pointerType === "touch") {
        suppressClick = true;
        start.click();
      }
      return;
    }
    let focus;
    if (phase() === "pour" && target.dataset.act === "target" &&
        !state.poured.includes(Number(start.dataset.value))) {
      state.source = start.dataset.value;
      state.issue = "";
      focus = pour(target.dataset.value);
    }
    if (phase() === "pair" && target.dataset.act === "cup" && start.dataset.value[0] !== target.dataset.value[0]) {
      state.cup = start.dataset.value;
      focus = cup(target.dataset.value);
    }
    if (focus) {
      suppressClick = true;
      save();
      render(focus);
    }
  }

  function route(app, stageIndex, speak, shouldFocus) {
    index = stageIndex;
    say = speak;
    gesture = null;
    suppressClick = false;
    app.innerHTML = '<section class="lesson-panel capacity-lesson" aria-label="'+title+'"></section>';
    panel = app.firstElementChild;
    const prior = load();
    if (index === undefined) {
      panel.innerHTML = '<a class="back-link" href="#home">もくじへ</a><h2 id="stage-title" tabindex="-1">'+title+'</h2>'+
        '<ul class="group-menu">'+stages.map(({ title, rows }, i) =>
          '<li><a href="#capacity/'+(i+1)+'">'+title+'</a> <small>'+(prior[i]?.results.length || 0)+
          ' / '+rows.length+'もん</small></li>').join("")+'</ul>';
      if (shouldFocus) panel.querySelector("#stage-title").focus({ preventScroll: true });
      return null;
    }
    index = Math.max(0, Math.min(stages.length-1, index));
    state = prior[index] || fresh();
    panel.addEventListener("click", click);
    for (const type of ["pointerdown", "pointermove", "pointerup", "pointercancel"]) panel.addEventListener(type, pointer);
    const input = event => {
      if (event.target.id !== "capacity-value" || event.isComposing) return;
      event.target.value = event.target.value.normalize("NFKC").replace(/[^0-9]/g, "").slice(0, 2);
      state.value = event.target.value;
      state.issue = "";
      panel.querySelector("#capacity-feedback").textContent = "";
      save();
    };
    panel.addEventListener("input", input);
    panel.addEventListener("compositionend", input);
    panel.addEventListener("keydown", event => {
      if (event.key !== "Enter" || event.isComposing || event.target.id !== "capacity-value") return;
      event.preventDefault();
      panel.querySelector("#capacity-check").click();
    });
    render(shouldFocus ? "stage-title" : "");
    if (shouldFocus) say(spoken());
    return index;
  }

  return { route, spoken };
})();
