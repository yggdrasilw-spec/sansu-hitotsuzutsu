"use strict";

const ThreeData = (() => {
  const title = "3つの かずの けいさん";
  const storyTopics = ["tb-x1-picture-to-expression", "s1-three-add"];
  const stage = (title, topics, rows, guided = true) => ({
    title, topics, guided,
    rows: rows.map(([start, first, second]) => ({ start, first, second })),
  });
  const stages = [
    stage("ふやして、もういちど ふやす", ["s1-three-add", "tb-x1-picture-to-expression"], [[7, 1, 2], [1, 7, 1], [1, 1, 8]]),
    stage("へらして、もういちど へらす", storyTopics, [[10, -4, -1], [8, -2, -4], [9, -5, -4]]),
    stage("つぎは ふえる？ へる？", storyTopics, [[8, -3, 2], [8, -3, -2], [4, 5, -2]]),
    stage("しきから じぶんで けいさん", ["s1-three-add", "tb-x1-picture-to-expression"], [[7, -2, 3], [3, 6, -4], [9, -2, -5]], false),
  ];
  const guidedPhases = ["trace", "first", "middle", "sign", "second", "total"];
  const soloPhases = ["middle", "sign", "total"];
  const sign = n => n < 0 ? "−" : "＋";
  const middle = q => q.start + q.first;
  const total = q => middle(q) + q.second;

  function checkMove(change, before, after) {
    const inCount = after.filter(id => !before.includes(id)).length;
    const outCount = before.filter(id => !after.includes(id)).length;
    if (change > 0 ? outCount : inCount) return "direction";
    const moved = change > 0 ? inCount : outCount;
    if (moved < Math.abs(change)) return "short";
    if (moved > Math.abs(change)) return "extra";
    return "";
  }

  return { title, stages, guidedPhases, soloPhases, sign, middle, total, checkMove };
})();

if (typeof module !== "undefined" && module.exports) module.exports = ThreeData;
