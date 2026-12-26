"use strict";

const RemainData = (() => {
  const title = "のこりは いくつ";
  const stages = [
    {
      title: "とった ものと のこった もの", phases: ["take", "mark", "count"],
      rows: [
        [5, 2, "おさらに みかんが 5こ。2こ たべました。", "みかん", "こ"],
        [8, 3, "はこに ビーだまが 8こ。3こ だしました。", "ビーだま", "こ"],
        [6, 5, "つみきが 6こ。5こ しまいました。", "つみき", "こ"],
      ],
    },
    {
      title: "えを しきに しよう", phases: ["take", "mark", "equation"],
      rows: [
        [9, 2, "かごに くりが 9こ。2こ わたしました。", "くり", "こ"],
        [4, 4, "つくえに カードが 4まい。4まい かたづけました。", "カード", "まい"],
        [7, 4, "ケースに えんぴつが 7ほん。4ほん かしました。", "えんぴつ", "ほん"],
      ],
    },
    {
      title: "おはなしから しきを つくる", phases: ["equation"],
      rows: [
        [9, 5, "シールを 9まい もちました。5まい はりました。", "シール", "まい"],
        [6, 2, "かごに パンが 6こ。2こ ともだちに あげました。", "パン", "こ"],
        [10, 7, "つぼに はなが 10ぽん。7ほん ぬきました。", "はな", "ほん"],
      ],
    },
    {
      title: "じぶんで たしかめよう", phases: ["equation"], solo: true,
      rows: [
        [8, 6, "ふうとうに かみが 8まい。6まい だしました。", "かみ", "まい"],
        [9, 9, "たなに ほんが 9さつ。9さつ かしだしました。", "ほん", "さつ"],
        [10, 4, "ふくろに どんぐりが 10こ。4こ つかいました。", "どんぐり", "こ"],
      ],
    },
  ];
  const example = [3, 1, "ボタンが 3こ。1こ とりました。", "ボタン", "こ"];

  function answerIssue([start, taken], phase, value) {
    const rest = start - taken;
    const text = value.normalize("NFKC").replace(/\s/g, "").replace(/−/g, "-");
    if (!text) return "blank";
    if (phase === "count") {
      if (!/^\d{1,2}$/.test(text)) return "number";
      const number = Number(text);
      if (number === rest) return "";
      if (number === taken) return "taken";
      if (number === start) return "whole";
      return "count";
    }
    const match = /^(\d{1,2})([-+])(\d{1,2})=(\d{1,2})$/.exec(text);
    if (!match) return "format";
    const [, first, sign, second, last] = match;
    if (sign === "+") return "add";
    if (Number(first) !== start) return "start";
    if (Number(second) !== taken) return Number(second) === rest ? "roles" : "second";
    if (Number(last) === rest) return "";
    return Number(last) === taken ? "taken" : Number(last) === start ? "whole" : "calculation";
  }

  return { title, stages, example, answerIssue };
})();
if (typeof module !== "undefined") module.exports = RemainData;
