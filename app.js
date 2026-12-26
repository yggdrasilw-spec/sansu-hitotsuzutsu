"use strict";

const app = document.querySelector("#app");
const soundButton = document.querySelector("#speak-toggle");
const speakAvailable = typeof window.speechSynthesis !== "undefined" && typeof SpeechSynthesisUtterance !== "undefined";
const storageKey = "sansu-hitotsuzutsu-v1";
let saved = {};
try {
  const stored = JSON.parse(localStorage.getItem(storageKey));
  if (stored && typeof stored === "object") saved = stored;
} catch {}

const state = { unit:null, stage:0, item:0, choice:null, hint:0, feedback:null, complete:false, groups:0, sound:saved.sound === true };

function persist() {
  try { localStorage.setItem(storageKey, JSON.stringify(saved)); } catch {}
}

function speak(text, force = false) {
  if ((!state.sound && !force) || !speakAvailable || !text) return;
  speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = "ja-JP";
  utterance.rate = .87;
  speechSynthesis.speak(utterance);
}

function updateSound() {
  soundButton.hidden = !speakAvailable;
  soundButton.setAttribute("aria-pressed", String(state.sound));
  document.querySelector("#sound-state").textContent = state.sound ? "オン" : "オフ";
}

soundButton.addEventListener("click", () => {
  state.sound = !state.sound;
  saved.sound = state.sound;
  persist();
  updateSound();
  const gradeOneReview = /^#review-one(?:\/([a-z]+|1))?$/.exec(location.hash);
  if (state.sound && gradeOneReview) {
    speak(GradeOneReview.spoken(gradeOneReview[1]));
    return;
  }
  if (state.sound && /^#triangle(?:\/|$)/.test(location.hash)) {
    speak(TriangleLesson.spoken());
    return;
  }
  if (state.sound && /^#strategy(?:\/|$)/.test(location.hash)) {
    speak(StrategyLesson.spoken());
    return;
  }
  if (state.sound && /^#time(?:\/|$)/.test(location.hash)) {
    speak(TimeLesson.spoken());
    return;
  }
  if (state.sound && /^#long-length(?:\/|$)/.test(location.hash)) {
    speak(LongLengthLesson.spoken());
    return;
  }
  if (state.sound && /^#ruler(?:\/|$)/.test(location.hash)) {
    speak(RulerLesson.spoken());
    return;
  }
  if (state.sound && /^#water(?:\/|$)/.test(location.hash)) {
    speak(WaterLesson.spoken());
    return;
  }
  if (state.sound && /^#box(?:\/|$)/.test(location.hash)) {
    speak(BoxLesson.spoken());
    return;
  }
  if (state.sound && /^#rectangle(?:\/|$)/.test(location.hash)) {
    speak(RectangleLesson.spoken());
    return;
  }
  if (state.sound && /^#kuku(?:\/|$)/.test(location.hash)) {
    speak(KukuLesson.spoken());
    return;
  }
  if (state.sound) speak(/^#sugoroku(?:\/|$)/.test(location.hash) ? SugorokuLesson.spoken() : /^#solid(?:\/|$)/.test(location.hash) ? SolidLesson.spoken() : /^#length(?:\/|$)/.test(location.hash) ? LengthLesson.spoken() : /^#remain(?:\/|$)/.test(location.hash) ? RemainLesson.spoken() : /^#(?:borrow|ten-bridge)(?:\/|$)/.test(location.hash) ? BorrowLesson.spoken() : /^#carry(?:\/|$)/.test(location.hash) ? CarryLesson.spoken() : /^#capacity(?:\/|$)/.test(location.hash) ? CapacityLesson.spoken() : /^#three(?:\/|$)/.test(location.hash) ? ThreeLesson.spoken() : /^#(?:early-tens|make-ten|take-ten)(?:\/|$)/.test(location.hash) ? EarlyTensLesson.spoken() : /^#sort(?:\/|$)/.test(location.hash) ? SortLesson.spoken() : /^#combine(?:\/|$)/.test(location.hash) ? CombineLesson.spoken() : /^#ordinal(?:\/|$)/.test(location.hash) ? OrdinalLesson.spoken() : /^#group(?:\/|$)/.test(location.hash) ? GroupLesson.spoken() : /^#shape(?:\/|$)/.test(location.hash) ? ShapeLesson.spoken() : /^#queue(?:\/|$)/.test(location.hash) ? QueueLesson.spoken() : /^#fraction(?:\/|$)/.test(location.hash) ? FractionLesson.spoken() : /^#review(?:\/|$)/.test(location.hash) ? ReviewLesson.spoken() : /^#prep(?:\/|$)/.test(location.hash) ? PrepLesson.spoken() : /^#graph(?:\/|$)/.test(location.hash) ? (GraphLesson.spoken() || "おとを オンにしたよ。") : /^#diagram(?:\/|$)/.test(location.hash) ? (DiagramLesson.spoken() || "おとを オンにしたよ。") : /^#place4?(?:\/|$)/.test(location.hash) ? (PlaceLesson.spoken() || "おとを オンにしたよ。") : ColumnLesson.active() ? (ColumnLesson.spoken() || "おとを オンにしたよ。") : state.unit && !state.complete ? question().prompt : "おとを オンにしたよ。");
  else if (speakAvailable) speechSynthesis.cancel();
});

function point(angle, radius) {
  return { x:120+Math.sin(angle*Math.PI/180)*radius, y:120-Math.cos(angle*Math.PI/180)*radius };
}

function hand(angle, length, color, width, opacity = 1) {
  const end = point(angle, length);
  return '<line x1="120" y1="120" x2="'+end.x+'" y2="'+end.y+'" stroke="'+color+'" stroke-width="'+width+'" stroke-linecap="round" opacity="'+opacity+'"/>';
}

function clock(h,m,config={}) {
  const { faceOnly=false, shortOnly=false, selected=null, showMinuteScale=false, clue=0, hourOffset=m/60, simple=false } = config;
  const fragments = ['<svg class="clock-art" viewBox="0 0 240 240" aria-hidden="true"><circle cx="120" cy="120" r="111" fill="#fff" stroke="#91afd6" stroke-width="3"/>'];
  for (let i=0;i<60;i++) {
    if (simple && i%5) continue;
    const main=i%5===0;
    const inner=point(i*6,main?94:100), outer=point(i*6,106);
    const focus=(faceOnly && i===m) || (clue>=2 && showMinuteScale && i>=m-m%5 && i<=m);
    fragments.push('<line x1="'+inner.x+'" y1="'+inner.y+'" x2="'+outer.x+'" y2="'+outer.y+'" stroke="'+(focus?"#bf690f":main?"#4a6d9b":"#a9bcd4")+'" stroke-width="'+(focus?5:main?3:1.4)+'" stroke-linecap="round"/>');
  }
  for (let i=1;i<=12;i++) {
    const {x,y}=point(i*30,79);
    if (clue>=1 && i===h && !faceOnly && !shortOnly) fragments.push('<circle cx="'+x+'" cy="'+y+'" r="14" fill="#ddeaff"/>');
    fragments.push('<text x="'+x+'" y="'+y+'" text-anchor="middle" dominant-baseline="central" fill="#19385d" font-family="Segoe UI,sans-serif" font-weight="700" font-size="19">'+i+'</text>');
  }
  if (clue>=2 && showMinuteScale) {
    const anchor=m-m%5;
    const label=point(anchor*6,124);
    fragments.push('<text x="'+label.x+'" y="'+label.y+'" dominant-baseline="central" text-anchor="middle" fill="#874504" font-size="14" font-weight="800">'+anchor+'</text>');
  }
  if (!faceOnly) {
    fragments.push(hand((h+hourOffset)*30,54,"#2155a9",9));
    if (!shortOnly) fragments.push(hand(m*6,89,"#a95314",5));
    else if (selected!==null) fragments.push(hand(selected*6,89,"#a95314",5));
    else if (clue>=3) fragments.push(hand(m*6,89,"#a95314",5,.32));
    fragments.push('<circle cx="120" cy="120" r="5" fill="#17385e"/>');
  }
  fragments.push("</svg>");
  return fragments.join("");
}

function clockDescription(h,m,offset=m/60) {
  const hour = offset===0 ? h+"を さす みじかい はり" : h+"と "+nextHour(h)+"の あいだの みじかい はり";
  const start = Math.floor(m/5) || 12;
  return hour+"。ながい はりは "+start+"の めもり"+(m%5?"から "+m%5+"こ すすんだ ところ。":"。");
}

function home() {
  app.innerHTML = '<section class="hero"><div><h1>さんすう<br>ひとつずつ</h1><p>とけい・かず・ひっ算・図・グラフを、<br>ひとつずつ やってみよう。</p></div><div class="hero-art" aria-hidden="true">'+clock(3,10,{ simple:true })+
    '<span class="number-art">100</span><span class="spark">✦</span></div></section><h2 class="section-title">なにを する？</h2><div class="cards">'+
    '<a class="unit-card" data-unit="review-one" href="#review-one"><span class="unit-icon" aria-hidden="true">✓</span><h3>'+GradeOneReview.title+
    '</h3><p>たしかめたい ところを ひとつ えらぼう。</p><span class="card-action">まとめを ひらく</span></a>'+
    Object.entries(units).map(([id,unit]) => {
      const icon=unit.icon==="number" ? '<span class="number-art">10</span>' : clock(unit.icon==="clock"?3:7,unit.icon==="clock"?0:25,{simple:true});
      return '<a class="unit-card" data-unit="'+id+'" href="#'+id+'"><span class="unit-icon" aria-hidden="true">'+icon+'</span><h3>'+unit.title+'</h3><p>'+unit.description+'</p><span class="card-action">'+(saved[id]>0?"つづきから":"はじめる")+'</span></a>';
    }).join("")+
    '<a class="unit-card" data-unit="queue" href="#queue"><span class="unit-icon" aria-hidden="true">＋ −</span><h3>'+QueueData.title+
    '</h3><p>1年生。ならびや かずの ちがいを、図に しるして しきに しよう。</p><span class="card-action">れんしゅうを えらぶ</span></a>'+
    '<a class="unit-card" data-unit="shape" href="#shape"><span class="unit-icon" aria-hidden="true">◩</span><h3>'+ShapeData.title+
    '</h3><p>1年生。さんかくや せんを つないで、かたちを つくろう。</p><span class="card-action">れんしゅうを えらぶ</span></a>'+
    '<a class="unit-card" data-unit="group" href="#group"><span class="unit-icon" aria-hidden="true">● ▲</span><h3>'+GroupData.title+
    '</h3><p>1年生。えを わけて、かぞえて、くらべよう。</p><span class="card-action">れんしゅうを えらぶ</span></a>'+
    '<a class="unit-card" data-unit="ordinal" href="#ordinal"><span class="unit-icon" aria-hidden="true">● ✓ ●</span><h3>'+OrdinalData.title+
    '</h3><p>1年生。かぞえる はしを えらび、しるしを つけたり かこんだり しよう。</p><span class="card-action">れんしゅうを えらぶ</span></a>'+
    '<a class="unit-card" data-unit="combine" href="#combine"><span class="unit-icon" aria-hidden="true">● ＋ ◆</span><h3>'+CombineData.title+
    '</h3><p>1年生。ふたつの まとまりを ひとつの わくに いれよう。</p><span class="card-action">れんしゅうを えらぶ</span></a>'+
    '<a class="unit-card" data-unit="sort" href="#sort"><span class="unit-icon" aria-hidden="true">▰ ▰</span><h3>'+SortData.title+
    '</h3><p>1年生。えを ならべて、かずや おおい ほうを しらべよう。</p><span class="card-action">れんしゅうを えらぶ</span></a>'+
    '<a class="unit-card" data-unit="make-ten" href="#make-ten"><span class="unit-icon" aria-hidden="true">□ ＋</span><h3>'+EarlyTensData.makeTen.title+
    '</h3><p>1年生。ブロックを おいて、10に なる かずを みつけよう。</p><span class="card-action">れんしゅうを えらぶ</span></a>'+
    '<a class="unit-card" data-unit="take-ten" href="#take-ten"><span class="unit-icon" aria-hidden="true">10 −</span><h3>'+EarlyTensData.takeTen.title+
    '</h3><p>1年生。10こから とって、のこりを かぞえよう。</p><span class="card-action">れんしゅうを えらぶ</span></a>'+
    '<a class="unit-card" data-unit="early-tens" href="#early-tens"><span class="unit-icon" aria-hidden="true">10 ＋</span><h3>'+EarlyTensData.title+
    '</h3><p>1年生。10の たばを つくり、かずの せんで くらべよう。</p><span class="card-action">れんしゅうを えらぶ</span></a>'+
    '<a class="unit-card" data-unit="three" href="#three"><span class="unit-icon" aria-hidden="true">＋ −</span><h3>'+ThreeData.title+
    '</h3><p>1年生。カードを うごかして、とちゅうと さいごの かずを しらべよう。</p><span class="card-action">れんしゅうを えらぶ</span></a>'+
    '<a class="unit-card" data-unit="capacity" href="#capacity"><span class="unit-icon" aria-hidden="true">▥ ▥</span><h3>'+CapacityData.title+
    '</h3><p>1年生。みずを うつして、かさを くらべよう。</p><span class="card-action">れんしゅうを えらぶ</span></a>'+
    '<a class="unit-card" data-unit="carry" href="#carry"><span class="unit-icon" aria-hidden="true">10 ＋</span><h3>'+CarryData.title+
    '</h3><p>1年生。ブロックで 10を つくり、のこりを たそう。</p><span class="card-action">れんしゅうを えらぶ</span></a>'+
    '<a class="unit-card" data-unit="ten-bridge" href="#ten-bridge"><span class="unit-icon" aria-hidden="true">− ＋</span><h3>'+BorrowData.bridge.title+
    '</h3><p>1年生。10から ひいた のこりを、たしざんへ はこぼう。</p><span class="card-action">れんしゅうを えらぶ</span></a>'+
    '<a class="unit-card" data-unit="borrow" href="#borrow"><span class="unit-icon" aria-hidden="true">10 −</span><h3>'+BorrowData.title+
    '</h3><p>1年生。10の たばを ほどいて、のこった ブロックを あわせよう。</p><span class="card-action">れんしゅうを えらぶ</span></a>'+
    '<a class="unit-card" data-unit="remain" href="#remain"><span class="unit-icon" aria-hidden="true">○ −</span><h3>'+RemainData.title+
    '</h3><p>1年生。とった ぶんと、のこった ぶんを しきに しよう。</p><span class="card-action">れんしゅうを えらぶ</span></a>'+
    '<a class="unit-card" data-unit="length" href="#length"><span class="unit-icon" aria-hidden="true">↔</span><h3>'+LengthData.title+
    '</h3><p>1年生。おびを うごかして、ながさを くらべよう。</p><span class="card-action">れんしゅうを えらぶ</span></a>'+
    '<a class="unit-card" data-unit="solid" href="#solid"><span class="unit-icon" aria-hidden="true">◇ ○</span><h3>'+SolidData.title+
    '</h3><p>1年生。まわして みて、かたちの なかまを あつめよう。</p><span class="card-action">れんしゅうを えらぶ</span></a>'+
    '<a class="unit-card" data-unit="sugoroku" href="#sugoroku"><span class="unit-icon" aria-hidden="true">● →</span><h3>'+SugorokuData.title+
    '</h3><p>1年生。こまを すすめて、たしざんの しきに しよう。</p><span class="card-action">れんしゅうを えらぶ</span></a>'+
    '<a class="unit-card" data-unit="kuku" href="#kuku"><span class="unit-icon" aria-hidden="true">×</span><h3>'+KukuData.title+
    '</h3><p>2年生。同じ まとまりを くみあわせて、一つの 段から れんしゅうしよう。</p><span class="card-action">れんしゅうを えらぶ</span></a>'+
    '<a class="unit-card" data-unit="rectangle" href="#rectangle"><span class="unit-icon" aria-hidden="true">&#9645; &#9633;</span><h3>'+RectangleData.title+
    '</h3><p>2年生。直角カードを あてて、かどや 辺を しらべよう。</p><span class="card-action">れんしゅうを えらぶ</span></a>'+
    '<a class="unit-card" data-unit="box" href="#box"><span class="unit-icon" aria-hidden="true">▧</span><h3>'+BoxData.title+
    '</h3><p>2年生。はこを まわして、面や 辺を しらべよう。</p><span class="card-action">れんしゅうを えらぶ</span></a>'+
    '<a class="unit-card" data-unit="triangle" href="#triangle"><span class="unit-icon" aria-hidden="true">△</span><h3>'+TriangleData.title+
    '</h3><p>3年生。辺と 角を かさねて、三角形を しらべよう。</p><span class="card-action">れんしゅうを えらぶ</span></a>'+
    '<a class="unit-card" data-unit="strategy" href="#strategy"><span class="unit-icon" aria-hidden="true">＋</span><h3>'+StrategyData.title+
    '</h3><p>2年生。先に 使う 数を えらんで、何十を 作ろう。</p><span class="card-action">れんしゅうを えらぶ</span></a>'+
    '<a class="unit-card" data-unit="time" href="#time"><span class="unit-icon" aria-hidden="true">◷</span><h3>'+TimeData.title+
    '</h3><p>2年生。とけいを うごかして、時こくと 時間を しらべよう。</p><span class="card-action">れんしゅうを えらぶ</span></a>'+
    '<a class="unit-card" data-unit="long-length" href="#long-length"><span class="unit-icon" aria-hidden="true">m</span><h3>'+LongLengthData.title+
    '</h3><p>2年生。長い 帯を はかり、1mと 100cmを 入れかえよう。</p><span class="card-action">れんしゅうを えらぶ</span></a>'+
    '<a class="unit-card" data-unit="ruler" href="#ruler"><span class="unit-icon" aria-hidden="true">cm</span><h3>'+RulerData.title+
    '</h3><p>2年生。ものさしを あてて、cmと mmで はかろう。</p><span class="card-action">れんしゅうを えらぶ</span></a>'+
    '<a class="unit-card" data-unit="water" href="#water"><span class="unit-icon" aria-hidden="true">dL</span><h3>'+WaterData.title+
    '</h3><p>2年生。水を はかり、たんいを かえて 計算しよう。</p><span class="card-action">れんしゅうを えらぶ</span></a>'+
    '<a class="unit-card column-card" data-unit="column" href="#column"><span class="unit-icon" aria-hidden="true">＋ −</span><h3>たし算と ひき算の ひっ算</h3><p>2年生。くらいを そろえて 計算しよう。</p><span class="card-action">'+(ColumnLesson.resumeIndex()>0?"つづきから":"はじめる")+'</span></a>'+
    Object.entries(PlaceData.courses).map(([id, { title, icon }]) =>
      '<a class="unit-card place-card" data-unit="'+id+'" href="#'+id+'"><span class="unit-icon" aria-hidden="true">'+icon+'</span><h3>'+title+
      '</h3><p>2年生。まとまりを うごかして、'+title+'を つくろう。</p><span class="card-action">'+
      (PlaceLesson.resumeIndex(id)>0?"つづきから":"はじめる")+'</span></a>').join("")+
    '<a class="unit-card" data-unit="diagram" href="#diagram"><span class="unit-icon" aria-hidden="true">▤</span><h3>'+DiagramData.title+
    '</h3><p>2年生。お話の 数を 図に おいて、式を つくろう。</p><span class="card-action">'+
    (DiagramLesson.resumeIndex()>0?"つづきから":"はじめる")+'</span></a>'+
    '<a class="unit-card" data-unit="graph" href="#graph"><span class="unit-icon" aria-hidden="true">▥</span><h3>'+GraphData.title+
    '</h3><p>2年生。絵を 分けて、ひょうと グラフに しよう。</p><span class="card-action">'+
    (GraphLesson.resumeIndex()>0?"つづきから":"はじめる")+'</span></a>'+
    '<a class="unit-card" data-unit="prep" href="#prep"><span class="unit-icon" aria-hidden="true">1 → 10</span><h3>'+PrepData.title+
    '</h3><p>2年生。横の 式から 一のくらいを 見つけて、十の たばを つくろう。</p><span class="card-action">'+
    (PrepLesson.resumeIndex()>0?"つづきから":"はじめる")+'</span></a>'+
    '<a class="unit-card" data-unit="review" href="#review"><span class="unit-icon" aria-hidden="true">✓</span><h3>'+ReviewData.title+
    '</h3><p>2年生。気に なる ところを えらんで たしかめよう。</p><span class="card-action">カードを えらぶ</span></a>'+
    '<a class="unit-card" data-unit="fraction" href="#fraction"><span class="unit-icon" aria-hidden="true">½</span><h3>'+FractionData.title+
    '</h3><p>2年生。紙や テープを 分けて、一つ分を 見つけよう。</p><span class="card-action">れんしゅうを えらぶ</span></a></div>';
}

function resetItem() {
  state.choice=null;
  state.hint=0;
  state.feedback=null;
  state.groups=0;
}

function addDbReturn(unit, stageIndex) {
  const topic = new URLSearchParams(location.search).get("topic");
  const url = SansuDbLinks.dbUrl(unit+"/"+(stageIndex+1), topic);
  if (!url) return;
  const footer = document.createElement("div");
  footer.className = "lesson-db";
  const link = document.createElement("a");
  link.className = "back-link";
  link.href = url;
  link.textContent = "さんすうステップの この内容へ";
  footer.append(link);
  app.append(footer);
}

function route(shouldFocus = true) {
  if (speakAvailable) speechSynthesis.cancel();
  GradeOneReview.updateReturn();
  const triangle = /^#triangle(?:\/(\d+))?$/.exec(location.hash);
  if (triangle) {
    state.unit = null;
    const stage = TriangleLesson.route(app, triangle[1] ? Number(triangle[1])-1 : undefined, speak, shouldFocus);
    if (stage !== null) addDbReturn("triangle",stage);
    if (shouldFocus) window.scrollTo(0,0);
    return;
  }
  const strategy = /^#strategy(?:\/(\d+))?$/.exec(location.hash);
  if (strategy) {
    state.unit = null;
    const stage = StrategyLesson.route(app, strategy[1] ? Number(strategy[1])-1 : undefined, speak, shouldFocus);
    if (stage !== null) addDbReturn("strategy",stage);
    if (shouldFocus) window.scrollTo(0,0);
    return;
  }
  const time = /^#time(?:\/(\d+))?$/.exec(location.hash);
  if (time) {
    state.unit = null;
    const stage = TimeLesson.route(app, time[1] ? Number(time[1])-1 : undefined, speak, shouldFocus);
    if (stage !== null) addDbReturn("time",stage);
    if (shouldFocus) window.scrollTo(0,0);
    return;
  }
  const longLength = /^#long-length(?:\/(\d+))?$/.exec(location.hash);
  if (longLength) {
    state.unit = null;
    const stage = LongLengthLesson.route(app, longLength[1] ? Number(longLength[1])-1 : undefined, speak, shouldFocus);
    if (stage !== null) addDbReturn("long-length", stage);
    if (shouldFocus) window.scrollTo(0,0);
    return;
  }
  const ruler = /^#ruler(?:\/(\d+))?$/.exec(location.hash);
  if (ruler) {
    state.unit = null;
    const stage = RulerLesson.route(app, ruler[1] ? Number(ruler[1])-1 : undefined, speak, shouldFocus);
    if (stage !== null) addDbReturn("ruler", stage);
    if (shouldFocus) window.scrollTo(0,0);
    return;
  }
  const water = /^#water(?:\/(\d+))?$/.exec(location.hash);
  if (water) {
    state.unit = null;
    const stage = WaterLesson.route(app, water[1] ? Number(water[1])-1 : undefined, speak, shouldFocus);
    if (stage !== null) addDbReturn("water", stage);
    if (shouldFocus) window.scrollTo(0,0);
    return;
  }
  const box = /^#box(?:\/(\d+))?$/.exec(location.hash);
  if (box) {
    state.unit = null;
    const stage = BoxLesson.route(app, box[1] ? Number(box[1])-1 : undefined, speak, shouldFocus);
    if (stage !== null) addDbReturn("box", stage);
    if (shouldFocus) window.scrollTo(0,0);
    return;
  }
  const rectangle = /^#rectangle(?:\/(\d+))?$/.exec(location.hash);
  if (rectangle) {
    state.unit = null;
    const stage = RectangleLesson.route(app, rectangle[1] ? Number(rectangle[1])-1 : undefined, speak, shouldFocus);
    if (stage !== null) addDbReturn("rectangle", stage);
    if (shouldFocus) window.scrollTo(0,0);
    return;
  }
  const kuku = /^#kuku(?:\/(\d+))?$/.exec(location.hash);
  if (kuku) {
    state.unit = null;
    const stage = KukuLesson.route(app, kuku[1] ? Number(kuku[1])-1 : undefined, speak, shouldFocus);
    if (stage !== null) addDbReturn("kuku", stage);
    if (shouldFocus) window.scrollTo(0,0);
    return;
  }
  const column = /^#column(?:\/(\d+))?$/.exec(location.hash);
  if (column) {
    state.unit = null;
    ColumnLesson.route(app, column[1] ? Number(column[1])-1 : undefined, speak, speakAvailable, shouldFocus);
    return;
  }
  ColumnLesson.deactivate();
  const place = /^#(place4?)(?:\/(\d+))?$/.exec(location.hash);
  if (place) {
    state.unit = null;
    const stage = PlaceLesson.route(app, place[1], place[2] ? Number(place[2])-1 : undefined, speak, speakAvailable, shouldFocus);
    addDbReturn(place[1], stage);
    if (shouldFocus) window.scrollTo(0,0);
    return;
  }
  const sugoroku = /^#sugoroku(?:\/(\d+))?$/.exec(location.hash);
  if (sugoroku) {
    state.unit = null;
    const stage = SugorokuLesson.route(app, sugoroku[1] ? Number(sugoroku[1])-1 : undefined, speak, shouldFocus);
    if (stage !== null) addDbReturn("sugoroku", stage);
    return;
  }
  const solid = /^#solid(?:\/(\d+))?$/.exec(location.hash);
  if (solid) {
    state.unit = null;
    const stage = SolidLesson.route(app, solid[1] ? Number(solid[1])-1 : undefined, speak, shouldFocus);
    if (stage !== null) addDbReturn("solid", stage);
    return;
  }
  const length = /^#length(?:\/(\d+))?$/.exec(location.hash);
  if (length) {
    state.unit = null;
    const stage = LengthLesson.route(app, length[1] ? Number(length[1])-1 : undefined, speak, shouldFocus);
    if (stage !== null) addDbReturn("length", stage);
    return;
  }
  const remain = /^#remain(?:\/(\d+))?$/.exec(location.hash);
  if (remain) {
    state.unit = null;
    const stage = RemainLesson.route(app, remain[1] ? Number(remain[1])-1 : undefined, speak, shouldFocus);
    if (stage !== null) addDbReturn("remain", stage);
    return;
  }
  const borrow = /^#(borrow|ten-bridge)(?:\/(\d+))?$/.exec(location.hash);
  if (borrow) {
    state.unit = null;
    const [, unit, number] = borrow;
    const stage = BorrowLesson.route(app, number ? Number(number)-1 : undefined, speak, shouldFocus, unit);
    if (stage !== null) addDbReturn(unit, stage);
    return;
  }
  const carry = /^#carry(?:\/(\d+))?$/.exec(location.hash);
  if (carry) {
    state.unit = null;
    const stage = CarryLesson.route(app, carry[1] ? Number(carry[1])-1 : undefined, speak, shouldFocus);
    if (stage !== null) addDbReturn("carry", stage);
    if (shouldFocus) window.scrollTo(0,0);
    return;
  }
  const capacity = /^#capacity(?:\/(\d+))?$/.exec(location.hash);
  if (capacity) {
    state.unit = null;
    const stage = CapacityLesson.route(app, capacity[1] ? Number(capacity[1])-1 : undefined, speak, shouldFocus);
    if (stage !== null) addDbReturn("capacity", stage);
    if (shouldFocus) window.scrollTo(0,0);
    return;
  }
  const three = /^#three(?:\/(\d+))?$/.exec(location.hash);
  if (three) {
    state.unit = null;
    const stage = ThreeLesson.route(app, three[1] ? Number(three[1])-1 : undefined, speak, shouldFocus);
    if (stage !== null) addDbReturn("three", stage);
    if (shouldFocus) window.scrollTo(0,0);
    return;
  }
  const earlyTens = /^#(early-tens|make-ten|take-ten)(?:\/(\d+))?$/.exec(location.hash);
  if (earlyTens) {
    state.unit = null;
    const stage = EarlyTensLesson.route(app, earlyTens[2] ? Number(earlyTens[2])-1 : undefined, speak, shouldFocus, earlyTens[1]);
    if (stage !== null) addDbReturn(earlyTens[1], stage);
    if (shouldFocus) window.scrollTo(0,0);
    return;
  }
  const sort = /^#sort(?:\/(\d+))?$/.exec(location.hash);
  if (sort) {
    state.unit = null;
    const stage = SortLesson.route(app, sort[1] ? Number(sort[1])-1 : undefined, speak, shouldFocus);
    if (stage !== null) addDbReturn("sort", stage);
    if (shouldFocus) window.scrollTo(0,0);
    return;
  }
  const combine = /^#combine(?:\/(\d+))?$/.exec(location.hash);
  if (combine) {
    state.unit = null;
    const stage = CombineLesson.route(app, combine[1] ? Number(combine[1])-1 : undefined, speak, shouldFocus);
    if (stage !== null) addDbReturn("combine", stage);
    if (shouldFocus) window.scrollTo(0,0);
    return;
  }
  const ordinal = /^#ordinal(?:\/(\d+))?$/.exec(location.hash);
  if (ordinal) {
    state.unit = null;
    const stage = OrdinalLesson.route(app, ordinal[1] ? Number(ordinal[1])-1 : undefined, speak, shouldFocus);
    if (stage !== null) addDbReturn("ordinal", stage);
    if (shouldFocus) window.scrollTo(0,0);
    return;
  }
  const group = /^#group(?:\/(\d+))?$/.exec(location.hash);
  if (group) {
    state.unit = null;
    const stage = GroupLesson.route(app, group[1] ? Number(group[1])-1 : undefined, speak, shouldFocus);
    if (stage !== null) addDbReturn("group", stage);
    if (shouldFocus) window.scrollTo(0,0);
    return;
  }
  const shape = /^#shape(?:\/(\d+))?$/.exec(location.hash);
  if (shape) {
    state.unit = null;
    const stage = ShapeLesson.route(app, shape[1] ? Number(shape[1])-1 : undefined, speak, shouldFocus);
    if (stage !== null) addDbReturn("shape", stage);
    if (shouldFocus) window.scrollTo(0,0);
    return;
  }
  const queue = /^#queue(?:\/(\d+))?$/.exec(location.hash);
  if (queue) {
    state.unit = null;
    const stage = QueueLesson.route(app, queue[1] ? Number(queue[1])-1 : undefined, speak, shouldFocus);
    if (stage !== null) addDbReturn("queue", stage);
    if (shouldFocus) window.scrollTo(0,0);
    return;
  }
  const fraction = /^#fraction(?:\/(\d+))?$/.exec(location.hash);
  if (fraction) {
    state.unit = null;
    const stage = FractionLesson.route(app, fraction[1] ? Number(fraction[1])-1 : undefined, speak, shouldFocus);
    if (stage !== null) addDbReturn("fraction", stage);
    if (shouldFocus) window.scrollTo(0,0);
    return;
  }
  const gradeOneReview = /^#review-one(?:\/([a-z]+|1))?$/.exec(location.hash);
  if (gradeOneReview) {
    state.unit = null;
    GradeOneReview.render(app, gradeOneReview[1], speak, shouldFocus);
    if (gradeOneReview[1] === "1" || new URLSearchParams(location.search).has("topic")) {
      addDbReturn("review-one", 0);
    }
    return;
  }
  const review = /^#review(?:\/(\d+))?$/.exec(location.hash);
  if (review) {
    state.unit = null;
    const stage = ReviewLesson.route(app, review[1] ? Number(review[1])-1 : undefined, speak, shouldFocus);
    if (stage !== null) addDbReturn("review", stage);
    if (shouldFocus) window.scrollTo(0,0);
    return;
  }
  const prep = /^#prep(?:\/(\d+))?$/.exec(location.hash);
  if (prep) {
    state.unit = null;
    const stage = PrepLesson.route(app, prep[1] ? Number(prep[1])-1 : undefined, speak, speakAvailable, shouldFocus);
    addDbReturn("prep", stage);
    if (shouldFocus) window.scrollTo(0,0);
    return;
  }
  const graph = /^#graph(?:\/(\d+))?$/.exec(location.hash);
  if (graph) {
    state.unit = null;
    const stage = GraphLesson.route(app, graph[1] ? Number(graph[1])-1 : undefined, speak, speakAvailable, shouldFocus);
    addDbReturn("graph", stage);
    if (shouldFocus) window.scrollTo(0,0);
    return;
  }
  const diagram = /^#diagram(?:\/(\d+))?$/.exec(location.hash);
  if (diagram) {
    state.unit = null;
    const stage = DiagramLesson.route(app, diagram[1] ? Number(diagram[1])-1 : undefined, speak, speakAvailable, shouldFocus);
    addDbReturn("diagram", stage);
    if (shouldFocus) window.scrollTo(0,0);
    return;
  }
  const match = /^#(half|minutes|numbers)(?:\/(\d+))?$/.exec(location.hash);
  if (!match) {
    state.unit=null;
    home();
    if (shouldFocus) {
      const title=app.querySelector("h1");
      title.tabIndex=-1;
      title.focus({preventScroll:true});
      window.scrollTo(0,0);
    }
    return;
  }
  state.unit=match[1];
  const unit=units[state.unit];
  const savedIndex = Number.isInteger(saved[state.unit]) ? saved[state.unit] : 0;
  const requested = match[2] ? Number(match[2])-1 : savedIndex;
  state.stage=Math.min(Math.max(requested,0),unit.stages.length-1);
  state.item=0;
  state.complete=false;
  resetItem();
  saved[state.unit]=state.stage;
  persist();
  const steps=unit.stages.map(([title],index)=>'<button type="button" class="step-button" data-stage="'+index+'"'+(index===state.stage?' aria-current="step"':'')+'>'+title+'</button>').join("");
  app.innerHTML='<div class="unit-bar"><a class="back-link" href="#home">もくじ</a><h1>'+unit.title+'</h1></div><section class="lesson-panel" aria-labelledby="stage-title"><div class="lesson-header"><h2 id="stage-title">'+unit.stages[state.stage][0]+'</h2><div id="progress" class="progress"></div></div><div id="question"></div><p id="announcement" class="visually-hidden" role="status" aria-atomic="true"></p></section>'+
    '<details class="steps"><summary>やる ところを えらぶ</summary><div class="step-list">'+steps+'</div></details>';
  addDbReturn(state.unit, state.stage);
  renderQuestion(shouldFocus?"prompt":null);
  if (shouldFocus) {
    window.scrollTo(0,0);
    speak(question().prompt);
  }
}

function question() { return units[state.unit].stages[state.stage][1](state.item); }

function passiveGroup(tens,ones,hundreds=0,removedTens=0,removedOnes=0) {
  const removed=removedTens||removedOnes?"。このうち 10のまとまり "+removedTens+"こ、ばら "+removedOnes+"こを とりのぞく。":"";
  return '<div class="field" role="img" aria-label="'+(hundreds?'100のまとまり '+hundreds+'こ、':'')+'10のまとまり '+tens+'こ、ばら '+ones+'こ'+removed+'">'+
    (hundreds?'<span class="hundred" aria-hidden="true">'+'<i></i>'.repeat(10)+'</span>':'')+
    Array.from({length:tens},(_,i)=>'<span class="ten'+(i>=tens-removedTens?' removed':'')+'" aria-hidden="true">'+'<i class="dot"></i>'.repeat(10)+'</span>').join("")+
    (ones?'<span class="loose" aria-hidden="true">'+Array.from({length:ones},(_,i)=>'<i class="dot'+(i>=ones-removedOnes?' removed':'')+'"></i>').join("")+'</span>':'')+'</div>';
}

function showBundles(total,hundreds=0) {
  return passiveGroup(Math.floor((total-hundreds*100)/10),total%10,hundreds);
}

function panel(content) { return '<div class="exercise-visual">'+content+'</div>'; }

function marker(value, text, className, index) {
  const recommended=state.hint>=3 && question().correct===value;
  return '<button type="button" class="'+className+(recommended?' recommended':'')+'" data-choice="'+index+'" id="pick-'+index+'" aria-pressed="'+(state.choice===value)+'"'+(state.feedback==="correct"?' disabled':'') +'> '+text+'</button>';
}

function positionTargets(q) {
  const v=q.visual;
  return q.options.map(({value,label},index)=>{
    const p=point(value*6,111);
    const dial=value/5||12;
    const showMinutes=v.choices.length>2 && (state.item===0 || state.hint>=2);
    return marker(value,v.choices.length===2?dial:showMinutes?value:"•","clock-target",index)
      .replace(' id="pick-'+index+'"',' id="pick-'+index+'" style="left:'+p.x/2.4+'%;top:'+p.y/2.4+'%" aria-label="'+(showMinutes?label:'もじばんの '+dial)+'"');
  }).join("");
}

function renderVisual(q) {
  const v=q.visual;
  const clue=state.hint;
  if (v.type==="none") return "";
  if (v.type==="clock") return '<div class="clock-widget" role="img" aria-label="'+(v.faceOnly?'もじばんの めもり':clockDescription(v.h,v.m))+'">'+clock(v.h,v.m,{ ...v,clue })+'</div>';
  if (v.type==="hand") return '<div class="clock-widget interactive" role="group" aria-label="ながい はりの いち">'+
    clock(v.h,v.m,{ shortOnly:true,selected:state.choice,clue })+positionTargets(q)+'</div>';
  if (v.type==="bundles") {
    if (!v.groupable) return panel(showBundles(v.total,v.hundreds?1:0));
    const groups=state.groups;
    return panel(passiveGroup(groups,v.total-groups*10)+'<button type="button" class="quiet-button" data-action="group" id="group"'+(groups===Math.floor(v.total/10)||state.feedback==="correct"?' disabled':'')+'>10こで まとめる</button>');
  }
  if (v.type==="places") {
    const digits=String(v.n).split("");
    return '<div class="place-board">'+digits.map((digit,i)=>'<div><small>'+(v.unlabeled && !clue?'　':i?'一のくらい':'十のくらい')+'</small><strong>'+digit+'</strong></div>').join("")+'</div>';
  }
  if (v.type==="compare") {
    if (!clue) return "";
    return panel(v.values.map((num)=>'<div class="visual-note">'+num+showBundles(num)+'</div>').join(""));
  }
  if (v.type==="line") {
    const moving=v.move!==0;
    const targetIndex=v.target+v.move;
    return '<div class="number-line" aria-label="かずの せん">'+Array.from({length:8},(_,i)=>{
      const value=v.start+i*v.spacing;
      const label=i===v.target && !moving?"？":i===targetIndex && moving && clue>=3?value:
        i===0||i===7||(moving && i===v.target)?value:"&nbsp;";
      const highlighted=i===v.target || (moving && clue>=2 && i>=Math.min(v.target,targetIndex) && i<=Math.max(v.target,targetIndex));
      return '<span class="tick'+(highlighted?' target':'')+'">'+label+'</span>';
    }).join("")+'</div>';
  }
  if (v.type==="sequence") return '<div class="number-line" aria-label="かずの ならび">'+v.values.map((num,i)=>'<span class="tick'+(i===v.missing?' target':'')+'">'+(i===v.missing?'？':num)+'</span>').join("")+'</div>';
  const equation='<div class="large-value">'+v.a+' '+v.symbol+' '+v.b+' ＝ ？</div>';
  if (!clue && state.item>0) return panel(equation);
  const parts=v.subtract
    ? passiveGroup(Math.floor(v.a/10),v.a%10,0,v.bundled?v.b/10:0,v.bundled?0:v.b)+
      '<p class="visual-note">'+(v.bundled?'うすい まとまりを '+v.b/10+'こ':'うすい つぶを '+v.b+'こ')+' へらす</p>'
    : '<div class="addends">'+showBundles(v.a)+'<strong aria-hidden="true">＋</strong>'+showBundles(v.b)+'</div>';
  return panel(equation+parts);
}

function sortedOptions(q) {
  if (q.visual.type==="hand") return q.options;
  const offset=(state.item+state.stage+1)%q.options.length;
  return [...q.options.slice(offset), ...q.options.slice(0,offset)];
}

function choiceRow(q) {
  if (q.visual.type==="hand") return "";
  return '<div class="choice-row" role="group" aria-label="こたえ">'+sortedOptions(q).map(({value,label,h,m,hourOffset},index)=>{
    if (label!==undefined) return marker(value,label,"option",index);
    return marker(value,clock(h,m,{hourOffset,clue:0}),"option clock-option",index).replace(' id="pick-'+index+'"',' id="pick-'+index+'" aria-label="'+(index+1)+'ばん。'+clockDescription(h,m,hourOffset)+'"');
  }).join("")+'</div>';
}

function setProgress() {
  const progress=document.querySelector("#progress");
  const done=state.complete?3:state.item+(state.feedback==="correct"?1:0);
  progress.innerHTML=Array.from({length:3},(_,i)=>'<i aria-hidden="true" class="'+(i<done?'done':i===state.item?'current':'')+'"></i>').join("")+
    '<span>'+(state.complete?"3もん おわり":(state.item+1)+" / 3")+'</span>';
}

function renderQuestion(focusId) {
  const container=document.querySelector("#question");
  setProgress();
  if (state.complete) {
    const last=state.stage===units[state.unit].stages.length-1;
    container.innerHTML='<div class="complete"><h3 id="prompt" tabindex="-1">3もん おわったね</h3><div class="action-row"><button type="button" class="quiet-button" data-action="again">もう いちど</button>'+
      (last?'<a class="primary" href="#home">もくじへ</a>':'<button type="button" class="primary" data-stage="'+(state.stage+1)+'">つぎの ステップ</button>')+'</div></div>';
  } else {
    const q=question();
    const correct=state.feedback==="correct";
    const comparison=q.visual.type==="compare";
    const hasVisual=q.visual.type!=="none"&&!comparison;
    const message=correct?(q.explanation||"できたね。"):state.hint>=3?"おてほんの こたえに わくが ついたよ。":
      state.hint?q.hints[state.hint-1]:"";
    container.innerHTML='<div class="question"><h3 id="prompt" tabindex="-1">'+q.prompt+'</h3>'+
      (hasVisual?'<div class="question-visual">'+renderVisual(q)+'</div>':'')+choiceRow(q)+
      (comparison&&state.hint?'<div class="comparison-hint">'+renderVisual(q)+'</div>':'')+
      '<p class="result-slot" id="feedback"'+(correct?' data-kind="success"':'')+'>'+message+'</p><div class="action-row">'+
      (speakAvailable?'<button type="button" class="quiet-button" data-action="read" id="read">よみあげ</button>':'')+
      '<button type="button" class="quiet-button" data-action="hint" id="hint"'+(correct||state.hint>=3?' disabled':'')+'>ヒント</button>'+
      (correct?'<button type="button" class="primary" data-action="next" id="next">つぎへ</button>':
        '<button type="button" class="primary" data-action="check" id="check"'+(state.choice===null?' disabled':'')+'>たしかめる</button>')+'</div></div>';
  }
  const announcement=document.querySelector("#announcement");
  const message=container.querySelector("#feedback")?.textContent || "";
  if (announcement.textContent!==message) announcement.textContent=message;
  if (focusId) {
    const target=document.getElementById(focusId);
    (target && !target.disabled ? target : document.getElementById("prompt"))?.focus({preventScroll:focusId==="prompt"});
  }
}

app.addEventListener("click", (event) => {
  const button=event.target.closest("button");
  if (!button || !state.unit || button.disabled) return;
  if (button.hasAttribute("data-stage")) {
    const hash="#"+state.unit+"/"+(Number(button.dataset.stage)+1);
    if (location.hash===hash) route(); else location.hash=hash;
    return;
  }
  if (button.hasAttribute("data-choice")) {
    state.choice=sortedOptions(question())[Number(button.dataset.choice)].value;
    renderQuestion(button.id);
    return;
  }
  const action=button.dataset.action;
  if (action==="read") {
    if (!state.sound && speakAvailable) {
      const utterance=new SpeechSynthesisUtterance(question().prompt);
      utterance.lang="ja-JP";
      utterance.rate=.87;
      speechSynthesis.cancel();
      speechSynthesis.speak(utterance);
    } else speak(question().prompt);
  }
  if (action==="group") {
    state.groups++;
    renderQuestion("group");
  }
  if (action==="hint") {
    state.hint=Math.min(state.hint+1,3);
    renderQuestion("hint");
    speak(document.querySelector("#feedback").textContent);
  }
  if (action==="check") {
    if (state.choice===question().correct) {
      state.feedback="correct";
      renderQuestion("next");
    } else {
      state.hint=Math.min(state.hint+1,3);
      renderQuestion("check");
    }
    speak(document.querySelector("#feedback").textContent);
  }
  if (action==="next") {
    if (state.item===2) state.complete=true;
    else {
      state.item++;
      resetItem();
    }
    renderQuestion("prompt");
    speak(state.complete?"3もん おわったね。":question().prompt);
  }
  if (action==="again") route();
});

app.addEventListener("click", ColumnLesson.onClick);
app.addEventListener("input", event => { if (!event.target.dataset.columnAid) ColumnLesson.onInput(event); });
app.addEventListener("change", event => { if (event.target.dataset.columnAid) ColumnLesson.onInput(event); });
app.addEventListener("submit", ColumnLesson.onSubmit);
window.addEventListener("hashchange", () => route());
updateSound();
route(new URLSearchParams(location.search).has("review") || location.hash.startsWith("#review-one/"));
