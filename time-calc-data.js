"use strict";

const TimeCalcData = (() => {
  const base = typeof module === "undefined" ? TimeData : require("./time-data.js");
  const title = "時こくと時間のもとめ方";
  const elapsedTopic = "s3-elapsed";
  const secondsTopic = "s3-seconds";
  const at = (hour, minute) => 60*hour+minute;
  const point = (scene,h,m) => ({kind:"classify",scene,amount:at(h,m),point:true});
  const span = (scene,amount) => ({kind:"classify",scene,amount});
  const move = (kind,scene,h,m,offset,period = false) => ({kind,scene,start:at(h,m),offset,period});
  const elapsed = (...args) => move("elapsed",...args);
  const later = (...args) => move("later",...args);
  const earlier = (...args) => move("earlier",...args);
  const exchange = (offset,seconds = false,total = false) => ({kind:"exchange",start:0,offset,seconds,total});
  const stage = (title,rows,topics = [elapsedTopic],solo = false) => ({title,rows,topics,solo});
  const stages = [
    stage("時こくと 時間を 見分ける",[
      point("池の 観察を 始めたのは",9,13), span("池の 観察を したのは",24), point("駅の 案内所が 開いたのは",7,42),
    ]),
    stage("同じ 時の 中の 時間を はかる",[
      elapsed("標本を 見る",8,14,15), elapsed("カードを 仕分ける",1,26,20), elapsed("星の 記録を 書く",6,34,17),
    ]),
    {...stage("時を またぐ 時間を 分けて はかる",[
      elapsed("草花を 写す",9,46,27), elapsed("落ち葉を 集める",2,42,35), elapsed("紙の町を 作る",4,52,73),
    ]),splitAtHour:true},
    {...stage("あとの 時こくを もとめる",[
      later("太鼓の 練習が 終わる",3,29,23), later("観察船が 着く",9,47,31), later("展示の じゅんびが 終わる",1,35,90),
    ]),jumpTime:true},
    {...stage("前の 時こくを もとめる",[
      earlier("青いバスが 出た",6,48,-23), earlier("工作の 会が 始まった",3,12,-28), earlier("山の 観察に 出発した",10,14,-75),
    ]),jumpTime:true},
    stage("正午を はさんで 時こくと 時間を 調べる",[
      later("校内放送が 終わる",11,52,16,true), earlier("お話の 会が 始まった",12,18,-31,true),
      elapsed("あんない板を 書く",11,37,48,true),
    ]),
    stage("時間と 分を 入れかえる",[
      exchange(67), exchange(128,false,true), exchange(120),
    ],[elapsedTopic]),
    stage("分と 秒を 入れかえる",[
      exchange(76,true), exchange(135,true,true), exchange(60,true),
    ],[secondsTopic]),
    stage("自分で たしかめよう",[
      span("時計台の そうじに かかったのは",18), elapsed("貝がらを ならべる",7,8,19),
      elapsed("しおりの 絵を ぬる",10,43,36), elapsed("川辺を 観察する",11,41,33,true),
      later("名札を 作り終える",2,44,28), earlier("読書会が 始まった",8,9,-33),
      earlier("校庭を 開けた",12,13,-38,true), exchange(145), exchange(94,true), exchange(142,true,true),
    ],[elapsedTopic,secondsTopic],true),
  ];

  const timing = q => q.kind === "later" || q.kind === "earlier";
  const periodAnswer = q => timing(q) && q.period;
  const small = q => q.seconds ? "秒" : "分";
  const large = q => q.seconds ? "分" : "時間";
  const groupUnit = q => q.kind === "exchange" ? "60"+small(q)+"を 1"+large(q)+"に する" : "";
  const canGroup = q => q.kind === "exchange";
  const helpKind = q => q.kind === "exchange" ? (q.seconds ? "seconds" : "hours") :
    q.period ? (q.kind === "elapsed" ? "noonElapsed" : "noon") :
      q.kind === "elapsed" && Math.floor(q.start/60) !== Math.floor(base.reached(q)/60) ? "across" : q.kind;
  const measure = (values,fields) => values.map((n,i) => n+fields[i]).join(" ");
  const split = q => [Math.floor(q.offset/60),q.offset%60];
  const expected = q => canGroup(q) ? (q.total ? [q.offset] : split(q)) : base.expected(q);
  const units = q => canGroup(q) ? (q.total ? [small(q)] : [large(q),small(q)]) : base.units(q);
  const solution = q => canGroup(q) ? measure(expected(q),units(q)) : base.solution(q);
  const limits = q => {
    if (canGroup(q)) return [0,155];
    const end = Math.max(35,Math.ceil((Math.abs(q.offset)+9)/5)*5);
    return q.kind === "elapsed" ? [0,end] : q.kind === "later" ? [-15,end] : [-end,15];
  };
  const step = q => q.offset%5 === 0 ? 5 : 1;
  function splitStops(q) {
    const stops = [];
    for (let n = 60-q.start%60; n < q.offset; n+=60) stops.push(n);
    return [...stops,q.offset];
  }

  function prompt(q) {
    if (q.kind === "elapsed") {
      return q.scene+"のは "+base.clockTime(q.start,q.period)+"から "+base.clockTime(base.reached(q),q.period)+"まで。何分間？";
    }
    if (!canGroup(q)) return base.prompt(q);
    const given = q.total ? measure(split(q),[large(q),small(q)]) : q.offset+small(q);
    return given+"は "+units(q).map(unit => "何"+unit).join(" ")+"？";
  }

  function operationIssue(q,position,grouped) {
    return base.operationIssue(q,position,grouped) || (canGroup(q) && !grouped ? "exchange" : "");
  }

  function conversionIssue(q,raw) {
    const fields = units(q);
    let values = raw.map(value => (value || "").normalize("NFKC").trim());
    if (!q.total && !values[1]) {
      const joined = new RegExp("^(\\d+)\\s*"+large(q)+"\\s*(?:(\\d+)\\s*"+small(q)+"?)?$").exec(values[0]);
      if (joined) values = [joined[1],joined[2] || "0"];
    }
    const parsed = fields.map((unit,i) => {
      const value = values[i];
      const match = /^(\d+)\s*(時間|時|分|秒)?$/.exec(value);
      if (!match) return value ? "number" : "blank";
      return match[2] && match[2] !== unit ? "unit" : Number(match[1]);
    });
    const issue = parsed.find(n => typeof n === "string");
    if (issue) return issue;
    if (parsed.every((n,i) => n === expected(q)[i])) return "";
    const [groups,rest] = split(q);
    if ((q.total && parsed[0] === 100*groups+rest) || (!q.total && parsed[0] === Math.floor(q.offset/100) && parsed[1] === q.offset%100)) return "decimal";
    return "exchange";
  }

  function numberIssue(q,raw,period) {
    if (canGroup(q)) return conversionIssue(q,raw);
    const issue = base.numberIssue({...q,period:periodAnswer(q)},raw,period);
    if ((issue === "interval" || issue === "pointSpan") && helpKind(q) !== "elapsed" && q.kind === "elapsed") {
      const from = q.start%60;
      const to = base.reached(q)%60;
      return Number(String(raw[0]).normalize("NFKC").trim().replace(/\s*分$/,"")) === Math.abs(to-from) ? "boundary" : issue;
    }
    return issue;
  }

  return {...base,title,stages,prompt,expected,units,solution,operationIssue,numberIssue,periodAnswer,helpKind,small,groupUnit,canGroup,limits,step,splitStops};
})();

if (typeof module !== "undefined") module.exports = TimeCalcData;
