"use strict";

const ThreeLesson = (() => {
  const { title, stages, guidedPhases, soloPhases, sign, middle, total, checkMove } = ThreeData;
  const storage = "sansu-hitotsuzutsu-three-v1";
  const traceKeys = [0, 1, 2];
  const tasks = {
    trace: "はじめに けいさんする ところを なぞろう。",
    first: "1かいめ。カードを おして うごかそう。",
    middle: "1かいめの あと、じぶんの はこに なんまい？",
    sign: "2かいめは どちらの しるし？",
    second: "2かいめ。カードを おして うごかそう。",
    total: "さいごに、じぶんの はこに なんまい？",
  };
  const feedback = {
    trace: "はじめの かずから、1かいめの かずまで しるしを つけよう。",
    direction: "うごかす むきを みなおそう。カードを おしなおすと もどるよ。",
    short: "うごかす まいすうを みよう。うごかした カードが まだ すくないよ。",
    extra: "うごかした カードが おおいよ。おしなおして もどそう。",
    blank: "かずを いれよう。",
    middle: "1かいめの あとで とまろう。そのときの はこの なかを かぞえよう。",
    missingSign: "＋か −を えらぼう。",
    sign: "2かいめの できごとを みよう。はこの カードは ふえる？ へる？",
    same: "それは とちゅうの かず。そこから もういちど かずが かわるよ。",
    total: "とちゅうの かずから、2かいめに かわる ぶんを かぞえよう。",
  };
  const hints = {
    trace: ["しきの ひだりから ゆびを うごかそう。", "1かいめの けいさんには、かずが ふたつ いるよ。", "てんせんの かずから となりへ なぞろう。おしても しるしが つくよ。"],
    move: ["いまの できごとを みよう。", "もらうと じぶんの はこへ。わたすと となりの はこへ。", "てんせんの カードに ちゅうもく。1まい うごかして、まいすうを たしかめよう。"],
    middle: ["しきの ひだりの ふたつの かずを みよう。", "1かいめの うごきが おわった ときの かずを かくよ。", "はじめの かずから、1かいめの ぶんだけ かぞえよう。"],
    sign: ["2かいめの ことばを さがそう。", "はこに はいると ＋。はこから でると −。", "さいごの かずの すぐ まえの しるしに ゆびを おこう。"],
    total: ["とちゅうの かずを ゆびで さそう。", "そこから 2かいめの まいすうだけ ふやすか へらすよ。", "とちゅうの かずから、まず 1つ めを かぞえよう。"],
  };

  let panel, index, state, speak;
  const stage = () => stages[index];
  const row = () => stage().rows[state.outcomes.length];
  const phase = () => (stage().guided ? guidedPhases : soloPhases)[state.phaseIndex];
  const range = n => Array.from({ length: n }, (_, i) => i);
  const isSecond = kind => ["sign", "second", "total"].includes(kind);
  const button = (id, text, css = "quiet-button", attrs = "") =>
    '<button type="button" id="three-'+id+'" class="'+css+'" '+attrs+'>'+text+'</button>';
  const pressed = on => ' aria-pressed="'+on+'"';
  const guide = on => on ? " data-guide" : "";
  const label = text => ' aria-label="'+text+'"';
  const firstModel = () => stage().guided && !state.outcomes.length && phase() === "trace";
  function prompt() {
    if (!row()) return "この れんしゅうは おわったよ。";
    const kind = phase();
    if (!stage().guided && kind === "middle") return "はじめの けいさんで いくつ？";
    if (!stage().guided && kind === "total") return "さいごの こたえは いくつ？";
    if (kind === "first" || kind === "second") {
      const box = row()[kind] > 0 ? "となりの はこ" : "じぶんの はこ";
      return (kind === "first" ? "1" : "2")+"かいめ。"+box+"の カードを おそう。";
    }
    return tasks[kind] || "さいごの かずが わかったね。";
  }

  function fresh(outcomes = []) {
    const q = stage().rows[outcomes.length];
    const home = range(q?.start ?? 0);
    return { outcomes, phaseIndex: 0, home, baseline: home, traces: [], levels: [], value: "", signChoice: "",
      level: 0, open: false, issue: "", keypad: false };
  }

  function load() {
    try { return JSON.parse(LessonRuns.storage.getItem(storage)) || {}; } catch { return {}; }
  }

  function save() {
    const all = load();
    all[index] = state;
    try { LessonRuns.storage.setItem(storage, JSON.stringify(all)); } catch {}
  }

  function spoken() {
    if (index === undefined) return title;
    const q = row();
    if (!q) return prompt();
    const amount = d => Math.abs(d)+"まい "+(d > 0 ? "もらう。" : "わたす。");
    if (!stage().guided && phase() !== "sign") return q.start+(q.first > 0 ? " たす " : " ひく ")+Math.abs(q.first)+
      (isSecond(phase()) ? (q.second > 0 ? " たす " : " ひく ")+Math.abs(q.second) : "")+"。"+prompt();
    if (phase() === "trace") return "はじめは "+q.start+"まい。"+amount(q.first)+prompt();
    if (phase() === "first") return amount(q.first)+prompt();
    if (phase() === "sign" || phase() === "second") return amount(q.second)+prompt();
    return prompt();
  }

  function expression(q, kind, partial) {
    const second = isSecond(kind) || !kind;
    const tracing = kind === "trace";
    const pieces = [q.start, sign(q.first), Math.abs(q.first), sign(q.second), Math.abs(q.second)];
    const equation = pieces.slice(0, second ? 5 : 3).map((n, i) => tracing ?
      button("trace-"+i, n, "three-trace", pressed(state.traces.includes(i))+guide(partial && i === 0)+
        label(["はじめの かず ", "1かいめの しるし ", "1かいめの かず "][i]+n)) :
      '<span'+guide(partial && ((kind === "middle" && i < 3) || (kind === "sign" && i === 3)))+'>'+
      (kind === "sign" && i === 3 ? "□" : n)+'</span>').join("");
    return '<div class="three-equation" role="group" aria-label="しき">'+equation+'</div>';
  }

  function scene(q, kind) {
    if (!kind || (!stage().guided && kind !== "sign")) return "";
    const second = isSecond(kind);
    const delta = second ? q.second : q.first;
    return '<p class="three-story">'+(second ? "2かいめ" : "1かいめ")+'。となり'+(delta > 0 ?
      'の はこから '+delta+'まい もらう。' : 'の はこへ '+Math.abs(delta)+'まい わたす。')+'</p>';
  }

  function cards(q, kind, partial) {
    const moving = kind === "first" || kind === "second";
    if (!stage().guided) return "";
    const delta = kind === "second" ? q.second : q.first;
    const deck = range(q.start + Math.max(0, q.first) + Math.max(0, q.second) + 1);
    const before = state.baseline;
    const entering = state.home.filter(id => !before.includes(id));
    const leaving = before.filter(id => !state.home.includes(id));
    const correctMoves = delta > 0 ? entering : leaving;
    const wrongMoves = delta > 0 ? leaving : entering;
    const next = correctMoves.length === Math.abs(delta) ? undefined : deck.find(id => state.home.includes(id) === (delta < 0) && before.includes(id) === (delta < 0));
    const help = wrongMoves[0] ?? (correctMoves.length > Math.abs(delta) ? correctMoves.at(-1) : next);
    const tray = (name, inside) => '<div class="three-tray" role="group"'+label(name)+'><strong>'+name+'</strong><div>'+
      deck.filter(id => state.home.includes(id) === inside).map(id => {
        const moved = before.includes(id) !== inside;
        const graphic = '<span class="three-tile" aria-hidden="true">'+(moved && moving ? "✓" : "●")+'</span>';
        return moving ? button("card-"+id, graphic, "three-card",
          label(name+"の カードを "+(inside ? "となりに わたす" : "じぶんの はこに いれる"))+
          guide(partial && id === help)) : '<span role="img" aria-label="カード">'+graphic+'</span>';
      }).join("")+'</div></div>';
    return '<div class="three-board">'+tray("じぶんの はこ", true)+tray("となりの はこ", false)+'</div>'+
      (moving ? '<p class="three-moved" aria-live="polite">いれた '+state.home.filter(id => !before.includes(id)).length+
        'まい ・ だした '+before.filter(id => !state.home.includes(id)).length+'まい</p>' : "");
  }

  function answerField(kind) {
    if (kind === "sign") return '<div class="three-options" role="group" aria-label="2かいめの しるし">'+
      button("plus", "＋", "option", pressed(state.signChoice === "＋")+label("＋ たす"))+
      button("minus", "−", "option", pressed(state.signChoice === "−")+label("− ひく"))+'</div>';
    if (!["middle", "total"].includes(kind)) return "";
    return '<div class="three-options"><label>'+ (kind === "middle" ? "とちゅう" : "さいご")+
      '<input id="three-value" type="text" inputmode="numeric" autocomplete="off" maxlength="2" value="'+state.value+'"></label>'+
      button("keypad", "すうじの ボタン", "quiet-button", 'aria-controls="three-keys" aria-expanded="'+state.keypad+'"')+'</div>'+
      '<div id="three-keys"'+(state.keypad ? "" : " hidden")+'>'+[1,2,3,4,5,6,7,8,9,0].map(n => button("digit-"+n,n)).join("")+
      button("erase", "けす")+'</div>';
  }

  function hintsFor(kind) {
    if (state.level === 4) return '<p>べつの れい。2まい から 1まい もらうと、3まい。'+
      'その 3まいから 1まい わたすと、2まい。</p><p>2 ＋ 1 → 3。 3 − 1 → 2。</p>';
    const group = kind === "first" || kind === "second" ? hints.move : hints[kind];
    const sample = !stage().guided && kind !== "sign" && state.level === 3 ?
      '<p>はじめの かずや とちゅうの かずを、かみに ○で かいて みよう。'+
      'へる ときは ○を けして、ふえる ときは ○を たそう。</p>' : "";
    return (state.issue && state.level === 1 ? "" : '<p>'+group[state.level-1]+'</p>')+sample+
      button("more", state.level === 3 ? "べつの れい" : "つぎの ヒント");
  }

  function moveModel() {
    const q = [{start:2,first:1,second:1},{start:5,first:-1,second:-2},{start:4,first:-1,second:2}][index];
    const frames = [q.start,middle(q),total(q)];
    const shift = delta => sign(delta)+Math.abs(delta);
    return '<figure class="three-starter"><figcaption>みほん。1かいめの あとの かずを、2かいめの はじめに つかう。</figcaption>'+
      '<div class="three-starter-frames">'+frames.map((n,i)=>
        (i ? '<span aria-label="'+(i===1 ? "1かいめ " : "2かいめ ")+shift(i===1 ? q.first : q.second)+'">'+shift(i===1 ? q.first : q.second)+' →</span>' : '')+
        '<span class="three-starter-pile" aria-label="'+["はじめ ","とちゅう ","さいご "][i]+n+'まい"><span aria-hidden="true">'+
        '●'.repeat(n)+'</span><b aria-hidden="true">'+n+'まい</b></span>').join("")+'</div></figure>';
  }

  function render(focusId) {
    const q = row();
    const kind = phase();
    const partial = state.open && state.level === 3;
    const checks = state.outcomes.flat();
    const independent = state.outcomes.filter(levels => levels.every(level => !level)).length;
    const confirmed = q && (isSecond(kind) || !kind);
    panel.innerHTML = '<a class="back-link" href="#three">れんしゅうを えらぶ</a><h2 id="stage-title" tabindex="-1">'+stage().title+'</h2>'+
      (q ? '<p>'+(state.outcomes.length+1)+' / '+stage().rows.length+'もん</p>' : "")+
      '<h3 id="three-prompt" tabindex="-1">'+prompt()+'</h3>'+
      (q ? (firstModel() && !state.open ? moveModel() : "")+scene(q, kind)+expression(q, kind, partial)+
        (kind === "trace" ? '<p>なぞるか、ひとつずつ おそう。</p>' : "")+
        (confirmed ? '<p class="three-middle">とちゅう <strong>'+middle(q)+'</strong>まい</p>' : "")+
        cards(q, kind, partial)+answerField(kind)+
        '<p id="three-feedback" role="status" tabindex="-1">'+(feedback[state.issue] || "")+'</p>'+
        (kind ? '<div class="three-actions">'+button("check", "たしかめる", "primary")+
          button("hint", state.open ? "ヒントを とじる" : "ヒント", "quiet-button",
            'aria-expanded="'+state.open+'" aria-controls="three-help"')+
          (["first", "second", "trace"].includes(kind) ? button("undo", kind === "trace" ? "しるしを けす" : "うごかす まえに もどす") : "")+
          '</div><aside id="three-help" tabindex="-1"'+(state.open ? '>'+hintsFor(kind) : ' hidden>')+'</aside>' :
          '<p>さいごは <strong>'+total(q)+'</strong>まい。</p>'+button("next", "つぎへ", "primary")) :
        '<p>じぶんで '+independent+'もん ／ てだすけあり '+(state.outcomes.length-independent)+'もん</p>'+
        '<p>じぶんで '+checks.filter(level => !level).length+'かい ／ てだすけあり '+checks.filter(Boolean).length+'かい</p>'+
        (stages[index+1] ? '<a href="#three/'+(index+2)+'">つぎの れんしゅうへ</a>' : ""));
    if (focusId) panel.querySelector("#"+focusId)?.focus({ preventScroll: focusId === "stage-title" || focusId.startsWith("three-card-") });
  }

  function issue(q, kind) {
    if (kind === "trace") return traceKeys.every(i => state.traces.includes(i)) ? "" : "trace";
    if (kind === "first" || kind === "second") return checkMove(q[kind], state.baseline, state.home);
    if (kind === "sign") return !state.signChoice ? "missingSign" : state.signChoice === sign(q.second) ? "" : "sign";
    if (state.value === "") return "blank";
    const value = Number(state.value);
    if (kind === "middle") return value === middle(q) ? "" : "middle";
    return value === total(q) ? "" : value === middle(q) ? "same" : "total";
  }

  function check() {
    const kind = phase();
    state.issue = issue(row(), kind);
    if (state.issue) {
      if (state.issue !== "blank" && state.issue !== "missingSign") {
        state.level = Math.max(1, state.level);
        state.open = true;
      }
      speak(feedback[state.issue]);
      return "three-feedback";
    }
    state.levels.push(firstModel() ? Math.max(1,state.level) : state.level);
    if (kind === "first") state.baseline = state.home;
    Object.assign(state, { phaseIndex: state.phaseIndex+1, level: 0, open: false, value: "" });
    speak(spoken());
    return "three-prompt";
  }

  function toggle(list, id) {
    return list.includes(id) ? list.filter(i => i !== id) : [...list, id];
  }

  function click(event) {
    const control = event.target.closest('button[id^="three-"]');
    if (!control || (swept && event.detail > 0 && control.id.startsWith("three-trace-"))) return;
    const [action, value] = control.id.slice(6).split("-");
    let focus = control.id;
    switch (action) {
      case "card": state.home = toggle(state.home, Number(value)); state.issue = ""; break;
      case "trace": state.traces = toggle(state.traces, Number(value)); state.issue = ""; break;
      case "undo": state.home = state.baseline; state.traces = []; state.issue = ""; break;
      case "plus":
      case "minus": state.signChoice = action === "plus" ? "＋" : "−"; state.issue = ""; break;
      case "keypad": state.keypad = !state.keypad; break;
      case "digit": state.value = (state.value+value).slice(0, 2); state.issue = ""; break;
      case "erase": state.value = state.value.slice(0, -1); state.issue = ""; break;
      case "check": focus = check(); break;
      case "hint": state.open = !state.open; state.level = Math.max(1, state.level); break;
      case "more": state.level = Math.min(4, state.level+1); focus = "three-help"; break;
      case "next": {
        const keypad = state.keypad;
        state = fresh([...state.outcomes, state.levels]);
        state.keypad = keypad;
        focus = "three-prompt";
        speak(spoken());
        break;
      }
    }
    save();
    render(focus);
  }

  let stroke, swept;
  function trace(event) {
    if (event.type === "pointerdown") {
      swept = false;
      const start = event.target.closest(".three-trace");
      if (start && event.isPrimary && event.button === 0) {
        stroke = { first: Number(start.id.at(-1)), pointer: event.pointerId };
      }
      return;
    }
    if (!stroke || event.pointerId !== stroke.pointer) return;
    if (event.type !== "pointermove") {
      stroke = null;
      if (swept) save();
      return;
    }
    const cell = document.elementFromPoint(event.clientX, event.clientY)?.closest(".three-trace");
    if (!cell || !panel.contains(cell)) return;
    const end = Number(cell.id.at(-1));
    if (end === stroke.first && !swept) return;
    swept = true;
    for (const i of traceKeys.filter(i => i >= Math.min(stroke.first,end) && i <= Math.max(stroke.first,end))) {
      if (!state.traces.includes(i)) state.traces.push(i);
      panel.querySelector("#three-trace-"+i).setAttribute("aria-pressed", "true");
    }
    state.issue = "";
    panel.querySelector("#three-feedback").textContent = "";
  }

  function route(app, stageIndex, say, shouldFocus) {
    index = stageIndex;
    speak = say;
    stroke = null;
    swept = false;
    app.innerHTML = '<section class="lesson-panel three-lesson" aria-label="'+title+'"></section>';
    panel = app.firstElementChild;
    const prior = load();
    if (index === undefined) {
      panel.innerHTML = '<a class="back-link" href="#home">もくじへ</a><h2 id="stage-title" tabindex="-1">'+title+'</h2>'+
        '<ul class="group-menu">'+stages.map(({ title, rows }, i) => '<li><a href="#three/'+(i+1)+'">'+title+'</a> <small>'+
          (prior[i]?.outcomes.length || 0)+' / '+rows.length+'もん</small></li>').join("")+'</ul>';
      if (shouldFocus) panel.querySelector("#stage-title").focus({ preventScroll: true });
      return null;
    }
    index = Math.max(0, Math.min(stages.length-1, index));
    state = prior[index] || fresh();
    panel.addEventListener("click", click);
    for (const type of ["pointerdown", "pointermove", "pointerup", "pointercancel", "pointerleave"]) panel.addEventListener(type, trace);
    const input = event => {
      if (event.target.id !== "three-value" || event.isComposing) return;
      event.target.value = event.target.value.normalize("NFKC").replace(/[^0-9]/g, "").slice(0, 2);
      state.value = event.target.value;
      state.issue = "";
      panel.querySelector("#three-feedback").textContent = "";
      save();
    };
    panel.addEventListener("input", input);
    panel.addEventListener("compositionend", input);
    panel.addEventListener("keydown", event => {
      if (event.key !== "Enter" || event.isComposing || event.target.id !== "three-value") return;
      event.preventDefault();
      panel.querySelector("#three-check").click();
    });
    render(shouldFocus ? "stage-title" : "");
    if (shouldFocus) speak(spoken());
    return index;
  }

  return { route, spoken };
})();
