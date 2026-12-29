"use strict";

const CombineData = (() => {
  const title = "あわせて いくつ";
  const expression = ["choose", "move", "parts", "sign", "total"];
  const draw = (item, groups, options = {}) => ({ item, groups, targets: [0, 1], ...options });
  const picture = "tb-x1-picture-to-expression";
  const stages = [
    { title: "ふたつを ひとつの わくに", topics: ["s1-group-visual"], phases: ["choose", "move", "ring", "total"], rows: [
      draw("リボン", [["ひだりの かご", 4, "bow"], ["みぎの かご", 3, "bow"]]),
      draw("ボタン", [["まるい さら", 2, "button"], ["しかくい さら", 6, "button"]]),
      draw("シール", [["ほしの はこ", 2, "star"], ["つきの はこ", 5, "moon"], ["はなの はこ", 1, "flower"]], { only: "ほしと つきの シール" }),
    ] },
    { title: "まとまりの かずを しきに", topics: [picture, "a-basic"], phases: expression, rows: [
      draw("タイル", [["まるの かご", 6, "dot"], ["しかくの かご", 3, "square"]]),
      draw("ビーズ", [["まるの ふくろ", 3, "dot"], ["ひしがたの ふくろ", 7, "diamond"]]),
      draw("カード", [["つきの はこ", 1, "moon"], ["はなの はこ", 4, "flower"], ["ほしの はこ", 3, "star"]], { only: "つきと ほしの カード", targets: [0, 2] }),
    ] },
    { title: "あとから きた ぶんを たす", topics: [picture, "a-basic"], phases: expression, rows: [
      draw("こま", [["はじめの こま", 5, "dot"], ["あとからの こま", 1, "dot"]], { growth: true }),
      draw("ピン", [["あとからの ピン", 2, "diamond"], ["はじめの ピン", 7, "diamond"]], { growth: true, targets: [1, 0] }),
      draw("つみき", [["あとからの つみき", 4, "square"], ["はじめの つみき", 4, "square"]], { growth: true, targets: [1, 0] }),
    ] },
    { title: "おはなしを まとまりと しきに", topics: [picture], phases: expression, rows: [
      draw("クリップ", [["ミナの ぶん", 6, "dot"], ["ユウの ぶん", 1, "square"]], { story: "ミナは クリップを 6こ、ユウは 1こ もって います。いっしょに すると なんこ？" }),
      draw("つみき", [["もってきた ぶん", 3, "square"], ["つくえに あった ぶん", 5, "square"]], { growth: true, targets: [1, 0], story: "つくえに つみきが 5こ ありました。ソラが 3こ もって きました。いま なんこ？" }),
      draw("かざり", [["まどの ぶん", 1, "diamond"], ["かべの ぶん", 8, "dot"], ["とびらの ぶん", 2, "square"]], { targets: [0, 1], story: "まどに かざりが 1こ、かべに 8こ、とびらに 2こ あります。まどと かべの かざりは あわせて なんこ？" }),
    ] },
    { title: "からの まとまりも しきに", topics: ["a-basic", picture, "s1-count-visual"], phases: expression, rows: [
      draw("かけら", [["まるい さら", 0, "diamond"], ["しかくい さら", 7, "diamond"]]),
      draw("かざり", [["みじかい はこ", 4, "flower"], ["ながい はこ", 0, "flower"]]),
      draw("タイル", [["ひだりの ふくろ", 0, "square"], ["みぎの ふくろ", 0, "dot"]]),
    ] },
    { title: "ぜんぶに はいる ぶんを えらぶ", topics: ["o1-add-meaning"], phases: expression, rows: [
      draw("ボタン", [["手もとの ぶん", 4, "dot"], ["はこに ある ぶん", 1, "square"], ["となりの ぶん", 2, "diamond"]], {
        story: "手もとに ボタンが 4こ、はこに 1こ あります。となりの さらにも 2こ あります。手もとと はこの ボタンを あわせると なんこ？",
      }),
      draw("つみき", [["となりの つくえ", 2, "square"], ["あとから きた ぶん", 3, "square"], ["この つくえの はじめの ぶん", 4, "square"]], {
        targets: [2, 1], growth:true,
        story: "この つくえに つみきが 4こ。あとから この つくえに 3こ きました。となりの つくえには 2こ。いま、この つくえに なんこ？",
      }),
      draw("リボン", [["はじめの ぶん", 5, "bow"], ["となりの はこ", 3, "bow"], ["あとから きた ぶん", 0, "bow"]], {
        targets:[0, 2], growth:true,
        story: "はじめに リボンが 5こ。あとから この はこに きたのは 0こ。となりの はこには 3こ。いま、この はこに なんこ？",
      }),
    ] },
  ];

  const counts = row => row.targets.map(i => row.groups[i][1]);
  const starting = row => row.growth ? [row.targets[0]] : [];
  const total = row => counts(row).reduce((sum, count) => sum + count, 0);

  function check(row, phase, state) {
    const [first, second] = counts(row);
    switch (phase) {
      case "choose":
        if (state.selected.some(i => !row.targets.includes(i))) return "unrelated";
        return state.selected.length === 2 ? "" : "two";
      case "move":
        return row.targets.every(i => state.moved.includes(i)) ? "" : "unmoved";
      case "ring":
        return state.ring ? "" : "unringed";
      case "parts": {
        const [a, b] = state.parts;
        if (a === "" || b === "") return "blank";
        if (Number(a) === first && Number(b) === second) return "";
        if (Number(a) === second && Number(b) === first) return row.growth ? "time" : "swapped";
        if ((first === 0 && Number(a) !== 0) || (second === 0 && Number(b) !== 0)) return "empty";
        if (first + second !== first && Number(a) === first + second ||
            first + second !== second && Number(b) === first + second) return "whole";
        return Number(a) !== first ? "first" : "second";
      }
      case "sign":
        return state.sign === "＋" ? "" : state.sign ? "subtract" : "blank";
      case "total": {
        if (state.total === "") return "blank";
        const n = Number(state.total);
        if (n === total(row)) return "";
        if (!total(row)) return "emptyTotal";
        if (n === first || n === second) return "partOnly";
        if (n > total(row)) return "over";
        return "under";
      }
    }
  }

  return { title, stages, counts, starting, total, check };
})();
if (typeof module !== "undefined") module.exports = CombineData;
