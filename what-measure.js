"use strict";

const WhatMeasureData = (() => {
  const title = "なにを はかる？";
  const topic = "tb-me1-quantity-attribute";
  const tools = {height:"ものさし",mass:"てんびん",capacity:"おなじ コップ"};
  const questions = {
    height:"どちらの いれものが せが たかい？",
    mass:"からの いれもの。どちらが おもい？",
    capacity:"どちらの いれものに みずが おおく はいる？",
  };
  // All vessels have the same depth; mass refers to the empty vessel.
  const bottle = (width,capacity,mass) => ({width,capacity,mass,height:234*capacity/width});
  const first = [bottle(17,3,2),bottle(43,5,4)];
  const second = [bottle(32,6,5),bottle(22,5,2)];
  const third = [bottle(24,5,5),bottle(38,6,3)];
  const example = {kind:"capacity",bottles:[bottle(28,4,6),bottle(12,3,3)]};
  const row = (kind,bottles) => ({kind,bottles});
  const stages = [
    {title:"どうやって くらべる？",topics:[topic],rows:[row("height",first),row("capacity",first),row("mass",first)]},
    {title:"はかりかたを じぶんで えらぶ",topics:[topic],solo:true,rows:[
      row("capacity",second),row("mass",third),row("height",second),
    ]},
  ];
  const answer = ({kind,bottles:[a,b]}) => Number(b[kind]>a[kind]);
  return {title, tools, questions, stages, example, answer};
})();
if(typeof module!=="undefined") module.exports = WhatMeasureData;

