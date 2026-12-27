"use strict";

const MultiplyLesson = (() => {
  const {title,stages,operations,fields,numberFeedback,boardFeedback,hints,expressionFor} = MultiplyData;
  const storage = "sansu-hitotsuzutsu-multiply-v1";
  const button = (id,label,attrs = "",cls = "quiet-button") =>
    '<button type="button" id="mul-'+id+'" class="'+cls+'"'+attrs+'>'+label+'</button>';
  const fresh = (results = [], keys = false) => ({
    results,keys,mode:"board",model:{size:0,count:0,mark:null,split:null,changed:false,ten:false,one:false},
    values:[],hint:0,level:0,open:false,issue:"",
  });
  let panel, stage, index, state, say;
  const row = () => stage.rows[state.results.length];
  const mode = () => stage.solo && state.mode === "board" ? "answer" : state.mode;
  const dots = n => "<i></i>".repeat(n);
  const status = () => panel.querySelector("#mul-status");
  const pressed = active => ' aria-pressed="'+active+'"';

  function load() {
    try { return JSON.parse(LessonRuns.storage.getItem(storage)) || {}; } catch { return {}; }
  }
  function save() {
    try { LessonRuns.storage.setItem(storage,JSON.stringify({...load(),[index]:state})); } catch {}
  }

  function instruction() {
    const p = row();
    if (!p) return "れんしゅう おしまい";
    if (mode() === "done") return state.level ? "たしかめられたね。" : "できたね。";
    if (mode() === "board") return operations[p.kind];
    if (["read","swap","zero"].includes(p.kind)) return "一つ分、いくつ分、ぜんぶの 数を 式に 書こう。";
    if (p.kind === "grow") return "いくつ ふえましたか。";
    if (p.kind === "tenfold") return "10倍した 答えを 書こう。";
    if (["rows","cols"].includes(p.kind)) return "二つの 部分と、ぜんぶの 数を 書こう。";
    if (p.kind === "tens") return "十の 束は いくつ？ ぜんぶで いくつ？";
    return "ぜんぶで いくつ？";
  }

  function spoken() {
    if (!stage) return title;
    const p = row();
    if (!p) return instruction();
    if (mode() === "done") return instruction()+" "+expressionFor(p);
    return p.prompt+" "+instruction();
  }

  function buildControls() {
    const {size,count} = state.model;
    const adjust = (key,value,label,maximum) => '<div class="mul-adjust">'+
      '<span>'+label+' <strong>'+value+'</strong></span>'+
      button(key+"-less","−",' data-adjust="'+key+'" data-change="-1" aria-label="'+label+'を 一つ へらす"'+
        (value === 0 ? ' aria-disabled="true"' : ""))+
      button(key+"-more","＋",' data-adjust="'+key+'" data-change="1" aria-label="'+label+'を 一つ ふやす"'+
        (value === maximum ? ' aria-disabled="true"' : ""))+'</div>';
    return '<div class="mul-controls" role="group" aria-label="まとまりを 作る">'+
      adjust("size",size,"一つ分",9)+adjust("count",count,"組の 数",9)+'</div>';
  }

  function rowView(p,n,i,active) {
    const {kind} = p;
    const {mark,changed,split} = state.model;
    const selected = mark === i;
    const splitRow = kind === "rows" && split === i;
    const accent = (kind === "grow" && i === p.b) ? " new" :
      (kind === "rows" && split !== null && i >= split) ? " second" : "";
    const label = (i+1)+"列め、"+n+"こ"+(accent === " new" ? "、足した 一組" : "");
    const content = n ? (kind === "cols" && split !== null ?
      '<span class="mul-part">'+dots(split)+'</span><span class="mul-part mul-second">'+dots(n-split)+'</span>' :
      '<span class="mul-part">'+dots(n)+'</span>') : '<span class="mul-empty">から</span>';
    const attrs = ' aria-label="'+label+'"'+(splitRow ? " data-boundary" : "");
    if (kind === "read" && active) {
      return button("row-"+i,content,attrs+' data-mark="'+i+'"'+pressed(selected),"mul-row");
    }
    return '<div class="mul-row'+accent+'" role="img"'+attrs+(selected || (kind === "swap" && !changed) ?
      " data-ring" : "")+'>'+content+'</div>';
  }

  function placeBoard(p,active) {
    const {ten,one} = state.model;
    const digits = [Math.floor(p.a/10),p.a%10];
    const cells = ["百の 位","十の 位","一の 位"];
    const location = [ten ? 0 : 1,one ? 1 : 2];
    const tile = (key,i) => active ? button("digit-"+key,digits[i],' data-digit="'+key+
      '" aria-label="'+digits[i]+(state.model[key] ? 'を 右の 位へ もどす' : 'を 左の 位へ うつす')+'"') :
      '<strong>'+digits[i]+'</strong>';
    return '<div class="mul-place" role="group" aria-label="位の 表">'+cells.map((label,i) =>
      '<div class="mul-place-cell"><span>'+label+'</span><div>'+
      (location[0] === i ? tile("ten",0) : "")+(location[1] === i ? tile("one",1) : "")+
      (i === 2 && one && ten ? '<strong>0</strong>' : "")+'</div></div>').join("")+'</div>';
  }

  function board(p) {
    const active = mode() === "board", {kind,a,b} = p;
    const {size,count,changed,split} = state.model;
    let picture = "", controls = "", attributes = "";
    if (kind === "tenfold") return placeBoard(p,active);
    if (kind === "tens") {
      picture = Array.from({length:b},(_,i) => '<div class="mul-row mul-box" role="img" aria-label="'+
        (i+1)+"組め、"+(changed ? a/10+"束" : a+"こ")+'">'+
        (changed ? '<span class="mul-part">'+"<b>10</b>".repeat(a/10)+'</span>' : "<strong>"+a+"</strong>")+"</div>").join("");
      if (active) controls = button("change",changed ? "箱に もどす" : "十ずつに 分ける",pressed(changed));
    } else if (kind === "swap" && changed) {
      attributes = ' data-vertical style="--cols:'+a+'"';
      picture = Array.from({length:a},(_,i) => '<div class="mul-column" role="img" aria-label="たて'+
        (i+1)+"列め、"+b+'こ">'+dots(b)+'</div>').join("");
    } else {
      const width = kind === "build" ? size : a;
      const height = kind === "build" ? count : b+(kind === "grow" && changed ? 1 : 0);
      picture = Array.from({length:height},(_,i) => rowView(p,width,i,active)).join("") ||
        '<p class="mul-empty">トレイは 0組</p>';
    }
    if (active) {
      if (kind === "build") controls = buildControls();
      if (kind === "grow") controls = button("change",changed ? "足した 一組を もどす" : "一組 足す",pressed(changed));
      if (kind === "swap") controls = button("change",changed ? "横の 列に もどす" : "たての 列に 切りかえる",pressed(changed));
      if (kind === "cols" || kind === "rows") {
        const label = kind === "cols" ? "左から " : "上から ";
        const unit = kind === "cols" ? "こ" : "列";
        controls = '<div class="mul-splits" role="group" aria-label="区切る 位置">'+
          Array.from({length:(kind === "cols" ? a : b)-1},(_,i) => {
            const n = i+1;
            return button("split-"+n,n+unit,' data-split="'+n+'" aria-label="'+label+n+unit+'で 区切る"'+pressed(split === n));
          }).join("")+'</div>';
      }
    }
    return '<div class="mul-board" role="group" aria-label="'+(kind === "tens" ? "十の まとまり" : "点と 組の 図")+
      '"'+attributes+'>'+picture+'</div>'+controls;
  }

  function answerForm(p) {
    const expressions = ["read","swap","zero"].includes(p.kind);
    const inputs = fields(p).map(([label],i) => '<label for="mul-value-'+i+'"><span>'+label+'</span>'+
      '<input id="mul-value-'+i+'" data-value="'+i+'" type="text" inputmode="numeric" maxlength="12" autocomplete="off"></label>');
    const symbols = expressions ? ['<span aria-hidden="true">×</span>','<span aria-hidden="true">＝</span>'] : [];
    const parts = !stage.solo && ["rows","cols"].includes(p.kind) ?
      '<p class="mul-parts">'+(p.kind === "rows" ? "上 "+p.a+" × "+p.cut+"、下 "+p.a+" × "+(p.b-p.cut) :
        "左 "+p.cut+" × "+p.b+"、右 "+(p.a-p.cut)+" × "+p.b)+'</p>' : "";
    return '<form class="carry-answer">'+parts+'<div class="mul-fields'+(expressions ? " mul-expression" : "")+'">'+
      inputs.map((field,i) => (symbols[i-1] || "")+field).join("")+'</div>'+
      button("keys",state.keys ? "数字ボタンを とじる" : "数字ボタン",' aria-expanded="'+state.keys+'"')+
      (state.keys ? '<div class="carry-keys" role="group" aria-label="数字ボタン">'+
        [7,8,9,4,5,6,1,2,3,0].map(n => button("key-"+n,n,' data-key="'+n+'"')).join("")+button("erase","けす")+'</div>' : "")+
      '<button class="primary" type="submit" id="mul-check">たしかめる</button></form>';
  }

  function help(p) {
    if (!state.open) return "";
    const explanation = state.hint === 1 && state.issue ? state.issue : hints[p.kind][state.hint-1];
    return '<div class="carry-help" id="mul-help" tabindex="-1"><p>'+explanation+'</p>'+
      (state.hint < 4 ? button("more",state.hint === 3 ? "別の 例" : "次の ヒント") : "")+'</div>';
  }

  function render(focus) {
    const p = row(), heading = instruction();
    let body;
    if (!p) {
      const independent = state.results.filter(level => level === 0).length;
      body = '<h3 id="mul-prompt" tabindex="-1">'+heading+'</h3><p>自分で できた 問題 '+independent+" / "+
        state.results.length+'</p><p>ヒントや やりなおし '+(state.results.length-independent)+'</p>'+
        button("restart","はじめから");
    } else {
      const current = mode(), done = current === "done";
      body = '<small class="carry-progress">'+(state.results.length+1)+' / '+stage.rows.length+' 問</small>'+
        '<p>'+p.prompt+'</p><h3 class="carry-prompt" id="mul-prompt" tabindex="-1">'+heading+'</h3>'+
        (!stage.solo ? board(p) : "")+
        (done ? '<p class="mul-result">'+expressionFor(p)+'</p>'+
          button("next",state.results.length+1 === stage.rows.length ? "記録を 見る" : "次の 問題","","primary") :
          current === "board" ? button("check","たしかめる","","primary") : answerForm(p))+
        '<p id="mul-status" class="carry-status" role="status">'+state.issue+'</p>'+
        (!done && !stage.solo ? button("hint",state.open ? "ヒントを とじる" : "ヒント",' aria-expanded="'+state.open+'"')+
          help(p) : "");
    }
    panel.innerHTML = '<a class="back-link" href="#multiply">れんしゅうを えらぶ</a>'+
      '<h2 id="stage-title" tabindex="-1">'+stage.title+'</h2>'+body;
    panel.querySelectorAll("[data-value]").forEach(input => { input.value = state.values[Number(input.dataset.value)] || ""; });
    if (state.open && state.hint === 3) {
      const guide = panel.querySelector(mode() === "answer" ? ".mul-fields" :
        ".mul-controls, .mul-splits, #mul-change, [data-mark], .mul-place");
      guide?.setAttribute("data-guide","");
    }
    if (focus) {
      const target = panel.querySelector("#"+focus) || panel.querySelector("#mul-prompt");
      target?.focus({preventScroll:true});
      if (focus !== "stage-title") target?.scrollIntoView({block:"nearest"});
    }
  }

  function feedback(message, blank = false) {
    state.issue = message;
    if (!blank) state.level = Math.max(1,state.level);
    status().textContent = message;
    if (state.open && state.hint === 1) panel.querySelector("#mul-help p").textContent = message;
    save();
    say(message);
  }

  function check() {
    const p = row(), current = mode();
    if (!p || current === "done") return;
    if (current === "board") {
      const issue = boardFeedback(p,state.model);
      if (issue) return feedback(issue);
      state.mode = "answer";
    } else {
      const inputs = [...panel.querySelectorAll("[data-value]")];
      state.values = inputs.map(input => input.value);
      const issue = numberFeedback(p,state.values);
      if (p.kind === "zero") {
        const checks = (state.zeroChecks ??= []);
        const record = checks[state.results.length] ??= {errors:[], accepted:false};
        if (issue) record.errors.push(issue.code);
        else record.accepted = true;
      }
      if (issue) {
        inputs.forEach((input,i) => {
          if (i === issue.index) input.setAttribute("aria-invalid","true");
          else input.removeAttribute("aria-invalid");
        });
        return feedback(stage.solo && !issue.blank ? "数字と 式を もう一度 たしかめよう。" : issue.message,issue.blank);
      }
      state.mode = "done";
    }
    state.hint = 0;
    state.open = false;
    state.issue = "";
    save();
    render("mul-prompt");
    say(spoken());
  }

  let fieldIndex = 0;
  function edit(input) {
    state.values[Number(input.dataset.value)] = input.value;
    input.removeAttribute("aria-invalid");
    save();
  }
  function keypad(control) {
    const input = panel.querySelector("#mul-value-"+fieldIndex) || panel.querySelector("[data-value]");
    if (!input) return;
    const {selectionStart,selectionEnd} = input;
    const insert = control.dataset.key ?? "";
    const start = !insert && selectionStart === selectionEnd ? Math.max(0,selectionStart-1) : selectionStart;
    const next = input.value.slice(0,start)+insert+input.value.slice(selectionEnd);
    if (next.length > input.maxLength) return;
    input.value = next;
    input.setSelectionRange(start+insert.length,start+insert.length);
    edit(input);
  }

  function act(event) {
    const control = event.target.closest("button[id^='mul-']");
    if (!control || control.getAttribute("aria-disabled") === "true") return;
    const action = control.id.slice(4), {adjust,change,mark,split,key,digit} = control.dataset;
    if (key !== undefined || action === "erase") return keypad(control);
    if (action === "check") {
      if (control.type !== "submit") check();
      return;
    }
    let focus = control.id;
    if (adjust) state.model[adjust] += Number(change);
    else if (mark !== undefined) state.model.mark = state.model.mark === Number(mark) ? null : Number(mark);
    else if (split !== undefined) state.model.split = state.model.split === Number(split) ? null : Number(split);
    else if (digit !== undefined) {
      if ((digit === "one" && !state.model.ten && !state.model.one) ||
          (digit === "ten" && state.model.one && state.model.ten)) {
        return feedback(digit === "one" ? "まず 十の 位の 数字を うつし、十の 位を 空けよう。" :
          "一の 位から 来た 数字を 先に もどそう。");
      }
      state.model[digit] = !state.model[digit];
    } else if (action === "change") state.model.changed = !state.model.changed;
    else if (action === "keys") state.keys = !state.keys;
    else if (action === "hint") {
      state.open = !state.open;
      state.hint = Math.max(1,state.hint);
      state.level = Math.max(state.level,state.hint);
      if (state.open) focus = "mul-help";
    } else if (action === "more") {
      state.hint = Math.min(4,state.hint+1);
      state.level = Math.max(state.level,state.hint);
      focus = "mul-help";
    } else if (action === "next" || action === "restart") {
      if (action === "next" && mode() !== "done") return;
      const zeroChecks = state.zeroChecks;
      state = fresh(action === "next" ? [...state.results,state.level] : [],state.keys);
      if (action === "next" && zeroChecks) state.zeroChecks = zeroChecks;
      fieldIndex = 0;
      focus = "mul-prompt";
    } else return;
    if (adjust || mark !== undefined || split !== undefined || digit !== undefined || action === "change") state.issue = "";
    save();
    render(focus);
    if (action === "next" || action === "restart") say(spoken());
  }

  function route(app, requested, speak, shouldFocus) {
    say = speak;
    const saved = load();
    app.innerHTML = '<section class="lesson-panel carry-lesson multiply-lesson" aria-label="'+title+'"></section>';
    panel = app.firstElementChild;
    stage = null;
    if (!Number.isInteger(requested) || !stages[requested]) {
      panel.innerHTML = '<a class="back-link" href="#home">もくじへ</a><h2 id="stage-title" tabindex="-1">'+title+'</h2>'+
        '<ul class="group-menu">'+stages.map((entry,i) => '<li><a href="#multiply/'+(i+1)+'">'+entry.title+
          '</a> <small>'+(saved[i]?.results.length || 0)+' / '+entry.rows.length+' 問</small></li>').join("")+'</ul>'+
        '<details><summary>おさらい</summary><p><a href="#kuku">2年生の かけ算九九</a></p></details>';
      if (shouldFocus) panel.querySelector("#stage-title").focus({preventScroll:true});
      return null;
    }
    index = requested;
    stage = LessonRuns.order(stages[index]);
    state = saved[index] || fresh();
    fieldIndex = 0;
    panel.addEventListener("click",act);
    panel.addEventListener("focusin",event => {
      if (event.target.matches("[data-value]")) fieldIndex = Number(event.target.dataset.value);
    });
    const onInput = event => {
      if (!event.isComposing && event.target.matches("[data-value]")) edit(event.target);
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
