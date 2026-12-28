"use strict";

const LengthLesson = (() => {
  const { title, stages, example, phasesFor, issue } = LengthData;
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
    pairFirst: "はしを そろえて、おなじ ぶぶんを かくそう。",
    gapBlank: "でた こまの かずを いれよう。",
    gapCount: "かくれた ところは かぞえないよ。でた こまだけ みよう。",
  };
  const clues = {
    align: ["どちらか かたほうの はしを みよう。", "はしを そろえると、かたほうの はしが おなじ ばしょに くるよ。", "てんせんに むけて、おびを ひとつ うごかそう。"],
    copy: ["あの ながさを うつせるよ。", "うつした おびは、もとの あと おなじ ながさだよ。", "まず『あを うつす』を おそう。"],
    measure: ["こまと おびの はしを みよう。", "おなじ おおきさの こまを、すきまなく はしまで おくよ。", "はしに とどくまで 1こずつ。はみでたら 1こ とろう。"],
    compare: ["そろえた はしの、はんたいがわを みよう。", "はしが そろっている ところから、どこまで のびているかな。", "おなじ はしから ふたつの おびを みていこう。"],
    count: ["こまの かずを みよう。", "こまの おおきさは おなじ。かずが おおいと ながいよ。", "あ と い の こまを 1こずつ かぞえよう。"],
  };
  let panel, index, state, say, drag;
  const stage = () => stages[index];
  const row = () => stage()?.rows[state.results.length];
  const phase = () => row() && phasesFor(row())[state.levels.length];
  const solo = () => index === stages.length-1 || row()?.kind === "difference";
  const leftOnly = () => index === 0;
  const firstGuide = () => leftOnly() && !state.results.length && phase() === "align";
  const introEnd = () => index+1;
  const position = value => Math.max(0,Math.min(7,value));

  function fresh(q, results = []) {
    return { results, levels: [], position: q?.start ?? 0, copy: false, tiles: [0,0],
      choice: "", hint: 0, level: 0, open: false, issue: "", aligned: false, covered: false, gapAnswer: "" };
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
    if (phase() === "gapAnswer") {
      if (!state.aligned) return "こまの ひだりの はしを そろえよう。";
      if (!state.covered) return "あ と い の おなじ ぶぶんを かくそう。";
      if (row().difference && row().sizes[0] !== row().sizes[1]) {
        return (row().sizes[0] > row().sizes[1] ? "あ は い" : "い は あ")+" より なんこぶん ながい？";
      }
      return "ながさは なんこぶん ちがう？";
    }
    if (phase() === "align") {
      if (row().kind === "copy" && !state.copy) return "あの ながさを、いの そばに うつそう。";
      const moving = row().kind === "copy" ? "うつした あ" : "い";
      return moving+" の おびを うごかして、"+(leftOnly() ? "ひだりの " : "")+"はしを そろえよう。";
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

  function lane(q, side, position, label = names[side], tileCount = null, showCount = true, mode = "", covered = 0) {
    const movable = mode === "move";
    const bar = movable ? '<div id="length-grab" class="length-grab" role="slider" tabindex="0" '+
      'aria-label="'+label+'の おびの ばしょ" aria-valuemin="1" aria-valuemax="8" aria-valuenow="'+(position+1)+
      '" style="--start:'+position+';--size:'+q.sizes[side]+'">'+
      strip(q.sizes[side],0,side,q.thick === side)+'<span aria-hidden="true">↔</span></div>' :
      strip(q.sizes[side],position,side,q.thick === side);
    const tiles = tileCount === null ? "" : '<div class="length-tiles" aria-hidden="true" style="--start:'+position+'">'+
      Array.from({length:tileCount}, (_,i) => '<i class="length-tile'+(i < covered ? ' length-tile-covered' : '')+'"></i>').join("")+'</div>';
    return '<div class="length-label">'+label+
      (tileCount === null || !showCount ? "" : ' <small>'+tileCount+'こ</small>')+'</div>'+
      '<div class="length-track"'+(mode === "measure" ? ' data-length-active' : "")+
      (movable ? "" : ' role="img" aria-label="'+label+'のおび。ひだりはしの ばしょ '+(position+1)+
        '、みぎはしの ばしょ '+(position+q.sizes[side]+1)+(tileCount === null || !showCount ? "" : '。こま '+tileCount+'こ')+'"')+
      '>'+bar+tiles+'</div>';
  }

  function gapBoard(q, aligned, covered) {
    const count = covered ? Math.min(...q.sizes) : 0;
    return '<div class="length-board length-gap-board">'+(aligned ? anchor(q.fixed) : "")+
      q.sizes.map((size,i) => lane(q,i,i && !aligned ? q.start : q.fixed,names[i],size,false,"",count)).join("")+'</div>';
  }

  function board(q) {
    if (phase() === "gapAnswer" || q.kind === "difference" || q.difference && state.covered) {
      return gapBoard(q,state.aligned,state.covered);
    }
    if (q.kind === "measure") {
      const active = phase() === "a" ? 0 : phase() === "b" ? 1 : -1;
      return '<div class="length-board">'+q.sizes.map((_, i) =>
        lane(q,i,i ? q.start : q.fixed,names[i],active === 0 && i === 1 ? null : state.tiles[i],
          true, i === active ? "measure" : "")).join("")+'</div>';
    }
    const mode = phase() === "align" ? "move" : "";
    const guide = firstGuide() || (mode && state.open && state.hint === 3);
    if (q.kind === "direct") return '<div class="length-board">'+
      (guide ? anchor(q.fixed) : "")+lane(q,0,q.fixed)+lane(q,1,state.position,names[1],null,true,mode)+'</div>';
    return '<div class="length-proxy"><div class="length-source"><div class="length-board">'+lane(q,0,1,"もとの あ")+'</div></div>'+
      '<div class="length-board">'+(guide && state.copy ? anchor(q.fixed) : "")+
      (state.copy ? lane(q,0,state.position,"うつした あ",null,true,mode) : "")+lane(q,1,q.fixed)+'</div></div>';
  }

  const introExample = { sizes:[3,5], thick:0 };
  const introText = () => [
    ["い の おびを ひだりに うごかそう。","ひだりが そろうと、みぎの はしで くらべられる。"],
    ["あ の おびを うつそう。","うつした あ を うごかして、い と はしを そろえよう。","はしを そろえたよ。うつしても、あ の ながさは おなじ。"],
    ["はしから、すきまなく こまを おこう。","おびの はしまで、おなじ こまが 3こ。"],
  ][index][index === 2 ? Number(state.intro === 3) : state.intro];

  function introduction() {
    const turn = state.intro;
    const finish = turn === introEnd();
    let diagram;
    if (index === 0) {
      diagram = '<div class="length-board">'+anchor(2)+lane(introExample,0,2)+lane(introExample,1,turn ? 2 : 3)+'</div>';
    } else if (index === 1) {
      diagram = '<div class="length-proxy"><div class="length-source"><div class="length-board">'+
        lane(introExample,0,1,"もとの あ")+'</div></div><div class="length-board">'+
        (turn ? anchor(3)+lane(introExample,0,turn === 1 ? 4 : 3,"うつした あ") : "")+lane(introExample,1,3)+'</div></div>';
    } else {
      diagram = '<div class="length-board">'+anchor(2)+lane(introExample,0,2,"おび",turn)+'</div>';
    }
    return '<small>べつの みほん</small><h3 id="length-prompt" tabindex="-1">'+spoken()+'</h3>'+diagram+
      (finish ? button("begin","れんしゅうへ","","primary") : button("model",
        ["← い を うごかす",turn === 0 ? "あ を うつす" : "← うつした あ を うごかす","＋ こまを 1こ おく"][index]," data-guide"));
  }

  function response(q) {
    if (phase() === "gapAnswer") {
      if (!state.aligned) return button("lineUp","ひだりを そろえる","","primary");
      if (!state.covered) return button("cover","おなじ ぶぶんを かくす","","primary");
      return '<div class="length-gap-input"><label for="length-value">ちがい</label>'+
        '<input id="length-value" type="text" inputmode="numeric" maxlength="1" autocomplete="off" aria-describedby="length-unit" value="'+
        (state.gapAnswer || "")+'"><span id="length-unit">こぶん</span></div>';
    }
    if (phase() === "align") {
      if (q.kind === "copy" && !state.copy) return button("copy","あを うつす","","primary");
      return '<div class="carry-choices" role="group" aria-label="'+(q.kind === "copy" ? "うつした あ" : "い")+
        'を うごかす">'+button("left","← ひだりへ","","option")+button("right","みぎへ →","","option")+'</div>';
    }
    if (phase() === "compare") {
      return '<div class="carry-choices" role="group" aria-label="ながさ">'+
        [["a","あ"],["b","い"],["same","おなじ"]].map(([value,label]) =>
          button("choice-"+value,label,' aria-pressed="'+(state.choice === value)+'"',"option")).join("")+'</div>';
    }
    return '<div class="carry-choices" role="group" aria-label="こま">'+
      button("add","＋ 1こ おく","","option")+button("remove","− 1こ とる","","option")+'</div>';
  }

  function hint(q) {
    if (phase() === "gapAnswer") {
      if (state.hint === 4) {
        const sample = {...example, sizes:[3,7]};
        return '<p>べつの れい。でた こまは 4こ。</p>'+gapBoard(sample,true,true);
      }
      const cue = ["ひだりの はしから みよう。", "上下に ならぶ こまは おなじ ながさ。", "でた こまだけ 1こずつ かぞえよう。なければ 0。"];
      return '<p>'+cue[state.hint-1]+'</p>'+button("more",state.hint === 3 ? "べつの れい" : "つぎの ヒント");
    }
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
    drag = null;
    const q = row();
    const active = phase();
    const status = state.issue ? (solo() && !["blank","gapBlank"].includes(state.issue) ? "もういちど たしかめよう。" : feedback[state.issue]) : "";
    const independent = state.results.filter(result => result.every(level => level === 0)).length;
    panel.innerHTML = '<a class="back-link" href="#length">れんしゅうを えらぶ</a>'+
      '<h2 id="stage-title" tabindex="-1">'+stage().title+'</h2>'+
      (state.intro !== undefined ? introduction() :
      (q ? '<small class="carry-progress">'+(state.results.length+1)+' / '+stage().rows.length+'もん</small>' : "")+
      '<h3 class="carry-prompt" id="length-prompt" tabindex="-1"'+
        (["align","a","b","gapAnswer"].includes(active) ? ' data-action-cue' : '')+'>'+spoken()+'</h3>'+
      (q ? board(q)+(active ? response(q)+'<p class="carry-status" id="length-status" role="status" tabindex="-1">'+status+'</p>'+
        '<div class="carry-actions">'+
        ((q.kind === "copy" && !state.copy) || (active === "gapAnswer" && !state.covered) ? "" : button("check","たしかめる","","primary"))+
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
      if (!["blank","gapBlank"].includes(state.issue)) state.level = Math.max(state.level,1);
      say(solo() ? "もういちど たしかめよう。" : feedback[state.issue]);
      return "length-status";
    }
    state.levels.push(Math.max(state.level,Number(firstGuide())));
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
        focus = state.intro === introEnd() ? "length-begin" : "length-model";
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
        state.position = position(state.position+(action === "left" ? -1 : 1));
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
      case "lineUp":
        state.aligned = true;
        focus = "length-cover";
        say(spoken());
        break;
      case "cover":
        state.covered = true;
        focus = "length-prompt";
        say(spoken());
        break;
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

  function moveStrip(value) {
    state.position = position(value);
    state.issue = "";
    save();
    render("length-grab");
  }

  function pointer(event) {
    if (event.type === "pointerdown") {
      const handle = event.target.closest("#length-grab");
      if (!handle || !event.isPrimary || event.button !== 0) return;
      const unit = handle.parentElement.getBoundingClientRect().width/15;
      if (!unit) return;
      drag = {handle, id:event.pointerId, x:event.clientX, unit};
      handle.setPointerCapture(event.pointerId);
      return;
    }
    if (!drag || event.pointerId !== drag.id) return;
    const next = position(state.position+Math.round((event.clientX-drag.x)/drag.unit));
    if (event.type === "pointermove") {
      drag.handle.style.setProperty("--start",next);
      return;
    }
    const {handle} = drag;
    drag = null;
    if (event.type === "pointerup" && next !== state.position) moveStrip(next);
    else handle.style.setProperty("--start",state.position);
  }

  function keyboard(event) {
    if (event.target.id === "length-value" && event.key === "Enter" && !event.isComposing) {
      event.preventDefault();
      event.stopPropagation();
      panel.querySelector("#length-check").click();
      return;
    }
    if (event.target.id !== "length-grab") return;
    const next = {ArrowLeft:state.position-1,ArrowRight:state.position+1,Home:0,End:7};
    if (!Object.hasOwn(next,event.key)) return;
    event.preventDefault();
    moveStrip(next[event.key]);
  }

  function route(app, requested, speak, shouldFocus) {
    say = speak;
    drag = null;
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
    panel.addEventListener("keydown",keyboard);
    panel.addEventListener("input",event => {
      if (event.target.id !== "length-value" || event.isComposing) return;
      state.gapAnswer = event.target.value = event.target.value.normalize("NFKC").replace(/[^0-9]/g,"").slice(0,1);
      save();
    });
    for (const type of ["pointerdown","pointermove","pointerup","pointercancel","lostpointercapture"]) {
      panel.addEventListener(type,pointer);
    }
    render(shouldFocus ? "stage-title" : "");
    if (shouldFocus) say(spoken());
    return index;
  }

  return { route, spoken };
})();
