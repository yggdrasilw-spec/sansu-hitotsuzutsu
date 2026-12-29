"use strict";

const FractionOperationsData = (() => {
  const mul = "s6-frac-mul";
  const div = "s6-frac-div";
  const mulMeaning = "tb-f6-frac-mul-meaning";
  const divMeaning = "tb-f6-frac-div-meaning";
  const decimal = "tb-f6-frac-dec-mix";
  const stage = (title, topics, phases, rows) => ({title, topics, phases:phases.split(" "), rows});
  const units = {
    "fraction-multiply": {
      title:"分数のかけ算", operator:"×",
      stages:[
        stage("重なった面積を作る", [mulMeaning], "columns rows area", [
          [2,11,3,4], [3,10,4,5], [4,13,2,3],
        ]),
        stage("積の大きさを見当づける", [mulMeaning], "compare answer", [
          [7,11,4,9], [5,12,1,1], [9,14,8,5],
        ]),
        stage("分数に整数をかける", ["tb-f6-frac-mul-int"], "answer reduced", [
          [3,14,7,1], [4,15,9,1], [5,12,8,1],
        ]),
        stage("分子の積と分母の積を分ける", [mul], "numerator denominator answer", [
          [5,8,7,13], [4,11,5,6], [8,9,9,10],
        ]),
        stage("計算の途中で約分する", [mul], "cancel answer", [
          [7,12,8,13], [9,14,7,11], [8,15,21,22],
        ]),
        stage("帯分数と小数を分数に直す", [decimal, mul], "convert answer", [
          [11,6,5,8,"1と5/6"], [7,16,24,10,"","2.4"], [35,10,3,14,"3.5"],
        ]),
        stage("場面からかけ算を選ぶ", [mulMeaning, mul], "operation answer", [
          [5,9,7,10,"","","板の面積は {a} m² です。この板の {b} を使います。使う面積は何 m² ですか。","m²"],
          [9,16,4,3,"","","1 m あたり {a} kg の棒があります。{b} m の重さは何 kg ですか。","kg"],
          [11,15,3,8,"","","{a} L の染料の {b} を別の容器に移します。移す量は何 L ですか。","L"],
        ]),
        stage("新しい問題を自分で解く", [mul, mulMeaning, "tb-f6-frac-mul-int", decimal], "answer", [
          [8,13,5,7], [11,18,6,1], [8,21,7,12], [13,9,3,5,"1と4/9"],
          [11,20,16,10,"","1.6"], [0,1,23,8],
          [13,18,4,7,"","","糸は {a} m あります。その {b} を使うと、使う糸は何 m ですか。","m"],
        ]),
      ],
    },
    "fraction-divide": {
      title:"分数のわり算", operator:"÷",
      stages:[
        stage("分数の長さを一組として測る", [divMeaning], "unit groups answer", [
          [7,10,3,10], [11,12,5,12], [5,8,1,12], [2,11,3,11],
        ]),
        stage("分数を整数で等しく分ける", ["tb-f6-frac-div-int"], "share answer", [
          [4,11,2,1], [3,13,4,1], [5,12,3,1],
        ]),
        stage("商の大きさを見当づける", [divMeaning], "compare answer", [
          [9,16,7,12], [7,13,1,1], [5,11,7,4],
        ]),
        stage("割る数だけ逆数にする", [div], "role reciprocal answer", [
          [5,14,9,11], [7,18,4,3], [13,20,7,10],
        ]),
        stage("かけ算で商を確かめる", [div], "answer inverse", [
          [7,15,14,25], [8,27,16,21], [11,24,5,18],
        ]),
        stage("帯分数と小数を分数に直す", [decimal, div], "convert answer", [
          [19,12,7,9,"1と7/12"], [9,14,28,10,"","2.8"], [18,10,11,15,"1.8"],
        ]),
        stage("場面からわり算を選ぶ", [divMeaning, div], "operation answer", [
          [11,14,4,7,"","","リボンは {a} m あります。{b} m を1本分とすると、何本分の長さがありますか。","本分"],
          [13,21,5,6,"","","{b} m のケーブルの重さは {a} kg です。1 m あたり何 kg ですか。","kg"],
          [7,20,7,15,"","","容器の {b} まで入れると {a} L です。満杯だと何 L ですか。","L"],
        ]),
        stage("新しい問題を自分で解く", [div, divMeaning, "tb-f6-frac-div-int", decimal], "answer", [
          [10,21,5,18], [7,9,6,1], [16,35,8,21], [17,10,5,12,"1と7/10"],
          [7,18,22,10,"","2.2"], [0,1,17,6],
          [17,24,5,8,"","","{a} L の液体は、{b} L 入る容器の何個分ですか。","個分"],
        ]),
      ],
    },
  };
  for (const unit of Object.values(units)) unit.stages.at(-1).solo = true;

  function recoveryRow(row,offset) {
    const next = [...row];
    if (row[4]) {
      const denominator = row[1];
      const whole = Math.floor(row[0]/denominator);
      const numerator = 1+(row[0]%denominator-1+offset)%(denominator-1);
      next[0] = whole*denominator+numerator;
      next[4] = whole+"と"+numerator+"/"+denominator;
      // A mixed number with a small denominator can cycle back sooner.
      next[3] += offset;
    } else if (row[5]) {
      const tenths = 11+(Math.round(Number(row[5])*10)-11+offset)%9;
      next[2] = tenths;
      next[3] = 10;
      next[5] = String(tenths/10);
    } else if (row[0]===0) {
      next[2] += offset;
    } else {
      next[1] += offset;
    }
    return next;
  }

  function practicePhases(q,issue) {
    if (q.story) return ["operation","answer"];
    const conversion = q.convertText ? ["convert"] : [];
    if (q.divides) {
      const role = issue==="multiplyInstead" ? ["role"] : [];
      return [...conversion,...role,"reciprocal","answer"];
    }
    return [...conversion,"numerator","denominator","answer"];
  }

  function gcd(a,b) {
    while (b) [a,b] = [b,a%b];
    return a;
  }
  const equivalent = ([a,b],[c,d]) => a*d === b*c;
  const fraction = ([n,d]) => d === 1 ? String(n) : n+"/"+d;
  const reduced = ([n,d]) => fraction([n/gcd(n,d),d/gcd(n,d)]);

  function problem(unit,row) {
    const [a,b,c,d,left,right,story,answerUnit] = row;
    const divides = unit.operator === "÷";
    const product = divides ? [a*d,b*c] : [a*c,b*d];
    const textA = left || fraction([a,b]);
    const textB = right || fraction([c,d]);
    const unitCount = b*d/gcd(b,d);
    return {
      a,b,c,d, divides, product, textA,textB, answerUnit,
      expression:textA+" "+unit.operator+" "+textB,
      story:story?.replace("{a}",textA).replace("{b}",textB),
      convert:left ? [a,b] : [c,d], convertText:left || right,
      unitCount, total:a*unitCount/b, group:c*unitCount/d,
      cancel:[gcd(a,d),gcd(c,b)],
    };
  }

  function parse(value, unit) {
    let text = value.normalize("NFKC").trim();
    if (unit && text.endsWith(unit.normalize("NFKC"))) {
      text = text.slice(0,-unit.normalize("NFKC").length).trim();
    }
    const mixed = Array.from(text.match(/^(\d{1,6})(?:\s*[と+]\s*|\s+)(\d{1,6})\s*\/\s*(\d{1,6})$/) || [], Number);
    if (mixed.length) {
      const [,whole,n,d] = mixed;
      return d && n < d ? [whole*d+n,d] : null;
    }
    const simple = text.replace(/^(\d{1,6})\s*分の\s*(\d{1,6})$/,"$2/$1")
      .match(/^(\d{1,6})\s*\/\s*(\d{1,6})$/);
    if (simple) return Number(simple[2]) ? [Number(simple[1]),Number(simple[2])] : null;
    const decimal = text.match(/^(\d{0,6})\.(\d{1,6})$/);
    if (decimal) return [Number(decimal[1]+decimal[2]),10**decimal[2].length];
    return /^\d{1,6}$/.test(text) ? [Number(text),1] : null;
  }

  const comparison = q => q.c === q.d ? "same" : ((q.c < q.d) === q.divides ? "larger" : "smaller");
  const choicePhases = {
    compare:[["smaller","元の量より小さい"],["same","元の量と同じ"],["larger","元の量より大きい"]],
    role:[["left","割られる数（左）"],["right","割る数（右）"],["both","両方の数"]],
    operation:[["times","×"],["divide","÷"]],
  };
  function choices(q,phase) {
    if (phase === "cancel") return [
      ["outer","左の分子 "+q.a+" と右の分母 "+q.d],
      ["inner","右の分子 "+q.c+" と左の分母 "+q.b],
      ["bottom","分母どうし "+q.b+" と "+q.d],
    ];
    return choicePhases[phase];
  }
  const targets = {
    columns:q=>q.a, rows:q=>q.c, unit:q=>q.unitCount, groups:q=>q.total, share:q=>q.c,
    area:q=>q.product, compare:comparison, numerator:q=>[q.product[0],1],
    denominator:q=>[q.product[1],1], answer:q=>q.product, reduced:q=>q.product,
    convert:q=>q.convert, role:()=>"right", reciprocal:q=>[q.d,q.c],
    inverse:q=>[q.a,q.b], operation:q=>q.divides ? "divide" : "times",
  };
  function check(q,phase,value) {
    if (phase === "cancel") {
      if (!value) return "empty";
      const index = ["outer","inner"].indexOf(value);
      return index >= 0 && q.cancel[index] > 1 ? "" : value === "bottom" ? "sameSide" : "noCommon";
    }
    const target = targets[phase](q);
    if (typeof target === "number") return value === target ? "" : phase;
    if (typeof target === "string") return value === target ? "" : value ? phase : "empty";
    const number = parse(value,phase === "answer" ? q.answerUnit : "");
    if (!number) return "format";
    if (["reciprocal","convert"].includes(phase) && target[0]%target[1] &&
      !/^\s*(?:\d+\s*\/\s*\d+|\d+\s*分の\s*\d+)\s*$/.test(value.normalize("NFKC"))) return "fractionForm";
    if (!equivalent(number,target)) {
      if (phase === "answer" && q.divides && equivalent(number,[q.a*q.c,q.b*q.d])) return "multiplyInstead";
      if (phase === "answer" && !q.divides && equivalent(number,[q.a*q.d,q.b*q.c])) return "divideInstead";
      return phase;
    }
    if (phase === "reduced" && gcd(...number) !== 1) return "reduce";
    return "";
  }

  const prompts = {
    columns:"横を選び、最初の分数の面積を作ろう。",
    rows:"縦を選び、色をつけた面積に次の分数をかけよう。",
    area:"二つの模様が重なる面積は、全体の何分のいくつ？",
    unit:"二つの長さを同じ目盛りで表そう。使える一番少ない区切りを選ぼう。",
    groups:"一組分の帯を順につなぎ、元の長さの端に合わせよう。",
    share:"元の帯を、割る数と同じ数の等しい部分に分けよう。",
    compare:"右の 数を 1と くらべよう。答えは 左の 数と くらべて？",
    numerator:"分子どうしをかけた数を書こう。",
    denominator:"分母どうしをかけた数を書こう。",
    cancel:"上下から、同じ整数で割れる一組を選ぼう。",
    answer:"答えを書こう。",
    reduced:"約分できない分数か、整数で書こう。",
    convert:"計算の前に、指定された数を分数で書こう。",
    role:"かけ算に直すとき、逆数にするのはどれ？",
    reciprocal:"割る数の逆数を分数で書こう。",
    inverse:"求めた商に割る数をかけると、いくつに戻る？",
    operation:"求めたい量を表す計算はどちら？",
  };

  return {recoveryRow,practicePhases,units, gcd, fraction, reduced, parse, problem, choices, check, prompts, targets};
})();
if (typeof module === "object" && module.exports) module.exports = FractionOperationsData;
