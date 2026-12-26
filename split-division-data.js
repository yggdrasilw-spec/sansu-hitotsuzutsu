"use strict";

const SplitDivisionData = (() => {
  const title = "十と一に 分ける わり算";
  function problem(total, divisor) {
    const tens = Math.floor(total / 10), ones = total % 10;
    return {total, divisor, tens, ones, perTens:tens / divisor, perOnes:ones / divisor, answer:total / divisor};
  }
  const topics = ["b-basic","b-group","b-inverse","b-share"];
  const stages = [
    {title:"十のたばと ばらを 別々に配る", topics, rows:[[48,4],[66,3],[84,2]].map(row => problem(...row))},
    {title:"十と一を分けて 自分で たしかめる", topics, independent:true,
      rows:[[80,4],[64,2],[90,3],[96,3],[40,2],[46,2]].map(row => problem(...row))},
  ];
  function entered(text) {
    const value = text.normalize("NFKC").trim();
    return /^\d{1,3}$/.test(value) ? Number(value) : null;
  }
  function issue(q, answers) {
    const [tens, ones, answer] = answers.map(entered);
    if ([tens,ones,answer].some(n => n === null)) return "empty";
    if (tens === q.perTens * 10 && tens !== q.perTens) return "tens-value";
    if (tens !== q.perTens) return "tens-sharing";
    if (ones !== q.perOnes) return "ones-sharing";
    if (answer !== q.answer) return "combine";
    return "";
  }
  return {title, stages, issue, problem};
})();
if (typeof module === "object") module.exports = SplitDivisionData;
