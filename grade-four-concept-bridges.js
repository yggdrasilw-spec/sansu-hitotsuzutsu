"use strict";

const GradeFourConceptBridges=(()=>{
  const answer=(kind,prompt,value,clue,why)=>({kind,prompt,answer:value,clue,why});
  function choice(kind,prompt,options,correct,seed,clue,why){
    const offset=seed%options.length;
    const ordered=options.slice(offset).concat(options.slice(0,offset));
    return {...answer(kind,prompt,ordered.indexOf(correct),clue,why),options:ordered};
  }
  function move(kind,prompt,value,min,max,initial,label,unit,clue,why){
    return {...answer(kind,prompt,value,clue,why),range:{min,max,initial,label,unit,show:true}};
  }

  function rectangle(seed){
    const width=3+seed%5, before=2+Math.floor(seed/5)%2, after=before+1+Math.floor(seed/2)%3;
    const rule="1行の マスの 数 × 行の 数";
    const reason="どの 行にも 同じ 数の マスが ならぶから";
    return {model:{kind:"g4bridge-grid",width,before,after},steps:[
      move("bridge-rows","右の 長方形を "+after+"行に しよう。",after,1,7,before,"右の 長方形の 行","行",
        "右の 長方形で、横一列を 1行として 数えよう。","左と 右は 行の 数が ちがいます。"),
      choice("bridge-rule","左右の どちらにも 使える 面積の 式は？",
        [rule,"1行の マスの 数 ＋ 行の 数","行の 数 × 行の 数"],rule,seed,
        "1行分が、行の 数だけ あります。","1行分を 行の 数だけ 集めるので、かけ算です。"),
      choice("bridge-evidence","行の 数が 変わっても、同じ 式を 使える 理由は？",
        [reason,"行が ふえると 1行の 数も ふえるから","どの 長方形も 行の 数が 同じだから"],reason,seed+1,
        "左右それぞれで、一番上の 行と 次の 行を くらべよう。","1行分の マスの 数が そろっているので、同じ 求め方が 使えます。"),
      answer("bridge-area","右の 長方形の 面積は 何 cm²？",width*after,
        "1マスは 1 cm²。1行分の マスの 数と 行の 数を たしかめよう。",width+" × "+after+" ＝ "+width*after+" cm²。"),
    ]};
  }

  function symbols(seed){
    const circle=3+seed,triangle=6+seed*2, circleCount=2+seed%2;
    const names=Array(circleCount).fill("○").concat("△");
    const expression=names.join(" ＋ ");
    const swapped=Array(circleCount).fill("△").concat("○").join(" ＋ ");
    const total=circle*circleCount+triangle;
    return {model:{kind:"g4bridge-symbols",circle,triangle,names},steps:[
      move("bridge-circle-count","○の ふくろを 数えて、数を 合わせよう。",circleCount,0,4,0,"○の ふくろ","こ",
        "ふくろの 上に 書いてある しるしを、一つずつ 見よう。","○が "+circleCount+"こ あります。"),
      choice("bridge-symbol-expression","ふくろに 入った タイルの ぜんぶを 式に 表そう。",
        [expression,swapped,"○ ＋ △"],expression,seed,
        "ふくろ 一つにつき、書いてある しるしを 一つ 使おう。","ふくろの 順に しるしを たします。"),
      answer("bridge-symbol-value","タイルは ぜんぶで 何まい？",total,
        "○は どれも 同じ 数。△は △の 数に 置きかえよう。",
        names.map(name=>name==="○"?circle:triangle).join(" ＋ ")+" ＝ "+total+"まい。"),
    ]};
  }

  function assemble(seed,solo=false){
    const n=seed+(solo?12:0);
    const variants=[
      {labels:["赤い タイル","青い タイル"],unit:"まい",op:"＋",question:"赤と 青を 合わせた 数",apply:(a,b)=>a+b},
      {labels:["はじめの カード","わたした カード"],unit:"まい",op:"−",question:"わたした あとに のこる 数",apply:(a,b)=>a-b},
      {labels:["1ふくろの 木の実","ふくろの 数"],unit:"こ",op:"×",question:"木の実の 全部の 数",apply:(a,b)=>a*b},
    ];
    const {labels,unit,op,question,apply}=variants[n%variants.length];
    const values=[8+n,2+n%6];
    const marks=n%2?["△","□"]:["□","△"];
    const expression=[marks[0],op,marks[1]];
    const bank=["□","△","＋","−","×"];
    const steps=expression.map((token,i)=>choice("assembly-"+i,
      i===1?"二つの 量を つなぐ 記号は？":(i===0?labels[0]:labels[1])+"を 表す しるしは？",
      bank,token,n+i,i===1?"何を もとめるかを 読み、量を 合わせるか、分けるか、何つ分か 考えよう。":
        "文と 図で、その 量に ついた しるしを 見よう。",token+"を 置きます。"));
    steps.push(...marks.map((mark,i)=>answer("replace-"+i,mark+"を 数に 置きかえよう。",values[i],
      labels[i]+"の 数を 見よう。",mark+"に "+values[i]+"を 入れました。")));
    const result=apply(...values);
    steps.push(answer("expression-value",question+"は いくつ？",result,
      "しるしに 入れた 数を、作った 式の 記号で 計算しよう。",values.join(" "+op+" ")+" ＝ "+result+" "+unit+"。"));
    return {model:{kind:"g4bridge-assemble",marks,labels,values,question,solo},steps};
  }

  function check(seed){
    const quotient=23+seed*3,group=3+seed%5,total=quotient*group;
    const estimate=Math.round(quotient/10)*10;
    const proposed=quotient+(seed%3===0?0:seed%3===1?-1:1);
    const recovered=proposed*group;
    const inverse=proposed+" × "+group;
    const decision=recovered===total?"このままで よい":"答えを 直す";
    return {model:{kind:"g4bridge-check",quotient,group,total,proposed,estimate},steps:[
      choice("bridge-estimate","1ふくろ分の およその 数は どれ？",
        [estimate+"まいくらい",estimate+20+"まいくらい",estimate*10+"まいくらい"],estimate+"まいくらい",seed,
        "ふくろの 数 × およその 数で、全部の 数に 近くなるか 見よう。",
        group+" × "+estimate+" ＝ "+group*estimate+"。全部の "+total+"まいに 近い 数です。"),
      choice("bridge-inverse","もとの 全部の 数に もどるか、どの 式で たしかめる？",
        [inverse,proposed+" ＋ "+group,proposed+" ÷ "+group],inverse,seed+1,
        "「1ふくろ分」の 数が、ふくろの 数だけ あります。",inverse+"で、ぜんぶの 数を もとめます。"),
      answer("bridge-recovered","この 答えの とおりに 分けると、全部で 何まい？",recovered,
        "1ふくろ "+proposed+"まいの ふくろを "+group+"こ 集めよう。",inverse+" ＝ "+recovered+"まいです。"),
      choice("bridge-revise","もとの "+total+"まいと くらべます。この 答えは どうする？",
        ["このままで よい","答えを 直す"],decision,seed,
        "たしかめた 全部の 数と、もとの 全部の 数を くらべよう。",
        "たしかめた 数は "+recovered+"まい。もとの 数は "+total+"まいです。"),
      answer("bridge-quotient","さいごに、正しい 1ふくろ分の 数を 書こう。",quotient,
        "全部の "+total+"まいを "+group+"ふくろに 同じ 数ずつ 分けよう。",total+" ÷ "+group+" ＝ "+quotient+"まい。"),
    ]};
  }

  const stage=(title,topics,build,solo=false)=>({title,topics,build,solo});
  return {
    title:"式の 理由と 答えの たしかめ",
    stages:[
      stage("長方形を 変えても 使える 面積の 式",["tb-x4-formula-generalize","tb-x-all-communicate"],rectangle),
      stage("○と △を 使って 数の 関係を 式にする",["tb-x4-symbol-expression"],symbols),
      stage("見積もりと かけ算で わり算の 答えを たしかめる",["tb-m-reasonableness","tb-x-all-reflect"],check),
      stage("□と △を 並べ、式に 数を 入れる",["tb-x4-symbol-expression"],assemble),
      stage("別の 場面で 式を 作り、数を 入れて 答える",["tb-x4-symbol-expression"],n=>assemble(n,true),true),
    ],
  };
})();

if(typeof module==="object" && module.exports) module.exports=GradeFourConceptBridges;
