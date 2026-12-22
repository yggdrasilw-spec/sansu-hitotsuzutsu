"use strict";

const DiagramData = (() => {
  const title = "図をつかって考えよう";
  const roles = ["はじめの 数", "かわった 数", "あとの 数"];
  const scenes = [
    ["びんの ビー玉", "こ", "入れました", "出しました"],
    ["たなの 絵本", "さつ", "ならべました", "手に とりました"],
    ["箱の シール", "まい", "入れました", "取り出しました"],
    ["かごの 松ぼっくり", "こ", "入れました", "出しました"],
    ["台の 手紙", "つう", "置きました", "取りました"],
  ];
  // [direction, unknown role, start, change, setting, end-first reading]
  const stages = [
    { title: "ふえて あとに いくつ？", rows: [
      [1,2,8,7,0], [1,2,21,6,1], [1,2,16,9,2], [1,2,32,13,3],
    ] },
    { title: "ふえた 分は いくつ？", inverse: true, rows: [
      [1,1,9,4,3], [1,1,26,8,2], [1,1,31,12,4], [1,1,17,6,0,true],
    ] },
    { title: "ふえる 前は いくつ？", inverse: true, rows: [
      [1,0,7,5,2], [1,0,14,8,0], [1,0,33,16,3], [1,0,27,14,1,true],
    ] },
    { title: "へって あとに いくつ？", rows: [
      [-1,2,17,8,4], [-1,2,29,13,1], [-1,2,34,6,3], [-1,2,48,17,0],
    ] },
    { title: "へった 分は いくつ？", inverse: true, rows: [
      [-1,1,14,9,0], [-1,1,31,7,3], [-1,1,52,24,1], [-1,1,44,19,2,true],
    ] },
    { title: "へる 前は いくつ？", inverse: true, rows: [
      [-1,0,19,7,2], [-1,0,35,17,4], [-1,0,41,12,0], [-1,0,53,26,3,true],
    ] },
    { title: "おなじ 図で □を うつそう", inverse: true, paired: true, rows: [
      [-1,2,23,14,2], [-1,0,23,14,2], [1,2,18,9,4], [1,1,18,9,4],
    ] },
    { title: "お話に あわせて 図と 式を", inverse: true, rows: [
      [1,1,22,15,3,true], [-1,1,46,18,0], [1,0,28,13,2], [-1,0,61,23,1,true],
    ] },
  ];

  function problem(stage, index) {
    const [direction, unknown, first, change, scene, back] = stage.rows[index];
    const increasing = direction === 1;
    const values = [first, change, first + direction * change];
    const whole = increasing ? 2 : 0;
    const steady = increasing ? 0 : 2;
    const slots = [whole, steady, 1];
    const [subject, unit, add, remove] = scenes[scene];
    const amount = role => values[role] + unit;
    const sentences = [
      "はじめは " + (unknown === 0 ? "何" + unit : amount(0)) + (unknown === 0 ? " ありましたか。" : " ありました。"),
      (unknown === 1 ? "何" + unit : amount(1)) + (increasing ? " " + add : " " + remove) + (unknown === 1 ? "か。" : "。"),
      "いまは " + (unknown === 2 ? "何" + unit : amount(2)) + (unknown === 2 ? " ありますか。" : " あります。"),
    ];
    const order = (back ? [2,1,0] : [0,1,2]).filter(role => role !== unknown).concat(unknown);
    const cards = order.slice();
    cards.splice(index % 3, 0, cards.pop());
    if (index % 2 === 0) cards.reverse();
    const known = order.slice(0,2).map(role => values[role]);
    const [small, big] = known.slice().sort((a,b) => a-b);
    const sum = known.join(" ＋ ");
    const diff = big + " − " + small;
    const reverse = small + " − " + big;
    const options = [sum, diff, reverse];
    const offset = (index + unknown + whole/2) % options.length;
    return { direction, unknown, whole, slots, values, subject, unit, sentences, order, cards,
      options: options.slice(offset).concat(options.slice(0, offset)),
      equation: unknown === whole ? sum : diff, answer: values[unknown] };
  }

  return { title, roles, stages, problem };
})();
if (typeof module === "object") module.exports = DiagramData;
