"use strict";

const GradeFourLarge = (() => {
  const topic="tb-n4-oku-cho";
  const powers=[1n,10000n,100000000n,1000000000000n];
  const names=["一","万","億","兆"];
  const placeNames=["一","十","百","千"];
  const kanji=["","一","二","三","四","五","六","七","八","九"];
  const exact=(kind,prompt,answer,clue,why)=>({kind,prompt,answer:String(answer),exact:true,clue,why});
  const choose=(kind,prompt,options,answer,clue,why)=>({kind,prompt,options,answer,clue,why});

  function joinGroups(groups){
    return groups.reduce((sum,n,i)=>sum+BigInt(n)*powers[i],0n);
  }
  function groupsOf(n){
    return powers.map(power=>Number(BigInt(n)/power%10000n));
  }
  function grouped(n){
    const groups=groupsOf(n);
    let started=false;
    return groups.slice().reverse().map((g,i)=>{
      if(!started && !g && i<3)return "";
      const format=started ? String(g).padStart(4,"0") : String(g);
      started=true;
      return format;
    }).filter(Boolean).join(" ");
  }
  function reading(n){
    const block=g=>String(g).padStart(4,"0").split("").map((s,i)=>{
      const d=Number(s),position=3-i;
      if (!d) return "";
      return (position && d===1?"":kanji[d])+(position?placeNames[position]:"");
    }).join("");
    const text=groupsOf(n).map((g,i)=>g?block(g)+(i?names[i]:""):"").reverse().join("");
    return text || "零";
  }
  const baseGroups=n=>[n%2 ? 3004+11*n : 32+9*n,n%3 ? 210+17*n : 0,7+13*n,n%2 ? 9102+11*n : 0];
  const show=(n,extra={})=>({kind:"large-place",value:String(n),...extra});
  const numerical=(n)=>grouped(n);

  function units(seed,where){
    const incoming=where-1;
    const count=1+seed%6;
    const value=powers[where]*BigInt(count);
    const model={kind:"large-bundle",incoming,where,count};
    return {model,steps:[
      {kind:"bundle-fill",prompt:"2500こ入りの 箱を つないで、10000こに しよう。",answer:4,
        range:{max:4,unit:"箱",label:"箱を 一つずつ つなぐ"},
        clue:"箱を ふやすたび、2500こずつ ふえます。10000こに なる ところまで 動かそう。",
        why:"2500こが 4箱で 10000こに なるね。"},
      choose("bundle-kind",names[incoming]+"を 10000こ 集めると、新しい まとまりは？",
        names,where,"いちばん 近い 左の まとまりは、4つ 左の 位から 始まるよ。",
        "1"+names[where]+"は、1"+names[incoming]+"が 10000こ 集まった 数です。"),
      exact("large-value",count+names[where]+"を 数字で 書こう。",value,
        "右から 4けたずつに 分け、まとまりが ない ところに 0を 入れよう。",
        count+names[where]+"は "+numerical(value)+"です。"),
    ]};
  }

  function read(seed,mode){
    const groups=baseGroups(seed);
    const value=joinGroups(groups);
    if(mode==="group"){
      const i=1+seed%3;
      const model=show(value,{focusGroup:i,maskLabels:true});
      return {model,steps:[
        choose("group-place","色わくの 4けたは、何の まとまり？",names,i,
          "いちばん 右の 四けたは 一の まとまり。その左を 一組ずつ 見よう。",
          "右から "+(i+1)+"番目は "+names[i]+"の まとまりです。"),
        exact("large-value",names[i]+"の まとまりは、いくつ ある？",groups[i],
          "同じ まとまりの 中の 四けただけを 読もう。",
          names[i]+"の まとまりは "+groups[i]+"こです。"),
      ]};
    }
    const options=[reading(value),reading(joinGroups([groups[0],groups[2],groups[1],groups[3]])),
      reading(joinGroups([groups[1],groups[0],groups[2],groups[3]]))];
    const correct=seed%3;
    const moved=options.shift();
    options.splice(correct,0,moved);
    return {model:show(value),steps:[
      choose("large-reading","この 大きな 数の 読み方は どれ？",options,correct,
        "右から 4けたずつに 区切る。0だけの まとまりは 読まないよ。",
        "数字を 一・万・億・兆の 組に 分けて 読むと「"+reading(value)+"」。"),
    ]};
  }

  function write(seed){
    const groups=baseGroups(seed);
    if(seed%2===0)groups[1]=0;
    const value=joinGroups(groups);
    return {model:show(value,{hidden:true,groups}),steps:[
      exact("write","この 数を 数字で 書こう。",value,
        "まとまりが ない 位も、右から 数えられる ように 0で 場所を 保とう。",
        "まとまりを 右から 一・万・億・兆の 順に 置くと "+numerical(value)+"です。"),
    ]};
  }

  function digit(seed){
    const value=joinGroups(baseGroups(seed));
    const column=4+seed%9;
    const place=placeNames[column%4]+names[Math.floor(column/4)];
    const power=10n**BigInt(column);
    const d=value/power%10n;
    return {model:show(value,{focusColumn:column}),steps:[
      exact("digit","「"+place+"の位」の 数字は 何？",d,
        "どの 4けたの まとまりかを 先に さがし、一・十・百・千を 見分けよう。",
        place+"の 位の 数字は "+d+"です。"),
      exact("digit-value","その 数字が 表す 大きさを、数字だけで 書こう。",d*power,
        "数字は 一けた。大きさは、その 位が いくつ分かを 表します。",
        d+"×"+numerical(power)+"＝"+numerical(d*power)+"です。"),
    ]};
  }

  function line(seed){
    const power=powers[2+seed%2];
    const step=power*BigInt(1+seed%3);
    const start=BigInt(4+seed*3)*power;
    const at=1+seed%7;
    const end=start+step*8n;
    const target=start+step*BigInt(at);
    return {model:{kind:"large-line",start:String(start),end:String(end),step:String(step),at,unit:names[2+seed%2]},
      steps:[
        exact("line-step","目盛りの 1つ分は いくつ？",step,
          "両はしの 数の 差を、線の 本数でなく 間の 数で わろう。",
          "両はしの 差は "+numerical(end-start)+"。8つの 間で わると "+numerical(step)+"。"),
        exact("line-mark","点の 数を 数字だけで 書こう。",target,
          "左はしの 数に、1目盛り分を 点までの 間の 数だけ たそう。",
          "左はしから "+at+"つ 進むので "+numerical(target)+"です。"),
      ]};
  }

  function shift(seed,up){
    const v=baseGroups(seed);
    v[3]=seed%2?201+seed:0;
    if(!up) v[0]=v[0]*10%10000;
    const value=joinGroups(v);
    const next=up?value*10n:value/10n;
    const direction=up?"左":"右";
    return {model:show(value,{shift:true,direction}),steps:[
      choose("shift-direction","数字の カードを どちらへ 一つ うつす？",["左","右"],up?0:1,
        up ? "10倍では、同じ 数字が 10倍の 価値の 位へ うつるよ。" :
          "10分の1では、同じ 数字が 10分の1の 価値の 位へ うつるよ。",
        direction+"へ 一つ うつると、一つ一つの 数字が 表す 大きさが 変わります。"),
      exact("shift-value",(up?"10倍":"10分の1")+"した 数を 数字で 書こう。",next,
        "うつした 後の 数字を 一・万・億・兆の まとまりに 分けよう。",
        numerical(value)+"の "+(up?"10倍":"10分の1")+"は "+numerical(next)+"。"),
    ]};
  }

  function compare(seed){
    const group=seed%2?3:2;
    const limit=powers[group];
    const threshold=seed%3===0;
    const v=threshold ? limit-BigInt(seed+10) :
      BigInt(24+seed*4)*limit+BigInt(304+17*seed)*powers[group-1];
    const w=threshold ? limit+BigInt(seed+10) : v+powers[group-1]*BigInt(3+seed%4);
    const options=seed%2?[w,v]:[v,w];
    return {model:{kind:"large-compare",values:options.map(String)},steps:[
      choose("compare","大きい 数は アと イの どちら？",["ア","イ"],seed%2?0:1,
        "数字の けた数が 同じなら、一番 左から 見て 初めて ちがう 位を くらべよう。",
        numerical(w)+"の 方が 大きいです。"),
    ]};
  }

  function arithmetic(n,product){
    const unit=n%2?1:2;
    const a=15+n*3;
    const b=product?2+n%4:4+n%8;
    const minus=n%2===0;
    const total=product ? minus?a:a*b : minus?a-b:a+b;
    const symbol=product ? minus?"÷":"×" : minus?"−":"＋";
    const left=(product&&minus?a*b:a);
    const rhs=product?String(b):b+names[unit];
    return {model:{kind:"large-arithmetic",unit,left,rhs,symbol,b,result:total,product},steps:[
      exact("group-calc","1"+names[unit]+"を 一つ分と すると、答えは 何"+names[unit]+"？",total,
        "同じ まとまりを 一つ分として、その 数だけを 計算しよう。",
        left+" "+symbol+" "+b+"＝"+total+"。"+total+names[unit]+"です。"),
      exact("large-value","答えを 数字だけで 書こう。",BigInt(total)*powers[unit],
        "もとの 1"+names[unit]+"の 大きさを 思い出して、数字を 並べよう。",
        total+names[unit]+"は "+numerical(BigInt(total)*powers[unit])+"です。"),
    ]};
  }

  function cards(seed){
    const choices=[
      [8,0,3,6,1],[0,7,4,1,5],[2,8,0,5,7],[6,1,9,0,3],[5,2,0,7,4],
      [3,8,2,7,0],[1,6,4,9,0],[2,0,3,8,6],[9,1,0,4,8],[4,0,6,9,3],
    ];
    const picked=choices[seed%choices.length];
    const smallest=seed%2===1;
    const order=[...picked].sort((a,b)=>smallest?a-b:b-a);
    if(smallest) [order[0],order[1]]=[order[1],order[0]];
    const left=[...picked];
    const steps=order.map((digit,i)=>{
      const opts=left.map(String);
      const answer=left.indexOf(digit);
      left.splice(answer,1);
      return {...choose("card","左から "+(i+1)+"番目の 位に、どの カードを 置く？",opts,answer,
        smallest&&i===0 ? "一番 左に 0は 置けない。0以外の 中で 小さい 数字を えらぼう。" :
          (smallest?"小さい":"大きい")+" 数字から 順に えらぼう。",
        digit+"を 置きます。"),digit};
    });
    return {model:{kind:"large-cards",size:picked.length,picked,smallest},steps};
  }

  const stage=(title,build,solo=false)=>({title,topics:[topic],build,solo});
  const stages=[
    stage("万の まとまりを 集めて 億に する",n=>units(n,2)),
    stage("億の まとまりを 集めて 兆に する",n=>units(n,3)),
    stage("4けたの まとまりの 位を たしかめる",n=>read(n,"group")),
    stage("億と 兆の 数を 読む",n=>read(n,"read")),
    stage("空いている まとまりに 0を 入れて 書く",write),
    stage("数字と、その 数字が 表す 大きさを 分ける",digit),
    stage("目盛りと 点の 大きな 数を 読む",line),
    stage("10倍で 位を 一つ うつす",n=>shift(n,true)),
    stage("10分の1で 位を 一つ うつす",n=>shift(n,false)),
    stage("左の 位から 大きい 数を くらべる",compare),
    stage("まとまりを そろえて 大きな 数を たす・ひく",n=>arithmetic(n,false)),
    stage("まとまりで 大きな 数を かける・わる",n=>arithmetic(n,true)),
    stage("数字カードで 大きい 数や 小さい 数を 作る",cards),
    stage("別の 大きな 数を 自分で 読み書きする",
      n=>n%3===1?write(n+15):n%3===2?line(n+15):digit(n+15),true),
  ];

  return {title:"大きな数",stages,joinGroups,groupsOf,grouped,reading,cards,names,placeNames};
})();
if(typeof module==="object") module.exports=GradeFourLarge;