const WhatMeasureLesson = (() => {
  const {title,tools,questions,stages,example,answer}=WhatMeasureData;
  const key = "sansu-hitotsuzutsu-what-measure-v1";
  const labels = ["あ","い"];
  let panel,index,state,say;
  const lesson = () => stages[index];
  const row = () => state.model ? example : lesson()?.rows[state.results.length];
  const read = () => {
    try {return JSON.parse(LessonRuns.storage.getItem(key))||{};} catch {return {};}
  };
  const save = () => {
    try {LessonRuns.storage.setItem(key,JSON.stringify({...read(),[index]:state}));} catch {}
  };
  const fresh = (results=[],model=false) => ({
    results,model,tool:model?"capacity":"",amount:[0,0],pick:null,status:"",hint:false,helped:false,done:false,
  });
  const button = (action,label,attrs="",cls="quiet-button") =>
    '<button type="button" class="'+cls+'" id="measure-attr-'+action+'"'+attrs+'>'+label+'</button>';
  const spoken = () => index===undefined ? title : !row() ? "れんしゅう おしまい。" :
    state.done ? "できたね。" : questions[row().kind];
  const active = row => state.tool===row.kind;
  const limit = (row,i) => row.kind==="capacity" ? row.bottles[i].capacity : 1;
  const complete = row => active(row) && state.amount.every((n,i)=>n===limit(row,i));
  const axis = '<path d="M12 135H308" fill="none" stroke="#627889" stroke-width="2"/>';
  const toolTip = {
    height:"つくえから いれものの 上の ふちまでを くらべるよ。",
    mass:"からの いれものを のせるよ。おもい ほうの さらが さがるよ。",
    capacity:"おなじ コップで、一ぱいずつ。いっぱいまで 入れて くらべるよ。",
  };

  function bottlesArt(item) {
    const balance = item.kind==="mass" && active(item);
    const both = balance && complete(item);
    const loaded = item.bottles.map((b,i)=>b.mass*state.amount[i]);
    const lower = both ? answer(item) : Number(loaded[1]>loaded[0]);
    const tilted = i => loaded[0]===loaded[1] ? 0 : (i===lower ? 13 : -13);
    const plateY = i => 118+tilted(i);
    const placement = i => balance && state.amount[i] ? plateY(i) : 135;
    const one = (b,i) => {
      const x = 82+i*156, floor = placement(i);
      const top = floor-b.height*1.75;
      const half = b.width*.9;
      const water = item.kind==="capacity" && active(item) ? CapacityData.height(state.amount[i],b.width)*1.75 : 0;
      const liquid = water ? '<rect fill="#74b8dd" x="'+(x-half)+'" y="'+(floor-water)+'" width="'+2*half+'" height="'+water+'"/>' : "";
      const vessel='<path d="M'+(x-half)+' '+top+'V'+floor+'H'+(x+half)+'V'+top+'" fill="none" stroke="#2c5575" stroke-width="3"/>';
      const opening='<path d="M'+(x-half)+' '+top+'H'+(x+half)+'" fill="none" stroke="#7c92a3" stroke-width="2" stroke-dasharray="5 4"/>';
      const ruler = item.kind==="height" && active(item) && state.amount[i] ?
        '<path d="M'+(x+half+12)+' '+top+'V'+floor+' M'+(x+half+5)+' '+top+'h14 M'+(x+half+5)+' '+floor+'h14" stroke="#885718" stroke-width="3" fill="none"/>' : "";
      const cups = item.kind==="capacity" && active(item) ? "　"+state.amount[i]+"はい" : "";
      return liquid+vessel+opening+ruler+'<text x="'+x+'" y="161">'+labels[i]+cups+'</text>';
    };
    const beam = balance ? '<path d="M82 '+plateY(0)+'L238 '+plateY(1)+
      ' M65 '+plateY(0)+'h34 M221 '+plateY(1)+'h34 M160 118v23 M147 141h26" fill="none" stroke="#8b601f" stroke-width="4"/>' : axis;
    const alt = item.bottles.map((b,i)=>labels[i]+"の いれもの。"+
      (item.kind==="capacity" && active(item) ? state.amount[i]+"はい 入れた。" :
        item.kind==="height" && active(item) && state.amount[i] ? "下と 上の ふちに ものさしを 合わせた。" : "")).join(" ") +
      (both ? labels[lower]+"の さらが さがった。" :
        item.kind==="height" && complete(item) ? labels[answer(item)]+"の 上の ふちが、より 上に ある。" : "");
    return '<svg class="measure-attr-art" viewBox="0 0 320 175" role="img" aria-label="'+alt+'">'+
      beam+item.bottles.map(one).join("")+'</svg>';
  }

  function actions(item) {
    if (state.done) return button("next","つぎへ","","primary");
    if (!active(item)) return '<div class="measure-attr-actions" role="group" aria-label="どうやって くらべる">'+
      Object.entries(tools).map(([id,label])=>button("tool-"+id,label)).join("")+'</div>';
    if (!complete(item)) {
      const verbs={height:"の せを はかる",mass:"を のせる",capacity:"に 1ぱい いれる"};
      return '<div class="measure-attr-actions">'+labels.map((label,i)=>button("act-"+i,label+verbs[item.kind],
        state.amount[i]>=limit(item,i)?" disabled":"","primary")).join("")+'</div>';
    }
    if (state.model) return '<p>「あ」は 4はい、「い」は 3はい。「あ」に おおく はいるね。</p>'+
      button("begin","れんしゅうへ","","primary");
    return '<div class="measure-attr-actions" role="group" aria-label="こたえ">'+labels.map((label,i)=>
      button("pick-"+i,label,' aria-pressed="'+(state.pick===i)+'"')).join("")+'</div>'+
      button("check","たしかめる",state.pick===null?" disabled":"","primary");
  }

  function render(focus) {
    const item=row();
    const prompt=item ? spoken() : "れんしゅう おしまい";
    const help=state.hint ? '<p id="measure-attr-help" tabindex="-1" class="carry-help">'+toolTip[item.kind]+'</p>' : "";
    const instructions=!item ? "" : state.model ? toolTip.capacity : active(item) && !complete(item) ?
      {height:"下を そろえて、上の ふちを 見よう。",mass:"あ と いを、さらの 上に のせよう。",capacity:"あ と いを、おなじ コップで いっぱいに しよう。"}[item.kind] : "";
    panel.innerHTML='<a class="back-link" href="#what-measure">れんしゅうを えらぶ</a>'+
      '<h2 id="stage-title" tabindex="-1">'+lesson().title+'</h2>'+
      (item?'<small>'+(state.model?"べつの みほん":(state.results.length+1)+" / "+lesson().rows.length+"もん")+'</small>':"")+
      '<h3 id="measure-attr-prompt" tabindex="-1">'+prompt.split(' ').map(word=>'<span class="measure-attr-word">'+word+'</span>').join(' ')+'</h3>'+
      (item ? (instructions&&!state.done?'<p>'+instructions+'</p>':"")+bottlesArt(item)+actions(item)+
        (!lesson().solo&&!state.model&&!state.done?button("hint",state.hint?"ヒントを とじる":"ヒント",' aria-expanded="'+state.hint+'"')+help:"")+
        '<p class="carry-status" role="status">'+state.status+'</p>' :
        '<p>さいしょから じぶんで できた '+state.results.filter(Boolean).length+' / '+lesson().rows.length+'もん</p>'+
        (!lesson().solo?'<a class="primary" href="#what-measure/2">じぶんで たしかめる</a> ':"")+button("restart","はじめから"));
    if(focus) (panel.querySelector("#"+focus)||panel.querySelector("#measure-attr-prompt")).focus();
  }

  function click(event) {
    const control=event.target.closest("button[id^=measure-attr-]");
    if(!control||control.disabled)return;
    const action=control.id.slice(13);
    const item=row();
    let focus=control.id;
    if(action.startsWith("tool-")){
      const chosen=action.slice(5);
      if(chosen===item.kind){
        state.tool=chosen; state.status=""; focus="measure-attr-act-0";
      } else {
        state.helped=true;
        state.status=lesson().solo?"きかれている ことを、もう いちど 見よう。":
          {height:"ものさしでは せの たかさを はかれるよ。",mass:"てんびんでは おもさを はかれるよ。",capacity:"コップでは みずが はいる りょうを はかれるよ。"}[chosen];
        say(state.status);
      }
    } else if(action.startsWith("act-")){
      const i=Number(action.at(-1));
      state.amount[i]++;
      if(state.amount[i]===limit(item,i)) focus=complete(item) ?
        state.model?"measure-attr-begin":"measure-attr-pick-0" : "measure-attr-act-"+(1-i);
    } else if(action.startsWith("pick-")){
      state.pick=Number(action.at(-1));state.status="";
    } else switch(action){
      case "hint":
        state.helped=true;state.hint=!state.hint;
        if(state.hint)focus="measure-attr-help";
        break;
      case "check":
        state.done=state.pick===answer(item);
        state.helped||=!state.done;
        state.status=state.done?"":"はかった あ と いを、もう いちど くらべよう。";
        if(state.done){state.hint=false;focus="measure-attr-next";}
        say(state.done?spoken():state.status);
        break;
      case "begin":state=fresh();focus="measure-attr-prompt";say(spoken());break;
      case "next":state=fresh([...state.results,!state.helped]);focus="measure-attr-prompt";say(spoken());break;
      case "restart":state=fresh();focus="measure-attr-prompt";say(spoken());break;
      default:return;
    }
    save();render(focus);
  }

  function route(app,requested,speak,shouldFocus) {
    say=speak;
    index=requested===undefined?undefined:Math.max(0,Math.min(requested,stages.length-1));
    const saved=read();
    app.innerHTML='<section class="lesson-panel measure-attr-lesson" aria-label="'+title+'"></section>';
    panel=app.firstElementChild;
    if(index===undefined){
      panel.innerHTML='<a class="back-link" href="#home">もくじへ</a><h2 id="stage-title" tabindex="-1">'+title+'</h2>'+
        '<ul class="group-menu">'+stages.map((s,i)=>'<li><a href="#what-measure/'+(i+1)+'">'+s.title+'</a> <small>'+
           (saved[i]?.results.length||0)+' / '+s.rows.length+'もん</small></li>').join("")+'</ul>';
      if(shouldFocus)panel.querySelector("#stage-title").focus({preventScroll:true});
      return null;
    }
    state=saved[index]||fresh([],!lesson().solo);
    panel.addEventListener("click",click);
    render(shouldFocus?"stage-title":"");
    if(shouldFocus)say(spoken());
    return index;
  }
  return {route,spoken};
})();
