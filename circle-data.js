"use strict";

const CircleData = (() => {
  const circleTopic = "tb-g3-circle-elements";
  const sphereTopic = "tb-g3-sphere";
  const title = "円と球";
  const names = ["ア", "イ", "ウ"];
  const radians = degrees => degrees * Math.PI / 180;
  const point = ([x, y], radius, turn) =>
    [x + radius * Math.cos(radians(turn)), y + radius * Math.sin(radians(turn))];
  const normTurn = angle => (angle % 360 + 360) % 360;
  const sectionRadius = (radius, offset) => Math.sqrt(radius ** 2 - offset ** 2);
  const geometry = (kind, radius, turn, correct) => ({kind, radius, turn, correct});
  const length = (diameter, turn) => ({kind:"length", diameter, turn, correct:diameter/2});
  const compass = (radius, start, widths) => ({kind:"compass", radius, start, widths, correct:widths.indexOf(radius)});
  const ball = (kind, correct, flip = false) => ({kind, correct, flip});
  const silhouettes = (correct, ballRadius, tubeRadius, tubeHeight) =>
    ({kind:"silhouettes", correct, ballRadius, tubeRadius, tubeHeight});
  const stages = [
    {title:"円の 中心を さがす", topics:[circleTopic], rows:[
      geometry("center",72,18,1), geometry("center",82,-58,0), geometry("center",64,112,2),
    ]},
    {title:"半径を 回して くらべる", topics:[circleTopic], rows:[
      geometry("radius",79,28,2), geometry("radius",65,-7,0), geometry("radius",84,46,1),
    ]},
    {title:"中心を 通る 直径を さがす", topics:[circleTopic], rows:[
      geometry("diameter",71,20,1), geometry("diameter",84,60,2), geometry("diameter",65,-34,0),
    ]},
    {title:"直径を 半径二つに 分ける", topics:[circleTopic], rows:[
      length(14,18), length(26,-48), length(18,34),
    ]},
    {title:"コンパスで 円を かく", topics:[circleTopic], rows:[
      compass(3,-90,[2,3,4]), compass(5,0,[5,4,3]), compass(4,90,[3,5,4]),
    ]},
    {title:"球の 切り口を くらべる", topics:[sphereTopic], rows:[
      ball("solid",1), ball("slice",0), ball("largest",1),
    ]},
    {title:"じぶんで たしかめよう", topics:[circleTopic,sphereTopic], solo:true, rows:[
      geometry("center",77,-121,0), geometry("radius",73,62,1), geometry("diameter",80,-60,2),
      length(34,53), compass(6,180,[5,4,6]), ball("solid",0,true), ball("largest",0,true),
    ]},
    {title:"上と 横から 見て、球を さがす", topics:[sphereTopic], next:"circle/9", rows:[
      silhouettes(1,36,36,93), silhouettes(0,43,35,60), silhouettes(1,32,40,49),
    ]},
    {title:"形の 見え方を じぶんで たしかめる", topics:[sphereTopic], solo:true, rows:[
      silhouettes(0,38,38,82), silhouettes(1,44,31,48), silhouettes(0,34,43,55),
    ]},
  ];
  const choices = p => {
    switch (p.kind) {
      case "silhouettes": return names.slice(0,2);
      case "length": return [];
      case "compass": return p.widths.map(n => n+" cm");
      case "solid": return p.flip ? ["立体の 球","平らな 円"] : ["平らな 円","立体の 球"];
      case "slice": return ["円","四角形"];
      case "largest": return p.flip ? ["中心を 通る","中心から ずれる"] : ["中心から ずれる","中心を 通る"];
      default: return names;
    }
  };

  function readAnswer(p, raw) {
    const value = raw.normalize("NFKC").trim().replace(/\s+/g, "");
    if (p.kind==="length" || p.kind==="compass") {
      const integer = /^(\d+)(?:cm|センチ(?:メートル)?|せんち(?:めーとる)?)?$/i.exec(value);
      if (!integer) return null;
      const number = Number(integer[1]);
      if (!Number.isSafeInteger(number)) return null;
      return p.kind==="compass" ? p.widths.indexOf(number) : number;
    }
    const aliases = [
      ["ア","あ","A","1"], ["イ","い","B","2"], ["ウ","う","C","3"],
    ];
    const numbered = aliases.findIndex(group => group.includes(value.toUpperCase()));
    if (numbered>=0 && numbered<choices(p).length) return numbered;
    const words = {
      "立体の球": ["球","きゅう","りったいのきゅう"],
      "平らな円": ["円","えん","たいらなえん"],
      "円": ["えん"],
      "四角形": ["しかくけい","四角","しかく"],
      "中心を通る": ["中心","ちゅうしん","ちゅうしんをとおる"],
      "中心からずれる": ["ずれる","ちゅうしんからずれる"],
    };
    const found = choices(p).findIndex(label => {
      const compact = label.replace(/\s+/g,"");
      return compact===value || words[compact]?.includes(value);
    });
    return found<0 ? null : found;
  }

  function error(p, answer, traced = false) {
    if (answer===null) return "blank";
    if (answer===p.correct) return p.kind==="compass" && !traced ? "turn" : "";
    switch (p.kind) {
      case "length": return answer===p.diameter ? "whole" : answer===p.diameter*2 ? "double" : "half";
      case "compass": return answer<0 ? "format" : p.widths[answer]<p.radius ? "short" : "long";
      case "diameter": return answer===(p.correct+1)%3 ? "offCenter" : "oneEnd";
      case "radius": return answer===(p.correct+1)%3 ? "inside" : "outside";
      default: return p.kind;
    }
  }

  return {title, stages, names, point, normTurn, sectionRadius, choices, readAnswer, error, silhouettes};
})();
if (typeof module !== "undefined") module.exports = CircleData;
