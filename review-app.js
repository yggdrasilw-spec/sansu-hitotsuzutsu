"use strict";

const ReviewLesson = (() => {
  const { stages, range, clock, question, issue } = ReviewData;
  const storageKey = "sansu-hitotsuzutsu-review-v1";
  const load = () => {
    try { return JSON.parse(LessonRuns.storage.getItem(storageKey)) || {}; } catch { return {}; }
  };
  let panel, stage, record, say, playExchange;
  const info = () => stages[stage];
  const fresh = () => ({
    outcomes: [], picked: [], choice: null, phase: 0, levels: [], level: 0,
    hint: false, error: "", solved: false, demo: 0,
  });
  const current = () => info().rows[record.outcomes.length];
  const problem = () => question(info().key, current(), record.outcomes.length);
  const spoken = () => !current() ? "この カードは おわったよ。" :
    record.solved ? problem().explain : problem().prompts[record.phase];

  function save() {
    const saved = load();
    saved[stage] = record;
    try { LessonRuns.storage.setItem(storageKey, JSON.stringify(saved)); } catch {}
  }

  function button(id, label, className = "quiet-button", attrs = "") {
    return '<button type="button" class="'+className+'" id="review-'+id+'" data-review="'+id+'" '+attrs+'>'+label+'</button>';
  }

  function mark(index, label, visible, guide = false, attrs = "") {
    const picked = record.picked.includes(index);
    const sample = guide ? " review-guide" : "";
    if (record.phase) return '<span class="review-mark'+(picked ? ' review-marked' : '')+'" '+attrs+'>'+visible+'</span>';
    return button("mark-"+index, visible, "option review-mark"+sample,
      'aria-label="'+label+'" aria-pressed="'+picked+'" '+attrs);
  }

  function board(q, level) {
    const v = q.visual;
    switch (info().key) {
      case "trade": {
        const moving = record.phase && playExchange ? " review-trade-in" : "";
        const rods = '<span aria-hidden="true" class="place-tile p1"></span>'.repeat(v.tens);
        const newRod = record.phase ? '<span aria-hidden="true" class="place-tile p1'+moving+'"></span>' : "";
        const loose = range(v.loose).map(i => record.phase && record.picked.includes(i) ? "" :
          mark(i, "一の ばら "+(i+1)+"こめ", "●", level === 3 && i === 0)).join("");
        return '<div class="review-place"><div><strong>十の たば</strong><div class="review-rods" aria-label="'+
          (v.tens+record.phase)+'本">'+rods+newRod+'</div></div><div><strong>一の ばら</strong>'+
          '<div class="review-tiles">'+loose+'</div></div></div>'+
          (record.phase ? '<p>えらんだ ばら10こが、十の たば1本に なったよ。</p>' :
            '<p>えらんだ ばら '+record.picked.length+'こ</p>');
      }
      case "story":
        return '<div class="review-story"><strong>ぜんぶ '+v.whole+'まい</strong><div class="review-parts">'+
          v.names.map((name,i) => mark(i, name, name+(i === v.missing ? (record.phase ? " □まい" : "") : " "+v.part+"まい"),
            level === 3 && i !== v.missing)).join("")+'</div></div>';
      case "shape":
        return '<div class="review-shape"><svg viewBox="0 0 100 100" role="img" aria-label="角を まるで しるした 図形">'+
          '<polygon points="'+v.vertices.map(point => point.join(",")).join(" ")+'"/>'+
          v.vertices.map(([x,y]) => '<circle cx="'+x+'" cy="'+y+'" r="1.6"/>').join("")+'</svg>'+
          v.vertices.map(([x,y],i) => {
            const [endX,endY] = v.vertices[(i+1)%v.vertices.length];
            const style = 'style="left:'+(x+endX)/2+'%;top:'+(y+endY)/2+'%"';
            return mark(i, "へん "+(i+1), "<span aria-hidden=\"true\">"+(i+1)+"</span>", level === 3 && i === 0, style);
          }).join("")+'</div>';
      case "length":
        return '<div class="review-ruler" role="group" aria-label="ものさし、1めもり 1 cm。うえに テープ">'+
          '<div class="review-tape" style="--start:'+v.start+';--length:'+(v.end-v.start)+'" aria-label="テープ"></div>'+
          '<div class="review-ticks">'+range(8).map(i => mark(i, i+" cm の めもり", i, level === 3 && i === v.start)).join("")+
          '</div><span>cm</span></div>';
      case "time": {
        const intervals = (v.end-v.start)/5;
        const labels = range(intervals+3).map(i => {
          const text = i === 1 ? "はじめ" : i === intervals+1 ? "おわり" : "";
          return '<div class="review-time-tick">'+(text ? '<strong>'+text+'</strong>' : "")+'</div>';
        });
        const marks = range(intervals+2).map(i => mark(i,
          clock(v.start+(i-1)*5)+"から "+clock(v.start+i*5)+"まで", "5分", level === 3 && i === 1));
        return '<p class="review-time-labels"><span>はじめ '+clock(v.start)+'</span><span>おわり '+clock(v.end)+'</span></p>'+
          '<div class="review-time">'+labels.map((label,i) =>
            label+(marks[i] || "")).join("")+'</div>';
      }
      case "graph":
        return '<div class="review-graph" role="group" aria-label="1ますが 1まいの グラフ">'+
          v.bars.map((count, row) => '<div class="review-bar"><strong>'+["星","月"][row]+'</strong>'+
            range(7).map(i => i < count ? mark(row*10+i, ["星","月"][row]+" "+(i+1)+"ますめ", "●",
              level === 3 && q.target.picks[0] === row*10+i) : '<span class="review-empty"></span>').join("")+
            '</div>').join("")+'<small>1ますは 1まい</small></div>';
    }
  }

  function model() {
    if (info().key === "shape" && problem().visual.vertices.length === 3) {
      return "<p>ノートの ひょうしは、角から 次の角までの へんが4本。だから 四角形。</p>";
    }
    if (info().key !== "trade") return '<p>'+info().example+'</p>';
    const step = record.demo;
    const group = '<span class="review-demo-dots" aria-label="ばら10こ">'+ "●".repeat(10)+'</span>';
    const next = step ? '<span class="place-tile p1 review-trade-in" aria-label="十の たば1本"></span>' : group;
    return '<div class="review-demo"><p>べつの 例。ばら12こ。</p><div>'+next+'<span>●●</span></div>'+
      '<p>'+(step ? "十の たば1本と ばら2こ。10＋2＝12。" : "10こを ひと組に かこんで、ばら2こを のこすよ。")+'</p>'+
      button("demo", step ? "交かんの 前を 見る" : "十の たばに かえる")+'</div>';
  }

  function practice(phase) {
    const route = info().practice[phase] || info().practice[0];
    if (!route) {
      const topic = info().topics[0];
      return '<p>このアプリの れんしゅうは じゅんび中です。 <a href="'+
        SansuDbLinks.dbUrl("review/"+(stage+1), topic)+'">さんすうステップで れんしゅう</a></p>';
    }
    const label = SansuDbLinks.steps.find(([id]) => id === route)[1];
    const prefix = info().key === "time" ? "とけいの よみ方を おさらい" : "ここを れんしゅう";
    return '<p>'+prefix+' <a class="review-practice" href="#'+route+'">'+label+'</a></p>';
  }

  function history() {
    const independent = record.outcomes.filter(result => result.levels.every(level => level === 0)).length;
    return '<h3 id="review-prompt" tabindex="-1">この カードは おわったよ</h3>'+
      '<p>じぶんで '+independent+'もん ／ てだすけあり '+(record.outcomes.length-independent)+'もん</p>'+
      (record.outcomes.some(result => result.levels[0]) ? practice(0) : "")+
      (info().practice[1] && record.outcomes.some(result => result.levels[1]) ? practice(1) : "")+
      (stage+1 < stages.length ? '<a href="#review/'+(stage+2)+'">つぎの カードへ</a>' : "")+
      '<p><a href="#review">まとめの もくじへ</a></p>';
  }

  function render(focus) {
    let body;
    if (!current()) {
      body = history();
    } else {
      const q = problem();
      const level = record.hint ? record.level : 0;
      const options = q.options.map(({label},i) => button("choice-"+i, label, "option",
        'aria-pressed="'+(record.choice === i)+'"'+(record.solved ? " disabled" : ""))).join("");
      const hint = level === 4 ? model() : level ? '<p>'+q.hints[record.phase][level-1]+'</p>' : "";
      body = '<p id="review-progress">'+(record.outcomes.length+1)+' / '+info().rows.length+'もん</p>'+
        '<h3 id="review-prompt" tabindex="-1">'+spoken()+'</h3>'+board(q,level)+
        (record.phase ? '<div class="review-choices" role="group" aria-label="答えの えらびかた">'+options+'</div>' : "")+
        '<p id="review-result" role="status">'+record.error+'</p>'+
        '<div class="review-actions">'+(record.solved ? button("next", "つぎへ", "primary") :
          button("check", info().key === "trade" && !record.phase ? "十の たばに する" : "たしかめる", "primary")+
          button("hint", record.hint ? "ヒントを とじる" : "ヒント", "quiet-button",
            'aria-expanded="'+record.hint+'" aria-controls="review-help"'))+'</div>'+
        '<div id="review-help" tabindex="-1"'+(record.hint && !record.solved ? "" : " hidden")+'>'+hint+
          (level < 4 ? button("more", "つぎの ヒント") : "")+practice(record.phase)+'</div>'+
        (record.solved && record.levels.some(Boolean) ? practice(record.levels[1] ? 1 : 0) : "");
    }
    panel.innerHTML = '<p class="review-area">'+info().area+' <a href="#review">カードを えらぶ</a></p>'+
      '<h2 id="stage-title" tabindex="-1">'+info().title+'</h2>'+body;
    playExchange = false;
    if (focus) panel.querySelector(focus)?.focus({ preventScroll:true });
  }

  function handle(event) {
    const control = event.target.closest("[data-review]");
    if (!control) return;
    const action = control.dataset.review;
    let focus = "#"+control.id;
    let announce = false;
    if (action.startsWith("mark-")) {
      const id = Number(action.slice(5));
      if (record.picked.includes(id)) record.picked = record.picked.filter(value => value !== id);
      else record.picked = info().key === "story" ? [id] : [...record.picked,id];
      record.error = "";
    } else if (action.startsWith("choice-")) {
      record.choice = Number(action.slice(7));
      record.error = "";
    } else if (action === "check") {
      const q = problem();
      const option = q.options[record.choice];
      const message = record.phase ? (option?.correct ? "" : option?.note || "答えを えらぼう。") :
        issue(info().key,q.target,record.picked);
      if (message) {
        record.error = message;
        // An incomplete entry leaves the attempt unassisted until help is used.
        if (record.phase ? option : record.picked.length) {
          record.level = Math.max(1,record.level);
          record.hint = true;
        }
      } else {
        record.levels.push(record.level);
        playExchange = info().key === "trade" && record.phase === 0;
        if (record.phase) record.solved = true;
        else record.phase = 1;
        record.level = 0;
        record.hint = false;
        record.demo = 0;
        record.error = "";
        focus = "#review-prompt";
        announce = true;
      }
    } else if (action === "hint") {
      record.hint = !record.hint;
      record.level = Math.max(1,record.level);
    } else if (action === "more") {
      record.level = Math.min(4,record.level+1);
      if (record.level === 4) focus = "#review-help";
    } else if (action === "demo") {
      record.demo = 1-record.demo;
    } else if (action === "next") {
      const outcomes = [...record.outcomes, { levels: record.levels }];
      record = { ...fresh(), outcomes };
      focus = "#review-prompt";
      announce = true;
    }
    save();
    render(focus);
    if (announce) say(spoken());
  }

  function route(app, index, speak, shouldFocus) {
    stage = index;
    say = speak;
    app.innerHTML = '<section class="review lesson-panel" aria-label="2年生 まとめ"></section>';
    panel = app.firstElementChild;
    if (stage === undefined) {
      const saved = load();
      const groups = [...new Set(stages.map(lesson => lesson.area))];
      panel.innerHTML = '<a href="#home" class="back-link">もくじへ</a>'+
        '<h2 id="stage-title" tabindex="-1">2年生の まとめ</h2>'+
        '<p>たしかめたい カードを えらぼう。</p>'+
        groups.map(area => '<h3>'+area+'</h3><ul>'+stages.map((lesson,i) => {
          if (lesson.area !== area) return "";
          const done = saved[i]?.outcomes.length || 0;
          return '<li><a href="#review/'+(i+1)+'">'+lesson.title+'</a> <small>'+done+'/'+lesson.rows.length+'もん</small></li>';
        }).join("")+'</ul>').join("")+
        '<details><summary>この まとめで たしかめる こと</summary>'+
        '<p>数の まとまり、たし算・ひき算の 式、へんの 数、長さ、時間、グラフの ちがい。</p>'+
        '<p>かけ算、はこの 形、かさなどは この まとめの 出題に 入って いません。</p></details>';
      if (shouldFocus) panel.querySelector("#stage-title").focus({ preventScroll:true });
      return null;
    }
    stage = Math.max(0,Math.min(stages.length-1,stage));
    record = load()[stage] || fresh();
    panel.addEventListener("click",handle);
    render(shouldFocus ? "#stage-title" : "");
    if (shouldFocus) say(spoken());
    return stage;
  }

  return { route, spoken: () => stage === undefined ? "たしかめたい カードを えらぼう。" : spoken() };
})();
