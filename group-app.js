"use strict";

const GroupLesson = (() => {
  const { title, stages, shapes, phases, prompt, check, fruitLayout } = GroupData;
  const storageKey = "sansu-hitotsuzutsu-group-v1";
  const fresh = (outcomes = []) => ({
    outcomes, phase: 0, levels: [], level: 0, open: false, issue: "", demo: 0,
    pending: null, pairs: [], bins: [], selected: [], value: null, digits: "",
  });
  let panel, index, state, speak;
  const stage = () => LessonRuns.order(stages[index]);
  const done = () => state.outcomes.length === stage().rows.length;
  const row = () => stage().rows[state.outcomes.length];
  const scatteredMark = () => stage().kind === "mark" && state.outcomes.length > 0;
  const markDemo = () => state.markIntro !== undefined;
  const spoken = () => index === undefined ? "れんしゅうを えらぼう。" : done() ?
    "この れんしゅうは おわったよ。" : markDemo() ? "くだものを おして、しるしが つくのを みよう。" :
    scatteredMark() && state.phase === 0 ? "くだものを ひとつずつ おそう。" : prompt(stage().kind,row(),state.phase);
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
    tooFew: "まだ たりないよ。しるしの ない えを おそう。",
    tooMany: "えらんだ えが おおいよ。しるしの ある えを おすと もどるよ。",
    openLoop: "わが とじて いないよ。せんを かきなおして、はじめの ところに もどろう。",
    emptyLoop: "えが なかに はいる ように、えの まわりを かこもう。",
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
  const fruits = {
    apple: ["りんご", '<path fill="#c54036" d="M16 10c-8-6-15 2-10 13 3 7 7 6 10 5 4 1 8 2 11-5 5-11-2-19-11-13Z"/><path fill="none" stroke="#604332" stroke-width="2" d="M16 11V5"/><path fill="#3e762f" d="M17 8c0-6 5-7 9-6-1 5-4 6-9 6Z"/>'],
    banana: ["バナナ", '<path fill="#f1cd52" stroke="#835e23" stroke-width="1.7" d="M4 18c6 5 18 1 21-11l3-2 2 3c1 13-11 24-22 19-4-2-6-6-4-9Z"/><path fill="none" stroke="#9a6f25" d="M7 23c8 4 19-2 21-13"/>'],
    berry: ["いちご", '<path fill="#bf3750" d="M5 11c6-2 17-2 23 0 2 7-6 16-12 19C10 27 2 18 5 11Z"/><path fill="#397542" d="m6 7 8 2 2-5 3 5 8-2-5 6-6-2-5 2Z"/><path stroke="#fff4c5" stroke-width="1.4" stroke-linecap="round" d="m11 16 1 1m6-2 1 1m4 3-1 1m-7 3 1 1"/>'],
    orange: ["みかん", '<path fill="#da7426" d="M4 17C4 4 27 3 29 15c2 8-4 14-12 14S4 25 4 17Z"/><path fill="#387540" d="M16 9c1-7 6-7 12-5-2 5-7 6-12 5Z"/>'],
  };
  const mixedFruit = ["apple","banana","berry","banana","apple","berry","apple"];
  const fruitIcon = (id, size) => '<svg class="group-fruit" aria-hidden="true" width="'+size+'" height="'+size+
    '" viewBox="0 0 32 32">'+fruits[id][1]+'</svg>';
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
  const drawing = () => stage().kind === "parts" && state.phase === 0 && state.enclosureMode !== "tap";

  function feedbackText() {
    if (scatteredMark() && state.issue === "missingPair") return "✓が ついていない くだものを おそう。";
    if (drawing()) {
      if (state.issue === "tooFew") return "まだ たりないよ。しるしの ない えを、もう ひとつ せんで かこもう。";
      if (state.issue === "tooMany" || state.issue === "undoLoop") return "かこんだ えが おおいよ。「ひとつ もどす」を おして、かこみなおそう。";
    }
    return feedback[state.issue] || "";
  }

  function partExample() {
    return '<figure class="group-mark-example"><figcaption>みほん。まわりに せんを かいて、はじめの ところへ もどる。'+
      'なかに はいった えに しるしが つくよ。</figcaption><svg viewBox="0 0 170 62" width="170" height="62" aria-hidden="true">'+
      '<circle cx="30" cy="31" r="10" fill="#387540"/><circle cx="67" cy="31" r="10" fill="#387540"/>'+
      '<circle cx="137" cy="31" r="10" fill="#387540"/><path d="M88 31c0 23-78 27-78 0s78-23 78 0Z" fill="none" stroke="#185966" stroke-width="3"/>'+
      '<path d="m94 27-6 4-4-7" fill="none" stroke="#185966" stroke-width="3"/></svg></figure>';
  }

  function enclosureBoard(n) {
    return '<p data-action-cue="trace">えの まわりに せんを かこう。</p>'+
      '<div class="group-enclosure-pad">'+repeat(n,i=>{
        const selected = state.selected.includes(i);
        return '<span class="group-tile group-still'+(selected ? " group-selected" : "")+'" data-enclose-object="'+i+
          '" role="img" aria-label="'+(i+1)+'ばんめの かい'+(selected?'、かこんだ':'')+'">'+picture("shell",variant(i))+
          '<span class="group-tick" aria-hidden="true"'+(selected ? '' : ' hidden')+'>✓</span></span>';
      })+'<svg id="group-enclosure-pad" viewBox="0 0 1000 1000" preserveAspectRatio="none" aria-hidden="true">'+
      '<polyline fill="none" stroke="#185966" stroke-width="3" vector-effect="non-scaling-stroke" stroke-linecap="round" stroke-linejoin="round"/>'+
      '</svg></div><p id="group-enclosure-count" role="status">かこんだ え '+state.selected.length+'こ</p>';
  }

  function markExample() {
    return '<figure class="group-mark-example"><figcaption>みほん。みかん 1こに ○を ひとつ。'+
      'もう 1こにも ○を ひとつ。みかんは 2こ。</figcaption>'+
      '<div class="group-mark-sequence" aria-hidden="true">'+repeat(2,i =>
        '<span class="group-mark-step group-mark-linked"><span class="group-mark-badge">'+fruitIcon("orange",29)+
        '<small>'+(i+1)+'</small></span><span>→</span><span class="group-dot group-filled">'+(i+1)+'</span></span>')+
      '</div></figure>';
  }

  function scatteredMarkExample(step,intro = false) {
    const oranges = repeat(2,i=>'<span class="group-tile group-demo-fruit'+(i<step ? ' group-selected':'')+
      '" role="img" aria-label="みかん'+(i<step ? '、かぞえた':'')+'">'+fruitIcon("orange",i ? 26 : 35)+
      (i<step ? '<span class="group-tick" aria-hidden="true">✓</span>' : '')+'</span>');
    return (intro ? '<h3 id="group-prompt" tabindex="-1">'+spoken()+'</h3>' : '')+
      '<figure class="group-mark-example"><figcaption>べつの みほん。</figcaption>'+
      slot("みかん",oranges,"group-demo-field")+
      slot("かぞえた しるし",repeat(2,i=>'<span class="group-dot'+(i<step ? ' group-filled':'')+'">'+(i<step ? '✓':'')+'</span>'))+
      '<p role="status">'+["みかんを おすよ。","みかんと したの ○に、しるしが ひとつずつ ついたよ。",
        "おおきさが ちがっても、みかん 1こに しるしは ひとつ。"][step]+'</p></figure>'+
      (intro ? (step<2 ? button("show-mark","みかんを おす みほん","primary") : button("begin-mark","れんしゅうへ","primary")) :
        button("demo",step===2 ? "はじめから みる" : "つぎの てを みる","quiet-button"));
  }

  function scatteredMarkBoard(n) {
    const places = fruitLayout(n,state.fruitSeed);
    const missing = places.findIndex((_,i)=>!state.pairs.some(([fruit])=>fruit===i));
    const pieces = places.map(({column,row,x,y,size},i)=>{
      const id = state.outcomes.length === 1 ? "apple" : mixedFruit[i%mixedFruit.length];
      const marked = state.pairs.some(([fruit])=>fruit===i);
      const label = fruits[id][0]+(marked ? "、かぞえた" : "、まだ かぞえていない");
      const style = 'style="grid-column:'+column+';grid-row:'+row+';--fruit-x:'+x+'px;--fruit-y:'+y+'px"';
      const css = 'group-tile'+(marked ? ' group-selected' : '')+(guide() && i===missing ? ' group-guide' : '');
      const content = fruitIcon(id,size)+(marked ? '<span class="group-tick" aria-hidden="true">✓</span>' : '');
      return live() ? button("left-"+i,content,css,style+' aria-label="'+label+'" aria-pressed="'+marked+'"') :
        '<span class="'+css+'" role="img" aria-label="'+label+'" '+style+'>'+content+'</span>';
    }).join("");
    const marks = repeat(n+2,i=>{
      const marked = state.pairs.some(([,mark])=>mark===i);
      return '<span class="group-tile group-still" role="img" aria-label="'+(marked ? "しるしあり":"あいている まる")+
        '"><span aria-hidden="true" class="group-dot'+(marked ? ' group-filled' : '')+'">'+(marked ? '✓' : '')+'</span></span>';
    });
    const explanation = state.outcomes.length === 1 ? "おおきい りんごも、ちいさい りんごも、1こ。" :
      "りんごも バナナも いちごも、くだもの。";
    return '<p>'+explanation+'</p><p class="group-operation"'+(live() ? ' data-action-cue="tap"' : '')+
      '>うえの くだものを おすと、したの ○にも ✓ が つくよ。</p>'+
      slot("くだもの",pieces,"group-fruit-field")+
      slot("かぞえた しるし",marks)+
      (live() && state.pairs.length === n ? '<p class="group-status" data-action-cue="action" role="status">「たしかめる」を おそう。</p>' :
        live() ? "" : '<p class="group-status" role="status">くだものは '+n+'こ。</p>');
  }

  function markBoard(n) {
    if (scatteredMark()) return scatteredMarkBoard(n);
    const missing = Array.from({length:n},(_,i)=>i).find(i=>!state.pairs.some(([a])=>a===i));
    const pieces = repeat(n,i => {
      const pair = state.pairs.find(([a])=>a===i);
      const pending = state.pending === i;
      const id = "apple";
      const label = (i+1)+"ばんめの "+fruits[id][0]+(pair ? "、くみ "+(state.pairs.indexOf(pair)+1) : "");
      const content = fruitIcon(id,32)+
        (pair ? '<small aria-hidden="true">'+(state.pairs.indexOf(pair)+1)+'</small>' : "");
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
    return cue(live() && !readyForMark && !readyToCheck,"くだものを ひとつ おす")+
      slot("くだもの",pieces,"group-fruit-row")+
      cue(live() && readyForMark,"したの ○を ひとつ おす")+slot("ぬる まる",marks)+
      '<p class="group-status" role="status"'+(readyToCheck ? ' data-action-cue="action"' : '')+'>'+
      (state.phase > 0 ? "くだものは "+n+"こ。1こに ○が ひとつずつ ついたね。" : readyForMark ? "したの ○を おそう。" :
        readyToCheck ? "ぜんぶ くみに なったよ。「たしかめる」を おそう。" : "くだものを ひとつ えらぼう。")+'</p>';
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
    if (drawing()) return enclosureBoard(n);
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
    } else if (kind === "count") {
      diagram = slot("かぞえる え",repeat(2,i=>'<span class="group-tile group-still" role="img" aria-label="はな'+
        (i<step ? '、しるし '+(i+1) : '、しるし なし')+'">'+picture("flower")+
        (i<step ? '<small>'+(i+1)+'</small>' : '')+'</span>'));
      message = ["はなを ひとつずつ おそう。","1こに しるしが ついたよ。","しるしが 2つ。はなは 2こだね。数の わくに 2を いれよう。"][step];
    } else {
      diagram = slot("くだもの",repeat(2,()=>'<span class="group-tile group-still" role="img" aria-label="みかん">'+
        fruitIcon("orange",29)+'</span>'))+slot("ぬる まる",repeat(3,i=>'<span class="group-tile group-still" role="img" aria-label="'+
        (i<step ? "ぬった まる" : "あいている まる")+'"><span class="group-dot'+(i<step?" group-filled":"")+'"></span></span>'));
      message = ["みかんに ひとつずつ ○を ぬろう。","みかん 1こに ○が ひとつ。","くだもの 2こと ぬった ○ 2こ。おなじ かずだね。"][step];
    }
    return '<p>べつの れい</p><div class="group-example" aria-live="polite">'+diagram+'<p>'+message+'</p></div>'+
      button("demo",step===2?"はじめから みる":"つぎの てを みる","quiet-button");
  }

  function hint(kind) {
    if (scatteredMark()) {
      if (state.level === 4) return scatteredMarkExample(state.demo);
      const steps = ["✓が ついていない くだものを さがそう。",
        "くだものを ひとつ おすと、したの ○にも ✓ が ひとつ つくよ。",
        "てんせんの くだものを ひとつ おそう。"];
      return '<p>'+steps[state.level-1]+'</p>'+button("more",state.level===3?"べつの れい":"つぎの ヒント","quiet-button");
    }
    const guideKind = state.phase === 0 ? kind : kind === "compare" ? "relation" : "amount";
    if (state.level === 4) return drawing() ? partExample() : example(kind);
    if (drawing()) {
      const steps = ["もんだいの かずと、かこんだ えの かずを くらべよう。",
        "えの まわりに せんを かいて、はじめの ところに もどろう。",
        "しるしが ない えは、まだ かこんで いないよ。たりない ぶんを べつの わで かこもう。"];
      const text = (state.level === 1 && feedbackText()) || steps[state.level-1];
      return '<p>'+text+'</p>'+button("more",state.level===3?"べつの れい":"つぎの ヒント","quiet-button");
    }
    const hintText = state.level === 1 ? feedbackText() || help[guideKind][0] :
      state.level === 2 ? help[guideKind][1] :
      kind === "order" ? "てんせんの かずを てがかりに、□の かずを かんがえよう。" :
      kind === "count" && row() === 0 ? "てんせんで おさらを かこんだよ。なにも ない ときの かずを かんがえよう。" :
      state.phase === 0 ? "てんせんや わくを てがかりに、はじめの ひとつを ためそう。" :
      "はじめの ひとつを ゆびで さして、たどってみよう。";
    return '<p>'+hintText+'</p>'+button("more",state.level===3?"べつの れい":"つぎの ヒント","quiet-button");
  }

  const boards = {mark:markBoard, sort:sortBoard, count:countBoard, parts:partsBoard, compare:compareBoard, order:orderBoard};
  const firstOperation = () => !state.outcomes.length && state.phase === 0;

  function render(target) {
    const { kind, title: heading, rows } = stage();
    const self = state.outcomes.filter(levels=>levels.every(level=>level===0)).length;
    const number = kind === "order" || state.phase > 0 && kind !== "mark" && kind !== "compare";
    const canUndo = state.pending !== null || state.pairs.length > 0 || Boolean(state.enclosureUndo?.length);
    const mode = kind === "parts" && state.phase === 0 ? '<p>いまの つかいかた：'+(drawing() ? "せんで かこむ" : "おして えらぶ（てだすけ）")+"</p>"+
      button("enclosure-mode",drawing() ? "おして えらぶ（てだすけ）" : "せんで かこむ","quiet-button") : "";
    const actions = live() ? button("check","たしかめる","primary")+
      ((canUndo || drawing()) && state.phase === 0 ? button("undo","ひとつ もどす","quiet-button",canUndo?"":"disabled") : "")+
      button("hint",state.open?"ヒントを とじる":"ヒント","quiet-button",'aria-expanded="'+state.open+'" aria-controls="group-help"') :
      button("next","つぎへ","primary");
    panel.innerHTML = '<a class="back-link" href="#group">れんしゅうを えらぶ</a><h2 id="stage-title" tabindex="-1">'+heading+'</h2>'+
      (markDemo() ? scatteredMarkExample(state.markIntro,true) : done() ? '<h3 id="group-prompt" tabindex="-1">'+spoken()+'</h3><p>じぶんで '+self+'もん ／ てだすけあり '+
        (state.outcomes.length-self)+'もん</p>'+(stages[index+1]?'<a href="#group/'+(index+2)+'">つぎの れんしゅうへ</a>':"") :
        '<p class="group-label">'+(state.outcomes.length+1)+' / '+rows.length+'もん</p>'+
        '<h3 id="group-prompt" tabindex="-1">'+spoken()+'</h3>'+
        (firstOperation() && !state.open ? (kind === "mark" ?
          (state.pending === null && !state.pairs.length ? markExample() : "") :
          drawing() ? partExample() : '<aside class="group-starter" aria-label="みほん">'+example(kind)+'</aside>') : "")+mode+boards[kind](row())+
        (kind === "compare" && state.phase > 0 ? relationBoard() : number ? numberBoard() : "")+
        '<p id="group-feedback" class="group-status" tabindex="-1" role="status">'+feedbackText()+'</p>'+
        '<div class="group-actions">'+actions+'</div>'+
        (live()?'<div id="group-help" tabindex="-1"'+(state.open?"":" hidden")+'>'+(state.open?hint(kind):"")+'</div>':""));
    const pad = panel.querySelector("#group-enclosure-pad");
    if (pad) {
      const objects = panel.querySelectorAll("[data-enclose-object]");
      EnclosureInput.attach(pad,objects,ids=>{
        state.issue = ids === null ? "openLoop" : ids.length === 0 ? "emptyLoop" : "";
        const next = ids?.filter(id=>!state.selected.includes(id)) || [];
        if (next.length) {
          (state.enclosureUndo ||= []).push([...state.selected]);
          state.selected.push(...next);
          for (const id of next) {
            const object = objects[id];
            object.classList.add("group-selected");
            object.setAttribute("aria-label",object.getAttribute("aria-label")+"、かこんだ");
            object.querySelector(".group-tick").hidden = false;
          }
          panel.querySelector("#group-enclosure-count").textContent = "かこんだ え "+state.selected.length+"こ";
          panel.querySelector("#group-undo").disabled = false;
        }
        panel.querySelector("#group-feedback").textContent = feedbackText();
        if (state.open && state.level === 1) panel.querySelector("#group-help p").textContent =
          feedbackText() || "もんだいの かずと、かこんだ えの かずを くらべよう。";
        save();
      });
    }
    if (target) {
      const fallback = panel.querySelector(".group-tile[data-group]:not([data-group^=return]), #group-check");
      (panel.querySelector(target) || fallback)?.focus({preventScroll:true});
    }
  }

  function selectMatch(kind,side,i) {
    if (scatteredMark()) {
      if (side !== "left" || state.pairs.some(([fruit])=>fruit===i)) return;
      const nextMark = Array.from({length:row()+2},(_,j)=>j).find(j=>!state.pairs.some(([,mark])=>mark===j));
      state.pairs.push([i,nextMark]);
      return;
    }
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
    switch (control.dataset.group) {
      case "show-mark":
        state.markIntro++;
        save();
        render(state.markIntro===2 ? "#group-begin-mark" : focus);
        return;
      case "begin-mark":
        delete state.markIntro;
        save();
        render("#group-prompt");
        speak(spoken());
        return;
    }
    switch (action) {
      case "pick":
        if (kind === "parts") {
          (state.enclosureUndo ||= []).push([...state.selected]);
          state.enclosureAssist = true;
        }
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
          if (kind === "mark") SansuLearningControls.countMarked(state.pairs.length);
        } else if (kind === "mark" && state.pairs.length < before) {
          SansuLearningControls.stopCounting();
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
        if (kind === "mark") SansuLearningControls.stopCounting();
        if (kind === "parts") state.selected = state.enclosureUndo?.pop() || state.selected;
        else if (state.pending !== null) state.pending = null;
        else state.pairs.pop();
        break;
      case "enclosure": state.enclosureMode = drawing() ? "tap" : "draw"; break;
      case "check": {
        const issue = check(kind,row(),state);
        if (!(drawing() && issue === "tooFew" && ["openLoop","emptyLoop"].includes(state.issue))) state.issue = issue;
        if (state.issue) {
          if (state.issue !== "blank") {
            state.level = Math.max(1,state.level);
            state.open = true;
          }
          focus = "#group-feedback";
          announce = true;
          break;
        }
        const assisted = firstOperation() || (kind === "parts" && state.phase === 0 && state.enclosureAssist);
        state.levels.push(assisted ? Math.max(1,state.level) : state.level);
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
      case "next":
        state = fresh([...state.outcomes,state.levels]);
        if (scatteredMark() && !done()) {
          seedFruitField();
          if (state.outcomes.length === 1) state.markIntro = 0;
        }
        focus = "#group-prompt";
        announce = true;
        break;
    }
    save();
    render(focus);
    if (landed) panel.querySelector(landed)?.classList.add("group-landed");
    if (announce) {
      const message = feedbackText() || spoken();
      if (kind === "mark" && action === "check") SansuLearningControls.speakCountResult(message);
      else speak(message);
    }
  }

  function seedFruitField() {
    state.fruitSeed = Math.floor(Math.random()*0x100000000);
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
    if (scatteredMark() && !done() && !Number.isInteger(state.fruitSeed)) {
      seedFruitField();
      state.pending = null;
      save();
    }
    panel.addEventListener("click",handle);
    EnclosureInput.bindTouchConfirm(panel,"#group-check,#group-undo:not(:disabled),#group-enclosure-mode",drawing,handle);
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
