"use strict";

const NumberStructureData = (() => {
  const HUNDRED_MILLION = 100_000_000;
  const places = ["一","十","百","千","一万","十万","百万","千万","一億"];
  const fmt = n => new Intl.NumberFormat("ja-JP").format(n);
  const digits = (n,width=String(n).length) => String(n).padStart(width,"0").split("").map(Number);
  const firstDifferentPlace = (a,b) => {
    const width = Math.max(String(a).length,String(b).length);
    const right = digits(b,width);
    const position = digits(a,width).findIndex((digit,i)=>digit!==right[i]);
    return position===-1 ? -1 : width-1-position;
  };
  const compareSymbol = (a,b) => a===b ? "＝" : a>b ? "＞" : "＜";
  const interval = (from,to,count) => (to-from)/count;
  const labelAt = (from,to,count,index) => from+interval(from,to,count)*index;
  const man = n => ({high:Math.floor(n/10_000),low:n%10_000});
  const joinMan = (high,low) => high*10_000+low;
  const section = (title,topics,rows,solo=false) => ({title,topics,rows,solo});
  const number = (prompt,answer,clue,unit="") => ({type:"number",prompt,answer,clue,unit});
  const choice = (prompt,answer,labels,clue) => ({type:"choice",prompt,answer,labels,clue});
  const manipulate = (prompt,model,clue) => ({type:"model",prompt,model,clue});
  const quote = (n,d) => fmt(n)+" ÷ "+d;

  function division(bundles,size,divisor,mode) {
    const total = bundles*size;
    const perPerson = bundles/divisor;
    const answer = perPerson*size;
    const unit = size===10 ? "十" : "百";
    const story = quote(total,divisor);
    const model = {kind:"bundles",bundles,size,divisor,target:bundles};
    const step = number("わり算の 答えを 書こう。",answer,"もとの 大きさは 1たば "+size+"こ。たばの 数を "+size+"倍に もどそう。");
    const steps = {
      move:[
        manipulate("たばを 一人に 一つずつ、順に わたそう。",model,"一人にだけ 集めず、全員に 同じ 回数だけ わたそう。"),
        number("一人分は "+unit+"の たば 何こ分？",perPerson,"一人分の まとまりを 数えよう。","たば"),
        step,
      ],
      convert:[
        number("全部は "+unit+"の たば 何こ分？",bundles,"1たばは "+size+"こ。全部の 中の たばを 数えよう。","たば"),
        number(unit+"の たばを "+divisor+"人で 分けると、一人に 何たば？",perPerson,"たばの 数を 人数で わるよ。","たば"),
        step,
      ],
      check:[
        step,
        number("答えに "+divisor+"を かけると いくつ？",total,"一人分 × 人数で、分ける 前の 数に もどるよ。"),
      ],
      solo:[step],
    }[mode];
    return {key:"div:"+total+":"+divisor,story,steps,aid:model,
      reason:bundles+"たば ÷ "+divisor+"人 ＝ "+perPerson+"たば。"+perPerson+" × "+size+" ＝ "+fmt(answer)+"。"};
  }

  function fraction(d,n,activity,noun) {
    const story = noun+"が 1 m あります。同じ 長さに "+d+"つに 分けます。"+n+"つ分は 何 mですか。";
    const model = {kind:"strip",d,n,target:n};
    const steps = [
      ...(activity ? [manipulate("分けた 部分を 左から "+n+"つ、順に ぬろう。",model,"1 m 全体から、いる 部分だけに 印を つけよう。")] : []),
      number("分母（下の数）を 書こう。",d,"1 mを 何こに 等しく 分けたかを 見よう。"),
      number("分子（上の数）を 書こう。",n,"分子は、同じ 大きさの 部分を 何こ 取ったかだよ。"),
    ];
    return {key:"frac:"+d+":"+n,story,steps,aid:model,fraction:true,
      reason:"1 ÷ "+d+"で、一つ分は "+d+"分の 1 m。"+(n===1?"": "その "+n+"つ分は、"+d+"分の "+n+" m。")};
  }

  function exchange(count,exponent) {
    const unit = places[exponent], next = places[exponent+1];
    const quantity = count*10**exponent;
    const story = unit+"の まとまりが "+count+"こ あります。";
    const model = {kind:"exchange",count,unit,next,target:10};
    return {key:"exchange:"+quantity+":"+exponent,story,aid:model,
      steps:[
        manipulate("左から 10こに 印を つけて、上の 位へ まとめよう。",model,"同じ 位の 10こで、一つ 上の 位の 1こに なるよ。"),
        number("まとまりを 数字で 書こう。",quantity,"交換しても、全部の 数は かわらないよ。"),
      ],
      reason:unit+"の 10こで "+next+"の 1こ。全部で "+fmt(quantity)+"。"};
  }

  function shiftValue(value,step,turns) {
    return step<0 ? value / 10**turns : value * 10**turns;
  }

  function scaleInteger(source,step,guided) {
    const target=Math.abs(step);
    const model={kind:"power-shift",source,step,target};
    const caption=step<0?"10分の1":fmt(10**step)+"倍";
    const clue=step<0?"数字を 一つ 下の 位へ うつそう。":"10倍する ごとに、一つ 上の 位へ うつそう。";
    const answer=shiftValue(source,step,target);
    const steps=guided?[manipulate(fmt(source)+"を "+caption+"に しよう。",model,clue)]:[];
    steps.push(number(fmt(source)+"の "+caption+"は いくつ？",answer,clue));
    return {key:"scale:"+source+":"+step,story:"位を もとに 大きさを 考えよう。",steps,
      reason:fmt(source)+"の "+caption+"は "+fmt(answer)+"。数字は "+(step<0?"下の":"上の")+" 位へ "+target+"つ うつります。"};
  }

  function place(high,low,showTable) {
    const value = joinMan(high,low);
    const story = fmt(high)+"万 と "+fmt(low)+"を あわせた 数を 書きます。";
    const aid = {kind:"place",...man(value)};
    return {key:"place:"+value,story,aid,
      steps:[
        ...(showTable ? [choice("万より 下を 何けた分 取りますか。",4,[3,4,5],"万の 右には 千・百・十・一の 4つの 位が あるよ。")] : []),
        number("数字で 書こう。",value,"万より 下の 4つの 位を 右から そろえ、空いた 位に 0を 書こう。"),
      ],
      reason:low===0 ? fmt(high)+"万の 右は 0000。だから "+fmt(value)+"。" :
        fmt(high)+"万の 右に "+String(low).padStart(4,"0")+"を つなぐと "+fmt(value)+"。"};
  }

  function compare(a,b,withPlace) {
    const position = firstDifferentPlace(a,b);
    const symbol = compareSymbol(a,b);
    const width = Math.max(String(a).length,String(b).length);
    const labels = Array.from({length:width},(_,i)=>places[width-i-1]+"の 位").concat("同じ 数");
    const aid = {kind:"compare",a,b,width};
    const steps = [
      ...(withPlace ? [choice("左から 見て、はじめに 数字が ちがう 位は？",position<0?"同じ 数":places[position]+"の 位",labels,
        "右はしを そろえ、いちばん 大きな 位から 一つずつ くらべよう。")] : []),
      choice("□に 入る しるしは？",symbol,["＜","＝","＞"],"はじめに ちがう 位で 決まるよ。全部 同じなら ＝。"),
    ];
    return {key:"compare:"+Math.min(a,b)+":"+Math.max(a,b),story:fmt(a)+"　□　"+fmt(b),steps,aid,
      reason:position<0 ? "すべての 位の 数字が 同じ。だから ＝。" :
        places[position]+"の 位で はじめて ちがう。だから "+fmt(a)+" "+symbol+" "+fmt(b)+"。"};
  }

  function line(from,to,count,index,walk) {
    const target = labelAt(from,to,count,index);
    const picture = {kind:"line",from,to,count,index};
    return {key:"line:"+[from,to,count,index].join(":"),story:"数直線の ▲を 読みます。",picture,aid:picture,
      steps:[
        number("となり合う 目盛りの 間は いくつ？",interval(from,to,count),"左はしから 右はしまでの 差を、目盛りと 目盛りの 間の 数で わろう。"),
        ...(walk ? [manipulate("左はしから ▲まで、間を 一つずつ なぞろう。",{...picture,kind:"lineWalk",target:index},
          "目盛りの 線を 数えると 1つ 多くなるよ。線と 線の 間を たどろう。")] : []),
        number("▲は いくつ？",target,"左はしの 数に、一目盛り分を ▲までの 回数だけ 足そう。"),
      ],
      reason:fmt(from)+" から、"+fmt(interval(from,to,count))+" ずつ "+index+"つ 進むと "+fmt(target)+"。"};
  }

  const divideTopics = ["b-basic","b-inverse"];
  const fractionTopics = ["tb-f3-frac-meaning","c-unit"];
  const placeTopics = ["s3-large","tb-n3-hundred-million"];
  const lineTopics = ["tb-n3-hundred-million","s3-tick-step","s3-tick-visual"];
  const courses = {
    "large-division":{
      title:"大きい数のわり算,分数とわり算",
      prerequisite:["division","わり算を おさらい"],
      example:"例。120 ÷ 4は、十の たば 12こを 4人で 分けます。3たばで 30。1 mを 4等分 した 一つ分なら、長さは 4分の1 m。",
      stages:[
        section("十の たばを わける",["b-share","b-basic"],[division(6,10,3,"move"),division(8,10,2,"move"),division(9,10,3,"move")]),
        section("百の たばで 考える",divideTopics,[division(28,100,7,"convert"),division(42,100,6,"convert"),division(24,100,8,"convert")]),
        section("かけもどして たしかめる",divideTopics,[division(54,10,9,"check"),division(35,100,5,"check"),division(48,100,6,"check")]),
        section("1 mを 等しく わける",fractionTopics,[fraction(3,1,true,"ひも"),fraction(5,1,true,"紙テープ"),fraction(7,1,true,"リボン")]),
        section("分けた うちの いくつ分",fractionTopics,[fraction(3,2,true,"リボン"),fraction(5,2,true,"布の 帯"),fraction(6,4,true,"紙テープ")]),
        section("自分で たしかめよう",[...divideTopics,...fractionTopics],[
          division(56,10,7,"solo"),division(63,100,9,"solo"),division(32,100,4,"check"),
          fraction(8,1,false,"紙テープ"),fraction(7,3,false,"ロープ"),fraction(9,5,false,"ひも"),
        ],true),
      ],
    },
    "large-number":{
      title:"大きい数のしくみ",
      prerequisite:["place4","千までの 位を おさらい"],
      example:"例。左に 54万、右に 8を 書く ときは、右を 0008 として 4けた分 取ります。つなぐと 540,008。",
      stages:[
        section("10こで 上の 位へ",placeTopics,[exchange(10,3),exchange(12,4),exchange(10,7)]),
        section("万の 右を 4けた 取る",placeTopics,[place(16,2587,true),place(204,6103,true),place(3401,1728,true)]),
        section("空いた 位に 0を 書く",placeTopics,[place(73,6,true),place(208,94,true),place(940,0,true)]),
        section("ちがう 位で くらべる",placeTopics,[compare(3_210_505,3_201_550,true),compare(4_038_000,4_038_000,true),compare(99_990_000,HUNDRED_MILLION,true)]),
        section("目盛りと 目盛りの 間を たどる",lineTopics,[line(96_000,104_000,8,5,true),line(23_000_000,27_000_000,8,3,true),line(92_000_000,HUNDRED_MILLION,8,6,true)]),
        section("自分で たしかめよう",[...placeTopics,...lineTopics.slice(1)],[
          place(5020,81,false),place(76,204,false),place(6009,0,false),
          compare(75_030_000,75_300_000,false),compare(9_875_004,9_875_004,false),line(97_000_000,HUNDRED_MILLION,6,5,false),
        ],true),
        section("位を うつして 数を かえる",["s3-times10","s3-large"],[
          scaleInteger(24,1,true),scaleInteger(305,2,true),scaleInteger(42,3,true),scaleInteger(1300,-1,true),
        ]),
        section("10倍・100倍・1000倍と 10分の1を たしかめる",["s3-times10","s3-large"],[
          scaleInteger(61,1,false),scaleInteger(207,2,false),scaleInteger(52,3,false),scaleInteger(4080,-1,false),
        ],true),
      ],
    },
  };

  function parseNumber(text,unit="") {
    const value = text.normalize("NFKC").replace(/\s/g,"");
    const plain = unit && value.endsWith(unit) ? value.slice(0,-unit.length) : value;
    if (!/^(?:[0-9]+|[0-9]{1,3}(?:,[0-9]{3})+)$/.test(plain)) return null;
    const parsed = Number(plain.replace(/,/g,""));
    return Number.isSafeInteger(parsed) ? parsed : null;
  }
  return {shiftValue,courses,fmt,places,digits,firstDifferentPlace,compareSymbol,interval,labelAt,man,joinMan,parseNumber,number,choice,manipulate,section};
})();
if (typeof module==="object") module.exports = NumberStructureData;
