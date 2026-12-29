"use strict";

const GradeSixVolumeRatioData = (() => {
  const fractions = typeof module==="object" && module.exports ? require("./fraction-operations-data.js") : FractionOperationsData;
  const prism="s6-prism", meaning="tb-r6-ratio-meaning", equivalent="s6-ratio", partition="tb-r6-ratio";
  const stage=(title,topics,rows,solo=false)=>({title,topics,rows,solo});
  const solid=(shape,a,b,h,phases,options={})=>({mode:"solid",shape,a,b,h,phases,...options});
  const pair=(a,b,phases,options={})=>({mode:"ratio",a,b,phases,...options});
  const units={
    "prism-volume":{
      title:"角柱・円柱の体積",
      stages:[
        stage("同じ底面を一層ずつ重ねる",[prism],[
          solid("rect",3,2,3,["layers","perLayer","volume"]),
          solid("rect",4,2,4,["layers","perLayer","volume"]),
          solid("rect",3,3,2,["layers","perLayer","volume"]),
        ]),
        stage("底面二つと、底面から底面までの高さ",[prism],[
          solid("rect",6,4,7,["baseFaces","heightLine"],{order:0}),
          solid("triangle",8,5,9,["baseFaces","heightLine"],{order:1,sideways:true}),
          solid("cylinder",4,0,6,["baseFaces","heightLine"],{order:2}),
        ]),
        stage("三角柱の底面積を先に求める",[prism],[
          solid("triangle",7,6,10,["baseArea","volume"]),
          solid("triangle",9,4,11,["baseArea","volume"]),
          solid("triangle",11,5,7,["baseArea","volume"]),
        ]),
        stage("円柱の底面積と高さをかける",[prism],[
          solid("cylinder",3,0,8,["baseArea","volume"]),
          solid("cylinder",5,0,7,["baseArea","volume"],{diameter:true}),
          solid("cylinder",6,0,4,["baseArea","volume"]),
        ]),
        stage("台形や切り欠きのある底面",[prism],[
          solid("trapezoid",9,6,5,["baseArea","volume"],{upper:5}),
          solid("notch",10,7,8,["baseArea","volume"],{cut:[3,2]}),
          solid("half",8,0,9,["baseArea","volume"],{diameter:true}),
        ]),
        stage("底面積と体積から高さを求める",[prism],[
          solid("triangle",10,8,6,["heightFromVolume"]),
          solid("cylinder",9,0,5,["heightFromVolume"]),
          solid("rect",12,5,11,["heightFromVolume"],{sideways:true}),
        ]),
        stage("向きが変わっても、底面と高さの役割は同じ",[prism],[
          solid("triangle",12,6,13,["heightChoice","volume"],{sideways:true}),
          solid("cylinder",7,0,12,["heightChoice","volume"],{sideways:true,diameter:true}),
          solid("trapezoid",12,4,14,["heightChoice","volume"],{sideways:true,upper:7}),
        ]),
        stage("別の立体で自分で確かめる",[prism],[
          solid("triangle",13,8,15,["volume"]),
          solid("cylinder",4.5,0,9,["volume"],{diameter:true}),
          solid("notch",11,8,16,["volume"],{cut:[4,3]}),
          solid("trapezoid",14,7,11,["volume"],{upper:8}),
          solid("cylinder",10,0,13,["heightFromVolume"]),
          solid("half",10,0,6,["volume"]),
        ],true),
      ],
    },
    "ratio":{
      title:"比",
      stages:[
        stage("同じ組を作り、二つの数を順に読む",[meaning],[
          pair(2,1,["bundles","ratioWrite"],{groups:3,labels:["赤のタイル","緑のタイル"]}),
          pair(1,3,["bundles","ratioWrite"],{groups:2,labels:["白い玉","青い玉"]}),
          pair(3,2,["bundles","ratioWrite"],{groups:2,labels:["丸い札","四角い札"]}),
        ]),
        stage("前項と後項は、ことばの順に書く",[meaning],[
          pair(7,4,["ratioWrite"],{reverse:true,labels:["丸いシール","星のシール"]}),
          pair(8,3,["ratioWrite"],{labels:["薄い板","厚い板"]}),
          pair(5,9,["ratioWrite"],{reverse:true,labels:["小さい札","大きい札"]}),
        ]),
        stage("比の値は前項を後項で割る",[meaning],[
          pair(9,12,["ratioValue"],{labels:["白いテープ","青いテープ"]}),
          pair(11,10,["ratioValue"],{labels:["赤いひも","黄色いひも"],reverse:true}),
          pair(14,14,["ratioValue"],{labels:["午前の冊数","午後の冊数"]}),
        ]),
        stage("両方を同じ倍にして等しい比を作る",[equivalent],[
          pair(3,5,["sameRule","scaledRatio"],{groups:4,labels:["葉の札","花の札"]}),
          pair(4,7,["sameRule","scaledRatio"],{groups:3,labels:["白い車両","青い車両"]}),
          pair(5,2,["sameRule","scaledRatio"],{groups:5,labels:["細い棒","太い棒"]}),
        ]),
        stage("整数で簡単な比にする",[equivalent],[
          pair(18,30,["simpleRatio"]),
          pair("0.84","1.26",["simpleRatio"]),
          pair("3/5","9/14",["simpleRatio"]),
        ]),
        stage("片方の量から、もう片方の量を求める",[equivalent],[
          pair(4,9,["pairedAmount"],{given:"left",amount:28,labels:["白い部品","黒い部品"]}),
          pair(7,3,["pairedAmount"],{given:"right",amount:33,labels:["短いくぎ","長いくぎ"]}),
          pair(5,8,["pairedAmount"],{given:"left",amount:60,labels:["黄の石","青の石"]}),
        ]),
        stage("合わせた量を比で分ける",[partition],[
          pair(2,7,["partsTotal","onePart","leftShare"],{total:117,labels:["青の紙","白の紙"]}),
          pair(5,4,["partsTotal","onePart","rightShare"],{total:153,labels:["星の札","月の札"]}),
          pair(3,8,["partsTotal","onePart","leftShare"],{total:253,labels:["赤のビーズ","緑のビーズ"]}),
        ]),
        stage("別の場面で自分で確かめる",[meaning,equivalent,partition],[
          pair(12,17,["ratioWrite"],{labels:["小さい輪","大きい輪"],reverse:true}),
          pair(22,35,["ratioValue"],{labels:["青い板","赤い板"]}),
          pair("1.44","2.64",["simpleRatio"]),
          pair(11,4,["pairedAmount"],{given:"right",amount:52,labels:["金色の札","銀色の札"]}),
          pair(11,5,["rightShare"],{total:304,labels:["青い箱","白い箱"]}),
        ],true),
      ],
    },
  };
  const ratioOffsets=Array.from({length:30},(_,i)=>i+1);
  const ratioPrerequisite={ratioWrite:2,ratioValue:3,sameRule:4,simpleRatio:5,pairedAmount:6,partsTotal:7,rightShare:7};

  function ratioRecovery(question,offset,practice=false) {
    const skill=question.phases[0];
    const i=offset-1;
    const a=2+i%4,b=7+Math.floor(i/4);
    const labels=practice?["葉の札","花の札"]:["白いビーズ","青いビーズ"];
    if (skill==="sameRule") return pair(a,b,practice?["sameRule","scaledRatio"]:["scaledRatio"],{groups:2+i%4,labels});
    if (skill==="partsTotal") return pair(a,b,practice?question.phases:[question.phases.at(-1)],{labels,total:(a+b)*(3+i%4)});
    if (skill==="ratioWrite") return pair(a,b,[skill],{labels,reverse:question.reverse});
    if (skill==="ratioValue") return pair(4+i%6,11+Math.floor(i/6),[skill],{labels,reverse:question.reverse});
    if (skill==="simpleRatio") {
      const first=2+i%6, factor=12+3*Math.floor(i/6);
      return pair((first*factor/100).toFixed(2),((first+1)*factor/100).toFixed(2),[skill]);
    }
    if (skill==="pairedAmount") {
      const given=question.given;
      return pair(a,b,[skill],{labels,given,amount:(given==="left"?a:b)*(2+i%3)});
    }
    return pair(a,b,practice?["partsTotal","onePart",skill]:[skill],{labels,total:(a+b)*(3+i%4)});
  }


  function changeRatioModel(q,key,model,action) {
    if(key==="ratioValue") {
      const reference=action==="ratio-model-reference-first"?"first":action==="ratio-model-reference-last"?"last":null;
      return reference ? {reference:model?.reference===reference?null:reference} : model;
    }
    if (key==="scaledRatio") {
      const step=action==="ratio-model-add"?1:-1;
      return {groups:Math.min(q.groups,Math.max(1,(model?.groups??1)+step))};
    }
    const count=key==="partsTotal"?(model?.count??1):q.a+q.b;
    if (action==="ratio-model-cut-back" || action==="ratio-model-cut-forward") {
      const current=model?.cut??0;
      const cut=Math.min(count-1,Math.max(0,current+(action==="ratio-model-cut-forward"?1:-1)));
      return {count,cut:cut||null};
    }
    const match=/^ratio-model-cut-(\d+)$/.exec(action);
    if (match) {
      const cut=Number(match[1]);
      return {count,cut:cut>0&&cut<count&&cut!==model?.cut?cut:null};
    }
    const step=action==="ratio-model-split"?1:-1;
    return {count:Math.min(24,Math.max(1,count+step))};
  }

  const labels=q=>q.labels||["左の量","右の量"];
  const ratioOrder=q=>q.reverse?[q.b,q.a]:[q.a,q.b];
  const shown=q=>q.phases.includes("bundles")?[q.a*q.groups,q.b*q.groups]:ratioOrder(q);
  const positions=q=>[["a","b","c"],["b","c","a"],["c","a","b"]][q.order||0];

  // Use integer hundredths for π and decimal radii. All authored dimensions are exact.
  function area(q) {
    if (q.shape==="rect") return q.a*q.b;
    if (q.shape==="triangle") return q.a*q.b/2;
    if (q.shape==="trapezoid") return (q.a+q.upper)*q.b/2;
    if (q.shape==="notch") return q.a*q.b-q.cut[0]*q.cut[1];
    const radius=Math.round(q.a*100);
    return radius*radius*314/(q.shape==="half"?2000000:1000000);
  }
  const volume=q=>Math.round(area(q)*q.h*1e6)/1e6;
  function reduced(a,b) {
    const [[an,ad],[bn,bd]]=[a,b].map(v=>fractions.parse(String(v)));
    const x=an*bd,y=bn*ad, divisor=fractions.gcd(x,y);
    return [x/divisor,y/divisor];
  }
  function ratioIdentity(q) {
    const skill=q.phases.at(-1);
    if (skill==="ratioWrite") return [skill,...shown(q)].join(":");
    if (skill==="scaledRatio") return ["ratioWrite",q.a*q.groups,q.b*q.groups].join(":");
    if (skill==="ratioValue" || skill==="simpleRatio") return [skill,...reduced(...ratioOrder(q))].join(":");
    if (skill==="pairedAmount") return [skill,q.given,q.amount,...reduced(q.a,q.b)].join(":");
    return [skill,q.total,...reduced(q.a,q.b)].join(":");
  }

  const prompts={
    layers:"底面と同じ形の、厚さ 1 cm の層を重ねよう。",
    perLayer:"一層には、1 cm³ の立方体がいくつある？",
    volume:"この立体の体積は何 cm³？",
    baseFaces:"平行で同じ形をした、二つの底面を選ぼう。",
    heightLine:"二つの底面に垂直に渡る線を選ぼう。",
    baseArea:"底面一つの面積は何 cm²？",
    heightFromVolume:"二つの底面の間の高さは何 cm？",
    heightChoice:"底面積にかける長さはどれ？",
    bundles:"同じ組を、一組ずつ置こう。",
    ratioWrite:"指定された順で、二つの量の比を書こう。",
    ratioValue:"指定された順の比の値を書こう。",
    sameRule:"等しい比を作るには、どんな操作をする？",
    scaledRatio:"指定された倍にした後の比を書こう。",
    simpleRatio:"整数のうち、これ以上簡単にできない比に直そう。",
    pairedAmount:"同じ比になるように、もう片方の数を求めよう。",
    partsTotal:"二つの量を合わせると、同じ大きさの何こ分？",
    onePart:"同じ大きさの一つ分はいくつ？",
    leftShare:"最初の量はいくつ？",
    rightShare:"後の量はいくつ？",
  };
  const choiceLabels={
    baseFaces:[["ab","面 アとイ"],["ac","面 アとウ"],["bc","面 イとウ"]],
    heightLine:[["a","線 ア"],["b","線 イ"],["c","線 ウ"]],
    heightChoice:[["base","底面の中の高さや半径"],["axis","底面からもう一つの底面までの垂直な長さ"],["slant","ななめに横切る線の長さ"]],
    sameRule:[["one","前項だけを同じ数でかける"],["both","前項と後項の両方に同じ数をかける"],["add","前項と後項の両方に同じ数を足す"]],
  };
  const targets={
    layers:q=>q.h, perLayer:area, volume, baseArea:area, heightFromVolume:q=>q.h,
    baseFaces:q=>positions(q).slice(0,2).sort().join(""), heightLine:q=>positions(q)[0], heightChoice:()=>"axis",
    bundles:q=>q.groups, ratioWrite:q=>shown(q).join(":"), sameRule:()=>"both",
    ratioValue:q=>reduced(...ratioOrder(q)).join("/"),
    scaledRatio:q=>[q.a*q.groups,q.b*q.groups].join(":"), simpleRatio:q=>reduced(q.a,q.b).join(":"),
    pairedAmount:q=>q.given==="left"?q.amount*q.b/q.a:q.amount*q.a/q.b,
    partsTotal:q=>q.a+q.b, onePart:q=>q.total/(q.a+q.b),
    leftShare:q=>q.total*q.a/(q.a+q.b), rightShare:q=>q.total*q.b/(q.a+q.b),
  };
  const board=["layers","bundles"];
  const numeric=[
    "perLayer","volume","baseArea","heightFromVolume","ratioWrite","ratioValue","scaledRatio","simpleRatio",
    "pairedAmount","partsTotal","onePart","leftShare","rightShare",
  ];
  const ratioFields=new Set(["ratioWrite","scaledRatio","simpleRatio"]);
  const objects=/\s*[こ個]$/;
  const unitsSuffix={volume:/\s*cm3$/i,baseArea:/\s*cm2$/i,heightFromVolume:/\s*cm$/i,perLayer:/\s*個$/,
    pairedAmount:objects,partsTotal:/\s*[こ個]分$/,onePart:objects,leftShare:objects,rightShare:objects};
  function check(q,key,value) {
    const expected=targets[key](q);
    if (ratioFields.has(key)) {
      const parts=String(value).normalize("NFKC").split(/\s*[:対]\s*/).map(v=>v.trim());
      if (parts.length!==2 || parts.some(v=>!/^[1-9]\d{0,5}$/.test(v))) return "ratioFormat";
      if (parts.join(":")===expected) return "";
      if (parts.slice().reverse().join(":")===expected) return "ratioReverse";
      return key;
    }
    if (key==="ratioValue") {
      const input=fractions.parse(String(value));
      if (!input) return "formValue";
      const [n,d]=reduced(...ratioOrder(q));
      if (input[0]*d===input[1]*n) return "";
      if (input[0]*n===input[1]*d) return "ratioReverse";
      return key;
    }
    if (numeric.includes(key)) {
      const raw=String(value).normalize("NFKC").trim();
      const result=raw.replace(unitsSuffix[key]||/$^/,"");
      if (!/^(?:\d{1,6}(?:\.\d{1,6})?|\.\d{1,6})$/.test(result))
        return /cm[23]?$/i.test(raw) ? "dimensions" : "format";
      const input=Number(result);
      if (input===expected) return "";
      if (key==="volume" && input===area(q) && q.h!==1) return "layerOnly";
      if (key==="baseArea" && q.shape==="triangle" && input===q.a*q.b) return "notHalved";
      return key;
    }
    return value===expected?"":value===""?"empty":key;
  }

  return {units,prompts,choiceLabels,targets,numeric,board,check,labels,ratioOrder,positions,area,volume,ratioRecovery,ratioOffsets,ratioPrerequisite,ratioIdentity,changeRatioModel};
})();
if (typeof module==="object" && module.exports) module.exports=GradeSixVolumeRatioData;
