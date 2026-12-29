"use strict";

const GradeTwoNumberOperations = (() => {
  const units = {
    "g2-sort-groups": {
      title:"形で 分けて、くみで 数える", topic:"tb-n2-group-count-strategy",
      hint:"まず同じ形を 同じ皿へ。くみに入った分と、皿にのこった ばらの 両方を 数えよう。",
      items:[
        {kind:"number-sort-groups",cards:"01001010",size:2},
        {kind:"number-sort-groups",cards:"10100110101",size:3},
        {kind:"number-sort-groups",cards:"011010101100",size:4},
      ],
    },
    "g2-inverse-parts": {
      title:"図を うごかして たし算と ひき算", topic:"tb-o2-addsub-properties",
      hint:"二つの 部分の 場所を かえても、ぜんぶは 同じ。ぜんぶから 一つの 部分を とると、もう一つが のこるよ。",
      items:[
        {kind:"number-inverse",parts:[8,5],take:0},
        {kind:"number-inverse",parts:[6,9],take:1},
        {kind:"number-inverse",parts:[7,11],take:0},
      ],
    },
    "g2-number-range": {
      title:"二つの 条件で 数を 分ける", topic:"tb-n2-classify-number",
      hint:"左の 条件と 右の 条件を 一つずつ 見よう。「より 大きい」「より 小さい」の 端は 入らないよ。",
      items:[
        {kind:"number-range", low:12, high:16, lowIn:false, cards:[11,12,13,15,16,17]},
        {kind:"number-range", low:23, high:29, lowIn:false, cards:[29,25,22,30,23,28]},
        {kind:"number-range", low:34, high:39, lowIn:true, cards:[40,34,39,36,33,38]},
      ],
    },
    "g2-group-count": {
      title:"くみの 大きさを 変えて 数える", topic:"tb-n2-group-count-strategy",
      hint:"くみを ふやしても 玉は ふえないよ。くみの 中の 玉と、くみに 入らなかった 玉を 合わせよう。",
      items:[
        {kind:"number-groups", object:"玉", total:14, choices:[3,4]},
        {kind:"number-groups", object:"ボタン", total:17, choices:[3,5,6]},
        {kind:"number-groups", object:"シール", total:19, choices:[4,5,6]},
      ],
    },
    "g2-hundreds-rest": {
      title:"百の まとまりと ばらを 合わせる", topic:"tb-n2-relative",
      hint:"大きい 箱は 一つで 100まい。十の たばと 一まいずつの ばらも、ぜんぶの 数に 入れよう。",
      items:[
        {kind:"number-hundreds", object:"色紙", parts:[2,1,5]},
        {kind:"number-hundreds", object:"カード", parts:[5,0,8]},
        {kind:"number-hundreds", object:"シール", parts:[8,4,0]},
      ],
    },
  };

  const weights=[100,10,1];
  const counts=n=>Array.from({length:n},(_,i)=>i);
  const belongs=(q,n)=>(q.lowIn?n>=q.low:n>q.low)&&n<q.high;
  const handled=q=>q.kind.startsWith("number-");
  const sortFields=["sum"];
  const inverseFields=["forward","swapped","remain","part"];
  const fields=q=>q.kind==="number-sort-groups"?sortFields:q.kind==="number-inverse"?inverseFields:q.kind==="number-groups"?["rest0","rest1","total"]:
    q.kind==="number-hundreds"?["hundreds","total"]:[];
  const tray=()=>({size:0,groups:0});
  const state=(q,guided)=>({
    sorted:q.kind==="number-sort-groups"&&guided?{"0":Number(q.cards[0])}:{},
    bundles:[[],[]], selected:null,
    inverse:q.kind==="number-inverse"?{phase:guided?1:0,removed:null}:null,
    cards:q.kind==="number-range"&&guided?{0:"out"}:{},
    trays:q.kind==="number-groups"&&guided?[{size:q.choices[0],groups:1},tray()]:[tray(),tray()],
    parts:q.kind==="number-hundreds"&&guided?[1,0,0]:[0,0,0],
  });
  const leftover=(q,board)=>q.total-board.size*board.groups;

  const symbols=["●","▲"], names=["丸","三角"];
  const sortedCards=(q,s,kind)=>counts(q.cards.length).filter(i=>s.sorted[i]===kind);
  const looseCards=(q,s,kind)=>sortedCards(q,s,kind).filter(i=>!s.bundles[kind].flat().includes(i));
  const correctGroup=(q,s,kind)=>s.bundles[kind].every(bundle=>bundle.length===q.size&&
    bundle.every(i=>Number(q.cards[i])===kind))&&looseCards(q,s,kind).length<q.size;

  function correct(q,d){
    const s=d.number;
    if(q.kind==="number-sort-groups") {
      const grouped=s.bundles.flat(2);
      return counts(q.cards.length).every(i=>s.sorted[i]===Number(q.cards[i]))&&
        new Set(grouped).size===grouped.length&&[0,1].every(kind=>correctGroup(q,s,kind))&&d.answers.sum===String(q.cards.length);
    }
    if(q.kind==="number-inverse"){
      const [a,b]=q.parts, sum=a+b;
      return s.inverse.phase===3&&s.inverse.removed===q.take&&
        d.answers.forward===String(sum)&&d.answers.swapped===String(sum)&&
        d.answers.remain===String(q.parts[1-q.take])&&d.answers.part===String(q.parts[q.take]);
    }
    if(q.kind==="number-range")return q.cards.every((n,i)=>s.cards[i]===(belongs(q,n)?"in":"out"));
    if(q.kind==="number-groups")return s.trays[0].size!==s.trays[1].size&&
      s.trays.every((t,i)=>q.choices.includes(t.size)&&leftover(q,t)>=0&&leftover(q,t)<t.size&&
        d.answers["rest"+i]===String(leftover(q,t)))&&d.answers.total===String(q.total);
    return q.parts.every((n,i)=>n===s.parts[i])&&d.answers.hundreds===String(q.parts[0])&&
      d.answers.total===String(q.parts.reduce((sum,n,i)=>sum+n*weights[i],0));
  }

  function sortActivity(q,d,{button,input}){
    const s=d.number;
    const card=i=>button("sortpick-"+i,symbols[Number(q.cards[i])],
      'aria-label="'+names[Number(q.cards[i])]+'の カード '+(i+1)+'" aria-pressed="'+(s.selected===i)+'"');
    const unsorted=counts(q.cards.length).filter(i=>s.sorted[i]===undefined);
    const bins=names.map((name,k)=>{
      const loose=looseCards(q,s,k);
      const groups=s.bundles[k].map((bundle,i)=>
        button("sortundo-"+k+"-"+i,bundle.map(id=>symbols[Number(q.cards[id])]).join(""),
          'class="fo-bundle" aria-label="'+name+'の '+(i+1)+'くみ目を ほどく"')).join("");
      return '<fieldset><legend>'+name+'の 皿</legend><div class="fo-entry">'+
        button("sortput-"+k,"この皿に 置く",s.selected===null?"disabled":"")+
        button("sortgroup-"+k,q.size+"こで 一くみ",loose.length<q.size?"disabled":"")+'</div>'+
        '<div class="fo-entry" aria-label="'+name+'の ばら">'+loose.map(card).join("")+'</div>'+
        '<div class="fo-entry" aria-label="'+name+'の くみ">'+groups+'</div></fieldset>';
    }).join("");
    return '<p>丸と 三角に 分けよう。それぞれ '+q.size+'こずつの くみを 作ろう。</p>'+
      '<div class="fo-entry" aria-label="まだ 分けていない カード">'+unsorted.map(card).join("")+
      (unsorted.length?"":"すべての カードを 置いたよ。")+'</div>'+
      '<div class="g2-number-boards">'+bins+'</div>'+input(d,"sum","くみと ばらを 合わせて 何こ？");
  }

  // The host replaces the panel synchronously after an action. Animate only
  // that exchange, never a render caused by reload, a hint or a check.
  function moveInverseParts(){
    if(typeof document==="undefined"||globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches)return;
    queueMicrotask(()=>{
      const bar=document.querySelector("#app .g2-inverse-joined");
      if(!bar||!bar.animate)return;
      const width=bar.getBoundingClientRect().width;
      for(const [i,part] of [...bar.children].entries()){
        const {width:w,height:h}=part.getBoundingClientRect();
        const dx=(i===0?1:-1)*(width-w);
        const dy=(part.classList.contains("g2-inverse-part-0")?-1:1)*(h/2+2);
        part.animate([
          {transform:"translateX("+dx+"px)"},
          {transform:"translate("+dx+"px,"+dy+"px)",offset:.23},
          {transform:"translateY("+dy+"px)",offset:.77},
          {transform:"translate(0,0)"}
        ],{duration:660,easing:"ease-in-out"});
      }
    });
  }

  function inverseActivity(q,d,{button,input}){
    const {phase,removed}=d.number.inverse, [a,b]=q.parts;
    const whole=d.answers.forward||"ぜんぶ";
    const fields=[
      input(d,"forward",a+" ＋ "+b+" ＝"),
      input(d,"swapped",b+" ＋ "+a+" ＝"),
      input(d,"remain",whole+" − "+q.parts[q.take]+" ＝"),
      input(d,"part",whole+" − "+q.parts[1-q.take]+" ＝"),
    ];
    const bars=phase<2?[0,1]:[1,0];
    const tracks=bars.map(i=>q.parts[i]+"fr").join(" ");
    const model='<div class="g2-inverse-bar'+(phase?" g2-inverse-joined":"")+'" style="display:grid;grid-template-columns:'+tracks+';margin-block:1.65rem" role="img" aria-label="'+
      bars.map(i=>q.parts[i]+(i===removed?"（とった）":"")).join(" と ")+'">'+bars.map(i=>
      '<span class="g2-inverse-part'+(i===removed?" g2-inverse-removed":"")+
      ' g2-inverse-part-'+i+'">'+q.parts[i]+'</span>').join("")+'</div>';
    const target=q.parts[q.take]+(phase===3?"の 部分を とれたかな？":"の 部分を とろう。");
    const inverse=phase>=2?'<p>'+target+'</p><div class="fo-entry">'+
      bars.map(i=>button("inverse-3-"+i,q.parts[i]+"を とる")).join("")+'</div>':"";
    const cue=["二つの 部分を つなごう。","左から 順に たそう。",
      "順番を かえても、ぜんぶは 同じかな？","とった 部分と のこった 部分を 見よう。"];
    const back=phase===3?button("inverse-2-back","とった 部分を もどす"):
      phase===2?button("inverse-1-back","もとの 順番に もどす"):"";
    return '<p>'+cue[phase]+'</p>'+
      model+(!phase?button("inverse-1","二つを つなぐ"):fields[0])+
      (phase===1?button("inverse-2","二つの 順番を かえる"):"")+
      (phase>=2?fields[1]:"")+back+inverse+(phase===3?'<p>のこった 部分と、とった 部分を、ひき算で たしかめよう。</p>'+
        '<div class="fo-entry">'+fields.slice(2).join("")+'</div>':"");
  }

  function activity(q,d,{button,toggle,input}){
    const s=d.number;
    if(q.kind==="number-sort-groups")return sortActivity(q,d,{button,input});
    if(q.kind==="number-inverse")return inverseActivity(q,d,{button,input});
    if(q.kind==="number-range"){
      const left=q.low+(q.lowIn?" 以上":" より 大きい");
      const condition=left+"、"+q.high+" より 小さい";
      const cards=q.cards.map((n,i)=>'<fieldset><legend>'+n+'</legend><div class="fo-entry">'+
        toggle("range-"+i+"-in","入る",s.cards[i]==="in")+toggle("range-"+i+"-out","入らない",s.cards[i]==="out")+
        '</div></fieldset>').join("");
      return '<p>二つの 条件に 合うのは どの 数？</p><p><strong>'+condition+'</strong></p>'+
        (d.help?'<div class="g2-range-guide" aria-label="二つの 境目">'+
          '<strong>'+q.low+(q.lowIn?' ●':' ○')+'</strong><span aria-hidden="true">────</span><strong>○ '+q.high+'</strong></div>'+
          '<p>●は 入れてよい 端。○は 入れない 端。左と 右を たしかめよう。</p>':'')+
        '<p data-action-cue="choose">カードの 数を 二つの 条件と くらべよう。「以上」は その 数も 入る。「より」は その 数を 入れないよ。</p>'+
        '<div class="g2-range-cards">'+cards+'</div>';
    }
    if(q.kind==="number-groups"){
      const boards=s.trays.map((t,i)=>'<fieldset><legend>'+(i===0?"一つ目":"二つ目")+'の 数え方</legend>'+
        '<div class="fo-entry">'+q.choices.map(n=>toggle("size-"+i+"-"+n,n+"こずつ",t.size===n)).join("")+'</div>'+
        '<div class="fo-entry g2-group-display"><span class="g2-loose" aria-label="くみの 外の '+q.object+'">'+
        "● ".repeat(leftover(q,t)).trim()+'</span>'+counts(t.groups).map(()=>'<span class="fo-bundle" aria-label="'+t.size+'この くみ">'+
        "●".repeat(t.size)+'</span>').join("")+'</div><div class="fo-entry">'+
        button("gather-"+i,"一くみ 作る",!t.size||leftover(q,t)<t.size?'disabled':'')+
        button("ungather-"+i,"一くみ もどす",!t.groups?'disabled':'')+input(d,"rest"+i,"のこりは 何こ？")+'</div></fieldset>').join("");
      return '<p>'+q.object+'を 二つの ちがう 大きさの くみで 数えよう。</p><div class="g2-number-boards">'+boards+
        '</div>'+(d.help?'<p>べつの れい。<span class="fo-bundle">●●</span> <span class="fo-bundle">●●</span> と ばら ●。どれも 合わせて 5こ。</p>':'')+
        '<div class="fo-entry">'+input(d,"total","ぜんぶで 何こ？")+'</div>';
    }
    const blocks=(value,n)=>counts(n).map(()=>'<span class="fo-bundle">'+value+'</span>').join("");
    const boards=weights.map((value,i)=>'<fieldset><legend>'+["百の 箱","十の たば","一まいずつ"][i]+'</legend>'+
      '<div class="fo-entry" aria-label="まだ 入れていない 分">'+blocks(value,q.parts[i]-s.parts[i])+
      '</div><div class="fo-entry">'+button("collect-"+i,value+"を 入れる",s.parts[i]===q.parts[i]?'disabled':'')+
      button("return-"+i,value+"を もどす",!s.parts[i]?'disabled':'')+'</div></fieldset>').join("");
    return '<p>'+q.object+'を 箱・たば・ばらの 順に 集めよう。</p><div class="g2-number-boards">'+boards+
      '</div><p>集めた 分</p><div class="fo-entry" aria-label="集めた 分">'+
      weights.map((value,i)=>blocks(value,s.parts[i])).join("")+'</div>'+
      (d.help?'<p>べつの れい。<span class="fo-bundle">100</span> <span class="fo-bundle">10</span> <span class="fo-bundle">1</span> で 111まい。</p>':'')+'<div class="fo-entry">'+
      input(d,"hundreds","百の 箱は 何こ？")+input(d,"total","ぜんぶで 何まい？",3)+'</div>';
  }

  function act(q,d,op,i,value){
    const s=d.number;
    if(q.kind==="number-sort-groups"){
      if(op==="sortpick"&&q.cards[i]!==undefined)s.selected=s.selected===i?null:i;
      if(op==="sortput"&&(i===0||i===1)&&s.selected!==null){
        s.sorted[s.selected]=i;
        s.selected=null;
      }
      if(op==="sortgroup"&&(i===0||i===1)){
        const loose=looseCards(q,s,i);
        if(loose.length>=q.size){
          s.bundles[i].push(loose.slice(0,q.size));
          if(s.bundles[i].at(-1).includes(s.selected))s.selected=null;
        }
      }
      if(op==="sortundo"&&s.bundles[i]?.[Number(value)])s.bundles[i].splice(Number(value),1);
    }else if(q.kind==="number-inverse"&&op==="inverse"){
      const move=value===undefined?null:Number(value);
      const previous=s.inverse.phase;
      // Back actions name the phase to restore, so the host focuses its input.
      if(value==="back"){
        if(previous===3&&i===2){
          s.inverse.removed=null;
          s.inverse.phase=2;
        }else if(previous===2&&i===1){
          s.inverse.phase=1;
          moveInverseParts();
        }
        return;
      }
      if(i===1&&previous===0)s.inverse.phase=1;
      if(i===2&&previous===1){
        s.inverse.phase=2;
        moveInverseParts();
      }
      if(i===3&&s.inverse.phase>=2&&(move===0||move===1)){
        s.inverse.phase=3;
        s.inverse.removed=move;
      }
    }else if(q.kind==="number-range"&&op==="range"&&q.cards[i]!==undefined&&["in","out"].includes(value)){
      if (d.tried && s.cards[i]!==value) d.help=false;
      s.cards[i]=value;
    }else if(q.kind==="number-groups"&&s.trays[i]){
      const board=s.trays[i];
      if(op==="size"&&q.choices.includes(Number(value))&&board.size!==Number(value)){
        s.trays[i]={size:Number(value),groups:0};
        delete d.answers["rest"+i];
      }
      if(op==="gather"&&board.size&&leftover(q,board)>=board.size)board.groups++;
      if(op==="ungather"&&board.groups)board.groups--;
    }else if(q.kind==="number-hundreds"&&weights[i]){
      if(op==="collect"&&s.parts[i]<q.parts[i])s.parts[i]++;
      if(op==="return"&&s.parts[i]>0)s.parts[i]--;
    }
  }

  return {units,handled,state,correct,fields,activity,act};
})();
if(typeof module==="object")module.exports=GradeTwoNumberOperations;
