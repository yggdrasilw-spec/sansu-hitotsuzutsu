"use strict";

const GradeFourDivision = (() => {
  const column="s4-div-column";
  const same="s4-div-invariance";
  const properties="tb-o4-div-properties";
  const divide="tb-o4-four-properties";
  const phases={
    position:"商の さいしょの 数は、どの 位に 書く？",
    quotient:"商を たてる。□に いくつ 置く？",
    multiply:"かける。わる数と、いまの 商の 数を かけると？",
    subtract:"ひく。上の 数から 積を ひくと？",
    drop:"おろす。つぎの すうじを おろすと、いくつ？",
    quotientFinal:"商は いくつ？",
    remainder:"あまりは いくつ？",
  };
  const places=["一の 位","十の 位","百の 位","千の 位","一万の 位"];
  const step=(kind,answer,clue,why,extra={})=>({kind,answer,clue,why,prompt:phases[kind],...extra});

  function calculate(n,d) {
    const digits=[...String(n)].map(Number);
    const rounds=[];
    let carry=0;
    for (const [index,digit] of digits.entries()) {
      const partial=carry*10+digit;
      carry=partial;
      if (!rounds.length && partial<d && index<digits.length-1) continue;
      const q=Math.floor(partial/d);
      const product=q*d;
      const remainder=partial-product;
      rounds.push({index,partial,q,product,remainder});
      carry=remainder;
    }
    return {digits,rounds,quotient:Math.floor(n/d),remainder:n%d};
  }

  function workTask(n,d,kind,story) {
    const math=calculate(n,d);
    const {digits,rounds}=math;
    const model={kind:"work",n,d,math,story:story?.text};
    const first=rounds[0];
    const steps=[];
    if (kind==="position") {
      const place=digits.length-first.index-1;
      steps.push(step("position",place,
        "左から 数を 見よう。わる数が はじめて 入る ところを さがそう。",
        "左から 見て "+first.partial+"なら "+d+"で われます。その 右はしが "+places[place]+"です。",
        {options:places.slice(0,digits.length),round:0}));
      return {model,steps};
    }
    if (kind==="verify") {
      steps.push(step("quotientFinal",math.quotient,"わる数の 何倍に なるか 考えよう。",
        "商は "+math.quotient+"。わる数とかけると "+d*math.quotient+"です。"));
      steps.push(step("check",n,"商と わる数を かけた 後、あまりは どうする？",
        d+"×"+math.quotient+"＋"+math.remainder+"＝"+n+"。",
        {prompt:d+"×"+math.quotient+"＋"+math.remainder+" は いくつ？"}));
      return {model,steps};
    }
    rounds.forEach(({partial,q,product,remainder},i)=>{
      const current={round:i};
      if (i) steps.push(step("drop",partial,"前の あまりの 右に、つぎの すうじを つなげよう。",
        "あまりの 右へ つぎの すうじを おろすと "+partial+"。",{...current,left:rounds[i-1].remainder,digit:digits[rounds[i].index]}));
      steps.push(step("quotient",q,"いまの 数の 中に、わる数が 何回 入るかを 考えよう。",
        partial+"の 中に "+d+"が "+q+"回 入ります。",{...current,partial,divisor:d}));
      steps.push(step("multiply",product,"わる数と、いま 置いた 商の 数を 使おう。",
        d+"×"+q+"＝"+product+"。",current));
      steps.push(step("subtract",remainder,"いま わけた 分だけ、もとの 数から ひこう。",
        partial+"−"+product+"＝"+remainder+"。",current));
    });
    if (story) {
      steps.push(step("storyMeaning",story.type,"問いの 最後に 何を 聞いているかを 読み直そう。",
        ["はいる 箱の 数を 聞いているので、商を 使います。",
          "残る 個数を 聞いているので、あまりを 使います。",
          "のこりも 入れる ために、もう 一つ 箱が いります。"][story.type],
        {prompt:"何を 答えに 使いますか？",options:["商","あまり","商に 1を たす"]}));
      steps.push(step("storyAnswer",[math.quotient,math.remainder,math.quotient+1][story.type],
        "今 えらんだ 数や 計算を 使って 答えよう。","商は "+math.quotient+"、あまりは "+math.remainder+"。",
        {prompt:story.type===1 ? "あまる のは 何こ？" : "箱は 何こ？"}));
    }
    return {model,steps};
  }

  function mental(n) {
    const d=2+n%4;
    const chunks=3+Math.floor(n/2);
    const q=2+n%5;
    const base=d*chunks*100;
    const rest=d*q;
    return {
      model:{kind:"chunks",n:base+rest,d,base,rest,multiplier:100},
      steps:[
        step("chunks",chunks,"百の まとまりが 何こかを 見て、同じ 数ずつ わける。",
          (base/100)+"こを "+d+"に 分けると "+chunks+"こ。",
          {prompt:"1人分は、百の まとまりが いくつ？"}),
        step("remainder",q,"百の まとまりと 別に、残りの ばらを わけよう。",
          rest+"÷"+d+"＝"+q+"。", {prompt:"百を のぞいた 1人分は、いくつ？"}),
        step("quotientFinal",chunks*100+q,"百の まとまりと ばらを 合わせよう。",
          (chunks*100)+"＋"+q+"＝"+(chunks*100+q)+"。"),
      ],
    };
  }

  function invariant(n) {
    const d=3+n%5;
    const reduced=7+n;
    const q=Math.floor(reduced/d);
    const r=reduced%d;
    const factor=n%2 ? 100 : 10;
    return {model:{kind:"invariant",n:reduced*factor,d:d*factor,factor,reduced,divisor:d},
      steps:[
        step("quotientFinal",q,"両方を 同じ 数で わって、商を もとめよう。",reduced+"÷"+d+"の 商は "+q+"。"),
        step("remainder",r*factor,"小さく した あまりを、はじめの 大きさに もどそう。",
          "小さく した ときの あまりは "+r+"。"+factor+"倍で "+r*factor+"。",
          {prompt:"もとの 式での あまりは いくつ？"}),
      ]};
  }

  function trialQuotient(n) {
    const d=27+n;
    const right=2+n%5;
    const partial=d*right+1+n%6;
    const trial=right+(n%2 ? -1 : 1);
    return {model:{kind:"trial",n:partial,d,trial},
      steps:[
        step("trial",n%2 ? 1 : 0,
          "かけた 数が もとの 数を こえた？ それとも、まだ 一組 入る？",
          d+"×"+trial+"＝"+d*trial+"。"+(n%2 ? "まだ 一組 つくれます。" : "もとの 数より 大きく なります。"),
          {prompt:"ためしの 商 "+trial+"を どう なおす？",options:["1 小さくする","1 大きくする"]}),
        step("quotientFinal",right,"ためしの 数を 1 かえて、もう一度 たしかめよう。",
          d+"×"+right+"＝"+d*right+"。あまりは "+(partial-d*right)+"。"),
      ]};
  }

  function reviseTrial(seed) {
    const divisor=27+seed;
    const quotient=2+seed%5;
    const correction=seed%3;
    const trial=quotient+[1,-1,0][correction];
    const remainder=seed%3===2 ? 0 : 1+seed%6;
    const dividend=divisor*quotient+remainder;
    const task=workTask(dividend,divisor,"work");
    const why=[
      "積が もとの 数を こえたので、商を 1 小さくします。",
      "残りに もう一組 入るので、商を 1 大きくします。",
      "積は こえず、もう一組も 入らないので、そのままに します。",
    ];
    task.steps.unshift(step("trial",correction,
      "積が もとの 数を こえる？ 残りに もう一組 入る？",
      why[correction],{
        round:0,trial,
        prompt:"ためしの 商 "+trial+"を どう する？",
        options:["1 小さくする","1 大きくする","そのまま"],
      }));
    return task;
  }

  const stage=(title,topics,build,solo=false)=>({title,topics,build,solo});
  // The exact-division rule from genLevel1: make the dividend from divisor × quotient.
  // Keep the existing seeds so an unfinished practice keeps the same problem.
  function firstRound(seed) {
    const divisor=3+seed%5;
    const quotient=2+seed%7;
    return workTask(divisor*quotient,divisor,"work");
  }
  function zeroPractice(seed) {
    const q=seed%2 ? 120+seed*10 : 203+seed;
    return workTask((3+seed%5)*q+seed%3,3+seed%5,"work");
  }

  function quotientZero(seed) {
    // Earlier questions retain their seeds. These two contrast a place left
    // empty before the first quotient digit with a zero at the end.
    const q=seed===3 ? workTask(122,4,"work") : seed===6 ? workTask(143,7,"work") : zeroPractice(seed);
    if(q.model.math.rounds[0].index>0) {
      q.steps.unshift(step("zero-start",0,
        "左はしの 数に わる数が 入るか 見よう。商は まだ 書いて いないね。",
        "左はしは 空けたまま。次の 位も いっしょに 見て、商を たてます。",{
          prompt:"左はしの 位の 商は どうする？",
          options:["空けたまま 次の 位を 見る","0を 書く"],
        }));
    }
    for(const action of q.steps) {
      if(action.kind==="quotient" && action.answer===0) {
        const {index,partial}=q.model.math.rounds[action.round];
        const place=places[q.model.math.digits.length-1-index];
        action.why=partial+"の 中に "+q.model.d+"は 0回。商の "+place+"に 0を 書きます。";
      }
    }
    return q;
  }
  function oldTwoDigitQuotient(seed) {
    return workTask((24+seed)*(12+seed)+seed%7,24+seed,"work");
  }

  function twoDigitQuotient(seed) {
    const divisor=24+seed;
    const quotient=[17,13,24,32,16,29,31,28,24,27][seed];
    if(quotient===undefined) return oldTwoDigitQuotient(seed);
    const remainder=seed===2 ? 0 : seed%7;
    return workTask(divisor*quotient+remainder,divisor,"work");
  }
  const oldPosition=seed=>workTask(206+seed*70,3+seed%7,"position");
  function startPosition(seed) {
    if(seed===2) return workTask(348,3,"position");
    if(seed===5) return workTask(856,7,"position");
    return oldPosition(seed);
  }

  const oldVerify=seed=>workTask(192+seed*13,4+seed%4,"verify");
  function verifyAnswer(seed) {
    const n=192+seed*13;
    const d=4+seed%4;
    const largeRemainder=[0,2,5,8].includes(seed);
    const wrongTotal=[3,6,9].includes(seed);
    const q=Math.floor(n/d)-(largeRemainder || wrongTotal ? 1 : 0);
    const r=n%d+(largeRemainder?d:0);
    const product=d*q;
    const sum=product+r;
    const result=largeRemainder ? "remainder" : wrongTotal ? "total" : "correct";
    const reason={
      remainder:"もとの 数に 戻っても、あまりが わる数 以上です。まだ 一組 分けられます。",
      total:"かけた 積に あまりを 足すと、もとの 数と ちがいます。",
      correct:"もとの 数に 戻り、あまりも わる数より 小さいので、正しいです。",
    };
    return {model:{kind:"division-verify",n,d,q,r,product,sum},steps:[
      step("verify-product",product,"わる数 × 商の 積を 書こう。",d+"×"+q+"＝"+product+"。",
        {prompt:"わる数と 商を かけると？"}),
      step("verify-total",sum,"いまの 積に あまりを 足そう。",product+"＋"+r+"＝"+sum+"。",
        {prompt:"積に あまりを 足すと？"}),
      step("verify-result",result==="correct"?0:1,
        "もとの 数に 戻るか。あまりは わる数より 小さいか。両方を たしかめよう。",reason[result],
        {prompt:"この 商と あまりは 正しい？",options:["正しい","見直す"],result}),
    ]};
  }

  const oldThreeDigitDivisor=seed=>workTask((103+seed*6)*(2+seed%5)+seed%8,103+seed*6,"work");
  const threeDigitDivisor=seed=>seed===2 ? workTask(568,115,"work") : oldThreeDigitDivisor(seed);

  const stages=[
    stage("百の まとまりと ばらに 分けて わる",[column,divide],mental),
    {...stage("たてる・かける・ひくを 一けたずつ",[column],firstRound),firstRound:true},
    {...stage("あまりの 右へ 次の 数を おろす",[column],n=>workTask((3+n%5)*(24+n)+n%3,3+n%5,"work")),dropPractice:true},
    {...stage("商の さいしょの 位を 見つける",[column],startPosition),positionNotebook:true,legacyBuild:oldPosition},
    {...stage("商の 途中や 最後に 0を 書く",[column],quotientZero),dropPractice:true,
      quotientZero:true,legacyBuild:zeroPractice},
    {...stage("商と あまりを 逆の 計算で たしかめる",[column],verifyAnswer),verifyNotebook:true,legacyBuild:oldVerify},
    {...stage("二けたの 数で わる",[column],n=>workTask((21+n)*(2+n%5)+n%4,21+n,"work")),
      twoDigitDivisor:true},
    {...stage("ためしの 商を 大きく・小さく なおす",[column],reviseTrial),
      twoDigitDivisor:true,trialNotebook:true,legacyBuild:trialQuotient},
    {...stage("二けたで わって 二けたの 商を 書く",[column],twoDigitQuotient),dropPractice:true,
      twoDigitQuotient:true,legacyBuild:oldTwoDigitQuotient},
    {...stage("三けたの 数で わる",[column],threeDigitDivisor),
      extendedNotebook:true,legacyBuild:oldThreeDigitDivisor},
    stage("同じ 数で わって、あまりを もどす",[same,properties],invariant),
    {...stage("文章から、商や あまりの 使い方を 決める",[column],n=>{
      const d=11+n;
      const total=d*(3+n%3)+1+n%6;
      const type=n%3;
      const story=["いっぱいの 箱は 何こ？","箱に 入らずに 残る 玉は 何こ？","玉を ぜんぶ 入れる には 箱は 何こ いる？"][type];
      return workTask(total,d,"work",{type,text:"玉が "+total+"こ。箱一つに "+d+"こ 入ります。"+story});
    }),extendedNotebook:true},
    {...stage("別の わり算を 自分で たしかめる",[column,same],n=>n%3===1 ?
      invariant(n+13) : workTask((19+n)*(31+n)+3+n%4,19+n,"work"),true),
      extendedNotebook:true,dropPractice:true},
  ];
  // Only the return path from the two-digit film. Reuse the existing
  // diagram, trace, support and scoring. Seeds 7–9 are separate examples.
  const dropPairs=[[56,2],[58,2],[72,3],[73,3],[76,2],[78,3],[77,3],[86,3],[82,3],[70,2]];
  const twoDigitDrop={...stage("2けたの 筆算　おろす",[column],seed=>{
    const [n,d]=dropPairs[seed];
    return workTask(n,d,"work");
  }),dropPractice:true};
  return {title:"わり算の筆算",stages,calculate,twoDigitDrop};
})();
if (typeof module === "object") module.exports = GradeFourDivision;
