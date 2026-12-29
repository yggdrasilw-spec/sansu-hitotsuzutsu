"use strict";

const GradeFiveDivisionFractionData = (() => {
  const decimal=typeof module!=="undefined"?require("./grade-five-decimal-structure-data.js"):GradeFiveDecimalStructureData;
  const D="s5-dec-div", DM="tb-f5-dec-div-meaning";
  const FE="c-equivalent", FC="c-common", FR="c-reduce", FA="c-add", FS="c-sub", MA="c-mixed-add", MS="c-mixed-sub";
  const gcd=(a,b)=>b?gcd(b,a%b):Math.abs(a);
  const lcm=(a,b)=>a*b/gcd(a,b);
  const reduce=(n,d)=>{const g=gcd(n,d);return [n/g,d/g];};
  const fmt=([n,d])=>n+"/"+d;
  const choice=(answer,options,seed)=>({answer,choices:options.map((_,i)=>options[(i+seed)%options.length])});
  const number=(answer,unit="小数")=>({answer,unit});
  const rational=(answer,simplest=false)=>({answer,unit:"分数",simplest});
  const at=(n,scale)=>decimal.valueAt(String(n),-scale);
  const modes={base:0,practice:1,retry:2,transfer:3};

  const hints={
    "div-scale":["わる数をまず見よう。","わる数とわられる数を、両方とも同じ数でかけよう。","わる数が整数になるまで、両方の数字を一位ずつ上げよう。","別の例。4.2÷0.6は、両方を10倍して42÷6。商は7のまま。"],
    "div-equivalent":["式の左と右が、それぞれ何倍になったか確かめよう。","わる数だけを変えると、できる組の数も変わるよ。","二つの数を同じ数でかけた式なら、商が等しい。","別の例。0.48÷0.12は、48÷12と同じ商。"],
    "div-column":["今おろした数字と、その左の残りを合わせよう。","わる数を何回分引けるか、1けたの仮の商で考えよう。","引いた残りが0以上で、わる数より小さくなる数字が入る。","別の例。39から7を5回引くと4が残る。6回では42になって引けない。"],
    "div-trial":["わる数の何こ分が、今見ている数に入るかな。","入る中で、一番大きい回数を選ぶよ。","仮の商が大きすぎれば小さくし、残りがわる数以上なら大きくする。","別の例。97に13は7回入る。13×7=91、もう1回足すと104。"],
    "div-zero":["商の一の位が0でも、0を書いて次の位へ進もう。","その位でわる数が一つ分も入らないときも、0が位を保つよ。","小数点は、整数に直した式のわられる数の小数点の真上。","別の例。8.08÷8は1.01。途中の0を消すと位が変わるよ。"],
    "div-remainder":["商で作った組と、残った量を分けよう。","両方を10倍して計算した場合、残った量も10倍されたままだよ。","あまりは元の量の単位に戻す。元の数＝わる数×商＋あまり。","別の例。4.9 mを1.2 mずつ取ると4本と0.1 m。整数化した式のあまり1は元に戻す。"],
    "div-stop-q":["問題で指定された位を見よう。","指定された位の商を書いたら、次の位へ進まず止めよう。","四捨五入すると元の数をこえることがあるよ。止める位までを書こう。","別の例。2.99÷0.8を十分の一の位で止めると、商は3.7。"],
    "div-stop-r":["わる数と商をかけて、使った量を求めよう。","元の数から、わる数×商を引くと元の単位のあまりになる。","指定された位の一つ分に わる数をかけた量より、あまりは小さいよ。","別の例。1.24÷0.3を十分の一の位で止めると、商は4.1、あまりは0.01。"],
    "div-compare":["わる数が1より小さいか、大きいか、同じか見よう。","正の量を0.5ずつに分けると、1ずつより多い組ができる。","わられる数が0なら、0でない数でわっても商は0。","別の例。7÷0.5=14、7÷2=3.5。両方を正の数でわっているよ。"],
    "div-product":["わる数を整数にして、わられる数を同じ倍率にしよう。","商を求めたら、わる数×商で元の数に戻るか考えよう。","小数点と途中の0も位に合わせて書く。","別の例。3.12÷0.8は31.2÷8。商は3.9。"],
    "frac-split":["色をぬった部分の広さを見よう。","どの区切りも同じ数に分けるとき、ぬった部分も同じように分けよう。","分母と分子を同じ数でかけると、大きさはそのまま。","別の例。2/3を各3こに分けると6/9。"],
    "frac-reduce":["全体とぬった部分が、どちらも同じ数で分けられるかな。","となり合う区切りを同じ数ずつまとめよう。","分母と分子を同じ数でわっても、ぬった広さはそのまま。","別の例。12/18の両方を6でわると2/3。"],
    "frac-common":["2本の 帯の はしは そろっているね。区切りの 数を 見くらべよう。","区切りが 少ない 方の「＋」を おして、もう一度 分けよう。","上下の 区切りの 数が 最初に そろった ところを 答えに しよう。","行きすぎたら「はじめの 区切りに 戻す」。少ない 方から 一手ずつ ためそう。"],
    "frac-add":["2本の 帯は 同じ 長さが 1。色の 長さは 変えずに 分けるよ。","上下の 帯を 同じ 数の 区切りに しよう。","下の 色の 分を 上に つなぐ ボタンを おそう。","答えの 帯で 色の 小片を 数えよう。分母は 小片1この 大きさを 表すよ。"],
    "frac-sub":["上の 帯が はじめの 量。下の 帯が 取る 量。","上下の 帯を 同じ 数の 区切りに しよう。","下の 色の 分を 上から 取る ボタンを おそう。","答えの 帯で 残った 色の 小片を 数えよう。小片1この 大きさは 同じだよ。"],
    "frac-mixed":["上の 帯で、色が 端まで ある 1の 帯を 見よう。","「1の 帯も 分ける」を おすと、同じ 幅の 小片で 数えられるよ。","下の 帯と 区切りの 大きさを そろえてから、色を つなぐか 取ろう。","答えの 帯を 1本目から 数えよう。斜線の ところは 取った 分だよ。"],
  };

  function trace(dividend,divisor) {
    const [whole,fraction=""]=dividend.split(".");
    const chars=[...whole+fraction];
    const sourceLength=chars.length;
    let remainder=0;
    const result=[];
    for(let i=0;i<chars.length||remainder&&i<whole.length+2;i++) {
      const char=chars[i]||"0";
      const amount=remainder*10+Number(char);
      const digit=Math.floor(amount/divisor);
      remainder=amount-digit*divisor;
      if(digit>0||result.length||i>=whole.length-1) {
        result.push({column:i,amount,digit,remainder,point:i===whole.length,extra:i>=sourceLength,quotientPart:(i===whole.length?".":"")+digit});
      }
    }
    return result;
  }
  function divQuestion(kind,seed,mode) {
    const m=modes[mode], solo=mode==="transfer", retry=mode==="retry";
    const k=2+(seed+m)%7, decimalPlaces=1+(seed%3===0?1:0);
    const b=at(k,decimalPlaces);
    if(kind==="div-scale"||kind==="div-equivalent") {
      const q=3+seed%5+m*5;
      const a=at(k*q,decimalPlaces);
      const model={family:"division-fraction",kind,a,b,shift:decimalPlaces,q};
      const story="式は "+a+" ÷ "+b+"。";
      if(kind==="div-scale") return {kind,model,story,guided:seed===1&&m===0,control:kind,
        prompt:"両方を10倍ずつ動かし、わる数が初めて整数になったところで止めよう。",...number(q,"整数")};
      const yes=(k*q)+" ÷ "+k;
      return {kind,model,story,prompt:"商が同じになる式を選ぼう。",
        ...choice(yes,[yes,(k*q)+" ÷ "+b,a+" ÷ "+k],seed)};
    }
    if(kind==="div-trial") {
      const divisor=12+seed%5+5*m, digit=3+seed%6, amount=divisor*digit+1+seed%4, shift=1+seed%2;
      return {kind,control:kind,model:{family:"division-fraction",kind,divisor,amount,shift},
        story:"式は "+at(amount,shift)+" ÷ "+at(divisor,shift)+"。",
        prompt:"仮の 商を 一けた 書いて たしかめよう。",...number(digit,"整数")};
    }
    if(kind==="div-stop-q"||kind==="div-stop-r") {
      const places=1+(seed%2), shift=1+(seed%4>=2?1:0), divisor=13+seed%6+6*m;
      const quotient=(2+m)*10**places+(places===1?3+seed%6:31+seed%59);
      const residual=divisor-1-seed%4;
      const scale=places+shift, a=at(divisor*quotient+residual,scale), b=at(divisor,shift), q=at(quotient,places);
      const place=places===1?"十分の一":"百分の一";
      const story=a+" m を "+b+" m で わるよ。商は "+place+"の 位で 止めるよ。";
      if(kind==="div-stop-q") return {kind,story,prompt:"商は いくつ？",...number(Number(q))};
      const model=solo?null:{family:"division-fraction",kind:"div-remainder",a,b,q,shift,scaledR:at(residual,places),independent:retry};
      return {kind,model,control:solo||retry?undefined:"div-remainder",
        story:solo?story:story+" 商は "+q+" だよ。",
        prompt:solo||retry?"元の 長さで、あまりは 何 m？":"計算した あまりを、もとの mに もどそう。",
        ...number(Number(at(residual,scale)),"m")};
    }
    if(kind==="div-remainder") {
      const k=12+seed%8+m*10, q=2+seed%4, rem=1+seed%5;
      const scale=seed%2+1, a=at(k*q+rem,scale), b=at(k,scale);
      return {kind,control:solo||retry?undefined:kind,model:solo?null:{family:"division-fraction",kind,a,b,shift:scale,q,scaledR:rem,independent:retry},
        story:a+" m のひもを "+b+" m ずつ切ると、"+q+" 本と、あまりが出たよ。",
        prompt:solo||retry?"元の長さで、あまりは何 m？":"計算した あまりを、もとの mに もどそう。",...number(Number(at(rem,scale)),"m")};
    }
    if(kind==="div-compare") {
      const left=mode==="base"&&seed===24?"0":at(17+seed+13*m,1);
      const right=["0.4","1","1.6","0.7"][seed%4];
      const correct=left==="0"||right==="1"?"同じ":Number(right)<1?"大きい":"小さい";
      return {kind,model:solo?null:{family:"division-fraction",kind,a:left,b:right},story:"式は "+left+" ÷ "+right+"。",prompt:"商は、わられる数 "+left+" とくらべて？",
        ...choice(correct,["小さい","同じ","大きい"],seed)};
    }
    const qHund=kind==="div-zero"?[30,103,205,408][seed%4]+m*100:
      kind==="div-column"&&seed===9&&m===0?275:102+seed%7*19+m*100;
    const intDivisor=kind==="div-column"&&seed===9&&m===0?4:2+(seed+m)%8, shift=kind==="div-zero"?1+seed%2:1;
    const a=at(qHund*intDivisor,shift+2), bString=at(intDivisor,shift);
    const transformed=decimal.valueAt(a,shift);
    const model={family:"division-fraction",kind,a,b:bString,transformed,divisor:intDivisor,shift,
      steps:trace(transformed,intDivisor)};
    const story="式は "+a+" ÷ "+bString+"。";
    if(kind==="div-column") return {kind,story,model,control:kind,
      prompt:"整数に直した式で、この位の商を順に立てよう。",...number(qHund/100)};
    if(kind==="div-zero" && !solo) return {kind,story,model,control:kind,
      prompt:"商の小数点を置き、そのあと商を一けたずつ書こう。",...number(qHund/100)};
    return {kind,story,model:solo?null:model,prompt:"商はいくつ？",...number(qHund/100)};
  }

  const fractionPairs=[
    [[1,3],[1,4]],[[3,5],[1,6]],[[5,6],[3,8]],[[3,4],[2,9]],[[1,2],[1,3]],[[1,4],[1,8]],
    [[5,8],[2,5]],[[7,9],[2,3]],[[3,7],[2,5]],[[5,7],[3,14]],[[4,7],[1,6]],[[7,10],[1,4]],
    [[3,10],[1,6]],[[8,9],[1,12]],[[5,12],[1,9]],[[3,8],[2,7]],
  ];
  const otherPairs=[
    [[[1,5],[2,7]],[[5,8],[1,9]],[[2,3],[1,5]],[[3,5],[1,4]],[[4,9],[1,5]],[[7,12],[1,4]],[[4,5],[1,6]],[[7,8],[1,5]]],
    [[[3,7],[1,3]],[[3,4],[1,5]],[[7,9],[1,6]],[[7,10],[1,6]],[[5,6],[1,7]],[[5,9],[1,4]],[[5,12],[1,8]],[[7,12],[1,9]]],
    [[[5,8],[1,3]],[[7,12],[1,5]],[[4,7],[1,3]],[[5,9],[1,7]],[[3,8],[1,5]],[[5,7],[1,8]],[[7,10],[1,9]],[[8,9],[1,7]]],
  ];

  function fraction(kind,seed,mode) {
    const m=modes[mode], solo=mode==="transfer";
    if(kind==="frac-split") {
      const d=3+seed%3+3*m, n=1+seed%(d-1), factor=2+seed%2;
      return {kind,control:kind,guided:seed===1&&m===0,
        model:{family:"division-fraction",kind,n,d,factor},story:fmt([n,d])+" の帯。どの区切りも "+factor+" つずつに分ける。",
        prompt:"同じ大きさのまま区切りを細かくしよう。",...rational([n*factor,d*factor])};
    }
    if(kind==="frac-reduce") {
      const p=1+seed%4, base=[p,[5,7,11,13][m]], factor=2+seed%3;
      const original=base.map(n=>n*factor);
      return {kind,model:solo?null:{family:"division-fraction",kind,n:original[0],d:original[1],factor},
        story:fmt(original)+" は、大きさを変えずに簡単にできるよ。",prompt:"分母と分子をできるだけ小さくした分数は？",...rational(base,true)};
    }
    const set=m===0?fractionPairs:otherPairs[m-1];
    const [[n,d],[p,e]]=set[seed%set.length];
    const common=lcm(d,e);
    const model={family:"division-fraction",kind,n,d,p,e,common};
    if(kind==="frac-common") return {kind,model,story:fmt([n,d])+" と "+fmt([p,e])+" を通分するよ。",
      prompt:"共通にできる 一番小さい分母はいくつ？",...number(common,"整数")};
    if(kind==="frac-mixed") {
      const w=1+m, sign=seed%2===0?1:-1;
      return {kind,model:solo?null:{...model,whole:w,subtract:sign<0},story:w+" と "+fmt([n,d])+(sign>0?" ＋ ":" − ")+fmt([p,e])+"。",
        prompt:"帯分数を仮分数に直し、答えを書こう。",...rational(reduce(w*common+n*(common/d)+sign*p*(common/e),common))};
    }
    const sign=kind==="frac-add"?1:-1;
    const result=n*(common/d)+sign*p*(common/e);
    return {kind,model:solo?null:model,story:fmt([n,d])+(sign>0?" ＋ ":" − ")+fmt([p,e])+"。",
      prompt:(sign>0?"和":"差")+"を 分数で書こう。",...rational(reduce(result,common))};
  }

  const divStages=[
    ["div-scale","二つの数を同じ倍率で動かす",[D],4,1],
    ["div-equivalent","商が変わらない式を選ぶ",[D],4,5],
    ["div-column","筆算で商を一けたずつ立てる",[D],4,9],
    ["div-trial","仮の商を見直す",[D],4,13],
    ["div-zero","商の小数点と途中の0",[D],4,17],
    ["div-compare","わられる数と商の大きさを比べる",[D,DM],5,20],
    ["div-remainder","あまりを元の位に戻す",[D],6,25],
    ["div-review","別のわり算で確かめる",[D,DM],7,31],
  ];
  const fracStages=[
    ["frac-split","同じ広さを細かく分ける",[FE,FC],4,1],
    ["frac-reduce","同じ広さをまとめて約分する",[FE,FR],4,7],
    ["frac-common","一番小さい共通の分母",[FC],4,12],
    ["frac-add","通分してたし算",[FA,FC],4,16],
    ["frac-sub","通分してひき算",[FS,FC],4,20],
    ["frac-mixed","帯分数を仮分数に直して計算する",[MA,MS],4,24],
    ["frac-review","別の分数で確かめる",[FA,FS,FR,FC,MA,MS],5,32],
  ];
  const reviews={
    "div-remainder":["div-remainder","div-remainder","div-remainder","div-remainder","div-stop-q","div-stop-r"],
    "div-review":["div-equivalent","div-zero","div-remainder","div-compare","div-product","div-stop-q","div-stop-r"],
    "frac-review":["frac-reduce","frac-add","frac-sub","frac-mixed","frac-common"],
  };
  function itemFor(stage,i,mode="base") {
    const kind=reviews[stage.kind]?.[i]||stage.kind;
    const offset=mode==="practice"?15:mode==="retry"?33:0;
    const actual=stage.solo?"transfer":mode;
    return kind.startsWith("div-")?divQuestion(kind,stage.seed+i+offset,actual):fraction(kind,stage.seed+i+offset,actual);
  }
  function course(title,entries) {
    return {title,stages:entries.map(([kind,title,topics,count,seed])=>{
      const stage={kind,title,topics,count,seed,solo:kind.endsWith("-review")};
      return {...stage,rows:Array.from({length:count},(_,i)=>itemFor(stage,i))};
    })};
  }
  const courses={
    "decimal-division":course("小数のわり算",divStages),
    "fraction-add-subtract":course("分数のたし算とひき算（通分・約分）",fracStages),
  };
  const variant=(stage,i,recovery)=>itemFor(stage,i,recovery==="practice"?"practice":"retry");
  return {courses,hints,variant,gcd,lcm,reduce,trace,at,fmt};
})();
if(typeof module!=="undefined") module.exports=GradeFiveDivisionFractionData;
