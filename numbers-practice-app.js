"use strict";

const NumbersPracticeLesson = (() => {
  const data = NumbersPracticeData;
  const written = WrittenInput.create("np-");
  const {button} = written;
  const key = "sansu-hitotsuzutsu-numbers-practice-v1";
  let host, panel, state, record, stage, index, say;

  const fresh = (results = [], retry = false) => ({
    results,retry,selected:[],bundled:[],digits:["",""],value:"",keys:false,level:0,issue:"",wrong:false,
  });
  const row = () => stage.rows[state.results.length];
  const current = () => row()[state.retry ? 2 : 0];
  const grouping = () => stage.kind === "bundle" && current()-state.bundled.length >= 10;
  const equation = () => stage.kind === "equation";
  const isGuided = () => equation() && state.results.length === 0 && !state.retry;
  const working = () => isGuided() && !state.worked;
  const hintLevel = () => state.hintLevel ?? state.level;
  const visibleHint = () => state.hintClosed || state.correct ? 0 : hintLevel();
  const resetHint = () => Object.assign(state,{hintLevel:0,hintClosed:false,open:false});
  const retryNeeded = () => !state.retry && (state.wrong || state.level || isGuided());

  function load() {
    try { return JSON.parse(LessonRuns.storage.getItem(key)) || {}; } catch { return {}; }
  }

  function save() {
    record[index] = state;
    try { LessonRuns.storage.setItem(key,JSON.stringify(record)); } catch {}
  }

  function prompt() {
    if (state.correct) return "できたね。";
    if (grouping()) return "10こを えらぼう。";
    if (stage.kind === "bundle") return "ぜんぶで なんこ？";
    if (stage.kind === "place") return "十と 一の らんに かこう。";
    return working() ? "ばらは いくつ のこる？" : "しきを さいごまで かこう。";
  }

  function pile() {
    const tokens = Array.from({length:current()},(_,i)=>i).filter(i=>!state.bundled.includes(i));
    const tip = state.selected.length > 10 ? state.selected.at(-1) : tokens.find(i=>!state.selected.includes(i));
    return (state.bundled.length ? passiveGroup(state.bundled.length/10,0) : "")+
      '<div class="early-tens-pile np-pile" role="group" aria-label="ばらの つぶ">'+tokens.map(i=>{
        const marked = state.selected.includes(i);
        return button("dot-"+i,'<i class="dot" aria-hidden="true"></i>'+(marked ? '<small aria-hidden="true">✓</small>' : ""),
          ' aria-label="'+(i+1)+'ばんめの つぶ" aria-pressed="'+marked+'"'+(visibleHint()>=3 && i===tip && state.selected.length!==10 ? " data-guide" : ""),"early-tens-token");
      }).join("")+'</div><p class="np-count" role="status">えらんだ つぶ '+state.selected.length+'こ</p>';
  }

  function example() {
    const q = row()[1];
    if (equation()) {
      const [first,taken] = q;
      const {tens,ones} = data.split(first);
      return passiveGroup(tens,ones,0,0,taken)+'<p>'+first+'こから '+taken+'こ とると '+(first-taken)+'こ。</p>'+
        '<p data-read-question>'+first+' − '+taken+' ＝ '+(first-taken)+'</p>';
    }
    const {tens,ones} = data.split(q);
    return passiveGroup(tens,ones)+(stage.kind === "place" ?
      '<p>たばが '+tens+'つ。十の くらいに '+tens+'。ばらが '+ones+'こ。一の くらいに '+ones+'。</p>' :
      '<p>10こずつ まとめると、たばが '+tens+'つ、ばらが '+ones+'こ。あわせて '+q+'こ。</p>');
  }

  const equationHints = {
    start:"はじめに あった かずを、しきの はじめに かこう。",
    symbol:"へる ときの しるしを かんがえよう。",
    taken:"しきの つぎの かずは、とった かずだよ。",
    rest:"＝の あとには、のこった かずを かこう。",
    format:"はじめの かず、とった かず、のこった かずを、しるしで つなごう。",
  };

  function help() {
    const issue = state.issue;
    if (issue === "blank") return "あいて いる らんに かこう。";
    if (issue === "digit") return stage.kind === "place" ? "0から 9の すうじを 1つ かこう。" : "すうじで かこう。";
    if (issue === "few") return "まだ 10こに ならないよ。もうすこし えらぼう。";
    if (issue === "many") return "10こより おおいよ。おしなおすと もどるよ。";
    if (!visibleHint()) return "";
    if (grouping()) return visibleHint() === 1 ? "しるしを かぞえよう。" : "10こに なるまで、ひとつずつ しるしを つけよう。";
    if (stage.kind === "place") {
      return state.field === 1 ? (visibleHint() === 1 ? "ばらを みよう。" : "ばらの かずは 一の らん。なければ 0。") :
        (visibleHint() === 1 ? "10の たばを みよう。" : "たばが いくつ あるか、十の らんに かこう。");
    }
    if (!equation()) return "たばを 10ずつ かぞえて、ばらを たそう。";
    if (working()) return "10の たばは そのまま。とった ぶんを のぞいて、ばらを かぞえよう。";
    return visibleHint()===1 ? equationHints[issue] || "はじめの かずと、とった かずを みよう。" :
      visibleHint()===2 ? "とると へるよ。へる ときは − を つかうよ。" :
      "たばは そのまま。ばらから とった かずを ひいて、のこった かずを かこう。";
  }

  function input(id,label,length) {
    return '<label for="np-digit-'+id+'"'+(visibleHint()>=3 && id===(state.field ?? 0) ? ' class="np-focus"' : "")+'>'+label+
      '<input id="np-digit-'+id+'" type="text" inputmode="numeric" maxlength="'+length+'" autocomplete="off"></label>';
  }

  function response() {
    if (grouping()) return button("bundle","10こを まとめる",'',"primary");
    if (equation() && !working()) return written.form({...state,wrong:Boolean(state.issue)},{label:"しき",expression:true,symbols:["＋","−","＝"]});
    const fields = stage.kind === "place" ?
      input(0,"十の くらい",1)+input(1,"一の くらい",1) : input(0,working() ? "のこった ばら" : "ぜんぶ",2);
    return '<form id="np-digits"><div class="early-tens-inputs'+(stage.kind==="place" ? ' np-places' : '')+'">'+fields+
      '</div><button id="np-check" class="primary" type="submit">たしかめる</button></form>';
  }

  function nextLabel() {
    return retryNeeded() ? "べつの もんだいで たしかめる" :
      state.results.length+1===stage.rows.length ? "きろくを みる" : "つぎの もんだい";
  }

  function placeTiles(tens,ones) {
    const list = (items,label) => '<div class="field" role="list" aria-label="'+label+'">'+items+'</div>';
    const bundles = '<span class="ten" role="listitem" aria-label="たば">'+
      '<i class="dot" aria-hidden="true"></i>'.repeat(10)+'</span>';
    const loose = '<i class="dot" role="listitem" aria-label="ばら"></i>';
    return '<div class="np-places"><div><span>10の たば</span>'+
      (tens ? list(bundles.repeat(tens),"10の たば") : '<p>なし</p>')+'</div><div><span>ばら</span>'+
      (ones ? list('<span class="loose" role="presentation">'+loose.repeat(ones)+'</span>',"ばら") : '<p>なし</p>')+
      '</div></div>';
  }

  function placeCountHelp(q) {
    if (stage.kind!=="place" || !state.retry) return "";
    const {tens,ones} = data.split(q);
    return button("counts",state.countsOpen ? "かずの 文を とじる" : "かずを 文で みる",
      ' aria-controls="np-count-text" aria-expanded="'+Boolean(state.countsOpen)+'"')+
      '<p id="np-count-text" role="status"'+(state.countsOpen ? ">10の たばが "+tens+"つ。ばらが "+ones+"こ。" : " hidden>")+'</p>';
  }

  function exercise() {
    const q = current();
    let visual = "";
    if (equation()) {
      const [first,taken] = q;
      const {tens,ones} = data.split(first);
      visual = '<p class="np-story">'+first+'こ あります。'+taken+'こ とりました。</p>'+
        (!state.correct && (isGuided() || visibleHint()>=3) ? passiveGroup(tens,ones,0,0,taken) : "")+
        (isGuided() && state.worked && !state.correct ? '<p class="np-instruction">のこった ばらは '+(ones-taken)+'こ。</p>' : "");
    } else if (grouping() && !state.correct) visual = pile();
    else {
      const {tens,ones} = data.split(q);
      visual = stage.kind==="place" ? placeTiles(tens,ones) : passiveGroup(tens,ones);
    }
    const success = equation() ? q[0]+" − "+q[1]+" ＝ "+(q[0]-q[1]) :
      (stage.kind==="place" ? data.split(q).tens+" と "+data.split(q).ones+" で " : "ぜんぶで ")+q+"。";
    return '<h3 id="np-prompt" tabindex="-1">'+prompt()+'</h3>'+
      (state.retry ? '<p class="np-instruction">べつの もんだい。</p>' : "")+visual+
      (state.correct ? '<p id="np-status" data-kind="success">'+success+'</p>'+button("next",nextLabel(),'',"primary") :
        response()+'<p id="np-help" class="result-slot" role="status">'+help()+'</p>'+
        button("hint",visibleHint()>=3 ? "べつの みほん" : visibleHint() ? "つぎの ヒント" : "ヒント",
          ' aria-controls="np-help" aria-expanded="'+Boolean(visibleHint())+'"')+
        (visibleHint() ? button("close","ヒントを とじる") : "")+placeCountHelp(q)+
        (state.open ? '<section class="np-example" aria-labelledby="np-example"><h4 id="np-example" tabindex="-1">べつの もんだいの みほん</h4>'+
          example()+button("return","もんだいに もどる")+'</section>' : ""));
  }

  function finish() {
    return '<div class="complete"><h3 id="np-prompt" tabindex="-1">'+stage.rows.length+'もん おわったね</h3>'+
      [['firstIndependent','はじめに じぶんで できた'],['supported','てがかりで できた'],['retryIndependent','べつの もんだいで じぶんで できた']]
        .map(([key,label])=>'<p>'+label+' '+state.results.filter(result=>result[key]).length+'もん</p>').join("")+
      '<div class="action-row">'+button("again","もう いちど")+
      '<a class="primary" href="#numbers/'+(index+2)+'">つぎの ステップ</a></div></div>';
  }

  function introduction() {
    const placing = stage.kind === "place";
    const shown = state.intro === 1;
    const caption = placing ? "たばを 十の くらいに。ばらを 一の くらいに。" :
      "10こ そろったら、ひとつの たばに しよう。";
    const board = placing ?
      '<div class="np-places"><div>十'+passiveGroup(1,0)+(shown ? '<strong>1</strong>' : '')+'</div><div>一'+
        passiveGroup(0,2)+(shown ? '<strong>2</strong>' : '')+'</div></div>' :
      '<div class="np-places"><div>'+(shown ? '10の たば' : 'まとめる 10こ')+
        passiveGroup(shown ? 1 : 0,shown ? 0 : 10)+'</div><div>のこす ばら'+passiveGroup(0,2)+'</div></div>';
    return '<div class="question np-question"><small>べつの みほん</small><h3 id="np-prompt">'+caption+'</h3>'+
      board+(shown ? '<p>10と ばらの 2こで、12。</p>'+button("begin","れんしゅうへ","","primary") :
      button("model",placing ? "くらいに かずを いれる" : "10こを たばに する"," data-guide"))+'</div>';
  }

  function render(focus) {
    if (state.intro !== undefined) {
      host.querySelector("#np-progress").textContent = "";
      panel.innerHTML = introduction();
      if (focus) panel.querySelector("#np-"+focus)?.focus();
      return;
    }
    const done = !row();
    host.querySelector("#np-progress").textContent = Math.min(state.results.length+1,stage.rows.length)+" / "+stage.rows.length;
    panel.innerHTML = done ? finish() : '<div class="question np-question">'+exercise()+'</div>';
    for (const field of panel.querySelectorAll("[id^='np-digit-']")) field.value = state.digits[Number(field.id.at(-1))];
    if (focus) panel.querySelector("#np-"+focus)?.focus();
  }

  function miss(issue, field=0) {
    state.issue = issue;
    state.field = field;
    if (issue === "blank") return;
    state.wrong = true;
    state.hintClosed = false;
    if (issue !== "digit" && hintLevel()<3) {
      state.hintLevel = hintLevel()+1;
      state.level = Math.max(state.level,state.hintLevel);
    }
  }

  function grade() {
    let issue, target;
    if (equation() && !working()) {
      issue = data.checkEquation(state.value,current());
      target = "value";
    } else {
      const expected = stage.kind==="place" ? Object.values(data.split(current())) :
        [working() ? current()[0]%10-current()[1] : current()];
      for (const [i,value] of expected.entries()) {
        issue = data.checkNumber(state.digits[i],value,stage.kind==="place" ? 1 : 2);
        if (issue) {
          miss(issue,i);
          return "digit-"+i;
        }
      }
      if (working()) {
        state.worked = true;
        resetHint();
        state.issue = "";
        return "prompt";
      }
    }
    if (issue) {
      miss(issue);
      return target;
    }
    state.correct = true;
    state.open = false;
    return "next";
  }

  function advance() {
    if (retryNeeded()) {
      state = fresh(state.results,true);
      if (stage.kind==="place") state.placeDiagram = true;
    } else {
      const result = {
        firstIndependent:!state.retry && !state.wrong && !state.level,
        supported:state.retry,
        retryIndependent:state.retry && !state.wrong && !state.level,
      };
      ((record.history ??= {})[index] ??= [])[state.results.length] ??= result;
      state = fresh([...state.results,result]);
    }
  }

  function click(event) {
    const control = event.target.closest("button[id^='np-']");
    if (!control || control.type==="submit") return;
    const [action,arg] = control.id.split("-").slice(1);
    if (control.dataset.key || action==="erase") {
      state.issue = "";
      written.insert(panel,state,control.dataset.key || "",save);
      return;
    }
    let focus = control.id.slice(3);
    if (action==="model") {
      state.intro = 1;
      focus = "begin";
    } else if (action==="begin") {
      delete state.intro;
      focus = grouping() ? "dot-0" : "digit-0";
    } else if (action==="dot") {
      const id = Number(arg);
      state.selected = state.selected.includes(id) ? state.selected.filter(i=>i!==id) : [...state.selected,id];
      state.issue = "";
    } else if (action==="bundle") {
      const issue = data.bundleStatus(state.selected.length);
      if (issue) miss(issue);
      else {
        state.bundled.push(...state.selected);
        resetHint();
        state.selected = [];
        state.issue = "";
        focus = grouping() ? "dot-"+Array.from({length:current()},(_,i)=>i).find(i=>!state.bundled.includes(i)) : "digit-0";
      }
    } else if (action==="counts" && stage.kind==="place" && state.retry && !state.correct) {
      state.countsOpen = !state.countsOpen;
      if (state.countsOpen) state.level = Math.max(1,state.level);
    } else if (action==="hint" || action==="close" || action==="return") {
      state.issue = "";
      if (action==="close" || action==="return") {
        state.open = false;
        state.hintClosed = true;
        focus = "hint";
      } else {
        if (state.hintClosed) state.hintClosed = false;
        else {
          state.hintLevel = Math.min(4,hintLevel()+1);
          state.level = Math.max(state.level,state.hintLevel);
        }
        state.open = hintLevel()===4;
        if (state.open) focus = "example";
      }
    } else if (action==="keys") state.keys = !state.keys;
    else if (action==="next" || action==="again") {
      if (action==="next") advance();
      else state = fresh();
      focus = "prompt";
    } else return;
    save();
    render(focus);
    if (focus==="prompt") say(host.querySelector("#np-prompt").textContent);
  }

  function route(element, requested, metadata, speak, focus) {
    host = element;
    index = requested;
    const unit = metadata;
    stage = data.lessons[index];
    say = speak;
    record = load();
    state = record[index] || fresh();
    if (!record[index] && (index === 0 || index === 2)) state.intro = 0;
    if (stage.kind==="place" && state.retry && !state.placeDiagram) {
      // A resumed retry from the earlier screen may already have shown both digits.
      state.placeDiagram = true;
      state.level = Math.max(1,state.level);
      save();
    }
    host.innerHTML = '<div class="unit-bar"><a class="back-link" href="#home">もくじ</a><h1>'+unit.title+'</h1></div>'+
      '<section class="lesson-panel" aria-labelledby="stage-title"><div class="lesson-header"><h2 id="stage-title">'+unit.stages[index][0]+
      '</h2><div id="np-progress" class="progress"></div></div><div id="np-content"></div></section>'+
      '<details class="steps"><summary>やる ところを えらぶ</summary><div class="step-list">'+
      unit.stages.map(([title],i)=>'<a class="step-button" href="#numbers/'+(i+1)+'"'+
        (index===i ? ' aria-current="step"' : "")+'>'+title+'</a>').join("")+'</div></details>';
    panel = host.querySelector("#np-content");
    panel.addEventListener("click",click);
    panel.addEventListener("input",event=>{
      const field = event.target;
      if (field.id==="np-value") state.value = field.value;
      else if (field.id.startsWith("np-digit-")) state.digits[Number(field.id.at(-1))] = field.value;
      else return;
      state.issue = "";
      save();
    });
    panel.addEventListener("keydown",event=>{
      if (event.key !== "Enter" || event.isComposing || event.target.id !== "np-digit-0" ||
          stage.kind !== "place" || state.digits[1]) return;
      event.preventDefault();
      panel.querySelector("#np-digit-1").focus();
    });
    panel.addEventListener("submit",event=>{
      event.preventDefault();
      if (state.correct) return;
      const focus = grade();
      save();
      render(focus);
      if (focus==="prompt") say(prompt());
    });
    render(focus ? "prompt" : null);
    if (focus) say(host.querySelector("#np-prompt").textContent);
  }

  return {route};
})();
