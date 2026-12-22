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
  const fourNames = ["千のくらい", ...names];
  const fourWeights = [1000, ...weights];
  const fourStages = [
    { title: "百の 板を 千に", kind: "exchange", from: 1, to: 0, items: [[0,10,0,0], [0,13,6,2], [2,11,0,5], [4,14,1,0], [6,12,8,3]] },
    { title: "999の つぎは？", kind: "boundary", items: [999, 2499, 3969, 5799, 6999] },
    { title: "千・百・十・一に 数字を おこう", kind: "digits", items: [2136, 5074, 3802, 6400, 8009] },
    { title: "漢字の 数を 数字に", kind: "reading", items: [4273, 1018, 7605, 8950, 6007] },
    { title: "4けたの 数を つくろう", kind: "build", items: [3125, 2051, 4806, 7500, 9003] },
    { title: "くらいごとの 数を 式に", kind: "sum", items: [4265, 6037, 2708, 8140, 7001] },
    { title: "百の まとまりを 数に", kind: "unitValue", unit: 100, items: [13, 28, 37, 56, 92] },
    { title: "百のくらいと 百の まとまり", kind: "unitCount", unit: 100, items: [1643, 5079, 3258, 7941, 8600] },
    { title: "十のくらいと 十の まとまり", kind: "unitCount", unit: 10, items: [1126, 2061, 3407, 4570, 8102] },
    { title: "数の せんの めもりを よもう", kind: "line", items: [[2000,1000,5000], [1300,100,1700], [4560,10,4610], [7297,1,7301], [9400,100,9800]] },
    { title: "千の まとまりを 一万に", kind: "exchange", width: 5, from: 1, to: 0, items: [[0,10,0,0,0]] },
    { title: "すぐ まえと すぐ あと", kind: "neighbors", items: [[3000,-1], [4999,1], [8000,-1], [9999,1], [10000,-1]] },
    { title: "ちがう くらいを 見つけて くらべよう", kind: "compare", items: [[3618,2387], [5236,5782], [7429,7403], [9152,9152], [6804,6807]] },
    { title: "カードで いちばん 大きい数・小さい数", kind: "compose", items: [[[2,5,7,0],false], [[1,3,9,4],true], [[8,0,6,3],true], [[5,4,0,2],false], [[0,1,7,6],true]] },
    { title: "百の まとまりを たす・ひく", kind: "unitMath", unit: 100, items: [[16,7], [34,-8], [27,5], [52,-7], [68,24]] },
  ].map(stage => ({ width: 4, ...stage }));
  const fullNames = ["一万のくらい", ...fourNames];
  const fullWeights = [10000, ...fourWeights];
  const namesFor = stage => stage.width === 5 ? fullNames : stage.width === 4 ? fourNames : names;
  const weightsFor = stage => stage.width === 5 ? fullWeights : stage.width === 4 ? fourWeights : weights;
  const total = (counts, units = weights) => counts.reduce((n, count, i) => n + count * units[i], 0);
  const digits = n => String(n).split("").map(Number);

  function exchange(before, from, to, units) {
    const take = from > to ? 10 : 1;
    const give = from > to ? 1 : 10;
    const after = before.slice();
    after[from] -= take;
    after[to] += give;
    return { before, after, from, to, take, give, number: total(before, units) };
  }

  function problem(stage, index) {
    const item = stage.items[index];
    const units = weightsFor(stage);
    if (stage.kind === "compare") {
      const [left, right] = item;
      const leftDigits = digits(left), rightDigits = digits(right);
      return { ...stage, leftDigits, rightDigits, different: leftDigits.findIndex((n, i) => n !== rightDigits[i]),
        symbol: left === right ? "=" : left > right ? ">" : "<" };
    }
    if (stage.kind === "compose") {
      const [cards, smallest] = item;
      const answer = cards.slice().sort((a, b) => smallest ? a-b : b-a);
      if (answer[0] === 0) [answer[0], answer[1]] = [answer[1], answer[0]];
      return { ...stage, cards, smallest, answer };
    }
    if (stage.kind === "neighbors") {
      const [anchor, direction] = item;
      const start = Math.min(anchor - 3, 9994);
      return { ...stage, anchor, direction, number: anchor + direction, start, step: 1,
        end: start + 6, tick: anchor + direction - start };
    }
    if (stage.kind === "unitValue") return { ...stage, groups: item, answer: [item * stage.unit] };
    if (stage.kind === "unitMath") {
      const [groups, change] = item;
      return { ...stage, groups, change, answer: [groups + change, (groups + change) * stage.unit] };
    }
    if (stage.kind === "unitCount") {
      const counts = digits(item);
      const place = units.indexOf(stage.unit);
      return { ...stage, number: item, counts, place, answer: [counts[place], Math.floor(item / stage.unit)] };
    }
    if (stage.kind === "exchange") {
      return { ...stage, ...exchange(item, stage.from, stage.to, units) };
    }
    if (stage.kind === "line") {
      const [start, step, number] = item;
      return { ...stage, start, step, number, end: start + 6 * step, tick: (number - start) / step };
    }
    const counts = digits(item);
    if (stage.kind === "boundary") {
      const initial = digits(String(item).padStart(units.length, "0"));
      const counts = initial.slice();
      initial[initial.length-1]++;
      const moves = [];
      let before = initial;
      for (let from = initial.length-1; from > 0 && before[from] >= 10; from--) {
        const move = exchange(before, from, from-1, units);
        moves.push(move);
        before = move.after;
      }
      return { ...stage, counts, moves, number: item, answer: before };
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
    return { ...stage, number: item, counts, answer: stage.kind === "sum" ? counts.map((n, i) => n * units[i]) : counts };
  }

  const courses = {
    place: { title, stages, key: "sansu-place-v1", icon: "100" },
    "place4": { title: "4けたの数", stages: fourStages, key: "sansu-place4-v1", icon: "1000" },
  };

  function example(q) {
    const from = q.from, to = q.to;
    const units = weightsFor(q);
    const before = units.map(() => 0);
    before[from] = q.take;
    const sparePlace = units.length-1 !== from && units.length-1 !== to ? units.length-1 : 0;
    before[sparePlace] += 2;
    const demo = exchange(before, from, to, units);
    if (demo.number !== q.number) return demo;
    before[sparePlace]++;
    return exchange(before, from, to, units);
  }

  return { title, names, weights, stages, courses, problem, total, namesFor, weightsFor, example };
})();
if (typeof module === "object") module.exports = PlaceData;
