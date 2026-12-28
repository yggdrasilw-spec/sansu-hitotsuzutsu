"use strict";

const StrategyData = (() => {
  const title = "計算の くふう";
  const pair = (numbers, scene = "", tens = false) => ({kind:"pair",numbers,scene,tens});
  const split = (a,b,kind,bridge) => ({kind,numbers:[a,b],bridge});
  const assoc = "tb-o2-add-assoc";
  const parens = "tb-x2-parens-box";
  const addition = "s2-add-column";
  const subtraction = "s2-sub-column";
  const stages = [
    {title:"二つを まとめて 何十を 作る",topics:[assoc,parens],rows:[
      {...pair([26,14,9]),confirmation:[8,22,5]},
      {...pair([7,38,12]),confirmation:[11,24,16]},
      {...pair([23,17,6]),confirmation:[18,22,3]},
    ]},
    {title:"はなれた 数を 先に まとめる",topics:[assoc],rows:[
      {...pair([34,9,16]),confirmation:[27,4,13]},
      {...pair([47,5,13]),confirmation:[36,7,14]},
      {...pair([19,8,21]),confirmation:[25,8,35]},
    ]},
    {title:"何十どうしを 先に たす",topics:[assoc],rows:[
      pair([30,6,20],"赤い ビーズが 30こ、白い ビーズが 6こ、青い ビーズが 20こ。ぜんぶで 何こ？",true),
      pair([4,50,30],"",true),pair([20,40,7],"",true),
    ]},
    {title:"何十と いくつに 分ける",topics:[addition,subtraction],rows:[
      split(46,23,"add",false),split(52,34,"sub",false),split(31,27,"add",false),
    ]},
    {title:"分けて 何十まで たす",topics:[assoc,addition],rows:[
      split(36,15,"add",true),split(58,17,"add",true),split(64,19,"add",true),
    ]},
    {title:"分けて 何十まで ひく",topics:[subtraction],rows:[
      {...split(47,19,"sub",true),confirmation:[56,18]},
      {...split(63,18,"sub",true),confirmation:[72,17]},
      {...split(75,28,"sub",true),confirmation:[84,29]},
    ]},
    {title:"じぶんで たしかめよう",topics:[assoc,addition,subtraction],solo:true,rows:[
      pair([28,17,12]),pair([20,30,40],"",true),split(43,25,"add",false),
      split(67,24,"sub",false),split(57,16,"add",true),split(82,17,"sub",true),
    ]},
  ];
  function practiceRows(q) {
    if (q.kind === "pair") return q.tens ? [pair([10,20,50],"",true),pair([20,7,50],"",true)] :
      [pair([32,5,18]),pair([41,9,26])];
    const numbers = q.kind === "sub" ? (q.bridge ? [[54,18],[72,16]] : [[68,23],[74,32]]) :
      (q.bridge ? [[26,17],[48,15]] : [[34,25],[52,26]]);
    return numbers.map(([a,b])=>split(a,b,q.kind,q.bridge));
  }

  const confirmationRow = q => q.kind==="pair"?pair(q.confirmation):split(...q.confirmation,q.kind,q.bridge);
  const sign = q => q.kind === "sub" ? "−" : "＋";
  const expression = q => q.numbers.join(" "+sign(q)+" ");
  const target = ({kind,numbers:[a,b],bridge}) => !bridge ? b-b%10 : kind === "sub" ? a%10 : 10-a%10;
  const pairOk = (q,p) => p.length === 2 && p.reduce((a,b) => a+b)%10 === 0 &&
    (!q.tens || p.every(n => n%10 === 0));
  const preferredPair = q => [[0,1],[0,2],[1,2]].find(indices => pairOk(q,indices.map(i => q.numbers[i])));
  const instruction = q => q.kind === "pair" ? q.tens ? "何十どうしを 先に たそう。" : "二つを 先に たして、何十を 作ろう。" :
    q.bridge ? "はじめの 数が 何十に なるように、後ろの 数を 分けよう。" : "後ろの 数を 何十と いくつに 分けよう。";
  const spoken = q => [q.scene, q.numbers.join(q.kind === "sub" ? " ひく " : " たす "),instruction(q)].filter(Boolean).join("。");
  function work(q,choice) {
    if (q.kind === "pair") {
      const first = choice.map(i => q.numbers[i]);
      const rest = q.numbers.find((_,i) => !choice.includes(i));
      const middle = first[0]+first[1];
      return {first, middle, rest, end:middle+rest};
    }
    const [a,b] = q.numbers;
    const dir = q.kind === "sub" ? -1 : 1;
    return {used:choice,middle:a+dir*choice,rest:b-choice,end:a+dir*b};
  }
  function operationIssue(q,choice) {
    if (q.kind === "pair") {
      if (choice.length !== 2) return "choose";
      return pairOk(q,choice.map(i => q.numbers[i])) ? "" : q.tens ? "tens" : "make";
    }
    if (!choice || choice === q.numbers[1]) return "divide";
    if (choice !== target(q)) return q.bridge ? "bridge" : "place";
    return "";
  }
  const normalize = raw => String(raw ?? "").normalize("NFKC").trim();
  const number = raw => /^\d{1,3}(?:\s*こ)?$/.test(normalize(raw)) ? parseInt(normalize(raw),10) : NaN;
  function pairChoice(q,raw) {
    const terms = normalize(raw).replace(/^[（(]|[）)]$/g,"").trim().split(/\s*[+、,]\s*|\s+/);
    if (terms.length !== 2 || terms.some(term => !/^\d{1,3}$/.test(term))) return [];
    const first = q.numbers.indexOf(Number(terms[0]));
    const second = q.numbers.findIndex((n,i) => n === Number(terms[1]) && i !== first);
    return first >= 0 && second >= 0 ? [first,second] : [];
  }
  const labels = (q,solo) => [...(solo ? [q.kind === "pair" ? "先に たす 二つ（＋で つなぐ）" : "先に 使う 数"] : []),
    "さいしょの 計算の 答え", "まだ 使って いない 数", "さいごの 答え"];
  function answerIssue(q,raw,solo,choice) {
    let values = raw.map(normalize);
    if (values.slice(1).every(value => !value) && /[,、/]/.test(values[0])) {
      const combined = values[0].split(/\s*[,、/]\s*/);
      if (combined.length === values.length) values = combined;
    }
    if (values.some(value => !value)) return "blank";
    if (solo) {
      const first = values.shift();
      choice = q.kind === "pair" ? pairChoice(q,first) : number(first);
      if (operationIssue(q,choice)) return "method";
    }
    const parsed = values.map(number);
    if (parsed.some(n => !Number.isFinite(n))) return "number";
    const {middle,rest,end} = work(q,choice);
    if (parsed[0] !== middle) return "middle";
    if (parsed[1] !== rest) return "rest";
    if (parsed[2] !== end) return q.kind === "sub" && parsed[2] === middle+rest ? "direction" : "end";
    return "";
  }
  return {title,stages,sign,expression,target,preferredPair,instruction,spoken,work,operationIssue,labels,answerIssue,pairChoice,practiceRows,confirmationRow};
})();

if (typeof module !== "undefined") module.exports = StrategyData;
