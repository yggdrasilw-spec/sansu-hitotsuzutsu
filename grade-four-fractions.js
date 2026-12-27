"use strict";

const GradeFourFractions=(()=>{
  const types="tb-f4-fraction-types", mixed="tb-f4-frac-mixed", same="tb-f4-equivalent-frac", units="c-unit", add="c-same";
  const d=s=>[4,5,6,7,8,9,3,10,5,8][s%10];
  const pick=(s,max)=>1+(s*3+1)%max;
  const frac=(n,b)=>n+"/"+b;
  function form(n,b){
    const w=Math.floor(n/b), r=n%b;
    return r?(w?w+" "+frac(r,b):frac(r,b)):String(w);
  }
  function read(value){
    const text=String(value).normalize("NFKC").trim().replaceAll("⁄","/");
    if(/^\d{1,3}$/.test(text))return [Number(text),1];
    const match=/^(?:(\d{1,3})\s+)?(\d{1,3})\s*\/\s*(\d{1,3})$/.exec(text);
    if(!match||Number(match[3])===0)return null;
    const [w,n,b]=match.slice(1).map(x=>Number(x??0));
    if(w&&n>=b)return null;
    return [w*b+n,b];
  }
  const stage=(title,topics,build,solo=false)=>({title,topics,build,solo});
  const question=(model,steps)=>({model,steps});
  const answer=(kind,prompt,answer,clue,why)=>({kind,prompt,answer,clue,why});
  const choose=(kind,prompt,options,result,clue,why)=>({...answer(kind,prompt,result,clue,why),options});
  const range=(kind,prompt,value,max,label,clue,why)=>({...answer(kind,prompt,value,clue,why),
    range:{min:0,max,initial:0,label,unit:"こ",show:true}});
  const result=(n,b,prompt="答えを 分数か 帯分数で 書こう。")=>({...answer("fr-result",prompt,form(n,b),
    "1を 何こに 分けたかと、小さい まとまりが 何こ あるかを 別々に たしかめよう。","答えは "+form(n,b)+"です。"),fraction:[n,b]});
  const basis=b=>"同じ 1を "+b+"等分した 一つ分は 1/"+b+"です。";
  const bar=(mode,b,n,extra={})=>({kind:"g4fr-bar",mode,b,n,...extra});

  function buildUnit(seed,counting){
    const b=d(seed), n=counting?pick(seed,b-1):1;
    const steps=[];
    if(!counting)steps.push(choose("fr-partition","どちらの 帯が 1を "+b+"こに 等分していますか。",
      ["上の 帯","下の 帯"],seed%2,"小さい 区切りが どれも 同じ 広さか 見よう。","同じ 大きさに 分けると 等分です。"));
    steps.push(range("fr-fill","1/"+b+"を "+n+"こ ならべよう。",n,b,"ならべる 小片",
      "同じ 大きさの 小片を 左から 数えよう。",n+"こ ならびました。"));
    steps.push(result(n,b,"ならべた 大きさを 分数で 書こう。"));
    return question(bar(counting?"count":"partition",b,n,{equalFirst:seed%2===0}),steps);
  }
  function whole(seed){
    const b=d(seed);
    return question(bar("whole",b,1,{longFirst:seed%2===1}),[
      choose("fr-whole","色の ついた 部分が 長い のは、どちらですか。",["上の 帯","下の 帯"],seed%2===1?0:1,
        "どちらも 同じ 1/"+b+"。分ける 前の 全体の 長さを 見よう。","全体が 長い 帯は、その 一つ分も 長く なります。")
    ]);
  }
  function line(seed,over){
    const b=d(seed), n=(over?b*(1+seed%2):0)+pick(seed,b-1);
    return question(bar("line",b,n,{limit:over?3:1}),[
      range("fr-line","0から 1/"+b+"ずつ 進み、"+frac(n,b)+"の 位置に 点を うつそう。",n,b*(over?3:1),"0から 進む 目盛り",
        "0から 目盛りの 間を 数えよう。",n+"目盛り 進んだね。"),
      result(n,b,"点の 大きさを、分数か 帯分数で 書こう。")
    ]);
  }
  function convert(seed,forward){
    const b=d(seed), w=1+seed%3, rest=seed%4===0?0:pick(seed,b-1), n=w*b+rest;
    return question(bar(forward?"improper":"mixed",b,n),[
      forward?range("fr-exchange","1の まとまりを いくつ 作れますか。",w,4,"作る まとまり",basis(b),w+"つの 1に まとめました。"):
        range("fr-exchange","1の まとまりを 全部、小片に かえよう。",w,4,"小片に かえる まとまり",basis(b),w+"つの 1を 小片に かえました。"),
      answer("fr-count",forward?"1に まとまらず 残った 小片は 何こですか。":"全部で 小片は 何こですか。",
        forward?rest:n,"1と 一つ分を 分けて 数えよう。",forward?rest+"こ 残ります。":n+"こ あります。"),
      forward?result(n,b,"まとめた 大きさを、整数か 帯分数で 書こう。"):
        answer("fr-num","仮分数の 分子を 書こう。分母は "+b+"です。",n,basis(b),form(n,b)+"と "+frac(n,b)+"は 同じ 大きさです。")
    ]);
  }
  function compare(seed,alternate){
    const b=3+seed%4, n=pick(seed,b-1);
    const a=alternate?n:b+1+seed%2, q=alternate?2*b:b;
    const other=alternate?2*n+(seed%3-1):b+1+(seed+1)%3;
    const expected=a*q>other*b?0:a*q<other*b?1:2, options=["左が 大きい","右が 大きい","大きさは 同じ"];
    return question(bar("compare",b,a,{q,other}),[
      choose("fr-compare","二つの 分数を くらべよう。",options,expected,
        "同じ 大きさの 1で くらべます。帯の 端が どこまで 届くか 見よう。",options[expected]+"。")
    ]);
  }
  function classify(seed){
    const b=d(seed), index=seed%3, n=(index===0?0:b)+pick(seed,b-1);
    const display=index===2?form(n,b):frac(n,b), labels=["真分数","仮分数","帯分数"];
    return question(bar("classify",b,n,{display}),[
      choose("fr-type",display+"の 書き表し方の 名前を えらぼう。",labels,index,
        "分数だけなら 分子と 分母を くらべます。整数と 真分数を ならべる 書き方も あります。","名前は "+labels[index]+"です。")
    ]);
  }
  function operation(seed,mode){
    const b=d(seed), cut=pick(seed,b-2), w=1+seed%3;
    const subtract=["part-sub","borrow","whole-sub","mixed-sub"].includes(mode)||(mode==="story"&&seed%2===1);
    const pairs={
      "part-add":[cut,1],"part-sub":[cut+1,1],carry:[w*b+b-1,b+2],borrow:[(w+1)*b+1,b+2],
      "whole-sub":[(w+1)*b,cut],"exact-whole":[w*b+cut,b-cut],
      "mixed-sub":[(w+1)*b+cut+1,b+1],"mixed-add":[w*b+cut,b+1],
      story:[(w+1)*b+cut,subtract?b+cut+1:b+2]
    };
    const [a,h]=pairs[mode], n=subtract?a-h:a+h, exchange=subtract?a%b<h%b:a%b+h%b>=b;
    const steps=[], story=mode==="story";
    const model={kind:"g4fr-calc",b,a,h,n,subtract,mode,exchange,story};
    if(story) {
      model.text=subtract?"テープが "+form(a,b)+" m あります。ここから "+form(h,b)+" m を 切ると、残りは 何 mですか。":
        form(a,b)+" m と "+form(h,b)+" m の テープを つなぎました。全部で 何 mですか。";
      steps.push(choose("fr-op","どちらの 計算を 使いますか。",["たし算","ひき算"],subtract?1:0,
        "二つを 合わせるか、ある 分を 取るかを 考えよう。",subtract?"取るので ひき算です。":"合わせるので たし算です。"));
    } else {
      if(mode.startsWith("part"))steps.push(answer("fr-den","答えの 分母は いくつですか。",b,
        "小片の 大きさは 変わりません。"+basis(b),"分母は "+b+"の ままです。"));
      if(subtract&&exchange)steps.push(range("fr-borrow","1を 一つくずすと、1/"+b+"が 何こ 増えますか。",b,b+2,"くずした 小片",basis(b),"1を "+b+"こに くずしました。"));
      if(!subtract&&exchange)steps.push(range("fr-carry","小片を まとめて、1を 一つ 作ろう。小片を 何こ まとめますか。",b,b+2,"まとめる 小片",basis(b),b+"こを 1に まとめました。"));
      if(mode.startsWith("part"))steps.push(answer("fr-count","計算した あと、小片は 何こですか。",n,
        "同じ 1/"+b+"の 個数だけを "+(subtract?"ひこう。":"たそう。"),n+"こです。"));
      if(exchange)steps.push(answer("fr-rest","1に まとまらない 答えの 小片は 何こですか。",n%b,
        "いま 残った 小片を 数えよう。","小片は "+(n%b)+"こです。"));
    }
    steps.push(result(n,b,story?"長さの 答えを 数で 書こう。":"計算の 答えを 書こう。"));
    return question(model,steps);
  }
  const meaning={title:"分数とは",stages:[
    stage("同じ 大きさに 等分する",[units,types],s=>buildUnit(s,false)),
    stage("単位分数を いくつか 集める",[units,types],s=>buildUnit(s,true)),
    stage("分ける 前の 全体の 大きさを 見る",[units],whole),
    stage("数直線で 1より 小さい 分数を 動かす",[types],s=>line(s,false)),
    stage("数直線で 1を こえるところまで 進む",[mixed],s=>line(s,true)),
    stage("仮分数を 1の まとまりと 残りに 分ける",[mixed],s=>convert(s,true)),
    stage("帯分数を 同じ 小片に かえる",[mixed],s=>convert(s,false)),
    stage("同じ 分母の 分数の 大きさを くらべる",[units,types],s=>compare(s,false)),
    stage("同じ 1を 分け方を かえて 比べる",[same],s=>compare(s,true)),
    stage("真分数・仮分数・帯分数を 見分ける",[types,mixed],classify,true)
  ]};
  const arithmetic={title:"分数のたし算・ひき算（帯分数など）",stages:[
    stage("同じ 大きさの 小片だけを たす",[add,units],s=>operation(s,"part-add")),
    stage("同じ 大きさの 小片だけを ひく",[units],s=>operation(s,"part-sub")),
    stage("帯分数の 整数と 小片を 分けて たす",[mixed,add],s=>operation(s,"mixed-add")),
    stage("小片を 1に まとめて たす",[mixed,add],s=>operation(s,"carry")),
    stage("残りの 小片が 0になる たし算",[mixed,add],s=>operation(s,"exact-whole")),
    stage("帯分数の 整数と 小片を 分けて ひく",[mixed,units],s=>operation(s,"mixed-sub")),
    stage("1を 小片に くずして ひく",[mixed,units],s=>operation(s,"borrow")),
    stage("整数を 小片に くずして 分数を ひく",[mixed,units],s=>operation(s,"whole-sub")),
    stage("テープの 場面で、式と 答えを 自分で 決める",[mixed],s=>operation(s,"story"),true)
  ]};
  return {meaning,arithmetic,read,form};
})();
if(typeof module!=="undefined") module.exports=GradeFourFractions;
