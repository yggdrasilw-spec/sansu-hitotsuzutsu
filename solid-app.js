"use strict";

const SolidLesson = (() => {
  const { title, stages, features, issue } = SolidData;
  const key = "sansu-hitotsuzutsu-solid-v1";
  const labels = ["あ", "い", "う"];
  const colors = [
    ["#c3d0da","#edf1f4","#a1b4c4"], ["#ebbb70","#ffe5ac","#c89147"],
    ["#a3d9d2","#d8f1eb","#78b4af"], ["#c3b9e3","#eee6fa","#a099c6"],
  ];
  const talks = {
    match:"おなじ なかまの みほんを えらぼう。",
    inspect:"まわして みよう。たいらな ところは どれ？",
    sort:"みほんの なかまを ぜんぶ えらぼう。",
  };
  const feedback = {
    turn:"まわして、べつの むきから みよう。",
    blank:"えらんでから、たしかめよう。",
    missing:"まだ なかまが いるよ。ちいさな ものも みよう。",
    round:"まるく みえるね。たいらな ところは あるかな。",
    surface:"いろや もようを おいて、たいらな ところを くらべよう。",
    flat:"たいらな ところと、まがった ところを みくらべよう。",
    edge:"たいらな ところの ふちを みよう。かどは あるかな。",
  };
  const hints = {
    turn:["べつの むきからも みてみよう。","むきが かわると、いま かくれて いる ところが みえるよ。","「まわす」を おして、あたらしく みえた ところを さがそう。"],
    round:["まるく みえる ものを くらべよう。","まるい ふちが あっても、その なかが たいらか どうかで ちがうよ。","「まわす」を おして、はしが どんな かたちか みよう。"],
    flat:["たいらな ところを さがそう。","つくえに ぴたっと つく ところを かんがえよう。","「まわす」を おして、はしと よこを くらべよう。"],
    edge:["たいらな ところの ふちを みよう。","かどが ある ふちも、まるい ふちも あるよ。","「まわす」を おして、たいらな ところの ふちを みくらべよう。"],
    missing:["えらんで いない ものを みよう。","おおきさが ちがっても、たいらな ところや ふちが おなじ なかまが いるよ。","えらんで いない ものを、みほんと ひとつずつ くらべよう。"],
    surface:["ものの そとの かたちを みよう。","いろ、もよう、おおきさが かわっても、かたちの なかまは おなじだよ。","「まわす」を おして、たいらな ところの ふちを くらべよう。"],
  };
  let panel, index, state, say;
  const stage = () => stages[index];
  const row = () => stage()?.rows[state.results.length];
  const solo = () => index === stages.length - 1;

  function picture(item, turn = 0, showEdge = false) {
    const view = (item.view + turn) % 3;
    const [body, light, shade] = colors[item.color];
    const ink = "#30445a";
    const edgeStyle = ' data-flat-edge fill="none" stroke="#123953" stroke-width="4" stroke-dasharray="6 3"';
    let shapes, edge, angle = 0;
    if (item.kind === "box") {
      const [w,h,depth] = [[68,43,37],[37,68,43],[43,37,68]][view];
      const d = depth * .57;
      const x = 65 - (w+d)/2, y = 50 - (h-d*.58)/2, r = x+w, b = y+h;
      const face = (points,fill) => '<polygon points="'+points+'" fill="'+fill+'"/>';
      edge = '<polygon points="'+x+','+y+' '+r+','+y+' '+r+','+b+' '+x+','+b+'"'+edgeStyle+'/>';
      shapes = face(x+','+y+' '+(x+d)+','+(y-d*.58)+' '+(r+d)+','+(y-d*.58)+' '+r+','+y, light) +
        face(r+','+y+' '+(r+d)+','+(y-d*.58)+' '+(r+d)+','+(b-d*.58)+' '+r+','+b, shade) +
        face(x+','+y+' '+r+','+y+' '+r+','+b+' '+x+','+b, body) +
        print(item.pattern, (x+r)/2, (y+b)/2);
    } else if (item.kind === "tube") {
      const [r, depth, length] = [[25,9,53],[25,19,37],[25,24,16]][view];
      const y = 50-length/2, b = y+length;
      angle = [0, -72, 28][view];
      edge = '<ellipse cx="65" cy="'+y+'" rx="'+r+'" ry="'+depth+'"'+edgeStyle+'/>';
      shapes = '<path d="M '+(65-r)+' '+y+' v '+length+' a '+r+' '+depth+' 0 0 0 '+(2*r)+' 0 v -'+length+' Z" fill="'+body+'"/>'+
        print(item.pattern,65,Math.min(b-1,y+depth+(length-depth)/2))+
        '<ellipse cx="65" cy="'+y+'" rx="'+r+'" ry="'+depth+'" fill="'+light+'"/>';
    } else {
      angle = view * 55;
      shapes = '<circle cx="65" cy="50" r="31" fill="'+body+'"/>'+
        '<path d="M 45 39 Q 52 26 66 27" fill="none" stroke="'+light+'" stroke-width="5" stroke-linecap="round"/>'+
        print(item.pattern,65,52);
    }
    return '<svg class="solid-picture" viewBox="0 0 130 100" aria-hidden="true">'+
      '<g stroke="'+ink+'" stroke-width="2" stroke-linejoin="round" transform="translate(65 50) scale('+item.size+
      ') rotate('+angle+') translate(-65 -50)">'+shapes+(showEdge && edge ? edge : '')+'</g></svg>';
  }

  function print(pattern,x,y) {
    if (!pattern) return "";
    return pattern === 1 ?
      '<path d="M '+(x-13)+' '+(y+4)+' l 8 -8 8 8 8 -8" fill="none" stroke="#435c73"/>' :
      [-8,0,8].map(offset => '<circle cx="'+(x+offset)+'" cy="'+y+'" r="2.1" fill="#435c73" stroke="none"/>').join("");
  }

  function description(item, turn) {
    if (item.kind === "box") return ["ひろい たいらな ところが てまえ","たてに ながい たいらな ところが てまえ","かどの ある ひろい ところが みえる"][(item.view+turn)%3];
    if (item.kind === "tube") return ["まるい はしが うえ","まるい はしが よこ","まるい はしが てまえ。おくへ つづいて いる"][(item.view+turn)%3];
    return "どの むきからも まるく、へりの ない ふくらみ";
  }

  function load() {
    try { return JSON.parse(LessonRuns.storage.getItem(key)) || {}; } catch { return {}; }
  }
  function save() {
    const all = load();
    all[index] = state;
    try { LessonRuns.storage.setItem(key, JSON.stringify(all)); } catch {}
  }
  const fresh = (results = []) => ({ results, picks:[], turn:0, candidateTurns:[0,0,0], seen:false, hint:0, level:0, open:false, issue:"", done:false, edge:false });
  const spoken = () => index === undefined ? title : !row() ? "この れんしゅうは おわったよ。" :
    state.done ? "できたね。" : state.intro !== undefined ? "べつの みほんを まわして みよう。" : talks[row().mode];
  const button = (action, label, cls = "quiet-button", attrs = "") =>
    '<button type="button" class="'+cls+'" id="solid-'+action+'"'+attrs+'>'+label+'</button>';

  function edgeClue(item) {
    if (item.kind === "box") return "てまえの たいらな ところ。ふちに かどが あるね。";
    if (item.kind === "tube") return "はしの たいらな ところ。ふちは まるいね。";
    return "どの むきでも、たいらな ところの ふちは ないよ。";
  }

  function canShowEdge(q) {
    return q.mode === "inspect" && state.seen && !state.done &&
      (state.edge || !state.results.length || state.open && state.hint >= 2);
  }

  function target(q) {
    const name = q.mode === "sort" ? "みほん" : q.target.name;
    return '<div class="solid-target'+(q.mode === "inspect" ? ' solid-inspect' : '')+'"><div><div class="solid-name">'+name+'</div>'+
      '<div role="img" aria-label="'+description(q.target,state.turn)+'">'+picture(q.target,state.turn,state.edge)+'</div></div>'+
      (state.done || q.mode === "sort" ? "" : '<div class="solid-view-actions">'+button("turn","まわす")+
        (canShowEdge(q) ? button("edge",state.edge ? "しるしを けす" : "ふちを みる","quiet-button",
          ' aria-pressed="'+Boolean(state.edge)+'"') : "")+'</div>')+
      (state.edge ? '<p class="solid-edge-note" role="status">'+edgeClue(q.target)+'</p>' : "")+'</div>';
  }

  function choices(q) {
    const labelsForQuestion = q.mode === "inspect" ? features : q.choices;
    return '<div class="solid-choices'+(q.mode === "inspect" ? ' solid-features' : '')+
      '" role="group" aria-label="えらぶ">'+labelsForQuestion.map((item,i) => {
        const pressed = state.picks.includes(i);
        if (q.mode === "inspect") return button(i,item,"option",' aria-pressed="'+pressed+'"'+(state.done ? ' disabled' : ''));
        const name = labels[i];
        const turn = q.mode === "sort" ? state.candidateTurns[i] : 0;
        const card = button(i,picture(item,turn)+'<span>'+labels[i]+'</span>',"option",
          ' aria-label="'+name+'。'+description(item,turn)+'" aria-pressed="'+pressed+'"'+(state.done ? ' disabled' : ''));
        return q.mode === "sort" ? '<div class="solid-card">'+card+(state.done ? "" :
          button("turn-"+i,"まわす","quiet-button",' aria-label="'+labels[i]+'を まわす"'))+'</div>' : card;
      }).join("")+'</div>';
  }

  function help() {
    const track = hints[state.issue] || hints[row().mode === "inspect" ? "flat" : "surface"];
    const example = '<p>べつの みほん。ドアどめの そこは、つくえに ぴたっと つくよ。</p>'+
      '<div class="solid-example" role="img" aria-label="くさびの たいらな そこが、つくえの うえに のって いる">'+
      '<svg class="solid-picture" viewBox="0 0 130 72" aria-hidden="true">'+
      '<path d="M17 62H114" stroke="#30445a" stroke-width="2"/>'+
      '<path d="M30 62 44 48 67 12 53 26Z" fill="#a1b4c4" stroke="#30445a" stroke-width="2"/>'+
      '<path d="M53 26 67 12 109 48 95 62Z" fill="#edf1f4" stroke="#30445a" stroke-width="2"/>'+
      '<path d="M30 62 53 26 95 62Z" fill="#c3d0da" stroke="#30445a" stroke-width="2"/></svg>'+'</div><p>いまの もんだいでも、たいらな ところを さがそう。</p>';
    return '<aside id="solid-help" class="carry-help" tabindex="-1">'+
      (state.hint === 4 ? example : '<p>'+track[state.hint-1]+'</p>'+button("more","もうすこし ヒント"))+'</aside>';
  }

  function introduction(focus) {
    const inspect = row().mode === "inspect";
    const item = inspect ? {kind:"box",color:2,view:0,size:.9,pattern:1} :
      {kind:"tube",color:2,view:0,size:.94,pattern:1};
    const step = state.intro;
    const turned = step > 0;
    const edge = step > 1;
    const finished = inspect ? edge : step === 3;
    const name = inspect ? "けしごむの はこ" : "シールの つつ";
    const prompt = !turned ? name+"を まわそう。" : !edge ? "たいらな ところの ふちを みよう。" :
      inspect ? edgeClue(item) : finished ? "いろが ちがっても、まるい たいらな はしが あるね。" :
      "まるい たいらな はしが あるのは どっち？";
    const view = (turn, label, mark) => '<div><p>'+label+'</p><div role="img" aria-label="'+
      description(item,turn)+'">'+picture(item,turn,mark)+'</div></div>';
    const choices = [
      {kind:"ball",color:2,view:1,size:.66,pattern:1},
      {kind:"tube",color:1,view:2,size:1.06,pattern:2},
    ];
    const comparison = !inspect && edge ? '<div class="solid-model-choices" role="group" aria-label="みほんの なかまを えらぶ">'+
      choices.map((candidate,i) => button("model-choice-"+i,picture(candidate,0,finished && i===1)+
        '<span>'+labels[i]+(finished && i===1 ? " ✓" : "")+'</span>',"option",
        ' aria-label="'+labels[i]+'。'+description(candidate,0)+'"'+(finished ? " disabled" : ""))).join("")+'</div>' : "";
    panel.innerHTML = '<a class="back-link" href="#solid">れんしゅうを えらぶ</a>'+
      '<h2 id="stage-title" tabindex="-1">'+stage().title+'</h2><small>べつの みほん</small>'+
      '<h3 class="carry-prompt" id="solid-prompt" tabindex="-1">'+prompt+'</h3>'+
      '<div class="solid-target solid-model">'+view(0,"はじめの むき",false)+
      (turned ? view(1,"まわした あと",edge) : '')+'</div>'+comparison+
      (state.issue === "model" ? '<p class="carry-status" role="status">はしの ふちを、みほんと くらべよう。</p>' : "")+
      (finished ? button("begin","れんしゅうへ","primary") :
        !edge ? button(turned ? "model-edge" : "model",turned ? "ふちを みる" : "まわす","primary") : "");
    if (focus) panel.querySelector(focus)?.focus({preventScroll:focus === "#stage-title"});
  }

  function render(focus) {
    if (state.intro !== undefined) return introduction(focus);
    const q = row();
    const count = state.results.filter(level => level === 0).length;
    const status = state.done ? "できたね。" : state.issue ?
      (solo() ? "もういちど たしかめよう。" : feedback[state.issue]) : "";
    panel.innerHTML = '<a class="back-link" href="#solid">れんしゅうを えらぶ</a>'+
      '<h2 id="stage-title" tabindex="-1">'+stage().title+'</h2>'+
      (q ? '<small class="carry-progress">'+(state.results.length+1)+' / '+stage().rows.length+'もん</small>' : "")+
      '<h3 class="carry-prompt" id="solid-prompt" tabindex="-1">'+(q ? talks[q.mode] : spoken())+'</h3>'+
      (q ? target(q)+choices(q)+'<p class="carry-status" id="solid-status" role="status" tabindex="-1">'+status+'</p>'+
        '<div class="carry-actions">'+(state.done ? button("next","つぎへ","primary") : button("check","たしかめる","primary")+
          (solo() ? "" : button("hint",state.open ? "ヒントを とじる" : "ヒント","quiet-button",
            ' aria-expanded="'+state.open+'" aria-controls="solid-help"')) )+'</div>'+
        (state.open && !state.done ? help() : solo() ? "" : '<aside id="solid-help" hidden></aside>') :
        '<p>さいしょから じぶんで できた '+count+' / '+state.results.length+'もん</p>'+
        button("restart","もう一度")+
        (!solo() ? ' <a class="back-link" href="#solid/'+(index+2)+'">つぎの れんしゅう</a>' : ""));
    if (focus) panel.querySelector(focus)?.focus({ preventScroll:focus === "#stage-title" || focus.startsWith("#solid-turn") || /^#solid-[0-2]$/.test(focus) });
  }

  function click(event) {
    const control = event.target.closest("button[id^=solid-]");
    if (!control) return;
    const action = control.id.slice(6);
    const q = row();
    let focus = "#"+control.id;
    if (action === "model") {
      state.intro = 1;
      focus = "#solid-model-edge";
    } else if (action === "model-edge") {
      state.intro = 2;
      focus = q.mode === "inspect" ? "#solid-begin" : "#solid-model-choice-0";
    } else if (action.startsWith("model-choice-")) {
      state.issue = action.endsWith("-0") ? "model" : "";
      if (!state.issue) {
        state.intro = 3;
        focus = "#solid-begin";
      }
    } else if (action === "begin") {
      delete state.intro;
      state.issue = "";
      focus = "#solid-prompt";
    } else if (/^[0-2]$/.test(action)) {
      const i = Number(action);
      state.picks = state.picks.includes(i) ? state.picks.filter(pick => pick !== i) :
        q.mode === "sort" ? [...state.picks,i] : [i];
      if (!state.open) state.issue = "";
    } else if (action === "turn") {
      state.turn = (state.turn + 1) % 3;
      state.seen = true;
      if (!state.open) state.issue = "";
      say(description(q.target,state.turn));
    } else if (action === "edge") {
      state.edge = !state.edge;
      if (state.edge) state.level = Math.max(state.level,2);
    } else if (action.startsWith("turn-")) {
      const i = Number(action.slice(5));
      state.candidateTurns[i] = (state.candidateTurns[i]+1) % 3;
      say(description(q.choices[i],state.candidateTurns[i]));
    } else if (action === "check") {
      const problem = issue(q,state.picks,state.seen);
      if (problem !== "blank" && problem !== "turn") state.level = Math.max(state.level,problem ? 1 : 0);
      if (problem !== state.issue && state.open) state.hint = 1;
      state.issue = problem;
      state.done = !problem;
      if (state.done) {
        state.open = false;
        state.edge = false;
      }
      render(state.done ? "#solid-next" : "#solid-status");
      say(state.done ? "できたね。" : solo() ? "もういちど たしかめよう。" : feedback[problem]);
      save();
      return;
    } else if (action === "hint" || action === "more") {
      state.open = action === "more" || !state.open;
      if (!state.open && state.results.length) state.edge = false;
      if (state.open) {
        state.hint = action === "more" ? Math.min(4,state.hint+1) : Math.max(1,state.hint);
        state.level = Math.max(state.level,state.hint);
        focus = "#solid-help";
      }
    } else if (action === "next" || action === "restart") {
      state = fresh(action === "next" ? [...state.results,state.level] : []);
      focus = "#solid-prompt";
      say(spoken());
    } else return;
    save();
    render(focus);
  }

  function route(app, requested, speak, shouldFocus) {
    say = speak;
    index = undefined;
    const saved = load();
    app.innerHTML = '<section class="lesson-panel carry-lesson solid-lesson" aria-label="'+title+'"></section>';
    panel = app.firstElementChild;
    if (requested === undefined) {
      panel.innerHTML = '<a class="back-link" href="#home">もくじへ</a><h2 id="stage-title" tabindex="-1">'+title+'</h2>'+
        '<ul class="group-menu">'+stages.map(({title,rows},i) =>
          '<li><a href="#solid/'+(i+1)+'">'+title+'</a> <small>'+(saved[i]?.results.length || 0)+
          ' / '+rows.length+'もん</small></li>').join("")+'</ul>';
      if (shouldFocus) panel.querySelector("#stage-title").focus({preventScroll:true});
      return null;
    }
    index = Math.max(0,Math.min(stages.length-1,requested));
    state = { ...fresh(), ...saved[index] };
    if (!saved[index] && !solo()) state.intro = 0;
    panel.addEventListener("click",click);
    render(shouldFocus ? "#stage-title" : undefined);
    if (shouldFocus) say(spoken());
    return index;
  }

  return { route, spoken };
})();
