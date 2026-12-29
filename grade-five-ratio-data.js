"use strict";

const GradeFiveRatioData = (() => {
  const ref="tb-m-reference-unit", percent="s5-percent", convert="tb-r5-percent-expression";
  const baseTopic="s5-base", partTopic="s5-part", relation="tb-f5-frac-meaning-integrate";
  const quotientTopic="tb-f5-div-as-frac", integerTopic="tb-f5-frac-number-rel";
  const decimalTopic="tb-f5-frac-to-dec", compareTopic="c-order";
  const ordered=(values,seed)=>values.map((_,i)=>values[(i+seed)%values.length]);
  const equation=(answer,other,seed)=>({answer,choices:ordered([answer,other],seed)});
  const texts={
    "base-trace":["全部の テープに 注目しよう。","基準は、くらべる前の 全体。長さの 端を 1の 端に合わせる。",
      "全体の 左端が 0、右端が 1。右端の 1は 100%と 同じ。","見本。ノートの 全体を 1と決めると、全部の ページは 100%。"],
    "ratio-base":["「何を もとに」と 聞かれているか、文の 初めを 見よう。","基準は くらべる 相手。大きい方と 決まっているわけではない。",
      "もとにする 量を 1と 決めて、その 右端から くらべる。","見本。先月を もとに 今月を 比べるとき、先月の 量を 1とする。"],
    "ratio-line":["割合の 1と 100%は、数直線の 同じ 場所。","くらべる量の テープの 右端を、下の 割合の 目盛に そろえる。",
      "1を こえた 位置は 100%より 大きい。","見本。全体と 同じなら 1、半分なら 0.5、同じ長さと半分なら 1.5。"],
    "rate":["1に 当たる 量と、くらべる 量を さがそう。","くらべる 量が、もとの 何個分かを 調べる。",
      "くらべる 量 ÷ もとの 量。答えを %で 表すときは 100倍。","見本。40本を もとに 14本を 比べると 14÷40＝0.35、つまり35%。"],
    "percent-convert":["小数を 聞かれているか %を 聞かれているか、答えの 欄を 見よう。","1と 100%、0.01と 1%は 同じ 位置。",
      "%の 数を 100でわると 小数。小数の 数を 100倍すると %。","見本。36%は 0.36。1.36は 136%。"],
    "compared":["もとの 量に どれだけ かけるか、%を 小数に 直そう。","1倍の 長さと、求める 量が 同じ 長さか、短いか、長いかを 見る。",
      "もとの 量 × 割合 ＝ くらべる 量。","見本。70本の 30%は、70×0.3＝21本。"],
    "original":["分かっている 量は 何%ぶん？ 100%ぶんは まだ 分からない。","□ × 割合 ＝ くらべる 量。□に もどすには 逆の 計算をする。",
      "くらべる 量 ÷ 割合 ＝ もとの 量。割合は 小数に直して使う。","見本。30%ぶんが 24本なら、24÷0.3＝80本。"],
    "remaining":["減った 分と、残った 分を 区別しよう。","もとの 100%から 減った %を 引くと、残った %になる。",
      "もとの 量 × 残った 割合。減った 量を 求める 式とは 異なる。","見本。120 cmの 25%を 切ったなら、残り75%。120×0.75＝90 cm。"],
    "fraction-trace":["0から、何こ目の 区切りまで 進むかを 見よう。","1を 等しく 分けた 1区切りが 一歩分。",
      "分母は 1の 区切りの数。分子は 0から 進む 区切りの数。","見本。1を 5つに 分けた うちの 3つは 3/5。"],
    "fraction-line":["0と 1を 見つけよう。","1つ分を 区切った 大きさは、1を こえても 同じ。",
      "分母の 数だけ 進むと 1。分子の 数だけ 0から 進もう。","見本。5/4は、1の 次の 1区切りに ある。"],
    "division-fraction":["全部の 量と、分ける 人数を 区別しよう。","1を 人数で 等分した 一切れを、全部の 量の数だけ 受け取る。",
      "わられる 数を 分子へ、わる 数を 分母へ。","見本。7 Lを 5人で 等分すると、1人は 7/5 L。"],
    "integer-fraction":["1つ分の 区切りを 何こ 集めるか 考えよう。","分母と 同じ数の 区切りで 1。2なら、その 2組分。",
      "整数 × 分母 ＝ 分子。分母の 指定は そのまま。","見本。4を 分母7の 分数にすると、28/7。"],
    "fraction-decimal":["分数の 上の 数と 下の 数を 見よう。","分数は、上の 数を 下の 数で 割った 商を 表す。",
      "わられる数が 1より 小さくなる、とは 限らない。商の 値を 見よう。","見本。17/20＝17÷20＝0.85。"],
    "decimal-fraction":["小数点の 右に 何けた あるかを 見よう。","0.1が 何こか、0.01が 何こかを 考える。",
      "末尾の 0が あっても 値は 同じ。等しい 分数なら どれでもよい。","見本。0.35＝35/100＝7/20。"],
    "fraction-compare":["整数、小数、分数を 同じ 位置の ものさしで くらべよう。","有限小数なら 同じ 分母の 分数に してもよい。丸めると 違いを 見落とす。",
      "分母を そろえて、分子を くらべると 正確に 大小を 決められる。","見本。1/3と 0.34を 300分の いくつかに そろえると、100/300と 102/300。"],
  };

  function ratio(kind,seed,solo) {
    const base=20+seed*4, p=[25,50,75,125,150,40,120][seed%7];
    const part=Math.round(base*p)/100, rate=p/100;
    const known={family:"ratio",kind:"tapes",base,part,p};
    if (kind==="base-trace") return {kind,guided:true,model:{...known,trace:true},control:kind,
      story:"全体の テープは "+base+" cm。くらべる テープは "+part+" cm。全体を 1と見ます。",
      prompt:"全体の テープを 1に 合わせよう。"};
    if (kind==="ratio-base") {
      const older=base+19, newer=base;
      const next=seed%2===1;
      return {kind, model:{family:"ratio",kind:"roles",older,newer},
        story:"前回は "+older+"本、今回の 量は "+newer+"本。"+(next?"今回":"前回")+"を もとにして 比べます。",
        prompt:"1と 見る もとの 量は どちら？", choices:ordered(["前回","今回"],seed),answer:next?"今回":"前回"};
    }
    if (kind==="ratio-line") {
      const ticks=[0,.25,.4,.5,.75,1,1.2,1.25,1.5];
      return {kind,model:{...known,kind:"ratio-line",ticks,direct:true},control:kind,
        story:base+" cmを 1と 見ます。くらべる 長さは "+part+" cm。",
        prompt:"上の テープの 右端から 下へ。合う 目盛を おそう。",answer:rate};
    }
    if (kind==="percent-convert") {
      const value=p+(seed%5-2)*5;
      const model=solo?null:{family:"ratio",kind:"percent-grid",sheets:value>100?2:1};
      return seed%2?{kind,model,story:"割合は "+value/100+"です。",prompt:"百分率で 表すと？",answer:value,unit:"%"}:
        {kind,model,story:"割合は "+value+"%です。",prompt:"小数で 表すと？",answer:value/100,unit:"小数"};
    }
    if (kind==="remaining") {
      const removed=[15,20,35,45][seed%4], rest=(100-removed)/100;
      return {kind,story:base+" cmの リボンから、もとの 長さの "+removed+"%を 切りました。",
        prompt:"残った リボンは 何 cm？",unit:"cm",answer:Math.round(base*(100-removed))/100,
        model:solo?null:{family:"ratio",kind:"remaining-tape",base,removed},
        equation:equation(base+" × "+rest,base+" × "+removed/100,seed)};
    }
    const fields={
      rate:["青の リボンは "+base+" cm。緑は "+part+" cm。青を もとにします。",
        "緑の 長さの 割合は？",seed%2?p:rate,seed%2?"%":"小数",part+" ÷ "+base,base+" ÷ "+part],
      compared:["全体は "+base+" cm。くらべる 長さは 全体の "+p+"%。",
        "くらべる 長さは 何 cm？",part,"cm",base+" × "+rate,base+" ÷ "+rate],
      original:["分かっている 長さは "+part+" cmで、もとの 長さの "+p+"%。",
        "もとの 長さは 何 cm？",base,"cm",part+" ÷ "+rate,part+" × "+rate],
    };
    const [story,prompt,answer,unit,rule,other]=fields[kind];
    return {kind,story,prompt,answer,unit,model:solo?null:{...known,kind:kind==="rate"?"reference-tapes":kind==="compared"?"percent-portion":"tapes",...(kind==="compared"?{sheets:p>100?2:1}:{}),unknown:kind},equation:equation(rule,other,seed)};
  }

  function numbers(kind,seed,solo) {
    const d=[4,5,8,10,20][seed%5], n=(seed%2?d:0)+1+Math.floor(seed/5)%(d-1);
    if (kind==="fraction-trace") return {kind,guided:true,model:{family:"ratio",kind:"fraction-line",trace:true,d:4,n:3,ticks:[0,1,2,3,4]},control:kind,
      story:"1を 4つに 分けた 数直線です。",prompt:"0から 1区切りずつ 進み、3/4の 位置に 点を 置こう。",answer:3};
    if (kind==="fraction-line") {
      const denominator=[2,4,5,8][seed%4], numerator=(seed%3!==0?denominator:0)+1+Math.floor(seed/4)%(denominator-1);
      return {kind,model:{family:"ratio",kind,d:denominator,n:numerator,ticks:Array.from({length:denominator*2+1},(_,i)=>i)},
        control:kind,story:"1を "+denominator+"つに 分けています。",prompt:numerator+"/"+denominator+"の 位置に 点を 置こう。",answer:numerator};
    }
    if (kind==="integer-fraction") {
      const integer=2+seed%6, divisor=3+Math.floor(seed/4)%9;
      return {kind,model:solo?null:{family:"ratio",kind:"integer-fraction",integer,divisor},
        story:"整数 "+integer+" ＝ □/"+divisor+"。",prompt:"分子の □に 入る 数は？",answer:integer*divisor,unit:"整数"};
    }
    if (kind==="division-fraction") {
      const numerator=5+seed, denominator=3+seed%11;
      return {kind,story:numerator+" Lを "+denominator+"人で 同じ量ずつ 分けます。",
        model:solo?null:{family:"ratio",kind:"quotient",numerator,denominator},
        prompt:"1人ぶんを 分数で 表そう。単位は L。",answer:[numerator,denominator],unit:"分数"};
    }
    if (kind==="fraction-decimal" || kind==="decimal-fraction") {
      const fromFraction=kind==="fraction-decimal";
      return {kind,model:solo?null:{family:"ratio",kind:"notation",n,d,fromFraction},
        story:fromFraction?n+"/"+d+" を 小数に 直します。":n/d+" を 分数に 直します。",
        prompt:fromFraction?"どんな 小数に なる？":"同じ 値の 分数を 入れよう。",
        answer:fromFraction?n/d:[n,d],unit:fromFraction?"小数":"分数"};
    }
    const small=1+Math.floor(seed/3);
    const [a,b,decimal100]=[
      [small,1,small*100],[small*3+1,3,small*100+33],[small*3+2,3,small*100+67],
    ][seed%3];
    const leftText=a+"/"+b, rightText=String(decimal100/100);
    const delta=a*100-b*decimal100;
    const answer=delta===0?"同じ":delta>0?"左が 大きい":"右が 大きい";
    return {kind,story:"左は "+leftText+"、右は "+rightText+"。",prompt:"どちらの 値が 大きい？",
      model:solo?null:{family:"ratio",kind:"compare",n:a,d:b,decimal100},
      choices:ordered(["左が 大きい","右が 大きい","同じ"],seed),answer};
  }

  const stage=(title,topics,create,pairs,solo=false)=>({title,topics,create,pairs,solo,rows:pairs.map(pair=>create(...pair,solo))});
  const R=(title,topics,kind,seeds)=>stage(title,topics,ratio,seeds.map(seed=>[kind,seed]));
  const F=(title,topics,kind,seeds)=>stage(title,topics,numbers,seeds.map(seed=>[kind,seed]));
  const courses={
    "percentage-ratio":{title:"割合",stages:[
      stage("もとにする 量を 1と見る",[ref],ratio,[["base-trace",2],["ratio-base",3],["ratio-base",4]]),
      R("線分の 右はしを 割合に 合わせる",[ref,convert],"ratio-line",[5,6,7]),
      R("くらべる 量から 割合を 求める",[baseTopic,partTopic,percent],"rate",[8,9,10]),
      R("小数と 百分率を 行き来する",[percent,convert],"percent-convert",[11,12,13]),
      R("割合から くらべる 量を 求める",[partTopic],"compared",[14,15,16]),
      R("割合から もとの 量を 求める",[baseTopic],"original",[17,18,19]),
      R("減った 割合と 残った 割合",[partTopic,percent],"remaining",[20,21,22]),
      stage("別の 場面で 割合を たしかめる",[baseTopic,partTopic,convert],ratio,
        [["ratio-base",23],["rate",24],["percent-convert",25],["compared",26],["original",27],["remaining",28]],true),
    ]},
    "number-representations":{title:"分数と小数、整数の関係",stages:[
      stage("区切りを たどって 分数を 置く",[relation],numbers,[["fraction-trace",0],["fraction-line",1],["fraction-line",2]]),
      F("分けた 量を 分数で 書く",[quotientTopic,relation],"division-fraction",[3,4,5]),
      F("整数を 分数で 書く",[integerTopic],"integer-fraction",[6,7,8]),
      F("分数を 小数に 直す",[decimalTopic],"fraction-decimal",[9,10,11]),
      F("小数を 分数に 直す",[decimalTopic,relation],"decimal-fraction",[12,13,14]),
      F("表し方の ちがう 数を くらべる",[decimalTopic,compareTopic],"fraction-compare",[15,16,17]),
      stage("別の 数で 表し方を たしかめる",[quotientTopic,integerTopic,decimalTopic],numbers,
        [["fraction-line",18],["division-fraction",19],["integer-fraction",20],["fraction-decimal",21],["decimal-fraction",22],["fraction-compare",23]],true),
    ]},
  };

  function variant(stage,index,recovery,legacyRetry=false) {
    const [kind,seed]=stage.pairs[index];
    // Keep the answer notation and conversion direction stable while changing the numbers.
    const sameNotation = kind==="percent-convert" || kind==="rate";
    const offset = recovery==="practice" ? 18 : sameNotation && !legacyRetry ? 44 : 43;
    return stage.create(kind,seed+offset,recovery==="retry");
  }

  function fractionMatch(raw,answer) {
    const text=raw.normalize("NFKC").trim().replace(/⁄|∕/g,"/");
    const parts=/^(?:(\d{1,6})\s*と\s*)?(\d{1,7})\s*\/\s*(\d{1,7})$/.exec(text);
    if (!parts || Number(parts[3])===0) return null;
    const denominator=Number(parts[3]);
    const numerator=Number(parts[1]||0)*denominator+Number(parts[2]);
    return numerator*answer[1]===answer[0]*denominator;
  }

  return {courses,texts,variant,fractionMatch};
})();
if (typeof module!=="undefined") module.exports=GradeFiveRatioData;
