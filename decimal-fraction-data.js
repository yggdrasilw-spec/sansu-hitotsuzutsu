"use strict";

const DecimalFractionData=(()=>{
  const {section,number,choice,manipulate}=typeof module==="object" ?
    require("./number-structure-data.js") : NumberStructureData;
  const {showTenths}=typeof module==="object" ? require("./review-decimal-data.js") : ReviewDecimalData;
  const add=["s3-dec-add","s3-dec-unit"], sub=["s3-dec-sub","s3-dec-unit"];
  const allOps=["s3-dec-add","s3-dec-sub","s3-dec-unit"];
  const fraction=["c-unit","tb-f3-frac-meaning"];
  const compare=["tb-f3-frac-comparable","c-unit"];
  const readFraction=(n,d)=>d+"分の "+n;
  const answer=(n,d,unit="")=>({...number("等分した 数を 分母に して、分数を 書こう。",n+"/"+d,
    "分母は 1を 等分した 数。分子は その うちの いくつ分かだよ。",unit),format:"fraction"});

  function decimal(a,b,op,mode) {
    const plus=op==="＋";
    const result=plus?a+b:a-b;
    const integers=Math.floor(a/10), tenths=a%10, rhs=b%10, sum=tenths+rhs;
    const carry=sum>=10, borrow=tenths<rhs;
    const operand=n=>n%10===0?String(n/10):showTenths(n);
    const expression=operand(a)+" "+op+" "+operand(b);
    const whole=plus?integers+Math.floor(b/10):integers-Math.floor(b/10);
    const unit=mode==="story"?"L":"";
    const decimalBoard={kind:"decimalColumns",a,b,op};
    const q={...number("答えを 小数で 書こう。",result,plus?
      "小数点を そろえ、1どうし、0.1どうしを たそう。0.1が 10こで 1だよ。":
      "小数点を そろえ、同じ 位どうしを ひこう。足りなければ 1を 0.1の 10こに 分けよう。",unit),format:"tenths"};
    const steps = {
      align:[b%10===0 ? choice("下の 数の 1の 位を、上の 数の どの 位に そろえますか。","1の 位",
        ["0.1の 位","1の 位","小数点"],"整数の 小数点は、一の 位の すぐ 右。1どうしを たてに そろえよう。") :
        choice("上の 数の 0.1の 位の 数字は？",tenths,[...new Set([1,2,3,tenths])].reverse().slice(0,3),
        "小数点の すぐ 右が 0.1の 位。二つの 小数点を たてに そろえよう。"),q],
      carry:[manipulate("0.1を 10こ えらび、1の まとまりに かえよう。",{kind:"decimalTrade",whole,count:sum,target:10},
        "0.1を 10こ まとめると 1。のこった 0.1も 見よう。"),q],
      remove:[manipulate("0.1を "+rhs+"こ、左から 取りのぞこう。",{kind:"decimalRemove",whole,count:tenths,target:rhs},
        "0.1どうしを ひくよ。のこった 0.1を 数えよう。"),q],
      borrow:[manipulate("1の まとまりを 一つ、0.1に 分けよう。",{kind:"decimalBorrow",whole:integers,count:tenths,target:1},
        "1を 0.1の 10こに 分けると、ぜんぶの 大きさは 同じ まま。"),
        manipulate("増えた 0.1から、"+rhs+"こ 取りのぞこう。",{kind:"decimalRemove",whole:whole-1,count:tenths+10,target:rhs},
          "分けた 0.1が 加わったよ。そこから 取りのぞこう。"),q],
      story:[choice("たし算と ひき算の どちら？",op,["＋","−"],"あわせる なら たし算。使って のこった 量なら ひき算。"),q],
      solo:[q],
    }[mode];
    const story=mode==="story" ? plus ?
      "水が "+showTenths(a)+" Lと "+showTenths(b)+" L あります。あわせると 何 L？" :
      "水が "+showTenths(a)+" L あり、"+showTenths(b)+" L 使いました。のこりは 何 L？" : expression;
    const trade=plus&&carry?"0.1の 10こを 1に かえられるよ。":!plus&&borrow?"1を 0.1の 10こに 分けたよ。":"";
    return {key:"decimal:"+a+":"+op+":"+b,story,steps,aid:decimalBoard,
      picture:mode==="align"?{...decimalBoard,kind:"decimalAlignment"}:undefined,
      example:plus?null:"べつの 例。2.3 − 0.7では、1を 0.1の 10こに 分ける。0.1の 13こから 7こを 取ると 0.6。答えは 1.6。",
      reason:expression+" ＝ "+showTenths(result)+(unit?" L":"")+"。"+trade};
  }

  function partition(d,reverse,guided=true) {
    const p={kind:"fractionPartition",d,reverse};
    return {key:"partition:"+d,story:"同じ 長さの テープを くらべます。",picture:p,aid:{...p,kind:"fractionPartitionAid"},
      steps:[choice("同じ 長さに 分けて あるのは どちら？",reverse?"下":"上",["上","下"],
        "線と 線の 間を 一つずつ くらべよう。どの 部分も 同じ 長さなら 等分だよ。"),
        ...(guided ? [manipulate("こんどは 自分で、2ますごとに 切る ところを 左から えらぼう。",
          {kind:"fractionCut",d,target:d-1},"左から 2ますの ところに 1本目の 線を 入れよう。")] : [])],
      reason:(reverse?"下":"上")+"の 帯は、どの 部分も 同じ 長さ。2ますごとに しるすと "+d+"等分できます。"};
  }

  function piece(n,d,mode) {
    const isAxis=mode==="walk"||mode==="axis";
    const draw=mode==="mark";
    const picture=isAxis?{kind:"fractionAxis",from:0,to:1,index:n,count:d}:undefined;
    const model=isAxis?{...picture,kind:"fractionWalk",target:n}:{kind:"fractionPieces",d,n,target:n};
    const story=isAxis?"0から 1までを "+d+"等分した 数直線です。▲を 読みます。":
      "1 mの リボンを "+d+"等分 しました。その "+n+"つ分は 何 m？";
    const steps=[
      ...(draw?[manipulate("左から "+n+"つ分に 印を つけよう。",model,"1 m 全体の わくを そのまま にして、いる 部分だけ 数えよう。")]:[]),
      ...(mode==="walk"?[manipulate("0から ▲まで、間を 一つずつ たどろう。",model,"目盛りの 線より、線と 線の 間を 数えよう。")]:[]),
      answer(n,d,isAxis?"":"m"),
    ];
    return {key:"piece:"+n+":"+d,story,steps,picture,aid:model,
      reason:d+"つに 分けた うちの "+n+"つ分なので、"+readFraction(n,d)+(isAxis?"":" m")+"。"};
  }

  function order(n,d,k,e) {
    const same=d===e;
    const label=same?"分母は 同じ。分けた 一つ分は 同じ 大きさなので、分子を くらべよう。":
      "もとの 1 mは 同じ。一つ分は、細かく 分ける ほうが みじかいよ。";
    const left=readFraction(n,d),right=readFraction(k,e);
    const a=n*e,b=k*d;
    const symbol=a>b?"＞":a<b?"＜":"＝";
    return {key:"compare:"+[[n,d].join("/"),[k,e].join("/")].sort().join(":"),story:left+" m　□　"+right+" m",
      steps:[choice("□に 入る しるしは？",symbol,["＜","＝","＞"],label)],
      aid:{kind:"fractionPair",items:[{n,d},{n:k,d:e}]},
      reason:left+" m "+symbol+" "+right+" m。"+label};
  }

  function fractionSum(a,b,d,plus,guided) {
    const result=plus?a+b:a-b;
    const op=plus?"＋":"−";
    const expression=readFraction(a,d)+" "+op+" "+readFraction(b,d);
    const model={kind:plus?"fractionPlus":"fractionMinus",a,d,target:b};
    const clue="同じ 大きさの 一つ分を 数えるので、分母は "+d+"の ままです。";
    const steps=guided?[
      manipulate(plus?"色のついた 所に、右へ "+b+"つ分を 足そう。":"色のついた 所から、右はしから "+b+"つ分を 取ろう。",model,clue),
    ]:[];
    steps.push({...number("答えを 分数で 書こう。",result+"/"+d,clue),format:"fraction"});
    return {key:"fraction-sum:"+[a,b,d,plus].join(":"),story:expression,steps,aid:model,
      reason:expression+" ＝ "+readFraction(result,d)+"。同じ 大きさの "+readFraction(1,d)+"を "+result+"つ分。"};
  }

  const courses={
    "decimal-add-sub":{
      title:"小数のたし算・ひき算",trackSolo:true,prerequisite:["decimal-meaning","0.1の まとまりを おさらい"],
      example:"例。1.6 ＋ 0.6は 0.1を 6こずつ たす。12この うち 10こが 1に かわり、答えは 2.2。",
      stages:[
        section("小数点を そろえて たす",add,[decimal(34,3,"＋","align"),decimal(21,50,"＋","align"),decimal(62,26,"＋","align")]),
        section("0.1を 10こで 1に かえる",add,[decimal(27,15,"＋","carry"),decimal(36,4,"＋","carry"),decimal(48,37,"＋","carry")]),
        section("同じ 位どうしを ひく",sub,[decimal(57,3,"−","remove"),decimal(46,25,"−","remove"),decimal(74,32,"−","remove")]),
        section("1を 0.1の 10こに 分ける",sub,[decimal(33,8,"−","borrow"),decimal(52,26,"−","borrow"),decimal(70,45,"−","borrow")]),
        section("場面から 式を えらぶ",allOps,[decimal(26,17,"＋","story"),decimal(44,18,"−","story"),decimal(64,6,"＋","story")]),
        section("自分で たしかめよう",allOps,[
          decimal(29,43,"＋","solo"),decimal(50,27,"−","solo"),decimal(35,8,"＋","solo"),
          decimal(89,64,"−","solo"),decimal(17,23,"＋","solo"),decimal(61,61,"−","solo"),
        ],true),
      ],
    },
    "fraction-three":{
      title:"分数とは",trackSolo:true,prerequisite:["fraction","同じ 大きさに 分ける ところを おさらい"],
      example:"例。1 mを 4等分した 一つ分は 4分の1 m。二つ分を 取ると 4分の2 m。",
      stages:[
        section("同じ 長さに 分けた 帯を さがす",fraction,[partition(3,false),partition(4,true),partition(5,false)]),
        section("一つ分・いくつ分を 分数に する",fraction,[piece(1,3,"mark"),piece(2,5,"mark"),piece(4,7,"mark")]),
        section("数直線で 分数を 読む",fraction,[piece(2,3,"walk"),piece(3,5,"walk"),piece(5,8,"walk")]),
        section("分母が ちがう 一つ分を くらべる",compare,[order(1,2,1,4),order(1,6,1,3),order(1,5,1,7)]),
        section("分母が 同じ 分数を くらべる",compare,[order(2,7,5,7),order(5,6,3,6),order(3,8,3,8)]),
        section("自分で たしかめよう",[...fraction,"tb-f3-frac-comparable"],[
          piece(3,4,"solo"),piece(4,9,"axis"),piece(6,6,"axis"),
          order(1,3,1,8),order(7,9,2,9),partition(6,true,false),
        ],true),
        section("同じ 大きさの 分数を たしたり ひいたり する",["c-same","c-unit"],[
          fractionSum(2,1,5,true,true),fractionSum(3,2,7,true,true),
          fractionSum(5,2,6,false,true),fractionSum(6,4,9,false,true),
        ]),
        section("同じ 分母の 分数の 計算を たしかめる",["c-same","c-unit"],[
          fractionSum(1,2,4,true,false),fractionSum(4,2,8,true,false),
          fractionSum(4,3,7,false,false),fractionSum(7,2,9,false,false),
        ],true),
      ],
    },
  };
  function parseFraction(text,unit="") {
    const value=text.normalize("NFKC").replace(/\s/g,"");
    const raw=unit&&value.endsWith(unit)?value.slice(0,-unit.length):value;
    const slash=/^(\d+)\/(\d+)$/.exec(raw);
    const spoken=/^(\d+)分の(\d+)$/.exec(raw);
    if(!slash&&!spoken)return null;
    const [n,d]=(slash?[slash[1],slash[2]]:[spoken[2],spoken[1]]).map(Number);
    return Number.isSafeInteger(n)&&Number.isSafeInteger(d)&&d>0?n+"/"+d:null;
  }
  return {courses,parseFraction};
})();
if(typeof module==="object")module.exports=DecimalFractionData;
