"use strict";

const GradeSixScaleCasesData = (() => {
  const fractions=typeof module==="object"&&module.exports?require("./fraction-operations-data.js"):FractionOperationsData;
  const edges="tb-g6-scale-shape", corresponding="tb-g6-scale-correspondence", survey="s6-scale", ratioScale="tb-r6-scale";
  const cases="tb-d6-cases", systematic="tb-d6-cases-systematic";
  const stage=(title,topics,rows,solo=false)=>({title,topics,rows,solo});
  const shapes=[
    [[0,0],[3,0],[1,2]], [[0,0],[4,0],[3,2]], [[0,0],[6,0],[2,4]], [[0,0],[5,0],[1,3]],
    [[0,0],[2,0],[0,2]], [[0,0],[7,0],[3,3]], [[0,0],[8,0],[2,6]], [[0,0],[9,0],[4,3]],
  ];
  const pair=(shape,k,names,phases,options={})=>({mode:"scale-pair",points:shapes[shape],k,names,phases,...options});
  const plot=(points,origin,dest,k,phases)=>({mode:"scale-plot",points,origin,dest,k,phases});
  const map=(length,den,unit,phases,real=false)=>({mode:"scale-map",length,den,unit,phases,real});
  const order=(cards,phases,options={})=>({mode:"cases",type:"order",cards,phases,...options});
  const set=(cards,phases,options={})=>({mode:"cases",type:"set",cards,phases,...options});
  const product=(rows,columns,phases,options={})=>({mode:"cases",type:"product",cards:rows,columns,phases,...options});
  const units={
    "scale-drawings":{
      title:"拡大図と縮図",
      stages:[
        stage("元の点と、形が広がった先の点を結ぶ",[corresponding],[
          pair(0,2,["P","Q","R"],["align","matchVertex"],{corner:0}),
          pair(1,1.5,["R","P","Q"],["align","matchVertex"],{corner:1}),
          pair(2,0.5,["Q","R","P"],["matchVertex"],{corner:2,turn:1}),
        ]),
        stage("二つの端から対応する辺を見つける",[corresponding,edges],[
          pair(3,2,["R","Q","P"],["matchEdge","sideFactor"],{turn:1}),
          pair(2,0.5,["P","R","Q"],["matchEdge","sideFactor"],{turn:2}),
          pair(5,1.5,["Q","P","R"],["matchEdge","matchLength"],{turn:3}),
        ]),
        stage("対応する辺の長さから倍率を求める",[corresponding,edges],[
          pair(1,2.5,["R","Q","P"],["sideFactor","matchLength"]),
          pair(6,0.75,["P","R","Q"],["sideFactor","matchLength"],{turn:1}),
          pair(7,1/3,["Q","P","R"],["sideFactor","matchLength"],{turn:3}),
        ]),
        stage("対応する角を重ねて確かめる",[edges],[
          pair(0,2.5,["P","R","Q"],["overlay","angleRule"],{corner:1,turn:1}),
          pair(2,0.5,["Q","P","R"],["overlay","angleRule"],{corner:1,turn:3}),
          pair(3,2,["R","P","Q"],["overlay","angleRule","scaleShape"],{corner:0,stretch:1}),
        ]),
        stage("基準点から同じ倍率で対応点を置く",[edges,corresponding],[
          plot([[1,1],[3,1],[2,3]],[1,1],[2,2],2,["point","point","point"]),
          plot([[0,2],[4,2],[2,6]],[0,2],[1,1],0.5,["point","point","point"]),
          plot([[3,3],[5,3],[3,5]],[1,1],[1,1],1.5,["point","point","point"]),
        ]),
        stage("辺の倍率と面積の倍率を比べる",[edges],[
          pair(4,2.5,["P","Q","R"],["sideFactor","areaFactor"]),
          pair(4,1.5,["Q","R","P"],["sideFactor","areaFactor"],{turn:1}),
          pair(4,0.5,["R","Q","P"],["sideFactor","areaFactor"],{turn:2}),
        ]),
        stage("縮尺で図の長さと実際の長さを行き来する",[survey,ratioScale],[
          map(3.5,2000,"m",["mapLength"]),
          map(4.2,50000,"km",["mapLength"]),
          map(180,3000,"m",["mapReverse"],true),
        ]),
        stage("別の図形で自分で確かめる",[corresponding,edges,survey,ratioScale],[
          pair(6,1.25,["R","P","Q"],["matchLength"],{turn:1}),
          pair(7,2/3,["P","R","Q"],["sideFactor"],{turn:3}),
          pair(5,2,["Q","R","P"],["angleRule"],{corner:2,turn:2}),
          pair(4,3,["R","P","Q"],["areaFactor"]),
          plot([[1,2],[5,2],[3,6]],[1,2],[4,1],0.5,["point","point","point"]),
          map(6.3,4000,"m",["mapLength"]),
          map(1.25,25000,"km",["mapReverse"],true),
        ],true),
      ],
    },
    "counting-cases":{
      title:"並べ方と組み合わせ方",
      stages:[
        stage("場所が二つある並びを一つ作る",[cases,systematic],[
          order(["A","B","C"],["caseDemo","caseCount"],{sample:["A","C"],first:"A",guide:true,title:"二人ずつ前後に並びます。"}),
          order(["D","E","F","G"],["caseDemo","caseCount"],{sample:["F","D"],first:"F",title:"先頭を決めてから二人目を選びます。"}),
          order(["H","J","K"],["caseDemo","caseCount"],{sample:["K","H"],first:"K",title:"先頭を決めて札を二枚並べます。"}),
        ]),
        stage("先頭ごとに分けて並びを記録する",[systematic,cases],[
          order(["A","C","D"],["caseList","caseCount"],{title:"三枚の札から二枚を選び、左から並べます。"}),
          order(["B","E","F","G"],["caseList","caseCount"],{first:"E",title:"はじめにEを置いて、続く札を選びます。"}),
          order(["P","Q","S"],["caseList","caseCount"],{size:3,title:"出発順の一番・二番・三番を決めます。"}),
        ]),
        stage("二つのグループから一つずつ選ぶ",[cases,systematic],[
          product(["白","青"],["丸","星","月"],["caseList","caseCount"],{title:"札の色と印を一つずつ選びます。"}),
          product(["朝","昼","夕"],["東","西"],["caseList","caseCount"],{title:"出発する時間帯と方向を一つずつ選びます。"}),
          product(["赤","緑"],["小","中","大"],["caseList","caseCount"],{title:"袋の色と大きさを一つずつ選びます。"}),
        ]),
        stage("順を入れ替えても同じ組を見つける",[cases,systematic],[
          set(["A","B","D"],["orderRule","caseList","caseCount"],{title:"二人が一組になります。"}),
          set(["E","F","G","J"],["orderRule","caseList","caseCount"],{title:"四枚から二枚を選んで一組の札にします。"}),
          set(["M","N","P","R"],["orderRule","caseList","caseCount"],{size:3,title:"四色の札から三色を選んで組にします。"}),
        ]),
        stage("記録の重なりと、抜けた場合を調べる",[systematic],[
          set(["B","C","D"],["caseAudit"],{records:[["B","C"],["C","B"],["B","D"],["C","D"]],title:"二人ずつの組を調べます。"}),
          order(["E","G","H"],["caseAudit"],{records:[["E","G"],["G","E"],["E","H"],["H","E"],["H","G"]],title:"前後を決める並びを調べます。"}),
          set(["L","M","N"],["caseAudit"],{records:[["L","M"],["M","L"],["L","N"]],title:"順を決めない二つの札の組を調べます。"}),
        ]),
        stage("条件に合う並びや組を選ぶ",[cases,systematic],[
          order(["0","3","8"],["caseList","caseCount"],{omitFirst:"0",title:"違う数字の札を使って、二けたの整数を作ります。"}),
          set(["A","D","G","K"],["caseList","caseCount"],{avoid:["D","K"],title:"二人を選びます。DとKは同じ組にできません。"}),
          product(["昼","夜"],["山","川","森"],["caseList","caseCount"],{avoid:["夜","川"],title:"時間帯と行き先を選びます。夜は川へ行きません。"}),
        ]),
        stage("場合を分けて全体の数を考える",[cases],[
          order(["B","D","F","H"],["orderRule","caseCount"],{size:3,title:"四人から一番・二番・三番を決めます。"}),
          set(["J","L","N","P","R"],["orderRule","caseCount"],{size:3,title:"五人から、同じ役をする三人を選びます。"}),
          product(["春","秋"],["午前","午後","夕方"],["caseCount"],{title:"季節と時間帯を一つずつ選びます。"}),
        ]),
        stage("別の場面で自分で確かめる",[cases,systematic],[
          order(["C","E","L","P"],["caseCount"],{size:3,title:"四枚から三枚を使い、表紙の左・中央・右に置きます。"}),
          set(["D","F","H","K","N"],["caseCount"],{title:"同じ係をする二人を五人から選びます。"}),
          order(["0","2","5","9"],["caseCount"],{omitFirst:"0",title:"異なる二枚を使い、二けたの番号を作ります。"}),
          product(["黒","橙"],["細","太","短"],["caseList"],{avoid:["橙","短"],title:"ペンの色と形を選びます。橙で短いペンはありません。"}),
          set(["P","Q","T"],["caseAudit"],{records:[["P","Q"],["P","T"],["Q","T"]],title:"二枚ずつの組の記録を確かめます。"}),
          order(["M","S","X"],["caseAudit"],{records:[["M","S"],["M","X"],["S","M"],["S","X"],["X","M"],["M","X"]],title:"二つの札を順に置いた記録を確かめます。"}),
        ],true),
      ],
    },
  };

  const prompt = {
    align:"元の点と、拡大・縮小した先の点を線で結ぼう。",
    matchVertex:"印のついた元の点に対応する先の点はどれ？",
    matchEdge:"元の辺 AB に対応する辺はどれ？",
    sideFactor:"対応する辺を比べると、長さは元の何倍？",
    matchLength:"先の図で、元の辺 AB に対応する辺は何 cm？",
    overlay:"印のついた角の頂点と、一方の辺の向きを重ねよう。",
    angleRule:"対応する角の開き方を比べるとどうなる？",
    scaleShape:"右の図形は、左の図形の拡大図・縮図といえる？",
    point:"印のついた元の点に対応する点を方眼に置こう。",
    areaFactor:"面積は、元の図形の何倍？",
    mapLength:"図が表す実際の長さを求めよう。",
    mapReverse:"指定の縮尺の図では何 cm？",
    caseDemo:"示された順に札を置いてみよう。",
    caseList:"条件に合う場合を、ひとつずつ記録しよう。",
    caseCount:"条件に合う場合は何通り？",
    caseAudit:"記録を見直すと、どんなことが分かる？",
    orderRule:"選んだ同じ札の順を変えると、別の場合になる？",
  };
  const choices={
    matchVertex:[["P","点 P"],["Q","点 Q"],["R","点 R"]],
    angleRule:[["same","角の大きさは同じ"],["change","角の大きさが変わる"]],
    scaleShape:[["yes","拡大図・縮図になる"],["no","拡大図・縮図にならない"]],
    caseAudit:[["complete","重なりもぬけもない"],["duplicate","重なりがある"],["missing","ぬけがある"],["both","重なりとぬけがある"]],
    orderRule:[["different","別の場合として数える"],["same","同じ場合として数える"]],
  };
  function options(q,key) {
    if (key!=="matchEdge") return choices[key];
    const edges=[[0,1],[1,2],[2,0]].map(([i,j],k)=>[String(k),"辺 "+q.names[i]+q.names[j]]);
    const start=(q.turn||0)%edges.length;
    return [...edges.slice(start),...edges.slice(0,start)];
  }
  function transformed(q) {
    const quarter=q.turn||0;
    const rotate=([x,y])=>[[x,y],[-y,x],[-x,-y],[y,-x]][quarter];
    const moved=q.points.map(([x,y])=>rotate([x*q.k,y*(q.stretch||q.k)]));
    const minX=Math.min(...moved.map(([x])=>x)), minY=Math.min(...moved.map(([,y])=>y));
    return moved.map(([x,y])=>[x-minX,y-minY]);
  }
  const scaledPoint=(q,[x,y])=>[q.dest[0]+(x-q.origin[0])*q.k,q.dest[1]+(y-q.origin[1])*q.k];
  const targetLength=q=>q.points[1][0]*q.k;
  const inUnit={m:100,km:100000};
  function caseKey(q,row) {
    return (q.type==="set"?row.slice().sort():row).join("|");
  }
  const slots=q=>q.size||2;
  const cardsAt=(q,position)=>position===1 && q.type==="product"?q.columns:q.cards;
  function validCase(q,row) {
    if (row.length!==slots(q) || !row.every((card,i)=>cardsAt(q,i).includes(card))) return false;
    if (q.type!=="product"&&new Set(row).size!==row.length) return false;
    if ((q.first && row[0]!==q.first) || (q.omitFirst && row[0]===q.omitFirst)) return false;
    if (!q.avoid) return true;
    return q.type==="set"?!q.avoid.every(card=>row.includes(card)):caseKey(q,row)!==caseKey(q,q.avoid);
  }
  function casesFor(q) {
    let draft=[[]];
    for (let i=0;i<slots(q);i++) draft=draft.flatMap(row=>cardsAt(q,i).map(card=>[...row,card]));
    const unique=new Map();
    for (const row of draft.filter(row=>validCase(q,row))) {
      const key=caseKey(q,row);
      if (!unique.has(key)) unique.set(key,row);
    }
    return [...unique.values()];
  }
  function audit(q) {
    const canonical=q.records.map(row=>caseKey(q,row));
    const distinct=new Set(canonical);
    const repeated=canonical.length>distinct.size;
    const missing=casesFor(q).some(row=>!distinct.has(caseKey(q,row)));
    return repeated&&missing?"both":repeated?"duplicate":missing?"missing":"complete";
  }
  const targets={
    align:()=>1,matchVertex:q=>q.names[q.corner],matchEdge:()=>"0",
    sideFactor:q=>q.k,matchLength:targetLength,overlay:()=>1,angleRule:q=>q.stretch?"change":"same",scaleShape:q=>q.stretch?"no":"yes",
    point:(q,i)=>scaledPoint(q,q.points[i]).join(","),areaFactor:q=>q.k*q.k,
    mapLength:q=>q.length*q.den/inUnit[q.unit],mapReverse:q=>q.length*inUnit[q.unit]/q.den,
    caseDemo:q=>q.sample,caseList:casesFor,caseCount:q=>casesFor(q).length,
    caseAudit:audit,orderRule:q=>q.type==="set"?"same":"different",
  };
  const numeric=["sideFactor","matchLength","areaFactor","mapLength","mapReverse","caseCount"];
  const ratios=new Set(["sideFactor","areaFactor","mapLength","mapReverse"]);
  const board=["align","overlay"];
  function check(q,key,value,i=0) {
    const expected=targets[key](q,i);
    if (key==="caseDemo") return !validCase(q,value)?"caseIncomplete":caseKey(q,value)===caseKey(q,expected)?"":"caseDemo";
    if (key==="caseList") {
      if (!value.every(row=>validCase(q,row))) return "caseInvalid";
      const present=new Set(value.map(row=>caseKey(q,row)));
      if (present.size!==value.length) return "caseDuplicate";
      return expected.length===present.size && expected.every(row=>present.has(caseKey(q,row)))?"":"caseMissing";
    }
    if (numeric.includes(key)) {
      const raw=String(value).normalize("NFKC").trim();
      const suffix={sideFactor:/\s*倍$/,areaFactor:/\s*倍$/,matchLength:/\s*cm$/i,
        mapLength:new RegExp("\\s*"+q.unit+"$","i"),mapReverse:/\s*cm$/i,caseCount:/\s*通り$/}[key];
      const parsed=fractions.parse(raw.replace(suffix,"").trim());
      if (!parsed || key==="caseCount"&&parsed[1]!==1) return "format";
      if (Math.abs(parsed[0]/parsed[1]-expected)<1e-10) return "";
      if (key==="areaFactor"&&Math.abs(parsed[0]/parsed[1]-q.k)<1e-10) return "lengthOnly";
      if (ratios.has(key)&&Math.abs(parsed[0]/parsed[1]-1/expected)<1e-10) return "reverseScale";
      return key;
    }
    return value===expected?"":value===""?"empty":key;
  }
  return {units,prompts:prompt,choices,options,targets,numeric,board,check,
    transformed,scaledPoint,caseKey,validCase,casesFor,slots,cardsAt};
})();
if (typeof module==="object" && module.exports) module.exports=GradeSixScaleCasesData;
