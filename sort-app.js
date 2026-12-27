"use strict";

const SortLesson = (() => {
  const { title, size, pictures, stages, count, position, lane, initial, unmatched, check } = SortData;
  const key = "sansu-hitotsuzutsu-sort-v1";
  const artwork = {
    shell: '<path d="M4 14a8 8 0 1 1 16 0l-5 6H9Z M12 6v10m-5-6 3 7m7-7-3 7"/>',
    leaf: '<path d="M5 19C2 9 12 4 20 4c0 10-4 16-15 15Zm0 0L17 8"/>',
    flower: '<path d="M12 6c-4-6-9 0-6 4-7 1-4 8 1 7 1 6 9 6 10 0 5 1 8-6 1-7 3-4-2-10-6-4Z"/><circle cx="12" cy="12" r="2.3"/>',
    flag: '<path d="M6 21V4m0 1h13l-3 4 3 4H6"/>',
    note: '<path d="M10 16V5l9-2v12M10 16c0 4-7 5-7 2s7-5 7-2Zm9-1c0 4-7 5-7 2s7-5 7-2Z"/>',
    key: '<circle cx="8" cy="8" r="4"/><path d="m11 11 9 9m-2-2 2-2m-5-1 2-2"/>',
  };
  const prompt = {
    sort: "えを おして、おなじ なかまの れつに おこう。",
    align: "えと あきを おして、せんの となりから つめよう。",
    count: "ならべた えを かぞえよう。",
    match: "おなじ ばしょを くらべて、あいてが いない えに しるしを つけよう。",
    compare: "どちらが おおいかな。",
  };
  const feedback = {
    left: "まだ うごかして いない えが あるよ。のこりを ならべよう。",
    mixed: "れつの なまえと ちがう えが まざって いるよ。えを おして うごかそう。",
    gap: "せんの となりから たどろう。えより まえに あきが あるよ。",
    blank: "かずが まだ はいって いない ところが あるよ。",
    over: "おなじ えを 2かい かぞえたり、あきを かぞえたり して いないかな。",
    under: "まだ かぞえて いない えが ないかな。せんの となりから たどろう。",
    empty: "えが ひとつも ない れつは、なんこかな。",
    paired: "その えの あいては、おなじ ばしょに いるよ。しるしを はずそう。",
    unmarked: "まだ あいてが いない えが あるよ。ならびの さいごを みよう。",
    choose: "どちらかの なまえか「おなじ」を えらぼう。",
    compare: "あいてが いない えの しるしを みよう。しるしが なければ おなじ かずだよ。",
  };
  let panel, index, state, speak;
  const stage = () => stages[index];
  const row = () => stage()?.rows[state.outcomes.length];
  const phase = () => stage()?.phases[state.levels.length];
  const moving = () => ["sort", "align"].includes(phase());
  const firstModel = () => !state.outcomes.length && (index < 3 ? moving() : phase() === "match");
  const name = (q, kind) => pictures[q.kinds[kind]];
  const mark = '<small aria-hidden="true">✓</small>';
  const choiceLabel = (q, value) => value === 0 ? "おなじ" : name(q, value === 1 ? 0 : 1);
  const icon = (q, kind) => '<svg aria-hidden="true" width="25" height="25" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">'+
    artwork[q.kinds[kind]]+'</svg>';

  function fresh(q, outcomes = []) {
    return {
      outcomes, levels: [], spots: q ? initial(q) : [], answers: q ? q.kinds.map(() => "") : [],
      picked: null, marked: [], choice: null, level: 0, open: false, issue: "", demo: 0,
    };
  }

  function load() {
    try { return JSON.parse(LessonRuns.storage.getItem(key)) || {}; } catch { return {}; }
  }

  function save() {
    const all = load();
    all[index] = state;
    try { LessonRuns.storage.setItem(key, JSON.stringify(all)); } catch {}
  }

  function spoken() {
    if (index === undefined) return "れんしゅうを えらぼう。";
    if (!row()) return "この れんしゅうは おわったよ。";
    return prompt[phase()] || "ぜんぶ たしかめたね。";
  }

  const button = (id, label, css, attrs = "") =>
    '<button type="button" id="sort-'+id+'" class="'+css+'" '+attrs+'>'+label+'</button>';
  const pressed = value => ' aria-pressed="'+value+'"';
  const label = text => ' aria-label="'+text+'"';
  const guide = value => value ? ' data-guide' : "";

  function partial(q) {
    if (!state.open || state.level !== 3) return {};
    if (moving()) {
      const card = q.cards.findIndex((kind, i) => {
        const spot = state.spots[i];
        return spot === null || lane(spot) !== kind || spot % size >= count(q, kind);
      });
      if (card < 0) return {};
      const kind = q.cards[card];
      const slot = Array.from({ length: size }, (_, i) => position(kind, i)).find(i => !state.spots.includes(i));
      return { card, kind, slot };
    }
    if (phase() === "count") {
      const kind = state.answers.findIndex((value, i) => value === "" || Number(value) !== count(q, i));
      return { slot: kind < 0 ? undefined : position(kind, 0) };
    }
    if (phase() === "match") return { card: unmatched(q, state.spots).find(i => !state.marked.includes(i)) };
    return {};
  }

  function pictureSource(q, example) {
    if (phase() === "align" || stage().phases[0] === "align") return "";
    return '<div class="sort-source" role="group" aria-label="もとの え">'+q.cards.map((kind, card) => {
      const graphic = icon(q, kind);
      const recorded = state.spots[card] !== null;
      const caption = (card+1)+'まいめ、'+name(q, kind);
      if (moving() && !recorded) {
        return button("card-"+card, graphic, "sort-tile", label(caption)+pressed(state.picked === card)+guide(example.card === card));
      }
      return '<span class="sort-tile sort-recorded" role="img" aria-label="'+caption+'、ならべた">'+graphic+mark+'</span>';
    }).join("")+'</div>';
  }

  function spotControl(q, kind, slot, example) {
    const spot = position(kind, slot);
    const card = state.spots.indexOf(spot);
    const occupied = card !== -1;
    const picked = occupied && state.picked === card;
    const marked = occupied && state.marked.includes(card);
    const graphic = occupied ? icon(q, q.cards[card]) : "";
    const caption = name(q, kind)+"の れつ、せんから "+(slot+1)+"ばんめ、"+(occupied ? name(q, q.cards[card]) : "あき");
    const css = "sort-tile"+(occupied ? "" : " sort-slot-empty");
    const coached = example.slot === spot || occupied && example.card === card;
    const content = graphic+(marked || picked ? mark : "")+(phase() === "count" && coached && occupied ? '<small aria-hidden="true">1</small>' : "");
    if ((moving() && (occupied || !stage().compact)) || (phase() === "match" && occupied)) {
      return button("spot-"+spot, content, css, label(caption)+pressed(picked || marked)+guide(coached));
    }
    return '<span class="'+css+'" role="img"'+label(caption+(marked ? "、しるしあり" : ""))+guide(coached)+'>'+content+'</span>';
  }

  function board(q) {
    const example = partial(q);
    const action = stage().compact && moving() ? '<p class="sort-local-cue" data-action-cue="'+
      (state.picked === null && !state.spots.includes(null) ? 'action">「たしかめる」を おそう。' : state.picked === null ?
        'tap">もとの えを 1まい おそう。' : 'choose">おきたい れつの ボタンを おそう。')+'</p>' : "";
    return action+pictureSource(q, example)+'<div class="sort-lanes">'+q.kinds.map((_, kind) =>
      '<div class="sort-lane" role="group"'+label(name(q, kind)+"の れつ")+'><span class="sort-label">'+name(q, kind)+'</span>'+
      (moving() && stage().compact ? button("lane-"+kind, name(q, kind)+"の れつに おく", "quiet-button sort-fill",
        label(name(q, kind)+"の れつに おく")+guide(example.kind === kind)) : "")+
      '<div class="sort-track">'+Array.from({ length: size }, (_, slot) => spotControl(q, kind, slot, example)).join("")+
      '</div></div>').join("")+'</div>';
  }

  function response(q) {
    const kind = phase();
    if (kind === "count") return '<div class="sort-counts">'+q.kinds.map((_, i) =>
      '<label>'+name(q, i)+'<input id="sort-count-'+i+'" type="text" inputmode="numeric" autocomplete="off" value="'+state.answers[i]+'"></label>').join("")+'</div>';
    if (kind === "compare") return '<div class="sort-choices">'+[1, -1, 0].map(value =>
      button("choice-"+(value+1), choiceLabel(q, value), "option", pressed(state.choice === value))).join("")+'</div>';
    if (!kind || kind === "match") {
      return '<p>'+q.kinds.map((_, i) => name(q, i)+' '+state.answers[i]+'こ').join(" ／ ")+'</p>'+
        (!kind && state.choice !== null ? '<p>'+choiceLabel(q, state.choice)+(state.choice === 0 ? " かず" : "が おおい")+'</p>' : "");
    }
    return "";
  }

  function hint(q) {
    const kind = phase();
    const location = {
      sort: "まだ しるしが ない えと、れつの なまえを みよう。",
      align: feedback.gap, count: "れつの なまえと、かずを いれる ところの なまえを みよう。",
      match: "ふたつの れつの、せんから おなじ ばしょを みよう。",
      compare: feedback.compare,
    };
    const reason = {
      sort: "もとの え 1まいを、なかまの れつの 1かしょに おくよ。✓は おいた しるし。",
      align: "はしと すきまを そろえると、おなじ ばしょの えを くらべられるよ。",
      count: "ひとつの れつずつ、えだけを かぞえよう。あきは かぞえないよ。",
      match: "ふたつの えが おなじ ばしょに あれば ひとくみ。あきの となりの えだけに しるしを つけるよ。",
      compare: "ひとくみに ならなかった えが ある れつは、その ぶんだけ おおいよ。",
    };
    const model = {
      sort: partial(q).card === undefined ? "もう えは ならんだよ。たしかめよう。" : "てんせんの えを えらんで、めじるしの ばしょに おこう。",
      align: partial(q).card === undefined ? "はしから つまって いるよ。たしかめよう。" : "てんせんの えを おして、せんに ちかい あきへ うごかそう。",
      count: "めじるしの はしから「1、2、…」と かぞえよう。からの れつは 0こ。",
      match: partial(q).card === undefined ? "しるしが ある えの あいてが からか、たしかめよう。" :
        "てんせんの えの あいては から。まず そこに しるしを つけよう。",
      compare: "しるしが あれば、その えが ある れつの なまえを えらぼう。",
    };
    if (state.level === 4) return demo();
    const message = [state.issue ? '' : location[kind], reason[kind], model[kind]][state.level-1];
    return (message ? '<p>'+message+'</p>' : '')+
      button("more", state.level === 3 ? "べつの れい" : "つぎの ヒント", "quiet-button");
  }

  function demo() {
    if (firstModel()) return starterExample();
    const messages = [
      "□と △を わけよう。□は □の れつへ うごかすよ。",
      "せんの となりから、すきまを あけずに ならべよう。",
      "せんから おなじ ばしょを くむと、□が ひとつ あまるね。",
    ];
    const pictures = ['□　△　□', '□ □<br>△', '□ □✓<br>△'];
    return '<h4>べつの れい</h4><p class="sort-demo-tokens">'+pictures[state.demo]+'</p><p>'+messages[state.demo]+'</p>'+
      button("demo", state.demo === 2 ? "はじめから みる" : "つぎの てを みる", "quiet-button");
  }

  function starterExample() {
    const step = state.demo;
    const align = phase() === "align";
    const compare = phase() === "match";
    const rearrange = index === 2;
    const sample = {kinds:rearrange ? ["flag","key","leaf"] : ["flower","key"]};
    const picture = (kind,extra = false) => '<span class="sort-example-cell'+(extra ? ' sort-example-extra' : '')+'">'+
      icon(sample,kind)+(extra ? '<small>✓</small>' : '')+'</span>';
    const cells = (slots,kind) => '<span class="sort-example-row"><span>'+name(sample,kind)+'</span><span class="sort-example-lane">'+
      slots.map(filled=>filled ? picture(kind,filled===2) : '<span class="sort-example-cell sort-slot-empty"></span>').join("")+'</span></span>';
    const after = compare ? cells([1,step ? 2 : 1,0],0)+cells([1,0,0],1) :
      align ? cells([[0,1,1],[1,0,1],[1,1,0]][step],0) :
      rearrange ? cells([step===2,0,0],0)+cells([step>0,0,0],1)+cells([step===2,0,0],2) :
        cells(step ? [1,0,0] : [0,0,0],0)+cells(step===2 ? [1,0,0] : [0,0,0],1);
    const message = compare ? ["はしを そろえる。せんから おなじ ばしょが 1くみ。",
      "あいてが いない はなに、しるしを つけるよ。","しるしが 1つ。はなは かぎより 1つ おおいね。"][step] :
      rearrange ? ["はた、はっぱ、かぎが まざっているよ。まず かぎを えらぶ。",
        "かぎの れつへ。ほかの えも それぞれの なまえの れつへ。","はじめの ばしょが ちがっても、なかまは おなじ。" ][step] :
      align ? ["はなが せんから はなれて いるよ。ひとつずつ あきへ うつすよ。",
      "1まい うつしたよ。つぎは、あいている となりへ。","はしから、あきが ないか たどろう。"][step] :
      ["はなを おして、はなの れつに おくよ。","はなが はなの れつに はいったよ。つぎは かぎ。",
        "かぎも かぎの れつに はいったね。"][step];
    const source = align || compare ? "" : '<span class="sort-example-source">'+
      (rearrange ? (step<2 ? picture(0)+picture(2)+(step===0 ? picture(1) : "") : "") :
        (step ? "" : picture(0))+(step<2 ? picture(1) : ""))+'</span>';
    return '<div class="sort-example" aria-live="polite"><p>'+message+'</p><div aria-hidden="true">'+source+after+
      '</div>'+button("demo",step===2?"はじめから みる":"つぎの てを みる","quiet-button")+'</div>';
  }

  function render(focus) {
    const q = row();
    const levels = state.outcomes.flat();
    const independent = state.outcomes.filter(history => history.every(value => value === 0)).length;
    const alone = levels.filter(value => value === 0).length;
    panel.innerHTML = '<a class="back-link" href="#sort">れんしゅうを えらぶ</a><h2 id="stage-title" tabindex="-1">'+stage().title+'</h2>'+
      (q ? '<p>'+(state.outcomes.length+1)+' / '+stage().rows.length+'もん</p>' : "")+
      '<h3 id="sort-prompt" tabindex="-1">'+spoken()+'</h3>'+
      (q ? (firstModel() && !state.open ? '<aside class="sort-starter" aria-label="みほん"><p>べつの れい</p>'+starterExample()+'</aside>' : "")+
        board(q)+response(q)+'<p id="sort-feedback" role="status" tabindex="-1">'+(feedback[state.issue] || "")+'</p>'+
        (phase() ? '<div class="sort-actions">'+button("check", "たしかめる", "primary")+
          button("hint", state.open ? "ヒントを とじる" : "ヒント", "quiet-button",
            'aria-expanded="'+state.open+'" aria-controls="sort-help"')+'</div><aside id="sort-help" tabindex="-1"'+
          (state.open ? '>'+hint(q) : ' hidden>')+'</aside>' : button("next", "つぎへ", "primary")) :
        '<p>じぶんで '+independent+'もん ／ てだすけあり '+(state.outcomes.length-independent)+'もん</p>'+
        '<p>じぶんで '+alone+'かい ／ てだすけあり '+(levels.length-alone)+'かい</p>'+
        (stages[index+1] ? '<a href="#sort/'+(index+2)+'">つぎの れんしゅうへ</a>' : ""));
    if (focus) panel.querySelector("#"+focus)?.focus({ preventScroll: focus === "stage-title" });
  }

  function advanceFocus() {
    const next = state.spots.indexOf(null);
    return next === -1 ? "sort-check" : "sort-card-"+next;
  }

  function move(spot) {
    if (spot === undefined || state.picked === null) return "";
    state.spots[state.picked] = spot;
    state.picked = null;
    return phase() === "align" ? "sort-spot-"+spot : advanceFocus();
  }

  function select(card) {
    state.picked = state.picked === card ? null : card;
    if (state.picked === null) return "";
    const kind = Math.max(0, lane(state.spots[card]));
    return stage().compact ? "sort-lane-"+kind : "sort-spot-"+position(kind, 0);
  }

  function answer() {
    state.issue = check(row(), phase(), state);
    if (state.issue) {
      if (!["blank", "choose"].includes(state.issue)) {
        state.level = Math.max(1, state.level);
        state.open = true;
      }
      speak(feedback[state.issue]);
      return "sort-feedback";
    }
    state.levels.push(firstModel() ? Math.max(1,state.level) : state.level);
    Object.assign(state, { picked: null, level: 0, open: false, demo: 0 });
    speak(spoken());
    return "sort-prompt";
  }

  function handle(event) {
    const control = event.target.closest("button[id^=sort-]");
    if (!control) return;
    const [, action, raw] = control.id.split("-");
    const i = Number(raw);
    let focus = control.id;
    if (["card", "lane", "spot", "choice"].includes(action)) state.issue = "";
    switch (action) {
      case "card": focus = select(i) || focus; break;
      case "lane": {
        const spot = Array.from({ length: size }, (_, slot) => position(i, slot)).find(slot => !state.spots.includes(slot));
        focus = move(spot) || focus;
        break;
      }
      case "spot": {
        const card = state.spots.indexOf(i);
        if (phase() === "match") {
          state.marked = state.marked.includes(card) ? state.marked.filter(value => value !== card) : [...state.marked, card];
        } else if (card < 0) {
          focus = move(i) || focus;
        } else {
          focus = select(card) || focus;
        }
        break;
      }
      case "choice": state.choice = i-1; break;
      case "check": focus = answer(); break;
      case "hint": state.open = !state.open; state.level = Math.max(1, state.level); break;
      case "more": state.level = Math.min(4, state.level+1); focus = "sort-help"; break;
      case "demo": state.demo = (state.demo+1)%3; break;
      case "next": {
        const outcomes = [...state.outcomes, state.levels];
        state = fresh(stage().rows[outcomes.length], outcomes);
        focus = "sort-prompt";
        speak(spoken());
        break;
      }
    }
    save();
    render(focus);
  }

  function route(app, stageIndex, say, shouldFocus) {
    index = stageIndex;
    speak = say;
    app.innerHTML = '<section class="lesson-panel sort-lesson" aria-label="'+title+'"></section>';
    panel = app.firstElementChild;
    const prior = load();
    if (index === undefined) {
      panel.innerHTML = '<a class="back-link" href="#home">もくじへ</a><h2 id="stage-title" tabindex="-1">'+title+'</h2>'+
        '<ul class="group-menu">'+stages.map(({ title, rows }, i) => '<li><a href="#sort/'+(i+1)+'">'+title+'</a> <small>'+
          (prior[i]?.outcomes.length || 0)+' / '+rows.length+'もん</small></li>').join("")+'</ul>';
      if (shouldFocus) panel.querySelector("#stage-title").focus({ preventScroll: true });
      return null;
    }
    index = Math.max(0, Math.min(stages.length-1, index));
    state = prior[index] || fresh(stage().rows[0]);
    panel.addEventListener("click", handle);
    panel.addEventListener("input", event => {
      const field = event.target;
      if (!field.id.startsWith("sort-count-") || event.isComposing) return;
      field.value = field.value.normalize("NFKC").replace(/[^0-9]/g, "").slice(0, 2);
      state.answers[Number(field.id.at(-1))] = field.value;
      state.issue = "";
      panel.querySelector("#sort-feedback").textContent = "";
      save();
    });
    panel.addEventListener("keydown", event => {
      if (event.key !== "Enter" || event.isComposing || event.target.tagName !== "INPUT") return;
      event.preventDefault();
      const next = Number(event.target.id.at(-1))+1;
      const field = panel.querySelector("#sort-count-"+next);
      if (field) field.focus();
      else panel.querySelector("#sort-check").click();
    });
    render(shouldFocus ? "stage-title" : "");
    if (shouldFocus) speak(spoken());
    return index;
  }

  return { route, spoken };
})();
