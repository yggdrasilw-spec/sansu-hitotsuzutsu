
"use strict";

const RelationData = (() => {
  const remainder = (n, d, kind, noun = "チップ", complete = false) => {
    const q = Math.floor(n/d), r = n%d;
    const share = kind === "share";
    return {n,d,q,r,share,kind,noun,shownGroups:q-Number(!complete),story: share
      ? noun+"が "+n+"こ あります。"+d+"人に 同じ数ずつ、できるだけ 多く 配ります。"
      : noun+"が "+n+"こ あります。"+d+"こずつ 組に します。"};
  };
  const scene = (n, d, kind, noun) => ({
    ...remainder(n,d,kind,noun),
    story: noun+"が "+n+"まい あります。1つの ふくろに "+d+"まいまで 入ります。",
  });
  const expression = (op,a,b,blank,noun) => {
    const total = op === "+" ? a+b : a*b;
    const roles = op === "+" ? ["はじめ","ふえた分","あと"] : ["一組分","組の数","全部"];
    const units = op === "+" ? ["まい","まい","まい"] : ["こ","組","こ"];
    const known = [a,b,total].map((value,i) => i===blank ? (units[i]==="組"?"何組か":units[i]==="まい"?"何まいか":"何こか") : value+units[i]);
    const story = op === "+"
      ? noun+"が はじめに "+known[0]+" あり、"+known[1]+" ふえました。"+(blank===2 ? "あとの 数は まだ わかりません。" : "あとで "+known[2]+"に なりました。")
      : noun+"を 同じ数ずつ 組に します。"+(blank===0 ? "一組分は まだ わかりません。" : "一組に "+known[0]+"ずつ 入れます。")+
        known[1]+" できます。"+(blank===2 ? "全部の 数は まだ わかりません。" : "全部で "+known[2]+" です。");
    const question = op === "+" ? ["はじめの 数","ふえた 数","あとの 数"][blank] : ["一組分の 数","組の 数","全部の 数"][blank];
    return {op,values:[a,b,total],blank,roles,units,story:story+" "+question+"を もとめます。"};
  };

  const rem = remainder;
  const sum = (...args) => expression("+",...args);
  const product = (...args) => expression("×",...args);
  const stage = (title,topics,steps,rows,solo=false) => ({title,topics,steps,rows,solo});
  const courses = {
    "division-remainder": {
      title:"あまりのあるわり算",
      prerequisite:["division","わり算を おさらい"],
      stages:[
        stage("同じ大きさの 組を 作る",["b-quotient","b-remainder"],["group","quotient","remainder"],
          [rem(14,3,"group"),rem(17,5,"group","木の輪"),rem(8,4,"group","カラーボタン")]),
        stage("同じ数ずつ 配って 残りを 見る",["b-remainder"],["share","quotient","remainder"],
          [rem(11,4,"share","星のシール"),rem(13,3,"share","色紙の花"),rem(16,5,"share","木の玉")]),
        stage("あまりで もう一組 作れるか",["b-quotient","b-remainder"],["judge","quotient","remainder"],
          [rem(22,5,"judge"),rem(19,4,"judge","チップ",true),rem(15,5,"judge")]),
        stage("かけ算と たし算で たしかめる",["b-quotient","b-remainder","tb-o3-check-strategy"],["quotient","remainder","used","whole"],
          [rem(26,7,"calc"),rem(31,6,"calc"),rem(45,8,"calc")]),
        stage("あまりを どうするか 決める",["b-ceiling","b-quotient"],["quotient","remainder","context"],
          [scene(23,4,"full","名札"),scene(23,4,"all","名札"),scene(34,6,"all","作品カード"),scene(30,6,"all","案内カード")]),
        stage("自分で たしかめよう",["b-quotient","b-remainder","b-ceiling"],["quotient","remainder","context"],[
          {...rem(38,7,"calc"),steps:["quotient","remainder","used","whole"]},
          {...rem(27,8,"share","色タイル"),steps:["quotient","remainder"]},
          {...rem(54,9,"calc"),steps:["quotient","remainder"]},
          scene(25,8,"full","展示カード"),scene(29,7,"all","展示カード"),
          {...rem(4,6,"calc"),steps:["quotient","remainder"]},
        ],true),
      ],
    },
    "unknown-equation": {
      title:"□を使った式",
      prerequisite:["diagram","帯の 図を おさらい"],
      stages:[
        stage("□に する 量を えらぶ",["tb-x3-diagram-expression","tb-x3-box-expression"],["role","equation","answer"],
          [sum(14,8,2,"色シール"),sum(16,9,1,"写真"),sum(12,13,0,"はがき")]),
        stage("はじめと ふえた分を 入れかえて 考える",["tb-x3-box-expression"],["role","equation","inverse","answer"],
          [sum(19,7,0,"整理カード"),sum(19,7,1,"整理カード"),sum(24,9,0,"案内札")]),
        stage("一組分・組の数・全部を 式にする",["tb-x3-diagram-expression","tb-x3-box-expression"],["role","equation","inverse","answer"],
          [product(6,4,2,"木の輪"),product(7,3,1,"色タイル"),product(5,8,0,"紙の葉")]),
        stage("図から 式へ うつす",["tb-x3-diagram-expression","tb-x3-box-expression"],["write","answer"],
          [sum(27,16,1,"展示用の紙"),product(8,7,0,"丸いバッジ"),product(9,2,1,"リボン")]),
        stage("自分で たしかめよう",["tb-x3-box-expression","tb-x3-diagram-expression"],["role","write","answer"],
          [sum(33,12,0,"引きかえ券"),sum(21,17,1,"知らせの紙"),sum(26,15,2,"作品の札"),
           product(4,9,0,"積み木"),product(3,8,1,"木の実"),product(7,5,2,"窓のかざり")],true),
      ],
    },
  };

  function recoveryQuestion(stage,original,offset,practiceStep) {
    let next;
    if (isRemainder(original)) {
      const d = 2+(original.d-2+offset)%8;
      const q = original.q===0 ? 0 : 1+(original.q-1+offset)%8;
      const r = original.r===0 ? 0 : 1+(original.r-1+offset)%(d-1);
      const n = d*q+r;
      next = ["all","full"].includes(original.kind) ? scene(n,d,original.kind,"工作カード") :
        remainder(n,d,original.kind,"色チップ");
    } else {
      const [a,b] = original.values;
      const change = value => original.op==="+" ? value+offset : 2+(value-2+offset)%8;
      next = expression(original.op,change(a),change(b),original.blank,original.op==="+"?"色紙":"丸いタイル");
    }
    let route = steps(stage,original);
    if (practiceStep) {
      if (isRemainder(original) && ["quotient","remainder"].includes(practiceStep)) {
        route = [original.share?"share":"group",practiceStep];
      } else if (practiceStep==="context") {
        route = ["quotient","remainder","context"];
      } else {
        route = [practiceStep];
      }
    }
    return {...next,steps:route};
  }

  const isRemainder = p => p.d !== undefined;
  const steps = (stage,p) => p.steps || stage.steps;
  const blankSymbol = (p,i) => i===p.blank ? "□" : p.values[i];
  const equation = (p, fill=false) =>
    (fill?p.values[0]:blankSymbol(p,0))+" "+p.op+" "+(fill?p.values[1]:blankSymbol(p,1))+" ＝ "+(fill?p.values[2]:blankSymbol(p,2));

  function options(p,step) {
    if (step === "judge") return [
      ["stop","これで 全部の 組が できた"],
      ["more","まだ もう一組 作れる"],
    ];
    if (step === "role") return p.roles.map((label,i)=>[String(i),label]);
    if (step === "equation") {
      // Every choice uses the two quantities from the story, including distractors.
      const known = p.values.filter((_,i)=>i!==p.blank);
      return p.roles.map((_,blank)=>{
        const cells = known.slice();
        cells.splice(blank,0,"□");
        return [String(blank),cells[0]+" "+p.op+" "+cells[1]+" ＝ "+cells[2]];
      }).sort(([a],[b])=>(Number(a)+known[0])%3-(Number(b)+known[0])%3);
    }
    if (step === "inverse") return [["＋","たし算"],["−","ひき算"],["×","かけ算"],["÷","わり算"]];
    return null;
  }

  function target(p,step) {
    if (isRemainder(p)) return {
      group:p.q, share:p.q, quotient:p.q, remainder:p.r, judge:p.n-p.d*p.shownGroups>=p.d?"more":"stop",
      used:p.d*p.q, whole:p.n, context:p.q+Number(p.kind==="all" && p.r>0),
    }[step];
    return {
      role:String(p.blank), equation:String(p.blank), inverse:p.blank===2 ? (p.op==="+"?"＋":"×") : (p.op==="+"?"−":"÷"),
      answer:p.values[p.blank],
    }[step];
  }

  function number(text,unit) {
    const value = text.normalize("NFKC").replace(/\s/g,"");
    const match = /^(\d+)(こ|個|まい|枚|組|つ)?$/.exec(value);
    if (!match || (match[2] && ({個:"こ",枚:"まい"}[match[2]] || match[2]) !== unit)) return null;
    return Number(match[1]);
  }
  function checkEquation(p,text) {
    const compact = text.normalize("NFKC").replace(/\s/g,"").replace(/[*x]/gi,"×").replace(/−/g,"-").replace(/\//g,"÷");
    const parts = /^(\d+|□)([+×÷-])(\d+|□)=(\d+|□)$/.exec(compact);
    if (!parts || (compact.match(/□/g)||[]).length!==1) return "format";
    const actual = [parts[1],parts[3],parts[4]].map(value=>value==="□"?value:Number(value));
    const expected = p.values.map((_,i)=>blankSymbol(p,i));
    const correct = actual[2]===expected[2] &&
      (actual[0]===expected[0] && actual[1]===expected[1] || actual[0]===expected[1] && actual[1]===expected[0]);
    return parts[2]===p.op && correct ? "" : "relation";
  }
  return {recoveryQuestion,courses,isRemainder,steps,equation,target,options,number,checkEquation};
})();
if (typeof module !== "undefined") module.exports = RelationData;
