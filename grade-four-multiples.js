"use strict";

const GradeFourMultiples = (() => {
  const baseTopic="tb-r4-base-comparison";
  const diffTopic="tb-r4-difference-or-ratio";
  const ratioTopic="tb-r4-simple-ratio";
  const relatedTopic="tb-r4-find-related-quantity";
  const labels=[
    ["アの リボン","イの リボン","cm"],
    ["木の 棒","紙の 棒","cm"],
    ["アの 箱の 玉","イの 箱の 玉","こ"],
    ["朝の きろく","昼の きろく","分"],
    ["町の 花だん","学校の 花だん","本"],
  ];
  const choose=(kind,prompt,options,answer,clue,why)=>({kind,prompt,options,answer,clue,why});
  const num=(kind,prompt,answer,clue,why)=>({kind,prompt,answer,clue,why});
  const index=(n,length)=>n%length;
  const values=n=>{
    const [x,y,unit]=labels[index(n,labels.length)];
    const base=3+n%7+Math.floor(n/7);
    const rate=2+n%5;
    const order=n%2;
    const names=order?[y,x]:[x,y];
    return {names,unit,base,rate,large:base*rate,order};
  };
  const model=(v,settings={})=>({kind:"multiply-bars",...v,...settings});
  const target=v=>v.names[v.order];
  const reference=v=>v.names[1-v.order];
  const situation=(v,{hide="",withRate=false}={})=>{
    const amounts=[v.base,v.large];
    if(!v.order) amounts.reverse();
    const known=v.names.map((label,i)=>label+(amounts[i]===v.base && hide==="base" || amounts[i]===v.large && hide==="large" ?
      (v.unit==="cm" ? "の 長さは □ cm" : "は □ "+v.unit) : "は "+amounts[i]+" "+v.unit)).join("。")+"。";
    return known+(withRate ? target(v)+"は "+reference(v)+"の "+v.rate+"倍です。" : "");
  };
  const baseStep=v=>choose("basis","何を 1つ分と する？",v.names,1-v.order,
    "「何の 何倍」の「何の」に 当たる 量を さがそう。",
    reference(v)+"を 1つ分として くらべます。");
  const rateStep=v=>num("factor",target(v)+"は "+reference(v)+"の 何倍？",v.rate,
    "くらべる 量に、もとの 量が いくつ分 入るかな？",
    v.large+"÷"+v.base+"＝"+v.rate+"。"+v.rate+"倍です。");
  const op=(kind,prompt,answers,answer,clue,why)=>choose(kind,prompt,answers,answer,clue,why);

  function selectBase(n){
    const v=values(n);
    return {model:model(v,{story:situation(v),labelBase:false}),steps:[
      choose("basis",reference(v)+"を もとに します。1つ分の 帯は どちら？",v.names,1-v.order,
        "もとに する 量の 名前を 見つけて、その 帯から 始めよう。",
        reference(v)+" "+v.base+" "+v.unit+"が 1つ分です。"),
      rateStep(v),
    ]};
  }

  function findRate(n){
    const v=values(n);
    if(n===5) {v.rate=1;v.large=v.base;}
    const info={story:v.rate===1 ? v.names.join("と ")+"は どちらも "+v.base+" "+v.unit+"。" : situation(v),labelBase:true};
    return {model:model(v,info),steps:[rateStep(v)]};
  }

  function repeated(n){
    const v=values(n);
    const m=model(v,{story:situation(v,{hide:"large",withRate:true}),hide:"large",labelBase:true});
    return {model:m,steps:[
      {...num("amount","同じ 長さの 帯を つないで、"+v.rate+"倍を 作ろう。",v.rate,
        "一つ ふやすと、もとの 帯が もう 一つ つながるよ。",
        "同じ 長さの 帯を "+v.rate+"つ つなぎました。"),range:{max:7,unit:"つ",label:"つなぐ 帯の 数を 変える"}},
      num("product","つないだ 帯の 長さや 数は いくつ？",v.large,
        "一つ分と、つないだ 数を かけよう。",
        v.base+"×"+v.rate+"＝"+v.large+"。"+v.large+" "+v.unit+"です。"),
    ]};
  }

  function unknownBase(n){
    const v=values(n);
    return {model:model(v,{story:situation(v,{hide:"base",withRate:true}),hide:"base"}),steps:[
      op("operation","1つ分を もとめる 式は？",[v.large+"×"+v.rate,v.large+"÷"+v.rate],1,
        "長い 帯を 同じ 長さの "+v.rate+"つに 分けた、一つ分を さがそう。",
        "くらべる 量を "+v.rate+"で わります。"),
      num("base","もとの 量は いくつ？",v.base,"帯を "+v.rate+"つに 分けた、一つ分を 計算しよう。",
        v.large+"÷"+v.rate+"＝"+v.base+"。もとの 量は "+v.base+" "+v.unit+"です。"),
    ]};
  }

  function difference(n){
    const v=values(n);
    return {model:model(v,{story:situation(v),labelBase:true}),steps:[
      op("operation","「何倍か」を もとめる 式は？",[v.large+"−"+v.base,v.large+"÷"+v.base],1,
        "差なら どれだけ 多いか。倍なら 何こ分 入るかを たずねています。",
        "何こ分かを もとめるので、わり算を 使います。"),
      num("difference","では、2つの 量の 差は いくつ？",v.large-v.base,
        "二つの 帯を 左で そろえて、右に はみ出る 分を 見よう。",
        v.large+"−"+v.base+"＝"+(v.large-v.base)+"。差には "+v.unit+"を つけます。"),
    ]};
  }

  function reverse(n) {
    const v=values(n);
    const m=model(v,{story:situation(v),reverse:true});
    return {model:m,steps:[
      baseStep(v),
      rateStep(v),
      choose("basis", "今度は "+target(v)+"を 1つ分に します。どちらの 帯が 1つ分？",v.names,v.order,
        "同じ 2本でも、「今度は」と 書いてある 量を 1つ分に しよう。",
        "今度は "+target(v)+"の 長い 帯が 1つ分。もとに する 量を 入れかえました。"),
      choose("reverse",reference(v)+"は 今度の 1つ分より？",["小さい","同じ 大きさ","大きい"],0,
        "大きい 方を 1つ分に したので、短い 帯は その どの 部分？",
        "短い 帯は、今度の 1つ分を "+v.rate+"つに 分けた 1つ分です。"),
    ]};
  }

  function compare(n){
    const d=6+n%5;
    const baseA=d;
    const baseB=2*d;
    const left=n%2 ? baseB : baseA;
    const right=n%2 ? baseA : baseB;
    const m={kind:"multiply-pairs",difference:d,left,right,n};
    return {model:m,steps:[
      choose("larger","同じ "+d+" cm 長く なりました。何倍かが 大きい 方は？",["ア","イ","同じ"],n%2,
        "同じ 長さだけ のびても、短い 方の 1つ分に くらべると、のびは 大きく 見えるよ。",
        (n%2?"イ":"ア")+"は もとの 帯が 短いので、同じ 差でも 倍は 大きく なります。"),
    ]};
  }

  function linked(n){
    const a=4+n;
    const b=2+n%4,c=2+Math.floor(n/4);
    const m={kind:"multiply-chain",a,b,c};
    return {model:m,steps:[
      num("middle","アと イの 関係を 先に 使おう。イの 帯は 何 cm？",a*b,
        "イは アの "+b+"倍。先に アから イまでを つなごう。",
        a+"×"+b+"＝"+a*b+"。"),
      num("factor","ウの 帯は アの 何倍？",b*c,
        "イには アが "+b+"本分。ウには、その イが "+c+"本分 あります。",
        b+"×"+c+"＝"+b*c+"。ウは アの "+b*c+"倍です。"),
    ]};
  }

  function decimalRate(n,solo=false){
    const [x,y]=labels[n%2];
    const basis=n%2;
    const names=[x,y];
    const bank=solo?[6,17,8,5,18,9,13,7,12,16]:[14,4,16,7,15,9,12,3,13,19];
    const tenths=bank[n%bank.length];
    const base=10*(2+n+(solo?20:0));
    const comparison=base/10*tenths;
    const amounts=basis?[comparison,base]:[base,comparison];
    const reference=names[basis], target=names[1-basis];
    const rate=tenths/10;
    const story=names.map((name,i)=>name+"は "+amounts[i]+" cm。").join("");
    const model={kind:"multiply-decimal",names,amounts,basis,base,tenths,story,solo};
    const steps=solo?[]:[
      choose("basis",reference+"を もとに すると、1つ分の 帯は？",names,basis,
        "「何の 何倍」の「何の」に あたる 帯です。",reference+"が 1つ分です。"),
      {...num("tenths","下の 帯を 動かして、"+target+"の 右はしに そろえよう。",tenths,
        "1目もりは、もとの 帯を 10こに 分けた 1こ分です。",tenths+"目もりは "+rate+"倍です。"),
        range:{max:20,initial:0,unit:"目もり",label:"下の 帯を のばす"}},
    ];
    steps.push({...num("factor",target+"は "+reference+"の 何倍？ 小数で 入れよう。",rate,
      "くらべる 量を、もとに する 量で わります。",
      comparison+"÷"+base+"＝"+rate+"。"+rate+"倍です。"),decimal:true});
    return {model,steps};
  }

  function compareGrowth(n,solo=false){
    const bank=solo?[[13,13],[12,16],[19,15],[14,14],[13,18],[17,12],[11,11],[16,19]]:
      [[14,16],[17,12],[15,15],[19,13],[11,16],[16,16],[12,15],[18,13]];
    const tenths=bank[n%bank.length];
    const bases=[(3+n+(solo?15:0))*10,(6+n+(solo?20:0))*10];
    const pairs=bases.map((base,i)=>({base,compared:base/10*tenths[i],tenths:tenths[i]}));
    const [a,b]=pairs;
    const model={kind:"multiply-growth",pairs,solo};
    const steps=solo?[]:[
      {...num("pair-tenths","アの のびた あとの 帯と、下の 帯の 右はしを そろえよう。",a.tenths,
        "もとの 帯を 10こに 分けた 1こ分ずつ 動かせるよ。",a.tenths+"目もりで そろいました。"),
        range:{max:20,initial:0,unit:"目もり",label:"アの 帯を のばす"}},
    ];
    steps.push(...pairs.map(({base,compared,tenths},i)=>({...num("growth-"+i,
      ["ア","イ"][i]+"の のびた あとの 長さは、もとの 何倍？",tenths/10,
      "のびた あとの 長さを、その 帯の もとの 長さで わろう。",
      compared+"÷"+base+"＝"+tenths/10+"倍。"),decimal:true})));
    const winner=a.tenths===b.tenths?2:a.tenths>b.tenths?0:1;
    steps.push(choose("growth-result","のびた あとの 長さを、もとの 長さの 何倍かで くらべよう。",
      ["アの 倍が 大きい","イの 倍が 大きい","同じ 倍"],winner,
      "アと イで もとの 長さは ちがうよ。それぞれの 何倍かを くらべよう。",
      "アは "+a.tenths/10+"倍。イは "+b.tenths/10+"倍。"+["アの 方が 大きいです。","イの 方が 大きいです。","同じ 倍です。"][winner]));
    return {model,steps};
  }

  const stage=(title,topics,build,solo=false)=>({title,topics,build,solo});
  const stages=[
    stage("もとに する 一つ分の 帯を えらぶ",[baseTopic,relatedTopic],selectBase),
    stage("くらべる 量は 一つ分の 何倍かを もとめる",[ratioTopic,relatedTopic],findRate),
    stage("一つ分を つないで くらべる 量を 作る",[relatedTopic],repeated),
    stage("まとめた 帯を 分けて もとの 量を もとめる",[relatedTopic,ratioTopic],unknownBase),
    stage("「いくつ 多い」と「何倍」を 使い分ける",[diffTopic],difference),
    stage("同じ 2つの 量で 一つ分を 入れかえる",[baseTopic],reverse),
    stage("差が 同じでも 倍が ちがう ことを くらべる",[diffTopic,baseTopic],compare),
    stage("二つの 倍の 関係を つないで 考える",[ratioTopic,relatedTopic],linked),
    stage("別の 場面で 倍の 関係を 自分で しらべる",[baseTopic,ratioTopic,relatedTopic],
      n=>n%3===1 ? findRate(n+14) : n%3===2 ? unknownBase(n+14) : repeated(n+14),true),
    stage("帯を 10こに 分けて 小数の 倍を 表す",[baseTopic,ratioTopic],decimalRate),
    stage("別の 長さを くらべて 小数の 倍を 求める",[baseTopic,ratioTopic],n=>decimalRate(n,true),true),
    stage("二つの 帯を、それぞれ もとの 何倍かで くらべる",[baseTopic,ratioTopic,diffTopic],compareGrowth),
    stage("別の 二組を、それぞれの 倍で くらべる",[baseTopic,ratioTopic,diffTopic],n=>compareGrowth(n,true),true),
  ];
  return {title:"倍の見方",stages,values};
})();
if (typeof module==="object") module.exports=GradeFourMultiples;
