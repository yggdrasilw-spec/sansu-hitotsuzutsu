"use strict";

const LengthLesson = (() => {
  const { title, stages, example, phases, issue } = LengthData;
  const storage = "sansu-hitotsuzutsu-length-v1";
  const names = ["あ","い"];
  const feedback = {
    copy: "あの ながさを、いの そばへ うつそう。",
    left: "ひだりの はしを みよう。まだ ずれているよ。",
    ends: "ふたつの はしが ならぶ ところまで うごかそう。",
    gap: "こまが、まだ おびの はしまで とどいていないよ。",
    over: "こまが、おびの はしから はみでているよ。",
    equal: "そろえた はしと、もう かたほうの はしを みよう。",
    unequal: "はしが ずれている ところが あるか みよう。",
    length: "はしから はしまでを みよう。ふとさは くらべないよ。",
    count: "おなじ こまを、いくつ つかったか くらべよう。",
    blank: "あ・い・おなじ から えらぼう。",
  };
  const clues = {
    align: ["どちらか かたほうの はしを みよう。", "はしを そろえると、はじまりが おなじに なるよ。", "てんせんに むけて、おびを ひとつ うごかそう。"],
    copy: ["あの ながさを うつせるよ。", "うつした おびは、もとの あと おなじ ながさだよ。", "まず『あを うつす』を おそう。"],
    measure: ["こまと おびの はしを みよう。", "おなじ おおきさの こまを、すきまなく はしまで おくよ。", "はしに とどくまで 1こずつ。はみでたら 1こ とろう。"],
    compare: ["そろえた はしの、はんたいがわを みよう。", "はしが そろっている ところから、どこまで のびているかな。", "おなじ はしから ふたつの おびを みていこう。"],
    count: ["こまの かずを みよう。", "こまの おおきさは おなじ。かずが おおいと ながいよ。", "あ と い の こまを 1こずつ かぞえよう。"],
  };
  let panel, index, state, say;
  const stage = () => stages[index];
  const row = () => stage()?.rows[state.results.length];
  const phase = () => row() && phases[row().kind][state.levels.length];
  const solo = () => index === stages.length-1;
  const leftOnly = () => index === 0;

  function fresh(q, results = []) {
    return { results, levels: [], position: q?.start ?? 0, copy: false, tiles: [0,0],
      choice: "", hint: 0, level: 0, open: false, issue: "" };
  }

  function load() {
    try { return JSON.parse(LessonRuns.storage.getItem(storage)) || {}; } catch { return {}; }
  }

  function save() {
    const all = load();
    all[index] = state;
    try { LessonRuns.storage.setItem(storage,JSON.stringify(all)); } catch {}
  }

  function spoken() {
    if (index === undefined) return title;
    if (state.intro !== undefined) return introText();
    if (!row()) return "この れんしゅうは おわったよ。";
    if (!phase()) return "できたね。";
    if (phase() === "compare") return "ながいのは どちら？ おなじ ながさも あるよ。";
    if (phase() === "align") {
      if (solo()) return "あ と い の ながさを くらべよう。";
      if (row().kind === "copy" && !state.copy) return "あの ながさを、いの そばに うつそう。";
      return leftOnly() ? "ひだりの はしを そろえよう。" : "おびの はしを そろえよう。";
    }
    const name = names[phase() === "a" ? 0 : 1];
    return name+(solo() ? "の ながさを はかろう。" : "の はしまで、こまを おこう。");
  }

  const button = (action, label, attrs = "", cls = "quiet-button") =>
    '<button id="length-'+action+'" type="button" class="'+cls+'"'+attrs+'>'+label+'</button>';
  const anchor = position => '<i class="length-guide" aria-hidden="true" style="--start:'+position+'"></i>';
  const strip = (size, position, side, thick) =>
    '<span class="length-strip" data-side="'+side+'"'+(thick ? ' data-thick' : '')+
    ' style="--start:'+position+';--size:'+size+'"></span>';

  function lane(q, side, position, label = names[side], tileCount = null, showCount = true) {
    const tiles = tileCount === null ? "" : '<div class="length-tiles" aria-hidden="true" style="--start:'+position+'">'+
      Array.from({length:tileCount}, () => '<i class="length-tile"></i>').join("")+'</div>';
    return '<div class="length-label">'+label+
      (tileCount === null || !showCount ? "" : ' <small>'+tileCount+'こ</small>')+'</div>'+
      '<div class="length-track" role="img" aria-label="'+label+'のおび。ひだりはしの ばしょ '+(position+1)+'、みぎはしの ばしょ '+(position+q.sizes[side]+1)+
      (tileCount === null ? "" : '。こま '+tileCount+'こ')+'">'+
      strip(q.sizes[side],position,side,q.thick === side)+tiles+'</div>';
  }

  function board(q) {
    if (q.kind === "measure") {
      const active = phase() === "a" ? 0 : phase() === "b" ? 1 : -1;
      return '<div class="length-board">'+q.sizes.map((_, i) =>
        lane(q,i,i ? q.start : q.fixed,names[i],active === 0 && i === 1 ? null : state.tiles[i])).join("")+'</div>';
    }
    const guide = phase() === "align" && (leftOnly() || state.open && state.hint === 3);
    if (q.kind === "direct") return '<div class="length-board">'+
      (guide ? anchor(q.fixed) : "")+lane(q,0,q.fixed)+lane(q,1,state.position)+'</div>';
    return '<div class="length-proxy"><div class="length-source"><div class="length-board">'+lane(q,0,1,"もとの あ")+'</div></div>'+
      '<div class="length-board">'+(guide && state.copy ? anchor(q.fixed) : "")+
      (state.copy ? lane(q,0,state.position,"うつした あ") : "")+lane(q,1,q.fixed)+'</div></div>';
  }

  const introExample = { sizes:[3,5], thick:0 };
  const introText = () => [
    ["い の おびを ひだりに うごかそう。","ひだりが そろうと、みぎの はしで くらべられる。"],
    ["あ の おびを うつそう。","うつした あ は、もとの あ と おなじ ながさ。"],
    ["はしから、すきまなく こまを おこう。","おびの はしまで、おなじ こまが 3こ。"],
  ][index][Number(index === 2 ? state.intro === 3 : state.intro === 1)];

  function introduction() {
    const turn = state.intro;
    const finish = turn === (index === 2 ? 3 : 1);
    let diagram;
    if (index === 0) {
      diagram = '<div class="length-board">'+anchor(2)+lane(introExample,0,2)+lane(introExample,1,turn ? 2 : 3)+'</div>';
    } else if (index === 1) {
      diagram = '<div class="length-proxy"><div class="length-source"><div class="length-board">'+
        lane(introExample,0,1,"もとの あ")+'</div></div><div class="length-board">'+
        (turn ? anchor(3)+lane(introExample,0,3,"うつした あ") : "")+lane(introExample,1,3)+'</div></div>';
    } else {
      diagram = '<div class="length-board">'+anchor(2)+lane(introExample,0,2,"おび",turn)+'</div>';
    }
    return '<small>べつの みほん</small><h3 id="length-prompt" tabindex="-1">'+spoken()+'</h3>'+diagram+
      (finish ? button("begin","れんしゅうへ","","primary") : button("model",
        ["← い を うごかす","あ を うつす","＋ こまを 1こ おく"][index]," data-guide"));
  }

  function response(q) {
    if (phase() === "align") {
      if (q.kind === "copy" && !state.copy) return button("copy","あを うつす","","primary");
      return '<div class="carry-choices" role="group" aria-label="'+(q.kind === "copy" ? "うつした あ" : "い")+
        'を うごかす">'+button("left","← ひだりへ")+button("right","みぎへ →")+'</div>';
    }
    if (phase() === "compare") {
      return '<div class="carry-choices" role="group" aria-label="ながさ">'+
        [["a","あ"],["b","い"],["same","おなじ"]].map(([value,label]) =>
          button("choice-"+value,label,' aria-pressed="'+(state.choice === value)+'"',"option")).join("")+'</div>';
    }
    return '<div class="carry-choices" role="group" aria-label="こま">'+
      button("add","＋ 1こ おく")+button("remove","− 1こ とる")+'</div>';
  }

  function hint(q) {
    if (state.hint === 4) {
      return '<p>べつの れい。</p><div class="length-board">'+
        lane(example,0,example.fixed,"み",example.sizes[0],false)+
        lane(example,1,example.fixed,"ゆ",example.sizes[1],false)+'</div>'+
        '<p>ひだりを そろえると、ゆ が さきまで のびる。こまも ゆ の ほうが おおいよ。</p>';
    }
    const kind = phase() === "align" ? q.kind === "copy" && !state.copy ? "copy" : "align" :
      phase() === "compare" ? q.kind === "measure" ? "count" : "compare" : "measure";
    return '<p>'+(state.hint === 1 && state.issue ? feedback[state.issue] : clues[kind][state.hint-1])+'</p>'+
      button("more",state.hint === 3 ? "べつの れい" : "つぎの ヒント");
  }

  function render(focus) {
    const q = row();
    const active = phase();
    const status = state.issue ? (solo() && state.issue !== "blank" ? "もういちど たしかめよう。" : feedback[state.issue]) : "";
    const independent = state.results.filter(result => result.every(level => level === 0)).length;
    panel.innerHTML = '<a class="back-link" href="#length">れんしゅうを えらぶ</a>'+
      '<h2 id="stage-title" tabindex="-1">'+stage().title+'</h2>'+
      (state.intro !== undefined ? introduction() :
      (q ? '<small class="carry-progress">'+(state.results.length+1)+' / '+stage().rows.length+'もん</small>' : "")+
      '<h3 class="carry-prompt" id="length-prompt" tabindex="-1">'+spoken()+'</h3>'+
      (q ? board(q)+(active ? response(q)+'<p class="carry-status" id="length-status" role="status" tabindex="-1">'+status+'</p>'+
        '<div class="carry-actions">'+
        (q.kind === "copy" && !state.copy ? "" : button("check","たしかめる","","primary"))+
        (solo() ? "" : button("hint",state.open ? "ヒントを とじる" : "ヒント",
          ' aria-controls="length-help" aria-expanded="'+state.open+'"'))+'</div>'+
        (state.open ? '<aside id="length-help" class="carry-help" tabindex="-1">'+hint(q)+'</aside>' :
          '<aside id="length-help" hidden></aside>') :
        button("next","つぎへ","","primary")) :
        '<p>じぶんで できた '+independent+' / '+state.results.length+'もん</p>'+
        button("restart","もういちど")));
    const target = focus && panel.querySelector("#"+focus);
    if (target) target.focus({preventScroll:focus !== "length-help"});
  }

  function check(q) {
    state.issue = issue(q,phase(),state,leftOnly());
    if (state.issue) {
      if (state.issue !== "blank") state.level = Math.max(state.level,1);
      say(solo() ? "もういちど たしかめよう。" : feedback[state.issue]);
      return "length-status";
    }
    state.levels.push(state.level);
    Object.assign(state,{ hint:0, level:0, open:false, choice:"" });
    say(spoken());
    return phase() ? "length-prompt" : "length-next";
  }

  function click(event) {
    const control = event.target.closest("button[id^=length-]");
    if (!control) return;
    const action = control.id.slice(7);
    const q = row();
    let focus = control.id;
    if (action !== "hint" && action !== "more") state.issue = "";
    switch (action) {
      case "model":
        state.intro++;
        focus = state.intro === (index === 2 ? 3 : 1) ? "length-begin" : "length-model";
        say(spoken());
        break;
      case "begin":
        delete state.intro;
        focus = "length-prompt";
        say(spoken());
        break;
      case "copy":
        state.copy = true;
        focus = "length-prompt";
        say(spoken());
        break;
      case "left":
      case "right":
        state.position = Math.max(0,Math.min(7,state.position+(action === "left" ? -1 : 1)));
        break;
      case "add":
      case "remove": {
        const side = phase() === "a" ? 0 : 1;
        state.tiles[side] = Math.max(0,Math.min(8,state.tiles[side]+(action === "add" ? 1 : -1)));
        break;
      }
      case "choice-a":
      case "choice-b":
      case "choice-same": state.choice = action.slice(7); break;
      case "check": focus = check(q); break;
      case "hint":
        state.open = !state.open;
        if (state.open) {
          state.hint = Math.max(1,state.hint);
          state.level = Math.max(state.level,state.hint);
          focus = "length-help";
        }
        break;
      case "more":
        state.hint = Math.min(4,state.hint+1);
        state.level = Math.max(state.level,state.hint);
        focus = "length-help";
        break;
      case "next": {
        const results = [...state.results,state.levels];
        state = fresh(stage().rows[results.length],results);
        focus = "length-prompt";
        say(spoken());
        break;
      }
      case "restart":
        state = fresh(stage().rows[0]);
        focus = "length-prompt";
        say(spoken());
        break;
      default: return;
    }
    save();
    render(focus);
  }

  function route(app, requested, speak, shouldFocus) {
    say = speak;
    index = undefined;
    const saved = load();
    app.innerHTML = '<section class="lesson-panel carry-lesson length-lesson" aria-label="'+title+'"></section>';
    panel = app.firstElementChild;
    if (requested === undefined) {
      panel.innerHTML = '<a class="back-link" href="#home">もくじへ</a><h2 id="stage-title" tabindex="-1">'+title+'</h2>'+
        '<ul class="group-menu">'+stages.map(({title,rows},i) =>
          '<li><a href="#length/'+(i+1)+'">'+title+'</a> <small>'+(saved[i]?.results.length || 0)+
          ' / '+rows.length+'もん</small></li>').join("")+'</ul>';
      if (shouldFocus) panel.querySelector("#stage-title").focus({preventScroll:true});
      return null;
    }
    index = Math.max(0,Math.min(stages.length-1,requested));
    state = saved[index] || fresh(stage().rows[0]);
    if (!saved[index] && !solo()) state.intro = 0;
    panel.addEventListener("click",click);
    render(shouldFocus ? "stage-title" : "");
    if (shouldFocus) say(spoken());
    return index;
  }

  return { route, spoken };
})();
