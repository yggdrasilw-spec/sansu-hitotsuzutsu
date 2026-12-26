"use strict";

const PrepData = (() => {
  const title = "ひっ算の じゅんび";
  const stages = [
    { title:"横の 式から 一のくらいを", phases:["pick","count"], rows:[[51,27],[36,22],[74,2],[9,60]] },
    { title:"10こを 十の たばに", phases:["pick","count","trade","write"], rows:[[46,14],[29,21],[58,37],[16,76]] },
    { title:"たばと ばらから 答えへ", phases:["pick","count","trade","write"], rows:[[42,35],[8,24],[65,13],[39,41]] },
  ];

  const followups = {
    practice:{title:"ブロックで べつの 2もん",phases:["pick","count","trade","write"],rows:[[47,25],[34,25]]},
    solo:{title:"図なしで べつの 2もん",phases:["pick","write"],rows:[[53,28],[6,41]]},
  };

  function problem([a,b]) {
    const parts = [a,b].map(String);
    const ones = [a%10,b%10];
    const loose = ones[0]+ones[1];
    const tens = Math.floor(a/10)+Math.floor(b/10);
    const carry = loose >= 10 ? 1 : 0;
    return { parts, ones, loose, tens, carry, left:loose%10, answer:a+b };
  }

  function issue(q, phase, item, action) {
    switch (phase) {
      case "pick":
        if (item.picks.some(i => i === null)) return "both";
        return item.picks.some((i, n) => i !== q.parts[n].length-1) ? "place" : null;
      case "count":
        if (item.number === "") return "empty";
        if (Number(item.number) === q.loose) return null;
        return Number(item.number) === q.answer ? "whole" : "count";
      case "trade":
        if (action === "keep") return q.carry ? "needsTrade" : null;
        if (!q.carry) return "keepLoose";
        return item.tiles.length === 10 ? null : "ten";
      case "write": {
        const [tens, ones] = item.digits.map(d => d === "" ? -1 : Number(d));
        if (tens === -1 || ones === -1) return "empty";
        if (tens === q.tens+q.carry && ones === q.left) return null;
        if (q.carry && tens === q.tens) return "extraTen";
        return ones !== q.left ? "left" : "tens";
      }
    }
  }

  return { title, stages, followups, problem, issue };
})();

if (typeof module !== "undefined") module.exports = PrepData;
