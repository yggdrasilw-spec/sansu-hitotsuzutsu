"use strict";

const ReviewDecimalData = (() => {
  const {section,number,choice,manipulate} = typeof module==="object" ?
    require("./number-structure-data.js") : NumberStructureData;
  const divisionTopics=["b-basic","b-inverse"];
  const timeTopics=["s3-elapsed"];
  const shapeTopics=["tb-g3-circle-elements","s3-large"];
  const graphTopics=["tb-d3-bar-read","tb-d3-bar"];
  const decimalTopics=["s3-dec-unit","tb-f3-dec-meaning"];
  const fractionTopics=["s3-dec-unit","tb-f3-dec-frac-tenth"];
  const showTenths=n=>Math.floor(n/10)+"."+n%10;
  const amount=(prompt,n,clue,unit="")=>({...number(prompt,n,clue,unit),format:"tenths"});
  const practice={
    div:["division/3","図から わり算へ"],
    time:["time-calc/3","時を またぐ 時間"],
    circle:["circle/3","半径と 直径"],
    place:["large-number/3","空いた 位に 0を 書く"],
    graph:["bar-table/3","ぼうグラフの 目盛り"],
  };

  function division(total,d,model) {
    const q=total/d;
    const visual={kind:"timesWalk",a:"一組分",b:"全部",base:d,factor:q,target:q,unit:"まい"};
    return {key:"review-div:"+total+":"+d,story:"色紙が "+total+"まい あります。"+d+"まいずつの 組に すると、何組 できますか。",
      steps:[
        ...(model?[manipulate("一組分と 同じ 大きさを、左から 一つずつ しるそう。",visual,"全部の 中に、一組分が いくつ あるか 数えよう。")]:[]),
        ...(model?[choice("何組かを 求める 式は？",total+" ÷ "+d,[total+" − "+d,total+" ÷ "+d,d+" ÷ "+total],"全部を 一組分の 数で わろう。")]:[]),
        number("何組かを 書こう。",q,"もとの 数を、1組の 数で わろう。","組"),
      ],aid:visual,reason:total+" ÷ "+d+" ＝ "+q+"組。"+d+" × "+q+" ＝ "+total+"で たしかめられるよ。",practice:practice.div};
  }

  function time(h,m,k,n,model) {
    const duration=60*(k-h)+n-m;
    const parts=[60-m,n];
    const visual={kind:"clockHops",labels:[h+"時"+m+"分",k+"時",k+"時"+n+"分"],parts,target:2};
    return {key:"review-time:"+[h,m,k,n].join(":"),story:h+"時"+m+"分に 始まり、"+k+"時"+n+"分に おわりました。",
      steps:[
        ...(model?[manipulate("時の さかいを 通る 道を、左から たどろう。",visual,"まず 次の「時」まで、つぎに おわりの 時こくまでを 見よう。")]:[]),
        number("ぜんぶで 何分 かかった？",duration,"時の さかいで 分けた 二つの 時間を たそう。","分"),
      ],aid:visual,reason:parts[0]+"分と "+parts[1]+"分で、"+duration+"分。",practice:practice.time,example:"べつの 例。9時55分から 10時8分までは、10時までの 5分と、その あとの 8分を たして 13分です。"};
  }

  function circle(radius,ask,model) {
    const diam=radius*2;
    const visual={kind:"circleReview",highlight:ask};
    const length=ask==="radius"?radius:diam, known=ask==="radius"?diam:radius;
    const unknown=ask==="radius"?"半径":"直径", clue="中心から 円の ふちまでは 半径。直径は、その 二つ分だよ。";
    const given=ask==="radius"?"直径":"半径";
    return {key:"review-circle:"+radius+":"+ask,story:given+"が "+known+" cmの 円を かきました。",
      steps:[
        ...(model?[choice(unknown+"を 求める 式は どれ？",known+(ask==="radius"?" ÷ 2":" × 2"),
          [known+" ÷ 2",known+" × 2",known+" ＋ 2"],clue)]:[]),
        number(unknown+"は 何 cm？",length,clue,"cm"),
      ],aid:visual,reason:"半径は "+radius+" cm、直径は "+diam+" cm。",practice:practice.circle,example:"べつの 例。中心から 円の ふちまでが 4 cmなら、同じ 長さの 二つ分で 直径は 8 cmです。"};
  }

  function place(high,low) {
    const n=high*10000+low;
    return {key:"review-place:"+n,story:high+"万と "+low+"を あわせた 数を 書きます。",
      steps:[number("数字で 書こう。",n,"万の 右に 千・百・十・一の 4けたを 取ろう。")],
      aid:{kind:"place",high,low},reason:high+"万と "+low+"を あわせると、"+n.toLocaleString("ja-JP")+"。",practice:practice.place,example:"べつの 例。32万と 5は、万の 右に 0005を つないで 320,005です。"};
  }

  function graph(values,scale,first,second,model) {
    const names=["赤","青","白"], delta=Math.abs(values[first]-values[second]);
    const picture={kind:"bars",title:"ちょうちんの 数",names,unit:"こ",values,scale,maxTicks:Math.max(...values)/scale};
    return {key:"review-graph:"+[...values,scale,first,second].join(":"),story:"ちょうちんを 色ごとに 数えました。",picture,
      steps:[
        ...(model?[number("目盛り 1つ分は いくつ？",scale,"軸の 0から 上の 数までを、同じ 大きさの 間に 分けよう。","こ")]:[]),
        number(names[first]+"と "+names[second]+"の ちがいは いくつ？",delta,"二つの 棒の 高さを、同じ 軸で それぞれ 読もう。","こ"),
      ],aid:{...picture,kind:"barAid"},reason:names[first]+"は "+values[first]+"こ、"+names[second]+"は "+values[second]+"こ。ちがいは "+delta+"こ。",practice:practice.graph,example:"べつの 例。目盛り 1つ分が 4こ。棒が 3つ目と 5つ目まで のびていれば、差は 2つ分で 8こです。"};
  }

  function strips(n,unit,mode) {
    const whole=Math.floor(n/10);
    const visual={kind:"decimalStrip",unit,units:Math.max(1,Math.ceil(n/10)),target:n};
    const reading=mode==="mark" ? "1 "+unit+"を 10等分します。その うち "+n+"つ分は 何 "+unit+"？" :
      "1 "+unit+"が "+whole+"つと、0.1 "+unit+"が "+n%10+"つ あります。";
    const steps=[
      ...(mode==="mark" ? [manipulate("左から "+n+"つ分に 印を つけよう。",visual,"1 "+unit+"の 中の 等しい 10こを 見よう。")] : []),
      ...(mode==="whole" ? [number("ぜんぶで 0.1 "+unit+"が 何こ分？",n,"1 "+unit+"には 0.1 "+unit+"が 10こ あるよ。","こ")] : []),
      amount("小数で 書こう。",n,"0.1 "+unit+"を 10こ 集めると 1 "+unit+"。1と 0.1を 分けて 考えよう。",unit),
    ];
    return {key:"strips:"+n+":"+unit,story:reading,steps,aid:visual,
      reason:"0.1 "+unit+"が "+n+"こ分で "+showTenths(n)+" "+unit+"。"};
  }

  function tenths(n,toDecimal) {
    const story=toDecimal ? "1 mを 10等分して、その "+n+"つ分を 取りました。" :
      showTenths(n)+" mは、10分の いくつ mですか。";
    return {key:"tenth:"+n,story,aid:{kind:"decimalStrip",unit:"m",units:1,target:n},
      steps:[toDecimal?amount("小数で 書こう。",n,"10分の1 mは 0.1 m。取った 部分を 数えよう。","m"):
        number("分子（上の数）を 書こう。",n,"0.1 mが 何こ分かを 考えよう。分母は 10。")],
      reason:"10分の "+n+" mと "+showTenths(n)+" mは 同じ 長さ。"};
  }

  function decimalLine(from,count,index,walk) {
    const picture={kind:"decimalLine",from,to:from+count,count,index};
    const n=from+index;
    return {key:"decimal-line:"+[from,count,index].join(":"),story:"数直線の ▲が さす 数を 読みます。",picture,aid:picture,
      steps:[
        ...(walk?[manipulate("左はしから ▲まで、間を 一つずつ なぞろう。",{...picture,kind:"decimalWalk",target:index},
          "一目盛りで 0.1 進むよ。整数を またいでも、同じ 大きさで 進もう。")]:[]),
        amount("▲の 数を 小数で 書こう。",n,"左はしの 数から、▲までの 間を 0.1ずつ 進もう。"),
      ],reason:showTenths(from)+"から 0.1ずつ "+index+"つ 進むと "+showTenths(n)+"。"};
  }

  function samePoint(n,guided,reverse=false) {
    const picture={kind:"decimalLine",from:0,to:10,count:10,index:n};
    const clue="0から 1を 10等分。▲までの 間が いくつ分か 数えよう。";
    const decimal=amount("▲の 数を 小数で 書こう。",n,clue);
    const fraction={...number("同じ ▲の 数を 分母が 10の 分数で 書こう。",n+"/10",clue),format:"fraction"};
    const order=reverse?[fraction,decimal]:[decimal,fraction];
    const steps=guided?[manipulate("0から ▲までの 間を たどろう。",{...picture,kind:"decimalWalk",target:n},clue),...order]:order;
    return {key:"same-point:"+n,story:"同じ ▲の 点を、小数と 分数で 表そう。",picture,aid:picture,steps,
      reason:showTenths(n)+"と 10分の"+n+"は 同じ 点。10等分した 一つ分は 0.1で、10分の1です。"};
  }

  function capacity(n,toLiter) {
    const story=toLiter ? n+" dLの 水は 何 Lですか。" : showTenths(n)+" Lの 水は 何 dLですか。";
    return {key:"capacity:"+n,story,aid:{kind:"decimalStrip",unit:"L",units:Math.ceil(n/10),target:n},
      steps:[toLiter?amount("Lで 書こう。",n,"1 dLは 0.1 L。10 dLで 1 L。","L"):
        number("dLで 書こう。",n,"0.1 Lは 1 dL。0.1 Lが 何こ あるかな。","dL")],
      reason:n+" dLと "+showTenths(n)+" Lは 同じ かさ。"};
  }

  const courses={
    "review-three":{
      title:"まとめ",prerequisite:["grade/3","3年生の もくじ"],
      example:"べつの 例。20まいを 4まいずつに まとめると 5組。4 × 5 ＝ 20で たしかめられるよ。",
      stages:[
        section("まとまりと 式を たしかめる",divisionTopics,[division(24,4,true),division(35,7,true),division(18,3,true)]),
        section("時の さかいを またぐ",timeTopics,[time(8,47,9,12,true),time(10,51,11,17,true),time(13,42,14,7,true)]),
        section("円と 大きい数を たしかめる",shapeTopics,[circle(6,"diameter",true),circle(7,"radius",true),place(64,9)]),
        section("グラフで 数を くらべる",graphTopics,[graph([8,16,12],4,2,0,true),graph([6,0,15],3,2,1,true),graph([25,25,15],5,0,1,true)]),
        section("自分で たしかめよう",[...divisionTopics,...timeTopics,...shapeTopics,...graphTopics],[
          division(32,4,false),time(11,57,12,14,false),circle(9,"radius",false),place(73,47),
          graph([10,20,30],5,1,0,false),division(54,6,false),time(7,54,8,21,false),circle(8,"diameter",false),
        ],true),
      ],
    },
    "decimal-meaning":{
      title:"小数の意味と表し方",prerequisite:["large-division","等しく わける ところを おさらい"],
      example:"べつの 例。1 cmを 10等分した 一つ分は 0.1 cm。0.1 cmを 2つ 集めると 0.2 cm。",
      stages:[
        section("1を 10等分 した 一つ分",decimalTopics,[strips(1,"L","mark"),strips(4,"cm","mark"),strips(6,"m","mark")]),
        section("1と 0.1の まとまりを つなぐ",decimalTopics,[strips(13,"cm","whole"),strips(20,"L","whole"),strips(26,"m","whole")]),
        section("10分の いくつと 小数",fractionTopics,[tenths(3,true),tenths(7,false),tenths(9,true)]),
        section("小数の 数直線を なぞる",decimalTopics,[decimalLine(6,8,3,true),decimalLine(9,8,5,true),decimalLine(17,8,5,true)]),
        section("dLと Lで 同じ かさを 表す",decimalTopics,[capacity(7,true),capacity(16,false),capacity(23,true)]),
        section("自分で たしかめよう",[...fractionTopics,"tb-f3-dec-meaning"],[
          strips(0,"cm","solo"),strips(18,"cm","solo"),tenths(5,false),decimalLine(16,8,5,false),capacity(12,true),capacity(24,false),
        ],true),
        section("0.1と 10分の1を 同じ 数直線で たしかめる",fractionTopics,[samePoint(1,true),samePoint(4,true)]),
        section("同じ 点を 小数と 分数で 自分で 表す",fractionTopics,[samePoint(7,false,true),samePoint(2,false)],true),
      ],
    },
  };

  function parseTenths(text,unit="") {
    const value = text.normalize("NFKC").replace(/\s/g,"");
    const plain = unit && value.endsWith(unit) ? value.slice(0,-unit.length) : value;
    const match = /^(\d+)(?:\.(\d)0*)?$/.exec(plain);
    if (!match) return null;
    const result=Number(match[1])*10+Number(match[2]||"0");
    return Number.isSafeInteger(result)?result:null;
  }
  return {courses,showTenths,parseTenths};
})();
if(typeof module==="object")module.exports=ReviewDecimalData;
