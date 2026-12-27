"use strict";

const GradeFourReviewData = (() => {
  const title="4年の まとめ";
  function questions(run) {
    const i=run%4;
    const r=[4,7,3,6][i], w=[6,8,7,9][i], h=[9,5,4,6][i];
    const day=["月","火","水","木"][i];
    const graph=GradeFourLineGraph.series(6+i,0,{marked:i,tick:2});
    const spans=[4,5,6,7];
    const neighbors=spans.map(n=>'<tr><th scope="row">'+n+'</th><td>'+(2*n+2)*r+'</td></tr>').join("");
    const side=[13,16,17,19][i], quotient=[21,22,24,23][i], remainder=[6,5,11,9][i];
    const missingGroups=[15,42,7,96][i];
    const angle=[40,50,60,70][i];
    const radians=angle*Math.PI/180;
    const ray=[160-126*Math.cos(radians),160-126*Math.sin(radians)];
    return [
      {area:"計算",practice:"division-column/1",prompt:(side*quotient+remainder)+" ÷ "+side+" の 商は いくつですか。",
        model:"<p>商だけを 入れよう。</p>",answer:String(quotient)},
      {area:"図形",practice:"angle-size/1",prompt:"角Bは 何度ですか。",
        model:'<svg class="g4line-chart" viewBox="0 0 320 216" role="img" aria-label="直線上に となり合う 角Aと 角B。角Aは '+angle+
          '度。"><path d="M35 160 H285 M160 160 L'+ray.join(" ")+'" fill="none" stroke="#174684" stroke-width="4"/>'+
          '<text x="78" y="139">A '+angle+'°</text><text x="195" y="127">B</text></svg>',
        answer:String(180-angle)},
      {area:"面積",practice:"area-measure/1",prompt:"この 長方形の 面積は 何平方センチメートルですか。",
        model:'<svg class="g4line-chart" viewBox="0 0 320 216" role="img" aria-label="横 '+w+'センチ、たて '+h+
          'センチの 長方形。"><rect x="56" y="39" width="'+(w*16)+'" height="'+(h*15)+
          '" fill="#d5e8fa" stroke="#174684" stroke-width="3"/><text x="68" y="27">'+w+' cm</text><text x="'+(67+w*16)+
          '" y="76">'+h+' cm</text></svg>',answer:String(w*h)},
      {area:"量の 関係",practice:"change-patterns/4",prompt:"正方形を 5まいから 6まいに すると、外まわりは 何cm 長く なりますか。",
        model:'<p>一辺が '+r+'cmの 正方形を 一列に つないだ 記ろくです。</p><table class="g4track-table"><caption>正方形と 外まわり</caption>'+
          '<thead><tr><th scope="col">正方形（まい）</th><th scope="col">外まわり（cm）</th></tr></thead><tbody>'+neighbors+'</tbody></table>',
        answer:String(2*r)},
      {area:"数の しくみ",practice:"large-numbers/5",prompt:"2兆 "+missingGroups+"万を 数字で 書こう。",
        model:"",answer:String(2000000000000n+BigInt(missingGroups)*10000n)},
      {area:"データ",practice:"line-graph/3",prompt:day+"よう日は 何こですか。",
        model:GradeFourGraphModel.render(graph,{}),answer:String(graph.values[i])}
    ];
  }
  return {title,questions};
})();

const GradeFourReviewLesson = (() => {
  const {title,questions}=GradeFourReviewData;
  const key="sansu-hitotsuzutsu-grade-four-review-v1";
  let host,speech,state;
  function read() {
    try {
      const saved=JSON.parse(LessonRuns.storage.getItem(key));
      if(Number.isInteger(saved?.run)&&saved.run>=0&&Array.isArray(saved.results)&&saved.results.length<=6&&
        saved.results.every(result=>["independent","practice","skipped"].includes(result))) return saved;
    } catch {}
    let lastSet = 0;
    if (LessonRuns.ordinal) {
      try {
        const initial = JSON.parse(localStorage.getItem(key));
        if (Number.isInteger(initial?.run) && initial.run >= 0) lastSet = initial.run;
      } catch {}
    }
    return {run:lastSet+LessonRuns.ordinal,results:[]};
  }
  function save() {
    try {LessonRuns.storage.setItem(key,JSON.stringify(state));} catch {}
  }
  const current=()=>questions(state.run)[state.results.length];
  const spoken=()=>current()?.prompt??"4年の まとめの きろくです。";
  const labels={independent:"自分で できた",practice:"おさらいへ",skipped:"あとで やってみる"};

  function render(focus=false) {
    const items=questions(state.run);
    const q=items[state.results.length];
    const summary=()=>{
      const rows=items.map(({area,practice},i)=>'<li><div><strong>'+area+'</strong>　'+labels[state.results[i]]+'</div>'+
        (state.results[i]==="independent"?"":'<a class="quiet-button g4review-practice" href="#'+practice+'">'+area+'の おさらい</a>')+'</li>').join("");
      return '<h3 id="g4review-prompt" tabindex="-1">きろく</h3>'+
        '<ul class="g4review-list">'+rows+'</ul><button type="button" class="quiet-button" id="g4review-restart">別の 問題で もう一度</button>';
    };
    const probe=()=>'<p class="carry-progress">'+(state.results.length+1)+' / '+items.length+
      '問　'+q.area+'</p><h3 id="g4review-prompt" tabindex="-1">'+q.prompt+'</h3>'+q.model+
      '<form class="g4review-form"><label class="g4next-input">答え <input name="answer" inputmode="numeric" autocomplete="off" maxlength="25"></label>'+
      '<button type="submit" class="primary">答える</button><button type="button" class="quiet-button" id="g4review-skip">あとで やる</button>'+
      '<p class="carry-status" role="status" hidden></p></form>';
    host.innerHTML='<a class="back-link" href="#home">もくじへ</a><h2 id="stage-title" tabindex="-1">'+title+'</h2>'+
      (q?probe():summary());
    if(focus) host.querySelector("#g4review-prompt").focus({preventScroll:true});
  }

  function advance(result) {
    state.results.push(result);
    save();
    render(true);
    speech(spoken());
  }

  function route(root, narrate, focus) {
    speech=narrate;
    state=read();
    root.innerHTML='<section class="lesson-panel g4next-lesson" aria-label="'+title+'"></section>';
    host=root.firstElementChild;
    render();
    if(focus) host.querySelector("#stage-title").focus({preventScroll:true});
    host.addEventListener("submit",event=>{
      event.preventDefault();
      const input=event.target.elements.answer;
      const value=input.value.normalize("NFKC").trim();
      if(!/^(?:\d+|\d{1,3}(?:,\d{3})+|\d{1,4}(?: +\d{4})+)$/.test(value)) {
        const notice=host.querySelector(".carry-status");
        notice.textContent="答えを 数字で 入れよう。";
        notice.hidden=false;
        input.focus();
        return;
      }
      advance(BigInt(value.replace(/[ ,]/g,""))===BigInt(current().answer)?"independent":"practice");
    });
    host.addEventListener("click",event=>{
      if(event.target.id==="g4review-skip") advance("skipped");
      if(event.target.id==="g4review-restart"){
        state={run:state.run+1,results:[]};
        save();
        render(true);
        speech(spoken());
      }
    });
  }
  return {route,spoken};
})();
