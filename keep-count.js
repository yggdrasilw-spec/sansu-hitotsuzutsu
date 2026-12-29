
"use strict";

const KeepCountData = (() => {
  const title = "ならべかたと かず";
  const topic = "tb-m-conservation";
  const relations = ["へった", "おなじ", "ふえた"];
  const stages = [
    {title:"いしを うごかして くらべる", topics:[topic], rows:[[5,0,0],[3,1,1],[10,-1,2]]},
    {title:"かずの かわりかたを じぶんで みる", topics:[topic], solo:true, rows:[[10,1,2],[5,-1,1],[3,0,0]]},
  ];
  const patterns = [
    [0,6,2,8,4,10,1,11,9,3,5],
    [1,8,3,6,4,10,11,0,9,2,5],
    [2,9,0,11,4,7,6,3,10,1,5],
  ];
  const example = [2,0,2];
  const slotFor = (row,i) => patterns[row[2]][i];
  const removed = row => row[1]===-1 ? Math.floor(row[0]/2) : -1;
  const extraSlot = row => patterns[row[2]][row[0]];
  const answer = row => relations[row[1]+1];
  return {title, stages, relations, example, slotFor, removed, extraSlot, answer};
})();
if (typeof module !== "undefined") module.exports = KeepCountData;

const KeepCountLesson = (() => {
  const {title,stages,relations,example,slotFor,removed,extraSlot,answer} = KeepCountData;
  const key = "sansu-hitotsuzutsu-keep-count-v1";
  let panel, index, state, speak;
  const read = () => {
    try { return JSON.parse(LessonRuns.storage.getItem(key)) || {}; }
    catch { return {}; }
  };
  const save = () => {
    try { LessonRuns.storage.setItem(key,JSON.stringify({...read(),[index]:state})); } catch {}
  };
  const fresh = (results = [], model = false) => ({
    results, model, version:2, moved:[], shown:false, pick:"", wrong:false, helped:false, hint:false, done:false,
  });
  const stage = () => stages[index];
  const row = () => state.model ? example : stage()?.rows[state.results.length];
  const instruction = () => {
    const item = row();
    if (!item) return "れんしゅう おしまい。";
    if (state.done) return "できたね。";
    if (state.model && state.shown) return "いしの 場所だけ 変わったね。かずは おなじ。";
    if (state.shown) return "はじめと くらべて、いしの かずは どうなった？";
    if (state.moved.length === item[0]) return "ぜんぶ うつしたね。つぎの ようすを 見よう。";
    return "うえの いしを おして、ひとつずつ したへ うつそう。";
  };
  const spoken = () => index===undefined ? title : instruction();
  const button = (action,label,attrs="",cls="quiet-button") =>
    '<button type="button" id="keep-'+action+'" class="'+cls+'"'+attrs+'>'+label+'</button>';
  const stone = '<span class="keep-stone" aria-hidden="true"></span>';
  const empty = '<span class="keep-empty" aria-hidden="true"></span>';
  const ghost = '<span class="keep-ghost" aria-hidden="true"></span>';
  const instructionId = "keep-prompt";

  function boards(item) {
    const [count,change] = item;
    const moved = new Set(state.moved);
    const origin = Array.from({length:count},(_,i) => {
      if (state.shown) return stone;
      if (moved.has(i)) return state.model || state.hint ? ghost : empty;
      return button("move-"+i,stone,' aria-label="'+(i+1)+'ばんの いしを うつす"', "keep-move");
    }).join("");
    const final = Array.from({length:12},()=>empty);
    for (const i of moved) {
      if (state.shown && i===removed(item)) continue;
      final[slotFor(item,i)] = stone;
    }
    if (state.shown && change===1) final[extraSlot(item)] = stone;
    const finalName = state.shown ? "その あと" : "うつす ところ";
    const label = state.shown ? "はじめの いし" : "うごかす いし";
    const images = (cells, amount) => '<div role="img" aria-label="いしが '+amount+'こ">'+cells+'</div>';
    const displayed = state.shown ? count+change : moved.size;
    return '<div class="keep-board"><p>はじめ</p><div class="keep-origin" role="group" aria-label="'+label+'">'+
      (state.shown ? images(origin,count) : origin)+'</div></div>'+
      '<div class="keep-board"><p>'+finalName+'</p><div class="keep-field">'+images(final.join(""),displayed)+'</div></div>';
  }

  function controls(item) {
    if (state.done) return button("next","つぎへ","","primary");
    if (state.model && state.shown) return button("begin","れんしゅうへ","","primary");
    if (!state.shown) {
      return '<div class="keep-actions">'+
        button("show","つぎの ようすを 見る",state.moved.length===item[0] ? "" : " disabled","primary")+
        button("undo","ひとつ もどす",state.moved.length ? "" : " disabled")+'</div>';
    }
    return '<div class="keep-actions" role="group" aria-label="かずの かわりかた">'+relations.map((label,i)=>
        button("pick-"+i,label,' aria-pressed="'+(state.pick===label)+'"')).join("")+'</div>'+
      button("check","たしかめる",state.pick ? "" : " disabled","primary");
  }

  function render(focus) {
    const lesson = stage();
    const item = row();
    const hintText = state.hint ? '<p id="keep-help" class="carry-help" tabindex="-1">'+
      (state.shown ? "うえと した。いしを ひとつずつ くみに して、あまりが あるか たしかめよう。" :
        "いしを おすと、したへ うつるよ。うえの 場所と したの いしを くらべよう。")+'</p>' : "";
    const hint = !lesson.solo && !state.model && !state.done && item ?
      button("hint",state.hint ? "ヒントを とじる" : "ヒント",' aria-expanded="'+state.hint+'"')+hintText : "";
    const status = state.wrong ? (lesson.solo ? "もう いちど くらべよう。" : "いしの かずを、はじめと くらべよう。") : "";
    panel.innerHTML = '<a class="back-link" href="#keep-count">れんしゅうを えらぶ</a>'+
      '<h2 id="stage-title" tabindex="-1">'+lesson.title+'</h2>'+
      (item ? '<small>'+(state.model ? "べつの みほん" : (state.results.length+1)+" / "+lesson.rows.length+"もん")+'</small>' : "")+
      '<h3 id="'+instructionId+'" tabindex="-1">'+spoken()+'</h3>'+
      (item ? boards(item)+controls(item)+hint+'<p class="carry-status" role="status">'+status+'</p>' :
        '<p>さいしょから じぶんで できた '+state.results.filter(Boolean).length+' / '+lesson.rows.length+'もん</p>'+
        (!lesson.solo ? '<a class="primary" href="#keep-count/2">じぶんで たしかめる</a> ' : "")+
        button("restart","はじめから"));
    if (focus) (panel.querySelector("#"+focus) || panel.querySelector("#"+instructionId)).focus();
  }

  function click(event) {
    const control = event.target.closest("button[id^=keep-]");
    if (!control || control.disabled) return;
    const action = control.id.slice(5);
    let focus = control.id;
    if (action.startsWith("move-")) {
      const i = Number(action.slice(5));
      if (state.moved.includes(i) || state.shown) return;
      state.moved.push(i);
      const available = Array.from({length:row()[0]},(_,n)=>n).filter(n=>!state.moved.includes(n));
      focus = available.length ? "keep-move-"+(available.find(n=>n>i)??available[0]) : "keep-show";
    } else if (action.startsWith("pick-")) {
      state.pick = relations[Number(action.slice(5))];
      state.wrong = false;
    } else switch (action) {
      case "undo": focus = "keep-move-"+state.moved.pop(); break;
      case "show": state.shown = true; focus = instructionId; speak(spoken()); break;
      case "begin": state = fresh(); focus = instructionId; speak(spoken()); break;
      case "hint":
        state.helped = true;
        state.hint = !state.hint;
        if (state.hint) focus = "keep-help";
        break;
      case "check":
        state.done = state.pick===answer(row());
        state.wrong = !state.done;
        state.helped ||= state.wrong;
        if (state.done) {
          state.hint = false;
          focus = "keep-next";
        }
        speak(state.done ? spoken() : stage().solo ? "もう いちど くらべよう。" : "いしの かずを、はじめと くらべよう。");
        break;
      case "next": state = fresh([...state.results,!state.helped]); focus = instructionId; speak(spoken()); break;
      case "restart": state = fresh(); focus = instructionId; speak(spoken()); break;
      default: return;
    }
    save();
    render(focus);
  }

  function route(app, requested, say, shouldFocus) {
    speak = say;
    index = requested===undefined ? undefined : Math.max(0,Math.min(requested,stages.length-1));
    const saved = read();
    app.innerHTML = '<section class="lesson-panel keep-lesson" aria-label="'+title+'"></section>';
    panel = app.firstElementChild;
    if (index===undefined) {
      panel.innerHTML = '<a class="back-link" href="#home">もくじへ</a><h2 id="stage-title" tabindex="-1">'+title+'</h2>'+
        '<ul class="group-menu">'+stages.map((s,i) => '<li><a href="#keep-count/'+(i+1)+'">'+s.title+'</a> <small>'+
          (saved[i]?.results.length || 0)+' / '+s.rows.length+'もん</small></li>').join("")+'</ul>';
      if (shouldFocus) panel.querySelector("#stage-title").focus({preventScroll:true});
      return null;
    }
    const previous = saved[index];
    // A replaced set must not inherit placements or choices from different stones.
    state = !previous ? fresh([],!stage().solo) : previous.version===2 ? previous :
      fresh(previous.done ? [...previous.results,!previous.helped] : previous.results,previous.model);
    panel.addEventListener("click",click);
    render(shouldFocus ? "stage-title" : "");
    if (shouldFocus) speak(spoken());
    return index;
  }

  return {route, spoken};
})();
