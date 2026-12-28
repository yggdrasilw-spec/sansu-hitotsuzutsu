"use strict";

const MinuteClockLesson = (() => {
  const data = MinuteClockData;
  const key = "sansu-hitotsuzutsu-minutes-v1";
  const oldKey = "sansu-hitotsuzutsu-v1";
  const prompts = {choose:"この めもりは なんぷん？",read:"とけいを よんで かこう。",trace:"ながい はりまで たどろう。",place:"ながい はりを おこう。"};
  let host, stage, index, record, state, say;

  const fresh = (item = 0, results = []) => ({item, results, values:{}, hint:0, wrong:false, retry:false});
  const kind = () => state.retry && stage.kind === "trace" ? "minute" : stage.kind;
  const pair = () => stage.rows[state.item][state.retry ? 2 : 0];
  const practice = () => stage.rows[state.item][1];
  const tracing = () => kind() === "trace" && !state.traced;
  const place = () => kind() === "place";
  const chosen = () => kind() === "choose";
  const cursor = () => state.cursor ?? data.anchor(pair()[1]);
  const hintLevel = () => state.hintClosed || state.correct ? 0 : state.hint;
  const firstModel = () => state.item === 0 && !state.retry;
  const needsRetry = () => !state.retry && (firstModel() || stage.kind === "trace" || state.wrong || state.hint > 0);
  const models = [
    {points:[[1,10],[1,15]], notes:["12から おおきな めもりを たどると、5、10。","つぎの おおきな めもりは 15ふん。"]},
    {points:[[7,15],[7,20]], notes:["みじかい はりは 7の つぎへ。ながい はりは 15ふん。","ながい はりが おおきな めもりを 1つ すすむと、7じ20ぷん。"]},
    {points:[[3,35],[3,36],[3,37]], notes:["おおきな めもりの 35ふんから はじめる。","ちいさな めもりを 1つ。36ぷん。","もう 1つで 37ふん。ちいさな めもり 1つが 1ぷん。"]},
    {points:[[8,59],[9,0]], notes:["8じ59ふん。みじかい はりは 9の すぐ まえ。","1ぷん あと。ながい はりは 12に もどり、みじかい はりは 9に つく。9じ 0ふん。"]},
    {points:[[2,10],[2,11],[2,12]], notes:["12ふんに おく れい。すうじの 2を えらぶと、10ぷんの ばしょ。","1つ すすめると、11ぷん。","もう 1つ すすめると、12ふん。"]},
  ];

  function load(storageKey) {
    try { return JSON.parse(LessonRuns.storage.getItem(storageKey)) || {}; } catch { return {}; }
  }

  function save() {
    record[index] = state;
    try { LessonRuns.storage.setItem(key,JSON.stringify(record)); } catch {}
  }

  function dot(minute, radius, css) {
    const {x,y} = point(minute*6,radius);
    return '<circle cx="'+x+'" cy="'+y+'" r="3.5" class="'+css+'"/>';
  }

  function dial([hour,minute], options = {}) {
    const {target = false, start = null, end = null, focusHand, hiddenHand = false} = options;
    let marks = start === null ? "" : dot(start,111,"mc-anchor");
    if (end !== null) {
      for (let tick = start+1; tick < end; tick++) marks += dot(tick,111,"mc-trail");
      if (end !== start) marks += dot(end,111,"mc-cursor");
    }
    const svg = clock(hour,minute,{focusHand,markedMinute:target ? minute : null,shortOnly:hiddenHand,fineTicks:true});
    return svg.replace("</svg>",marks+"</svg>");
  }

  function clockView() {
    const [hour,minute] = pair();
    const anchor = data.anchor(minute);
    const focusHand = hintLevel() ? (state.focus === "hour" ? "short" : "long") : null;
    const shown = place() ? state.selected ?? 0 : minute;
    const options = place() ? {hiddenHand:state.selected == null,focusHand} :
      {target:chosen(),focusHand,start:kind() === "trace" || hintLevel() >= 3 && focusHand === "long" ? anchor : null,
        end:kind() === "trace" ? cursor() : null};
    const label = chosen() ? data.faceNumber(minute)+"の めもりに しるし。" : place() && state.selected == null ?
      "ながい はりは まだ おいていない。" : clockDescription(hour,shown);
    return '<div class="clock-widget mc-problem-clock" role="img" aria-label="'+label+'" data-read-question data-read-text="'+label+'">'+
      dial([hour,shown],options)+'</div>';
  }

  function button(id,label,options = {}) {
    const {primary = false, pressed, blocked = false, submit = false} = options;
    return '<button id="mc-'+id+'" type="'+(submit ? "submit" : "button")+'" class="'+(primary ? "primary" : "quiet-button")+'"'+
      (pressed == null ? "" : ' aria-pressed="'+pressed+'"')+(blocked ? ' aria-disabled="true"' : '')+'>'+label+'</button>';
  }

  function movers(mode, value, min, max) {
    const name = mode === "trace" ? "めもり" : "ながい はり";
    return '<div class="mc-movers" role="group" aria-label="'+name+'を うごかす">'+
      button("back","← 1つ もどる",{blocked:value == null || value <= min})+
      button("forward","1つ すすむ →",{primary:mode === "trace",blocked:value == null || value >= max})+'</div>';
  }

  function fields() {
    return '<div class="hc-fields mc-fields">'+(kind() === "read" ? ["hour","minute"] : ["minute"]).map(name=>
      '<label'+(hintLevel() && state.focus === (name === "hour" ? "hour" : "long") ? ' class="hc-focus"' : '')+'><input id="mc-value-'+name+
      '" aria-label="'+(name === "hour" ? "なんじ" : "なんぷん")+'" type="text" inputmode="numeric" autocomplete="off" maxlength="4"'+
      (state.correct ? " readonly" : "")+'><span>'+(name === "hour" ? "じ" : "ふん")+'</span></label>').join("")+'</div>';
  }

  function inputControls() {
    if (state.correct) return chosen() || place() ? "" : fields();
    if (tracing()) return movers("trace",cursor(),data.anchor(pair()[1]),59);
    if (place()) return '<p class="mc-instruction">'+(state.selected == null ? "すうじを えらぼう。" : "1めもりずつ うごかせるよ。")+'</p>'+
      '<div class="hc-positions" role="group" aria-label="ながい はりを おく すうじ">'+
      Array.from({length:12},(_,i)=>button("at-"+(i+1),String(i+1),{pressed:state.selected != null && data.faceNumber(state.selected)===i+1})).join("")+
      '</div>'+movers("place",state.selected,0,59);
    if (chosen()) return '<div class="mc-choices" role="group" aria-label="なんぷん">'+
      data.choices(pair()[1]).map(value=>button("at-"+value,data.minuteText(value),{pressed:state.selected===value})).join("")+'</div>';
    return fields();
  }

  function guidance() {
    const {issue,focus} = state;
    const hint = hintLevel();
    if (issue?.type === "blank") return place() || chosen() ? "さきに えらぼう。" : issue.name === "hour" ? "「じ」の かずを かこう。" : "「ふん」の かずを かこう。";
    if (issue?.type === "range") return issue.name === "hour" ? "「じ」は 1から 12で かこう。" : "「ふん」は 0から 59で かこう。";
    if (issue?.type === "stop") return "しるしを ながい はりの めもりに あわせよう。";
    if (!hint) return "";
    if (focus === "hour") {
      if (hint === 1) return "みじかい はりを みよう。";
      return hint === 2 ? "あいだに ある ときは、さっき とおった すうじを よむよ。" :
        "ながい はりが 12に もどると、みじかい はりは つぎの すうじに つくよ。";
    }
    if (hint === 1) return place() ? "ながい はりを おく ところを みなおそう。" : "ながい はりの さきの めもりを みよう。";
    if (hint === 2) return "12は 0ふん。おおきな めもりは 5ふんずつ。";
    if (place()) return "おおきな めもりから、1めもりずつ すすもう。";
    return kind() === "trace" ? "すすんだ めもりは、1つで 1ぷん。" : "しるしの めもりを 5ふんずつ よみ、そこから 1めもりずつ かぞえよう。";
  }

  function example() {
    const [hour,minute] = practice();
    const [fromHour,fromMinute] = data.exampleStart(practice());
    const boundary = minute === 0;
    const steps = boundary ? 1 : minute-fromMinute;
    const advanced = state.exampleStep || 0;
    const current = boundary && advanced ? [hour,0] : [fromHour,fromMinute+advanced];
    const [h,m] = current;
    const description = clockDescription(h,m);
    return '<section class="mc-example" id="mc-example" aria-labelledby="mc-example-title">'+
      '<h4 id="mc-example-title" tabindex="-1">べつの とけいで おてほん</h4>'+
      '<div class="clock-widget" role="img" aria-label="'+description+'">'+
      dial(current,boundary ? {start:m} : {start:fromMinute,end:m})+'</div>'+
      '<p id="mc-example-hint-text" role="status">'+(boundary ?
        (advanced ? data.text([fromHour,59])+"の 1ぷん あと。"+data.text(current)+"。" : data.text(current)+"。1ぷん すすめよう。") :
        (advanced === steps ? data.minuteText(fromMinute)+" ＋ "+data.minuteText(advanced)+" ＝ "+data.minuteText(m)+"。"+data.text(current)+"。" :
          data.minuteText(fromMinute)+"から "+advanced+"つ すすんだよ。"))+'</p>'+
      button("example-step","1つ すすむ",{blocked:advanced>=steps})+
      button("example-close","もんだいに もどる")+'</section>';
  }

  function starterModel() {
    const {points,notes} = models[index];
    const step = state.modelStep || 0;
    const [h,m] = points[step];
    const back = points[0][1];
    const move = index === 2 || index === 4;
    return '<figure class="mc-starter"><figcaption>べつの とけいで みほん</figcaption>'+
      '<div class="mc-starter-body"><div class="clock-widget" role="img" aria-label="'+clockDescription(h,m)+'">'+
      dial([h,m],{target:true,start:move ? back : null,end:move ? m : null,focusHand:"long"})+'</div>'+
      '<p role="status">'+notes[step]+'</p></div>'+
      button("model",step === points.length-1 ? "はじめから みる" : "つぎの うごきを みる")+
      button("model-close","もんだいへ")+'</figure>';
  }

  function finish() {
    const count = name => state.results.filter(result=>result[name]).length;
    return '<div class="complete"><h3 id="mc-prompt" tabindex="-1">'+stage.rows.length+'もん おわったね</h3>'+
      '<p>はじめに じぶんで できた '+count("firstIndependent")+'もん</p>'+
      (count("supported") ? '<p>てがかりで できた '+count("supported")+'もん</p>'+
        '<p>べつの とけいで じぶんで できた '+count("retryIndependent")+'もん</p>' : "")+
      '<div class="action-row">'+button("again","もう いちど")+
      (index+1 < data.stages.length ? '<a class="primary" href="#minutes/'+(index+2)+'">つぎの ステップ</a>' :
        '<a class="primary" href="#grade/1/minutes">もくじへ</a>')+'</div></div>';
  }

  function feedback() {
    if (index !== 3) return "できたね。";
    const [hour,minute] = pair();
    return "できたね。"+hour+":"+String(minute).padStart(2,"0");
  }

  function render(focus) {
    const done = state.item === stage.rows.length;
    host.querySelector("#mc-progress").textContent = (done ? state.item : state.item+1)+" / "+stage.rows.length;
    const question = host.querySelector("#mc-question");
    if (done) question.innerHTML = finish();
    else {
      const heading = place() ? data.text(pair())+"。"+prompts.place :
        state.retry ? (chosen() ? "べつの とけいの めもりは なんぷん？" : "べつの とけいを よんで かこう。") :
        kind() === "trace" && !tracing() ? "なんぷんか かこう。" : prompts[kind()];
      const instruction = kind() === "trace" ?
        '<p class="mc-instruction" role="status">'+data.minuteText(data.anchor(pair()[1]))+'から '+(cursor()-data.anchor(pair()[1]))+'つ すすんだよ。</p>' : "";
      question.innerHTML = '<div class="question hc-question mc-question"><h3 id="mc-prompt" tabindex="-1">'+heading+'</h3>'+
        (firstModel() && !state.modelClosed && !state.correct && !state.example ? starterModel() : "")+clockView()+instruction+
        '<form id="mc-form">'+inputControls()+
        '<p class="result-slot" id="mc-help" role="status"'+(state.correct ? ' data-kind="success"' : '')+'>'+
        (state.correct ? feedback() : guidance())+'</p>'+
        '<div class="action-row">'+(state.correct ?
          button("next",needsRetry() ? "べつの とけいで たしかめる" : state.item+1 === stage.rows.length ? "きろくを みる" : "つぎの もんだい",{primary:true}) :
          button("hint",hintLevel() >= 3 || state.example ? "べつの おてほん" : hintLevel() ? "つぎの ヒント" : "ヒント")+
          (hintLevel() || state.example ? button("hint-close","ヒントを とじる") : "")+
          button(tracing() ? "stop" : "check",tracing() ? "ここで とまる" : "たしかめる",{primary:!tracing(),submit:!tracing()}))+
        '</div></form>'+(state.example ? example() : "")+'</div>';
      for (const input of question.querySelectorAll("input")) {
        input.value = state.values[input.id.split("-").at(-1)] ?? "";
      }
    }
    if (focus) question.querySelector("#mc-"+focus)?.focus();
  }

  function grade(event) {
    event.preventDefault();
    if (state.correct || tracing()) return;
    state.modelClosed = true;
    const values = chosen() || place() ? {minute:state.selected} : state.values;
    state.issue = data.check(kind(),pair(),values);
    const issue = state.issue;
    if (issue && issue.type !== "blank") state.wrong = true;
    if (issue?.type === "wrong") {
      state.wrong = true;
      state.hintClosed = false;
      state.focus = issue.name === "hour" ? "hour" : "long";
      state.hint = Math.min(3,state.hint+1);
    }
    if (!issue) {
      state.correct = true;
      state.example = false;
    }
    save();
    render(issue ? (chosen() || place() ? "check" : "value-"+issue.name) : "next");
  }

  function advance() {
    if (needsRetry()) {
      state = {...fresh(state.item,state.results),retry:true};
      return;
    }
    const result = {
      firstIndependent:!state.retry && !state.wrong && !state.hint && stage.kind !== "trace",
      supported:state.retry || stage.kind === "trace",
      retryIndependent:state.retry && !state.wrong && !state.hint,
    };
    ((record.history ??= {})[index] ??= [])[state.item] ??= result;
    state = fresh(state.item+1,[...state.results,result]);
  }

  function click(event) {
    const control = event.target.closest("button");
    if (!control?.id.startsWith("mc-") || control.type === "submit" || control.getAttribute("aria-disabled") === "true") return;
    const [,action,arg] = control.id.split("-");
    let focus = control.id.slice(3);
    if (action === "hint" && arg === "close") {
      state.hintClosed = true;
      state.example = false;
      focus = "hint";
    } else if (action === "hint") {
      state.modelClosed = true;
      state.issue = null;
      state.focus ??= kind() === "read" && Number(String(state.values.hour ?? "").normalize("NFKC")) !== pair()[0] ? "hour" : "long";
      if (state.hintClosed) state.hintClosed = false;
      else if (state.hint >= 3) {
        state.example = true;
        focus = "example-title";
      } else state.hint++;
    } else if (action === "model") {
      if (arg === "close") {
        state.modelClosed = true;
        focus = "prompt";
      } else state.modelStep = ((state.modelStep || 0)+1) % models[index].points.length;
    } else if (action === "example") {
      if (arg === "step") state.exampleStep = (state.exampleStep || 0)+1;
      else {
        state.example = false;
        focus = "hint";
      }
    } else if (action === "at") {
      state.modelClosed = true;
      state.selected = place() ? (Number(arg)%12)*5 : Number(arg);
      state.issue = null;
    } else if (action === "forward" || action === "back") {
      state.modelClosed = true;
      const delta = action === "forward" ? 1 : -1;
      if (place()) state.selected += delta;
      else state.cursor = cursor()+delta;
      state.issue = null;
    } else if (action === "stop") {
      state.modelClosed = true;
      if (cursor() === pair()[1]) {
        state.traced = true;
        state.issue = null;
        focus = "value-minute";
      } else {
        state.issue = {type:"stop"};
        state.wrong = true;
      }
    } else if (action === "next" || action === "again") {
      if (action === "next") advance();
      else state = fresh();
      focus = "prompt";
    } else return;
    save();
    render(focus);
    if (focus === "prompt") say(host.querySelector("#mc-prompt").textContent);
  }

  function route(element, requested, speak, focus) {
    host = element;
    say = speak;
    record = load(key);
    const legacy = load(oldKey).minutes;
    index = Math.min(data.stages.length-1,Math.max(0,requested ?? record.resume ?? (Number.isInteger(legacy) ? legacy : 0)));
    record.resume = index;
    stage = data.stages[index];
    state = record[index] || fresh();
    save();
    host.innerHTML = '<div class="unit-bar"><a class="back-link" href="#home">もくじ</a><h1>'+data.title+'</h1></div>'+
      '<section class="lesson-panel" aria-labelledby="stage-title"><div class="lesson-header"><h2 id="stage-title">'+stage.title+
      '</h2><div id="mc-progress" class="progress"></div></div><div id="mc-question"></div></section>'+
      '<details class="steps"><summary>やる ところを えらぶ</summary><div class="step-list">'+
      data.stages.map(({title},i)=>'<a class="step-button" href="#minutes/'+(i+1)+'"'+
        (index === i ? ' aria-current="step"' : "")+'>'+title+'</a>').join("")+'</div></details>';
    const container = host.querySelector("#mc-question");
    container.addEventListener("click",click);
    container.addEventListener("submit",grade);
    container.addEventListener("input",event=>{
      if (!event.target.matches("input[id^='mc-value-']")) return;
      state.modelClosed = true;
      container.querySelector(".mc-starter")?.remove();
      state.values[event.target.id.split("-").at(-1)] = event.target.value;
      save();
    });
    render(focus ? "prompt" : null);
    if (focus) speak(host.querySelector("#mc-prompt").textContent);
    return index;
  }

  return {route};
})();
