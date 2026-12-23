"use strict";

const SortData = (() => {
  const title = "わかりやすく せいりしよう";
  const size = 5;
  const pictures = {
    shell: "かい", leaf: "はっぱ", flower: "はな", flag: "はた", note: "おんぷ", key: "かぎ",
  };
  const row = (kinds, order, starts) => ({
    kinds, cards: [...order].map(Number), starts,
  });
  const stages = [
    { title: "えを ひとつずつ ならべる", topics: ["tb-d1-picture"], phases: ["sort", "count"], compact: true, rows: [
      row(["flag", "note"], "1010010"),
      row(["leaf", "flower"], "01010100"),
      row(["key", "shell"], "100110"),
    ] },
    { title: "はしを そろえて ならべる", topics: ["tb-d1-picture", "s1-match-visual"], phases: ["align", "count"], rows: [
      row(["shell", "leaf"], "100101", [2, 1, 3, 3, 4, 4]),
      row(["flag", "key"], "1010010", [1, 0, 2, 2, 3, 4, 4]),
      row(["flower", "note"], "01010", [2, 1, 3, 4, 4]),
    ] },
    { title: "ばしょが かわっても せいりする", topics: ["tb-d1-picture", "s1-count-visual"], phases: ["sort", "count"], rows: [
      row(["note", "shell", "flower"], "2021010"),
      row(["note", "shell", "flower"], "0102021"),
      row(["flag", "leaf", "key"], "101010"),
    ] },
    { title: "ならべて どちらが おおいか", topics: ["tb-d1-picture", "s1-compare-visual", "s1-match-visual"], phases: ["sort", "count", "match", "compare"], rows: [
      row(["shell", "flag"], "11011010"),
      row(["note", "key"], "100011"),
      row(["flower", "leaf"], "0101000"),
    ] },
  ];

  const count = (q, kind) => q.cards.filter(value => value === kind).length;
  const position = (kind, slot) => kind * size + slot;
  const lane = spot => Math.floor(spot / size);
  const initial = q => q.cards.map((kind, i) => q.starts ? position(kind, q.starts[i]) : null);
  const winner = q => Math.sign(count(q, 0) - count(q, 1));
  const unmatched = (q, spots) => spots.flatMap((spot, card) =>
    spot % size >= count(q, 1 - q.cards[card]) ? [card] : []);

  function check(q, phase, state) {
    const { spots, answers, marked, choice } = state;
    if (phase === "sort" || phase === "align") {
      if (spots.includes(null)) return "left";
      if (spots.some((spot, card) => lane(spot) !== q.cards[card])) return "mixed";
      if (spots.some(spot => spot % size >= count(q, lane(spot)))) return "gap";
    }
    if (phase === "count") {
      if (answers.includes("")) return "blank";
      const bad = answers.findIndex((value, kind) => Number(value) !== count(q, kind));
      if (bad !== -1) {
        if (count(q, bad) === 0) return "empty";
        return Number(answers[bad]) > count(q, bad) ? "over" : "under";
      }
    }
    if (phase === "match") {
      const expected = unmatched(q, spots);
      if (marked.some(card => !expected.includes(card))) return "paired";
      if (marked.length !== expected.length) return "unmarked";
    }
    if (phase === "compare") {
      if (choice === null) return "choose";
      if (choice !== winner(q)) return "compare";
    }
    return "";
  }

  return { title, size, pictures, stages, count, position, lane, initial, winner, unmatched, check };
})();
if (typeof module !== "undefined") module.exports = SortData;
