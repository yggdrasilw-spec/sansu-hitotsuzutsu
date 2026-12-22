"use strict";

const FractionData = (() => {
  const title = "分数とは";
  const topic = "tb-f2-simple-frac";
  const stages = [
    { title: "同じ 大きさに 分ける", key: "equal", values: [2, 3, 4] },
    { title: "図と 分数を よむ", key: "read", values: [3, 2, 4] },
    { title: "何分の一か 見つける", key: "find", values: [2, 4, 3] },
    { title: "線を 入れて 一つ分を ぬる", key: "cut", values: [2, 3, 4] },
    { title: "テープの 一つ分を はかる", key: "measure", values: [3, 4, 2] },
    { title: "一つ分から もとの 長さを 作る", key: "whole", values: [4, 2, 3] },
    { title: "くらべる 向きを かえる", key: "compare", values: [2, 4, 3] },
  ];
  const range = n => Array.from({ length: n }, (_, i) => i);
  const reading = n => n + "分の1";
  const pieces = (n, width = 2) => range(n).map(() => width);
  const same = (left, right) => left.length === right.length && right.every(value => left.includes(value));
  function widths(total, cuts) {
    const ends = [0, ...cuts.slice().sort((a, b) => a - b), total];
    return ends.slice(1).map((end, i) => end - ends[i]);
  }

  const details = {
    equal: ["帯の はしから はしまでを 見よう。", "分けた 一つ一つの はばを くらべよう。", "一つ目と 二つ目が 同じ 長さか、はしを 見くらべよう。"],
    paint: ["分けた あとに できた 部分を 見よう。", "同じ 大きさの 部分から 一つ ぬろう。", "ぬった 部分に しるしが 一つ つくよ。"],
    read: ["分数の 線の 下を 見よう。", "線の 下は 同じ 大きさに 分けた 数。上は とった 数。", "よむ ときは、線の 下の 数が 先だよ。"],
    notation: ["帯の はしから はしまでを 見よう。", "同じ 大きさの 部分を ぜんぶ 数えて、線の 下に おこう。", "線の 上には、とった 1 が 入るよ。"],
    find: ["図の 外の わくと、しるしの ある 部分を 見よう。", "同じ 大きさが いくつ分で ぜんぶに なるか 考えよう。", "ますの ある 図では、ぬった ますと ぜんぶの ますを 数えよう。"],
    cut: ["紙の 左はしを 見よう。", "一つ分と 同じ はばを、左はしから くりかえそう。", "まず 左から 2ますの ところに 線を 入れよう。"],
    measure: ["しるしの ある 部分の りょうはしを 見よう。", "その あいだの 1 cmの ますを 数えよう。", "線と 線の あいだが 1 cm。はじめの 1ますを 指して みよう。"],
    copies: ["見本と もとの テープの 左はしを 見よう。", "すきまが できないように、一つ分ずつ おこう。", "はじめの 一つ分を、左の はしに おいて みよう。"],
    count: ["上下の テープの 左はしを 見よう。", "つないだ 一つ分を 一つずつ 数えよう。", "はしまで ならんだ 青い 部分を 全部 数えるよ。"],
    base: ["文の「の」の 前の テープを 見よう。", "もとに する テープが、くらべる ときの ぜんぶだよ。", "どの テープから 見て いるか、文を もう一ど よもう。"],
    relation: ["もとに する テープに「もと」の 印が あるよ。", "くらべる テープが 一つ分か、いくつ分か 見よう。", "くらべる テープの 方が 長い ときは「倍」で 表すよ。"],
  };
  const multiple = (n, value) => [value, value + 1, value - 1].map(number => ({
    label: number + n,
    note: number === value ? "" : number > value ? "線ではなく、線と 線の あいだを 数えよう。" : "右の はしまで、あいだを 数えよう。",
  }));
  const marks = (kind, prompt, count, answer) => ({ kind, prompt, count, answer, hints: details[kind] });
  function choice(kind, prompt, options, index) {
    const shift = index % options.length;
    return {
      kind, prompt, options: [...options.slice(shift), ...options.slice(0, shift)],
      answer: [(options.length - shift) % options.length], hints: details[kind],
    };
  }
  const symbol = (denominator, numerator = 1, note = "") => ({
    label: numerator + "/" + denominator, denominator, numerator, note,
  });
  const notation = (n, index) => choice("notation", "今の 一つ分を、分数で 表そう。",
    [symbol(n), ...[2,3,4].filter(other => other !== n).map(other => symbol(other, 1,
      other === n-1 ? "下の 数は 区切りの 線の 本数では なく、分けた 部分の 数だよ。" :
        "外の はしまでを 一つの 全体として、同じ 大きさの 部分を 数えよう。"))], index);
  const paint = n => marks("paint", "同じ 大きさに 分けた うち、一つ分を ぬろう。", n, null);

  function problem(stage, index) {
    const n = stage.values[index];
    const key = stage.key;
    const band = pieces(n);
    const marked = (index + 1) % n;
    let phases;
    let visual = { band };
    let explain = "同じ 大きさに " + n + "つに 分けた 一つ分は、" + reading(n) + "。";
    if (key === "equal") {
      const uneven = [1, 3, ...band.slice(2)];
      phases = [
        choice("equal", n + "つとも 同じ 大きさに 分けた 紙を えらぼう。", [
          { band }, { band: uneven, note: "分けた 数は 合って いるよ。短い 部分と 長い 部分が あるね。" },
          { band: pieces(n+1), note: "同じ 大きさだね。分けた あとの 部分の 数も 見よう。" },
        ], index + 1),
        paint(n), notation(n, index),
      ];
    } else if (key === "read") {
      visual.marked = marked;
      phases = [
        marks("paint", "しるしの ある 一つ分を おそう。", n, [marked]),
        notation(n, index + 1),
        choice("read", "この 分数を どう よむ？", [
          { label: reading(n) },
          { label: "1分の" + n, note: "線の 下を 先に よむよ。図の 同じ 大きさの 部分の 数だね。" },
          { label: reading(n + 1), note: "線の 下に ある 数を もう一ど 見よう。" },
        ], index + 2),
      ];
    } else if (key === "find") {
      const target = n === 2 ? { mask: [[1,0,0,0],[1,0,0,0],[1,1,1,1]] } : { band, marked };
      const near = n === 2 ? { mask: [[1,0,0,0],[1,1,0,0],[1,1,0,0]] } : { band: [1,3,...band.slice(2)], marked: 0 };
      const other = n === 2 ? { mask: [[1,1,1,1],[0,0,0,0],[0,0,0,0]] } : { band: pieces(n+1), marked };
      visual = target;
      phases = [
        choice("find", "ぬった 部分が、ぜんぶの " + reading(n) + "の 図は どれ？", [
          target, { ...near, note: "ぬった 部分と、のこりの 大きさを たしかめよう。" },
          { ...other, note: "ぬった 部分と 同じ 大きさが、ぜんぶに いくつ分 入るかな。" },
        ], index),
        choice("count", "ぬった 部分と 同じ 大きさが、ぜんぶに いくつ分 ある？", multiple("つ分", n), index + 2),
      ];
      if (n === 2) explain = "青は 6ます、ぜんぶは 12ます。形が ちがっても、青と のこりは どちらも 6ますで 同じ 大きさ。青は 2分の1。";
    } else if (key === "cut") {
      phases = [
        marks("cut", "紙を 同じ 大きさに " + n + "つに 分けよう。線を 入れる ところを おそう。",
          2*n, range(n-1).map(i => (i+1)*2)),
        paint(n), notation(n, index + 2),
      ];
    } else if (key === "measure") {
      const part = [3, 4, 5][index];
      visual = { band: pieces(n, part), marked, measure: true };
      phases = [
        marks("paint", "同じ 長さに 分けた テープの、しるしの ある 一つ分を おそう。", n, [marked]),
        choice("measure", "一つ分は 何 cm？ 下の めもりで はかろう。", multiple(" cm", part), index),
      ];
      explain = n + "つとも " + part + " cm。しるしの 部分は、もとの テープの " + reading(n) + "で、" + part + " cm。";
    } else if (key === "whole") {
      phases = [
        marks("copies", "短い テープと 同じ 長さを つないで、もとの テープに ぴったり そろえよう。", n + 1, [n]),
        choice("count", "もとの テープは、短い テープの いくつ分？", multiple("つ分", n), index),
      ];
      explain = "短い テープを " + n + "つ つなぐと、もとの 長さ。短い テープは、もとの " + reading(n) + "。";
    } else {
      const baseNames = ["長い テープ", "みじかい テープ"];
      const base = index % 2;
      phases = [
        { ...marks("base", baseNames[base] + "の 長さを もとに するよ。もとの テープを おそう。", 2, [base]), options: baseNames.map(label => ({ label })) },
        choice("relation", baseNames[1-base] + "は、" + baseNames[base] + "の 何分の一？ それとも 何倍？", [
          { label: base ? n + "倍" : reading(n) },
          { label: base ? reading(n) : n + "倍", note: "もとと くらべる テープの 向きを たしかめよう。" },
          { label: base ? (n+1) + "倍" : reading(n+1), note: "短い テープが いくつ分で 長い テープに なるか 数えよう。" },
        ], index + 1),
      ];
      explain = "長い テープは、短い テープの " + n + "倍。短い テープは、長い テープの " + reading(n) + "。";
    }
    return { n, key, visual, phases, explain };
  }

  function issue(phase, picks) {
    if (!picks.length) return { message: "まず、図や 答えを おそう。", incomplete: true };
    if (phase.kind === "paint" && phase.answer === null) {
      return picks.length === 1 ? null : { message: "ぬるのは 一つ分。もう一ど おすと 色を もどせるよ。" };
    }
    if (same(picks, phase.answer)) return null;
    if (phase.kind === "paint" && picks.length > 1) {
      return { message: "しるし ●の 一つ分だけを のこそう。もう一ど おすと 色を もどせるよ。" };
    }
    if (phase.kind === "cut") {
      return { message: picks.length === phase.answer.length ?
        "分けた 数は 合って いるよ。ますを 数えて、どこも 同じ はばに しよう。" :
        "線の 本数と、できた 部分の 数は ちがうよ。はしから 部分を 数えよう。" };
    }
    if (phase.kind === "copies") {
      return { message: picks[0] < phase.answer[0] ?
        "右の はしまで まだ とどかないよ。" : "右の はしから はみ出したよ。一つ分を はずそう。" };
    }
    return { message: phase.options?.[picks[0]]?.note ||
      (phase.kind === "base" ? "文の「の」の 前に ある テープを 見よう。" : "しるし ●の ある 一つ分を 見つけよう。") };
  }
  return { title, topic, stages, range, reading, pieces, widths, problem, issue };
})();
if (typeof module === "object") module.exports = FractionData;
