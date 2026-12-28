"use strict";

const GradeSixRelationsStatsData = (() => {
  const fractions=typeof module==="object"&&module.exports?require("./fraction-operations-data.js"):FractionOperationsData;
  const proportional="s6-proportion", inverse="s6-inverse", apply="tb-r6-prop-apply";
  const histogram="tb-d6-histogram", dots="tb-d6-dotplot", distribution="tb-d6-distribution";
  const meanTopic="tb-d6-center", medianTopic="tb-d6-median", modeTopic="tb-d6-mode", representative="tb-d6-stat-choice", critical="tb-d6-critical";
  const stage=(title,topics,rows,solo=false)=>({title,topics,rows,solo});
  const rel=(form,k,xs,x,phases,options={})=>({mode:"relationship",form,k,xs,x,phases,...options});
  const stat=(values,phases,options={})=>({mode:"statistics",values,phases,...options});
  const input=(form,k,xs,x,phases,options={})=>rel(form,k,xs,x,phases,{graph:true,...options});
  const units={
    "proportional-change":{
      title:"比例と反比例",
      stages:[
        stage("表から一組を選び、上下の数直線を動かす",[proportional],[
          rel("prop",3,[0,1,2,3],2,["relationPair","relationY"],{labels:["袋の数","ビーズの数"],intro:true}),
          rel("prop",2,[0,1,3,4],4,["relationPair","relationY"],{labels:["巻いた回数","使ったひもの長さ"]}),
          rel("prop",4,[0,1,2,5],5,["relationPair","relationY"],{labels:["同じ箱の個数","全体の重さ"]}),
        ]),
        stage("比例では y ÷ x が同じになる",[proportional],[
          rel("prop",1.5,[0,2,4,6],4,["constantRow","proportionConstant"],{intro:true}),
          rel("prop",2.5,[0,2,4,8],8,["constantRow","proportionConstant"]),
          rel("prop",0.5,[0,4,6,8],6,["constantRow","proportionConstant"]),
        ]),
        stage("比例の数の組を式に戻す",[proportional,apply],[
          rel("prop",5,[1,2,4],7,["relationFormula","relationY"]),
          rel("prop",1.25,[4,8,12],16,["relationFormula","relationY"],{labels:["同じ棒の本数","重さ"]}),
          rel("prop",0.75,[4,8,12],20,["relationFormula","relationY"]),
        ]),
        stage("表の一組をグラフに打ち、座標を読む",[proportional],[
          input("prop",2,[0,1,2,3,4],3,["relationPair","plotRelation","readGraph"],{readX:1}),
          input("prop",0.5,[0,2,4,6,8],8,["plotRelation","readGraph"],{readX:6}),
          input("prop",1.5,[0,2,4],2,["readGraph"],{readX:4}),
        ]),
        stage("反比例では x × y が同じになる",[inverse],[
          rel("inverse",12,[1,2,3,4,6],3,["relationPair","inverseConstant","relationFormula"],{labels:["分ける人数","一人分の個数"],intro:true}),
          rel("inverse",18,[1,2,3,6],6,["inverseConstant","relationFormula"]),
          rel("inverse",28,[1,2,4,7],14,["inverseConstant","relationFormula","relationY"]),
        ]),
        stage("比例の0と反比例の0を確かめる",[proportional,inverse],[
          rel("prop",7,[0,1,2],0,["zeroRelation"],{zero:true}),
          rel("inverse",20,[1,2,4,5],0,["zeroRelation"],{zero:true}),
          rel("inverse",32,[1,2,4,8],0,["zeroRelation"],{zero:true}),
        ]),
        stage("反比例の表から点を打ち、変わり方を読む",[inverse],[
          input("inverse",8,[1,2,4,8],4,["relationPair","plotRelation","readGraph"],{readX:2}),
          input("inverse",6,[1,2,3,6],2,["plotRelation","readGraph"],{readX:6}),
          input("inverse",16,[2,4,8],8,["readGraph"],{readX:4}),
        ]),
        stage("増え方だけで決めず、表で関係を見分ける",[proportional,inverse],[
          rel("prop",6,[0,2,3,5],3,["relationshipKind"]),
          rel("inverse",36,[2,3,6,9],6,["relationshipKind"]),
          rel("offset",3,[0,2,4,6],4,["relationshipKind"],{offset:2}),
          rel("offset",-2,[1,2,3,4],2,["relationshipKind"],{offset:13}),
        ]),
        stage("別の表・式・グラフで自分で確かめる",[proportional,inverse,apply],[
          rel("prop",2.25,[4,8,12],20,["relationY"]),
          rel("inverse",45,[1,3,5,9],15,["relationFormula","relationY"]),
          rel("inverse",27,[1,3,9],0,["zeroRelation"],{zero:true}),
          rel("offset",4,[0,2,3,4],3,["relationshipKind"],{offset:1}),
          input("inverse",12,[2,3,4,6],6,["plotRelation"]),
          input("prop",0.75,[0,4,8],4,["readGraph"],{readX:8}),
          rel("prop",0.25,[4,8,16],16,["constantRow","proportionConstant"]),
        ],true),
      ],
    },
    "data-investigation":{
      title:"データの調べ方",
      stages:[
        stage("値を一つずつ、重ならない階級へ入れる",[histogram],[
          stat([15,20,24,30],["classBin","classBin","classBin","classBin"],{bounds:[10,20,30,40],unit:"分",intro:true}),
          stat([11,12,15,18],["classBin","classBin","classBin","classBin"],{bounds:[9,12,15,18,21],unit:"cm"}),
          stat([7,8,12,16],["classBin","classBin","classBin","classBin"],{bounds:[4,8,12,16,20],unit:"回"}),
        ]),
        stage("度数を数えて、ヒストグラムの棒を作る",[histogram],[
          stat([4,5,7,7,9,10,13],["barHeight","histTotal"],{bounds:[4,7,10,13,16],bin:1,unit:"分",intro:true}),
          stat([11,12,12,14,15,16,18,19],["barHeight","histTotal"],{bounds:[10,13,16,19,22],bin:2,unit:"cm"}),
          stat([20,21,25,26,27,29,30],["barHeight","histTotal"],{bounds:[20,25,30,35],bin:0,unit:"回"}),
        ]),
        stage("点を数え、分布の広がりを比べる",[dots,distribution],[
          stat([3,4,4,4,5],["dotCount"],{mark:4,unit:"冊"}),
          stat([6,7,7,7,8],["compareView","rangeGroup"],{other:[3,5,7,9,11],unit:"分",intro:true}),
          stat([2,6,7,8,12],["compareView","rangeGroup"],{other:[5,6,7,8,9],unit:"回"}),
        ]),
        stage("同じ量になるよう移し替えて、平均を求める",[meanTopic],[
          stat([2,5,8],["balance","mean"],{unit:"本",intro:true}),
          stat([1,4,4,7],["balance","mean"],{unit:"個"}),
          stat([6,7,8,9],["mean"],{unit:"分"}),
        ]),
        stage("順に並べて中央値を求める",[medianTopic],[
          stat([11,3,7,4,8],["sortValues","median"],{unit:"冊",intro:true}),
          stat([14,4,11,7,9,5],["sortValues","median"],{unit:"分"}),
          stat([17,19,12,22,13,14],["median"],{unit:"回"}),
        ]),
        stage("最頻値と、代表値に適した見方を選ぶ",[modeTopic,representative],[
          stat([5,7,5,6,8,5,6],["modeValue"],{unit:"個"}),
          stat([2,3,3,5,5,7],["modeKinds"],{unit:"回"}),
          stat([12,13,13,14,42],["representative"],{unit:"分",purpose:"typical"}),
          stat([4,6,9,9,12],["representative"],{unit:"個",purpose:"equal"}),
        ]),
        stage("データで言える範囲を選ぶ",[critical],[
          stat([4,5,6,8],["evidence"],{unit:"分",explanation:"月曜日に調べた4人の読書時間です。",
            claims:["この4人では8分の人がいた。","学年全員の平均が8分だ。","来週も全員が同じ時間読む。"],correct:0}),
          stat([8,10,11,14],["evidence"],{unit:"分",explanation:"今週の水曜日に、来室した4人の待ち時間です。",
            claims:["毎週水曜日は14分待つ。","調べた4人のうち、待ち時間が10分未満の人は1人。","来なかった人にも同じ待ち時間がある。"],correct:1}),
          stat([2,4,7,9],["evidence"],{unit:"回",explanation:"4回の観察で数えた来客数です。観察した日は別々です。",
            claims:["この店は毎日9人来る。","明日は少なくとも7人来る。","観察した4日の最大は9人。"],correct:2}),
        ]),
        stage("別のデータで自分で確かめる",[histogram,distribution,meanTopic,medianTopic,modeTopic,representative,critical],[
          stat([16,17,21,24,26,29,34],["histFrequency"],{bounds:[15,20,25,30,35],bin:2,unit:"分"}),
          stat([7,9,10,14,15,17],["median"],{unit:"分"}),
          stat([9,13,14,16],["mean"],{unit:"個"}),
          stat([3,8,11,8,10,4,8],["modeValue"],{unit:"回"}),
          stat([1,6,9,10,14],["range"],{unit:"冊"}),
          stat([18,19,20,21,49],["representative"],{unit:"分",purpose:"typical"}),
          stat([6,8,9,15],["evidence"],{unit:"回",explanation:"図書室で同じ週に観察した4日分の貸し出し件数です。",
            claims:["観察した4日のうち、10件より少ない日は3日。","次の週の合計は必ず同じ。","学校全体の貸し出しも同じ数。"],correct:0}),
        ],true),
      ],
    },
  };
  const round=value=>Math.round(value*1e9)/1e9;
  const y=(q,x)=>q.form==="inverse"?(x===0?undefined:round(q.k/x)):round(q.k*x+(q.offset||0));
  const sorted=values=>values.slice().sort((a,b)=>a-b);
  const sum=values=>values.reduce((a,b)=>a+b,0);
  const average=q=>sum(q.values)/q.values.length;
  const median=q=>{
    const xs=sorted(q.values), mid=Math.floor(xs.length/2);
    return xs.length%2 ? xs[mid] : (xs[mid-1]+xs[mid])/2;
  };
  const range=values=>Math.max(...values)-Math.min(...values);
  const frequencies=values=>{
    const result=new Map();
    for(const value of values) result.set(value,(result.get(value)||0)+1);
    return result;
  };
  function modes(values) {
    const counts=frequencies(values);
    const most=Math.max(...counts.values());
    return [...counts].filter(([,n])=>n===most).map(([v])=>v);
  }
  function bucket(q,value) {
    return q.bounds.findIndex((lower,i)=>value>=lower&&value<q.bounds[i+1]);
  }
  const hist=q=>q.bounds.slice(0,-1).map((_,i)=>q.values.filter(v=>bucket(q,v)===i).length);
  const interval=(q,i)=>q.bounds[i]+" 以上 "+q.bounds[i+1]+" 未満";
  function histogramReview(q,offset) {
    const first=q.bounds.at(-1)+1+5*offset;
    const width=4+offset%4;
    const bounds=Array.from({length:4},(_,i)=>first+i*width);
    if (q.phases[0]==="classBin") {
      const values=[bounds[1],bounds[2]-1,bounds[2],bounds[0]+1];
      return {...q,bounds,values,intro:false};
    }
    const bin=(q.bin+offset)%3;
    const counts=[1,2,3];
    const count=1+(q.values.length+offset)%4;
    counts[bin]=count===hist(q)[q.bin]?count%4+1:count;
    const values=counts.flatMap((n,i)=>Array.from({length:n},(_,j)=>bounds[i]+j));
    return {...q,bounds,values,bin,intro:false};
  }

  function representativeReview(q,offset) {
    const key=q.phases.at(-1);
    const base=19+2*offset;
    const gap=2+offset%4;
    const upper=1+offset%3;
    const values=key==="mean" ? (q.values.length===4?[base-gap,base-1,base+1,base+gap]:[base-gap,base-1,base+gap+1]) :
      q.values.length%2 ? [base+gap+2,base-2,base,base+1,base-4] : [base+gap+3,base-2,base+upper,base,base+upper+1,base-4];
    return {...q,values,phases:[key],intro:false};
  }

  const rangeKeys=["rangeEndsA","rangeEndsB"];
  const rangeSeries=(q,key)=>key==="rangeEndsA"?q.values:q.other;
  function directRange(q) {
    return q?.phases[0]==="compareView"?{...q,phases:[...rangeKeys,"rangeGroup"]}:q;
  }
  function rangeReview(q,offset) {
    const center=6+offset%5;
    const wide=[center-4,center-2,center,center,center+2];
    const narrow=[center+1,center+2,center+2,center+3,center+4];
    const equal=[center-1,center,center,center+1,center+2];
    const pairs=[[narrow,wide],[wide,narrow],[narrow,equal]];
    const [values,other]=pairs[offset%pairs.length];
    return {...q,values,other,intro:false};
  }
  const practiceIdentity=q=>q.bounds?histogramIdentity(q):
    [q.phases.at(-1),q.unit,...q.values,...(q.phases.at(-1)==="rangeGroup"?["B",...q.other]:[])].join(":");
  const practiceVariant=(q,offset)=>q.bounds?histogramReview(q,offset):rangeKeys.includes(q.phases[0])?rangeReview(q,offset):representativeReview(q,offset);

  const histogramIdentity=q=>[q.phases[0],q.unit,q.bin,...q.bounds,"values",...q.values].join(":");

  const prompts={
    relationPair:"表から、指定された x と y の組を選ぼう。",
    relationY:"そのときの y を求めよう。",
    constantRow:"y ÷ x を調べるため、指定された組を選ぼう。",
    proportionConstant:"比例するとき、y ÷ x はいくつで一定？",
    relationFormula:"表の数の組を表せる式を選ぼう。",
    plotRelation:"指定された x に対応する点を方眼に置こう。",
    readGraph:"グラフで、指定された x のときの y を読もう。",
    inverseConstant:"反比例するとき、x × y はいくつで一定？",
    zeroRelation:"x を 0 にしたとき、y はどうなる？",
    relationshipKind:"表の二つの量は、どんな関係？",
    classBin:"示された値を、一つの階級に入れよう。",
    barHeight:"指定された階級は何件？ 棒の高さを合わせよう。",
    histTotal:"すべての階級を合わせると何件？",
    histFrequency:"指定された階級に入るデータは何件？",
    dotCount:"指定された値は、何回ある？",
    rangeEndsA:"Aの点を、いちばん左、いちばん右の順に押そう。",
    rangeEndsB:"Bの点を、いちばん左、いちばん右の順に押そう。",
    compareView:"表示を切り替えて、二つの分布を比べよう。",
    rangeGroup:"最大値と最小値の差が大きいのはどちら？",
    range:"最大値と最小値の差はいくつ？",
    balance:"多いところから少ないところへ、一つずつ移そう。",
    mean:"平均はいくつ？",
    sortValues:"数を小さい順に並べよう。",
    median:"中央値はいくつ？",
    modeValue:"いちばん多く出る値はいくつ？",
    modeKinds:"いちばん多く出る値は、いくつある？",
    representative:"調べたいことに合う代表値を選ぼう。",
    evidence:"このデータを根拠に言えることはどれ？",
  };
  const labels={
    zeroRelation:[["zero","y は 0"],["undefined","y は決まらない"],["same","y は前と同じ"]],
    relationshipKind:[["prop","比例"],["inverse","反比例"],["offset","どちらでもない"]],
    rangeGroup:[["first","A の分布"],["other","B の分布"],["same","同じ広がり"]],
    modeKinds:[["one","一つだけ"],["multiple","同じ最多回数の値が二つ以上"],["zero","どの値も出ていない"]],
    representative:[["mean","平均"],["median","中央値"],["mode","最頻値"]],
  };
  function options(q,key) {
    if (key==="relationFormula") return [["prop","y = "+q.k+" × x"],["inverse","y = "+q.k+" ÷ x"],["offset","y = x + "+q.k]];
    if (key==="classBin") return q.bounds.slice(0,-1).map((_,i)=>[String(i),interval(q,i)]);
    if (key==="evidence") return q.claims.map((claim,i)=>[String(i),claim]);
    return labels[key];
  }

  const targets={
    relationPair:q=>"row-"+q.x,relationY:q=>y(q,q.x),
    constantRow:q=>"row-"+q.x,proportionConstant:q=>q.k,relationFormula:q=>q.form,
    plotRelation:q=>[q.x,y(q,q.x)].join(","),readGraph:q=>y(q,q.readX),
    inverseConstant:q=>q.k,zeroRelation:q=>q.form==="prop"?"zero":"undefined",relationshipKind:q=>q.form,
    classBin:(q,i)=>String(bucket(q,q.values[i])),barHeight:q=>hist(q)[q.bin],
    histTotal:q=>q.values.length,histFrequency:q=>hist(q)[q.bin],dotCount:q=>frequencies(q.values).get(q.mark),
    compareView:()=>1,rangeGroup:q=>range(q.values)===range(q.other)?"same":range(q.values)>range(q.other)?"first":"other",
    range:q=>range(q.values),mean:average,sortValues:()=>1,median,modeValue:q=>modes(q.values)[0],
    modeKinds:q=>modes(q.values).length===1?"one":"multiple",representative:q=>q.purpose==="typical"?"median":"mean",
    evidence:q=>String(q.correct),
  };
  const numeric=["relationY","proportionConstant","readGraph","inverseConstant","histTotal","histFrequency","dotCount","range","mean","median","modeValue"];
  const board=["compareView","barHeight","sortValues"];
  const resultsInCount=new Set(["histTotal","histFrequency","dotCount"]);
  function check(q,key,value,i=0) {
    if (key==="constantRow" && value==="row-0") return "constantAtZero";
    if (key==="balance") {
      return value.length===q.values.length&&sum(value)===sum(q.values)&&value.every(v=>v===average(q))?"":"balance";
    }
    if (rangeKeys.includes(key)) {
      const points=rangeSeries(q,key);
      return value===[Math.min(...points),Math.max(...points)].join(",")?"":"rangeEnds";
    }
    const expected=targets[key](q,i);
    if (numeric.includes(key)) {
      let raw=String(value).normalize("NFKC").trim();
      if (resultsInCount.has(key)) raw=raw.replace(/\s*(件|人|回)$/,"");
      else if (q.unit && raw.endsWith(q.unit)) raw=raw.slice(0,-q.unit.length).trim();
      const number=fractions.parse(raw);
      if (!number) return "format";
      const result=number[0]/number[1];
      if (Math.abs(result-expected)<1e-10) return "";
      if (key==="proportionConstant" && Math.abs(result-1/expected)<1e-10) return "reverseQuotient";
      if (key==="mean" && result===sum(q.values)) return "totalNotMean";
      if (key==="median" && result===average(q)) return "meanNotMedian";
      if (key==="modeValue" && result===Math.max(...frequencies(q.values).values())) return "frequencyNotValue";
      return key;
    }
    if (key==="classBin" && Number(value)===Number(expected)-1 && q.values[i]===q.bounds[Number(expected)]) return "boundary";
    if (key==="plotRelation" && value===[y(q,q.x),q.x].join(",") && value!==expected) return "swapAxes";
    return value===expected?"":value===""?"empty":key;
  }
  return {units,prompts,options,targets,numeric,board,check,y,average,median,range,frequencies,modes,bucket,hist,interval,sorted,histogramReview,histogramIdentity,practiceIdentity,practiceVariant,directRange,rangeKeys,rangeSeries};
})();
if (typeof module==="object" && module.exports) module.exports=GradeSixRelationsStatsData;
