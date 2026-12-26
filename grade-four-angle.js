"use strict";

const GradeFourAngle = (() => {
  const topic="s4-angle";
  const choose=(kind,prompt,options,answer,clue,why)=>({kind,prompt,options,answer,clue,why});
  const number=(kind,prompt,answer,clue,why)=>({kind,prompt,answer,clue,why});
  const operation=(kind,prompt,answer,clue,why,max)=>({...number(kind,prompt,answer,clue,why),range:{max,unit:"°"}});
  const angles=[36,54,117,72,139,82,154,96,126,47];
  const directions=["右","左"];
  const clockwise=["反時計回り","時計回り"];
  const index=n=>n%angles.length;
  const scene=(n,angle,options={})=>({
    kind:"protractor",n,angle,base:n%2 ? 180 : 0,dir:n%2 ? -1 : 1,...options,
  });
  const reveal="角は 頂点から 2本の 辺が どれだけ 開くかで 決まるよ。";

  function compare(n){
    const a=24+n*4;
    const b=a+(n%3===2 ? 0 : 18);
    const reverse=n%2;
    const values=reverse ? [b,a] : [a,b];
    return {model:{kind:"angle-compare",values,n},steps:[
      choose("opening","辺の 長さが ちがう 角です。開きが 大きいのは？",["ア","イ","同じ"],
        a===b ? 2 : reverse ? 0 : 1,reveal,
        "辺を のばしても 開きは 同じ。2つの 角は "+values[0]+"°と "+values[1]+"°です。"),
    ]};
  }

  function place(n){
    const a=angles[index(n)],center=n%3,base=n%2;
    const m=scene(n,a,{arrange:true,center});
    return {model:m,steps:[
      choose("center","分度器の 中心を、角の 頂点に 合わせよう。",["P","Q","R"],center,
        "2本の 辺が 出会う 点が 頂点です。",
        "点 "+["P","Q","R"][center]+"は 2本の 辺の 出会う 点です。"),
      choose("base","0°の 線を、基準の 辺に 合わせよう。",directions,base,
        "「基準」と 書いた 辺が 出る 方へ、0°から 測り始めよう。",
        directions[base]+"に のびる 基準の 辺と 0°を 合わせます。"),
      number("read","基準から 開いた 角は 何度？",a,"0°から ふえる 方の 目盛りを、基準から もう 一つの 辺まで たどろう。",
        "基準の 辺に ある 0°から たどると "+a+"°です。"),
    ]};
  }

  function measure(n,mode){
    const a=mode==="turn" ? [90,180,360,270,45,135,0,315,180,90][index(n)] :
      mode==="reflex" ? [214,258,311,229,345,193,302,278,236,327][index(n)] : angles[index(n)];
    const m=scene(n,a,{short:mode==="short",full:mode==="turn"||mode==="reflex",direction:mode});
    const steps=[];
    if(mode==="dual"){
      steps.push(choose("zero","基準の 辺の 0°を もつ 目盛りは？",["外側","内側"],n%2,
        "基準の 辺に 書かれた 0 を 見つけよう。","基準に 0°が ある "+["外側","内側"][n%2]+"の 目盛りを 使います。"));
    }
    if(mode==="reflex"){
      steps.push(choose("turn","矢印で 示した 開きは、半回転より 大きい？",["大きい","小さい"],0,
        "はじめの 辺の 真うらまでが 180°。矢印は そこを 通るかな？","矢印は 180°を こえて、終わりの 辺へ 進みます。"));
    }
    const why=mode==="reflex" ? "短い 開きは "+(360-a)+"°。1回転から ひき、360°−"+(360-a)+"°＝"+a+"°。" :
      mode==="turn" ? (a/45)+"つの 45°分が つながり、"+a+"°です。" :
      "基準の 辺から 矢印の 向きへ "+a+"°。"+(mode==="short" ? "辺を 同じ 向きへ のばしても 角は 同じです。" : "");
    steps.push(number("read","矢印で 示した 角は 何度？",a,
      mode==="short" ? "短い 辺を、同じ 向きへ のばすと 目盛りまで とどくよ。" :
        "基準の 0°から、矢印の 向きに 目盛りを 数えよう。",why));
    return {model:m,steps};
  }

  function construct(n,full){
    const a=full ? 190+(n%13)*13 : 28+n*11;
    const m=scene(n,a,{full,construct:true});
    return {model:m,steps:[
      operation("draw",clockwise[n%2]+"に "+a+"° 開くよう、辺を 動かそう。",a,
        "0°から 指定の 向きへ、目盛りを たどろう。",
        "基準から "+a+"°の 目盛りに、動かした 辺を 合わせます。",full ? 360 : 180),
    ]};
  }

  function rulers(n){
    const [a,b]=[[30,45],[45,60],[90,45],[60,30],[90,60]][n%5];
    const subtract=n%2===1;
    const answer=subtract ? Math.max(a,b)-Math.min(a,b) : a+b;
    const m=scene(n,answer,{rulers:[a,b],subtract});
    return {model:m,steps:[
      choose("combine","2つの 角で、点線の 角を もとめるには？",["たす","ひく"],Number(subtract),
        "つないで できたのか、重ねた ときの 残りかを 確かめよう。",
        subtract ? "重なった 小さい 角を 大きい 角から ひきます。" : "となりに つないだ 2つの 角を たします。"),
      number("read","点線の 角は 何度？",answer,"2つの 三角定規の 角を、いま えらんだ 計算に 使おう。",
        (subtract ? Math.max(a,b)+"°−"+Math.min(a,b) : a+"°＋"+b)+"°＝"+answer+"°。"),
    ]};
  }

  function opposite(n){
    const a=26+n*6;
    return {model:scene(n,a,{opposed:true}),steps:[
      choose("opposite","角 アと 同じ 大きさの 角は？",["イ","ウ","エ"],1,
        "同じ 2本の 直線で できていて、頂点を はさんで 正面に ある 角を 見よう。",
        "アと ウは 対頂角なので 同じ 大きさです。"),
      number("read","角 ウは 何度？",a,"向かい合う 角 アの 大きさを 使おう。","角 アも ウも "+a+"°です。"),
    ]};
  }

  function triangle(n) {
    const a=30+n*3,b=65-n*3;
    return {model:{kind:"angle-triangle",n,a,b},steps:[
      operation("draw-left","左の 頂点から、"+a+"° 開く 辺を 作ろう。",a,
        "左の 頂点から 右への 辺を 基準の 0°に しよう。",
        "左の 角は "+a+"°。次は 右の 頂点で 測ります。",90),
      operation("draw-right","右の 頂点から、"+b+"° 開く 辺を 作ろう。",b,
        "右の 頂点では、左への 辺が 基準の 0°です。",
        "右の 角は "+b+"°。2本の 辺が 交わる 点が、3つめの 頂点です。",90),
    ]};
  }

  const stage=(title,build,topics=[topic],solo=false)=>({title,topics,build,solo});
  const stages=[
    stage("辺の 長さと 角の 開きを くらべる",compare),
    stage("分度器の 中心と 基準の 辺を 合わせる",place),
    stage("基準の 0°から 内側・外側の 目盛りを 読む",n=>measure(n,"dual")),
    stage("直角・半回転・1回転を 度で 表す",n=>measure(n,"turn")),
    stage("短い 辺を のばして 目盛りを 読む",n=>measure(n,"short")),
    stage("半回転を こえる 角を はかる",n=>measure(n,"reflex")),
    stage("目盛りに 合わせて 角を 作る",n=>construct(n,false)),
    stage("半回転より 大きい 角を 作る",n=>construct(n,true)),
    stage("三角定規の 角を 合わせたり 重ねたり する",rulers),
    stage("向かい合う 角を たしかめる",opposite),
    stage("両はしの 角を 合わせて 三角形を 作る",triangle),
    stage("別の 角を 自分で はかったり 作ったり する",
      n=>n%3===1 ? construct(n+10,true) : n%3===2 ? opposite(n+11) : measure(n+2,"short"),[topic],true),
  ];
  return {title:"角の大きさ",stages};
})();
if(typeof module==="object") module.exports=GradeFourAngle;
