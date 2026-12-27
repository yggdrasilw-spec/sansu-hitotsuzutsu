"use strict";

const GradeFiveCheckup = (() => {
  const items=[
    {area:"数と計算",skill:"2こずつに分ける",story:"箱のラベルは 18、21、24。",prompt:"奇数のラベルは どれ？",
      choices:["18","21","24"],answer:"21",route:"number-groups/1",topic:"s5-parity"},
    {area:"図形",skill:"体積を式にする",story:"たて4 cm、横3 cm、高さ5 cmの直方体。",prompt:"体積は いくつ？",
      unit:"cm³",answer:60,route:"box-volume/4",topic:"s5-volume"},
    {area:"変化と関係",skill:"もとにする量を見つける",story:"花だんに苗が50本。そのうち20本が青い花の苗。",prompt:"青い花の苗は 全体の何パーセント？",
      unit:"%",answer:40,route:"percentage-ratio/3",topic:"s5-percent"},
    {area:"変化と関係",skill:"対応する数を読む",story:"ビーズを 1箱に同じ数ずつ 入れたよ。3箱で18こ。9箱に増やしたよ。",prompt:"ビーズは 全部で何こ？",
      unit:"こ",answer:54,route:"simple-proportion/3",topic:"tb-r5-simple-prop"},
    {area:"データの活用",skill:"帯の区切りを読む",story:"行きたい場所の帯グラフで、森の部分は 20%の目もりから 55%の目もりまで。",prompt:"森を選んだ割合は 何パーセント？",
      unit:"%",answer:35,route:"part-graphs/3",topic:"tb-d5-pie-band-read",
      chart:{names:["川","森","広場"],values:[20,35,45]}},
    {area:"データの活用",skill:"0の記録を平均に入れる",story:"紙の舟を3回流したよ。進んだ長さは 6 cm、0 cm、9 cm。2回目は進まなかったので 0 cm と記録したよ。",prompt:"長さの平均は いくつ？",
      unit:"cm",answer:5,route:"average/4",topic:"s5-average"},
  ];
  const storage="sansu-grade-five-checkup-v1";
  let memory;
  const labels={correct:"自力で確認",incorrect:"見直す候補",skipped:"あとで確認"};
  const parse=(item,raw,parser)=>item.choices?item.choices[Number(raw)]:parser(raw,item.unit);

  function read() {
    if(memory) return memory;
    try {
      const data=JSON.parse(LessonRuns.storage.getItem(storage));
      if(data&&data.started===true&&typeof data.checked==="boolean"&&Array.isArray(data.results)&&
         data.results.length<=items.length&&(!data.checked||data.results.length>0)&&
         data.results.every(status=>Object.hasOwn(labels,status))) return data;
    } catch {}
    return {started:false,results:[],checked:false};
  }
  function save(state) {
    memory=state;
    try { LessonRuns.storage.setItem(storage,JSON.stringify(state)); } catch {}
  }
  function render(host,speak,shouldFocus) {
    const s=read();
    const appTitle='<a class="back-link" href="#grade/5">5年生の もくじへ</a><h2 id="stage-title" tabindex="-1">まとめ</h2>';
    if(!s.started) {
      host.innerHTML=appTitle+'<div class="written-tools"><p>6問を試して、見直したい求め方を選ぼう。</p>'+
        '<button id="g5-checkup-start" class="primary" type="button">はじめる</button></div>';
      host.querySelector("#g5-checkup-start").onclick=()=>{
        save({started:true,results:[],checked:false});
        render(host,speak,true);
      };
      if(shouldFocus) host.querySelector("#stage-title").focus();
      return;
    }

    if(s.results.length===items.length&&!s.checked) {
      host.innerHTML=appTitle+'<section id="g5-checkup-results" tabindex="-1"><h3>もう一度 見たいところ</h3><ul class="g5-checkup-results">'+
        items.map((item,i)=>'<li data-result="'+s.results[i]+'"><strong>'+item.skill+'</strong><p>'+
          item.area+' · '+labels[s.results[i]]+'</p><a href="#'+item.route+'">練習を見る</a> '+
          '<a href="'+SansuDbLinks.dbUrl(item.route,item.topic)+'">教材DBを見る</a></li>').join("")+'</ul>'+
        '<button id="g5-checkup-restart" type="button">もう一度 たしかめる</button></section>';
      host.querySelector("#g5-checkup-restart").onclick=()=>{
        save({started:true,results:[],checked:false});
        render(host,speak,true);
      };
      if(shouldFocus) host.querySelector("#g5-checkup-results").focus();
      return;
    }

    const idx=s.results.length-(s.checked?1:0);
    const item=items[idx], status=s.results[idx];
    const actions=s.checked?
      '<p role="status" data-kind="'+(status==="correct"?"success":"review")+'">'+labels[status]+'</p>'+
      '<div class="written-tools"><button id="g5-checkup-next" class="primary" type="button">'+(idx+1===items.length?"見直しを 選ぶ":"次の問い")+'</button></div>':
      '<form id="g5-checkup-form"><div class="written-tools">'+
      (item.choices?item.choices.map((value,i)=>'<button data-check-choice="'+i+'" type="button">'+value+'</button>').join(""):
        '<label for="g5-checkup-value">答え（'+item.unit+'）</label><input id="g5-checkup-value" inputmode="numeric" autocomplete="off">'+
        '<button id="g5-checkup-submit" class="primary" type="submit">たしかめる</button>')+
      '<button id="g5-checkup-skip" type="button">あとで</button></div>'+
      '<p id="g5-checkup-message" role="status"></p></form>';
    const chart=item.chart?GradeFiveGraphPattern.draw({family:"graph-pattern",kind:"chart-read",style:"band",...item.chart},{},0):"";
    host.innerHTML=appTitle+'<section id="g5-checkup-card"><p>'+(idx+1)+' / '+items.length+'　'+item.area+'</p>'+
      '<p id="g5-checkup-story">'+item.story+'</p>'+'<h3 id="g5-checkup-prompt" tabindex="-1">'+item.prompt+'</h3>'+
      chart+actions+'</section>';
    if(s.checked) host.querySelector("#g5-checkup-next").onclick=()=>{
      save({...s,checked:false});
      render(host,speak,true);
    };
    else {
      function answer(raw,skip=false) {
        const response=skip?null:parse(item,raw,GradeFiveData.parseNumber);
        if(!skip&&(response===null||response===undefined)) {
          host.querySelector("#g5-checkup-message").textContent="数を 入れよう。";
          host.querySelector("#g5-checkup-value")?.focus();
          return;
        }
        save({...s,results:[...s.results,skip?"skipped":response===item.answer?"correct":"incorrect"],checked:true});
        render(host,speak,true);
      }
      host.querySelector("#g5-checkup-form").onsubmit=event=>{
        event.preventDefault();
        const input=host.querySelector("#g5-checkup-value");
        if(input) answer(input.value);
      };
      host.querySelectorAll("[data-check-choice]").forEach(button=>button.onclick=()=>answer(button.dataset.checkChoice));
      host.querySelector("#g5-checkup-skip").onclick=()=>answer("",true);
    }
    if(shouldFocus) {
      if(s.checked) host.querySelector("#g5-checkup-next").focus();
      else {
        host.querySelector("#g5-checkup-prompt").focus();
        speak(item.prompt);
      }
    }
  }
  return {render,items,parse};
})();
if(typeof module!=="undefined") module.exports=GradeFiveCheckup;
