"use strict";

const CarryData = (() => {
  const title = "くりあがりの ある たしざん";
  const stages = [
    { title: "あきを うめて 10を つくる", rows: [[8, 3], [9, 5], [7, 5]],
      phases: ["gap", "select", "ring", "move", "total"], topics: ["as-add-transfer", "s1-tens"] },
    { title: "10を つくり、のこりを はこぶ", rows: [[6, 9], [4, 8], [8, 8]],
      phases: ["select", "ring", "move", "rest", "total"], topics: ["as-add-transfer", "s1-tens"] },
    { title: "ふたつに わけて しきにする", rows: [[7, 9], [5, 8], [9, 2]],
      phases: ["gap", "rest", "total"], topics: ["as-add-transfer"] },
    { title: "しきだけで たしかめる", rows: [[6, 7], [3, 9], [9, 9]],
      phases: ["total"], topics: ["as-add-transfer"] },
  ];
  const parts = ([a, b]) => ({ a, b, gap: 10 - a, rest: b - (10 - a), total: a + b });

  function numberIssue(row, phase, input) {
    if (!/^\d{1,2}$/.test(input)) return "blank";
    const n = Number(input);
    const { a, b, gap, rest } = row;
    if (n === row[phase]) return "";
    if (phase === "gap") return n === a ? "filled" : "gap";
    if (phase === "rest") return n === gap ? "taken" : n === b ? "allB" : "rest";
    return n === rest ? "onesOnly" : n === 10 ? "tenOnly" : "total";
  }

  return { title, stages, parts, numberIssue };
})();

if (typeof module !== "undefined") module.exports = CarryData;
