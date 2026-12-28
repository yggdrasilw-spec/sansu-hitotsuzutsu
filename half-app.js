"use strict";

const HalfClockLesson = (() => {
  const data = HalfClockData;
  const key = "sansu-hitotsuzutsu-half-v1";
  const names = {short:"みじかい はり",long:"ながい はり"};
  const directions = {
    short:"みじかい はりを おこう。",
    long:"ながい はりを おこう。",
    both:"2ほんの はりを おこう。",
    guided:"とけいを よんで かこう。",
    read:"なんじ なんぷん？",
  };
  let host, index, record, state, say, stage;
  const fresh = (item = 0, used = 0, results = []) => ({
    item, used, results, phase:"base", values:{}, active:"short",
  });

  function load(storageKey) {
    try { return JSON.parse(LessonRuns.storage.getItem(storageKey)) || {}; } catch { return {}; }
  }

  function save() {
    record[index] = state;
    try { LessonRuns.storage.setItem(key,JSON.stringify(record)); } catch {}
  }

  const row = () => state.phase === "base" ? stage.rows[state.item] : data.alternatives[state.variant];
  const kind = () => state.phase === "practice" ? "both" : stage.kind;
  const guided = () => state.phase === "practice" || ["short","long","guided"].includes(kind());
  const prompt = () => data.isReading(kind()) ? directions[kind()] : data.text(row())+"。"+directions[kind()];

  const visibleClue = () => state.clueClosed || state.correct ? null : state.clue;

  function guidance() {
    const issue = state.issue;
    if (issue?.type === "blank") return data.isReading(kind()) ?
      (issue.name === "short" ? "「じ」の かずを いれよう。" : "「ふん」の かずを いれよう。") :
      names[issue.name]+"の いちを えらぼう。";
    if (issue?.type === "range") return issue.name === "short" ?
      "「じ」は 1から 12の すうじで かこう。" : "「ふん」は 0から 59の すうじで かこう。";
    if (!visibleClue()) return "";
    if (state.clue === "long") return "ながい はりに ちゅうもく。"+(state.detail ? data.explanation.long : "もじばんの どこを さすかな。");
    return "みじかい はりに ちゅうもく。"+(state.detail ? (data.isReading(kind()) ? "あいだに ある ときは、はりが さっき とおった すうじを よむよ。" : data.explanation.short) : "すうじの ところかな。あいだかな。");
  }

  function dial() {
    const [h,m] = row();
    if (data.isReading(kind())) {
      const description = clockDescription(h,m);
      return '<div class="clock-widget" role="img" aria-label="'+description+'" data-read-question data-read-text="'+description+'">'+
        clock(h,m,{simple:true,focusHand:visibleClue()})+'</div>';
    }
    const target = data.hands(row());
    const short = kind() === "long" ? target.short : state.values.short;
    const long = kind() === "short" ? target.long : state.values.long;
    const shortPosition = short == null ? "まだ おいていない" : (Math.floor(short/2)+(short%2 ? "と "+data.nextHour(Math.floor(short/2))+"の あいだ" : "の ところ"));
    const description = "みじかい はりは "+shortPosition+"。ながい はりは "+(long ?? "まだ おいていない")+"。";
    return '<div class="clock-widget" role="img" aria-label="'+description+'">'+
      clock(h,m,{simple:true,placed:[short,long],focusHand:visibleClue()})+'</div>';
  }

  function handModel() {
    const short = kind() === "short";
    const h = short ? 4 : 1;
    const labels = short ? ["4の ところ","4と 5の あいだ"] : ["12の ところ","6の ところ"];
    return '<figure class="hc-hand-model"><figcaption>みほん。'+names[kind()]+(short ? 'は、はんに なると となりの すうじへ すこし すすむ。' :
      'は、ちょうどなら 12、はんなら 6を さす。')+'</figcaption><div>'+[0,30].map((m,i)=>
      '<div role="img" aria-label="'+h+'じ'+(m ? 'はん' : '')+'。'+names[kind()]+'は '+labels[i]+'。">'+
      clock(h,m,{simple:true,focusHand:kind()})+'<span aria-hidden="true">'+h+'じ'+(m ? 'はん' : '')+'</span></div>').join("")+
      '</div></figure>';
  }

  function twoHandsModel(reading) {
    const hour = 7;
    const minutes = 30;
    const moving = Boolean(state.preview);
    const target = data.hands([hour,minutes]);
    const help = moving ? (reading ? "みじかい はりは 7を すぎた。ながい はりは 6。7じ 30ぷん。" :
      "ながい はりは 6。みじかい はりは 7と 8の あいだ。") : "ながい はりが 6の とき、みじかい はりは どこ？";
    return '<figure class="hc-hand-model"><figcaption>べつの みほん</figcaption><div>'+
      '<div role="img" aria-label="'+(moving ? "7じ はん" : "7じ ちょうど")+'">'+
      clock(hour,moving ? minutes : 0,{simple:true,placed:moving ? [target.short,target.long] : [hour*2,12]})+'</div></div>'+
      '<p>'+help+'</p>'+
      (moving ? button("hc-begin","れんしゅうへ") : button("hc-preview","はんに する"))+'</figure>';
  }

  function button(id, label, pressed, disabled = false) {
    return '<button type="button" id="'+id+'"'+(pressed == null ? "" : ' aria-pressed="'+pressed+'"')+
      (disabled ? " disabled" : "")+'>'+label+'</button>';
  }

  function placeControls() {
    const active = kind() === "both" ? state.active : kind();
    const short = active === "short";
    const value = state.values[active];
    const between = Boolean(state.between);
    return (kind() === "both" ? '<div class="hc-hands" role="group" aria-label="うごかす はり">'+
      data.fields.map(name => button("hc-hand-"+name,names[name],active === name,state.correct)).join("")+'</div>' : "")+
      (short ? '<div class="hc-hands hc-align" role="group" aria-label="はりを おく ばしょ">'+
        button("hc-align-on","すうじの ところ",!between,state.correct)+
        button("hc-align-between","つぎの すうじとの あいだ",between,state.correct)+'</div>' : "")+
      '<div class="hc-positions" role="group" aria-label="'+names[active]+'の いち">'+Array.from({length:12},(_,i)=>{
        const h = i+1;
        return button("hc-position-"+h,between && short ? h+"→"+data.nextHour(h) : String(h),
          value === (short ? h*2+Number(between) : h),state.correct);
      }).join("")+'</div>';
  }

  function inputControls() {
    return '<div class="hc-fields">'+data.fields.map((name,i)=>
      '<label'+(visibleClue() === name ? ' class="hc-focus"' : '')+'><input id="hc-value-'+name+'" aria-label="'+
      (i ? "なんぷん" : "なんじ")+'" type="text" inputmode="numeric" autocomplete="off" maxlength="4"'+
      (state.correct ? " readonly" : "")+'><span>'+(i ? "ふん" : "じ")+'</span></label>').join("")+'</div>';
  }

  function finish() {
    const count = (name) => state.results.filter(result => result[name]).length;
    host.querySelector("#hc-question").innerHTML = '<div class="complete"><h3 id="hc-prompt" tabindex="-1">'+stage.rows.length+'もん おわったね</h3>'+
      '<p>はじめに じぶんで できた '+count("firstIndependent")+'もん</p>'+
      (count("supported") ? '<p>てがかりで できた '+count("supported")+'もん</p>' : "")+
      (count("retried") ? '<p>べつの とけいで じぶんで できた '+count("retryIndependent")+'もん</p>' : "")+
      '<div class="action-row"><button type="button" id="hc-again" class="quiet-button">もう いちど</button>'+
      (index+1 < data.stages.length ? '<a class="primary" href="#half/'+(index+2)+'">つぎの ステップ</a>' :
        '<a class="primary" href="#grade/1/half">もくじへ</a>')+'</div></div>';
  }

  function render(focusId) {
    host.querySelector("#hc-progress").textContent = (state.done ? stage.rows.length : state.item+1)+" / "+stage.rows.length;
    if (state.preview !== undefined) {
      host.querySelector("#hc-progress").textContent = "";
      host.querySelector("#hc-question").innerHTML = '<div class="question hc-question">'+
        '<h3 id="hc-prompt" tabindex="-1">'+(kind() === "guided" ? "2ほんの はりを よもう。" : "2ほんの はりを うごかそう。")+'</h3>'+
        twoHandsModel(kind() === "guided")+'</div>';
    } else if (state.done) finish();
    else {
      const reading = data.isReading(kind());
      const instruction = state.phase === "practice" ? "れんしゅう。"+data.explanation[state.firstIssue || "short"] :
        kind() === "short" ? data.explanation.short :
        kind() === "long" || kind() === "guided" ? data.explanation.long : "";
      const retry = state.correct && (state.phase === "practice" || stage.kind === "read" && state.phase === "base" && state.support);
      const help = guidance();
      const showModel = state.phase === "base" && state.item === 0 && ["short","long"].includes(kind()) &&
        state.values[kind()] == null;
      host.querySelector("#hc-question").innerHTML = '<div class="question hc-question">'+
        '<h3 id="hc-prompt" tabindex="-1">'+prompt()+'</h3>'+
        (state.phase === "retry" ? '<p class="hc-instruction">べつの とけいを よもう。</p>' : "")+
        (showModel ? handModel() : "")+
        '<div class="hc-dial">'+dial()+'</div>'+
        (instruction ? '<p class="hc-instruction">'+instruction+'</p>' : "")+
        '<form id="hc-form">'+(reading ? inputControls() : placeControls())+
        '<p class="result-slot" id="hc-help" role="status"'+(state.correct ? ' data-kind="success"' : "")+'>'+
        (state.correct ? "できたね。" : help)+'</p>'+
        '<div class="action-row">'+(state.correct ?
          '<button type="button" class="primary" id="hc-next" data-action="next">'+(retry ? "べつの とけいで たしかめる" :
            state.item+1 === stage.rows.length ? "きろくを みる" : "つぎの もんだい")+'</button>' :
          '<button type="button" class="quiet-button" id="hc-hint" data-action="hint" aria-expanded="'+Boolean(visibleClue())+'">ヒント</button>'+
          (visibleClue()?'<button type="button" class="quiet-button" id="hc-close" data-action="close-hint">ヒントを とじる</button>':"")+
          '<button type="submit" class="primary" id="hc-check">たしかめる</button>')+'</div>'+
        (!state.correct && stage.kind === "read" && state.phase === "base" && state.clue ?
          '<button type="button" class="quiet-button hc-practice" id="hc-practice">はりを うごかして れんしゅう</button>' : "")+
        '</form></div>';
      if (reading) {
        for (const name of data.fields) {
          const input = host.querySelector("#hc-value-"+name);
          input.value = state.values[name] ?? "";
        }
      }
      host.querySelector("#hc-form").addEventListener("submit", check);
    }
    if (focusId) host.querySelector("#"+focusId)?.focus({preventScroll:true});
  }

  function reveal(name, detail) {
    state.clueClosed = false;
    state.clue = name;
    state.detail = detail;
    state.support = true;
    state.firstIssue ??= name;
    if (kind() === "both") state.active = name;
  }

  function check(event) {
    event.preventDefault();
    if (state.correct) return;
    const issue = data.check(kind(),row(),state.values);
    state.issue = issue;
    if (issue) {
      if (issue.type !== "blank") reveal(issue.name,state.clue === issue.name);
      if (kind() === "both") state.active = issue.name;
      if (state.active === "short" && state.values.short != null) state.between = Boolean(state.values.short%2);
      save();
      render(data.isReading(kind()) ? "hc-value-"+issue.name : "hc-check");
      return;
    }
    state.correct = true;
    save();
    render("hc-next");
  }

  function variant(phase) {
    const change = {
      phase, variant:state.used, used:state.used+1, support:false, firstIssue:state.firstIssue,
      usedPractice:phase === "practice" || state.usedPractice,
    };
    state = {...fresh(state.item,change.used,state.results),...change};
  }

  function advance() {
    if (!state.correct) return;
    if (state.phase === "practice" || stage.kind === "read" && state.phase === "base" && state.support) {
      variant("retry");
      return;
    }
    const retried = state.phase === "retry";
    const result = {
      firstIndependent:!retried && !guided() && !state.support,
      supported:retried || guided() || Boolean(state.support),
      retried,
      retryIndependent:retried && !state.support,
      firstIssue:state.firstIssue || null,
      practiced:Boolean(state.usedPractice),
    };
    const results = [...state.results,result];
    (record.history ??= {})[index] ??= [];
    const itemHistory = record.history[index];
    const previous = itemHistory[state.item];
    itemHistory[state.item] = {
      firstIndependent:previous?.firstIndependent ?? result.firstIndependent,
      supported:Boolean(previous?.supported || result.supported),
      retryIndependent:Boolean(previous?.retryIndependent || result.retryIndependent),
    };
    state = fresh(state.item+1,state.used,results);
    state.done = state.item === stage.rows.length;
  }

  function click(event) {
    const button = event.target.closest("button:not(:disabled)");
    if (!button || button.type === "submit") return;
    const [action,arg] = button.id.split("-").slice(1);
    let focus = button.id;
    if (action === "preview" || action === "begin") {
      if (action === "preview") {
        state.preview = 1;
        focus = "hc-begin";
      } else {
        delete state.preview;
        focus = "hc-prompt";
      }
    } else if (action === "close") {
      state.clueClosed = true;
      focus = "hc-hint";
    } else if (action === "hint") {
      const readHour = String(state.values.short ?? "").normalize("NFKC").trim();
      const name = state.issue?.name || state.clue || (kind() === "long" ||
        data.isReading(kind()) && Number(readHour) === row()[0] ? "long" : "short");
      const detail = state.clue === name;
      state.issue = null;
      reveal(name,detail);
    } else if (action === "practice" || action === "next" || action === "again") {
      if (action === "practice") variant("practice");
      if (action === "next") advance();
      if (action === "again") state = fresh();
      focus = "hc-prompt";
    } else if (action === "hand") {
      state.active = arg;
      state.issue = null;
    } else if (action === "align" || action === "position") {
      const active = kind() === "both" ? state.active : kind();
      if (action === "align") {
        state.between = arg === "between";
        if (state.values.short != null) state.values.short = state.values.short-(state.values.short%2)+Number(state.between);
      } else state.values[active] = active === "short" ? Number(arg)*2+Number(Boolean(state.between)) : Number(arg);
      state.issue = null;
    } else return;
    save();
    render(focus);
    if (focus === "hc-prompt") {
      host.querySelector("#hc-prompt").scrollIntoView({block:"nearest"});
      say(host.querySelector("#hc-prompt").textContent);
    }
  }

  function route(element, requested, speak, focus) {
    host = element;
    say = speak;
    record = load(key);
    const legacy = load("sansu-hitotsuzutsu-v1").half;
    index = Math.min(data.stages.length-1,Math.max(0,requested ?? record.resume ?? (Number.isInteger(legacy) ? legacy : 0)));
    record.resume = index;
    stage = LessonRuns.order(data.stages[index]);
    state = record[index] || fresh();
    if (!LessonRuns.ordinal && !record[index] && ["both","guided"].includes(stage.kind)) state.preview = 0;
    save();
    host.innerHTML = '<div class="unit-bar"><a class="back-link" href="#home">もくじ</a><h1>なんじ なんじはん</h1></div>'+
      '<section class="lesson-panel" aria-labelledby="stage-title"><div class="lesson-header"><h2 id="stage-title">'+stage.title+
      '</h2><div id="hc-progress" class="progress"></div></div><div id="hc-question"></div></section>'+
      '<details class="steps"><summary>やる ところを えらぶ</summary><div class="step-list">'+
      data.stages.map(({title},i)=>'<a class="step-button" href="#half/'+(i+1)+'"'+
        (i === index ? ' aria-current="step"' : "")+'>'+title+'</a>').join("")+'</div></details>';
    const section = host.querySelector("#hc-question");
    section.addEventListener("click",click);
    section.addEventListener("input",event => {
      const prefix = "hc-value-";
      if (!event.target.id.startsWith(prefix)) return;
      state.values[event.target.id.slice(prefix.length)] = event.target.value;
      save();
    });
    render(focus ? "hc-prompt" : null);
    if (focus) speak(host.querySelector("#hc-prompt").textContent);
    return index;
  }
  return {route};
})();
