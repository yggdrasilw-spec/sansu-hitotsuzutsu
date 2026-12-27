"use strict";

const GradeOneReview = (() => {
  const title = "1年生の まとめ";
  // G1-01 through G1-22 in ledger order. The routes reuse existing problems.
  const skills = [
    ["hour", "とけい", "なんじ・なんじはん", "half/5", "half/3"],
    ["minute", "とけい", "なんじ なんぷん", "minutes/4", "minutes/3"],
    ["large", "かず", "100を こえる かず", "numbers/11", "numbers/10"],
    ["lines", "しき・けいさん", "ふたつの れつの ちがい", "queue/4", "queue/6"],
    ["flat", "かたち・くらべかた", "てんを つないで かたちを つくる", "shape/5", "shape/3"],
    ["count", "かず", "ひとつずつ かぞえる", "group/3", "group/1"],
    ["ordinal", "かず", "なんばんめ・なんにん", "ordinal/5", "ordinal/4"],
    ["join", "しき・けいさん", "あわせた かずを しきに する", "combine/4", "combine/1"],
    ["sort", "かず", "えを ならべて くらべる", "sort/4", "sort/2"],
    ["tens", "かず", "10の たばと ばら", "early-tens/2", "early-tens/1"],
    ["three", "しき・けいさん", "3つの かずの けいさん", "three/4", "three/3"],
    ["capacity", "かたち・くらべかた", "かさを くらべる", "capacity/4", "capacity/1"],
    ["carry", "しき・けいさん", "くりあがる たしざん", "carry/4", "carry/2"],
    ["borrow", "しき・けいさん", "くりさがる ひきざん", "borrow/4", "borrow/2"],
    ["remain", "しき・けいさん", "のこりの かずを しきに する", "remain/4", "remain/2"],
    ["length", "かたち・くらべかた", "ながさを くらべる", "length/4", "length/1"],
    ["solid", "かたち・くらべかた", "はこや ボールの かたち", "solid/4", "solid/2"],
    ["board", "しき・けいさん", "こまを すすめる たしざん", "sugoroku/4", "sugoroku/1"],
    ["loose", "しき・けいさん", "10の たばを のこして たす・ひく", "early-tens/7", "early-tens/5", "early-tens/6"],
    ["make", "しき・けいさん", "10を つくる", "make-ten/2", "make-ten/1"],
    ["take", "しき・けいさん", "10から ひく", "take-ten/2", "take-ten/1"],
    ["bridge", "しき・けいさん", "10から ひいて たす", "ten-bridge/2", "ten-bridge/1"],
  ];
  const entry = "review-one/1";
  const mixId = "mix";
  const mixKey = "sansu-hitotsuzutsu-review-one-mix-v1";
  const mixUnits = {count: "group/1", length: "length/1", join: "combine/1"};
  const labels = {top: "うえ", bottom: "した", same: "おなじ"};
  function numberOptions(answer, offset) {
    const choices = [answer-1,answer,answer+1];
    return [...choices.slice(offset),...choices.slice(0,offset)];
  }
  const count = (a,b,layout,offset) => ({kind:"count", a,b,layout, answer:a+b, options:numberOptions(a+b,offset)});
  const length = (a,b) => ({kind:"length", a,b, answer:a===b?"same":a>b?"top":"bottom", options:["top","bottom","same"]});
  const join = (a,b,layout,offset) => ({kind:"join", a,b,layout, answer:a+b, options:numberOptions(a+b,offset)});
  const mixedSets = [
    [count(3,2,"dots",0), length(4,6), join(2,6,"story",2)],
    [join(5,4,"formula",1), count(4,4,"tiles",2), length(5,5)],
    [length(7,5), join(3,4,"story",0), count(4,2,"dots",1)],
  ];
  const skillHash = id => "#review-one/" + id;
  const topic = () => new URLSearchParams(location.search).get("topic");

  function exerciseLink(id, route) {
    const url = new URL(location.href);
    url.searchParams.set("review", id);
    url.hash = route;
    return url.href.replaceAll("&", "&amp;");
  }

  function summaryLink(id) {
    const url = new URL(location.href);
    url.searchParams.delete("review");
    url.hash = skillHash(id);
    return url.href;
  }

  function updateReturn() {
    const nav = document.getElementById("review-one-return");
    const id = new URLSearchParams(location.search).get("review");
    const skill = skills.find(([key]) => key === id);
    const route = location.hash.slice(1);
    const active = id === mixId ? Object.values(mixUnits).includes(route) : Boolean(skill?.slice(3).includes(route));
    nav.hidden = !active;
    if (active) nav.firstElementChild.href = summaryLink(id);
  }

  function freshMix(set = 0) {
    return { set, results: [], choice: null, hint: false, usedHelp: false, retried: false, correct: false };
  }

  function loadMix() {
    try {
      const saved = JSON.parse(LessonRuns.storage.getItem(mixKey));
      if (mixedSets[saved?.set] && Array.isArray(saved.results) && saved.results.length <= mixedSets[saved.set].length) return saved;
    } catch {}
    return freshMix();
  }

  function saveMix(state) {
    try { LessonRuns.storage.setItem(mixKey, JSON.stringify(state)); } catch {}
  }

  function mixPrompt(item) {
    if (!item) return "3もん おわったよ。";
    if (item.kind === "count") return "ぜんぶで いくつ？";
    if (item.kind === "length") return "どちらが ながい？";
    return item.layout === "formula" ? item.a+" たす "+item.b+"は いくつ？" :
      "シールが "+item.a+"まい あります。"+item.b+"まい ふえると、ぜんぶで なんまい？";
  }

  function tokens(n, tile, name) {
    return '<span class="review-mix-tokens'+(tile?" review-mix-square":"")+'" role="img" aria-label="'+name+'">'+
      '<i aria-hidden="true"></i>'.repeat(n)+'</span>';
  }

  function mixFigure(item, opened) {
    const {kind,a,b,layout} = item;
    if (kind === "length") return '<div class="review-mix-measure'+(opened?' is-guided':'')+'">'+
      [["うえ",a],["した",b]].map(([name,n])=>'<div><span>'+name+'</span>'+
        tokens(n,true,n+"ますの おび")+'</div>').join("")+'</div>';
    if (kind === "count") return '<div class="review-mix-count review-mix-rows'+(opened?' is-guided':'')+'">'+
      tokens(a,layout==="tiles",a+"こ")+tokens(b,layout==="tiles",b+"こ")+'</div>';
    const expression = layout === "formula" ? '<p class="review-mix-formula">'+a+' ＋ '+b+' ＝ □</p>' : "";
    return expression+(opened?'<div class="review-mix-count is-guided">'+tokens(a,true,"はじめの "+a+"まい")+
      '<span aria-hidden="true">＋</span>'+tokens(b,true,"あとからの "+b+"まい")+'</div>':"");
  }

  function renderMix(app, speak, shouldFocus) {
    let state = loadMix();
    const hintText = {
      count:"ひとつめの れつから、ひとつずつ かぞえよう。つぎの れつも わすれずに。",
      length:"ひだりの はしは おなじ ばしょ。みぎの はしを くらべよう。",
      join:"はじめの ぶんと、あとから ふえた ぶんを あわせよう。",
    };
    const button = (id,label,attrs="")=>'<button id="review-mix-'+id+'" type="button" '+attrs+'>'+label+'</button>';
    const draw = (focus, read = false) => {
      const items = mixedSets[state.set];
      const item = items[state.results.length];
      const own = state.results.filter(Boolean).length;
      const summary = '<p>はじめに ひとりで できた：'+own+' / '+items.length+'もん</p>'+
        '<p>ヒントや やりなおし：'+(items.length-own)+'もん</p>'+
        (state.set+1 < mixedSets.length ? button("another","べつの もんだいへ",'class="primary"') :
          '<p>3つの くみを ためしたよ。</p>'+button("restart","もういちど さいしょから",'class="quiet-button"'));
      const options = item && item.options.map((value,i)=>button("choice-"+i,labels[value]||value,
        'class="option" aria-pressed="'+(state.choice===i)+'"'+(state.correct?' disabled':''))).join("");
      const exercise = item ? mixFigure(item,state.hint)+
        '<div class="review-mix-options" role="group" aria-label="こたえ">'+options+'</div>'+
        '<p id="review-mix-status" role="status">'+(state.correct?"できたね。":state.retried?"もういちど みてみよう。":"")+'</p>'+
        '<div class="review-mix-actions">'+(state.correct ? button("next","つぎへ",'class="primary"') :
          button("check","たしかめる",'class="primary"'+(state.choice===null?' disabled':''))+
          button("hint",state.hint?"ヒントを とじる":"ヒント",'class="quiet-button" aria-expanded="'+state.hint+'"'))+'</div>'+
        (state.hint&&!state.correct ? '<p id="review-mix-help" tabindex="-1">'+hintText[item.kind]+'</p>' : "")+
        ((state.retried||state.hint)&&!state.correct ? '<p><a class="back-link" href="'+exerciseLink(mixId,mixUnits[item.kind])+'">この ところを れんしゅう</a></p>' : "") : summary;
      app.innerHTML = '<section class="review review-one lesson-panel"><a class="back-link" href="#review-one">まとめに もどる</a>'+
        '<h2 id="stage-title" tabindex="-1">いろいろな もんだい</h2>'+
        (item ? '<p>'+(state.results.length+1)+' / '+items.length+'もん</p>' : "")+
        '<h3 id="review-mix-prompt" tabindex="-1">'+mixPrompt(item)+'</h3>'+exercise+'</section>';
      const panel = app.firstElementChild;
      panel.addEventListener("click", event=>{
        const control = event.target.closest("button[id^='review-mix-']");
        if (!control) return;
        const action = control.id.slice(11);
        let target = control.id;
        if (action.startsWith("choice-")) state.choice = Number(action.slice(7));
        else if (action === "check") {
          if (item.options[state.choice] === item.answer) {
            state.correct = true;
            state.hint = false;
            target = "review-mix-next";
          } else state.retried = true;
        } else if (action === "hint") {
          state.hint = !state.hint;
          state.usedHelp = true;
          if (state.hint) target = "review-mix-help";
        } else if (action === "next") {
          state = {...freshMix(state.set), results:[...state.results,!state.usedHelp&&!state.retried]};
          target = "review-mix-prompt";
        } else if (action === "another" || action === "restart") {
          state = freshMix(action === "another" ? state.set+1 : 0);
          target = "review-mix-prompt";
        }
        saveMix(state);
        draw(target,["next","another","restart"].includes(action));
      });
      if (focus) panel.querySelector("#"+focus)?.focus();
      if (read) speak(mixPrompt(item));
    };
    draw(shouldFocus ? "review-mix-prompt" : "",shouldFocus);
  }

  function render(app, id, speak, shouldFocus) {
    if (id === mixId) return renderMix(app,speak,shouldFocus);
    const skill = skills.find(([key]) => key === id);
    const back = skill ? "#review-one" : "#home";
    const backLabel = skill ? "まとめに もどる" : "もくじに もどる";
    const label = skill ? skill[2] : title;
    let content;
    if (skill) {
      const [key, , , check, ...practice] = skill;
      content = '<p>まず 1もん、ヒントを おさずに やってみよう。</p>'+
        '<a class="primary review-one-link" href="'+exerciseLink(key, check)+'">1もん たしかめる</a>'+
        '<div class="review-one-practice"><h3>むずかしかったら</h3>'+
        '<p>れんしゅうしてから、もういちど たしかめよう。</p>'+
        practice.map(route => {
          const [, name] = SansuDbLinks.steps.find(([value]) => value === route);
          return '<a class="back-link" href="'+exerciseLink(key, route)+'">'+name+'</a>';
        }).join("")+'</div>';
    } else {
      const areas = [...new Set(skills.map(([, area]) => area))];
      const selectedTopic = topic();
      const recommended = selectedTopic && skills.find(([, , , check]) =>
        SansuDbLinks.steps.some(([route, , ...topics]) => route === check && topics.includes(selectedTopic)));
      const mixed = loadMix();
      const continuing = mixed.choice !== null || mixed.results.length > 0 || mixed.hint || mixed.set > 0;
      content = '<p>かず・ながさ・たしざんを、1もんずつ たしかめよう。</p>'+
        '<a class="primary review-mix-start" href="'+skillHash(mixId)+'">'+
        (continuing?"いろいろな もんだいの つづき":"いろいろな もんだいを はじめる")+'</a>'+
        '<details class="review-one-area"><summary>れんしゅうの みほん</summary>'+
        '<p>ひだりを そろえて、みぎの はしを くらべるよ。</p>'+mixFigure(length(3,6),false)+
        '<a class="back-link" href="'+skillHash("length")+'">ながさを れんしゅう</a></details>'+
        '<p>れんしゅう したい ところを えらぶ</p>'+
        (recommended ? '<p><a class="back-link" href="'+skillHash(recommended[0])+'">'+recommended[2]+'</a></p>' : "")+
        areas.map(area => '<details class="review-one-area"><summary>'+area+'</summary><ul>'+
          skills.filter(([, group]) => group === area).map(([key, , name]) =>
            '<li><a class="back-link" href="'+skillHash(key)+'">'+name+'</a></li>').join("")+
          '</ul></details>').join("");
    }
    app.innerHTML = '<section class="review review-one lesson-panel"><a class="back-link" href="'+back+'">'+backLabel+'</a>'+
      '<h2 id="stage-title" tabindex="-1">'+label+'</h2>'+content+'</section>';
    if (shouldFocus) {
      app.querySelector("#stage-title").focus({ preventScroll: true });
      window.scrollTo(0, 0);
      speak(spoken(id));
    }
  }

  function spoken(id) {
    if (id === mixId) {
      const state = loadMix();
      return mixPrompt(mixedSets[state.set][state.results.length]);
    }
    return skills.some(([key]) => key === id) ? "まず 1もん、ヒントを おさずに やってみよう。" :
      "いろいろな もんだいから はじめよう。れんしゅう したい ところも えらべるよ。";
  }

  return { title, skills, mixedSets, entry, render, spoken, updateReturn };
})();
if (typeof module === "object") module.exports = GradeOneReview;
