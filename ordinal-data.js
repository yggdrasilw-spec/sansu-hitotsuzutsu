"use strict";

const OrdinalData = (() => {
  const title = "なんばんめ";
  const directions = {
    left: "ひだり", right: "みぎ", top: "うえ", bottom: "した",
    front: "まえ", back: "うしろ",
  };
  const row = (side, rank, pieces, extra = {}) => ({ side, rank, pieces, ...extra });
  const stages = [
    { title: "ひだり・みぎから なんばんめ", topics: ["s1-order","tb-g1-position"], phases: ["start","point"], rows: [
      row("left",2,"ABCD"), row("left",3,"BDECA"), row("right",4,"ECABD"),
    ] },
    { title: "うえ・したから なんばんめ", topics: ["s1-order"], phases: ["start","point"], rows: [
      row("top",2,"CDEA"), row("top",4,"DAEBC"), row("bottom",2,"BEDCA"),
    ] },
    { title: "まえ・うしろから なんばんめ", topics: ["s1-order"], phases: ["start","point"], rows: [
      row("front",3,"ACBED",{ front: "right" }), row("front",2,"EDBA",{ front: "left" }),
      row("back",4,"CEBAD",{ front: "left" }),
    ] },
    { title: "ならびを たどって すうじを いれる", topics: ["s1-order"], phases: ["start","read"], rows: [
      row("left",4,"EBCDA",{ other: "BADEC", lane: 0 }),
      row("left",2,"DCBEA",{ other: "ECADB", lane: 1 }),
      row("right",3,"CABED",{ other: "ACDEB", lane: 0 }),
    ] },
    { title: "なんばんめと なんにん", topics: ["s1-order","s1-count-visual"], phases: ["start","mode","point","mode","range"], rows: [
      row("front",3,"BCEAD",{ front: "left" }), row("back",2,"DEAB",{ front: "left" }),
      row("front",4,"AEDBC",{ front: "right" }),
    ] },
  ];

  const reverse = ({ side, front }) => ["right","bottom"].includes(side) ||
    side === "front" && front === "right" || side === "back" && front === "left";
  const fromStart = (q, i) => reverse(q) ? q.pieces.length-1-i : i;
  const range = (q, end) => Array.from({ length: fromStart(q,end)+1 }, (_,i) => fromStart(q,i));

  function check(q, phase, response, quantity) {
    if (response === null || response === "") return "blank";
    if (phase === "mode") return response === (quantity ? "range" : "point") ? "" : quantity ? "needRange" : "needPoint";
    if (phase === "range") {
      if (!Array.isArray(response) || !response.length) return "blank";
      const expected = range(q,fromStart(q,q.rank-1));
      if (!response.includes(expected[0])) return "rangeStart";
      if (response.length !== expected.length || expected.some(id=>!response.includes(id))) return "rangeGap";
      return "";
    }
    const rank = phase === "read" ? Number(response) : fromStart(q,response)+1;
    if (phase === "start") return rank === 1 ? "" : "start";
    if (rank === q.rank) return "";
    if (rank === q.pieces.length+1-q.rank) return "opposite";
    if (rank === q.rank-1) return "short";
    if (rank === q.rank+1) return "long";
    return "count";
  }

  return { title, directions, stages, reverse, fromStart, range, check };
})();
if (typeof module !== "undefined") module.exports = OrdinalData;
