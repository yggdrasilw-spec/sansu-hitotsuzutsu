"use strict";

const GradeFourRounding = (() => {
  const round="s4-round";
  const bounds="tb-n4-round-meaning";
  const purpose="tb-n4-purposeful-rounding";
  const estimate="tb-n4-estimate";
  const places=["一","十","百","千","一万","十万"];
  const place=u=>places[Math.round(Math.log10(u))];
  const bucket=(n,u)=>Math.floor(n/u)*u;
  const rounding=(n,u,method="near")=>method==="floor" ? bucket(n,u) :
    method==="ceil" ? Math.ceil(n/u)*u : Math.floor((n+u/2)/u)*u;
  const between=(result,u)=>[result-u/2,result+u/2];
  const digit=(n,u)=>Math.floor(n/u)%10;
  const num=(kind,prompt,answer,clue,why)=>({kind,prompt,answer,clue,why});
  const choose=(kind,prompt,options,answer,clue,why)=>({...num(kind,prompt,answer,clue,why),options});
  const values=[0,49,50,51,97,24,75,1,98,62];
  const title="がい数の使い方と表し方";
  const describe=u=>place(u)+"の 位まで";

  function numberLine(n) {
    const u=10, start=20+n*10, value=start+[2,5,8,4,9,1,7,6,3,5][n%10];
    return {model:{kind:"round-line",start,u,value},steps:[
      {...num("locate","点を "+value+"の ところへ 動かそう。",value-start,
        "左は "+start+"。目盛りを 1つずつ 右へ 数えよう。",
        start+"から "+(value-start)+"つ 進むと "+value+"です。"),range:{max:10,offset:start}},
      choose("side","点の 数は、真ん中の 数と くらべると？",["小さい","同じ","大きい"],Math.sign(value-start-5)+1,
        "下と 上の きりの よい 数の 真ん中を 見よう。",
        "真ん中は "+(start+5)+"。点は "+value+"です。"),
      num("round","十の 位までの がい数は？",rounding(value,u),
        "真ん中より 左は 下の 数、真ん中から 右は 上の 数に なるよ。",
        "十の 位までの がい数は "+rounding(value,u)+"です。"),
    ]};
  }

  function placeTask(seed,mode,offset=0) {
    const u=mode==="tens" ? 10 : mode==="carry" ? 1000 :
      mode==="upper" ? 1000 : 100*10**(seed%2);
    const placeCount=mode==="upper" ? 2 : 0;
    const q=mode==="upper" ? 10+seed*4+offset : mode==="carry" ? 19+10*seed : 2+seed*3;
    const r=mode==="tens" ? values[seed%10]%10 :
      mode==="carry" ? Math.round((51+seed*4)*u/100) : Math.round(values[seed%10]*u/100);
    const n=q*u+r;
    const result=rounding(n,u,mode==="floor" || mode==="ceil" ? mode : "near");
    const question=mode==="upper" ? "上から 2けたの がい数に しよう。" :
      (mode==="floor" ? "切りすてで " : mode==="ceil" ? "切り上げで " : "四捨五入で ")+describe(u)+"の がい数に しよう。";
    const model={kind:"round-place",n,u};
    const steps=[];
    if (mode==="place" || mode==="upper") {
      const look=u/10, digits=[...String(n)].map(Number);
      const answer=digits.length-Math.round(Math.log10(look))-1;
      const opts=digits.map((v,i)=>v+"（"+place(10**(digits.length-1-i))+"の 位）");
      steps.push(choose("digit","四捨五入の 判断に 使う 数字は どれ？",opts,answer,
        "残す いちばん 右の 位を さがそう。判断に 使うのは、その すぐ 右の 位。",
        (placeCount ? "上から 2けためを 残す。":"")+place(look)+"の 位の "+digit(n,look)+"を 見ます。"));
    }
    steps.push(num("round",question,result,mode==="floor" ? "残す 位の 右を 0に すると、もとの 数を こえない がい数に なるよ。" :
      mode==="ceil" ? "右に 0でない 数字が あれば、残す 位を 一つ 上げよう。" :
        "残す 位の すぐ 右を 見る。5より 小さければ 下、5から 上なら 上の 数に するよ。",
      n+"を "+describe(u)+"の がい数に すると "+result+"。"));
    return {model,steps};
  }

  function interval(n,judge,offset=0){
    const unit=n%2 ? 10 : 100;
    const result=(17+n*3+offset)*unit;
    const [low,high]=between(result,unit);
    const start=low-unit/2;
    const target=([low-1,low,high-1,high,low+1][n%5]);
    const model={kind:"round-range",result,start,u:unit,low,high,target:judge ? target : null};
    const question=describe(unit)+"四捨五入すると "+result+"に なる 数の はんいです。";
    if(judge) return {model,steps:[
      choose("endpoint",target+"を 四捨五入して "+describe(unit)+"の がい数に すると、"+result+"に なる？",["なる","ならない"],Number(target<low||target>=high),
        "下の はしは「以上」、上の はしは「未満」の きまりを 使おう。",
        "この はんいは "+low+"以上、"+high+"未満です。"),
    ]};
    return {model,steps:[
      num("lower",question+" 下の はしの 数は？",low,
        result+"と、その 一つ 下の きりの よい 数の 真ん中を さがそう。",
        "下の はしは "+low+"。ちょうど この 数も 入ります。"),
      num("upper",question+" 上の はしの 数は？ この 数は はんいに 入りません。",high,
        result+"と、その 一つ 上の きりの よい 数の 真ん中を さがそう。",
        "上の はしは "+high+"。この 数は 次の がい数へ 進みます。"),
    ]};
  }

  function buy(n,offset=0){
    const prices=[243+17*n+offset,318+13*n];
    const u=100;
    const m={kind:"round-buy",prices,u};
    const amounts=prices.map(p=>rounding(p,u,"ceil"));
    return {model:m,steps:[
      choose("purpose","2つを 買います。お金が 足りる ように、百の 位までに 直す 方法は？",
        ["切りすて","四捨五入","切り上げ"],2,"見積もりの 値段が、本当の 値段より 小さいと 足りなく なる ことが あるよ。",
        "それぞれ 切り上げると、本当の 合計より 小さく なりません。"),
      num("total","百円ごとに 切り上げてから、2つの 合計を もとめよう。",amounts[0]+amounts[1],
        "一つずつ 百円ごとに 切り上げて から、たそう。",
        amounts[0]+"＋"+amounts[1]+"＝"+(amounts[0]+amounts[1])+"円。"),
    ]};
  }

  function arithmetic(n,op){
    const small=op==="*";
    const a=small ? 23+n*2 : 356+n*19+(op==="-" || op==="/" ? 480 : 0);
    const b=small ? 46+n*3 : 278+n*11;
    const u=small ? 10 : 100;
    const A=rounding(a,u),B=rounding(b,u);
    const c={"+":()=>A+B,"-":()=>A-B,"*":()=>A*B,"/":()=>Math.floor(A/B)}[op]();
    const name={"+":"たし算","-":"ひき算","*":"かけ算","/":"わり算"}[op];
    const symbol={"+":"＋","-":"−","*":"×","/":"÷"}[op];
    return {model:{kind:"round-expression",a,b,u,symbol},steps:[
      num("first","まず、左の 数を "+describe(u)+"の がい数に しよう。",A,
        "残す 位の 右の 数字で、どちらへ 近づけるかを 決めよう。",a+"は およそ "+A+"。"),
      num("second","つぎに、右の 数を "+describe(u)+"の がい数に しよう。",B,
        "右の 数も 同じ 位に 四捨五入しよう。",b+"は およそ "+B+"。"),
      num("total",op==="/" ? "がい数に 直すと、何組 できそう？" : "がい数どうしで "+name+"を しよう。",c,
        "前の 2つの 手で 求めた 数を 使おう。",op==="/" ? A+"の 中に "+B+"は "+c+"回 入ります。できる 組の 数の 見当です。" :
          A+symbol+B+"＝"+c+"。これは 見積もりの 値です。"),
    ]};
  }

  function productRange(seed, solo=false) {
    const examples = [
      [12, 16, 3],
      [14, 18, 2], [21, 27, 4], [16, 24, 3],
      [24, 32, 5], [15, 25, 2], [32, 38, 4],
      [23, 31, 5], [18, 26, 2], [13, 17, 3],
      [17, 29, 4], [25, 35, 3], [19, 27, 5],
    ];
    const position=seed===0?0:1+(seed-1)%6+(solo?6:0);
    const [low, high, factor] = examples[position];
    const lower=low*factor, upper=high*factor;
    const options=seed%2?["上の はしだけ","下の はしだけ","両方"]:["両方","上の はしだけ","下の はしだけ"];
    const setup="同じ 長さの テープ "+factor+"本を、かさねずに つなぎます。";
    return {model:{kind:"round-product-range",low,high,factor},steps:[
      num("lower",setup+" 全体の 下の はしは 何 cm？",lower,
        "1本の 下の はしを、テープの 本数だけ 集めよう。",low+" × "+factor+" ＝ "+lower+" cm。"),
      num("upper","全体の 上の はしは 何 cm？",upper,
        "上の はしにも、下の はしと 同じ 本数を かけよう。",high+" × "+factor+" ＝ "+upper+" cm。"),
      choose("endpoint","全体の はんいに 入る はしは どれ？",options,options.indexOf("下の はしだけ"),
        "1本の 数直線で、●は 入る 数。○は 入らない 数。つないでも はしの きまりは 同じだよ。",
        "全体は "+lower+" cm以上、"+upper+" cm未満。●の 下の はしは 入ります。○の 上の はしは 入りません。"),
    ]};
  }

  const stage=(heading,topics,build,solo=false)=>({title:heading,topics,build,solo});
  function mixed(n) {
    if (n%3===0) return placeTask(n+10,"upper");
    return n%3===1 ? interval(n+10,true) : buy(n+10);
  }

  const stages=[
    stage("数直線の 真ん中と 近い 数を 見つける",[round],numberLine),
    stage("切りすてて きりの よい 数に する",[purpose],n=>placeTask(n,"floor")),
    stage("切り上げて きりの よい 数に する",[purpose],n=>placeTask(n,"ceil")),
    stage("四捨五入で 見る 位を 選ぶ",[round],n=>placeTask(n,"place")),
    stage("くり上がる 四捨五入を 書く",[round],n=>placeTask(n,"carry")),
    stage("上から 2けたの がい数に する",[round],n=>placeTask(n,"upper")),
    stage("同じ がい数に なる はんいを もとめる",[bounds],n=>interval(n,false)),
    stage("「以上」と「未満」の はしを たしかめる",[bounds],n=>interval(n,true)),
    stage("買い物で 足りる 金がくを 見積もる",[purpose],buy),
    stage("丸めてから 合計を 見積もる",[round],n=>arithmetic(n,"+")),
    stage("丸めてから 積を 見積もる",[estimate],n=>arithmetic(n,"*")),
    stage("丸めてから 差を 見積もる",[round],n=>arithmetic(n,"-")),
    stage("丸めてから 何組かの 見当を つける",[round],n=>arithmetic(n,"/")),
    {...stage("自分で がい数を 使い分ける",[round,bounds,purpose],mixed,true),
      example:(seed,level)=>mixed(seed%3+(level===3?9:12)),
      replayBuild:(seed,[placeOffset,priceOffset,boundOffset]) => seed===1 ? interval(seed+10,true,boundOffset) :
        seed===2 ? buy(seed+10,priceOffset) : placeTask(seed+10,"upper",placeOffset)},
    {...stage("同じ 長さを つないで 積の はんいを 出す",["tb-m-reasonableness"],seed=>productRange(seed)),
      example:()=>productRange(0)},
    stage("積の はんいを 自分で たしかめる",["tb-m-reasonableness"],seed=>productRange(seed,true),true),
  ];
  return {title,stages,rounding,between,digit,place};
})();
if(typeof module==="object") module.exports=GradeFourRounding;
