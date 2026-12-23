"use strict";

const ShapeData = (() => {
  const title = "かたちづくり";
  const topic = "tb-g1-compose-decompose";
  // The four numbers are the right-angle corners, clockwise from the top left.
  const stages = [
    { title: "ばらして なんまい", kind: "take", rows: [
      [[0, 2], [1, 0], [4, 1]],
      [[1, 1], [1, 3], [2, 0], [4, 2]],
      [[0, 3], [1, 0], [1, 2], [2, 2], [4, 1]],
    ] },
    { title: "まわして わくに いれる", kind: "turn", rows: [
      [[1, 1]], [[3, 3]], [[5, 2]],
    ] },
    { title: "つないで かたちを つくる", kind: "build", rows: [
      [[1, 0], [1, 2], [4, 1]],
      [[1, 2], [4, 0], [4, 2], [5, 0]],
      [[0, 2], [1, 0], [1, 2], [4, 0], [4, 2]],
    ] },
    { title: "ぼうに しるしを つける", kind: "sticks", rows: [
      [[0, 1], [1, 4], [0, 3], [3, 4], [1, 2], [2, 4]],
      [[1, 3], [1, 5], [3, 4], [4, 5], [3, 6], [6, 7], [4, 7]],
      [[0, 1], [1, 4], [4, 3], [3, 0], [1, 2], [2, 5], [5, 4], [4, 7], [7, 6], [6, 3]],
    ] },
    { title: "てんと てんを むすぶ", kind: "dots", rows: [
      [[1, 3], [3, 6], [6, 7], [7, 5], [5, 1], [3, 5]],
      [[0, 4], [4, 2], [2, 5], [5, 8], [8, 7], [7, 4], [4, 3], [3, 0]],
      [[1, 5], [5, 8], [8, 7], [7, 4], [4, 6], [6, 3], [3, 1], [1, 4], [4, 5]],
    ] },
  ];
  const sectors = [[0, 3], [0, 1], [1, 2], [2, 3]];
  const coverage = pieces => pieces.flatMap(([cell, turn]) => sectors[turn].map(side => cell * 4 + side));
  const edgeKey = (a, b) => a < b ? a + ":" + b : b + ":" + a;
  function lineSegments(edges) {
    return new Set(edges.flatMap(id => {
      const [a,b] = id.split(":").map(Number);
      const x = a%3+b%3;
      const y = Math.floor(a/3)+Math.floor(b/3);
      if (x%2 || y%2) return [id];
      const middle = (y/2)*3+x/2;
      return [edgeKey(a,middle),edgeKey(middle,b)];
    }));
  }
  const cornerNames = ["ひだりうえ", "みぎうえ", "みぎした", "ひだりした"];
  const cellName = cell => (cell < 3 ? "うえ" : "した") + "の れつ、ひだりから " + (cell % 3 + 1) + "ばんめ";
  const dotName = dot => ["うえ", "まんなか", "した"][Math.floor(dot / 3)] + "の れつ、ひだりから " + (dot % 3 + 1) + "ばんめ";
  const moves = {
    take: "さんかくを 1まいずつ トレーへ うつそう。",
    turn: "さんかくを まわして、わくに ぴったり おこう。",
    build: "さんかくを おいて、わくの かたちを つくろう。",
    sticks: "はしの てんを ふたつ えらんで、ぼうに しるしを つけよう。",
    dots: "みほんと おなじ ところの てんを むすぼう。",
  };
  const problem = (stage, index) => ({ kind: stage.kind, row: stage.rows[index], prompt: moves[stage.kind] });
  return { title, topic, stages, problem, coverage, edgeKey, cornerNames, cellName, dotName, sectors, lineSegments };
})();

if (typeof module !== "undefined") module.exports = ShapeData;
