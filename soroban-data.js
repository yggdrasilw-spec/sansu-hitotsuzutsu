"use strict";

const SorobanData = (() => {
  const places = {
    "-2":"百分の一", "-1":"十分の一", 0:"一", 1:"十", 2:"百", 3:"千",
    4:"万", 5:"十万", 8:"億", 9:"十億", 12:"兆", 13:"十兆",
  };
  function integer(value, decimals) {
    const [whole, fraction = ""] = String(value).split(".");
    return Number(whole + fraction.padEnd(decimals, "0"));
  }
  function label(value, decimals, unit) {
    return (value / 10 ** decimals).toFixed(decimals) + (unit ? places[unit] : "");
  }
  function digit(value, position) {
    return Math.floor(value / 10 ** position) % 10;
  }
  function problem(id, a, op, b, decimals = 0, unit = 0) {
    const start = integer(a, decimals);
    const amount = integer(b, decimals);
    const direction = op === "+" ? 1 : -1;
    const answer = start + direction * amount;
    const width = Math.max(decimals + 1, String(Math.max(start, amount, answer)).length);
    const steps = [];
    let current = start;
    for (let position = width - 1; position >= 0; position--) {
      const count = digit(amount, position);
      if (!count) continue;
      const next = current + direction * count * 10 ** position;
      const old = digit(current, position);
      const changed = digit(next, position);
      const exchange = old + direction * count >= 10 ? "carry" : old + direction * count < 0 ? "borrow" :
        (old >= 5) !== (changed >= 5) && Math.sign(changed % 5 - old % 5) === -direction ? "five" : "";
      steps.push({position, count, before:current, after:next, exchange});
      current = next;
    }
    return {id, start, amount, answer, direction, width, decimals, unit, steps,
      expression:label(start, decimals, unit) + (op === "+" ? " ＋ " : " − ") + label(amount, decimals, unit)};
  }

  function course(prefix, title, builds) {
    return {title, topic:prefix.endsWith("3") ? "tb-o3-soroban" : "tb-o4-soroban", steps:builds.map(([name, independent, rows], stage) => ({
      name, independent, questions:rows.map((args, i) => problem(prefix + "/" + (stage + 1) + "/" + (i + 1), ...args)),
    }))};
  }

  const units = {
    "soroban-g3": course("soroban-g3", "そろばんで たし算・ひき算", [
      ["珠をそのまま 動かす", false, [[1, "+", 3], [7, "-", 2], [3, "+", 5], [8, "-", 5]]],
      ["5のまとまりを 入れかえる", false, [[3, "+", 4], [7, "-", 4], [2, "+", 4], [8, "-", 4]]],
      ["十の位へ くり上げる・くり下げる", false, [[8, "+", 6], [16, "-", 8], [9, "+", 4], [12, "-", 7]]],
      ["十と一に分けて 計算する", false, [[24, "+", 13], [68, "-", 32], [39, "+", 22], [72, "-", 16]]],
      ["万の位で 計算する", false, [[2, "+", 4, 0, 4], [8, "-", 3, 0, 4], [4, "+", 3, 0, 4], [7, "-", 4, 0, 4]]],
      ["十分の一の位で 計算する", false, [["2.4", "+", "0.3", 1], ["4.7", "-", "0.2", 1], ["3.9", "+", "0.6", 1], ["5.1", "-", "0.4", 1]]],
      ["自分で珠を 動かして たしかめる", true, [[2, "+", 2], [4, "+", 2], [6, "-", 3], [28, "+", 17], [61, "-", 28], [4, "+", 5, 0, 4], [9, "-", 2, 0, 4], ["2.8", "+", "0.5", 1], ["6.2", "-", "0.7", 1]]],
    ]),
    "soroban-g4": course("soroban-g4", "そろばんで 大きな数と小数の計算", [
      ["2けたの整数を 計算する", false, [[47, "+", 26], [83, "-", 46], [76, "+", 29], [91, "-", 57]]],
      ["億・兆の位で 計算する", false, [[3, "+", 4, 0, 8], [11, "-", 6, 0, 8], [12, "+", 15, 0, 12], [23, "-", 14, 0, 12]]],
      ["百分の一の位で 計算する", false, [["0.23", "+", "0.34", 2], ["0.88", "-", "0.35", 2], ["0.38", "+", "0.46", 2], ["1.03", "-", "0.28", 2]]],
      ["自分で珠を 動かして たしかめる", true, [[58, "+", 37], [82, "-", 49], [4, "+", 3, 0, 8], [13, "-", 7, 0, 8], [16, "+", 7, 0, 12], [31, "-", 18, 0, 12], ["0.19", "+", "0.52", 2], ["1.06", "-", "0.37", 2]]],
    ]),
  };

  function board(value, count) {
    return Array.from({length:count}, (_, position) => digit(value, position));
  }
  function valueOf(rods) {
    return rods.reduce((value, d, i) => value + d * 10 ** i, 0);
  }
  function move(d, bead) {
    if (bead === 5) return d >= 5 ? d - 5 : d + 5;
    const ones = d % 5;
    return (d >= 5 ? 5 : 0) + (bead <= ones ? bead - 1 : bead);
  }
  function placeName(q, position) {
    return places[position + q.unit - q.decimals];
  }
  function changedPlaces(before, after, count) {
    return board(before, count).flatMap((d, i) => d === digit(after, i) ? [] : [i]);
  }
  return {units, board, valueOf, move, placeName, changedPlaces, problem};
})();
if (typeof module === "object") module.exports = SorobanData;
