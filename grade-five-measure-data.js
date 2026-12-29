"use strict";

const GradeFiveMeasureData = (() => {
  const unitRef = "tb-r5-unitize-per1";
  const unitValue = "s5-unit";
  const speedTopic = "s5-speed";
  const speedThree = "tb-r5-speed-three";
  const areaTopic = "s5-triangle";
  const names = ["A","B","同じ"];
  const order = (choices,seed) => choices.map((_,i)=>choices[(i+seed)%choices.length]);
  const equation = (answer,other,seed) => ({answer,choices:order([answer,other],seed)});
  const compare = (a,b) => a===b?"同じ":a>b?"A":"B";

  const hints = {
    densityTrace: ["同じ 大きさの ますへ、人を 1人ずつ 入れよう。", "ますの 大きさは どちらも 1 m²。入れた 人数だけを くらべる。", "ますの 広さが 同じなら、人が 多いほうが こんでいる。", "見本。1 m²に 1人の 部屋と、1 m²に 2人の 部屋。後の 部屋が こんでいる。"],
    density: ["同じ 広さに そろえたときの 人数を 見よう。", "人数も 広さも ちがうときは、1 m²に 平均何人かを 比べる。",
      "1 m²あたりの 人数が 多いほうが こんでいる。人数 ÷ 広さ。",
      "見本。6 m²に 9人なら 1 m²に 1.5人。4 m²に 8人なら 1 m²に 2人。後のほうが こんでいる。"],
    perArea: ["「1 m²あたり」は、広さを 1に そろえること。", "人数を、同じ 広さの ますに 平均で 分ける。",
      "人数 ÷ 何 m²か ＝ 1 m²あたりの 人数。", "見本。8 m²に 12人。12 ÷ 8 ＝ 1.5人/m²。"],
    perPerson: ["「1人あたり」は、人数を 1に そろえること。", "1人が使える 広さを 知りたいので、広さを 人数で 分ける。",
      "広さ ÷ 人数 ＝ 1人あたりの 広さ。小さいほど こんでいる。",
      "見本。8人で 12 m²なら 1.5 m²/人。4人で 8 m²なら 2 m²/人。前のほうが こんでいる。"],
    motion: ["2つの 車が 進んだ 距離を、同じ 時刻で 見よう。", "同じ 秒数を 進めて、目盛を 何こ 通ったか 比べる。",
      "同じ 時間なら、先まで 進んだほうが はやい。", "見本。同じ 4秒で 12 mと 16 m。16 mの 車のほうが はやい。"],
    speed: ["1秒あたり、または 1分あたりの 道のりを 聞かれている。", "いくつ分かの 時間から、時間1つ分の 道のりに 分ける。",
      "道のり ÷ 時間 ＝ 速さ。単位も「何あたり」を 見よう。", "見本。8秒で 36 m。36 ÷ 8 ＝ 4.5 m/秒。"],
    convert: ["秒・分・時と、m・kmの どこが 変わるか 見よう。", "1分は 60秒、1時間は 60分、1 kmは 1000 m。",
      "m/秒から m/分なら 60秒ぶん。km/時から m/分なら mに直してから 60分に分ける。",
      "見本。2 m/秒は 1分で 120 m。だから 120 m/分。"],
    distance: ["1分ぶんの 道のりと、進んだ 分数を 見つけよう。", "時間が 2倍なら、同じ 速さで 進む 道のりも 2倍。",
      "速さ × 時間 ＝ 道のり。", "見本。分速65 mで 8分なら、65 × 8 ＝ 520 m。"],
    time: ["全部の 道のりの 中に、1分ぶんが いくつあるかを 考える。", "1分に進む 道のりを 1まとまりとして 数える。",
      "道のり ÷ 速さ ＝ 時間。", "見本。480 mを 分速60 mで 進むと 480 ÷ 60 ＝ 8分。"],
    height: ["決められた 底辺と、向かい側の 頂点や 辺を 見よう。", "高さは、底辺の 方向に 直角な 距離。外側なら 底辺を のばす。",
      "底辺と 直角に 交わる 線を さがそう。", "見本。底辺が ななめの 図でも、高さは 底辺と 直角。紙の 上下の向きで 決めない。"],
    cut: ["切り取る のは どの 部分かな。", "同じ 三角形を 反対側に ずらすと、重なりも すき間も できない。",
      "移した先で 長方形。横は 底辺、たては 高さと 同じ。",
      "見本。底辺11 cm、高さ4 cmなら、変形した 長方形は 11 × 4 ＝ 44 cm²。"],
    double: ["元の 三角形と 同じ 三角形を もう1枚 使おう。", "1枚を 回して 辺を そろえると、2枚で 1つの 平行四辺形。",
      "平行四辺形の 半分が、元の 三角形1枚の 面積。", "見本。底辺9 cm、高さ8 cmの 三角形は 9×8÷2＝36 cm²。"],
    para: ["底辺と 直角に 測った 高さを 使おう。", "端の 三角形を 移すと、横が 底辺、たてが 高さの 長方形。",
      "底辺 × 高さ ＝ 面積。", "見本。底辺11 cm、高さ6 cmなら 66 cm²。"],
    triArea: ["底辺に 直角な 高さを 見よう。", "合同な 三角形を 2枚合わせた 平行四辺形の 半分。",
      "底辺 × 高さ ÷ 2 ＝ 面積。", "見本。底辺13 cm、高さ4 cmなら 13×4÷2＝26 cm²。"],
    trapArea: ["平行な 2つの 辺と、その間の 高さを 見よう。", "同じ 台形を 回して 合わせると、上底＋下底が 底辺になる。",
      "（上底＋下底）×高さ÷2。", "見本。上底4 cm、下底10 cm、高さ7 cmなら (4＋10)×7÷2＝49 cm²。"],
    kiteArea: ["2本の 対角線が 交わる ところを 見よう。", "周りに 長方形を 作ると、ひし形の 外の 部分と 中の 部分が 半分ずつになる。",
      "対角線 × もう1本の対角線 ÷ 2。", "見本。対角線9 cmと 8 cmなら 9×8÷2＝36 cm²。"],
    composite: ["ほしい 部分と、かけている 部分を 別に 見よう。", "長方形2つに 分けても、大きな 長方形から かけた分を 引いてもよい。",
      "外側の 面積から、かけている 部分だけを 引く。", "見本。10 cm×8 cmの 外枠から 2 cm×3 cmが 欠けると 80−6＝74 cm²。"],
    sameBase: ["2つの 底辺は 同じ。高さを くらべよう。", "底辺が 同じなら、高さが 2倍になると 面積も 2倍。",
      "三角形なら 底辺×高さの 半分だから、底辺を 固定しても 同じ 関係。",
      "見本。底辺9 cmで 高さが 2 cmから 6 cmになると、面積は 9 cm²から 27 cm²。"],
  };

  function measure(kind,seed,solo=false) {
    const base=4+seed, rate=3+seed%7, seconds=4+seed%6;
    if (kind==="densityTrace") return {kind, guided:true, control:"densityTrace", model:{family:"measure",kind:"densityTrace"},
      story:"AとBの ますは、どちらも 1 m²です。",
      prompt:"Aに 1人、Bに 2人。人を ますに 入れて くらべよう。"};
    if (["density","perArea","perPerson"].includes(kind)) {
      const a=3+seed%4, b=seed%4===0?a:a+2;
      const na=a*rate, nb=b*(rate+(seed%3)-1);
      const person=kind==="perPerson";
      const first={label:"A",area:a,people:na}, second={label:"B",area:b,people:nb};
      const people=2+seed%4;
      const m=kind==="density"?{first,second}:{first:person?{label:"A",area:people*rate,people}:{label:"A",area:a,people:na}};
      const model=solo?null:kind==="perArea" ?
        {family:"measure",kind:"unit-tape",count:a,total:na,division:"m²",quantity:"人"} :
        {family:"measure",kind:"density",perPerson:person,...m};
      if (kind==="density") return {kind,model,story:"Aは "+a+" m²に "+na+"人。Bは "+b+" m²に "+nb+"人。",
        prompt:"どちらが こんでいる？",choices:order(names,seed),answer:compare(na*b,nb*a)};
      const f=m.first;
      return {kind,model,story:f.people+"人が、"+f.area+" m²の 作業室を 使っています。",
        prompt:person?"1人あたりの 広さは？":"1 m²あたりの 人数は？",
        answer:person?f.area/f.people:f.people/f.area,unit:person?"m²/人":"人/m²",
        equation:equation(person?f.area+" ÷ "+f.people:f.people+" ÷ "+f.area,
          person?f.people+" ÷ "+f.area:f.area+" ÷ "+f.people,seed)};
    }
    if (kind==="motion") {
      const other=rate+(seed%3)-1;
      return {kind,model:{family:"measure",kind:"motion",seconds,rate,other},control:"motion",
        story:"AとBが 同時に 出発します。時間を 1秒ずつ 進めます。",
        prompt:seconds+"秒まで 進めて、同じ時間の 道のりを くらべよう。",answer:compare(rate,other)};
    }
    const perSecond=seed%2===0;
    const speed=perSecond?rate:30+seed;
    const time=perSecond?seconds:base;
    const distance=speed*time;
    if (kind==="speed") {
      return {kind, model:solo?null:{family:"measure",kind:"unit-tape",count:time,total:distance,division:perSecond?"秒":"分",quantity:"m"},
        story:distance+" mを "+time+(perSecond?"秒":"分")+"で 進みます。", prompt:"速さは いくつ？",
        answer:speed, unit:perSecond?"m/秒":"m/分", equation:equation(distance+" ÷ "+time,time+" ÷ "+distance,seed)};
    }
    if (kind==="convert") {
      const km=seed%3===2?rate*6:null;
      const compareRate=seed%3===0?rate*60:null;
      const model=solo?null:{family:"measure",kind:"speed-conversion",rate,km,compareRate};
      if (compareRate!==null) {
        return {kind,model,story:"Aは "+rate+" m/秒。Bは "+compareRate+" m/分。",
          prompt:"どちらが はやい？", choices:order(names,seed),answer:"同じ"};
      }
      if (km===null) return {kind,model,story:"速さは "+rate+" m/秒です。",prompt:"m/分に 直すと？",
        unit:"m/分",answer:rate*60,equation:equation(rate+" × 60",rate+" ÷ 60",seed)};
      return {kind,model,story:"速さは "+km+" km/時です。",prompt:"m/分に 直すと？",unit:"m/分",
        answer:km*1000/60,equation:equation(km*1000+" ÷ 60",km*1000+" × 60",seed)};
    }
    return kind==="distance" ?
      {kind,story:"分速 "+speed+" mの 台車が "+time+"分 進みます。",prompt:"進む 道のりは？",unit:"m",
        model:solo?null:{family:"measure",kind:"distance-tape",speed,duration:time},
        answer:distance,equation:equation(speed+" × "+time,speed+" ÷ "+time,seed)} :
      {kind,story:distance+" mを 分速 "+speed+" mで 進みます。",prompt:"かかる 時間は？",
        model:solo?null:{family:"measure",kind:"minute-tape",distance,speed,duration:time},
        unit:"分",answer:time,equation:equation(distance+" ÷ "+speed,distance+" × "+speed,seed)};
  }

  function area(kind,seed,solo=false) {
    const b=6+seed, h=3+seed%7, short=2+seed%5;
    const outside=seed%2===1, rotation=[0,-25,25][seed%3];
    if (kind==="height") return {kind,guided:seed===0,model:{family:"measure",kind,b,h,outside,rotation,answer:seed%3,trace:seed===0},
      prompt:seed===0?"底辺から まっすぐ 上へ。直角の 印が ある 線を たどろう。":"太い 辺を 底辺に するとき、高さは どの 線？", control:"height"};
    if (kind==="cut" || kind==="double") return {kind,model:{family:"measure",kind,b,h},control:kind,
      story:"底辺 "+b+" cm、高さ "+h+" cmの "+(kind==="cut"?"平行四辺形":"三角形")+"です。",
      prompt:kind==="cut"?"端を 切り取って、長方形に 変えよう。":"同じ 三角形を 置いて、平行四辺形を 作ろう。"};
    const m={family:"measure",kind,b,h,short,rotation,outside};
    const facts = {
      para:["平行四辺形。底辺 "+b+" cm、高さ "+h+" cm。",b*h,b+" × "+h,b+" × "+h+" ÷ 2"],
      triArea:["三角形。底辺 "+b+" cm、高さ "+h+" cm。",b*h/2,b+" × "+h+" ÷ 2",b+" × "+h],
      trapArea:["台形。上底 "+short+" cm、下底 "+b+" cm、高さ "+h+" cm。",(short+b)*h/2,
        "("+short+" ＋ "+b+") × "+h+" ÷ 2","("+short+" ＋ "+b+") × "+h],
      kiteArea:["ひし形。対角線は "+b+" cmと "+h+" cm。",b*h/2,b+" × "+h+" ÷ 2",b+" × "+h],
      composite:["外側は "+b+" cm × "+(h+2)+" cm。右上の "+short+" cm × 2 cmが かけています。",b*(h+2)-2*short,
        b+" × "+(h+2)+" − "+short+" × 2",b+" × "+(h+2)+" ＋ "+short+" × 2"],
      sameBase:["2つの 三角形の 底辺は どちらも "+b+" cm。Aの 高さは "+h+" cm、Bは その 2倍。",
        b*h,b+" × ("+h+" × 2) ÷ 2",b+" × "+h+" ÷ 2"],
    };
    const [story,answer,rule,bad]=facts[kind];
    return {kind,story,answer,model:solo?null:m,unit:"cm²",
      prompt:kind==="sameBase"?"Bの 三角形の 面積は？":"面積は いくつ？",equation:equation(rule,bad,seed)};
  }

  const stage=(title,topics,create,pairs,solo=false)=>({title,topics,create,pairs,solo,rows:pairs.map(pair=>create(...pair,solo))});
  const M=(title,topics,kind,seeds)=>stage(title,topics,measure,seeds.map(seed=>[kind,seed]));
  const A=(title,kind,seeds)=>stage(title,[areaTopic],area,seeds.map(seed=>[kind,seed]));
  const courses={
    "unit-speed":{title:"単位量あたりの大きさ（速さ）",stages:[
      stage("同じ 広さに そろえて くらべる",[unitRef,unitValue],measure,[["densityTrace",0],["density",8],["density",6]]),
      M("1 m²あたりの 人数",[unitRef,unitValue],"perArea",[7,8,9]),
      M("1人あたりの 広さ",[unitRef,unitValue],"perPerson",[10,11,12]),
      M("同じ 時間だけ 車を 進める",[unitRef,speedTopic],"motion",[13,14,15]),
      M("1秒・1分あたりの 道のり",[unitValue,speedTopic],"speed",[16,17,18]),
      M("速さの 単位を そろえる",[speedTopic,speedThree],"convert",[19,20,21]),
      M("速さと 時間から 道のりを 求める",[speedThree],"distance",[22,23,24]),
      M("道のりと 速さから 時間を 求める",[speedThree],"time",[25,26,27]),
      stage("別の 問題で 1あたりを たしかめる",[unitValue,speedTopic,speedThree],measure,
        [["density",28],["perPerson",29],["speed",30],["convert",31],["distance",32],["time",33]],true),
    ]},
    "polygon-area":{title:"四角形と三角形の面積",stages:[
      A("底辺に 直角な 高さを さがす","height",[0,2,3]),
      A("平行四辺形を 長方形に 変える","cut",[4,5,6]),
      A("平行四辺形の 面積","para",[7,8,9]),
      A("三角形を 2枚 合わせる","double",[10,11,12]),
      A("底辺と 高さから 三角形の 面積","triArea",[13,14,15]),
      A("台形の 面積","trapArea",[16,17,18]),
      A("ひし形の 面積","kiteArea",[19,20,21]),
      stage("かけた 形と、同じ 底辺の 形",[areaTopic],area,[["composite",22],["composite",23],["sameBase",24],["sameBase",25]]),
      stage("別の 図形で 面積を たしかめる",[areaTopic],area,
        [["height",26],["para",27],["triArea",28],["trapArea",29],["kiteArea",30],["composite",31]],true),
    ]},
  };

  function variant(stage,index,recovery) {
    const [kind,original]=stage.pairs[index];
    if (stage===courses["polygon-area"].stages[0]) {
      const practice=recovery==="practice";
      const item=area(kind,original+(practice?31:56));
      // Keep the alternate triangles legible and move the perpendicular to a different choice.
      item.model={...item.model,b:(practice?10:12)+index,h:(practice?6:8)+index};
      return item;
    }
    return stage.create(kind,original+(recovery==="practice"?30:54),recovery==="retry");
  }

  const units={
    "人/m²":/(?:人\s*(?:[\/／]|毎)\s*m2|人\s*毎\s*平方メートル)$/i,
    "m²/人":/(?:m2|平方メートル)\s*(?:[\/／]|毎)\s*人$/i,
    "m/秒":/(?:m|メートル)\s*(?:[\/／]|毎)\s*秒$/i,
    "m/分":/(?:m|メートル)\s*(?:[\/／]|毎)\s*分$/i,
    "m":/(?:m|メートル)$/i,
    "分":/分$/,
    "cm²":/(?:cm2|cm\^2|平方センチメートル)$/i,
  };
  return {courses,hints,variant,units};
})();
if (typeof module!=="undefined") module.exports=GradeFiveMeasureData;
