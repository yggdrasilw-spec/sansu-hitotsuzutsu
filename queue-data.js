"use strict";

const QueueData = (() => {
  const title = "たしざんと ひきざん";
  const picture = "tb-x1-picture-to-expression";
  const stages = [
    { title: "まえからの ばんごうと うしろ", kind: "lineTotal", topics: [picture, "a-basic"],
      rows: [[3,5,"left"], [4,6,"left"], [2,9,"right"]] },
    { title: "うしろに いる かず", kind: "lineBack", topics: [picture, "as-sub-basic"],
      rows: [[3,5,"left"], [4,6,"left"], [2,9,"right"]] },
    { title: "ふたつの れつを あわせる", kind: "pairTotal", topics: [picture, "a-basic"],
      rows: [[3,8], [7,4], [6,5]] },
    { title: "たりない ぶんを みつける", kind: "pairGap", topics: [picture, "as-sub-basic"],
      rows: [[3,8], [9,4], [5,7]] },
    { title: "おおい ほうの かず", kind: "more", topics: [picture, "a-basic"],
      rows: [[4,4], [7,3], [2,9]] },
    { title: "すくない ほうの かず", kind: "less", topics: [picture, "as-sub-basic"],
      rows: [[8,4], [10,3], [11,9]] },
    { title: "まんなかの ひとも いれる", kind: "middle", topics: [picture, "s1-three-add"],
      rows: [[2,7,"left"], [5,5,"left"], [6,2,"right"]] },
  ];
  const ids = (count, offset = 0) => Array.from({ length: count }, (_, i) => i + offset);
  const mark = (kind, prompt, targets) => ({ kind, prompt, targets });
  const ordinal = (front, back, edge, middle, total) => {
    const distance = front + back + (middle ? 1 : 0);
    const pos = i => edge === "left" ? i : distance - 1 - i;
    const person = middle ? front : front - 1;
    const direction = edge === "left" ? "ひだり" : "みぎ";
    const facts = middle ?
      `ミオさんの まえに ${front}人、うしろに ${back}人。ぜんぶで なん人？` :
      `ミオさんは まえから ${front}ばんめ。` + (total ?
        ` うしろに ${back}人。ぜんぶで なん人？` : ` ぜんぶで ${distance}人。うしろに なん人？`);
    const start = mark("start", "れつの まえの はしを おそう。", [pos(0)]);
    const who = mark("who", "まえから かぞえて、ミオさんを おそう。", [pos(person)]);
    const rear = mark("rear", "ミオさんの うしろの 人だけを かこもう。", ids(back,person+1).map(pos));
    const fore = mark("fore", middle ? "ミオさんの まえの 人だけを かこもう。" :
      "まえの はしから ミオさんまでを かこもう。", ids(front).map(pos));
    const center = mark("center", "まんなかの ミオさんを ひとり くわえよう。", [pos(person)]);
    return {
      facts, groups: [{ label: `まえは ${direction}の はし`, count: distance, edge }],
      phases: middle ? [start, who, fore, center, rear] : [start, who, fore, rear],
      formula: middle ? `${front}＋1＋${back}` : total ? `${front}＋${back}` : `${distance}−${front}`,
      alternatives: middle ? [`${front}＋${back}`, `${front}＋2＋${back}`] :
        total ? [`${front}＋${back}＋1`, `${distance}−${front}`] :
          [`${distance}−${front-1}`, `${distance}＋${front}`],
      answer: total || middle ? distance : back, unit: "人",
    };
  };

  function comparison(kind, a, b) {
    const total = kind === "pairTotal";
    const gap = kind === "pairGap";
    const more = kind === "more";
    const twoRows = total || gap;
    const upper = { label: total ? "まる" : gap ? "ロボット" : more ? "まる" : "しかく", count: a };
    const groups = [upper];
    const phases = [];
    if (twoRows) {
      groups.push({ label: total ? "しかく" : "いす", count: b });
      const pairs = Math.min(a,b);
      phases.push(mark("pair", "ペアに なる ものを、どちらの れつからも えらぼう。",
        [...ids(pairs), ...ids(pairs,20)]));
      phases.push(total ?
        mark("all", "ぜんぶの かずを しらべよう。ふたつの れつを まるごと かこもう。",
          [...ids(a), ...ids(b,20)]) :
        mark("gap", a > b ? "いすが ない ロボットを かこもう。" : "ロボットが いない いすを かこもう。",
          a > b ? ids(a-b,b) : ids(b-a,20+a)));
    } else if (more) {
      groups.push({ label: "しかくの ふえる ぶん", count: b, offset: a });
      phases.push(mark("same", "しかくにも ある、まると おなじ かずの ぶんを かこもう。", ids(a)));
      phases.push(mark("extra", "しかくの ふえる ぶんを かこもう。", ids(b,20)));
    } else {
      phases.push(mark("extraEnd", "しかくの みぎはしから、まるより おおい ぶんを かこもう。", ids(b,a-b)));
      phases.push(mark("rest", "まると おなじ かずだけ ある ぶんを かこもう。", ids(a-b)));
    }
    const max = Math.max(a,b);
    const min = Math.min(a,b);
    const plus = total || more;
    const left = gap ? max : a;
    const right = gap ? min : b;
    const facts = total ? `まるが ${a}こ、しかくが ${b}こ。あわせて なんこ？` :
      gap ? `ロボットが ${a}たい、いすが ${b}きゃく。` +
        (a > b ? " いすは なんきゃく たりない？" : " いすは なんきゃく あまる？") :
        more ? `まるが ${a}こ。しかくは まるより ${b}こ おおい。しかくは なんこ？` :
          `しかくが ${a}こ。まるより ${b}こ おおい。まるは なんこ？`;
    return {
      facts, groups, phases,
      formula: `${left}${plus ? "＋" : "−"}${right}`,
      alternatives: [`${left}${plus ? "−" : "＋"}${right}`, `${left}${plus ? "＋" : "−"}${right-1}`],
      answer: plus ? left+right : left-right, unit: gap ? "きゃく" : "こ",
    };
  }

  function problem(stage, index) {
    const row = stage.rows[index];
    const { kind } = stage;
    const line = kind === "lineTotal" || kind === "lineBack" || kind === "middle";
    const q = line ? ordinal(...row,kind === "middle",kind === "lineTotal") : comparison(kind,...row);
    const options = [q.formula,...q.alternatives];
    q.phases.push({ kind: "equation", prompt: "かこんだ ぶんを みて、しきを えらぼう。",
      options: [...options.slice(index), ...options.slice(0,index)], targets: [q.formula] });
    const counts = [q.answer,q.answer+1,q.answer-1];
    const order = (index+1)%counts.length;
    q.phases.push({ kind: "answer", prompt: "しきの こたえを えらぼう。",
      options: [...counts.slice(order), ...counts.slice(0,order)].map(n => n+q.unit),
      targets: [q.answer+q.unit] });
    return q;
  }

  return { title, stages, problem };
})();
if (typeof module !== "undefined") module.exports = QueueData;
