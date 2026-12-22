"use strict";

const PlaceLesson = (() => {
  const { title, stages, problem, names, weights } = PlaceData;
  const key = "sansu-place-v1";
  const records = readRecords();
  let host, say, canSpeak, index, live, message = "";

  function readRecords() {
    try {
      const result = JSON.parse(localStorage.getItem(key));
      return result?.stages ? result : { resume: 0, stages: {} };
    } catch { return { resume: 0, stages: {} }; }
  }

  function store() {
    records.resume = index;
    records.stages[index] = live;
    try { localStorage.setItem(key, JSON.stringify(records)); } catch {}
  }

  function newItem(outcomes = []) {
    return {
      outcomes, level: 0, shown: false, aids: [], actions: [],
      selected: [], marks: [], digits: [null, null, null], counts: [0, 0, 0],
      amounts: ["", "", ""], card: null, tick: 0, placed: false, focus: null, correct: false,
      phase: 0, added: false,
    };
  }

  function current() {
    const q = problem(stages[index], live.outcomes.length);
    if (q.kind === "boundary" && !live.added) return { ...q, kind: "addOne" };
    if (q.moves && q.moves[live.phase]) return { ...q, series: q.kind, ...q.moves[live.phase], kind: "exchange" };
    if (q.kind === "relative") return { ...q, kind: "relativeAnswer" };
    return q;
  }
  function prompt() {
    if (!live || live.outcomes.length === stages[index].items.length) return "";
    const q = current();
    if (q.kind === "addOne") return q.number+"に ばらを 1こ たそう。";
    if (q.kind === "relativeAnswer") return q.number+"の 十のくらいと、十の まとまりの 数を 書こう。";
    if (q.kind === "exchange") return weights[q.from]+"の まとまりを "+q.take+"こ えらんで、交かんしよう。";
    if (q.kind === "digits") return "まとまりの 数を かぞえて、数字を おこう。";
    if (q.kind === "build") return q.number+"に なるように、まとまりを おこう。";
    if (q.kind === "sum") return "それぞれの くらいの ぶんを、たし算の 式に 書こう。";
    return q.number+"の めもりに しるしを おこう。";
  }

  function useAid(level) {
    live.level = level;
    live.shown = true;
    if (!live.aids.includes(level)) live.aids.push(level);
  }

  function act() {
    live.actions.push(live.level ? "support" : "solo");
  }

  function firstMismatch(q) {
    if (q.kind === "digits") return q.answer.findIndex((n, i) => live.digits[i] !== n);
    if (q.kind === "build") return q.answer.findIndex((n, i) => live.counts[i] !== n);
    return q.answer.findIndex((n, i) => live.amounts[i] === "" || Number(live.amounts[i]) !== n);
  }

  function guidedPlace(q) {
    if (q.kind === "addOne") return 2;
    if (q.kind === "relativeAnswer") return live.focus;
    if (q.kind === "exchange") return live.focus ?? (live.selected.length === q.take ? q.to : q.from);
    return live.focus ?? Math.max(0, firstMismatch(q));
  }

  function hint(q) {
    const place = q.kind === "line" ? null : guidedPlace(q);
    const prefix = place === null ? "" : names[place]+"を 見よう。";
    if (q.kind === "addOne") return live.level === 4 ?
      "べつの れい。126に ばらを 1こ たすと、一の ばらは 7こに なるよ。" :
      live.level === 1 ? "一のくらいの ばらを 見よう。" :
        "ばらを 1こ おいて、一のくらいが いくつに なるか たしかめよう。";
    if (q.kind === "relativeAnswer") {
      if (live.level === 1) return live.focus === 0 ? "はじめの 数の まんなかを 見よう。" : "交かんした あとの 十の たばを 見よう。";
      if (live.level === 2) return "10本ずつの たばを おして、十の たばを かぞえよう。";
      if (live.level === 3) return "百の 板 1まいは 十の たば 10本。もとの 十の たばも あわせよう。";
      return "べつの れい。170の 十のくらいは 7。百の 板を ほどくと、十の たばは 10 ＋ 7で 17本。";
    }
    if (q.kind === "exchange") {
      if (live.level === 1) return prefix;
      if (live.level === 2) return "えらんだ まとまりを わくに 入れて、"+q.take+"こに しよう。そろったら、となりへ うつそう。";
      if (live.level === 3) return weights[q.from]+"が "+q.take+"こ → "+weights[q.to]+"が "+q.give+"こ。同じ 大きさだよ。";
      return q.take === 10 && q.from === 2 ? "べつの れい。ばら 10こと 2こが あれば、10この わくを つくると、十の たば 1本と ばら 2こに なるよ。" :
        q.take === 10 ? "べつの れい。十の たば 15本から 10本を かこむと、百の 板 1まいと 十の たば 5本に なるよ。" :
        "べつの れい。百の 板 1まいと ばら 8こが あれば、板を 十の たば 10本に ほどけるよ。ばら 8こは そのまま。";
    }
    if (q.kind === "line") {
      if (live.level === 1) return "左の 数から、右の 数へ 大きくなるよ。左は "+q.start+"。";
      if (live.level === 2) return "1めもりで "+q.step+"ずつ。しるしを 1めもりずつ 動かそう。";
      if (live.level === 3) return "左の 数は "+q.start+"。1めもり 右は "+(q.start+q.step)+"。そこから すすもう。";
      return "べつの れい。左が 240で、1めもりが 10なら、250、260と すすむよ。260は 2めもり 右。";
    }
    if (live.level === 1) return prefix+(q.kind === "digits" ? "空の くらいにも 数字を おこう。" : "");
    if (live.level === 2) {
      if (q.kind === "build") return prefix+"その 数字の 分だけ、まとまりを 1こずつ おこう。";
      return prefix+"まとまりを 1こずつ おして、かぞえよう。空なら 0こだね。"+
        (q.kind === "sum" ? "1こぶんは "+weights[place]+"だよ。" : "");
    }
    if (live.level === 3) {
      if (q.kind === "digits") return prefix+"うすい 数字を 手がかりに、その くらいへ おこう。";
      if (q.kind === "sum") return prefix+weights[place]+"が "+q.counts[place]+"こぶん。"+q.answer[place]+"を 書こう。";
      return prefix+q.answer[place]+"こに なるまで、まとまりを おこう。";
    }
    return q.kind === "digits" ? "べつの れい。百が 5こ、十が 0こ、一が 2こ。5・0・2と おくと 502。" :
      q.kind === "build" ? "べつの れい。410なら、百の 板を 4まい、十の たばを 1本 おくよ。一の ばらは 0こ。" :
        "べつの れい。835は、百が 8こで 800、十が 3こで 30、一が 5こで 5。800 ＋ 30 ＋ 5。";
  }

  function tile(place) { return '<span class="place-tile p'+place+'" aria-hidden="true"></span>'; }
  function tiles(count, place, mode) {
    const selection = mode === "select" ? live.selected : live.marks;
    return '<div class="place-tiles" role="group" aria-label="'+weights[place]+'の まとまり '+count+'こ">'+
      Array.from({ length: count }, (_, i) => {
        const id = place+"-"+i;
        return mode ? '<button type="button" id="place-tile-'+id+'" data-place-action="'+mode+'" data-place="'+place+'" data-tile="'+i+
          '" aria-label="'+weights[place]+'の まとまり '+(i+1)+'こめ" aria-pressed="'+selection.includes(id)+'">'+tile(place)+'</button>' : tile(place);
      }).join("")+'</div>';
  }

  function cell(q, place, content) {
    const guide = !live.correct && live.shown && place === guidedPlace(q) ? " place-guide" : "";
    return '<section class="place-cell'+guide+'"><h4>'+names[place]+'</h4>'+content+'</section>';
  }

  function drop(place, label, content) {
    return '<button id="place-to-'+place+'" class="quiet-button place-drop" type="button" data-place-action="drop" data-place="'+place+'" aria-label="'+label+'">'+content+'</button>';
  }

  function exchange(q) {
    const counts = live.correct ? q.after : q.before;
    return (q.series === "boundary" ? '<p>たした あと</p>' : q.series === "relative" ? '<p>百の 板を 1まいずつ ほどこう。</p>' : "")+
      '<div class="place-grid place-exchange">'+counts.map((count, i) =>
      cell(q, i, (live.correct ? "" : drop(i, names[i]+"へ 交かん", "ここへ"))+
        tiles(count, i, live.correct || (q.series === "relative" && i !== q.from && count > 10) ? "" : "select"))).join("")+'</div>'+
      (live.correct ? '<p>'+weights[q.from]+'が '+q.take+'こ から、'+weights[q.to]+'が '+q.give+'こに なったね。ぜんぶで '+q.number+'。</p>' :
        '<div class="action-row"><span class="place-group"'+(live.selected.length ? ' data-work-drag' : '')+'>わく '+live.selected.length+'こ</span>'+
        '<button type="button" class="quiet-button" id="place-clear" data-place-action="clear"'+(live.selected.length ? "" : " disabled")+'>えらびなおす</button></div>');
  }

  function chart(q) {
    const countWithHelp = i => !live.correct && live.shown && live.level >= 2 && guidedPlace(q) === i;
    const counting = i => countWithHelp(i) ? '<small>'+live.marks.filter(id => id.startsWith(i+"-")).length+'こ かぞえた</small>' : "";
    if (q.kind === "digits") {
      const frames = q.counts.map((count, i) => {
        const ghost = countWithHelp(i) && live.level === 3;
        const value = live.digits[i] ?? "□";
        return cell(q, i, tiles(count, i, countWithHelp(i) ? "mark" : "")+counting(i)+
          (live.correct ? '<strong>'+value+'</strong>' : drop(i, names[i]+"に おく。いまは "+(live.digits[i] ?? "空欄"), value)+
            (ghost ? '<small class="place-ghost">見本 '+count+'</small>' : "")));
      }).join("");
      const palette = Array.from({ length: 10 }, (_, n) =>
        '<button type="button" class="quiet-button" id="place-card-'+n+'" data-place-action="card" data-digit="'+n+
        '" data-work-drag aria-pressed="'+(live.card === n)+'">'+n+'</button>').join("");
      return '<div class="place-grid">'+frames+'</div>'+
        (live.correct ? "" : '<p>数字を おしてから、わくへ。はこんでも いいよ。</p><div class="place-palette">'+palette+'</div>');
    }
    if (q.kind === "build") {
      return '<p class="place-number"><strong>'+q.number+'</strong></p><div class="place-grid">'+live.counts.map((count, i) =>
        cell(q, i, tiles(count, i, "")+'<div>'+count+'こ</div>'+
          (live.correct ? "" : '<button class="quiet-button" type="button" id="place-more-'+i+'" data-place-action="more" data-place="'+i+
            '" aria-label="'+names[i]+'に 1こ おく" aria-disabled="'+(count === 9)+'">＋</button>'+
            '<button class="quiet-button" type="button" id="place-less-'+i+'" data-place-action="less" data-place="'+i+
            '" aria-label="'+names[i]+'から 1こ もどす" aria-disabled="'+(count === 0)+'">−</button>'))).join("")+'</div>';
    }
    return '<div class="place-grid place-sum">'+q.counts.map((count, i) => cell(q, i,
      tiles(count, i, countWithHelp(i) ? "mark" : "")+counting(i)+
      '<label for="place-amount-'+i+'">'+weights[i]+'の ぶん</label><input id="place-amount-'+i+'" data-amount="'+i+
      '" type="text" inputmode="numeric" maxlength="3" autocomplete="off" value="'+live.amounts[i]+'"'+(live.correct ? ' readonly' : '')+'>')).join("")+'</div>'+
      '<p aria-label="百のぶん たす 十のぶん たす 一のぶん">'+live.amounts.map(n => n || "□").join(" ＋ ")+' ＝ '+(live.correct ? q.number : "□")+'</p>';
  }

  function line(q) {
    const aid = !live.correct && live.shown;
    const amount = q.start + live.tick * q.step;
    return '<div class="place-line"><div class="place-line-labels"><strong>'+q.start+'</strong><strong>'+q.end+'</strong></div>'+
      '<div class="place-ticks" role="group" aria-label="'+q.start+'から '+q.end+'まで 6つの あいだ">'+
      Array.from({ length: 7 }, (_, i) =>
        '<button class="quiet-button'+(aid && (live.level === 1 ? i === 0 : live.level === 3 && i === 1) ? " place-guide" : "")+
        '" type="button" id="place-tick-'+i+'" data-place-action="tick" data-tick="'+i+'" aria-label="左から '+(i+1)+'ばんめの めもり" aria-pressed="'+
        ((live.placed || aid && live.level >= 2) && i === live.tick)+'"'+(live.correct ? " disabled" : "")+'></button>').join("")+'</div></div>'+
      '<div class="place-line-input place-sum"><label for="place-amount-0">1めもり ぶんの 数</label><input id="place-amount-0" data-amount="0" type="text" inputmode="numeric" maxlength="3" value="'+live.amounts[0]+'"'+(live.correct ? ' readonly' : '')+'></div>'+
      (aid && live.level >= 2 ? '<div class="action-row"><button class="quiet-button" id="place-left" type="button" data-place-action="left" aria-disabled="'+
        (live.tick === 0)+'">← 1めもり</button><output>'+amount+'</output><button class="quiet-button" id="place-right" type="button" data-place-action="right" aria-disabled="'+
        (live.tick === 6)+'">1めもり →</button></div>' : "");
  }

  function body(q) {
    if (q.kind === "addOne") return '<div class="place-grid">'+q.counts.map((count, i) =>
      cell(q, i, tiles(count, i, ""))).join("")+'</div>'+
      '<button class="primary" type="button" id="place-add" data-place-action="add">ばらを 1こ おく</button>';
    if (q.kind === "relativeAnswer") return relativeAnswer(q);
    if (q.kind === "exchange") return exchange(q);
    if (q.kind === "line") return line(q);
    return chart(q);
  }

  function relativeAnswer(q) {
    const counting = live.shown && live.level >= 2 && !live.correct;
    const bundles = Array.from({ length: q.counts[0] }, () => 10);
    if (q.counts[1]) bundles.push(q.counts[1]);
    return '<p><strong>'+q.number+'</strong>　のこった ばら '+q.after[2]+'こ</p>'+
      '<div class="place-tens-groups" aria-label="ほどいた あとの 十の たば">'+bundles.map((n, i) => {
        const visual = tiles(n, 1, "");
        return counting ? '<button type="button" class="quiet-button" id="place-group-'+i+'" data-place-action="countGroup" data-tile="'+i+
          '" aria-label="十の たば '+n+'本の まとまり" aria-pressed="'+live.marks.includes(String(i))+'">'+visual+'</button>' :
          '<div class="place-tens-group">'+visual+'</div>';
      }).join("")+'</div>'+
      (counting ? '<p>'+live.marks.reduce((sum, i) => sum+bundles[Number(i)], 0)+'本 かぞえた</p>' : "")+
      '<div class="place-actions-grid place-sum place-relative-input">'+
      ["もとの 十のくらいの 数字", "十の たばは ぜんぶで 何本"].map((label, i) =>
        '<label class="place-cell'+(live.shown && live.focus === i ? " place-guide" : "")+'">'+label+
        '<input id="place-amount-'+i+'" data-amount="'+i+'" type="text" inputmode="numeric" maxlength="2" value="'+live.amounts[i]+'"'+
        (live.correct ? " readonly" : "")+'></label>').join("")+'</div>';
  }

  function nextExchange() {
    live.phase++;
    live.selected = [];
    live.marks = [];
    live.focus = null;
    live.shown = false;
    live.level = 0;
  }

  function render(focus) {
    const done = live.outcomes.length === stages[index].items.length;
    const q = done ? null : current();
    const lesson = host.querySelector("#place-body");
    host.querySelector("#place-progress").textContent = done ? live.outcomes.length+"もん おわり" : (live.outcomes.length+1)+" / "+q.items.length;
    if (done) {
      const solo = live.outcomes.filter(item => !item.aids.length).length;
      const actions = live.outcomes.flatMap(item => item.actions);
      lesson.innerHTML = '<div class="complete"><h3 id="place-prompt" tabindex="-1">5もん おわったね</h3>'+
        '<p>じぶんで '+solo+'もん　てだすけあり '+(live.outcomes.length-solo)+'もん</p>'+
        '<p>できた そうさ<br>じぶんで '+actions.filter(x => x === "solo").length+'かい　てだすけあり '+actions.filter(x => x === "support").length+'かい</p>'+
        '<div class="action-row"><button class="quiet-button" type="button" data-place-action="restart">もう いちど</button>'+
        (index+1 < stages.length ? '<a class="primary" href="#place/'+(index+2)+'">つぎの ステップ</a>' : '<a class="primary" href="#home">もくじへ</a>')+'</div></div>';
    } else {
      lesson.innerHTML = '<div class="question"><h3 id="place-prompt" tabindex="-1">'+prompt()+'</h3>'+body(q)+
        '<p id="place-result" class="result-slot"'+(live.correct ? ' data-kind="success"' : '')+'>'+message+'</p>'+
        '<form id="place-form" class="action-row">'+
        (canSpeak ? '<button class="quiet-button" type="button" data-place-action="read">よみあげ</button>' : "")+
        (live.correct ? '<button class="primary" id="place-next" type="button" data-place-action="next">つぎへ</button>' :
          '<button class="quiet-button" id="place-hint" type="button" data-place-action="hint" aria-controls="place-hint-text" aria-expanded="'+live.shown+'">'+
          (live.shown ? (live.level === 4 ? "ヒントを とじる" : "つぎの ヒント") : "ヒント")+'</button>'+
          (["exchange", "addOne"].includes(q.kind) ? "" : '<button class="primary" id="place-check" type="submit">たしかめる</button>'))+'</form>'+
        '<p id="place-hint-text" class="column-hint"'+(live.shown && !live.correct ? "" : " hidden")+'>'+
        (live.shown && !live.correct ? hint(q) : "")+'</p></div>';
      lesson.querySelectorAll("[data-amount]").forEach(input => input.setAttribute("form", "place-form"));
    }
    const status = host.querySelector("#place-status");
    const announcement = message || (q && live.shown && !live.correct ? hint(q) : "");
    if (status.textContent !== announcement) status.textContent = announcement;
    if (focus) (host.querySelector("#"+focus) ?? host.querySelector("#place-prompt"))?.focus({ preventScroll: true });
    store();
  }

  function verify() {
    if (live.correct) return;
    const q = current();
    const wrongWidth = q.kind === "line" && Number(live.amounts[0]) !== q.step;
    const wrong = q.kind === "line" ? wrongWidth || !live.placed || live.tick !== q.tick : firstMismatch(q) >= 0;
    if (wrong) {
      if (q.kind !== "line") live.focus = firstMismatch(q);
      useAid(Math.max(live.level, 1));
      const i = live.focus;
      message = q.kind === "line" ? (wrongWidth ? "となりあう めもりの あいだを たしかめよう。" : !live.placed ? "さきに めもりに しるしを おこう。" :
        live.tick < q.tick ? "しるしより 右を さがそう。" : "しるしより 左を さがそう。") : q.kind === "relativeAnswer" ?
        (i === 0 ? "もとの 数の まんなかを たしかめよう。" : "百から ほどいた 十の たばも あわせよう。") :
        names[i]+"を たしかめよう。"+(q.kind === "digits" && q.counts[i] === 0 ? "まとまりが ない くらいだよ。" :
          q.kind === "sum" ? "まとまり 1この 大きさも たしかめよう。" : "");
      render("place-check");
      return;
    }
    if (q.kind !== "digits") act();
    accept();
  }

  function accept() {
    live.correct = true;
    message = "できたね。";
    render("place-next");
  }

  function move(to, draggedDigit) {
    if (live.correct) return;
    const q = current();
    message = "";
    if (q.kind === "digits") {
      const digit = draggedDigit ?? live.card;
      if (digit === null) {
        message = "さきに 数字を えらぼう。";
      } else {
        live.digits[to] = digit;
        live.card = null;
        if (digit === q.answer[to] && !live.actions.some(action => action.place === to)) {
          live.actions.push({ place: to, result: live.level ? "support" : "solo" });
        }
        if (live.focus === to && digit === q.answer[to]) live.focus = null;
      }
      render("place-to-"+to);
      return;
    }
    if (live.selected.some(id => !id.startsWith(q.from+"-"))) {
      message = weights[q.from]+"の まとまりだけを えらぼう。";
      live.focus = q.from;
    } else if (live.selected.length !== q.take) {
      message = "わくには "+q.take+"こ 入れよう。";
      live.focus = q.from;
    } else if (to !== q.to) {
      message = q.take === 10 ? "大きい まとまりに するよ。左の くらいへ。" : "小さい まとまりに するよ。右の くらいへ。";
      live.focus = q.to;
    } else {
      act();
      if (q.series === "relative" || (q.series === "boundary" && live.phase+1 < q.moves.length)) {
        nextExchange();
        message = "交かん できたね。";
        render("place-prompt");
      } else accept();
      return;
    }
    useAid(Math.max(1, live.level));
    render("place-to-"+to);
  }

  function click(event) {
    const button = event.target.closest("[data-place-action]");
    if (!button || button.getAttribute("aria-disabled") === "true") return;
    const action = button.dataset.placeAction;
    const place = Number(button.dataset.place);
    message = "";
    switch (action) {
      case "read": say(prompt(), true); return;
      case "hint":
        if (live.shown && live.level === 4) live.shown = false;
        else useAid(live.shown ? live.level+1 : Math.max(1, live.level));
        break;
      case "select":
      case "mark": {
        const list = action === "select" ? live.selected : live.marks;
        const id = place+"-"+button.dataset.tile;
        const i = list.indexOf(id);
        if (i < 0) list.push(id);
        else list.splice(i, 1);
        if (action === "select") {
          live.focus = null;
          message = "わくに "+list.length+"こ。";
        } else message = names[place]+"を "+list.filter(id => id.startsWith(place+"-")).length+"こ かぞえた。";
        break;
      }
      case "add": live.added = true; act(); render("place-prompt"); return;
      case "countGroup": {
        const id = button.dataset.tile;
        live.marks = live.marks.includes(id) ? live.marks.filter(mark => mark !== id) : [...live.marks, id];
        break;
      }
      case "clear": live.selected = []; live.focus = null; break;
      case "card": live.card = Number(button.dataset.digit); break;
      case "drop": move(place); return;
      case "more": live.counts[place]++; break;
      case "less": live.counts[place]--; break;
      case "tick":
        if (live.shown && live.level >= 2 && Math.abs(Number(button.dataset.tick)-live.tick)>1) {
          message = "1めもりずつ うごかそう。";
          break;
        }
        live.tick = Number(button.dataset.tick);
        live.placed = true;
        break;
      case "left": live.tick--; live.placed = true; break;
      case "right": live.tick++; live.placed = true; break;
      case "next":
        live = newItem([...live.outcomes, { aids: live.aids, actions: live.actions.map(x => x.result ?? x) }]);
        render("place-prompt");
        host.querySelector(".lesson-panel").scrollIntoView({ block: "nearest" });
        say(prompt());
        return;
      case "restart": live = newItem(); render("place-prompt"); return;
    }
    const focus = action === "clear" ? host.querySelector("[data-place-action=select]")?.id : button.id;
    render(focus);
  }

  function route(container, requested, speak, soundAvailable, focus) {
    host = container;
    say = speak;
    canSpeak = soundAvailable;
    index = Math.min(stages.length-1, Math.max(0, requested ?? records.resume));
    live = records.stages[index] ?? newItem();
    message = live.correct ? "できたね。" : "";
    host.innerHTML = '<div class="place-lesson"><div class="unit-bar"><a class="back-link" href="#home">もくじ</a><h1>'+title+'</h1></div>'+
      '<section class="lesson-panel" aria-labelledby="stage-title"><div class="lesson-header"><h2 id="stage-title">'+stages[index].title+
      '</h2><div id="place-progress" class="progress"></div></div><div id="place-body"></div>'+
      '<p id="place-status" class="visually-hidden" role="status" aria-atomic="true"></p></section>'+
      '<details class="steps"><summary>やる ところを えらぶ</summary><div class="step-list">'+stages.map(({ title }, i) =>
        '<a class="step-button" href="#place/'+(i+1)+'"'+(i === index ? ' aria-current="step"' : '')+'>'+title+'</a>').join("")+'</div></details></div>';
    const view = host.firstElementChild;
    view.addEventListener("click", click);
    view.addEventListener("submit", event => { event.preventDefault(); verify(); });
    view.addEventListener("input", event => {
      const input = event.target;
      if (input.dataset.amount === undefined) return;
      input.value = input.value.replace(/[０-９]/g, c => String(c.charCodeAt(0)-0xff10)).replace(/[^0-9]/g, "");
      live.amounts[Number(input.dataset.amount)] = input.value;
      lessonSum();
      store();
    });
    ColumnWork.bindPlacement(view, (token, target) =>
      move(Number(target.dataset.place), token.dataset.digit === undefined ? undefined : Number(token.dataset.digit)),
      "[data-place-action=drop]");
    render(focus ? "place-prompt" : null);
    if (focus) say(prompt());
    return index;
  }

  function lessonSum() {
    const formula = host.querySelector(".place-sum + p");
    if (!formula) return;
    formula.textContent = live.amounts.map(n => n || "□").join(" ＋ ")+" ＝ □";
  }

  return { route, spoken: prompt, resumeIndex: () => records.resume };
})();
