"use strict";

const CapacityData = (() => {
  const title = "どちらが おおい";
  const capacity = "tb-me1-capacity-compare";
  const stages = [
    {
      title: "おなじ いれものに うつす",
      topics: [capacity],
      phases: ["pour", "reason", "compare"],
      rows: [[1, 2], [4, 1], [1, 1]],
    },
    {
      title: "1ぱいずつ くんで しきにする",
      topics: [capacity, "s1-match-visual", "as-sub-basic"],
      phases: ["pour", "pair", "mark", "compare", "sign", "difference"],
      rows: [[1, 3], [9, 7], [8, 8]],
    },
    {
      title: "3つの かさを くらべる",
      topics: [capacity],
      phases: ["pour", "rank"],
      rows: [[1, 7, 6], [8, 1, 7], [7, 9, 1]],
    },
    {
      title: "かさの かずで たしかめる",
      topics: [capacity, "as-sub-basic"],
      phases: ["compare", "sign", "difference"],
      rows: [[1, 5], [6, 0], [9, 9]],
    },
  ];
  const names = ["あ", "い", "う"];
  const shapes = [
    { width: 20, wall: 116 },
    { width: 64, wall: 76 },
    { width: 44, wall: 86 },
  ];
  const common = { width: 46.8, wall: 70 };
  const height = (cups, width) => 234 * cups / width;
  const more = q => q[0] === q[1] ? "same" : q[0] > q[1] ? "0" : "1";
  const order = q => q.map((_, i) => i).sort((a, b) => q[b] - q[a]);
  const difference = q => Math.max(...q) - Math.min(...q);
  const cupIds = q => q.flatMap((n, side) => Array.from({ length: n }, (_, i) => side+"-"+i));
  const remaining = (q, pairs) => cupIds(q).filter(id => !pairs.flat().includes(id));

  return { title, stages, names, shapes, common, height, more, order, difference, cupIds, remaining };
})();

if (typeof module !== "undefined" && module.exports) module.exports = CapacityData;
