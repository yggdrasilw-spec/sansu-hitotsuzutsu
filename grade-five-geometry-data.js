"use strict";

const GradeFiveGeometryData = (() => {
  const congruence = "tb-g5-congruence";
  const polygon = "tb-g5-polygons";
  const regular = "tb-g5-regular-polygon";
  const pi = "tb-g5-pi";
  const inverse = "tb-g5-circumference-diameter";
  const prompts = {
    rotation: ["基準の A と、動かす 図の P を 見よう。", "まず P を A に 合わせると、場所と向きを 別々に 考えられる。",
      "P を 動かさずに 回すと、同じ 頂点どうしが 近づく向きがある。", "見本。直角に曲がる向きの図は、頂点をそろえて 90度回すと 重なることがある。"],
    reflection: ["頂点から 辺を 順に たどり、回る向きを 見よう。", "回転だけでは 回る順は 変わらない。裏返すと 順が 逆になる。",
      "裏返すときも、合わせた 頂点は その場に のこる。", "見本。紙の文字は 回しても 鏡文字に ならない。裏返すと 向きが 逆に なる。"],
    point: ["印のある頂点に集まる 2本の辺を 見よう。", "長さの違う辺を 目印にして、図を 同じ向きにしたときの 組を 考える。",
      "隣の頂点を 1つずつ 同じ順に たどってみよう。", "見本。向きが違う三角形でも、最も長い辺の向かいにある 頂点どうしは 対応する。"],
    edge: ["辺の 両はしにある 頂点を 見よう。", "2つの端に 対応する頂点を 片方ずつ探そう。",
      "対応する 2つの頂点を 結ぶと、対応する辺に なる。", "見本。A↔P、B↔R なら、辺 AB は 辺 PR と 対応する。"],
    angle: ["印が指す 頂点と、そこから出る 2本の辺を 見よう。", "辺の長さだけでは 角は決まらない。頂点の 開きと、隣り合う辺の 両方を見る。",
      "対応する頂点にある角は 回したり 裏返したりしても 同じ大きさになる。", "見本。角 A が 40度で、頂点 A と R が 対応するとき、角 R も 40度。"],
    fold: ["折る 線の 上と下の 頂点を 見よう。", "その線で 折ると、線から 同じ距離だけ 反対側に移る。",
      "高さが同じでも、折った先の 頂点が 横にずれていないか 見よう。", "見本。紙を折って 2つの角が ぴったり合い、辺の端も一致すれば 重ねられる。"],
    construction: ["まず A からの 距離を 見よう。", "A を中心に、指定された距離の点は すべて 1つの円の上にある。",
      "B からの 距離にも合う点は、2つの円が 交わる位置にある。", "見本。A と B から同じ距離の点は、辺 AB の まん中の 真上や 真下にある。"],
    judge: ["長い辺と短い辺を、両方 比べよう。", "面積が同じでも、辺や角が異なると ぴったり重ならない。",
      "長方形なら、たて・横の 2種類の長さが それぞれ 一致するか調べる。", "見本。2 cm×8 cm と 4 cm×4 cm は 面積が同じでも 合同ではない。"],
    classify: ["辺の印と、角の印を 別々に見よう。", "正多角形は、どの辺の長さも 同じで、どの角の大きさも 同じ。",
      "片方の条件だけに 当てはまる図形がある。", "見本。正方形では 4辺が等しく、4つの角は すべて直角。"],
    orbit: ["点1を 出発点にして、となりの点まで いくつ進むか 数えよう。", "12区切りを 頂点の数で 等分すると、次の頂点までの区切りが分かる。",
      "3つなら 4区切りずつ。この間隔を 最後から 最初に戻る間も 保つ。", "見本。8区切りの円に 4つ置くときは、1・3・5・7 のように 2区切りずつ。"],
    axis: ["円の 中心を 通るか 見よう。", "直径は、中心から 円周までの 半径2本分。",
      "中心を通り、両端とも 円周にある線が 直径。", "見本。中心から外まで 4 cm なら、端から中心を通って反対の端まで 8 cm。"],
    roll: ["回した分だけ、右へ ほどける線を 見よう。", "円が 1回転すると、円のふちを ちょうど1周 転がしたことになる。",
      "ほどいた線に 直径の長さの 印を 順に写し、何本分か 比べる。", "見本。円周のひもは、直径と同じ長さのひもを3本ならべても 少し余る。"],
    piRead: ["直径3本の 印より、帯が 左か右にあるか 見よう。", "円周を直径と比べると、円が大きくなっても 倍率は同じ。",
      "円周は 直径のおよそ 3.14倍。3倍より少し長い。", "見本。直径5 cmなら、およその円周は 15 cmより少し長い。"],
    perimeter: ["与えられたのが 半径か 直径か、単位の前を 見よう。", "円周は 直径のおよそ 3.14倍。半径しかなければ 先に2倍する。",
      "直径×3.14 は 円のふち1周の 長さ。単位は cm。", "見本。直径15 cmなら、15×3.14＝47.1 cm。"],
    diameter: ["分かっている 長さは ふち1周の 長さですか。", "円周は直径の 3.14倍。直径へ戻すのは 逆の計算。",
      "円周÷3.14 ＝ 直径。半径なら このあと 2で割る。", "見本。円周43.96 cmなら、43.96÷3.14＝14 cm。"],
  };
  const choices = (values,seed) => values.map((_,i)=>values[(i+seed)%values.length]);
  const turn = ([x,y],quarter,mirror) => {
    const angle = ((quarter%4)+4)%4;
    const a = mirror ? -x : x;
    return [[a,y],[-y,a],[-a,-y],[y,-a]][angle];
  };

  function congruent(kind,seed) {
    const short=20+seed, long=46+seed%11;
    const source=[[0,0],[long,0],[6+seed%7,short]];
    if (kind==="rotation" || kind==="reflection") {
      const quarter=1+seed%3, mirror=kind==="reflection";
      return {kind, model:{kind:"overlay", source, quarter, mirror}, control:kind,
        prompt:"図Pを 動かし、図Aに ぴったり 重ねよう。"};
    }
    if (["point","edge","angle"].includes(kind)) {
      const index=seed%3, shift=1+seed%2;
      const names=["P","Q","R"].map((_,i)=>["P","Q","R"][(i+shift)%3]);
      const pair=i=>names[i]+names[(i+1)%3];
      return {kind,model:{kind:"match",source,quarter:seed%4,mirror:seed%2===1,names,index,target:kind},
        prompt:(kind==="point"?"印の 頂点":kind==="edge"?"太い 辺":"印の 角")+"に 対応するのは どれ？",
        choices:choices(kind==="edge"?names.map((_,i)=>pair(i)):names,seed),
        answer:kind==="edge"?pair(index):names[index]};
    }
    if (kind==="fold") {
      const match=seed%2===0;
      return {kind,model:{kind:"fold",x:44+seed,y:34+seed%11,other:match?44+seed:60+seed},
        prompt:"線で折ると、2つの 三角形は ぴったり 重なる？",choices:choices(["重なる","重ならない"],seed),
        answer:match?"重なる":"重ならない"};
    }
    if (kind==="construction") {
      const [span,offset,rise]=[[6,3,4],[8,4,3],[6,0,8],[8,0,6]][seed%4];
      const factor=1+Math.floor(seed/4);
      const [base,x,y]=[span,offset,rise].map(value=>value*factor);
      const a=Math.hypot(x,y), b=Math.hypot(base-x,y);
      return {kind,model:{kind:"construction",base,x,y,a,b,factor},prompt:"頂点 C を 置く 点を えらぼう。",
        story:"AB は "+base+" cm。AC は "+a+" cm、BC は "+b+" cm。",control:"construction"};
    }
    const a=seed+2,b=a*3,equal=seed%2===0;
    return {kind,model:{kind:"rectangles",a,b,c:equal?b:a*2,d:equal?a:b/2},
      story:"一方は "+a+" cm × "+b+" cm、もう一方は "+(equal?b:a*2)+" cm × "+(equal?a:b/2)+" cm。",
      prompt:"2つの 長方形は 合同？", choices:choices(["合同","合同ではない"],seed),answer:equal?"合同":"合同ではない"};
  }

  function circumference(kind,seed) {
    if (kind==="classify") {
      const shape=seed%3;
      return {kind,model:{kind:"classify",shape,flip:seed%2===0,scale:.78+(seed%11)*.035},prompt:"この 四角形は 正多角形？",
        story:["辺は すべて 等しく、角は すべて 直角。","辺は すべて 等しい。角には 鋭い角と 鈍い角がある。","となり合う 辺の 長さが 異なる。角は すべて 直角。"][shape],
        choices:choices(["正多角形","正多角形ではない"],seed),answer:shape===0?"正多角形":"正多角形ではない"};
    }
    if (kind==="orbit") {
      const n=[3,4,6][seed%3], start=seed%4;
      return {kind,model:{kind:"orbit",n,start},control:"orbit",
        story:(start+1)+"を 1つ目の 頂点にして、正"+n+"角形を 作ります。",
        prompt:"円周を 同じ 間かくに 分けて、頂点を えらぼう。"};
    }
    if (kind==="axis") {
      const labels=choices(["A","B","C"],seed);
      return {kind,model:{kind:"axis",labels,tilt:seed%3},prompt:"中心を通って 円周の 端から 端まで つなぐ 直径は どの線？",
        choices:choices(["A","B","C"],seed+1),answer:labels[1]};
    }
    const d=2+seed;
    if (kind==="roll") return {kind,model:{kind:"roll",d},control:"roll",
      story:"直径が "+d+" cmの 円が 転がると、ふちが まっすぐな 帯に なります。",
      prompt:"円を 1回転させ、帯の 長さを たしかめよう。"};
    if (kind==="piRead") return {kind,model:{kind:"roll",d,complete:true},story:"直径 "+d+" cmの 円を 1回転させた 帯です。",
      prompt:"円周は 直径の 何倍に 近い？",
      choices:choices(["3.14倍","2倍","4倍"],seed),answer:"3.14倍"};
    const result=Number((d*3.14).toFixed(2));
    const radius=seed%2===0;
    return kind==="perimeter" ? {kind, story:(radius?"半径は "+d/2:"直径は "+d)+" cm。円周率は 3.14を 使います。",
      prompt:"円周は 何 cm？", answer:result,unit:"cm"} :
      {kind,story:"円周は "+result+" cm。円周率は 3.14を 使います。",
        prompt:"直径は 何 cm？",answer:d,unit:"cm"};
  }

  const stage=(title,topics,create,pairs,solo=false)=>({title,topics,solo,create,pairs,rows:pairs.map(args=>create(...args))});
  const set=(title,topics,create,kind,seeds)=>stage(title,topics,create,seeds.map(seed=>[kind,seed]));
  const G=(title,kind,seeds)=>set(title,[congruence],congruent,kind,seeds);
  const C=(title,topics,kind,seeds)=>set(title,topics,circumference,kind,seeds);
  const courses={
    congruence:{title:"合同な図形",stages:[
      G("動かして 回して 重ねる","rotation",[1,2,3]),
      G("裏返して 重ねる","reflection",[4,5,6]),
      G("対応する 頂点を 見つける","point",[7,8,9]),
      stage("対応する 辺と 角を 見つける",[congruence],congruent,[["edge",10],["angle",11],["edge",12],["angle",13]]),
      G("線で 折って たしかめる","fold",[14,15,16]),
      G("2つの 長さから 頂点を 決める","construction",[16,17,19]),
      stage("別の 問題で 合同を たしかめる",[congruence],congruent,[["judge",18],["judge",19],["angle",20],["edge",21]],true),
    ]},
    "circle-perimeter":{title:"正多角形と円周の長さ",stages:[
      C("等しい 辺と 角を 見分ける",[polygon,regular],"classify",[1,2,3]),
      C("円周に 頂点を 等間かくで 置く",[regular],"orbit",[4,5,6]),
      C("中心を 通る 直径を えらぶ",[inverse],"axis",[7,8,9]),
      C("円周を ほどいて 長さを くらべる",[pi],"roll",[10,11,12]),
      C("円周が 直径の 何倍か 調べる",[pi],"piRead",[13,14,15]),
      stage("円周や 直径を 計算する",[pi,inverse],circumference,[["perimeter",16],["perimeter",17],["diameter",18]]),
      stage("別の 問題で 形と 円周を たしかめる",[regular,pi,inverse],circumference,
        [["classify",19],["orbit",20],["perimeter",21],["diameter",22]],true),
    ]},
  };
  function variant(stage,index,recovery) {
    const [kind,original]=stage.pairs[index];
    const shift=recovery==="practice" ? 17 : 22;
    return stage.create(kind,original+shift);
  }

  return {courses,prompts,turn,variant};
})();
if (typeof module!=="undefined") module.exports=GradeFiveGeometryData;
