"use strict";

const GroupLesson = (() => {
  const { title, stages, shapes, phases, prompt, check } = GroupData;
  const storageKey = "sansu-hitotsuzutsu-group-v1";
  const fresh = (outcomes = []) => ({
    outcomes, phase: 0, levels: [], level: 0, open: false, issue: "", demo: 0,
    pending: null, pairs: [], bins: [], selected: [], value: null, digits: "",
  });
  let panel, index, state, speak;
  const stage = () => LessonRuns.order(stages[index]);
  const done = () => state.outcomes.length === stage().rows.length;
  const row = () => stage().rows[state.outcomes.length];
  const spoken = () => index === undefined ? "れんしゅうを えらぼう。" : done() ?
    "この れんしゅうは おわったよ。" : prompt(stage().kind,row(),state.phase);
  const live = () => state.phase < phases(stage().kind);

  function load() {
    try { return JSON.parse(LessonRuns.storage.getItem(storageKey)) || {}; } catch { return {}; }
  }

  function save() {
    const all = load();
    all[index] = state;
    try { LessonRuns.storage.setItem(storageKey,JSON.stringify(all)); } catch {}
  }

  const feedback = {
    blank: "こたえを いれてから たしかめよう。",
    unfinishedPair: "えらんだ えと くみに なる ものを、おそう。",
    missingPair: "まだ くみに なっていない えを みよう。",
    wrongBin: "えと わくの かたちを くらべよう。もどすときは、わくの なかの えを おすよ。",
    unsorted: "うえに まだ えが あるよ。どちらの わくに いれるかな。",
    binCount: "きかれた かたちの わくだけを かぞえよう。",
    unmarked: "おさらに まだ しるしの ない ものが あるよ。",
    total: "しるしを ひとつずつ たどって かぞえよう。",
    zero: "おさらに ものが あるか、もういちど みよう。",
    tooFew: "かこんだ ものが たりないよ。わくの そとから えらぼう。",
    tooMany: "かこんだ ものが おおいよ。わくの なかの ものを おすと もどるよ。",
    inside: "その かずは わくの なかだね。こんどは わくの そとを みよう。",
    whole: "その かずは ぜんぶの かずだね。わくの そとだけを みよう。",
    remaining: "わくの そとを ひとつずつ かぞえよう。",
    relation: "くみに ならずに のこった えは あるかな。どちらに のこったか みよう。",
    order: "□の ひだりと みぎを みよう。となりに いくと ひとつ ふえるよ。",
  };
  const help = {
    mark: ["うえの えを ひとつ えらぼう。したの ○は どれでも いいよ。",
      "ぬった ○には、えが ひとつ つながる。おなじ えに ふたつ つけることは できないよ。"],
    sort: ["えの ふちを みよう。わくに おなじ かたちが あるよ。",
      "まがった ふちなら まる。かどが みっつなら さんかく。いろや おおきさが ちがっても なかまだよ。"],
    count: ["おさらの うえを はしから みよう。",
      "しるしは ひとつに ひとつ。かぞえた ものと まだの ものを わけて みよう。"],
    parts: ["かこむ かずと、てんせんの なかを みよう。",
      "えを おすと、そとから なかへ うつるよ。なかの えを おすと そとに もどるよ。"],
    compare: ["どちらかの えを ひとつ おそう。つぎに もう いっぽうの えを おそう。",
      "できた くみには、ほしと はっぱが ひとつずつ。くみが できない えを みつけよう。"],
    order: ["□の となりの かずを みよう。",
      "ひだりから じゅんに、ひとつずつ ふえるように こえに だして みよう。"],
    amount: ["きかれた ところだけを みよう。",
      "しるしや えを ひとつずつ たどると、おなじ ものを 2かい かぞえずに すむよ。"],
    relation: ["まだ くみに なっていない えを みよう。",
      "どちらにも のこらなければ おなじ。のこった ほうが おおく、もう いっぽうが すくないよ。"],
  };
  const button = (id,label,css = "",attrs = "") =>
    '<button type="button" id="group-'+id+'" data-group="'+id+'" class="'+css+'" '+attrs+'>'+label+'</button>';
  const picture = (kind,variant = "") => '<span aria-hidden="true" class="group-symbol '+kind+' '+variant+'"></span>';
  const symbolNames = { circle:"まる", triangle:"さんかく", shell:"かい", bolt:"いなずま", star:"ほし", leaf:"はっぱ", dot:"しるし" };
  const variant = i => i%3 === 1 ? "group-small" : i%3 === 2 ? "group-muted" : "";

  function tile(id,kind,i,tag = "",classes = "") {
    const label = (i+1)+"ばんめの "+symbolNames[kind]+(tag ? "、"+tag : "");
    return button(id,picture(kind,variant(i)),"group-tile "+classes,'aria-label="'+label+'"');
  }

  function slot(label,body,css = "",data = "") {
    return '<div class="group-slot '+css+'" role="group" aria-label="'+label+'" '+data+'>'+body+'</div>';
  }

  const empty = '<span class="group-empty" aria-hidden="true"></span>';
  const locked = (kind,i,highlight = false) => '<span class="group-tile group-still'+(highlight ? " group-guide" : "")+'" role="img" aria-label="'+symbolNames[kind]+'">'+picture(kind,variant(i))+'</span>';
  const guide = () => state.open && state.level === 3;
  const repeat = (length,make) => Array.from({length},(_,i) => make(i)).join("");

  function markExample() {
    return '<figure class="group-mark-example"><figcaption>みほん。はっぱを おしてから、○を おす。'+
      'どちらにも おなじ しるしが つくよ。</figcaption>'+
      '<div class="group-mark-sequence" aria-hidden="true"><span class="group-mark-step">'+picture("leaf")+
      '<span class="group-dot"></span></span><span>→</span><span class="group-mark-step group-mark-linked">'+
      '<span class="group-mark-badge">'+picture("leaf")+'<small>1</small></span>'+
      '<span class="group-dot group-filled">1</span></span></div></figure>';
  }

  function markBoard(n) {
    const missing = Array.from({length:n},(_,i)=>i).find(i=>!state.pairs.some(([a])=>a===i));
    const pieces = repeat(n,i => {
      const pair = state.pairs.find(([a])=>a===i);
      const pending = state.pending === i;
      const label = (i+1)+"ばんめの かい"+(pair ? "、くみ "+(state.pairs.indexOf(pair)+1) : "");
      const content = picture("shell",variant(i))+(pair ? '<small aria-hidden="true">'+(state.pairs.indexOf(pair)+1)+'</small>' : "");
      if (!live()) return '<span class="group-tile group-still" role="img" aria-label="'+label+'">'+content+'</span>';
      return button("left-"+i,content,
        "group-tile"+(pending ? " group-selected" : "")+(guide() && missing === i ? " group-guide" : ""),
        'aria-label="'+label+(pair ? '、おすと もどる' : "")+'" aria-pressed="'+pending+'"');
    });
    const firstEmpty = Array.from({length:n+2},(_,i)=>i).find(i=>!state.pairs.some(([,b])=>b===i));
    const marks = repeat(n+2,i => {
      const pair = state.pairs.find(([,b])=>b===i);
      const label = pair ? '、くみ '+(state.pairs.indexOf(pair)+1)+'、おすと けす' : "";
      const dot = '<span aria-hidden="true" class="group-dot'+(pair ? " group-filled" : "")+'">'+(pair ? state.pairs.indexOf(pair)+1 : "")+'</span>';
      return live() ? button("right-"+i,dot,"group-tile"+(guide() && i === firstEmpty ? " group-guide" : ""),
        'aria-pressed="'+Boolean(pair)+'" aria-label="'+(i+1)+'ばんめの まる'+label+'"') :
        '<span class="group-tile group-still" role="img" aria-label="'+(pair?'ぬった まる、くみ '+(state.pairs.indexOf(pair)+1):'あいている まる')+'">'+dot+'</span>';
    });
    const readyForMark = state.pending !== null;
    const readyToCheck = live() && state.pairs.length === n && !readyForMark;
    const cue = (active, label) => '<p class="group-label group-operation"'+
      (active ? ' data-action-cue="tap"' : '')+'>'+label+'</p>';
    return cue(live() && !readyForMark && !readyToCheck,"かいを ひとつ おす")+slot("かい",pieces)+
      cue(live() && readyForMark,"したの ○を ひとつ おす")+slot("ぬる まる",marks)+
      '<p class="group-status" role="status"'+(readyToCheck ? ' data-action-cue="action"' : '')+'>'+
      (state.phase > 0 ? "かいと ○が ひとつずつ くみに なったね。" : readyForMark ? "したの ○を おそう。" :
        readyToCheck ? "ぜんぶ くみに なったよ。「たしかめる」を おそう。" : "かいを ひとつ えらぼう。")+'</p>';
  }

  function sortBoard(pattern) {
    const target = state.bins.find(([i,bin])=>Number(pattern[i])!==bin)?.[0] ??
      [...pattern].findIndex((_,i)=>!state.bins.some(([j])=>i===j));
    const pieces = [...pattern].map((shape,i) => {
      const kind = Number(shape) ? "triangle" : "circle";
      if (state.bins.some(([j])=>i===j)) return empty;
      return tile("pick-"+i,kind,i,state.pending===i ? "えらんだ" : "",
        (state.pending===i ? "group-selected " : "")+(guide() && target===i ? "group-guide" : ""));
    }).join("");
    const bins = shapes.map((name,bin) => {
      const kind = bin ? "triangle" : "circle";
      const contents = state.bins.filter(([,b])=>bin===b).map(([i])=>{
        const actual = Number(pattern[i]) ? "triangle" : "circle";
        return state.phase === 0 ? tile("return-"+i,actual,i,"おすと もどる",guide() && target===i ? "group-guide" : "") : locked(actual,i);
      }).join("");
      const now = state.phase === bin+1 && live();
      const heading = state.phase === 0 ? button("bin-"+bin,picture(kind)+'<span>'+name+'の わくへ</span>',"quiet-button group-bin-button") :
        '<p class="group-label">'+picture(kind)+'<span>'+name+'の わく</span></p>';
      return '<div class="group-tray'+(now?' group-current':'')+'">'+heading+slot(name+"の わく",contents)+'</div>';
    }).join("");
    return (state.phase === 0 ? slot("わける かたち",pieces)+'<p class="group-status" role="status">'+
      (state.pending !== null ? "いれる わくを おそう。" : target === -1 || state.bins.length===pattern.length ? "わくに ぜんぶ いれたら、たしかめよう。" : "うえの えを ひとつ えらぼう。")+'</p>' : "")+bins;
  }

  function countBoard(n) {
    const first = Array.from({length:n},(_,i)=>i).find(i=>!state.selected.includes(i)) ?? state.selected[0];
    const contents = repeat(n,i => {
      const marked = state.selected.includes(i);
      const visual = picture("bolt",variant(i))+(marked ? '<span class="group-tick" aria-hidden="true">✓</span>' : "");
      return state.phase === 0 ? button("pick-"+i,visual,
        "group-tile"+(marked ? " group-selected" : "")+(guide() && first===i ? " group-guide" : ""),
        'aria-pressed="'+marked+'" aria-label="'+(i+1)+'ばんめの いなずま"') :
        '<span class="group-tile group-still'+(guide() && first===i ? " group-guide" : "")+'" role="img" aria-label="しるしの ついた いなずま">'+visual+'</span>';
    });
    return '<div class="group-tray'+(guide() && n===0 ? " group-guide" : "")+'">'+
      '<p class="group-label">おさら</p>'+slot(n?"おさらの なか":"なにも ない おさら",contents)+'</div>';
  }

  function partsBoard([n,withFrame,side]) {
    const firstOutside = Array.from({length:n},(_,i)=>i).find(i=>!state.selected.includes(i));
    const pictures = inside => repeat(n,i => {
      if (state.selected.includes(i) !== inside) return "";
      if (state.phase !== 0) return locked("shell",i,guide() && !inside && i===firstOutside);
      const guided = guide() && (state.issue==="tooMany" ? inside && state.selected.at(-1)===i : !inside && firstOutside===i);
      return tile("pick-"+i,"shell",i,inside?"おすと そとへ":"おすと かこむ",guided?"group-guide":"");
    });
    const tray = (inside) => {
      const label = inside ? "わくの なか" : "わくの そと";
      const css = inside ? " group-enclosure" : state.phase === 1 ? " group-current" : "";
      return '<div class="group-tray'+css+'"><p class="group-label">'+label+'</p>'+slot(label,pictures(inside))+'</div>';
    };
    return '<p class="group-label">ぜんぶで '+n+'こ</p><div class="group-halves">'+[!side,Boolean(side)].map(tray).join("")+'</div>';
  }

  function compareBoard([left,right]) {
    const side = (kind,n,column) => {
      const first = Array.from({length:n},(_,i)=>i).find(i=>!state.pairs.some(pair=>pair[column]===i));
      const pieces = repeat(n,i => {
        if (state.pairs.some(pair=>pair[column]===i)) return "";
        const pending = state.pending === column+"-"+i;
        if (state.phase !== 0) return locked(kind,i,guide() && i===first);
        return tile((column?"right":"left")+"-"+i,kind,i,pending?"えらんだ":"",
          pending ? "group-selected" : guide() && i===first ? "group-guide" : "");
      });
      return '<div class="group-tray"><p class="group-label">'+picture(kind)+symbolNames[kind]+'</p>'+slot("くみになっていない "+symbolNames[kind],pieces)+'</div>';
    };
    const pairs = state.pairs.map(([a,b],i)=>'<span id="group-pair-'+i+'" class="group-pair" role="img" aria-label="'+
      (i+1)+'ばんめの くみ、ほしと はっぱ">'+picture("star",variant(a))+picture("leaf",variant(b))+'</span>').join("");
    return '<div class="group-halves">'+side("star",left,0)+side("leaf",right,1)+'</div>'+
      '<p class="group-label">できた くみ</p>'+slot("できた くみ",pairs,"group-pairs")+
      (state.phase === 0 ? '<p class="group-status" role="status">'+
      (state.pairs.length===Math.min(left,right) ? "くみが できたら、たしかめよう。" : state.pending === null ? "ほしと はっぱで くみを つくろう。" : state.pending.startsWith("0") ? "はっぱを えらぼう。" : "ほしを えらぼう。")+'</p>' : "");
  }

  function numberBoard() {
    return '<div class="group-number"><label for="group-number-input">こたえ</label>'+
      '<input id="group-number-input" type="text" inputmode="numeric" maxlength="2" autocomplete="off" value="'+state.digits+
      '"'+(live() ? "" : " readonly")+'></div>'+
      (live() ? '<div class="group-keys" role="group" aria-label="すうじの ボタン">'+
      repeat(10,i=>button("digit-"+i,i,"quiet-button"))+button("erase","けす","quiet-button")+'</div>' : "");
  }

  function orderBoard([begin,gap]) {
    const spoken = Array.from({length:5},(_,i)=>i===gap ? "□" : begin+i).join("、");
    return slot("ひだりから ふえる かずの ならび",repeat(5,i=>'<span class="group-order-cell'+
      (guide() && Math.abs(gap-i)===1 ? " group-guide" : "")+'">'+
      (gap===i ? live() ? '<span role="img" aria-label="あいている ところ">□</span>' : state.digits : begin+i)+'</span>'),"group-order",'data-read-question data-read-text="'+spoken+'"');
  }

  function relationBoard() {
    const relation = row()[2] ? "すくない" : "おおい";
    return '<div class="group-relation" role="group" aria-label="どちらが '+relation+'？">'+
      [[1,"ほしが "+relation],[0,"おなじ かず"],[-1,"はっぱが "+relation]].map(([value,label],i)=>
        live() ? button("relation-"+i,label,"option",'aria-pressed="'+(state.value===value)+'"') :
        state.value===value ? '<strong>'+label+'</strong>' : "").join("")+'</div>';
  }

  function example(kind) {
    const step = state.demo;
    const sample = (shape,n)=>repeat(n,i=>locked(shape,i));
    let diagram, message;
    if (kind === "sort") {
      const pieces = (step < 1 ? locked("triangle",1) : empty)+(step < 2 ? locked("circle",2) : empty);
      diagram = slot("わける え",pieces)+
        '<div class="group-halves"><div class="group-tray"><p>まる</p>'+slot("まる",step===2 ? sample("circle",1) : "")+
        '</div><div class="group-tray"><p>さんかく</p>'+slot("さんかく",step ? sample("triangle",1) : "")+'</div></div>';
      message = ["かどが みっつの えを みつけよう。","さんかくの わくへ。つぎは まるを うつそう。","ふちの かたちで わけられたね。"][step];
    } else if (kind === "compare") {
      diagram = slot("くみに していない え",sample("star",2-step)+sample("leaf",3-step))+
        slot("できた くみ",repeat(step,()=>'<span class="group-pair">'+picture("star")+picture("leaf")+'</span>'),"group-pairs");
      message = ["ほしと はっぱを ひとつずつ えらぶよ。","この くみも ひとつずつ。もう ひとくみ つくろう。","はっぱが 1こ のこったね。はっぱの ほうが おおいよ。"][step];
    } else if (kind === "parts") {
      diagram = '<div class="group-halves"><div class="group-tray group-enclosure"><p>かこむ</p>'+slot("わくの なか",sample("bolt",step))+
        '</div><div class="group-tray"><p>のこり</p>'+slot("わくの そと",sample("bolt",3-step))+'</div></div>';
      message = ["ぜんぶで 3こ。2こ かこむよ。","1こが なかへ うつったよ。","なかは 2こ。そとに のこったのは 1こだね。"][step];
    } else if (kind === "order") {
      diagram = slot("かずの ならび",'<span class="group-order-cell">3</span><span class="group-order-cell">'+
        (step===2?"4":"□")+'</span><span class="group-order-cell">5</span>',"group-order");
      message = ["3の つぎを かんがえよう。","3から ひとつ ふえる かずだよ。","3、4、5。4を いれると つながったね。"][step];
    } else {
      diagram = slot("え",sample("leaf",2))+slot("ぬる まる",repeat(3,i=>'<span class="group-tile group-still" role="img" aria-label="'+
        (i<step ? "ぬった まる" : "あいている まる")+'"><span class="group-dot'+(i<step?" group-filled":"")+'"></span></span>'));
      message = ["はっぱに ひとつずつ ○を ぬろう。まだ ぬった ○は ないよ。","はっぱ ひとつに ○ ひとつ。","はっぱ 2こと ぬった ○ 2こ。おなじ かずだね。"][step];
    }
    return '<p>べつの れい</p><div class="group-example" aria-live="polite">'+diagram+'<p>'+message+'</p></div>'+
      button("demo",step===2?"はじめから みる":"つぎの てを みる","quiet-button");
  }

  function hint(kind) {
    const guideKind = state.phase === 0 ? kind : kind === "compare" ? "relation" : "amount";
    if (state.level === 4) return example(kind);
    const hintText = state.level === 1 ? feedback[state.issue] || help[guideKind][0] :
      state.level === 2 ? help[guideKind][1] :
      kind === "order" ? "てんせんの かずを てがかりに、□の かずを かんがえよう。" :
      kind === "count" && row() === 0 ? "てんせんで おさらを かこんだよ。なにも ない ときの かずを かんがえよう。" :
      state.phase === 0 ? "てんせんや わくを てがかりに、はじめの ひとつを ためそう。" :
      "はじめの ひとつを ゆびで さして、たどってみよう。";
    return '<p>'+hintText+'</p>'+button("more",state.level===3?"べつの れい":"つぎの ヒント","quiet-button");
  }

  const boards = {mark:markBoard, sort:sortBoard, count:countBoard, parts:partsBoard, compare:compareBoard, order:orderBoard};

  function render(target) {
    const { kind, title: heading, rows } = stage();
    const self = state.outcomes.filter(levels=>levels.every(level=>level===0)).length;
    const number = kind === "order" || state.phase > 0 && kind !== "mark" && kind !== "compare";
    const canUndo = state.pending !== null || state.pairs.length > 0;
    const actions = live() ? button("check","たしかめる","primary")+
      (canUndo && state.phase === 0 ? button("undo","ひとつ もどす","quiet-button") : "")+
      button("hint",state.open?"ヒントを とじる":"ヒント","quiet-button",'aria-expanded="'+state.open+'" aria-controls="group-help"') :
      button("next","つぎへ","primary");
    panel.innerHTML = '<a class="back-link" href="#group">れんしゅうを えらぶ</a><h2 id="stage-title" tabindex="-1">'+heading+'</h2>'+
      (done() ? '<h3 id="group-prompt" tabindex="-1">'+spoken()+'</h3><p>じぶんで '+self+'もん ／ てだすけあり '+
        (state.outcomes.length-self)+'もん</p>'+(stages[index+1]?'<a href="#group/'+(index+2)+'">つぎの れんしゅうへ</a>':"") :
        '<p class="group-label">'+(state.outcomes.length+1)+' / '+rows.length+'もん</p>'+
        '<h3 id="group-prompt" tabindex="-1">'+spoken()+'</h3>'+
        (kind === "mark" && !state.outcomes.length && state.phase === 0 && state.pending === null &&
          !state.pairs.length && !state.open ? markExample() : "")+boards[kind](row())+
        (kind === "compare" && state.phase > 0 ? relationBoard() : number ? numberBoard() : "")+
        '<p id="group-feedback" class="group-status" tabindex="-1" role="status">'+(feedback[state.issue] || "")+'</p>'+
        '<div class="group-actions">'+actions+'</div>'+
        (live()?'<div id="group-help" tabindex="-1"'+(state.open?"":" hidden")+'>'+(state.open?hint(kind):"")+'</div>':""));
    if (target) {
      const fallback = panel.querySelector(".group-tile[data-group]:not([data-group^=return]), #group-check");
      (panel.querySelector(target) || fallback)?.focus({preventScroll:true});
    }
  }

  function selectMatch(kind,side,i) {
    const column = side === "left" ? 0 : 1;
    const used = state.pairs.findIndex(pair=>pair[column]===i);
    if (used >= 0) {
      if (kind === "mark") state.pairs.splice(used,1);
      return;
    }
    if (kind === "mark") {
      if (column === 0) state.pending = state.pending === i ? null : i;
      else if (state.pending === null) state.issue = "unfinishedPair";
      else {
        state.pairs.push([state.pending,i]);
        state.pending = null;
      }
      return;
    }
    const token = column+"-"+i;
    if (state.pending === token) state.pending = null;
    else if (state.pending === null || state.pending.startsWith(String(column))) state.pending = token;
    else {
      const other = Number(state.pending.split("-")[1]);
      state.pairs.push(column ? [other,i] : [i,other]);
      state.pending = null;
    }
  }

  function enterDigits(raw) {
    state.digits = raw.normalize("NFKC").replace(/[^0-9]/g,"").slice(0,2);
    state.value = state.digits === "" ? null : Number(state.digits);
  }

  function handle(event) {
    const control = event.target.closest("[data-group]");
    if (!control || done()) return;
    const { kind } = stage();
    const [action,text] = control.dataset.group.split("-");
    const n = Number(text);
    let focus = "#"+control.id;
    let announce = false;
    let landed = "";
    if (!["hint","more","demo","check"].includes(action)) state.issue = "";
    switch (action) {
      case "pick":
        if (kind === "sort") {
          state.pending = state.pending === n ? null : n;
        } else if (state.selected.includes(n)) {
          state.selected = state.selected.filter(i=>i!==n);
        } else state.selected.push(n);
        if (kind === "parts") landed = focus;
        break;
      case "bin":
        if (state.pending === null) break;
        focus = "#group-pick-"+(state.pending+1);
        landed = "#group-return-"+state.pending;
        state.bins.push([state.pending,n]);
        state.pending = null;
        break;
      case "return":
        state.bins = state.bins.filter(([i])=>i!==n);
        state.pending = null;
        focus = "#group-pick-"+n;
        break;
      case "left":
      case "right": {
        const before = state.pairs.length;
        selectMatch(kind,action,n);
        if (state.pairs.length > before) {
          landed = kind === "compare" ? "#group-pair-"+before : focus;
        } else if (kind === "mark" && action === "left" && state.pending !== null) {
          const emptyMark = Array.from({length:row()+2},(_,i)=>i).find(i=>!state.pairs.some(([,b])=>b===i));
          focus = "#group-right-"+emptyMark;
        }
        break;
      }
      case "digit": enterDigits(state.digits+n); break;
      case "erase": enterDigits(state.digits.slice(0,-1)); break;
      case "relation": state.value = [1,0,-1][n]; break;
      case "undo":
        if (state.pending !== null) state.pending = null;
        else state.pairs.pop();
        break;
      case "check": {
        state.issue = check(kind,row(),state);
        if (state.issue) {
          if (state.issue !== "blank") {
            state.level = Math.max(1,state.level);
            state.open = true;
          }
          focus = "#group-feedback";
          announce = true;
          break;
        }
        state.levels.push(kind === "mark" && !state.outcomes.length ? Math.max(1,state.level) : state.level);
        state.phase++;
        Object.assign(state,{level:0, open:false, demo:0, pending:null});
        if (live()) Object.assign(state,{digits:"",value:null});
        focus = "#group-prompt";
        announce = true;
        break;
      }
      case "hint": state.open = !state.open; state.level = Math.max(1,state.level); break;
      case "more": state.level = Math.min(4,state.level+1); focus = "#group-help"; break;
      case "demo": state.demo = (state.demo+1)%3; break;
      case "next": state = fresh([...state.outcomes,state.levels]); focus = "#group-prompt"; announce = true; break;
    }
    save();
    render(focus);
    if (landed) panel.querySelector(landed)?.classList.add("group-landed");
    if (announce) speak(feedback[state.issue] || spoken());
  }

  function route(app, stageIndex, say, shouldFocus) {
    index = stageIndex;
    speak = say;
    app.innerHTML = '<section class="group-lesson lesson-panel" aria-label="'+title+'"></section>';
    panel = app.firstElementChild;
    if (index === undefined) {
      const saved = load();
      panel.innerHTML = '<a class="back-link" href="#home">もくじへ</a><h2 id="stage-title" tabindex="-1">'+title+'</h2>'+
        '<ul class="group-menu">'+stages.map(({ title, rows },i)=>'<li><a href="#group/'+(i+1)+'">'+title+'</a> <small>'+
          (saved[i]?.outcomes.length || 0)+' / '+rows.length+'もん</small></li>').join("")+'</ul>';
      if (shouldFocus) panel.querySelector("#stage-title").focus({preventScroll:true});
      return null;
    }
    index = Math.max(0,Math.min(stages.length-1,index));
    state = load()[index] || fresh();
    panel.addEventListener("click",handle);
    panel.addEventListener("input",event=>{
      if (event.target.id !== "group-number-input") return;
      enterDigits(event.target.value);
      if (event.target.value !== state.digits) event.target.value = state.digits;
      save();
    });
    panel.addEventListener("keydown",event=>{
      if (event.key !== "Enter" || event.isComposing || event.target.id !== "group-number-input") return;
      event.preventDefault();
      panel.querySelector("#group-check")?.click();
    });
    render(shouldFocus ? "#stage-title" : "");
    if (shouldFocus) speak(spoken());
    return index;
  }

  return { route, spoken };
})();
