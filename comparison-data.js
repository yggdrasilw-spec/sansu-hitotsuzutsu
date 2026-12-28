"use strict";

const ComparisonData = (() => {
  const {number,choice,manipulate,section} = typeof module==="object" ?
    require("./number-structure-data.js") : NumberStructureData;
  const standard = ["tb-r3-relative-number","tb-m-relative"];
  const readBar = ["tb-d3-bar-read","tb-d3-bar-scale"];
  const tables = ["tb-d3-classify-table"];
  const compareBar = ["tb-d3-bar","tb-d3-bar-read"];
  const scenes = [
    ["展示札",["春","夏","秋"],"まい"],
    ["観察カード",["鳥","虫","花"],"まい"],
    ["図書コーナーの 本",["物語","図かん","詩集"],"さつ"],
    ["紙工作",["輪","箱","船"],"こ"],
    ["広場に 来た 人",["月曜","火曜","水曜"],"人"],
    ["画材の つつ",["赤","青","黄"],"本"],
  ];

  function times(base,factor,mode,colors=["青","赤"],reverse=false) {
    const long=base*factor;
    const [ref,comp]=colors;
    const a=ref+"の テープ", b=comp+"の テープ";
    const lengths = reverse ? [[b,long],[a,base]] : [[a,base],[b,long]];
    const known = lengths.map(([name,value])=>name+"は "+value+" cm").join("、");
    const question = b+"の 長さは、"+a+"の 長さの 何倍ですか。";
    const aid = {kind:"times",a,b,base,factor};
    const pick = [a,b];
    if(reverse) pick.reverse();
    const role = choice("どちらを 1倍の 長さに しますか。",a,pick,"何倍かを 考える とき、「何の 長さの 何倍か」の はじめの 長さを 1倍と します。");
    const ratio = number("何倍かを 書こう。",factor,"くらべる 方に、もとに する 長さが いくつ分 入るかを 考えよう。","倍");
    const forward = number("何 cmかを 書こう。",long,"1倍の 長さを、同じ 大きさの まま "+factor+"つ分 つなごう。","cm");
    const backward = number("もとに する 長さは 何 cm？",base,"倍に あたる 長さを、同じ 大きさに "+factor+"つに 分けよう。","cm");
    const context = mode==="findLong" ? a+"は "+base+" cmです。"+b+"は その "+factor+"倍です。" :
      mode==="findBase" ? b+"は "+long+" cmで、"+a+"の "+factor+"倍です。" : known+"です。"+question;
    const steps = {
      role:[role,ratio],
      repeat:[manipulate(a+"と 同じ 長さの わくを、左から 一つずつ おそう。",{...aid,kind:"timesWalk",target:factor},
        "短い 帯 1本分を、長い 帯の 左から くり返し 置こう。"),ratio],
      formula:[choice("何倍かを 求める 式は どれ？",long+" ÷ "+base,
        reverse?[base+" ÷ "+long,long+" ÷ "+base,long+" − "+base]:[long+" − "+base,long+" ÷ "+base,base+" ÷ "+long],
        "もとに する 長さ 1つ分が、くらべる 長さに 何こ 入るかを 調べるよ。"),ratio],
      findLong:[forward],
      findBase:[backward],
      soloRatio:[ratio],
    }[mode];
    const reason = mode==="findLong" ? base+" × "+factor+" ＝ "+long+" cm。" :
      mode==="findBase" ? long+" ÷ "+factor+" ＝ "+base+" cm。" :
      long+" ÷ "+base+" ＝ "+factor+"倍。"+a+"の 長さが 1倍。";
    return {key:"times:"+base+":"+factor,story:context,steps,aid:mode==="findLong"?{kind:"timesKnown",a,b,base,factor} : mode==="findBase" ?
      {kind:"timesUnknown",a,b,long,factor} : aid,reason};
  }

  function classified(scene,items,category) {
    const [title,names,unit] = scenes[scene];
    const model = {kind:"classify",title,names,unit,items,target:items.length};
    const count = items.filter(i=>i===category).length;
    return {key:"classify:"+scene+":"+items.join(""), story:title+"を なかまごとに 数えます。",aid:model,
      steps:[manipulate("カードの なかまを えらぼう。",model,"いまの カードの 名まえと、同じ 名まえの 入れものを えらぼう。"),
        number(names[category]+"は いくつ？",count,"ひょうで、同じ 名まえの 行を 見よう。",unit)],
      reason:names[category]+"は "+count+unit+"。カードを 一つずつ 分けると、ぬけや かぞえすぎを 防げるよ。"};
  }

  function chart(scene,values,scale,mode,category,other=0) {
    const [title,names,unit]=scenes[scene];
    const table = {kind:"table",title,names,unit,values};
    const maxTicks = Math.max(4,...values.map(x=>x/scale));
    const bars = {kind:"bars",title,names,unit,values,scale,maxTicks,category};
    const read = number(names[category]+"は いくつ？",values[category],
      "同じ 名まえの 棒の 先から 横に たどり、目盛りを 読もう。",unit);
    const ticks = number("目盛り 1つ分は いくつ？",scale,
      "0から 上の 数までを、目盛りの 線と 線の 間の 数で わろう。",unit);
    const total = mode==="sum";
    const gap = total ? values[category]+values[other] : Math.abs(values[category]-values[other]);
    const quantity = number(names[category]+"と "+names[other]+"の "+(total?"あわせた 数":"ちがい")+"は いくつ？",gap,
      "二つの 名まえの 数を それぞれ 読もう。"+(total?"あわせる ときは たす。":"ちがいは 大きい方から 小さい方を ひく。"),unit);
    const labels = Array.from({length:maxTicks+1},(_,i)=>String(i*scale));
    const draw = choice(names[category]+"の 棒の 高さを、目盛りで えらぼう。",String(values[category]),labels,
      "表で 同じ 名まえの 数を 読んでから、軸で その 数を さがそう。");
    const steps = {table:[read,quantity],scale:[ticks,read],draw:[draw],diff:[quantity],sum:[quantity],read:[read]}[mode];
    return {key:"chart:"+[scene,...values,scale].join(":"),story:title+"の 数を 調べます。",steps,
      picture:mode==="table"?table:mode==="draw"?{...bars,kind:"drawBars",table}:bars,
      aid:mode==="table"?table:{...bars,kind:"barAid",omit:mode==="draw"?category:null},complete:mode==="draw"?bars:null,
      reason:["table","diff","sum"].includes(mode) ? names[category]+"は "+values[category]+unit+"、"+names[other]+"は "+values[other]+unit+"。答えは "+gap+unit+"。" :
        "目盛り 1つ分は "+scale+unit+"。"+names[category]+"は "+values[category]+unit+"。"};
  }

  function barReview(original,offset) {
    const input=original.picture, draw=input.kind==="drawBars";
    const scales=[2,3,5,10,20,50];
    const scale=scales[(offset-1)%scales.length];
    const scene=(Number(original.key.split(":")[1])+offset)%scenes.length;
    const category=(input.category+offset)%3;
    const levels=[1+(offset-1)%5,2+Math.floor((offset-1)/5),4-offset%3];
    const previous=input.values[input.category];
    if (levels[category]*scale===previous) levels[category]=(levels[category]+1)%6;
    return chart(scene,levels.map(n=>n*scale),scale,draw?"draw":"scale",category);
  }

  const courses = {
    "times-comparison":{
      title:"倍の計算",prerequisite:["multiply","同じ 大きさの まとまりを おさらい"],
      example:"例。4 cmの 帯が 1倍なら、28 cmの 帯は 4 cmが 7つ分。28 ÷ 4 ＝ 7倍。",
      stages:[
        section("1倍に する 方を えらぶ",standard,[times(3,4,"role"),times(2,5,"role",["黄","緑"],true),times(6,1,"role",["白","青"])]),
        section("同じ 長さずつ 区切る",standard,[times(4,3,"repeat"),times(5,4,"repeat",["緑","黄"]),times(7,3,"repeat",["白","赤"])]),
        section("何倍かを わり算で 求める",standard,[times(8,4,"formula"),times(3,7,"formula",["黄","青"],true),times(9,3,"formula")]),
        section("何倍かした 長さを 求める",standard,[times(4,8,"findLong"),times(6,5,"findLong"),times(7,4,"findLong")]),
        section("もとに する 長さを 求める",standard,[times(9,5,"findBase"),times(8,6,"findBase"),times(5,7,"findBase")]),
        section("自分で たしかめよう",standard,[
          times(7,6,"soloRatio",["白","青"],true),times(9,8,"soloRatio"),times(8,7,"findLong"),
          times(6,9,"findLong"),times(7,9,"findBase"),times(3,8,"findBase"),
        ],true),
      ],
    },
    "bar-table":{
      title:"ぼうグラフと表",prerequisite:["graph","グラフと ひょうを おさらい"],
      example:"例。目盛り 1つ分が 3こ。0から 4つ目の 間の 先まで 棒が のびていれば、3 × 4 ＝ 12こです。",
      stages:[
        section("カードを 分けて 表に まとめる",tables,[
          classified(0,[1,0,2,0,1,0,2],0),classified(1,[2,0,2,0,2,0],1),classified(3,[2,1,1,0,2,1,0,1],2),
        ]),
        section("表で なまえと 数を つなぐ",tables,[
          chart(2,[8,5,7],1,"table",1,0),chart(5,[7,3,3],1,"table",1,2),chart(0,[4,0,6],1,"table",1,2),
        ]),
        section("目盛り 1つ分を 決めて 読む",readBar,[
          chart(3,[6,10,14],2,"scale",2),chart(4,[15,5,25],5,"scale",1),chart(5,[30,0,60],10,"scale",1),
        ]),
        section("表から 棒の 高さを えらぶ",["tb-d3-bar-create","tb-d3-bar-scale"],[
          chart(0,[8,12,4],2,"draw",1),chart(2,[10,0,20],5,"draw",1),chart(4,[30,70,40],10,"draw",0),
          chart(4,[40,100,60],20,"draw",1),chart(2,[150,50,200],50,"draw",2),
        ]),
        section("棒から ちがいと 合計を 求める",compareBar,[
          chart(1,[9,18,12],3,"diff",1,2),chart(3,[20,10,20],5,"diff",0,2),chart(5,[20,30,40],10,"sum",0,2),
        ]),
        section("自分で たしかめよう",[...tables,...compareBar,"tb-d3-bar-scale"],[
          chart(0,[12,8,6],2,"scale",2),chart(3,[5,15,25],5,"read",1),chart(4,[40,60,20],10,"diff",1,0),
          chart(2,[6,12,15],3,"sum",0,2),chart(5,[0,9,6],3,"read",0),chart(1,[8,11,0],1,"table",2,0),
          chart(5,[80,40,20],20,"draw",0),chart(3,[200,150,100],50,"draw",1),
        ],true),
      ],
    },
  };
  return {courses,barReview};
})();
if (typeof module==="object") module.exports = ComparisonData;
