"use strict";

const KukuLesson = (() => {
  const { title, stages, example, numberIssue, facts, practiceRows } = KukuData;
  const storage = "sansu-hitotsuzutsu-kuku-v1";
  const practiceStorage = "sansu-hitotsuzutsu-kuku-extra-v1";
  const prompts = {
    one: "一つ分の わくを おそう。", groups: "同じ まとまりの わくを 一つずつ おそう。",
    size: "一つ分は いくつ？", count: "いくつ分 ある？", add: "空いた わくを おして、一組 入れよう。",
    total: "ぜんぶで いくつ？", pick: "一組 ふえた あとの ますを えらぼう。",
    change: "ぜんぶの 数は いくつ ふえた？",
  };
  const hints = {
    one: ["点を 入れた わくを 見よう。", "わくの 中が 一つ分。どの わくも 同じ 数だね。", "どれか 一つ、わくを おしてみよう。"],
    groups: ["まだ しるしが ない わくを 見よう。", "わく 一つを 一組と かぞえるよ。", "しるしが ない わくを 一つ おそう。"],
    size: ["一つの わくに 注目しよう。", "×の 前は、一組の 中の 数だよ。", "一つの わくの 点だけを かぞえよう。"],
    count: ["わくを かぞえよう。", "×の あとは、同じ まとまりの 数だよ。", "しるしの ついた わくを 左から 一つずつ かぞえよう。"],
    add: ["点の 数が 同じ まとまりを 見よう。", "一組 ふえると、同じ 数の 点が まとめて ふえるよ。", "『一組 入れる』を おして、空いた わくへ うつそう。"],
    total: ["一つ分と いくつ分を 見よう。", "同じ 数を、わくの 数だけ あわせるよ。", "はじめの 一組を かぞえ、つぎの 一組の 数を たそう。"],
    pick: ["同じ 段の ますを 横に 見よう。", "一組 ふえると、×の あとの 数が 一つ 大きくなるよ。", "はじめの ますの すぐ 右を 見よう。"],
    change: ["となりの 二つの ますを くらべよう。", "ふえた 分は、新しく 入った 一組だよ。", "大きい 答えから 小さい 答えを ひこう。"],
  };
  const messages = {
    blank: "こたえを 入れよう。", number: "すうじで 入れよう。",
    countInstead: "それは わくの 数。一つの わくの 中を 見よう。",
    sizeInstead: "それは わく 一つの 中の 数。わくを かぞえよう。",
    previous: "それは 一組 ふえる 前の 数。新しく 入れた 一組も あわせよう。",
    sum: "式の 二つの 数を たしたね。同じ 一組を、わくの 数だけ あわせよう。",
    part: "それは 式の 中の 数。すべての わくの 点を あわせよう。",
    totalInstead: "それは ふえた あとの ぜんぶ。前と あとの ちがいを 見よう。",
    recount: "かぞえ方を もういちど たしかめよう。",
    short: "まだ しるしの ない わくが あるよ。", extra: "一つ分は わく 一つ。もう一度 おすと もどるよ。",
    missing: "まだ 空いている わくが あるよ。", same: "そこは ふえる 前の ますだよ。",
    skip: "二組 ふえた ますだよ。一組だけ ふえた ますを 見よう。",
    noCell: "ますを 一つ えらぼう。", retry: "もういちど たしかめよう。",
  };
  const fresh = (results = [], keys = false) =>
    ({results, keys, levels:[], marks:[], added:false, cell:null, value:"", hint:0, open:false, level:0, issue:""});
  const button = (id, label, attrs = "", cls = "quiet-button") =>
    '<button type="button" id="kuku-'+id+'" class="'+cls+'"'+attrs+'>'+label+'</button>';
  let panel, stage, index, state, say, practice;
  const rowStage = () => index >= 1 && index <= 9;
  const inPractice = () => Boolean(practice?.active);
  const row = () => stage.rows[state.results.length];
  const phases = () => stage.phases || (row()?.story ? ["size","count","total"] : ["total"]);
  const phase = () => phases()[state.levels.length];
  const dots = size => '<span class="kuku-dots" aria-hidden="true">'+"<i></i>".repeat(size)+'</span>';
  const details = (p, kind) => p.story || (kind === "pick" || kind === "change"
    ? p.size+"の段。"+(p.count-1)+"組から、一組 ふえます。"
    : p.size+" × "+p.count+" ＝ □");

  function load(key = storage) {
    try { return JSON.parse(LessonRuns.storage.getItem(key)) || {}; } catch { return {}; }
  }

  function store(key, value) {
    try { LessonRuns.storage.setItem(key, JSON.stringify({...load(key), [index]:value})); } catch {}
  }

  function save() {
    if (inPractice()) {
      practice.state = state;
      store(practiceStorage,practice);
    } else store(storage,state);
  }

  function openPractice(batch, solo, record = fresh([],state.keys)) {
    practice = {active:true,batch,solo,state:record};
    stage = {...stages[index], rows:practiceRows(index,batch), solo, phases:solo ? ["total"] : ["add","total"]};
    state = record;
  }

  function closePractice() {
    practice.active = false;
    store(practiceStorage,practice);
    stage = LessonRuns.order(stages[index]);
    state = load()[index] || fresh();
  }

  function spoken() {
    if (!stage) return title;
    if (state.preview !== undefined) return previewText();
    const p = row();
    return p ? details(p, phase())+" "+(prompts[phase()] || "できたね。") : "れんしゅう おしまい。";
  }

  function tray(p, i, active, marked, empty = false) {
    const label = (i+1)+"ばんめの わく"+(empty ? "、から" : "、"+p.size+p.unit);
    if (active) return button("tray-"+i, dots(p.size), ' data-tray="'+i+'" aria-label="'+label+'" aria-pressed="'+marked+'"', "kuku-tray");
    return '<span class="kuku-tray" role="img" aria-label="'+label+'"'+(marked ? " data-marked" : "")+(empty ? " data-empty" : "")+'>'+
      (empty ? '<span aria-hidden="true">＋</span>' : dots(p.size))+'</span>';
  }

  function board(p, kind) {
    const meaning = !!p.story;
    const moving = kind === "add";
    const active = kind === "one" || kind === "groups";
    const options = Array.from({length:p.count}, (_,i) => {
      if (moving && i === p.count-1 && !state.added) return button("move","＋<small>一組 入れる</small>",
        ' data-empty aria-pressed="false" aria-label="空いた わくに '+p.size+p.unit+'の 一組を 入れる"',"kuku-tray");
      return tray(p, i, active, meaning && state.marks.includes(i));
    });
    return '<div class="kuku-board" role="group" aria-label="まとまり">'+options.join("")+'</div>'+
      (moving && state.added ? button("move","一組を もどす",' aria-pressed="true"') :
        moving ? '<div class="kuku-model-note">'+
          '<span class="kuku-supply" role="img" aria-label="入れる 一組、'+p.size+p.unit+'">'+dots(p.size)+'</span>'+
          '<span>ここに ある 一組を 空いた わくへ。</span></div>' : "");
  }

  const previewText = () => {
    const done = Boolean(state.preview);
    if (index === 0) return done ? "一つ分は 2こ。おなじ わくが 4つ分。ぜんぶで 8こ。" :
      "一つ分は、わく 一つの 中だけを 数えるよ。";
    if (index === 1) return done ? "一組を 入れると、その 一組の 数だけ ふえる。" :
      "一組を 空いた わくに 入れよう。";
    return done ? "となりへ 一つ すすむと 一組 ふえる。4の段なら 4 ふえる。" :
      "同じ 段の となりの ますを 見よう。";
  };

  function preview() {
    const done = Boolean(state.preview);
    const p = {size:index === 0 ? 2 : index === 1 ? 3 : 4,unit:"こ"};
    const model = index === 10 ?
      '<div class="kuku-strip" role="group" aria-label="4の段の となり合う ます"><span>4 × 4<br>16</span>'+
        '<span'+(done?' data-marked':'')+'>4 × 5<br>'+(done ? 20 : "□")+'</span></div>' :
      '<div class="kuku-board" role="group" aria-label="同じ 数の わく">'+
        Array.from({length:index === 0 ? 4 : 3},(_,i)=>tray(p,i,false,index === 0 && !done && i === 0,index === 1 && !done && i === 2)).join("")+'</div>';
    return '<small>べつの みほん</small><h3 id="kuku-prompt" tabindex="-1">'+previewText()+'</h3>'+model+
      (done ? (index === 0 ? '<p class="carry-equation">2 × 4 ＝ 8</p>' : index === 1 ? '<p class="carry-equation">6 ＋ 3 ＝ 9</p>' :
        '<p class="carry-equation">20 − 16 ＝ 4</p>')+button("begin","れんしゅうへ","","primary") :
        button("preview",index === 0 ? "いくつ分か 数える" : index === 1 ? "一組 入れる" : "となりの ますと くらべる"," data-guide"));
  }

  function strip(p, kind) {
    return '<div class="kuku-strip" role="group" aria-label="九九の 表の 一部">'+
      [p.count-1,p.count,p.count+1].map(n => {
        const caption = p.size+"×"+n;
        const before = n === p.count-1;
        const content = caption+'<br><strong>'+(before || kind === "change" ? p.size*n : "□")+'</strong>';
        return kind === "pick" ? button("cell-"+n, content, ' data-cell="'+n+'" aria-pressed="'+(state.cell === n)+'"'+
          (state.open && state.hint === 3 && n === p.count ? " data-guide" : "")) :
          '<span'+(n === p.count ? " data-marked" : "")+'>'+content+'</span>';
      }).join("")+'</div>';
  }

  function help(p, kind) {
    if (!state.open) return "";
    if (inPractice() && stage.solo) return '<div class="carry-help" id="kuku-help" tabindex="-1">'+
      '<p>一つ分と いくつ分を 図で たしかめよう。</p>'+board(p,kind)+'</div>';
    const text = state.hint === 1 && state.issue && state.issue !== "blank" ? messages[state.issue] : hints[kind][state.hint-1];
    const sample = state.hint === 4
      ? '<p>べつの れい。'+example.story+'</p><div class="kuku-board" role="group" aria-label="れいの わく">'+
        [0,1,2].map(i => tray(example,i,false,true)).join("")+'</div>'+
        '<p>一つ分は 2まい。3つ分で 2 × 3 ＝ 6。もう一組 ふえると、2まい ふえるよ。</p>'
      : '<p>'+text+'</p>'+button("more",state.hint === 3 ? "べつの れい" : "つぎの ヒント");
    return '<div class="carry-help" id="kuku-help" tabindex="-1">'+sample+'</div>';
  }

  function form(p, kind) {
    const label = {size:"一つ分",count:"いくつ分",total:"ぜんぶ",change:"ふえた 数"}[kind];
    const entry = '<input id="kuku-value" type="text" inputmode="numeric" maxlength="4" autocomplete="off">';
    let expression = '<div>'+entry+' <span>'+(kind === "count" ? "組" : p.unit)+'</span></div>';
    if (p.story) {
      const haveSize = state.levels.length >= (stage.solo ? 1 : 3);
      const haveCount = state.levels.length >= (stage.solo ? 2 : 4);
      expression = '<div class="kuku-expression">'+(kind === "size" ? entry : haveSize ? p.size : "□")+
        ' × '+(kind === "count" ? entry : haveCount ? p.count : "□")+' ＝ '+(kind === "total" ? entry : "□")+'</div>';
    }
    return '<form class="carry-answer"><label for="kuku-value">'+label+'</label>'+expression+
      button("keys",state.keys ? "すうじボタンを とじる" : "すうじボタン", ' aria-expanded="'+state.keys+'"')+
      (state.keys ? '<div class="carry-keys" role="group" aria-label="すうじボタン">'+
        [1,2,3,4,5,6,7,8,9,0].map(n => button("key-"+n,n,' data-key="'+n+'"')).join("")+button("erase","けす")+'</div>' : "")+
      '<button type="submit" class="primary" id="kuku-check">たしかめる</button></form>';
  }

  function practiceActions() {
    if (!rowStage()) return "";
    if (!inPractice()) {
      const amount = practiceRows(index,practice?.batch ?? 0).length;
      return button("practice",practice ? "べつの "+amount+"もんの つづき" : "この段の べつの "+amount+"もん", "", "primary");
    }
    return (stage.solo ? "" : button("practice-solo","おなじ "+stage.rows.length+"もんを しきだけで"))+
      (practice.batch === 0 ? button("practice-next","べつの "+practiceRows(index,1).length+"もんを 図で れんしゅう") : "");
  }

  function render(focus) {
    const p = row();
    const kind = phase();
    let body;
    if (state.preview !== undefined) body = preview();
    else if (!p) {
      const levels = state.results.flat();
      body = '<h3 id="kuku-prompt" tabindex="-1">れんしゅう おしまい</h3>'+
        '<p>じぶんで できた ところ '+levels.filter(n => n === 0).length+' / '+levels.length+'</p>'+
        '<p>ヒントや やりなおし '+levels.filter(n => n > 0).length+'</p>'+
        '<div class="carry-actions">'+practiceActions()+button("restart","はじめから")+
        '<a class="back-link" href="#kuku">ほかの れんしゅう</a></div>';
    } else {
      const picture = stage.solo || !kind ? "" : index === 10 ? strip(p,kind) : board(p,kind);
      const action = !kind ? '<p class="carry-equation">'+(index === 10 ? (p.size*p.count)+' − '+(p.size*(p.count-1))+' ＝ '+p.size :
          p.size+' × '+p.count+' ＝ '+(p.size*p.count))+'</p>'+
        button("next", state.results.length+1 === stage.rows.length ? "きろくを みる" : "つぎの もんだい", "", "primary")
        : ["one","groups","add","pick"].includes(kind) ? '<div class="carry-actions">'+button("check","たしかめる","","primary")+'</div>'
        : form(p,kind);
      body = '<small class="carry-progress">'+(state.results.length+1)+' / '+stage.rows.length+' もん</small>'+
        '<p>'+details(p,kind)+'</p><h3 class="carry-prompt" id="kuku-prompt" tabindex="-1">'+(prompts[kind] || "できたね。")+'</h3>'+
        picture+action+'<p class="carry-status" id="kuku-status" role="status">'+(messages[state.issue] || "")+'</p>'+
        (kind && (!stage.solo || inPractice()) ? button("hint",state.open ? "ヒントを とじる" : "ヒント",' aria-expanded="'+state.open+'"')+help(p,kind) : "");
    }
    panel.innerHTML = '<a class="back-link" href="#kuku">れんしゅうを えらぶ</a><h2 id="stage-title" tabindex="-1">'+stage.title+'</h2>'+
      (inPractice() ? '<p>'+ (stage.solo ? "しきだけで たしかめる" : "べつの "+stage.rows.length+"もんを れんしゅう")+'</p>'+
        button("practice-close","もとの れんしゅうへ") : "")+body;
    const input = panel.querySelector("#kuku-value");
    if (input) input.value = state.value;
    if (focus) {
      const target = panel.querySelector("#"+focus) || panel.querySelector("#kuku-prompt");
      target.focus({preventScroll:true});
      if (focus !== "stage-title") target.scrollIntoView({block:"nearest"});
    }
  }

  function issueFor(p, kind) {
    switch (kind) {
      case "one": return state.marks.length === 1 ? "" : state.marks.length ? "extra" : "short";
      case "groups": return state.marks.length === p.count ? "" : "short";
      case "add": return state.added ? "" : "missing";
      case "pick": return state.cell === p.count ? "" : state.cell === null ? "noCell" : state.cell < p.count ? "same" : "skip";
      default: return numberIssue(p,kind,state.value);
    }
  }

  function check() {
    const kind = phase();
    if (!row() || !kind) return;
    const input = panel.querySelector("#kuku-value");
    if (input) state.value = input.value;
    const issue = issueFor(row(),kind);
    if (issue) {
      state.issue = stage.solo && !["blank","number"].includes(issue) ? "retry" : issue;
      if (issue !== "blank") state.level = Math.max(1,state.level);
      panel.querySelector("#kuku-status").textContent = messages[state.issue];
      const hintText = state.open && state.hint === 1 && panel.querySelector("#kuku-help p");
      if (hintText) hintText.textContent = issue === "blank" ? hints[kind][0] : messages[state.issue];
      say(messages[state.issue]);
      save();
      return;
    }
    state.levels.push(state.level);
    Object.assign(state,{value:"",hint:0,level:0,open:false,issue:""});
    save();
    say(spoken());
    render(phase() ? "kuku-prompt" : "kuku-next");
  }

  function edit(value) {
    state.value = value.slice(0,4);
    state.issue = "";
    panel.querySelector("#kuku-status").textContent = "";
    save();
  }

  function click(event) {
    const control = event.target.closest("button");
    if (!control || control.type === "submit") return;
    const action = control.id.slice(5);
    let focus = control.id;
    if (control.dataset.tray !== undefined) {
      const i = Number(control.dataset.tray);
      state.marks = state.marks.includes(i) ? state.marks.filter(n => n !== i) : [...state.marks,i];
      control.setAttribute("aria-pressed",String(state.marks.includes(i)));
      edit(state.value);
      return;
    }
    if (control.dataset.cell !== undefined) {
      state.cell = Number(control.dataset.cell);
      for (const cell of panel.querySelectorAll("[data-cell]")) cell.setAttribute("aria-pressed",String(cell === control));
      edit(state.value);
      return;
    }
    if (control.dataset.key || action === "erase") {
      const input = panel.querySelector("#kuku-value");
      const {selectionStart,selectionEnd} = input;
      const start = action === "erase" && selectionStart === selectionEnd ? Math.max(0,selectionStart-1) : selectionStart;
      const insert = control.dataset.key || "";
      edit(input.value.slice(0,start)+insert+input.value.slice(selectionEnd));
      input.value = state.value;
      input.setSelectionRange(start+insert.length,start+insert.length);
      return;
    }
    switch (action) {
      case "preview":
        state.preview = 1;
        focus = "kuku-begin"; say(spoken()); break;
      case "begin":
        delete state.preview;
        focus = "kuku-prompt"; say(spoken()); break;
      case "move": state.added = !state.added; state.issue = ""; break;
      case "check": check(); return;
      case "keys": state.keys = !state.keys; break;
      case "hint":
        state.open = !state.open;
        state.hint = Math.max(1,state.hint);
        state.level = Math.max(state.level,state.hint);
        if (state.open) focus = "kuku-help";
        break;
      case "more":
        state.hint = Math.min(4,state.hint+1);
        state.level = Math.max(state.level,state.hint);
        focus = "kuku-help";
        break;
      case "next":
        if (phase() || !row()) return;
        state = fresh([...state.results,state.levels],state.keys);
        focus = "kuku-prompt"; say(spoken()); break;
      case "practice":
        openPractice(practice?.batch ?? 0,practice?.solo ?? false,practice?.state);
        focus = "kuku-prompt"; say(spoken()); break;
      case "practice-next":
      case "practice-solo":
        openPractice(action === "practice-next" ? 1 : practice.batch, action === "practice-solo");
        focus = "kuku-prompt"; say(spoken()); break;
      case "practice-close":
        closePractice();
        focus = "kuku-practice"; say(spoken()); break;
      case "restart": state = fresh([],state.keys); focus = "stage-title"; say(spoken()); break;
      default: return;
    }
    save();
    render(focus);
  }

  function route(app, requested, speak, shouldFocus) {
    say = speak;
    const saved = load();
    app.innerHTML = '<section class="lesson-panel carry-lesson kuku-lesson" aria-label="'+title+'"></section>';
    panel = app.firstElementChild;
    stage = null;
    practice = null;
    if (requested === undefined) {
      const item = i => '<li><a href="#kuku/'+(i+1)+'">'+stages[i].title+'</a> <small>'+
        (saved[i]?.results.length || 0)+' / '+stages[i].rows.length+'もん</small></li>';
      panel.innerHTML = '<a class="back-link" href="#home">もくじへ</a><h2 id="stage-title" tabindex="-1">'+title+'</h2>'+
        '<ul class="group-menu">'+item(0)+'</ul><h3>れんしゅうする 段を えらぼう</h3><ul class="group-menu kuku-menu">'+
        stages.slice(1,10).map((_,i) => item(i+1)).join("")+'</ul><ul class="group-menu">'+item(10)+item(11)+'</ul>'+
        '<a class="back-link" href="https://yggdrasilw-spec.github.io/shogakusansu-trial/?topic='+facts+'">いろいろな 段を れんしゅう（さんすうステップ）</a>';
      if (shouldFocus) panel.querySelector("#stage-title").focus({preventScroll:true});
      return null;
    }
    index = Math.max(0,Math.min(stages.length-1,requested));
    stage = LessonRuns.order(stages[index]);
    state = saved[index] || fresh();
    if (!LessonRuns.ordinal && !saved[index] && [0,1,10].includes(index)) state.preview = 0;
    if (rowStage()) {
      practice = load(practiceStorage)[index];
      if (practice?.active) openPractice(practice.batch,practice.solo,practice.state);
    }
    panel.addEventListener("click",click);
    const onInput = event => {
      if (event.target.id === "kuku-value" && !event.isComposing) edit(event.target.value);
    };
    panel.addEventListener("input",onInput);
    panel.addEventListener("compositionend",onInput);
    panel.addEventListener("submit",event => { event.preventDefault(); check(); });
    render(shouldFocus ? "stage-title" : "");
    if (shouldFocus) say(spoken());
    return index;
  }

  return {route,spoken};
})();
