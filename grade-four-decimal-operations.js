"use strict";

const GradeFourDecimalOperations = (() => {
  const {mill}=typeof module!=="undefined" ? require("./grade-four-decimals.js") : GradeFourDecimals;
  const mulTopic="s4-dec-mul";
  const divTopic="s4-dec-div";
  const stage=(title,topic,build,solo=false)=>({title,topics:[topic],build,solo});
  const problem=(model,steps)=>({model,steps});
  const answer=(kind,prompt,value,clue,why,extra={})=>({kind,prompt,answer:value,clue,why,...extra});
  const exact=(kind,prompt,value,clue,why)=>answer(kind,prompt,mill(value),clue,why,{milli:true,decimal:true});
  const choice=(kind,prompt,options,value,clue,why,extra={})=>answer(kind,prompt,value,clue,why,{options,...extra});
  const range=(kind,prompt,value,max,label,unit,clue,why)=>answer(kind,prompt,value,clue,why,
    {range:{min:0,max,initial:0,label,unit,show:true}});
  const unit=p=>10**(3-p);
  const anchors=[2,5,3,8,4,7,6,9,1,4];
  const digit=(seed,offset=0)=>anchors[(seed+offset)%anchors.length];
  const place=(precision,index)=>["千分の一","百分の一","十分の一","一","十","百","千","一万","十万"][3+index-precision];
  const noun=(p,i)=>place(p,i)+"の 位";
  const dotHint="いくつ分の 単位で 計算したかを ふり返り、小数点の 位置を たしかめよう。";
  const rightAnswer=value=>"答えは "+mill(value)+"です。";
  const fixed=(n,p)=>mill(n,p);
  const valueHint="0.1や 0.01を 一つ分と して、整数の 計算に 直そう。";

  function columnProduct(scaled,factor) {
    if (!Number.isSafeInteger(scaled)||scaled<0||!Number.isInteger(factor)||factor<1||factor>9) throw new RangeError("Invalid one-digit multiplication");
    const digits=[...String(scaled)].map(Number).reverse();
    let carry=0;
    return digits.map((value,i)=>{
      const before=carry;
      const total=value*factor+before;
      carry=Math.floor(total/10);
      return {i,value,before,factor,total,carry,digit:total%10,last:i===digits.length-1};
    });
  }

  function multiplyModel(a,b,p,mode) {
    return {kind:"g4op-multiply",mode,a,b,p,total:a*b,scaled:a/unit(p),raw:a*b/unit(p)};
  }

  function composeGroups(seed,p) {
    const a=digit(seed,p)*unit(p), b=2+(seed%6), total=a*b;
    const model=multiplyModel(a,b,p,"groups");
    return problem(model,[
      range("op-group","同じ "+mill(a)+"を "+b+"組 ならべよう。",b,8,"ならべる 組","組",
        "1組ずつ ふやそう。1組の 大きさは、どの 組も 同じです。",b+"組を ならべたね。"),
      answer("op-count","全部で "+mill(unit(p))+"が 何こに なりましたか。",model.raw,
        "1組の こ数を、組の 数だけ 合わせよう。","全部で "+model.raw+"こです。"),
      exact("op-mul-total","合わせた 大きさを 小数で 書こう。",total,valueHint,rightAnswer(total))
    ]);
  }

  function chooseBounds(seed) {
    const a=1000*(2+seed%5)+100*digit(seed,1), b=3+seed%5;
    const model=multiplyModel(a,b,1,"estimate");
    const lower=Math.floor(a/1000)*b, upper=lower+b;
    const labels=[lower+"より 小さい",lower+"と "+upper+"の 間",upper+"より 大きい"];
    const at=seed%3, ordered=labels.map((_,i)=>labels[(i+4-at)%3]);
    return problem(model,[
      choice("op-estimate","計算する 前に、答えの 大きさを 見当づけよう。",ordered,at,
        "かけられる 数を はさむ 二つの 整数に、同じ 数を かけよう。",lower+"と "+upper+"の 間です。"),
      exact("op-mul-total","積を 計算し、見当と くらべよう。",model.total,dotHint,rightAnswer(model.total))
    ]);
  }

  function placePoint(model) {
    return range("op-mul-dot","積の 数字を 右から 何けた 分けて、小数点を 置きますか。",model.p,3,
      "小数点の 右に くる けた","けた",dotHint,
      mill(unit(model.p))+"を 単位に したので、右から "+model.p+"けたを 小数の 部分に します。");
  }

  function oneDigit(seed,p) {
    const b=2+seed%7;
    const scaled=10*(2+seed%6)+digit(seed,3);
    const a=scaled*unit(p), model=multiplyModel(a,b,p,"single");
    model.trace=columnProduct(scaled,b);
    const steps=[];
    for(const pos of model.trace){
      const label=noun(p,pos.i);
      steps.push(answer("op-mul-digit",label+"に 書く 数字は いくつですか。",pos.digit,
        label+"の 数字に "+pos.factor+"を かけ、前の 位からの くり上がりを たそう。",
        label+"に "+pos.digit+"を 書きます。",{pos}));
      if(pos.carry) steps.push(answer("op-carry",pos.last?"一つ 左に 書く 数字は いくつですか。":"左どなりに くり上げる 数は いくつですか。",
        pos.carry,"10こを 1組と して、左どなりへ うつそう。",
        "左どなりへ "+pos.carry+"を うつしました。",{pos}));
    }
    steps.push(placePoint(model),exact("op-mul-total","小数点を つけて、積を 書こう。",model.total,dotHint,rightAnswer(model.total)));
    return problem(model,steps);
  }

  function fromRaw(seed,trailing=false) {
    const p=2, scaled=trailing?(2+seed)*10+5:1+seed*2, b=trailing ? 2*(2+seed%3) : 2+seed%4;
    const model=multiplyModel(scaled*unit(p),b,p,trailing?"tail":"dot");
    return problem(model,[
      answer("op-raw","まず、0.01を 単位にして かけ算を しよう。何こに なりますか。",model.raw,
        valueHint,"積は 0.01が "+model.raw+"こです。"),
      placePoint(model),
      exact("op-mul-total","小数の 答えを 書こう。",model.total,dotHint,
        trailing?fixed(model.total,2)+"と "+mill(model.total)+"は 同じ 大きさです。":rightAnswer(model.total))
    ]);
  }

  function partialProducts(seed,p,tensOnly=false) {
    const scaled=13+seed*11, a=scaled*unit(p);
    const t=1+seed%4, u=tensOnly?0:2+seed%7, b=t*10+u;
    const model=multiplyModel(a,b,p,"partial");
    const single=scaled*u, byTens=scaled*t;
    model.parts=[single,byTens];
    return problem(model,[
      answer("op-ones-product","乗数の 一の 位の "+u+"を かけた 途中の 答えを 書こう。",single,
        "小数点を いったん おいて、"+scaled+"に "+u+"を かけよう。","一の 位からの 途中の 積は "+single+"。"),
      answer("op-tens-product","乗数の 十の 位の "+t+"だけを かけた 数を 書こう。",byTens,
        "まず "+scaled+"に "+t+"を かけよう。十の 位ぶんの 位置は 次に 決めます。","数字の 積は "+byTens+"です。"),
      choice("op-tens-shift","十の 位で かけた 行を、どこに そろえますか。",["一の 位に そろえる","左に 一けた ずらす","右に 一けた ずらす"],1,
        "十の 位の "+t+"は "+(10*t)+"を 表します。10倍するには 左へ 一けた。","二つ目の 行を 左に 一けた うつしたね。"),
      answer("op-raw","位を そろえた 二つの 途中の 積を たそう。",model.raw,
        "一の 位の 行と、左に 一けた うつした 行を たそう。","単位の こ数は "+model.raw+"です。"),
      placePoint(model),
      exact("op-mul-total","小数点を つけて、積を 書こう。",model.total,dotHint,rightAnswer(model.total))
    ]);
  }

  function multiplyStory(seed,solo) {
    const p=seed%2 ? 2 : 1;
    const a=unit(p)*(11+seed*3), b=3+seed%6;
    const model=multiplyModel(a,b,p,"story");
    model.story=solo ?
      "1まいの 重さが "+mill(a)+" kgの 板を "+b+"まい 運びます。板の 重さは 合わせて 何 kgですか。":
      "短い ロープを "+mill(a)+" mずつ "+b+"本に 切ります。必要な 長さは 何 mですか。";
    const labels=[mill(a)+" × "+b,mill(a)+" ＋ "+b,mill(a)+" ÷ "+b], at=seed%3;
    return problem(model,[
      choice("op-equation","この 場面の 式を えらぼう。",labels.map((_,i)=>labels[(i+3-at)%3]),at,
        "一つ分の 大きさと、その いくつ分かを さがそう。","一つ分を "+b+"組 集めるので、かけ算です。"),
      exact("op-mul-total",solo?"合わせた 重さを kgで 書こう。":"必要な 長さを mで 書こう。",model.total,
        "一つ分と 組の 数を かけよう。積の 小数点の 位置を たしかめよう。",rightAnswer(model.total))
    ]);
  }

  function divisionDigits(a,b,precision) {
    if(!Number.isSafeInteger(a)||a<0||!Number.isInteger(b)||b<1||precision<0||precision>3||!Number.isInteger(precision)) {
      throw new RangeError("Invalid decimal division");
    }
    const original=[...String(a).padStart(4,"0")].map(Number);
    const whole=original.length-3;
    const digits=original.slice(0,whole+precision);
    let carry=0;
    const steps=digits.map((d,i)=>{
      const partial=carry*10+d, q=Math.floor(partial/b);
      carry=partial%b;
      return {i,d,partial,q,carry,place:whole-1-i};
    });
    const quotient=Math.floor(a/(b*unit(precision)))*unit(precision);
    return {original,whole,steps,quotient,remainder:a-b*quotient};
  }

  function divideModel(a,b,p,sourceP,mode) {
    return {kind:"g4op-divide",a,b,p,sourceP,mode,trace:divisionDigits(a,b,p)};
  }

  function wholeUnits(seed,p) {
    const b=2+seed%5, per=digit(seed,1);
    const a=b*per*unit(p), model=divideModel(a,b,p,p,"share");
    return problem(model,[
      range("op-share",mill(unit(p))+"を 一人ずつ 同じ 数に 分けよう。",per,12,"一人分の こ数","こ",
        "全員に 一つずつ 分けて、残りを 見よう。",b+"人に "+per+"こずつ 分けたね。"),
      exact("op-div-total","一人分の 大きさを 小数で 書こう。",per*unit(p),valueHint,rightAnswer(per*unit(p)))
    ]);
  }

  function divideBounds(seed) {
    const b=2+seed%5, whole=1+seed%6, result=whole*1000+100*(1+seed%8);
    const a=result*b, model=divideModel(a,b,1,1,"estimate");
    const labels=[whole+"より 小さい",whole+"と "+(whole+1)+"の 間",(whole+1)+"より 大きい"], at=seed%3;
    return problem(model,[
      choice("op-estimate","商の 大きさの 見当を つけよう。",labels.map((_,i)=>labels[(i+4-at)%3]),at,
        "わる 数に 整数を かけて、もとの 数を はさめるか 見よう。",whole+"と "+(whole+1)+"の 間です。"),
      exact("op-div-total","商を 小数で 書こう。",result,dotHint,rightAnswer(result))
    ]);
  }

  function longDivide(a,b,p,sourceP,mode) {
    const model=divideModel(a,b,p,sourceP,mode);
    const q=model.trace.quotient, r=model.trace.remainder;
    const steps=[];
    for(const column of model.trace.steps){
      const label=noun(0,column.place);
      if(column.place===-1) steps.push(choice("op-div-dot","商の 小数点を どこに 置きますか。",
        ["わられる 数の 点の 一つ 左","わられる 数の 点の ま上","わられる 数の 点の 一つ 右"],1,
        "商でも、一の 位と 十分の一の 位の 間が 小数点です。","わられる 数の 点の ま上に 置くと、位が そろいます。"));
      if(-column.place>sourceP) steps.push(choice("op-append-zero",label+"まで わる ため、何を 下ろしますか。",
        ["0","1","わる 数"],0,"わられる 数の 右はしに 0を つけても 大きさは 同じです。","0を 一つ 下ろしたね。",{column}));
      steps.push(answer("op-quotient-digit",label+"の 商は いくつですか。",column.q,
        "いまの まとまりに "+b+"が 何回 入るかを 考えよう。",label+"の 商は "+column.q+"です。",{column}));
      if((mode==="long"||mode==="two")&&column.q>0&&column.i<model.trace.steps.length-1){
        steps.push(answer("op-column-rest","この 位の まとまりは、何こ 残りましたか。",column.carry,
          "いまの まとまりから、わる 数と この 位の 商を かけた 数を ひこう。",
          "この 位は "+column.carry+"こ 残りました。",{column}));
      }
    }
    steps.push(exact("op-div-total",mode==="remainder"?"商を 十分の一の 位まで 書こう。":"商を 小数で 書こう。",q,
      "求めた 数字を つなぎ、小数点を わられる 数の 点の ま上に そろえよう。","商は "+mill(q)+"です。"));
    if(mode==="remainder") steps.push(exact("op-remainder","もとの 量と 同じ 単位で、余りを 小数で 書こう。",r,
      "もとの 数から、わる 数と 商を かけた 大きさを ひこう。","余りは "+mill(r)+"です。 "+mill(a)+" ＝ "+b+" × "+mill(q)+" ＋ "+mill(r)));
    return problem(model,steps);
  }

  function exactDivide(seed,style) {
    if(style==="small"){
      const b=3+seed%6, q=30+seed*11;
      return longDivide(q*b,b,3,3,"small");
    }
    if(style==="extend"){
      const options=[[4,250],[5,200],[8,125]], [b,u]=options[seed%3];
      const candidate=1+seed*2;
      const n=candidate%b===0?candidate+2:candidate;
      const q=n*u, p=String(mill(q)).split(".")[1]?.length??0;
      return longDivide(n*1000,b,p,0,"extend");
    }
    if(style==="two"){
      const b=12+seed, q=(11+seed*3)*100;
      return longDivide(q*b,b,1,1,"two");
    }
    if(style==="remainder"){
      const b=3+seed%5, q=(6+seed*3)*100, r=(1+seed%4)*10;
      return longDivide(q*b+r,b,1,2,"remainder");
    }
    const b=2+seed%7, q=(13+seed*4)*100;
    return longDivide(q*b,b,1,1,"long");
  }

  function rounded(seed) {
    const b=3+seed%6, a=2000+seed*351+digit(seed,2)*10;
    const model=divideModel(a,b,2,3,"round");
    const q=model.trace.quotient, t=(q%100)/10, base=Math.floor(q/100)*100;
    const result=base+(t>=5?100:0);
    return problem(model,[
      exact("op-round-base","まず、百分の一の 位まで 商を 求めよう。",q,
        "0.01を 単位に して わり、百分の一の 位までを 書こう。","百分の一の 位は "+t+"です。"),
      exact("op-div-total","百分の一の 位を 四捨五入して、十分の一の 位までの 概数を 書こう。",result,
        "百分の一の 位が 5以上なら、十分の一の 位を 1ふやそう。","十分の一の 位までの 概数は "+mill(result,1)+"です。")
    ]);
  }

  function divideStory(seed,solo) {
    const b=2+seed%7, p=seed%2?2:1, q=(13+seed*7)*unit(p), a=q*b;
    const model=divideModel(a,b,p,p,"story");
    model.story=solo ?
      mill(a)+" kgの 土を "+b+"つの 植木ばちに 同じ 重さずつ 入れます。1つ分は 何 kgですか。" :
      mill(a)+" Lの ジュースを "+b+"つの 容器に 同じ 量ずつ 入れます。1つ分は 何 Lですか。";
    const labels=[mill(a)+" ÷ "+b,mill(a)+" × "+b,mill(a)+" − "+b], at=seed%3;
    return problem(model,[
      choice("op-equation","この 場面の 式を えらぼう。",labels.map((_,i)=>labels[(i+3-at)%3]),at,
        "全体を "+b+"つに 同じ 大きさずつ 分けます。","等しく 分けるので、わり算です。"),
      exact("op-div-total","1つ分の 大きさを 小数で 書こう。",q,"小数を、同じ 単位の いくつ分と 考えて わろう。",rightAnswer(q))
    ]);
  }

  const multiply={title:"小数のかけ算",stages:[
    stage("0.1を 単位に して、同じ 組を 集める",mulTopic,seed=>composeGroups(seed,1)),
    stage("0.01を 単位に して、全部の 大きさを 求める",mulTopic,seed=>composeGroups(seed,2)),
    stage("整数を 手がかりに、積の 大きさを 見当づける",mulTopic,chooseBounds),
    stage("一けたを かけて、位ごとに くり上げる",mulTopic,seed=>oneDigit(seed,1)),
    stage("1より 小さい 積に、小数点と 0を 置く",mulTopic,seed=>fromRaw(seed)),
    stage("積の 右はしに ある 0を たしかめる",mulTopic,seed=>fromRaw(seed,true)),
    stage("二けたを かけて、途中の 積の 位置を 決める",mulTopic,seed=>partialProducts(seed,1)),
    stage("0.01の まとまりに、十の 位の 数を かける",mulTopic,seed=>partialProducts(seed,2,seed%2===1)),
    stage("長さの 場面から、かけ算の 式を 作る",mulTopic,seed=>multiplyStory(seed,false)),
    stage("別の 場面で、自分で かけ算を 使う",mulTopic,seed=>multiplyStory(seed,true),true)
  ]};
  const divide={title:"小数のわり算",stages:[
    stage("0.1の まとまりを、一人ずつ 同じ 数に 分ける",divTopic,seed=>wholeUnits(seed,1)),
    stage("かけ算を 手がかりに、商の 大きさを 見当づける",divTopic,divideBounds),
    stage("商の 小数点を そろえて、筆算で わる",divTopic,seed=>exactDivide(seed,"long")),
    stage("1より 小さい 商を 0から 書く",divTopic,seed=>exactDivide(seed,"small")),
    stage("わられる 数に 0を つけ、わり進む",divTopic,seed=>exactDivide(seed,"extend")),
    stage("商を 十分の一まで 求め、余りを 書く",divTopic,seed=>exactDivide(seed,"remainder")),
    stage("商を 一つ 下の 位まで 求めて、四捨五入する",divTopic,rounded),
    stage("二けたの 整数で わる",divTopic,seed=>exactDivide(seed,"two")),
    stage("かさの 場面から、わり算の 式を 作る",divTopic,seed=>divideStory(seed,false)),
    stage("別の 場面で、自分で わり算を 使う",divTopic,seed=>divideStory(seed,true),true)
  ]};
  return {multiply,divide,columnProduct,divisionDigits,unit,place};
})();

if(typeof module!=="undefined") module.exports=GradeFourDecimalOperations;
