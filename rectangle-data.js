"use strict";

const RectangleData = (() => {
  const title = "長方形と正方形";
  const topic = "tb-g2-rect-square-righttri";
  const trial = "https://yggdrasilw-spec.github.io/shogakusansu-trial/";
  const shapes = {
    rectangle: "長方形（ちょうほうけい）",
    square: "正方形（せいほうけい）",
    triangle: "直角三角形（ちょっかくさんかくけい）",
    other: "どれでも ない",
  };
  const quad = (width, height, turn = 0) => {
    const angle = turn * Math.PI / 180;
    return [[-width,-height],[width,-height],[width,height],[-width,height]].map(([x,y]) =>
      [140+x*Math.cos(angle)-y*Math.sin(angle), 104+x*Math.sin(angle)+y*Math.cos(angle)]);
  };
  const corners = vertices => vertices.flatMap((p,i) => {
    const prev = vertices.at(i-1);
    const next = vertices[(i+1)%vertices.length];
    const dot = (prev[0]-p[0])*(next[0]-p[0]) + (prev[1]-p[1])*(next[1]-p[1]);
    return Math.abs(dot) < 0.001 ? [i] : [];
  });
  // Indices follow the outline. Diagram positions and lengths use the same scale within each question.
  const outline = (a,b,turn = 0) => ({vertices:quad(a*10,b*10,turn), lengths:[a,b,a,b]});
  const perimeterPractice = {
    title:"辺を 1本ずつ たどる れんしゅう",
    rows:[
      {kind:"trace", ...outline(6,4)},
      {kind:"trace", ...outline(4,4,22)},
      {kind:"total", ...outline(8,3,12)},
    ],
  };
  const quadCheck = (a,b,turn,answer) => ({
    kind:"classify", vertices:quad(a*10,b*10,turn), lengths:[a,b,a,b], turn:0, answer,
  });
  const triangleCheck = (vertices,answer) => ({kind:"classify", vertices, turn:0, answer});
  const rectangleCheck = quadCheck(7,4,10,"rectangle");
  const squareCheck = quadCheck(5,5,-12,"square");
  const rightCheck = triangleCheck([[80,135],[178,135],[80,65]],"triangle");
  const skewCheck = triangleCheck([[80,144],[210,144],[149,52]],"other");
  const shapeConfirm = {
    rectangle:quadCheck(8,4,36,"rectangle"),
    square:quadCheck(5,5,9,"square"),
    triangle:triangleCheck([[125,93],[215,138],[89,165]],"triangle"),
    other:triangleCheck([[81,133],[182,161],[136,49]],"other"),
  };
  const practiceFor = p => {
    if (p.kind === "total") return perimeterPractice;
    const isQuad = p.vertices.length === 4;
    return {
      title:"かどと 辺を くらべる れんしゅう",
      rows:[
        ...(isQuad ? [rectangleCheck,squareCheck] : [rightCheck,skewCheck]),
        {...shapeConfirm[p.answer],kind:"name",solo:true},
      ],
    };
  };
  const stages = [
    {title:"直角カードを あてる", rows:[
      {kind:"gauge", vertices:[[87,144],[198,144],[87,47]], turn:3},
      {kind:"gauge", vertices:[[82,150],[194,122],[147,41]], turn:1},
      {kind:"gauge", vertices:[[103,150],[184,104],[24,53]], turn:3},
    ]},
    {title:"直角に しるしを つける", rows:[
      {kind:"corners", vertices:quad(49,49,31)},
      {kind:"corners", vertices:[[67,61],[198,61],[198,152],[45,152]]},
      {kind:"corners", vertices:[[80,51],[182,85],[57,120]]},
    ]},
    {title:"同じ 長さの 辺を さがす", rows:[
      {kind:"edges", ...outline(8,4,12), base:0},
      {kind:"edges", ...outline(5,5,29), base:1},
      {kind:"edges", ...outline(7,4,-18), base:1},
    ]},
    {title:"まわりを たどって はかる", rows:[
      {kind:"trace", ...outline(7,4)},
      {kind:"trace", ...outline(6,6,12)},
      {kind:"trace", vertices:[[67,145],[157,145],[67,25]], lengths:[3,5,4]},
    ]},
    {title:"じぶんで たしかめよう", solo:true, rows:[
      {kind:"name", vertices:quad(76,36,27), answer:"rectangle"},
      {kind:"name", vertices:quad(56,56,42), answer:"square"},
      {kind:"name", vertices:[[174,140],[82,71],[128,25]], answer:"other"},
      {kind:"name", vertices:[[147,158],[75,104],[187.5,104]], answer:"triangle"},
      {kind:"total", ...outline(9,3,-18)},
    ]},
  ];
  // A comparator is aligned when its first ray points along the solid reference ray.
  const aligned = turn => turn % 4 === 0;
  const total = p => p.lengths.reduce((sum,n) => sum+n,0);
  const matching = p => p.lengths.flatMap((n,i) => n === p.lengths[p.base] && i !== p.base ? [i] : []);
  const phases = p => {
    if (p.kind === "trace") return ["trace","total"];
    if (p.kind === "classify") return ["gauge","name"];
    return [p.kind];
  };
  const prompts = {
    gauge:"直角カードの 2本の 線が、図の 2本に ぴったり 合う？",
    corners:"直角の かどを ぜんぶ おそう。",
    edges:"太い 辺と 同じ 長さの 辺を、ぜんぶ おそう。",
    trace:"●から、つながる 辺を 1本ずつ たどろう。",
    total:"まわりは ぜんぶで 何cm？",
    name:"この 形の 名前は？",
  };
  const notes = {
    place:"「カードを おく」を おそう。",
    align:"カードを まわして、実線どうしを かさねよう。",
    pick:"答えを えらぼう。",
    missFit:"実線を そろえると、もう 1本も かさなるよ。",
    missGap:"実線を そろえても、もう 1本は ずれているよ。",
    extra:"直角カードを あてると、ずれる かどが あるよ。",
    missing:"まだ しるしを つける ところが あるよ。",
    long:"うつした 辺は、太い 辺より 長いよ。右はしを 見て くらべよう。",
    short:"うつした 辺は、太い 辺より 短いよ。右はしを 見て くらべよう。",
    skip:"今の ●から つながる 辺を おそう。",
    trace:"しるしの ない 辺が あるよ。●から つづけよう。",
    blank:"長さを 入れよう。",
    number:"すうじで 入れよう。",
    oneSide:"それは 1本の 長さ。まわりは 辺を ぜんぶ たすよ。",
    half:"まだ たしていない 辺が あるよ。もとの ●へ もどるまで たそう。",
    retry:"もういちど たしかめよう。",
  };

  function issueFor(p, kind, state) {
    if (kind === "gauge") {
      if (!state.placed) return "place";
      if (!aligned(state.turn)) return "align";
      if (!state.choice) return "pick";
      const fit = corners(p.vertices).includes(0);
      return state.choice === (fit ? "yes" : "no") ? "" : fit ? "missFit" : "missGap";
    }
    if (kind === "name") return !state.choice ? "pick" : state.choice === p.answer ? "" : "retry";
    if (kind === "trace") return state.marks.length === p.vertices.length ? "" : "trace";
    if (kind === "total") {
      const value = state.value.normalize("NFKC").trim();
      if (!value) return "blank";
      if (!/^\d+$/.test(value)) return "number";
      const n = Number(value);
      if (n === total(p)) return "";
      if (p.lengths.includes(n)) return "oneSide";
      if (n*2 === total(p)) return "half";
      return "retry";
    }
    const expected = kind === "corners" ? corners(p.vertices) : matching(p);
    const extra = state.marks.find(i => !expected.includes(i));
    if (extra !== undefined) {
      if (kind === "corners") return "extra";
      return p.lengths[extra] > p.lengths[p.base] ? "long" : "short";
    }
    return state.marks.length === expected.length ? "" : "missing";
  }

  return {title, topic, trial, shapes, stages, practiceFor, aligned, total, corners, matching, phases, prompts, notes, issueFor};
})();

if (typeof module !== "undefined") module.exports = RectangleData;
