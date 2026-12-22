"use strict";

const PlaceData = (() => {
  const title = "3けたの数";
  const names = ["百のくらい", "十のくらい", "一のくらい"];
  const weights = [100, 10, 1];
  const exchangeOne = [[1,2,13], [1,5,10], [2,0,16], [6,3,11], [8,8,19]];
  const exchangeTen = [[0,10,0], [1,14,2], [3,12,7], [7,10,4], [8,19,9]];
  const split = [[2,1,3], [4,0,5], [3,7,0], [6,5,2], [9,9,9]];
  const stages = [
    { title: "ばらを 10の たばに", kind: "exchange", from: 2, to: 1, items: exchangeOne },
    { title: "十の たばを 百に", kind: "exchange", from: 1, to: 0, items: exchangeTen },
    { title: "百を 十の たばに", kind: "exchange", from: 0, to: 1, items: split },
    { title: "まとまりから 数字へ", kind: "digits", items: [243, 516, 681, 329, 872] },
    { title: "空の くらいに 0を おこう", kind: "digits", items: [204, 240, 800, 109, 960] },
    { title: "数字から まとまりへ", kind: "build", items: [152, 307, 540, 600, 999] },
    { title: "まとまりを 式で あらわそう", kind: "sum", items: [261, 704, 580, 900, 196] },
    { title: "数の せんを 1めもりずつ", kind: "line", items: [[100,10,130], [350,10,400], [196,1,200], [100,100,500], [993,1,998]] },
    { title: "1を たして 交かんしよう", kind: "boundary", items: [199, 409, 299, 589, 899] },
    { title: "十のくらいと 十のまとまり", kind: "relative", items: [240, 110, 380, 205, 420] },
  ];
  const total = counts => counts.reduce((n, count, i) => n + count * weights[i], 0);
  const digits = n => String(n).split("").map(Number);

  function exchange(before, from, to) {
    const take = from > to ? 10 : 1;
    const give = from > to ? 1 : 10;
    const after = before.slice();
    after[from] -= take;
    after[to] += give;
    return { before, after, from, to, take, give, number: total(before) };
  }

  function problem(stage, index) {
    const item = stage.items[index];
    if (stage.kind === "exchange") {
      return { ...stage, ...exchange(item, stage.from, stage.to) };
    }
    if (stage.kind === "line") {
      const [start, step, number] = item;
      return { ...stage, start, step, number, end: start + 6 * step, tick: (number - start) / step };
    }
    const counts = digits(item);
    if (stage.kind === "boundary") {
      const initial = [counts[0], counts[1], counts[2]+1];
      const moves = [exchange(initial, 2, 1)];
      if (moves[0].after[1] === 10) moves.push(exchange(moves[0].after, 1, 0));
      return { ...stage, counts, moves, number: item };
    }
    if (stage.kind === "relative") {
      const moves = [];
      let before = counts;
      for (let hundreds = counts[0]; hundreds > 0; hundreds--) {
        const move = exchange(before, 0, 1);
        moves.push(move);
        before = move.after;
      }
      return { ...stage, counts, moves, after: before, number: item, answer: [counts[1], before[1]] };
    }
    return { ...stage, number: item, counts, answer: stage.kind === "sum" ? counts.map((n, i) => n * weights[i]) : counts };
  }

  return { title, names, weights, stages, problem, total };
})();
if (typeof module === "object") module.exports = PlaceData;
