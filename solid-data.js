"use strict";

const SolidData = (() => {
  const title = "かたちあそび";
  const topic = "tb-g1-shape-features";
  const families = ["box", "tube", "ball"];
  const features = ["かどの ある たいらな ところ", "まるい たいらな ところ", "たいらな ところは ない"];
  const solid = (kind, size, color, pattern, view = 0, name = "") =>
    ({ kind, size, color, pattern, view, name });
  const box = (name, size, color, pattern, view) => solid("box", size, color, pattern, view, name);
  const tube = (name, size, color, pattern, view) => solid("tube", size, color, pattern, view, name);
  const ball = (name, size, color, pattern, view) => solid("ball", size, color, pattern, view, name);
  const model = kind => solid(kind, 1, 0, 0);
  const match = (target, order) => ({ mode:"match", target, choices: order.map(model) });
  const inspect = target => ({ mode:"inspect", target });
  const sort = (kind, ...choices) => ({ mode:"sort", target:model(kind), choices });
  const stages = [
    { title:"かたちの みほんを えらぶ", rows:[
      match(box("おちゃの はこ", .9, 1, 1, 1), ["tube","box","ball"]),
      match(tube("えんぴつを いれる つつ", 1.05, 2, 2, 2), ["ball","box","tube"]),
      match(ball("あそびの ボール", .76, 3, 1, 1), ["ball","tube","box"]),
    ] },
    { title:"まわして たいらな ところを みる", rows:[
      inspect(tube("おかしの かん", .87, 1, 2, 2)),
      inspect(ball("おもちゃの たま", 1.08, 2, 2, 1)),
      inspect(box("せっけんの はこ", 1.03, 3, 2, 1)),
    ] },
    { title:"おなじ かたちの なかまを あつめる", rows:[
      sort("box", tube("いろえんぴつの かん", 1, 2, 1, 1),
        box("つみき", .69, 2, 2, 2), box("ティッシュの はこ", 1.08, 3, 1, 1)),
      sort("ball", ball("おおきな ボール", 1.08, 3, 1, 2),
        tube("まるい ふたの かん", 1.02, 3, 1, 2), ball("ビーだま", .67, 1, 2, 0)),
      sort("tube", tube("ふたつきの ちいさな かん", .78, 2, 0, 2),
        tube("ジュースの かん", 1.03, 1, 2, 0), ball("まり", .78, 2, 0, 2)),
    ] },
    { title:"じぶんで たしかめよう", rows:[
      sort("ball", tube("たかい かん", .79, 1, 2, 2), ball("けいとの たま", .79, 1, 2, 2),
        ball("ゴムの ボール", 1.06, 2, 1, 1)),
      sort("tube", box("ほそい はこ", 1.06, 2, 2, 2), tube("えのぐを いれる つつ", .68, 3, 2, 1),
        tube("もようの ある かん", 1.1, 2, 1, 2)),
      sort("box", box("プレゼントの はこ", 1.06, 2, 1, 2),
        box("ちいさな はこ", .72, 3, 2, 0), tube("ひくい かん", .72, 3, 2, 0)),
    ] },
  ].map(stage => ({ ...stage, topics:[topic] }));

  function issue(q, picks, turned = false) {
    if (q.mode === "inspect" && !turned) return "turn";
    if (!picks.length) return "blank";
    const family = families.indexOf(q.target.kind);
    if (q.mode === "inspect") {
      if (picks[0] === family) return "";
      return q.target.kind === "ball" || picks[0] === 2 ? "flat" : "edge";
    }
    const wrong = picks.find(i => q.choices[i].kind !== q.target.kind);
    if (wrong !== undefined) {
      const picked = q.choices[wrong].kind;
      return picked !== "box" && family !== 0 ? "round" : "surface";
    }
    return q.mode === "sort" && q.choices.some((item, i) => item.kind === q.target.kind && !picks.includes(i))
      ? "missing" : "";
  }
  return { title, stages, families, features, issue };
})();

if (typeof module !== "undefined") module.exports = SolidData;
