"use strict";

const GraphData = (() => {
  const title = "グラフとひょう";
  const height = 6;
  const scenes = [
    ["かざりの 形", ["まる", "さんかく", "しかく"], ["●", "▲", "■"]],
    ["おりがみの さくひん", ["はな", "ふね", "ほし"], ["🌷", "⛵", "★"]],
    ["お店の キーホルダー", ["かぎ", "つき", "ハート"], ["🔑", "☾", "♥"]],
    ["公園で ひろった もの", ["葉", "石", "えだ"], ["🍁", "🪨", "🪵"]],
    ["箱に 入れた カード", ["くも", "かさ", "ゆき"], ["☁", "☂", "❄"]],
    ["おまつりの うちわ", ["さかな", "たいよう", "ねこ"], ["🐟", "☀", "🐱"]],
  ];
  // Each row gives its scene and one count for each of the three categories.
  const stages = [
    { title: "絵を なかまに 分けよう", phases: ["sort"], rows: [
      [0,3,1,2], [1,2,4,1], [2,1,3,4], [4,2,3,2],
    ] },
    { title: "しるしを つけて ひょうへ", phases: ["tally","table"], rows: [
      [5,4,1,1], [3,2,5,1], [0,3,2,4], [2,6,2,3],
    ] },
    { title: "0も ひょうに 書こう", phases: ["table"], rows: [
      [2,0,4,2], [0,4,0,3], [3,2,5,0], [4,0,3,3],
    ] },
    { title: "ひょうから グラフを つくろう", phases: ["graph"], rows: [
      [4,1,5,2], [5,2,2,5], [1,4,3,2], [3,1,3,6],
    ] },
    { title: "名まえを 見て グラフへ", phases: ["graph"], reorder: true, rows: [
      [0,6,0,3], [4,1,2,4], [2,2,0,5], [5,4,3,0],
    ] },
    { title: "多い・少ない・同じを くらべよう", phases: ["readTable","compare"], reorder: true, rows: [
      [3,2,4,5], [5,5,3,3], [1,1,5,4], [0,4,4,2],
    ], pairs: [[2,0],[1,2],[0,2],[1,0]] },
    { title: "ちがいと あわせた 数", phases: ["expression","amount"], reorder: true, rows: [
      [2,3,6,2], [3,1,5,3], [4,2,4,2], [1,4,1,5],
    ], pairs: [[0,1],[0,2],[0,2],[1,2]], totalItems: [1,3] },
    { title: "絵から グラフまで まとめよう", phases: ["sort","table","graph","compare","expression","amount"], reorder: true, rows: [
      [5,3,3,1], [0,0,2,6], [2,4,2,4], [3,5,2,4],
    ], pairs: [[1,0],[1,2],[2,0],[0,1]], totalItems: [1,3] },
  ];

  function problem(stage, index) {
    const [scene, ...counts] = stage.rows[index];
    const [subject, names, icons] = scenes[scene];
    const pictures = [];
    for (let level = 0; level < height; level++) {
      for (let i = 0; i < names.length; i++) {
        const kind = (i + level + scene + index) % names.length;
        if (counts[kind] > level) pictures.push(kind);
      }
    }
    const order = stage.reorder ? (index % 2 ? [2,0,1] : [1,2,0]) : [0,1,2];
    const pair = stage.pairs?.[index] ?? [0,1];
    const [a,b] = pair.map(kind => counts[kind]);
    const relation = a === b ? "equal" : a > b ? "more" : "less";
    const total = stage.totalItems?.includes(index) ?? false;
    return { subject, names, icons, counts, pictures, order, pair, relation, total,
      amount: total ? a+b : Math.abs(a-b), operands: total ? [a,b] : [Math.max(a,b),Math.min(a,b)] };
  }

  const sortReviews = {rows:[[3,2,1,3],[5,1,3,2],[1,3,2,1],[0,2,0,4],[2,4,2,1],[4,1,2,4],
    [3,1,4,2],[5,4,1,3],[1,2,1,4],[0,1,4,3],[2,3,1,2],[4,4,1,0]]};
  const sortReview = index => problem(sortReviews,index);
  const tallyReviews = {rows:[[0,2,3,1],[1,1,2,4],[3,4,1,1],[5,2,3,2],[4,3,3,1],[2,1,4,2],
    [0,3,0,2],[1,3,3,2]]};
  const tallyReview = index => problem(tallyReviews,index);
  const comparisonReviews = {reorder:true, rows:[[2,0,3,3],[4,3,0,2],[1,2,4,5],[3,1,3,3],
    [0,3,4,1],[5,4,4,2],[2,3,1,4],[4,2,4,3]], pairs:[[2,1],[0,1],[1,2],[1,2],[0,2],[1,0],[1,0],[1,2]]};
  const comparisonReview = index => problem(comparisonReviews,index);

  const blank = Array.from({length: height}, () => false);

  function tally(q, marks) {
    return q.names.map((_, kind) => q.pictures.filter((k, i) => k === kind && marks[i]).length);
  }

  function graphColumn(n) {
    return blank.map((_, i) => i < n);
  }

  function verdict(q, phase, response) {
    if (phase === "sort") {
      const missing = response.sorted.indexOf(null);
      if (missing >= 0) return { code: "missing", target: missing };
      const target = q.pictures.findIndex((kind, i) => response.sorted[i] !== kind);
      return { code: target < 0 ? "ok" : "sort", target };
    }
    if (phase === "tally") {
      const recorded = tally(q, response.marks);
      const target = response.tallies.findIndex((n, k) => n !== recorded[k] || n !== q.counts[k]);
      if (target < 0) return { code: "ok" };
      const allMarked = recorded[target] === q.counts[target];
      const code = response.tallies[target] > recorded[target] ? "double" : allMarked ? "tally" : "unmarked";
      return { code, target };
    }
    if (phase === "table" || phase === "readTable") {
      const target = response.numbers.indexOf("");
      if (target >= 0) return { code: q.counts[target] === 0 ? "zero" : "missing", target };
      const wrong = q.counts.findIndex((n, k) => Number(response.numbers[k]) !== n);
      return { code: wrong < 0 ? "ok" : q.counts[wrong] === 0 ? "zero" :
        Number(response.numbers[wrong]) > q.counts[wrong] ? "double" : "table", target: wrong };
    }
    if (phase === "graph") {
      const target = q.order.find(k => response.grid[k].some((checked, i) => checked !== (i < q.counts[k])));
      if (target === undefined) return { code: "ok" };
      const column = response.grid[target];
      const gap = column.slice(column.indexOf(false)+1).some(Boolean) && column.includes(false);
      return { code: gap ? "gap" : q.counts[target] === 0 ? "zero" : "graph", target };
    }
    if (phase === "compare") {
      return { code: response.choice === null ? "missing" : response.choice === q.relation ? "ok" :
        q.relation === "equal" ? "equal" : "compare" };
    }
    if (phase === "expression") {
      return { code: response.choice === null ? "missing" : response.choice === (q.total ? "+" : "−") ? "ok" :
        q.total ? "total" : "difference" };
    }
    if (response.answer === "") return { code: "missing" };
    const n = Number(response.answer);
    const alternative = q.total ? Math.abs(q.operands[0]-q.operands[1]) : q.operands[0]+q.operands[1];
    return { code: n === q.amount ? "ok" : n === alternative && alternative !== q.amount ?
      (q.total ? "total" : "difference") : q.amount === 0 ? "equal" : "amount" };
  }

  return { title, height, stages, problem, tally, graphColumn, verdict, sortReview, sortReviewCount:sortReviews.rows.length, tallyReview,tallyReviewCount:tallyReviews.rows.length,
    comparisonReview, comparisonReviewCount:comparisonReviews.rows.length };
})();
if (typeof module === "object") module.exports = GraphData;
