"use strict";

const MeasureLengthData = (() => {
  const title = "長さのはかり方と表し方";
  const topic = "tb-me3-length-measure";
  const unit = (scene, value, correct) => ({kind:"unit", scene, value, correct, options:["mm","cm","m","km"]});
  const scale = (kind, step, start, end, unit = "cm") => ({
    kind, step, start, end, unit, count:12,
    correct:kind === "align" ? start : kind === "interval" ? step : (end-start)*step,
  });
  const tools=["30cmの ものさし（1cmごと）","3mの 巻きじゃく（10cmごと）","重さを はかる はかり"];
  const estimates=["30cmより 短い","30cmから 3mまで","3mより 長い"];
  const planned = (scene,step,start,end,order) => {
    const q=scale("offset",step,start,end);
    return {...q,scene,estimate:q.correct<30?0:1,tool:step===1?0:1,order};
  };
  const convert = (km, m, target = "m") => ({kind:"convert", km, m, unit:target, correct:km*1000+m});
  const route = (scene, km, m, extra) => ({kind:"route", scene, km, m, extra, unit:"m", correct:km*1000+m+extra});
  const withCheck = (question,check) => ({...question, exchangeCheck:{...check,independent:true}});
  const stage = (title, rows, solo = false, topics = [topic]) => ({title,topics,rows,solo});
  const stages = [
    stage("場面に 合う 長さの たんい", [
      unit("紙に あけた 小さな あなの はば",3,"mm"),
      unit("おり紙の ひと辺",15,"cm"),
      unit("体育館の たての 長さ",24,"m"),
      unit("町から となりの 町までの 道のり",8,"km"),
    ]),
    stage("巻きじゃくの 0を はしに 合わせる", [
      scale("align",10,2,9),scale("align",10,4,11),scale("align",10,1,8),
    ]),
    stage("一目盛りの 長さを 調べる", [
      ...[scale("interval",5,0,4),scale("interval",10,4,8),scale("interval",25,8,12)]
        .map(q=>({...q, intervalBeforeAnswer:true})),
      {...scale("interval",2,4,8), independent:true},
    ]),
    stage("0から 右はしまでの 長さを 読む", [
      scale("read",10,0,7),scale("read",5,0,11),scale("read",25,0,6),
    ]),
    stage("途中の 目盛りから 長さを はかる", [
      ...[scale("offset",10,3,9),scale("offset",5,5,10),scale("offset",25,2,11)]
        .map(q=>({...q, traceBeforeAnswer:true})),
      {...scale("offset",15,2,7), independent:true},
    ]),
    stage("kmと mを 入れかえる", [
      withCheck(convert(1,0),convert(9,0)),
      withCheck(convert(3,240),convert(5,370)),
      withCheck(convert(2,560,"km-m"),convert(7,125,"km-m")),
      withCheck(convert(4,35,"km-m"),convert(8,760,"km-m")),
    ],false,[topic,"s3-km"]),
    stage("道のりを 同じ たんいで 合わせる", [
      withCheck(route("花屋から ポストを 通って 広場まで",1,150,240),
        route("学校から 交番を 通って 公園まで",2,120,350)),
      withCheck(route("港から 時計台を 通って 公園まで",2,80,640),
        route("駅から 郵便局を 通って 体育館まで",3,70,490)),
      withCheck(route("図書館から 橋を 通って 駅まで",1,760,430),
        route("広場から 美術館を 通って 店まで",2,840,370)),
    ]),
    stage("じぶんで たしかめよう", [
      unit("教室の ゆかから 天じょうまで",3,"m"),
      scale("align",10,3,10),scale("interval",15,4,8),
      scale("read",10,0,9),scale("offset",20,4,11),
      convert(5,180),convert(6,90,"km-m"),
      route("駅から 交番を 通って 川まで",3,470,280),
    ],true),
    stage("長さの 見当を つけ、道具を えらんで はかる",[
      planned("えんぴつの キャップの 長さ",1,2,8,0),
      planned("教室の 机の 横の 長さ",10,2,9,1),
      planned("消しゴムの 長い 辺",1,3,8,2),
    ]),
    stage("別の 物の 長さを 見当から 自分で はかる",[
      planned("小さい メモの 短い 辺",1,2,11,1),
      planned("教室の いすの せもたれの 高さ",10,3,11,2),
      planned("カードの 短い 辺",1,3,10,0),
    ],true),
  ];
  const clean = raw => raw.normalize("NFKC").toLowerCase().replace(/[\s,、]/g,"")
    .replace(/キロメートル|きろめーとる/g,"km")
    .replace(/センチメートル|せんちめーとる/g,"cm")
    .replace(/ミリメートル|みりめーとる/g,"mm")
    .replace(/メートル|めーとる/g,"m");
  const int = raw => /^\d+$/.test(raw) && Number.isSafeInteger(Number(raw)) ? Number(raw) : null;
  function parse(q, raw) {
    const value = clean(raw);
    if (q.kind === "unit") {
      const aliases = ["ア/あ/a/1","イ/い/b/2","ウ/う/c/3","エ/え/d/4"];
      return q.options.find((option,i) => value === option || aliases[i].split("/").includes(value)) ?? null;
    }
    if (q.unit === "km-m") {
      const parts = /^(\d+)km(?:(\d+)m?)?$/.exec(value);
      if (!parts) return null;
      const km = int(parts[1]), m = int(parts[2] ?? "0");
      return km === null || m === null ? null : {km,m};
    }
    const parts = /^(\d+)(mm|cm|km|m)?$/.exec(value);
    if (!parts) return null;
    return parts[2] && parts[2] !== q.unit ? "unit" : int(parts[1]);
  }
  function issue(q, answer) {
    if (answer === null) return "blank";
    if (q.unit === "km-m") {
      if (answer.m >= 1000) return "group";
      return answer.km === q.km && answer.m === q.m ? "" : answer.km !== q.km ? "exchange" : "remainder";
    }
    if (answer === q.correct) return "";
    if (q.kind === "unit") return "estimate";
    if (answer === "unit") return "unit";
    if (q.kind === "align") return answer < q.start ? "before" : "after";
    if (q.kind === "interval") return answer === q.step*4 ? "gap" : "count";
    if (q.kind === "offset" && answer === q.end*q.step) return "start";
    if (q.kind === "offset" && answer === q.start*q.step) return "end";
    if (q.kind === "offset" || q.kind === "read") return answer === q.end-q.start ? "tickCount" : "read";
    if (q.kind === "route") return answer === q.km*1000+q.m ? "second" :
      answer === q.m+q.extra ? "exchange" : "sum";
    return answer === q.km*1000 ? "remainder" : "exchange";
  }
  return {title,stages,parse,issue,tools,estimates};
})();
if (typeof module !== "undefined") module.exports = MeasureLengthData;
