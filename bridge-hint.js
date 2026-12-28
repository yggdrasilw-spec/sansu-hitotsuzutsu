"use strict";

const BridgeHint = (() => {
  const oneDigit = n => Number.isInteger(n) && n >= 1 && n <= 9;
  const isCarry = (a, b) => oneDigit(a) && oneDigit(b) && a + b > 10;
  const isBorrow = (a, b) => Number.isInteger(a) && a > 10 && a < 19 && oneDigit(b) && b > a - 10;

  function branch(parent, first, second, labels) {
    return '<div class="bridge-hint-branch">' +
      '<strong class="bridge-hint-parent">' + parent + '</strong>' +
      '<svg viewBox="0 0 180 24" aria-hidden="true" focusable="false"><path d="M90 2L45 22 M90 2L135 22"/></svg>' +
      '<div class="bridge-hint-parts"><span><strong>' + first + '</strong>' + labels[0] +
      '</span><span><strong>' + second + '</strong>' + labels[1] + '</span></div></div>';
  }

  function carryClue({a, b, gap}, phase) {
    if (!isCarry(a, b)) return "";
    if (phase === "gap") return branch(10, a, "□", ["はじめの かず", "あきの ぶん"]);
    if (phase === "rest") return branch(b, gap, "□", ["10に いれた", "のこり"]);
    return "";
  }

  function borrowClue({a, b, ones}, phase) {
    if (!isBorrow(a, b)) return "";
    if (phase === "ones") return branch(a, 10, "□", ["10の たば", "もとの ばら"]);
    if (phase === "rest") return branch(a, 10, ones, ["ここから " + b + "こ とる", "そのまま のこす"]);
    return "";
  }

  function carrySteps({a, b, gap, rest, total}, alternate) {
    const base = alternate ? Math.max(a, b) : a;
    const source = alternate ? Math.min(a, b) : b;
    const transfer = alternate ? 10 - base : gap;
    const left = alternate ? source - transfer : rest;
    return [
      branch(source, transfer, left, ["10に いれる", "のこり"]),
      '<p>' + base + ' ＋ ' + transfer + ' ＝ 10</p>',
      '<p>10 ＋ ' + left + ' ＝ ' + total + '</p>',
    ];
  }

  function borrowSteps({a, b, ones, rest, total}, alternate) {
    if (alternate) return [
      branch(b, ones, b - ones, ["10まで ひく", "あとから ひく"]),
      '<p>' + a + ' − ' + ones + ' ＝ 10</p>',
      '<p>10 − ' + (b - ones) + ' ＝ ' + total + '</p>',
    ];
    return [
      branch(a, 10, ones, ["10の たば", "もとの ばら"]),
      '<p>10 − ' + b + ' ＝ ' + rest + '</p>',
      '<p>' + rest + ' ＋ ' + ones + ' ＝ ' + total + '</p>',
    ];
  }

  function example(type, current, phase, step, alternate, button) {
    const { a, b } = current;
    const addition = type === "carry";
    if (!(addition ? isCarry(a, b) : isBorrow(a, b))) return "";
    const samples = addition ?
      (alternate ? [[4,8],[3,9],[5,9],[6,9],[6,8]] : [[9,4],[8,7],[6,5],[7,6],[9,9],[5,8]]) :
      [[14,9],[12,7],[13,7],[16,8],[11,5],[13,9]];
    const parts = addition ? CarryData.parts : BorrowData.parts;
    const key = { select: "gap", move: "rest", take: "b" }[phase] || phase;
    const candidates = samples.map(parts).filter(q => q.total !== current.total);
    const sample = candidates.find(q => key === undefined || q[key] !== current[key]) || candidates[0];
    const steps = (addition ? carrySteps : borrowSteps)(sample, alternate);
    const title = addition ?
      (alternate ? "おおきい かずから 10を つくる" : "ひだりの かずから 10を つくる") :
      (alternate ? "2かいに わけて ひく" : "10から ひいて、たす");
    return '<div class="bridge-hint-example"><p><strong>べつの れい</strong>　' + title + '</p>' +
      '<p class="bridge-hint-equation">' + sample.a + (addition ? ' ＋ ' : ' − ') + sample.b + ' ＝ ？</p>' +
      '<div class="bridge-hint-steps">' + steps.slice(0, step).join("") + '</div>' +
      button("example-step", step === steps.length ? "みほんを はじめから" : step === 0 ? "わけかたを みる" : "みほんの つぎへ") +
      button("example-method", alternate ? "れんしゅうと おなじ やりかた" : "べつの やりかたも みる") + '</div>';
  }

  function carryModel(q) {
    return branch(q.b, q.gap, q.rest, ["10に いれた", "のこり"]);
  }

  function borrowModel(q) {
    return branch(q.a, 10, q.ones, ["ここから " + q.b + "こ とった", "そのまま のこした"]);
  }

  return { isCarry, isBorrow, carryClue, borrowClue, carryModel, borrowModel, example };
})();
