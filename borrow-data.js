"use strict";

const BorrowData = (() => {
  const title = "くりさがりの ある ひきざん";
  const stages = [
    { title: "10の たばを ほどく", rows: [[12,4],[15,7],[17,8]],
      phases: ["open","take","rest","join","total"], topics: ["as-sub-transfer","s1-tens","as-sub-ten"] },
    { title: "のこった ばらを あわせる", rows: [[13,8],[11,4],[16,9]],
      phases: ["open","take","rest","join","total"], topics: ["as-sub-transfer","s1-tens"] },
    { title: "10と ばらを しきにする", rows: [[12,6],[15,8],[14,7]],
      phases: ["ones","rest","total"], topics: ["as-sub-transfer"] },
    { title: "しきだけで のこりを だす", rows: [[11,9],[13,7],[16,8]],
      phases: ["total"], topics: ["as-sub-transfer"] },
  ];

  const bridge = {
    title: "10から ひいて たす",
    stages: [
      { title: "のこりを たしざんへ はこぶ", rows: [[11,3],[14,8],[16,7]],
        phases: ["rest","carry","total"], topics: ["as-sub-transfer"] },
      { title: "しきだけで ひいて たす", rows: [[12,9],[13,6],[15,9]],
        phases: ["rest","carry","total"], topics: ["as-sub-transfer"] },
    ],
  };

  function parts([a, b]) {
    const ones = a - 10;
    const rest = 10 - b;
    return { a, b, ones, rest, total: ones + rest };
  }

  function numberIssue(q, phase, value) {
    if (!/^\d{1,2}$/.test(value)) return "blank";
    const n = Number(value);
    if (n === q[phase === "carry" ? "rest" : phase]) return "";
    if (phase === "ones") return n === 10 ? "ten" : "split";
    if (phase === "rest" || phase === "carry") {
      if (n === q.b) return "removed";
      if (n === q.total) return "combined";
      return "rest";
    }
    if (n === q.rest) return "forgetOnes";
    if (n === q.ones) return "forgetRest";
    if (n === q.a + q.b) return "added";
    return "total";
  }

  return { title, stages, bridge, parts, numberIssue };
})();

if (typeof module === "object") module.exports = BorrowData;
