"use strict";

const GradeFiveData = (() => {
  const geometry = typeof module !== "undefined" ? require("./grade-five-geometry-data.js") : GradeFiveGeometryData;
  const measure = typeof module !== "undefined" ? require("./grade-five-measure-data.js") : GradeFiveMeasureData;
  const ratioData = typeof module !== "undefined" ? require("./grade-five-ratio-data.js") : GradeFiveRatioData;
  const solids = typeof module !== "undefined" ? require("./grade-five-solid-data.js") : GradeFiveSolidData;
  const numberGroups = typeof module !== "undefined" ? require("./grade-five-number-group-data.js") : GradeFiveNumberGroupData;
  const graphPattern = typeof module !== "undefined" ? require("./grade-five-graph-pattern-data.js") : GradeFiveGraphPatternData;
  const proportional = typeof module !== "undefined" ? require("./grade-five-proportion-extension-data.js") : GradeFiveProportionExtensionData;
  const decimalStructure = typeof module !== "undefined" ? require("./grade-five-decimal-structure-data.js") : GradeFiveDecimalStructureData;
  const practiceFour = typeof module !== "undefined" ? require("./grade-five-practice-four-data.js") : GradeFivePracticeFourData;
  const divisionFraction = typeof module !== "undefined" ? require("./grade-five-division-fraction-data.js") : GradeFiveDivisionFractionData;
  const multiplyTopic = "tb-f5-dec-mul-meaning";
  const divideTopic = "tb-f5-dec-div-meaning";
  const referenceTopic = "tb-m-reference-unit";
  const triangleTopic = "s5-tri-angle";
  const quadTopic = "tb-g5-angle-sum-quad";
  const polygonTopic = "tb-g5-polygons";
  const regularTopic = "tb-g5-regular-polygon";

  const hintSets = {
    ...practiceFour.hints,
    ...geometry.prompts,
    ...measure.hints,
    ...ratioData.texts,
    ...solids.hints,
    ...numberGroups.hints,
    ...graphPattern.hints,
    ...proportional.hints,
    ...decimalStructure.hints,
    ...divisionFraction.hints,
    base: ["「何の 何倍」と 言っているかを 見よう。", "同じ 長さでも、どちらを 1とするかで 倍の 向きが 変わるよ。",
      "「赤の 何倍」なら、赤を 1とする。色が 替わっても 文の 読み方は 同じ。",
      "見本。青が 8 cm、緑が 4 cm。青は 緑の 何倍？ 緑が もと。緑を 1とすると 青は 2倍。"],
    scale: ["1倍の 目じるしと、比べる 倍の 目じるしを 見よう。", "もとの 長さを 10に 分けると、1区切りは 0.1倍。",
      "たとえば 0.3倍なら、0.1倍の 区切りを 3つ 分 とる。",
      "見本。30 cmの 0.2倍。30を 10等分して 3 cmずつ。2区切りで 6 cm。"],
    product: ["長さと「倍」を 見分けよう。", "もとを 1と 見て、何倍ぶんの 長さに するか 考える。",
      "もとの 長さ × 倍の 数 ＝ 比べる 長さ。",
      "見本。35 cmの 1.2倍は 35 × 1.2 ＝ 42。35 cmより 長い。"],
    factor: ["聞かれたのは 長さですか、何倍ですか。", "比べる 長さの 中に、もとの 長さが いくつ分 あるかを 考える。",
      "比べる 長さ ÷ もとの 長さ ＝ 倍の 数。大きい 数を いつも 先に 書くわけではない。",
      "見本。12 cmは 48 cmの 何倍？ 12 ÷ 48 ＝ 0.25。48 cmが 1倍。"],
    original: ["1倍の 長さは 文に 出ていますか。", "分かっているのは 何倍かした 後の 長さ。1倍の 長さへ もどす。",
      "□ × 倍の 数 ＝ 分かっている 長さ。□を 求めるには 逆の 計算。",
      "見本。もとの 1.4倍が 42 cmなら、42 ÷ 1.4 ＝ 30。もとは 30 cm。"],
    tri: ["三角形の 内側の 3つの 角を 見よう。", "3つの 角を すき間なく ならべると、一直線の 角に なる。",
      "180°から、分かっている 2つの 角の 和を ひく。",
      "見本。40°、60°、□の 三角形。40 ＋ 60 ＝ 100。180 − 100 ＝ 80°。"],
    shape: ["形の 名前と、印の ある 角の 場所を 見よう。", "平行四辺形では 向かい合う 角が 等しく、となりの 角とは 合わせて 180°。",
      "正三角形は 3つの 角が 等しい。三角形の 角の 和を 3等分する。",
      "見本。ひし形で 左下が 120°なら、向かいの 右上が 120°。となりは 180 − 120 ＝ 60°。"],
    quad: ["四角形の 中を、三角形に 分けて 考えよう。", "頂点から 向かいの 頂点へ 線を 1本 引くと、三角形が 2つ。",
      "180° × 2 ＝ 360°。四角形の 4つの 角を 合わせた 大きさ。",
      "見本。80°、95°、110°、□。360 − (80 ＋ 95 ＋ 110) ＝ 75°。"],
    split: ["Aに となり合う 頂点と、となり合わない 頂点を 見分けよう。", "Aから 線を 引くとき、すでに 辺が あるところは 使わない。",
      "たとえば 四角形 ABCDなら、Aから Cへ 線を 引く。",
      "見本。六角形 ABCDEFなら Aと C、D、Eを 結ぶと 三角形が 4つできる。"],
    sum: ["分けて できる 三角形の 数を 見よう。", "頂点の 数から 2を ひくと、1つの 頂点から 分けた 三角形の 数。",
      "180° × 三角形の 数 ＝ 多角形の 角の 和。",
      "見本。八角形は 8 − 2 ＝ 6。角の 和は 180 × 6 ＝ 1080°。"],
    regular: ["「正」が ついた 図形には、どんな 共通点が あるかな。", "正多角形では 辺の 長さも、1つずつの 角の 大きさも 等しい。",
      "角の 和を 求めてから、角の 数で 等分する。",
      "見本。正十角形。角の 和は 180 × (10 − 2) ＝ 1440°。1つは 1440 ÷ 10 ＝ 144°。"],
  };

  const names = ["水色", "オレンジ", "むらさき", "緑"];
  const length = (tenths) => String(tenths / 10);
  const relation = (seed, mode) => {
    const base = 3 * (seed + 4) + (seed % 2 ? 0.5 : 0);
    // Half-centimetre bases and tenths yield at most two decimal places.
    const multiplier = mode === "short" ? [4, 7, 9, 6, 8][seed % 5] : [13, 15, 12, 16, 20][seed % 5];
    return {base, compared:base * multiplier / 10, multiplier};
  };

  function decimal(kind, seed, solo = false) {
    const r = relation(seed, ["scale","short"].includes(kind) || seed % 3 === 0 ? "short" : "");
    const colors = [names[seed % 4], names[(seed + 1) % 4]];
    const baseFirst = seed % 2 === 0;
    const model = {kind:"strips", ...r, colors, baseFirst};
    const [from, to] = colors;
    if (kind === "base") {
      return {kind, model, prompt:to+"の テープは "+from+"の テープの 何倍かを 考えます。もとにする テープを えらぼう。",
        story:from+"は "+r.base+" cm。"+to+"は "+r.compared+" cm。",
        choices:baseFirst ? colors : [...colors].reverse(), answer:from};
    }
    if (kind === "scale") {
      return {kind, model, prompt:"帯を 0.1倍ずつ 伸ばして、"+length(r.multiplier)+"倍に しよう。", story:"もとの テープは "+r.base+" cm。",
        control:"scale", answer:r.multiplier};
    }
    const form = kind === "short" || kind === "product" ? "product" : kind;
    const question = {
      product: [from+"の テープは "+r.base+" cm。"+to+"の テープは その "+length(r.multiplier)+"倍です。",
        "比べる テープは 何 cm？", r.compared, r.base+" × "+length(r.multiplier),r.base+" ÷ "+length(r.multiplier),"cm"],
      factor: [from+"の テープは "+r.base+" cm。"+to+"の テープは "+r.compared+" cm。",
        to+"は "+from+"の 何倍？", r.multiplier/10,r.compared+" ÷ "+r.base,r.base+" ÷ "+r.compared,"倍"],
      original: [to+"の テープは "+r.compared+" cm。"+from+"の テープの "+length(r.multiplier)+"倍です。",
        from+"の テープは 何 cm？", r.base,r.compared+" ÷ "+length(r.multiplier),r.compared+" × "+length(r.multiplier),"cm"],
    }[form];
    const [story,prompt,answer,equation,alternative,unit] = question;
    return {kind:form, model:solo ? null : {...model, unknown:form}, story, prompt, answer, unit,
      equation:kind === "short" ? null : {answer:equation, choices:seed%2 ? [alternative,equation] : [equation,alternative]}};
  }

  const labels = "ABCDEFGHI";
  const flag = (seed) => seed % 2 ? "反対" : "となり";
  function angles(kind, seed, solo = false, size = 0) {
    if (kind === "tri") {
      const a = 32+seed, b = 43+((seed * 7)%34);
      return {kind, model:{kind:"triangle", a, b}, story:"三角形の 2つの 角は "+a+"°と "+b+"°。",
        prompt:"残りの 角は 何度？", answer:180-a-b, unit:"°"};
    }
    if (kind === "shape" && seed%3 === 1) {
      return {kind, model:{kind:"triangle",a:60,b:60,equal:true,flip:seed%2===1}, story:"辺が どれも 同じ 長さの 正三角形です。",
        prompt:"1つの 角は 何度？", answer:60, unit:"°"};
    }
    if (kind === "shape") {
      const angle = 57+seed;
      const opposite = seed%2===1;
      const rhombus = seed%3===2;
      return {kind, model:{kind:"parallelogram",angle,opposite,rhombus}, story:(rhombus?"ひし形":"平行四辺形")+"の 1つの 角は "+angle+"°。",
        prompt:flag(seed)+"の 角は 何度？", answer:opposite?angle:180-angle, unit:"°"};
    }
    if (kind === "quad") {
      const a = 72+seed, b = 101-seed%13, c = 69+seed%17;
      return {kind, model:{kind:"quad",a,b,c}, story:"四角形の 角の 大きさは "+a+"°、"+b+"°、"+c+"°、□です。",
        prompt:"□は 何度？", answer:360-a-b-c, unit:"°"};
    }
    const n = size || 4+seed%4;
    const regular = kind === "regular";
    const model = {kind:"polygon", n, regular, rotation:seed%4};
    if (kind === "split") {
      return {kind, model, story:"頂点 Aから 対角線を 引くと、三角形に 分けられます。",
        prompt:"Aから、どの 頂点へ 線を 引く？", control:"split",
        choices:labels.slice(1,n).split(""), answer:labels.slice(2,n-1).split("")};
    }
    const total = 180*(n-2);
    return {kind, model:solo?null:model, story:(regular?"正":"")+n+"角形です。", unit:"°",
      prompt:regular?"1つの 内角は 何度？":"すべての 内角を 合わせると 何度？", answer:regular?total/n:total,
      count:regular ? null : n-2};
  }

  const entry = (title, topics, specs, source, solo = false) => ({
    title, topics, solo, specs, rows:specs.map(args => source(...args)),
  });
  const D = (title, topics, kind, seeds) => entry(title, topics, seeds.map(seed=>[kind,seed]), decimal);
  const A = (title, topics, kind, seeds) => entry(title, topics, seeds.map(([seed,size])=>[kind,seed,false,size]), angles);
  const courses = {
    "decimal-times": {title:"小数の倍", stages:[
      D("もとにする 長さを えらぶ", [referenceTopic], "base", [1,2,3]),
      D("0.1倍ずつ 帯を 伸ばす", [multiplyTopic], "scale", [4,5,6]),
      D("1より 小さい 倍の 長さ", [multiplyTopic,"s5-part"], "short", [7,8,9]),
      D("比べる 長さを 求める", [multiplyTopic,"s5-part"], "product", [10,11,12]),
      D("何倍かを 求める", [divideTopic], "factor", [13,14,15]),
      D("もとの 長さを 求める", ["s5-base",divideTopic], "original", [16,17,18]),
      entry("別の 問題で たしかめる", [multiplyTopic,divideTopic,"s5-base"], [
        ["product",19,true],["factor",20,true],["original",21,true],["factor",22,true],
      ],decimal,true),
    ]},
    "shape-angles": {title:"図形の角", stages:[
      A("三角形の 残りの 角", [triangleTopic], "tri", [[1],[2],[3]]),
      A("形の 特ちょうで 角を 求める", [triangleTopic,quadTopic], "shape", [[4],[5],[6]]),
      A("四角形の 残りの 角", [quadTopic], "quad", [[7],[8],[9]]),
      A("対角線で 三角形に 分ける", [polygonTopic,quadTopic], "split", [[10,4],[11,5],[12,6]]),
      A("多角形の 角の 和", [polygonTopic,quadTopic], "sum", [[13,5],[14,6],[15,8]]),
      A("正多角形の 1つの 角", [polygonTopic,regularTopic], "regular", [[16,5],[17,6],[18,8]]),
      entry("別の 問題で たしかめる", [triangleTopic,quadTopic,polygonTopic], [
        ["tri",19,true],["quad",20,true],["sum",21,true,7],["regular",22,true,9],
      ],angles,true),
    ]},
    ...geometry.courses,
    ...measure.courses,
    ...ratioData.courses,
    ...solids.courses,
    ...numberGroups.courses,
    ...graphPattern.courses,
    ...proportional.courses,
    ...decimalStructure.courses,
    ...divisionFraction.courses,
  };

  // Recovery figures change the measured angles or scale as well as their appearance.
  for (const stage of practiceFour.stages) {
    const course = courses[stage.course];
    courses[stage.course] = {...course,stages:[...course.stages,stage]};
  }

  function variant(course, stage, index, recovery, legacyRatioRetry = false) {
    if (practiceFour.isStage(stage)) return practiceFour.variant(stage,index,recovery);
    if (course === courses["unit-speed"] || course === courses["polygon-area"]) return measure.variant(stage,index,recovery);
    if (course === courses["percentage-ratio"] || course === courses["number-representations"]) return ratioData.variant(stage,index,recovery,legacyRatioRetry);
    if (course === courses["box-volume"] || course === courses["prisms-cylinders"]) return solids.variant(stage,index,recovery);
    if (course === courses["decimal-division"] || course === courses["fraction-add-subtract"]) return divisionFraction.variant(stage,index,recovery);
    if (course === courses["decimal-structure"] || course === courses["decimal-multiplication"]) return decimalStructure.variant(stage,index,recovery);
    if (course === courses["simple-proportion"]) return proportional.variant(stage,index,recovery);
    if (course === courses["part-graphs"] || course === courses["match-patterns"]) return graphPattern.variant(stage,index,recovery);
    if (course === courses["number-groups"] || course === courses.average) return numberGroups.variant(stage,index,recovery);
    if (stage.create) return geometry.variant(stage,index,recovery);
    const spec = stage.specs[index];
    let seed = recovery === "practice" ? 23+index : 27+index;
    if (spec[0]==="shape" && seed%3===1) seed++;
    if (course === courses["decimal-times"]) return decimal(spec[0],seed,recovery==="retry");
    const sizes = recovery === "practice" ? {sum:4,regular:4} : {sum:9,regular:12};
    const alternatives=[4,5,6].filter(n=>n!==spec[3]);
    const size=spec[0]==="split" ? alternatives[recovery==="practice"?0:1] : sizes[spec[0]];
    return angles(spec[0],seed,recovery==="retry",size);
  }

  function parseNumber(value, unit) {
    const normalized = value.normalize("NFKC").trim();
    const solidUnits = {"cm³":/(?:cm\^?3|立方センチメートル)$/i,
      "m³":/(?:m\^?3|立方メートル)$/i, "mL":/(?:mL|ミリリットル)$/i, "こ":/[こ個]$/, "枚":/枚$/, "本":/本$/, "日":/日$/, "人":/人$/, "箱":/箱$/, "袋":/袋$/, "倍":/倍$/, "g":/(?:g|グラム)$/i};
    const number = (solidUnits[unit] ? normalized.replace(solidUnits[unit],"") :
      unit === "%" ? normalized.replace(/\s*%$/,"") :
      ["小数","整数"].includes(unit) ? normalized : measure.units[unit] ? normalized.replace(measure.units[unit],"") : unit === "cm" ? normalized.replace(/\s*cm$/i,"") :
      unit === "°" ? normalized.replace(/\s*[°度]$/,"") : unit === "つ" ? normalized.replace(/\s*つ$/,"") : normalized.replace(/\s*倍$/,"")).trim();
    return /^(?:\d+(?:\.\d+)?|\.\d+)$/.test(number) ? Number(number) : null;
  }
  return {courses,hintSets,parseNumber,variant};
})();

if (typeof module !== "undefined") module.exports = GradeFiveData;
