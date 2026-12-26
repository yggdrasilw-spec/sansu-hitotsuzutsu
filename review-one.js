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
    const active = Boolean(skill?.slice(3).includes(location.hash.slice(1)));
    nav.hidden = !active;
    if (active) nav.firstElementChild.href = summaryLink(id);
  }

  function render(app, id, speak, shouldFocus) {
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
      content = '<p>たしかめたい ところを ひとつ えらぼう。</p>'+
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
    return skills.some(([key]) => key === id) ? "まず 1もん、ヒントを おさずに やってみよう。" :
      "たしかめたい ところを ひとつ えらぼう。";
  }

  return { title, skills, entry, render, spoken, updateReturn };
})();
if (typeof module === "object") module.exports = GradeOneReview;
