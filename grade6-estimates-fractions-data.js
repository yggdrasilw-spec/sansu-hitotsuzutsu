"use strict";

const GradeSixEstimatesFractionsData = (() => {
  const fractions=typeof module==="object"&&module.exports?require("./fraction-operations-data.js"):FractionOperationsData;
  const area="tb-me6-approx-area", prism="s6-prism", multiply="tb-f6-frac-mul-meaning", divide="tb-f6-frac-div-meaning";
  const stage=(title,topics,rows,solo=false)=>({title,topics,rows,solo});
  const areaCase=(name,scale,width,depth,phases,intro=false)=>({mode:"estimate",name,scale,width,depth,height:1,volume:false,phases,intro});
  const triangleCase=(name,scale,width,depth,phases)=>({...areaCase(name,scale,width,depth,phases),triangle:true});
  const volumeCase=(name,scale,width,depth,height,phases,intro=false)=>({mode:"estimate",name,scale,width,depth,height,volume:true,phases,intro});
  const fractionCase=(name,unit,base,num,den,phases,intro=false)=>({mode:"fraction-scale",name,unit,base,num,den,phases,intro});
  const units={
    "approximate-measures":{title:"およその面積と体積",stages:[
      stage("形に重ねる長方形と面積の単位を選ぶ",[area],[
        areaCase("花の札",1,4,3,["modelRect","measureUnit"],true),
        areaCase("丸みのある畑",2,5,4,["modelRect","measureUnit"]),
        areaCase("作業台のマット",3,6,3,["modelRect","measureUnit"]),
      ]),
      stage("内側と外側を重ね、たてと横を測る",[area],[
        areaCase("雨水を受けるシート",2,4,4,["coverInner","coverOuter","outerLength","outerDepth"],true),
        areaCase("校庭の砂場",1,6,4,["coverInner","coverOuter","outerLength","outerDepth"]),
        triangleCase("先が細い展示の台紙",3,7,5,["modelRect","coverOuter","outerLength","outerDepth"]),
      ]),
      stage("一ますの面積から、上下の目安を求める",[area],[
        areaCase("芝生の区画",2,6,5,["cellArea","lowerMeasure","upperMeasure"],true),
        areaCase("ねん土板",1,5,5,["lowerMeasure","upperMeasure"]),
        areaCase("池に浮いたカバー",3,4,5,["cellArea","lowerMeasure","upperMeasure"]),
      ]),
      stage("面積の見積もりを選び、範囲で確かめる",[area],[
        areaCase("用水路のそばの花壇",2,7,4,["estimateValue","estimateReason"]),
        areaCase("丸みのある布",1,8,4,["estimateValue","estimateReason"]),
        triangleCase("細くなる遊歩道の敷物",3,6,5,["modelRect","estimateValue","estimateReason"]),
      ]),
      stage("底面に高さを重ねて、体積の単位を選ぶ",[prism,area],[
        volumeCase("展示用の容器",2,4,3,5,["modelRect","measureUnit","heightMeasure"],true),
        volumeCase("底の形が少し丸い植木鉢",1,5,4,7,["coverOuter","measureUnit","heightMeasure"]),
        volumeCase("角に丸みのある箱",3,5,5,8,["modelRect","measureUnit","heightMeasure"]),
      ]),
      stage("底面と高さから体積の目安を求める",[prism,area],[
        volumeCase("工具入れ",2,6,4,12,["lowerMeasure","upperMeasure","estimateValue"]),
        volumeCase("工作の容器",1,7,5,9,["lowerMeasure","upperMeasure","estimateValue"]),
        volumeCase("模型の貯水槽",3,4,6,15,["upperMeasure","estimateValue","estimateReason"]),
      ]),
      stage("別の形で、自分で見積もる",[area,prism],[
        areaCase("教室の入口マット",2,8,5,["estimateValue","estimateReason"]),
        volumeCase("貝がらを集める箱",1,8,3,11,["estimateValue","estimateReason"]),
        areaCase("図書室の展示台",4,5,4,["cellArea","estimateValue"]),
        volumeCase("給水用の水そう",4,7,3,10,["measureUnit","estimateValue"]),
        triangleCase("花見のシート",3,8,6,["modelRect","estimateValue"]),
        volumeCase("まっすぐな側面の収納箱",2,7,6,6,["lowerMeasure","upperMeasure","estimateValue"]),
      ],true),
    ]},
    "fraction-multiples":{title:"分数の倍",stages:[
      stage("もとにする量を一つの帯にする",[multiply],[
        fractionCase("見本のリボンと切ったリボン","cm",12,2,3,["baseRole","splitBase"],true),
        fractionCase("標準コースと練習コース","m",20,3,4,["baseRole","splitBase"]),
        fractionCase("元の紙テープと写した紙テープ","cm",25,2,5,["baseRole","splitBase"]),
      ]),
      stage("一つ分を取り、1より小さい倍を作る",[multiply],[
        fractionCase("元のひもと使ったひも","cm",21,2,3,["splitBase","takeParts","comparedValue"],true),
        fractionCase("見本の板と小さい板","cm",28,3,7,["takeParts","comparedValue"]),
        fractionCase("予定の道と歩いた道","m",40,3,5,["takeParts","comparedValue"]),
      ]),
      stage("1をこえる分数倍を帯の先まで伸ばす",[multiply],[
        fractionCase("元の帯と長い帯","cm",15,4,3,["splitBase","takeParts","comparedValue"],true),
        fractionCase("見本の線と拡げた線","cm",32,5,4,["takeParts","comparedValue"]),
        fractionCase("最初の道と延長した道","m",42,9,7,["takeParts","comparedValue"]),
      ]),
      stage("もとの量で割って、何倍かを求める",[multiply],[
        fractionCase("はじめの重さと今の重さ","g",45,3,5,["baseRole","timesExpression","timesValue"]),
        fractionCase("標準の高さと模型の高さ","cm",30,7,6,["timesExpression","timesValue"]),
        fractionCase("見本の長さと仕上がりの長さ","cm",48,5,8,["timesValue","sizeRelation"]),
      ]),
      stage("比べる量から、もとの量へ戻す",[divide],[
        fractionCase("見本の棒と切り出した棒","cm",24,5,6,["takeParts","baseExpression","baseValue"]),
        fractionCase("元の距離と延ばした距離","m",50,6,5,["baseExpression","baseValue"]),
        fractionCase("基準のテープと短いテープ","cm",63,4,9,["baseValue","sizeRelation"]),
      ]),
      stage("基準を入れ替えると何倍かが変わる",[multiply,divide],[
        fractionCase("一枚目と二枚目の布","cm",80,3,8,["baseRole","timesValue","reverseTimes"]),
        fractionCase("一回目と二回目の水の量","mL",150,7,5,["timesValue","reverseTimes"]),
        fractionCase("一日目と二日目に運んだ重さ","g",132,5,6,["reverseTimes","sizeRelation"]),
      ]),
      stage("別の場面で、基準と分数倍を自分で読む",[multiply,divide],[
        fractionCase("元のひもと飾りのひも","cm",44,3,11,["comparedValue"]),
        fractionCase("基準の板と取り替えた板","cm",54,11,9,["timesExpression","timesValue"]),
        fractionCase("初日の量と次の日の量","g",96,7,12,["baseExpression","baseValue"]),
        fractionCase("短い軌道と長い軌道","m",35,12,7,["reverseTimes"]),
        fractionCase("一枚目と二枚目の作品の高さ","cm",72,5,9,["baseRole","sizeRelation"]),
        fractionCase("一回目と二回目の採水量","mL",125,9,5,["comparedValue"]),
      ],true),
    ]},
  };
  const prompts={
    modelRect:"面のおおまかな形に近い方を選ぼう。",
    measureUnit:"求めたい量に合う単位を選ぼう。",
    coverInner:"形の内側だけにおさまる形を重ねよう。",
    coverOuter:"形をすべておおう形を重ねよう。",
    outerLength:"外側の形は、横に何 cm ありますか。",
    outerDepth:"外側の形は、たてに何 cm ありますか。",
    heightMeasure:"底面から上までの高さは、何 cm ありますか。",
    cellArea:"一ますの面積は、何 cm² ですか。",
    lowerMeasure:"内側の形を使って、小さい方の目安を求めよう。",
    upperMeasure:"外側の形を使って、大きい方の目安を求めよう。",
    estimateValue:"内側と外側の目安の間から、およその値を一つ書こう。",
    estimateReason:"この値を、およその目安として使える理由を選ぼう。",
    baseRole:"どちらの量を 1 と見るか選ぼう。",
    splitBase:"もとの帯を、分母の数に合わせて同じ長さに分けよう。",
    takeParts:"分けた一つ分を、分子の数だけ並べよう。",
    comparedValue:"比べる量を求めよう。",
    timesExpression:"比べる量が、もとの量の何倍か求める式を選ぼう。",
    timesValue:"比べる量は、もとの量の何倍ですか。",
    baseExpression:"もとの量を求める式を選ぼう。",
    baseValue:"もとにする量を求めよう。",
    reverseTimes:"今度は後の量を 1 と見ます。前の量は何倍ですか。",
    sizeRelation:"はじめのもとの量と比べて、後の量の大きさを選ぼう。",
  };
  const unit=q=>q.volume?"cm³":"cm²";
  const lower=q=>q.triangle?(q.width-3)*(q.depth-3)*q.scale**2/2:(q.width-2)*(q.depth-2)*q.scale**2*q.height;
  const upper=q=>q.width*q.depth*q.scale**2*q.height/(q.triangle?2:1);
  const compared=q=>q.base/q.den*q.num;
  const role=q=>q.name.split("と");
  const targets={
    modelRect:q=>q.triangle?"triangle":"rectangle",measureUnit:q=>q.volume?"cubic":"square",coverInner:()=>"inner",coverOuter:()=>"outer",
    outerLength:q=>q.width*q.scale,outerDepth:q=>q.depth*q.scale,heightMeasure:q=>q.height,cellArea:q=>q.scale**2,
    lowerMeasure:lower,upperMeasure:upper,estimateValue:q=>(lower(q)+upper(q))/2,estimateReason:()=>"bounds",
    baseRole:()=>"first",splitBase:q=>q.den,takeParts:q=>q.num,comparedValue:compared,
    timesExpression:()=>"compare-divide-base",timesValue:q=>q.num/q.den,baseExpression:()=>"compare-divide-times",
    baseValue:q=>q.base,reverseTimes:q=>q.den/q.num,sizeRelation:q=>q.num<q.den?"smaller":"larger",
  };
  const numeric=["outerLength","outerDepth","heightMeasure","cellArea","lowerMeasure","upperMeasure","estimateValue","comparedValue","timesValue","baseValue","reverseTimes"];
  const board=["splitBase","takeParts"];
  const choices={
    modelRect:[["rectangle","長方形"],["triangle","三角形"]],
    measureUnit:[["linear","cm"],["square","cm²"],["cubic","cm³"]],
    coverInner:[["inner","内側に重ねる"],["outer","外側に重ねる"]],
    coverOuter:[["inner","内側に重ねる"],["outer","外側に重ねる"]],
    estimateReason:[["bounds","内側と外側の形から求めた目安の間にある"],["only","この一つの数が、元の形のぴったりの答えになる"],["edge","境界の長さを全部足した数だから"]],
    sizeRelation:[["smaller","後の量のほうが小さい"],["larger","後の量のほうが大きい"],["equal","同じ大きさ"]],
  };
  function options(q,key) {
    if (key==="baseRole") return role(q).map((name,i)=>[i?"second":"first",name]);
    if (key==="timesExpression") return [["compare-divide-base","後の量 ÷ もとの量"],["base-divide-compare","もとの量 ÷ 後の量"],["difference","後の量 − もとの量"]];
    if (key==="baseExpression") return [["compare-times-value","後の量 × 倍率"],["compare-divide-times","後の量 ÷ 倍率"],["difference","後の量 − 倍率"]];
    return choices[key];
  }
  function check(q,key,value) {
    const expected=targets[key](q);
    if (!numeric.includes(key)) return expected===value?"":value===""?"empty":key;
    let raw=String(value).normalize("NFKC").trim();
    const suffix=key==="cellArea"?"cm2":["lowerMeasure","upperMeasure","estimateValue"].includes(key)?unit(q).normalize("NFKC"):
      ["outerLength","outerDepth","heightMeasure"].includes(key)?"cm":q.unit||"倍";
    const endings=/\s*(cm[23]?|mL|m|g|倍)(?:\s*)$/i;
    const tail=raw.match(endings);
    if (tail) {
      const wanted=["timesValue","reverseTimes"].includes(key)?"倍":suffix;
      if (tail[1].toLowerCase()!==wanted.toLowerCase()) return "estimateUnitInput";
      raw=raw.slice(0,tail.index).trim();
    }
    const fraction=fractions.parse(raw);
    if (!fraction) return "format";
    const result=fraction[0]/fraction[1];
    if (key==="estimateValue") return result>=lower(q)&&result<=upper(q)?"":result<lower(q)?"tooSmall":"tooLarge";
    if (Math.abs(result-expected)<1e-10) return "";
    if (key==="timesValue"&&Math.abs(result-q.den/q.num)<1e-10) return "flipBase";
    if (key==="reverseTimes"&&Math.abs(result-q.num/q.den)<1e-10) return "flipBase";
    if (key==="baseValue"&&Math.abs(result-compared(q)*q.num/q.den)<1e-10) return "reverseOperation";
    return key;
  }
  return {units,prompts,options,targets,numeric,board,check,lower,upper,compared,role,unit};
})();
if (typeof module==="object"&&module.exports) module.exports=GradeSixEstimatesFractionsData;
