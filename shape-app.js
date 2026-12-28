"use strict";

const ShapeLesson = (() => {
  const { title, stages, problem, coverage, edgeKey, cornerNames, cellName, dotName, sectors, lineSegments } = ShapeData;
  const key = "sansu-hitotsuzutsu-shape-v1";
  const fresh = (outcomes = []) => ({
    outcomes, phase: 0, levels: [], level: 0, open: false, demo: false, error: "", issue: "",
    tray: [], pieces: [], turn: 0, edges: [], start: null, count: null,
    modelStep: 0, modelClosed: false, modelUsed: false, modelError: false,
  });
  function load() {
    try { return JSON.parse(LessonRuns.storage.getItem(key)) || {}; } catch { return {}; }
  }
  let panel, index, state, speak, stroke, suppressClick;
  const stage = () => stages[index];
  const finished = () => state.outcomes.length === stage().rows.length;
  const current = () => problem(stage(), state.outcomes.length);
  const phases = q => q.kind === "take" || q.kind === "sticks" ? 2 : 1;
  const firstModel = () => !LessonRuns.ordinal && !state.outcomes.length && state.phase === 0 && !state.modelClosed;
  const prompt = q => state.phase === phases(q) ? "できたよ。" : state.phase === 0 ? q.prompt :
    q.kind === "take" ? "トレーの さんかくは なんまい？" : "しるしを つけた ぼうは なんぼん？";
  const spoken = () => index === undefined ? "れんしゅうを えらぼう。" :
    finished() ? "この れんしゅうは おわったよ。" : firstModel() ? "べつの れいで、やりかたを みよう。" : prompt(current());

  function save() {
    const all = load();
    all[index] = state;
    try { LessonRuns.storage.setItem(key, JSON.stringify(all)); } catch {}
  }

  const help = {
    take: ["かたちの なかの さかいめを みよう。", "むきが ちがっても、さんかく ひとつで 1まい。トレーで 1まいずつ かぞえよう。"],
    turn: ["さんかくの まがった かどと わくの かどを みよう。", "まわすと かどの ばしょが かわるよ。おく まえに、わくと おなじ むきに しよう。"],
    build: ["わくの へりと、まだ あいている ところを みよう。", "ななめの へりには さんかくの ながい へん。まっすぐの へりには みじかい へんを あわせよう。"],
    sticks: ["そとの ぼうと なかの ぼうを みよう。", "ふたつの かたちが つかう ぼうにも、しるしは ひとつだけ。"],
    dots: ["みほんと じぶんの てんで、おなじ れつを みよう。", "みほんの せんの はしを ふたつ さがすよ。どちらの はしから むすんでも おなじ せんだよ。"],
    count: ["うつした もの、しるしの ある ものを みよう。", "ひとつ ずつ ゆびで たどって かぞえよう。おなじ ものは 1かいだけ。"],
  };
  const feedback = {
    take: "まだ トレーへ うつせる さんかくが あるよ。",
    turn: "わくの かどと さんかくの かどを そろえよう。",
    outside: "わくから はみ出ているよ。ばしょや むきを かえよう。",
    gap: "わくの なかに すきまが あるよ。まだ おける ところを さがそう。",
    overlap: "さんかくが かさなるよ。あいている ところに おこう。",
    full: "トレーに さんかくが ないよ。「ひとつ もどす」で おきなおせるよ。",
    sticks: "まだ しるしの ない ぼうが あるよ。なかの ぼうも みよう。",
    short: "みほんに あって、まだ むすんで いない てんが あるよ。",
    wrong: "みほんに ない せんが あるよ。おなじ てんを もういちど むすぶと きえるよ。",
    missing: "ぼうの りょうはしの てんを えらぼう。",
    count: "ひとつ ずつ かぞえよう。おなじ ものは 1かいだけだよ。",
    start: "まず、図を うごかして みよう。",
    choose: "かぞえた かずを えらぼう。",
  };
  const button = (id, label, kind = "", attrs = "") =>
    '<button type="button" id="shape-'+id+'" data-shape="'+id+'" class="'+kind+'" '+attrs+'>'+label+'</button>';
  const svg = (width, height, content) =>
    '<svg viewBox="0 0 '+width+' '+height+'" aria-hidden="true" focusable="false">'+content+'</svg>';

  const corners = cell => {
    const x = 50 * (cell % 3), y = 50 * Math.floor(cell / 3);
    return [[x, y], [x+50, y], [x+50, y+50], [x, y+50]];
  };
  function triangle([cell, turn], css) {
    const vertices = corners(cell);
    const points = [(turn+3)%4, turn, (turn+1)%4].map(i => vertices[i].join(",")).join(" ");
    return '<polygon class="'+css+'" points="'+points+'"/>';
  }
  function line([x1, y1], [x2, y2], css) {
    return '<line class="'+css+'" x1="'+x1+'" y1="'+y1+'" x2="'+x2+'" y2="'+y2+'"/>';
  }
  function boundary(pieces) {
    const outline = new Map();
    for (const [cell, turn] of pieces) {
      const points = corners(cell);
      const center = [points[0][0]+25, points[0][1]+25];
      for (const side of sectors[turn]) {
        const a = points[side], b = points[(side+1)%4];
        for (const [from, to] of [[a,b], [b,center], [center,a]]) {
          const id = [from.join(","),to.join(",")].sort().join(":");
          if (outline.has(id)) outline.delete(id);
          else outline.set(id, [from,to]);
        }
      }
    }
    return Array.from(outline.values(), ([a,b]) => line(a,b,"shape-outline")).join("");
  }

  function tileBoard(q) {
    const taking = q.kind === "take";
    const live = state.phase === 0;
    const pending = q.row.findIndex((_,i) => !state.tray.includes(i));
    const placed = coverage(state.pieces);
    const missing = q.row.find(piece => coverage([piece]).some(part => !placed.includes(part)));
    const preview = live && state.open && state.level === 3;
    const tiles = taking
      ? q.row.map((piece,i) => state.tray.includes(i) ? "" : triangle(piece, preview && i === pending ? "shape-guide" : "shape-tile")).join("")
      : state.pieces.map(piece => triangle(piece,"shape-tile")).join("") +
        (preview && missing ? triangle(missing,"shape-ghost") : "");
    const grid = [line([50,0],[50,100],"shape-grid"), line([100,0],[100,100],"shape-grid"),
      line([0,50],[150,50],"shape-grid")].join("");
    const controls = taking ? q.row.map(([cell,turn],i) => {
      const [x,y] = corners(cell)[turn];
      const style = 'style="--x:'+((x + (turn === 0 || turn === 3 ? 12 : -12))/1.5)+'%;--y:'+
        (y + (turn < 2 ? 12 : -12))+'%"';
      return live && !state.tray.includes(i) ? button("take-"+i, "", "shape-pick",
        style+' aria-label="'+cellName(cell)+'、かどが '+cornerNames[turn]+'の さんかくを トレーへ"') : "";
    }).join("") : Array.from({length:6}, (_,cell) => {
      const inFrame = q.row.some(([slot]) => slot === cell);
      const sides = ["うえ","みぎ","した","ひだり"];
      const frameSides = [...new Set(q.row.filter(([slot]) => slot === cell).flatMap(([,turn]) => sectors[turn]))]
        .sort().map(side => sides[side]).join("と");
      const inside = state.pieces.filter(([slot]) => slot === cell).map(([,turn]) => cornerNames[turn]).join("、");
      const label = cellName(cell)+(inFrame ? "、わくは "+frameSides+"の へんを ふくむ" : "、わく なし")+(inside ? "、おいた かど "+inside : "");
      return live ? button("put-"+cell,"","shape-cell",'aria-label="'+label+'"') : "";
    }).join("");
    return '<div class="shape-tiles" role="group" aria-label="'+(taking ? "さんかくを うつす かたち" : "さんかくを おく わく")+'">'+
      svg(150,100,grid+tiles+boundary(q.row))+(taking ? controls : '<div class="shape-cells">'+controls+'</div>')+'</div>';
  }

  function tiles(q) {
    const taking = q.kind === "take";
    if (taking) {
      return tileBoard(q)+'<div class="shape-tray" role="group" aria-label="うつした さんかくの トレー">'+
        state.tray.map(i => '<span role="img" aria-label="かどが '+cornerNames[q.row[i][1]]+'の さんかく">'+
          svg(50,50,triangle([0,q.row[i][1]],"shape-tile"))+'</span>').join("")+'</div>';
    }
    const available = q.row.length-state.pieces.length;
    const label = available > 0 ? "さんかくの かどが "+cornerNames[state.turn] : "トレーは から";
    const piece = '<span class="shape-piece" role="img" aria-label="'+label+'">'+
      svg(50,50,available ? triangle([0,state.turn],"shape-tile") : "")+'</span>';
    return '<div class="shape-tools">'+piece+(state.phase === 0 ? button("rotate","まわす","quiet-button") : "")+
      '<span role="status">'+label+'</span></div>'+tileBoard(q);
  }

  const point = dot => [26+50*(dot%3), 26+50*Math.floor(dot/3)];
  const drawEdge = (id,css) => line(...id.split(":").map(n => point(Number(n))),css);
  function dotGrid() {
    return Array.from({length:9},(_,dot) => {
      const [x,y] = point(dot);
      return '<circle class="shape-dot" cx="'+x+'" cy="'+y+'" r="4"/>';
    }).join("");
  }
  function dotBoard(q, model = false) {
    const reference = q.row.map(([a,b]) => edgeKey(a,b));
    const actual = model || q.kind === "sticks" ? reference : [];
    const drawn = q.kind === "dots" ? lineSegments(state.edges) : new Set(state.edges);
    const guide = !model && state.open && state.level === 3 &&
      (q.kind === "dots" ? [...lineSegments(reference)] : reference).find(id => !drawn.has(id));
    const tracing = !model && q.kind === "dots" && state.phase === 0;
    const segments = actual.map(id => drawEdge(id,"shape-line")).join("")+
      (!model ? state.edges.map(id => drawEdge(id,"shape-line-marked")).join("") : "")+
      (guide ? drawEdge(guide,"shape-line-guide") : "");
    const dots = dotGrid();
    const preview = tracing ? '<line class="shape-line-guide shape-drag-preview" visibility="hidden"/>' : '';
    const controls = Array.from({length:9},(_,dot) => {
      const neighbors = state.edges.map(id => id.split(":").map(Number)).filter(pair => pair.includes(dot))
        .map(pair => dotName(pair.find(n => n !== dot)));
      return button("dot-"+dot,"","shape-point",'aria-pressed="'+(state.start === dot)+'" aria-label="'+dotName(dot)+
        (neighbors.length ? "、むすんだ てん "+neighbors.join(" と ") : "")+'"');
    }).join("");
    const label = q.row.map(([a,b]) => dotName(a)+" と "+dotName(b)).join("。");
    const boardLabel = q.kind !== "sticks" ? "てんを むすぶ ところ" : state.phase === 0 ? "ぼうの てん" : "しるしの ある ぼう。"+label;
    return '<div class="shape-dots'+(tracing ? ' shape-trace-surface' : '')+'" '+(model ? 'role="img" aria-label="みほん。'+label+'"' :
      'role="'+(state.phase === 0 ? "group" : "img")+'" aria-label="'+boardLabel+'"')+'>'+
      svg(152,152,segments+preview+dots)+(!model && state.phase === 0 ? '<div class="shape-points">'+controls+'</div>' : '')+'</div>';
  }

  function lines(q) {
    return q.kind === "sticks" ? dotBoard(q) :
      '<div class="shape-pair"><div><p>みほん</p>'+dotBoard(q,true)+'</div><div><p>じぶんの かたち</p>'+dotBoard(q)+'</div></div>';
  }

  function hint(q) {
    const counting = state.phase === 1 && phases(q) === 2;
    if (state.level <= 2) {
      const specific = state.level === 1 && !counting && ["outside","overlap","gap","missing","wrong"].includes(state.issue);
      return '<p>'+(specific ? feedback[state.issue] : help[counting ? "count" : q.kind][state.level-1])+'</p>'+
        button("more","つぎの ヒント","quiet-button");
    }
    if (state.level === 3) {
      return '<p>'+(counting ? "からだに ちかい ほうから、ゆびで ひとつ ずつ たどって みよう。" :
        q.kind === "take" ? "はじめの さんかくに てんせんを つけたよ。トレーに うつそう。" :
        "てんせんは ひとつぶんの みほん。ほかの ところも じぶんで ためそう。")+'</p>'+button("more","べつの れい","quiet-button");
    }
    const useLines = q.kind === "dots" || q.kind === "sticks";
    const example = useLines
      ? svg(100,60,line([18,42],[48,14],state.demo ? "shape-line-marked" : "shape-line")+
          line([48,14],[83,42],"shape-line")+'<circle cx="18" cy="42" r="4"/><circle cx="48" cy="14" r="4"/><circle cx="83" cy="42" r="4"/>')
      : q.kind === "take"
        ? svg(100,50,triangle([0,0],"shape-tile")+triangle([state.demo ? 1 : 0,2],"shape-tile"))
        : svg(100,50,triangle(state.demo ? [1,3] : [0,0],"shape-tile")+boundary([[1,3]]));
    return '<div class="shape-example"><p>べつの れい</p>'+example+
      (state.demo ? '<p>'+(useLines ? "てんと てんの あいだに 1ぽん。はしが ほかの ぼうと つながっていても、この ぼうは 1ぽん。" :
        q.kind === "take" ? "さかいめで わけても、さんかくの まいすうは おなじ。1まいと 1まいで 2まい。" :
        "わくと おなじ むきに まわして うつしたよ。ながい へんまで ぴったり あうね。")+'</p>' : '')+
      button("demo",state.demo ? "はじめを みる" : useLines ? "しるしを つける" : q.kind === "take" ? "1まい うつす" : "まわして おく","quiet-button")+'</div>';
  }

  function countChoices(q) {
    const total = q.row.length;
    const first = Math.max(1,total-2);
    return '<div class="shape-count" role="group" aria-label="かぞえた かず">'+
      Array.from({length:4},(_,i) => {
        const n = first+i;
        return button("count-"+n,n,"option",'aria-pressed="'+(state.count === n)+'"');
      }).join("")+'</div>';
  }

  const exampleDots = [2,7];
  function dotStarter(step) {
    const [a,b] = exampleDots;
    const target = exampleDots[step];
    const edge = edgeKey(a,b);
    const control = (i) => button("modeldot-"+i,"","shape-point"+(i === target ? " shape-model-target" : ""),
      'aria-label="'+dotName(i)+'" aria-pressed="'+(step === 1 && i === a)+'"');
    return '<div class="shape-model-pair"><div>みほん<div class="shape-dots" role="img" aria-label="'+
      dotName(a)+'と'+dotName(b)+'が つながっている">'+svg(152,152,drawEdge(edge,"shape-line")+dotGrid())+
      '</div></div><div>じぶんの ず<div class="shape-dots" role="group" aria-label="みほんと おなじ てんを おす">'+
      svg(152,152,(step === 2 ? drawEdge(edge,"shape-line-marked") : "")+dotGrid())+
      (step < 2 ? '<div class="shape-points">'+Array.from({length:9},(_,i)=>control(i)).join("")+'</div>' : "")+
      '</div></div></div><p role="status">'+(state.modelError ? "みほんと おなじ ばしょを さがそう。" :
        step === 0 ? "じぶんの ずの みぎうえを おそう。" : step === 1 ? "つぎは、したの れつの まんなか。" : "おなじ ばしょに せんが できたね。")+'</p>';
  }

  function starterModel(kind) {
    const step = state.modelStep;
    if (kind === "dots") return '<section class="shape-starter" aria-label="べつの れい">'+dotStarter(step)+
      '<div class="shape-actions">'+button("modelclose","もんだいへ",step === 2 ? "primary" : "quiet-button")+
      (step === 2 ? button("modelagain","みほんを はじめから","quiet-button") : "")+'</div></section>';
    const notes = {
      take: ["さかいめで 分けると、さんかくは 2まい。", "1まいを おして、トレーへ。", "もう 1まいも うつす。ばしょが かわっても 2まい。"],
      turn: ["わくの かどと、さんかくの かどを みる。", "『まわす』を 1回 おすと、かどの むきが あう。", "あう ばしょを おすと、わくに ぴったり おける。"],
      build: ["あいている わくを みる。まず 1まいを おく。", "ななめの へんの となりに、もう 1まい。", "へんが ぴったり つながって、すきまは ない。"],
      sticks: ["ぼうを 1ぽん みつける。てんが りょうはし。", "てんを ひとつ おす。", "もう いっぽうの てんを おすと、その ぼうに しるしが つく。"],
    }[kind];
    let drawing;
    if (kind === "take") drawing = triangle([step>0 ? 1 : 0,0],"shape-tile")+triangle([step===2 ? 1 : 0,2],"shape-tile");
    else if (kind === "turn") drawing = boundary([[1,3]])+triangle([step===2 ? 1 : 0,step ? 3 : 2],"shape-tile");
    else if (kind === "build") drawing = boundary([[1,0],[1,2]])+(step ? triangle([1,0],"shape-tile") : "")+
      (step===2 ? triangle([1,2],"shape-tile") : "");
    else {
      const points = [[20,38],[65,15],[90,38]];
      const dots = points.map(([x,y],i)=>'<circle class="shape-dot" cx="'+x+'" cy="'+y+'" r="'+(step===1 && i===0 ? 7 : 4)+'"/>').join("");
      const edge = cls=>line(points[0],points[1],cls);
      drawing = edge(step===2 ? "shape-line-marked" : "shape-line")+line(points[1],points[2],"shape-line")+dots;
    }
    const steps = {
      take:["1まいを はこぶ","もう 1まいを はこぶ"],
      turn:["まわす","わくに おく"],
      build:["1まい おく","もう 1まい おく"],
      sticks:["はじめの てんを みる","つぎの てんに つなぐ"],
    };
    return '<figure class="shape-starter"><figcaption>べつの れい</figcaption>'+svg(104,50,drawing)+
      '<p role="status">'+notes[step]+'</p><div class="shape-actions">'+
      (step < 2 ? button("model",steps[kind][step],"primary") : "")+
      button("modelclose","もんだいへ",step === 2 ? "primary" : "quiet-button")+
      (step === 2 ? button("modelagain","みほんを はじめから","quiet-button") : "")+'</div></figure>';
  }

  function render(focus) {
    const q = finished() ? null : current();
    const live = q && state.phase < phases(q);
    const done = state.outcomes.filter(result => result.every(level => level === 0)).length;
    const canUndo = q && (state.edges.length || state.start !== null || state.tray.length || state.pieces.length);
    panel.innerHTML = '<a class="back-link" href="#shape">れんしゅうを えらぶ</a><h2 id="stage-title" tabindex="-1">'+stage().title+'</h2>'+
      (q ? '<p class="shape-progress">'+(state.outcomes.length+1)+' / '+stage().rows.length+'もん</p>'+
        '<h3 id="shape-prompt" tabindex="-1">'+(firstModel() ? "べつの れいを みよう。" : prompt(q))+'</h3>'+
        (firstModel() ? starterModel(q.kind) : (q.kind === "sticks" || q.kind === "dots" ? lines(q) : tiles(q))+
        (q.kind === "dots" && live ? '<p class="shape-trace-note">てんを ふたつ おすか、てんから てんへ なぞろう。</p>' : "")+
        (live && state.phase === 1 ? countChoices(q) : "")+
        '<p id="shape-feedback" role="status">'+(feedback[state.error] || "")+'</p><div class="shape-actions">'+
        (live ? button("check","たしかめる","primary")+
          (state.phase === 0 && canUndo ? button("undo","ひとつ もどす","quiet-button") : "")+
          button("hint",state.open ? "ヒントを とじる" : "ヒント","quiet-button",'aria-expanded="'+state.open+'" aria-controls="shape-help"') :
          button("next","つぎへ","primary"))+'</div>'+
        (live ? '<div id="shape-help" tabindex="-1"'+(state.open ? "" : " hidden")+'>'+(state.open ? hint(q) : "")+'</div>' : "")) :
        '<h3 id="shape-prompt" tabindex="-1">この れんしゅうは おわったよ</h3><p>じぶんで '+done+'もん ／ てだすけあり '+
        (state.outcomes.length-done)+'もん</p>'+(stages[index+1] ? '<a href="#shape/'+(index+2)+'">つぎの れんしゅうへ</a>' : ''));
    if (focus) (panel.querySelector(focus) || panel.querySelector("#shape-check"))?.focus({preventScroll:true});
  }

  function check(q) {
    if (state.phase === 1) return state.count === null ? "choose" : state.count === q.row.length ? "" : "count";
    if (q.kind === "take") return state.tray.length === q.row.length ? "" : "take";
    if (q.kind === "sticks") return state.edges.length === q.row.length ? "" : "sticks";
    if (q.kind === "dots") {
      // A straight line may be drawn in one move or through its middle dot.
      const target = lineSegments(q.row.map(([a,b]) => edgeKey(a,b)));
      const drawn = lineSegments(state.edges);
      if ([...drawn].some(id => !target.has(id))) return "wrong";
      return drawn.size === target.size ? "" : "short";
    }
    if (!state.pieces.length) return "start";
    const intended = coverage(q.row);
    const actual = coverage(state.pieces);
    if (actual.some(part => !intended.includes(part))) return q.kind === "turn" ? "turn" : "outside";
    return actual.length === intended.length ? "" : "gap";
  }

  function markDot(q,dot) {
    const start = state.start;
    if (start === null || start === dot) {
      state.start = start === null ? dot : null;
      return "";
    }
    return connectDots(q,start,dot);
  }

  function connectDots(q, start, end) {
    state.start = null;
    const id = edgeKey(start,end);
    if (q.kind === "sticks" && !q.row.some(pair => edgeKey(...pair) === id)) return "missing";
    state.edges = state.edges.includes(id) ? state.edges.filter(edge => edge !== id) : [...state.edges,id];
    return "";
  }

  function place(q,cell) {
    const piece = [cell,state.turn];
    const occupied = coverage(state.pieces);
    if (state.pieces.length === q.row.length) return "full";
    if (coverage([piece]).some(part => occupied.includes(part))) return "overlap";
    state.pieces.push(piece);
    return "";
  }

  function showError(error) {
    state.error = error;
    if (!error || error === "start" || error === "choose" || error === "full") return;
    state.level = Math.max(state.level,1);
    state.open = true;
    state.issue = error;
  }

  function handle(event) {
    const control = event.target.closest("[data-shape]");
    if (!control || (event.detail && suppressClick && control.dataset.shape.startsWith("dot-"))) return;
    const q = current();
    const [action,value] = control.dataset.shape.split("-");
    let focus = "#"+control.id;
    let announce = false;
    state.error = "";
    switch (action) {
      case "take": {
        state.tray.push(Number(value));
        const next = q.row.findIndex((_,i) => !state.tray.includes(i));
        focus = next < 0 ? "#shape-check" : "#shape-take-"+next;
        break;
      }
      case "rotate": state.turn = (state.turn+1)%4; break;
      case "put": showError(place(q,Number(value))); break;
      case "dot": showError(markDot(q,Number(value))); break;
      case "count": state.count = Number(value); break;
      case "undo":
        if (state.start !== null) state.start = null;
        else if (q.kind === "take") state.tray.pop();
        else if (q.kind === "turn" || q.kind === "build") state.pieces.pop();
        else state.edges.pop();
        break;
      case "check": {
        const error = check(q);
        showError(error);
        if (error) break;
        state.levels.push(state.modelUsed && state.phase === 0 ? Math.max(1,state.level) : state.level);
        state.phase++;
        Object.assign(state,{level:0, open:false, issue:"", demo:false, start:null});
        focus = "#shape-prompt";
        announce = true;
        break;
      }
      case "hint": state.open = !state.open; state.level = Math.max(1,state.level); break;
      case "more": state.level = Math.min(4,state.level+1); focus = "#shape-help"; break;
      case "demo": state.demo = !state.demo; break;
      case "model":
        state.modelUsed = true;
        state.modelStep++;
        if (state.modelStep === 2) focus = "#shape-modelclose";
        break;
      case "modeldot":
        state.modelUsed = true;
        state.modelError = Number(value) !== exampleDots[state.modelStep];
        if (!state.modelError) {
          state.modelStep++;
          focus = state.modelStep === 2 ? "#shape-modelclose" : "#shape-modeldot-"+exampleDots[state.modelStep];
        }
        break;
      case "modelclose": state.modelClosed = true; focus = "#shape-prompt"; announce = true; break;
      case "modelagain":
        state.modelStep = 0;
        focus = q.kind === "dots" ? "#shape-modeldot-"+exampleDots[0] : "#shape-model";
        break;
      case "next": state = fresh([...state.outcomes,state.levels]); focus = "#shape-prompt"; announce = true; break;
    }
    save();
    render(focus);
    if (announce) speak(spoken());
  }

  function trace(event) {
    if (event.type === "pointerdown") {
      if (!event.isPrimary || event.button !== 0) return;
      suppressClick = false;
      const dot = event.target.closest(".shape-trace-surface .shape-point");
      if (!dot) return;
      stroke = {pointer:event.pointerId, dot, at:point(Number(dot.id.at(-1))), x:event.clientX,y:event.clientY, moved:false};
      dot.setPointerCapture(event.pointerId);
      return;
    }
    if (!stroke || event.pointerId !== stroke.pointer) return;
    const from = stroke.dot;
    const board = from.closest(".shape-trace-surface");
    if (!board?.isConnected) { stroke = null; return; }
    const preview = board.querySelector(".shape-drag-preview");
    if (event.type === "pointermove") {
      if (!stroke.moved && Math.hypot(event.clientX-stroke.x,event.clientY-stroke.y)<8) return;
      stroke.moved = true;
      const box = preview.ownerSVGElement.getBoundingClientRect();
      const scale = (value,min,size) => Math.max(0,Math.min(152,(value-min)*152/size));
      preview.setAttribute("x1",stroke.at[0]);
      preview.setAttribute("y1",stroke.at[1]);
      preview.setAttribute("x2",scale(event.clientX,box.left,box.width));
      preview.setAttribute("y2",scale(event.clientY,box.top,box.height));
      preview.setAttribute("visibility","visible");
      return;
    }
    const moved = stroke.moved;
    stroke = null;
    preview.setAttribute("visibility","hidden");
    if (!moved) return;
    suppressClick = true;
    if (event.type !== "pointerup") return;
    const end = document.elementFromPoint(event.clientX,event.clientY)?.closest(".shape-point");
    if (!end || end === from || !board.contains(end)) return;
    state.error = connectDots(current(),Number(from.id.at(-1)),Number(end.id.at(-1)));
    save();
    render("#"+end.id);
  }

  function route(app, stageIndex, say, shouldFocus) {
    index = stageIndex;
    speak = say;
    stroke = null;
    suppressClick = false;
    app.innerHTML = '<section class="shape lesson-panel" aria-label="'+title+'"></section>';
    panel = app.firstElementChild;
    if (index === undefined) {
      const saved = load();
      panel.innerHTML = '<a class="back-link" href="#home">もくじへ</a><h2 id="stage-title" tabindex="-1">'+title+'</h2>'+
        '<ul class="shape-menu">'+stages.map(({title,rows},i) => '<li><a href="#shape/'+(i+1)+'">'+title+
          '</a> <small>'+(saved[i]?.outcomes.length || 0)+' / '+rows.length+'もん</small></li>').join("")+'</ul>';
      if (shouldFocus) panel.querySelector("#stage-title").focus({preventScroll:true});
      return null;
    }
    index = Math.max(0,Math.min(stages.length-1,index));
    const previous = load()[index];
    state = { ...fresh(), ...previous };
    // Resume a pre-existing exercise where the learner left off.
    if (previous && previous.modelClosed === undefined &&
        (state.level || state.start !== null || state.tray.length || state.pieces.length || state.edges.length)) state.modelClosed = true;
    panel.addEventListener("click",handle);
    for (const type of ["pointerdown","pointermove","pointerup","pointercancel","lostpointercapture"]) panel.addEventListener(type,trace);
    render(shouldFocus ? "#stage-title" : "");
    if (shouldFocus) speak(spoken());
    return index;
  }

  return { route, spoken };
})();
