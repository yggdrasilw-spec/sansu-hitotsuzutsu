"use strict";

const ReviewData = (() => {
  const title = "まとめ";
  const stages = [
    {
      key: "trade", area: "数と 計算", title: "ばらを まとめて 式に", rows: [[2, 13], [4, 11], [3, 14]],
      topics: ["tb-n2-unit-ten-hundred-thousand", "s2-add-column"],
      practice: ["place/1", "prep/3"], example: "ばら12こなら、10こを たば1本にして、ばらが2こ のこるよ。10＋2＝12。",
    },
    {
      key: "story", area: "数と 計算", title: "図の □から 式に", rows: [[36, 19, 0], [42, 16, 1], [51, 28, 0]],
      topics: ["tb-x2-word-op-choice"],
      practice: ["diagram/7", "diagram/3"], example: "ぜんぶで18まい。青が7まいなら、のこりの色は右の部分。18−7＝11まい。",
    },
    {
      key: "shape", area: "図形", title: "へんを しるして 形を 見分ける", rows: [[1], [0], [2]],
      topics: ["tb-g2-tri-quad", "tb-g2-elements"],
      practice: [], example: "角から 次の角までの まっすぐな線が へん。たとえば、へんが3本なら 三角形だよ。",
    },
    {
      key: "length", area: "そくてい", title: "ものさしの どこから どこまで", rows: [[1, 5], [3, 6], [2, 7]],
      topics: ["s2-length"],
      practice: [], example: "2 cmの めもりから 8 cmの めもりまでなら、8−2＝6 cm。",
    },
    {
      key: "time", area: "そくてい", title: "時こくの あいだを 数える", rows: [[7, 40, 3], [9, 50, 4], [2, 25, 2]],
      topics: ["s2-time"],
      practice: ["minutes/3"], example: "3時10分から 3時30分。5分の あいだが4つだから、5＋5＋5＋5＝20分。",
    },
    {
      key: "graph", area: "データ", title: "グラフの ちがいを 式に", rows: [[3, 7], [6, 2], [5, 3]],
      topics: ["tb-d2-table-graph"],
      practice: ["graph/6", "graph/7"], example: "□が8こと1こ。1こずつ そろえると、多い方に7こ のこるよ。8−1＝7。",
    },
  ];

  const shapes = [
    [[10, 73], [41, 16], [88, 80]],
    [[13, 55], [49, 15], [88, 42], [60, 84]],
    [[8, 40], [44, 12], [88, 28], [79, 75], [30, 85]],
  ];
  const range = count => Array.from({ length: count }, (_, i) => i);
  const clock = total => (Math.floor(total / 60) % 12 || 12) + "時" + String(total % 60).padStart(2, "0") + "分";

  function question(key, row, index) {
    const [a,b,c] = row;
    let visual, target, answers, notes, prompts, hints, explain;
    if (key === "trade") {
      visual = { tens: a, loose: b };
      target = { count: 10 };
      const total = a * 10 + b;
      const after = (a + 1) * 10;
      answers = [`${after}＋${b-10}＝${total}`, `${a*10}＋${b-10}＝${total-10}`, `${after}＋${b}＝${total+10}`];
      notes = ["", "交かんで ふえた 十の たばも 数えよう。", "たばに した 10こは、ばらから へるよ。"];
      prompts = ["ばらを 10こ えらんで、十の たばに しよう。", "今の たばと ばらに あう 式は どれ？"];
      hints = [
        ["一の ばらの わくを 見よう。", "押した ばらの 数を 見ながら、10こに そろえよう。", "お手本の はじめの 1こに 印を つけたよ。"],
        ["交かんの あとの 十の たばを 見よう。", "たば1本は 10。ばら1こは 1。分けて 数えよう。", `十の たばが ${a+1}本で ${after}。ばらは 自分で 数えよう。`],
      ];
      explain = `たば ${a+1}本と ばら ${b-10}こで ${total}。交かんしても 数は 同じ。`;
    } else if (key === "story") {
      const known = 1 - c;
      const names = ["青い紙", "黄色い紙"];
      visual = { whole: a, part: b, missing: c, names };
      target = { picks: [c] };
      answers = [`${a}−${b}＝${a-b}`, `${a}＋${b}＝${a+b}`, `${b}−${b}＝0`];
      notes = ["", "ぜんぶの 数に、もう 入っている 紙を たしているよ。", "ひく 前の 数は、ぜんぶの "+a+"まいだよ。"];
      prompts = [`紙は ぜんぶで ${a}まい。${names[known]}は ${b}まい。${names[c]}の 数が 入る ところを えらぼう。`,
        `□に 入る ${names[c]}の 数を もとめる 式は どれ？`];
      hints = [
        ["二つの 色の わくを 見よう。", "上の 帯は ぜんぶ。下の 二つは 色ごとの 部分だよ。", `${names[known]}には ${b}が 入って いるね。`],
        ["□と 上の 長い 帯を 見くらべよう。", "ぜんぶから、分かって いる 色の 分を 取ろう。", `はじめに ぜんぶの 数を 書くよ。${a} − □。`],
      ];
      explain = "ぜんぶから 分かっている 部分を ひくと、もう一つの 部分が 分かる。";
    } else if (key === "shape") {
      const vertices = shapes[a];
      visual = { vertices };
      target = { picks: range(vertices.length) };
      const names = {3:"三角形", 4:"四角形", 5:"五角形"};
      answers = [vertices.length, ...[3,4,5].filter(n => n !== vertices.length)].map(n => n + "本・" + names[n]);
      notes = ["", "角から 次の角までで 1本。しるしの 数を 数えよう。", "図を 一周して、同じ へんを 二回 数えて いないか たしかめよう。"];
      prompts = ["へんを 1本ずつ 押して、ぜんぶに しるしを つけよう。", "へんの 数と 形の 名まえの 組は どれ？"];
      hints = [
        ["小さな まるは 角の ところ。その あいだの 線を 見よう。", "線に そって 一周しよう。角を こえたら 次の へん。", "はじめの 1本に お手本の 印を つけたよ。"],
        ["線の 上の しるしを 見よう。", "へんは 角から 次の角までの まっすぐな 線だよ。", "たとえば、しるしが 4つなら へんが 4本。"],
      ];
      explain = "形の むきや へんの 長さが 変わっても、へんの 数で 名まえを 見分けられる。";
    } else if (key === "length") {
      visual = { start: a, end: b };
      target = { picks: [a,b] };
      answers = [`${b}−${a}＝${b-a} cm`, `${b}−0＝${b} cm`, `${b}＋${a}＝${b+a} cm`];
      notes = ["", "はしは 0 から 始まって いないよ。", "二つの 数を あわせると、はしの あいだの 長さには ならないよ。"];
      prompts = ["テープの 左右の はしに あう めもりを えらぼう。", "テープの 長さを もとめる 式は どれ？"];
      hints = [
        ["テープの 左右の はしから、下に 目を うつそう。", "テープを のばしたり、ずらしたり せずに、真下の めもりを 見よう。", `左は ${a} cm の めもり。右を 見つけよう。`],
        ["二つの しるしの あいだを 見よう。", "めもりから 次の めもりまでが 1 cm。あいだ だけを 数えよう。", `右の ${b} cm から、テープが ない 左の 分を ひこう。`],
      ];
      explain = `${a} cm から ${b} cm までに 1 cmの あいだが ${b-a}こ ある。`;
    } else if (key === "time") {
      const start = a*60+b;
      visual = { start, end: start+c*5 };
      target = { picks: range(c).map(i => i+1) };
      const sums = n => Array(n).fill(5).join("＋");
      answers = [`${sums(c)}＝${c*5}分`, `${sums(c+1)}＝${(c+1)*5}分`, `${c}分`];
      notes = ["", "青い しるしの 外の あいだも 数えて いるよ。", "1つの あいだは 1分 ではなく 5分 だよ。"];
      prompts = [`${clock(start)}から ${clock(visual.end)}までの、5分ずつの あいだを えらぼう。`, "たった 時間を あらわすのは どれ？"];
      hints = [
        ["はじめ と おわり の しるしを 見つけよう。", "しるしの 点ではなく、しるしから しるしまでの あいだを えらぼう。", "はじめの 5分に お手本の 印を つけたよ。"],
        ["えらんだ あいだを 数えよう。", "あいだの 1つ分は 5分。5分ずつ たそう。", "5＋ □ の ように、5分を 足して いこう。"],
      ];
      explain = `5分の あいだが ${c}つで、${c*5}分 たった。`;
    } else {
      const large = Math.max(a,b);
      const small = Math.min(a,b);
      visual = { bars: [a,b] };
      const longer = a > b ? 0 : 1;
      target = { picks: range(large-small).map(i => longer*10+small+i) };
      answers = [`${large}−${small}＝${large-small}`, `${large}＋${small}＝${large+small}`, `${large}−0＝${large}`];
      notes = ["", "それは あわせた 数だよ。二つの 列で そろわなかった 分を 見よう。", "多い 方の ぜんぶ ではなく、そろわなかった 分を 見よう。"];
      prompts = ["左から 1ますずつ くらべて、上と 下で そろわない しるしを えらぼう。", "二つの 数の ちがいを あらわす 式は どれ？"];
      hints = [
        ["二つの 列の 左はしを 見よう。", "上と 下に しるしが あれば 1組。相手が いない しるしを さがそう。", "そろわない はじめの 1ますに お手本の 印を つけたよ。"],
        ["えらんだ ますが ちがいの 分だよ。", "多い 数から、そろった 分を ひくよ。", `多い 数は ${large}。いくつ ひけば いいかな？`],
      ];
      explain = `${small}こずつ そろえると、多い 方に ${large-small}こ のこる。`;
    }
    const options = answers.map((label, i) => ({ label, correct: i === 0, note: notes[i] }));
    const shift = (index + stages.findIndex(stage => stage.key === key)) % options.length;
    return { visual, target, options: [...options.slice(shift), ...options.slice(0,shift)], prompts, hints, explain };
  }

  function issue(key, target, picked) {
    if (target.count) return picked.length === target.count ? "" :
      picked.length < target.count ? "えらんだ ばらは まだ 10こ より 少ないよ。" : "えらんだ ばらが 10こ より 多いよ。";
    const extra = picked.some(value => !target.picks.includes(value));
    if (key === "story") return extra ? "そこには 数が 分かっている 紙が 入るよ。" :
      picked.length ? "" : "□が 入る 場所を えらぼう。";
    if (extra) return {
      length: "しるしが テープの はしの 真下に あるか、見てみよう。",
      time: "はじめ より 前や、おわり より あとの あいだが 入っているよ。",
      graph: "上と 下に しるしが ある ますは、同じ 数の 分だよ。",
    }[key];
    if (target.picks.length !== picked.length) return {
      shape: "まだ しるしを つけていない へんが あるよ。",
      length: "左と 右、二つの はしを たしかめよう。",
      time: "はじめと おわりの あいだで、まだ えらんでいない ところが あるよ。",
      graph: "そろわない しるしが、ほかにも あるよ。",
    }[key];
    return "";
  }

  return { title, stages, range, clock, question, issue };
})();
if (typeof module === "object") module.exports = ReviewData;
