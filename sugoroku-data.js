"use strict";

const SugorokuData = (() => {
  const title = "すごろくたしざん";
  const stages = [
    { title:"はじめの マスから すすむ", topics:["s1-order"], phases:["start","move"],
      rows:[[4,1],[2,2],[5,3]], counted:true },
    { title:"ついた マスの かずを よむ", topics:["a-basic"], phases:["move","land"],
      rows:[[3,3],[7,2],[8,1]] },
    { title:"すすんだ ことを しきに する", topics:["a-basic"], phases:["move","equation"],
      rows:[[6,0],[6,3],[8,2]] },
    { title:"じぶんで たしかめよう", topics:["a-basic"], phases:["equation"],
      rows:[[1,3],[3,2],[7,3]], solo:true },
  ];
  const example = [1,2];

  function boardNumbers([start, moves]) {
    return Array.from({ length:Math.max(moves+3,5) }, (_, i) => start-1+i);
  }

  function issueFor([start,moves], phase, { position, value }) {
    if (phase === "start") return position === null ? "choose" : position === start ? "" : "start";
    if (phase === "move") {
      const taken = position-start;
      if (taken === moves) return "";
      if (taken === moves-1 && taken > 0) return "countedStart";
      return taken < moves ? "short" : "extra";
    }
    const answer = value.normalize("NFKC").replace(/\s+/g, "").replace(/[−–]/g, "-");
    if (!answer) return "blank";
    const end = start+moves;
    if (phase === "land") {
      if (!/^\d+$/.test(answer)) return "number";
      const result = Number(answer);
      if (result === end) return "";
      if (result === moves) return "distance";
      if (result === start) return "startRead";
      return result === end-1 ? "countedStart" : "endRead";
    }
    const parts = /^(\d+)([+-])(\d+)=(\d+)$/.exec(answer);
    if (!parts) return "format";
    const [,left,operator,right,result] = parts;
    if (operator !== "+") return "operator";
    if (Number(left) !== start) return "first";
    if (Number(right) !== moves) return "second";
    if (Number(result) === end) return "";
    if (Number(result) === moves) return "distance";
    return Number(result) === end-1 ? "countedStart" : "endRead";
  }

  return { title, stages, example, boardNumbers, issueFor };
})();

if (typeof module !== "undefined") module.exports = SugorokuData;
