"use strict";

const FractionLesson = (() => {
  const { stages, range, pieces, widths, problem, issue, reading } = FractionData;
  const storageKey = "sansu-hitotsuzutsu-fraction-v1";
  let panel, stage, record, say;
  const fresh = () => ({ outcomes: [], steps: [], picks: [], level: 0, hint: false, feedback: "", demo: 0 });
  const load = () => {
    try { return JSON.parse(LessonRuns.storage.getItem(storageKey)) || {}; } catch { return {}; }
  };
  const save = () => {
    const all = load();
    all[stage] = record;
    try { LessonRuns.storage.setItem(storageKey, JSON.stringify(all)); } catch {}
  };
  const info = () => stages[stage];
  const current = () => record.outcomes.length < info().values.length;
  const introText = {
    equal:["同じ 紙を 3つに 分けたよ。はばは 同じかな。","線の ばしょを かえると、同じ はばが 3つ。"],
    read:["同じ はばに 5つ。しるしの 一つ分を 見よう。","下は 分けた 数の 5。上は 一つ分の 1。5分の1と よむよ。"],
    cut:["6ますの 紙を、同じ 大きさの 3つに 分けよう。","2ますの ところに 線を 入れたよ。もう一つ 2ます分を さがそう。","3つとも 2ます。どこも 同じ はば。","ぬった ところは、3つの うちの 一つ分。"],
    measure:["しるしの ある 一つ分を、下の 小さい めもりで はかろう。","線と 線の あいだが 二つ。一つ分は 2cm だね。"],
    whole:["短い テープを、左の はしから つなごう。","もう 一つ分を、すきまなく つなごう。","あと 一つ分で 右の はしまで とどきそう。","短い テープ 3つで、もとの テープと そろったね。"],
  };
  const firstStep = () => record.intro ?? 0;
  const showIntro = () => Boolean(introText[info().key]) && !record.outcomes.length && !record.steps.length &&
    !record.picks.length && !record.hint && !record.level && !record.feedback && firstStep()<introText[info().key].length;

  const spoken = () => {
    if (stage === undefined) return "分数とは。やる ところを えらぼう。";
    if (!current()) return "この れんしゅうは おわったよ。";
    if (showIntro()) return introText[info().key][firstStep()];
    const q = problem(info(), record.outcomes.length);
    return q.phases[record.steps.length]?.prompt || q.explain;
  };

  function button(id, label, classes = "quiet-button", attrs = "") {
    return '<button type="button" id="fraction-'+id+'" data-fraction="'+id+'" class="'+classes+'" '+attrs+'>'+label+'</button>';
  }

  function select(index, label, active, extra = "", classes = "option fraction-option") {
    return button("pick-"+index, label, classes, 'aria-pressed="'+active+'" '+extra);
  }

  function symbol(option) {
    return '<span class="fraction-symbol" role="img" aria-label="'+option.label+'、'+reading(option.denominator)+'">'+
      '<span>'+option.numerator+'</span><span>'+option.denominator+'</span></span>';
  }

  function strip(band, config = {}) {
    const { paint = [], marked = -1, active = false, units = false, guide = false } = config;
    const contents = band.map((width, i) => {
      const selected = paint.includes(i);
      const label = (i+1)+"つめ"+(i === marked ? "、しるし あり" : "");
      const style = 'style="--piece:'+width+'"';
      const marks = units ? '<span class="fraction-units" aria-hidden="true">'+ '<i></i>'.repeat(width)+'</span>' : "";
      const core = marks+(selected || i === marked ? '<span class="fraction-dot" aria-hidden="true">'+(selected ? "✓" : "●")+'</span>' : "");
      const classes = "fraction-piece"+(selected ? " fraction-filled" : "")+(guide && i === 0 ? " fraction-guide" : "");
      return active ? select(i,core,selected,'aria-label="'+label+'" '+style,classes) :
        '<span class="'+classes+'" '+style+'>'+core+'</span>';
    }).join("");
    const summary = band.length+"つの 部分"+(paint.length ? "、ぬった 部分 "+paint.length+"つ" : "")+
      (units ? "。左から "+band.join("、")+"ます" : "")+
      (!active && marked >= 0 && marked < band.length ? "。左から"+(marked+1)+"つめに しるし" : "");
    return '<span class="fraction-strip" role="'+(active ? "group" : "img")+'" aria-label="'+summary+'">'+contents+'</span>';
  }

  function tileGrid(mask) {
    const cells = mask.flat();
    return '<span class="fraction-grid" style="--cols:'+mask[0].length+';--rows:'+mask.length+'" role="img" aria-label="ぬった ます '+cells.filter(Boolean).length+
      '、ぜんぶ '+cells.length+'ます">'+cells.map(value =>
        '<i aria-hidden="true"'+(value ? ' class="fraction-filled"':"")+'>'+(value ? "•":"")+'</i>').join("")+'</span>';
  }

  function visualOption(option, kind) {
    if (option.mask) return tileGrid(option.mask);
    if (option.band) {
      // Lengths remain visible in the drawing rather than being revealed as an answer in the label.
      return strip(option.band, { marked: option.marked, units: kind === "find" || kind === "equal" });
    }
    return option.denominator ? symbol(option) : option.label;
  }

  function cutBoard(q, phase) {
    const live = phase?.kind === "cut";
    const selected = live ? record.picks : record.steps[0]?.picks || [];
    const total = q.n*2;
    if (!live) return strip(widths(total, selected), {
      paint: phase?.kind === "paint" ? record.picks : record.steps[1]?.picks, active: phase?.kind === "paint",
    });
    const markers = range(total-1).map(i => {
      const cut = i+1;
      const on = selected.includes(cut);
      const label = "左から "+cut+"ますの ところ"+(on ? "、線あり" : "");
      return '<span class="fraction-cut-marker" style="--x:'+(cut*100/total)+'%">'+
        (on ? '<i aria-hidden="true"></i>' : "")+select(cut,on ? "−" : "+",on,'aria-label="'+label+'"',
          "fraction-cut-button"+(record.hint && record.level === 3 && cut === 2 ? " fraction-guide" : ""))+'</span>';
    }).join("");
    return '<div class="fraction-cut"><div class="fraction-cut-paper">'+ strip([total], { units: true })+markers+'</div>'+
      '<p class="fraction-caption">できた 部分 '+(selected.length+1)+'つ</p></div>';
  }

  function tapes(q, phase) {
    const base = phase?.kind === "base" ? record.picks[0] : record.steps[0]?.picks[0];
    const copies = phase?.kind === "copies" ? record.picks[0] || 0 : record.steps[0]?.picks[0] || 0;
    const comparison = q.key === "compare";
    const choices = phase?.kind === "base";
    const active = record.hint && record.level === 3;
    const makeTape = (i, name, band, config, size) => {
      const content = '<span class="fraction-tape-label">'+name+(!choices && comparison && base === i ?
        ' <strong class="fraction-base">もと</strong>' : '')+'</span><span class="fraction-tape-width" style="width:'+size+
        '%">'+strip(band,config)+'</span>';
      return choices ? select(i, content, base === i, "", "fraction-tape fraction-tape-choice") :
        '<div class="fraction-tape">'+content+'</div>';
    };
    const total = comparison ? q.n : q.n+1;
    let result = makeTape(0, comparison ? "長い テープ" : "もとの テープ",
      comparison && phase?.kind !== "base" ? q.visual.band : [q.n], {}, q.n/total*100);
    result += makeTape(1, comparison ? "みじかい テープ" : "一つ分の テープ", [1], { paint: [0] }, 100/total);
    if (!comparison) {
      result += '<div class="fraction-tape"><span class="fraction-tape-label">おいた テープ '+copies+'つ</span>'+
        (copies ? '<span class="fraction-tape-width" style="width:'+copies/total*100+'%">'+
          strip(pieces(copies,1), { paint: range(copies) })+'</span>' : '<span class="fraction-empty-tape"></span>')+'</div>';
      if (phase?.kind === "copies") {
        result += '<div class="fraction-actions">'+ button("lay","一つ分を おく","quiet-button"+(active ? " fraction-guide" : ""),
          copies >= total ? 'aria-disabled="true"' : '')+button("remove","一つ分を はずす","quiet-button",
          !copies ? 'aria-disabled="true"' : '')+'</div>';
      }
    }
    return '<div class="fraction-tapes">'+result+'</div>';
  }

  function board(q, phase) {
    if (phase && ["equal","find"].includes(phase.kind)) return "";
    if (q.key === "cut") return cutBoard(q,phase);
    if (q.key === "whole" || q.key === "compare") return tapes(q,phase);
    if (q.visual.mask) return tileGrid(q.visual.mask);
    const measured = q.key === "measure" && phase?.kind !== "paint";
    const pick = q.key === "equal" ? record.steps[1] : record.steps[0];
    return '<div class="fraction-paper"><span class="fraction-caption">'+
      (q.key === "measure" ? "もとの テープ" : "ぜんぶの 大きさ")+'</span>'+
      strip(q.visual.band, { paint: phase?.kind === "paint" ? record.picks : pick?.picks,
        marked: q.visual.marked, units: measured, active: phase?.kind === "paint",
        guide: record.hint && record.level === 3 && q.key === "equal" })+
      (measured ? '<span class="fraction-caption">線と 線の あいだは 1 cm</span>' : '')+'</div>';
  }

  function tapeModel(label, band, proportion, paint=[], units=false, marked=-1) {
    return '<div class="fraction-tape"><span class="fraction-tape-label">'+label+'</span>'+
      '<span class="fraction-tape-width" style="width:'+(band.length?proportion:100)+'%">'+
      (band.length ? strip(band,{paint,units,marked}) : '<span class="fraction-empty-tape fraction-first-empty"></span>')+'</span></div>';
  }
  function firstModel() {
    const key=info().key, i=firstStep(), messages=introText[key], last=i===messages.length-1;
    let drawing, act;
    if(key==="equal"){
      drawing=strip(i?[2,2,2]:[1,3,2],{units:true});
      act="線を おなじ はばに そろえる";
    } else if(key==="read"){
      drawing=strip(pieces(5),{marked:2,paint:i?[2]:[]})+
        (i?symbol({label:"1/5",numerator:1,denominator:5}):"");
      act="しるしの 一つ分を ぬる";
    } else if(key==="cut"){
      const frames=[[6],[2,4],[2,2,2],[2,2,2]];
      drawing=strip(frames[i],{units:true,paint:i===3?[0]:[]})+
        (i===3?symbol({label:"1/3",numerator:1,denominator:3}):"");
      act=i===2?"一つ分を ぬる":"線を 一本 いれる";
    } else if(key==="measure"){
      drawing=strip(pieces(4,2),{units:true,marked:1,paint:i?[1]:[]})+
        '<p>線と 線の あいだは 1cm</p>';
      act="しるしの 一つ分を はかる";
    } else {
      drawing=tapeModel("もとの テープ",[9],100)+
        tapeModel("短い テープを つないだ 長さ",pieces(i,3),i/3*100,range(i));
      act="短い テープを 一つ つなぐ";
    }
    return '<small>べつの お手本</small><h3 id="fraction-prompt" tabindex="-1">'+messages[i]+'</h3>'+
      '<div class="fraction-first-model">'+drawing+button("intro",last?"れんしゅうへ":act,"primary")+'</div>';
  }
  function demo(q, phase) {
    if(q.key==="compare"){
      const reverse=Boolean(record.demo);
      const n=q.n===3?4:3;
      return '<div class="fraction-demo fraction-compare-example"><p>べつの テープで 見よう。</p>'+
        tapeModel("長い テープ"+(reverse?"":"（もと）"),pieces(n),100)+
        tapeModel("みじかい テープ"+(reverse?"（もと）":""),[2],100/n,[0])+
        '<p>'+(reverse?"長い テープは みじかい テープの "+n+"倍。":"みじかい テープは 長い テープの "+reading(n)+"。")+'</p>'+
        button("demo",reverse?"長い テープを もとに する":"みじかい テープを もとに する")+'</div>';
    }
    const n = q.n === 3 ? 2 : 3;
    const step = record.demo;
    const useLength = ["measure","copies","count","base","relation"].includes(phase.kind);
    return '<div class="fraction-demo"><p>べつの テープで 見よう。</p>'+
      (step ? '<span class="fraction-demo-highlight">'+strip(pieces(n), { paint:[0], units:useLength })+'</span>' :
        strip(pieces(n), { units:useLength }))+
      '<p>'+(step ? (useLength ? "しるしの 部分は 2 cm。これと 同じ 長さを "+n+"つ つなぐと、もとの 長さだね。" :
        "同じ 大きさに "+n+"つ。しるしは 一つ分で、"+reading(n)+"。") : "左の はしから 右の はしまでが ぜんぶだよ。")+'</p>'+
      (step && !useLength ? symbol({ label:"1/"+n, numerator:1, denominator:n }):"")+
      button("demo",step ? "ぬる 前を 見る" : "一つ分に しるしを つける")+'</div>';
  }

  function history() {
    const independent = record.outcomes.filter(levels => levels.every(level => level === 0)).length;
    const phases = record.outcomes.flat();
    const alone = phases.filter(level => level === 0).length;
    return '<h3 id="fraction-prompt" tabindex="-1">この れんしゅうは おわったよ</h3>'+
      '<p>じぶんで '+independent+'もん ／ てだすけあり '+(record.outcomes.length-independent)+'もん</p>'+
      '<details><summary>一手ずつの きろく</summary><p>じぶんで '+alone+'かい ／ てだすけあり '+(phases.length-alone)+'かい</p></details>'+
      (stage+1 < stages.length ? '<p><a href="#fraction/'+(stage+2)+'">つぎの れんしゅうへ</a></p>' : "");
  }

  function render(focus) {
    let body;
    if (!current()) {
      body = history();
    } else if(showIntro()) body=firstModel();
    else {
      const q = problem(info(),record.outcomes.length);
      const phase = q.phases[record.steps.length];
      const options = phase?.options && phase.kind !== "base" ? phase.options.map((option, i) =>
        select(i, visualOption(option,phase.kind), record.picks.includes(i))).join("") : "";
      const help = record.hint && phase;
      const answer = record.steps.find(step => step.kind === "notation");
      const notationPhase = q.phases.find(item => item.kind === "notation");
      body = '<p class="fraction-caption" id="fraction-progress">'+(record.outcomes.length+1)+' / '+info().values.length+'もん</p>'+
        '<h3 id="fraction-prompt" tabindex="-1">'+spoken()+'</h3>'+board(q,phase)+
        (options ? '<div class="fraction-options" role="group" aria-label="えらぶ ところ">'+options+'</div>' : "")+
        (!phase && answer ? '<p class="fraction-answer">'+symbol(notationPhase.options[answer.picks[0]])+'</p>' : "")+
        '<p id="fraction-feedback" role="status">'+record.feedback+'</p>'+
        '<div class="fraction-actions">'+(phase ? button("check","たしかめる","primary")+
          button("hint",help ? "ヒントを とじる" : "ヒント","quiet-button",
            'aria-expanded="'+Boolean(help)+'" aria-controls="fraction-help"') : button("next","つぎへ","primary"))+'</div>'+
        (phase ? '<div id="fraction-help" tabindex="-1"'+(help ? "" : " hidden")+'>'+
          (help ? (record.level === 4 ? demo(q,phase) : '<p>'+phase.hints[record.level-1]+'</p>'+button("more","つぎの ヒント")) : "")+'</div>' : "");
    }
    panel.innerHTML = '<a href="#fraction" class="back-link">分数の もくじへ</a>'+
      '<h2 id="stage-title" tabindex="-1">'+info().title+'</h2>'+body;
    if (focus) panel.querySelector(focus)?.focus({ preventScroll:focus !== "#fraction-prompt" });
  }

  function handle(event) {
    const control = event.target.closest("[data-fraction]");
    if (!control || control.getAttribute("aria-disabled") === "true") return;
    const action = control.dataset.fraction;
    const q = problem(info(),record.outcomes.length);
    const phase = q.phases[record.steps.length];
    let focus = "#"+control.id;
    let announce = false;
    if (action==="intro"&&showIntro()) {
      record.intro=firstStep()+1;
      focus="#fraction-prompt";
      announce=true;
    } else if (action.startsWith("pick-")) {
      const pick = Number(action.slice(5));
      const multi = phase.kind === "cut" || phase.kind === "paint";
      record.picks = multi ? (record.picks.includes(pick) ? record.picks.filter(value => value !== pick) :
        [...record.picks,pick]) : [pick];
      record.feedback = "";
    } else if (action === "lay" || action === "remove") {
      const count = (record.picks[0] || 0) + (action === "lay" ? 1 : -1);
      record.picks = count ? [count] : [];
      record.feedback = "";
    } else if (action === "check") {
      const error = issue(phase,record.picks);
      if (error) {
        record.feedback = error.message;
        if (!error.incomplete) {
          record.level = Math.max(1,record.level);
          record.hint = true;
        }
      } else {
        record.steps.push({ kind: phase.kind, picks: record.picks, level: record.level });
        Object.assign(record, { picks: [], level: 0, hint: false, feedback: "", demo: 0 });
        focus = "#fraction-prompt";
        announce = true;
      }
    } else if (action === "hint") {
      record.hint = !record.hint;
      record.level = Math.max(1,record.level);
    } else if (action === "more") {
      record.level = Math.min(4,record.level+1);
      if (record.level === 4) focus = "#fraction-help";
    } else if (action === "demo") {
      record.demo = 1-record.demo;
    } else if (action === "next") {
      const outcomes = [...record.outcomes,record.steps.map(step => step.level)];
      record = { ...fresh(), outcomes };
      focus = "#fraction-prompt";
      announce = true;
    }
    save();
    render(focus);
    if (announce) say(spoken());
  }

  function route(app, requested, speak, shouldFocus) {
    say = speak;
    stage = requested;
    app.innerHTML = '<section class="fraction lesson-panel" aria-label="2年生 分数とは"></section>';
    panel = app.firstElementChild;
    if (stage === undefined) {
      const all = load();
      panel.innerHTML = '<a href="#home" class="back-link">もくじへ</a>'+
        '<h2 id="stage-title" tabindex="-1">分数とは</h2><p>紙や テープを 分けて、一つ分を 見つけよう。</p>'+
        '<ol class="fraction-menu">'+stages.map(({title,values}, i) =>
          '<li><a href="#fraction/'+(i+1)+'">'+title+'</a> <small>'+(all[i]?.outcomes.length || 0)+
          ' / '+values.length+'もん</small></li>').join("")+'</ol>';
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

  return { route, spoken };
})();
