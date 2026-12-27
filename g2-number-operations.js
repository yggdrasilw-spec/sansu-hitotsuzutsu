"use strict";

const GradeTwoNumberOperations = (() => {
  const units = {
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
  const fields=q=>q.kind==="number-groups"?["rest0","rest1","total"]:
    q.kind==="number-hundreds"?["hundreds","total"]:[];
  const tray=()=>({size:0,groups:0});
  const state=(q,guided)=>({
    cards:q.kind==="number-range"&&guided?{0:"out"}:{},
    trays:q.kind==="number-groups"&&guided?[{size:q.choices[0],groups:1},tray()]:[tray(),tray()],
    parts:q.kind==="number-hundreds"&&guided?[1,0,0]:[0,0,0],
  });
  const leftover=(q,board)=>q.total-board.size*board.groups;

  function correct(q,d){
    const s=d.number;
    if(q.kind==="number-range")return q.cards.every((n,i)=>s.cards[i]===(belongs(q,n)?"in":"out"));
    if(q.kind==="number-groups")return s.trays[0].size!==s.trays[1].size&&
      s.trays.every((t,i)=>q.choices.includes(t.size)&&leftover(q,t)>=0&&leftover(q,t)<t.size&&
        d.answers["rest"+i]===String(leftover(q,t)))&&d.answers.total===String(q.total);
    return q.parts.every((n,i)=>n===s.parts[i])&&d.answers.hundreds===String(q.parts[0])&&
      d.answers.total===String(q.parts.reduce((sum,n,i)=>sum+n*weights[i],0));
  }

  function activity(q,d,{button,toggle,input}){
    const s=d.number;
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
    if(q.kind==="number-range"&&op==="range"&&q.cards[i]!==undefined&&["in","out"].includes(value)){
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
