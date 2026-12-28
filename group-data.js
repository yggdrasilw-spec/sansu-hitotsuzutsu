"use strict";

const GroupData = (() => {
  const title = "なかまづくりと かず";
  const stages = [
    { title: "ひとつに しるしを ひとつ", kind: "mark", topics: ["s1-count-visual", "s1-match-visual"],
      rows: [4, 7, 5] },
    { title: "かたちで なかまわけ", kind: "sort", topics: ["tb-d1-picture", "s1-count-visual"],
      rows: ["1011001", "010001011", "1101010110"] },
    { title: "かぞえて すうじを いれる", kind: "count", topics: ["s1-count-visual"],
      rows: [5, 9, 10, 0] },
    { title: "ぜんぶと のこり", kind: "parts", topics: ["as-sub-basic", "a-complement", "tb-m-partwhole"],
      rows: [[7, 3, 0], [10, 6, 1], [8, 2, 0]] },
    { title: "くみを つくって くらべる", kind: "compare", topics: ["s1-compare-visual", "s1-match-visual"],
      rows: [[4, 4, false], [3, 5, true], [4, 6, false]] },
    { title: "かずの ならびを つなぐ", kind: "order", topics: ["s1-order"],
      rows: [[1, 2], [6, 0], [0, 4]] },
  ];
  const shapes = ["まる", "さんかく"];
  const prompts = {
    mark: "くだもの 1こに、したの ○を ひとつ ぬろう。",
    sort: "かたちで わけよう。えを おして、いれる わくを おそう。",
    count: "かぞえる ものを ひとつずつ おして、しるしを つけよう。",
    compare: "ほしと はっぱを ひとつずつ おして、くみを つくろう。",
    order: "ひだりから ひとつずつ ふえるよ。□に はいる かずは？",
  };

  function fruitLayout(count, seed) {
    // Each target has its own cell. Small offsets break the rows without shrinking the touch area.
    let state = seed >>> 0;
    const next = limit => {
      state = (Math.imul(state,1664525)+1013904223) >>> 0;
      return Math.floor(state / 0x100000000 * limit);
    };
    const cells = Array.from({length:Math.max(9,Math.ceil(count/3)*3)},(_,i)=>i);
    for (let i=cells.length-1;i>0;i--) {
      const j = next(i+1);
      [cells[i],cells[j]] = [cells[j],cells[i]];
    }
    const sizeStart = next(3);
    return cells.slice(0,count).map((cell,i)=>({
      column:cell%3+1, row:Math.floor(cell/3)+1,
      x:next(11)-5, y:next(17)-8, size:[25,30,36][(i+sizeStart)%3],
    }));
  }

  function phases(kind) {
    return { mark: 1, sort: 3, count: 2, parts: 2, compare: 2, order: 1 }[kind];
  }

  function prompt(kind, row, phase) {
    if (phase === phases(kind)) return "できたよ。";
    if (phase === 0 && kind === "parts") {
      return row[1]+"こを かこもう。";
    }
    if (phase === 0 && kind === "count" && row === 0) {
      return "おさらに なにか あるかな。たしかめよう。";
    }
    if (!phase) return prompts[kind];
    if (kind === "sort") return shapes[phase-1]+"は いくつ？ すうじを いれよう。";
    if (kind === "parts") return "わくの そとに のこったのは いくつ？";
    if (kind === "compare") return "どちらが "+(row[2] ? "すくない" : "おおい")+"？ おなじ かずかも しらべよう。";
    return "いくつ あるかな。すうじを いれよう。";
  }

  function answer(kind, row, phase) {
    if (kind === "sort") return Array.from(row).filter(shape => Number(shape) === phase-1).length;
    if (kind === "parts") return row[0]-row[1];
    if (kind === "compare") return Math.sign(row[0]-row[1]) * (row[2] ? -1 : 1) || 0;
    if (kind === "order") return row[0]+row[1];
    return row;
  }

  function check(kind, row, state) {
    const { phase, value, pairs, selected, bins, pending } = state;
    if (kind === "order" || phase > 0) {
      if (value === null) return "blank";
      if (value === answer(kind, row, phase)) return "";
      if (kind === "parts") return value === row[1] ? "inside" : value === row[0] ? "whole" : "remaining";
      if (kind === "count" && row === 0) return "zero";
      if (kind === "compare") return "relation";
      if (kind === "order") return "order";
      return kind === "sort" ? "binCount" : "total";
    }
    if (kind === "sort") {
      if (bins.some(([i, bin]) => Number(row[i]) !== bin)) return "wrongBin";
      return bins.length === row.length ? "" : "unsorted";
    }
    if (kind === "parts") return selected.length === row[1] ? "" : selected.length < row[1] ? "tooFew" : "tooMany";
    if (kind === "count") return selected.length === row ? "" : "unmarked";
    if (pending !== null) return "unfinishedPair";
    const needed = kind === "compare" ? Math.min(row[0], row[1]) : row;
    return pairs.length === needed ? "" : "missingPair";
  }

  return { title, stages, shapes, phases, prompt, answer, check, fruitLayout };
})();

if (typeof module !== "undefined") module.exports = GroupData;
