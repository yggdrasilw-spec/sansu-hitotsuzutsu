"use strict";

const TimeData = (() => {
  const title = "時こくと 時間";
  const topic = "s2-time";
  const at = (h,m) => 60*h+m;
  const point = (scene,h,m) => ({kind:"classify",scene,amount:at(h,m),point:true});
  const span = (scene,amount) => ({kind:"classify",scene,amount});
  const elapsed = (scene,h,m,amount) => ({kind:"elapsed",scene,start:at(h,m),offset:amount});
  const later = (scene,h,m,amount,period = false) => ({kind:"later",scene,start:at(h,m),offset:amount,period});
  const earlier = (scene,h,m,amount,period = false) => ({kind:"earlier",scene,start:at(h,m),offset:-amount,period});
  const bundle = amount => ({kind:"bundle",start:at(8,0),offset:amount});
  const stages = [
    {title:"時こくと 時間を くらべる",rows:[
      point("門が あいたのは",8,15),span("花に 水を やったのは",10),point("けんばんを ひきはじめたのは",10,45),
    ]},
    {title:"時を またぐ あいだを はかる",rows:[
      elapsed("かみひこうきを 作る",8,45,25),elapsed("はたけの 草を とる",10,35,35),elapsed("つみ木を かたづける",3,55,20),
    ]},
    {title:"あとの 時こくへ すすむ",rows:[
      later("しおりを 作りおえる",9,0,25),later("ボールあそびを おえる",4,20,35),later("かいだんの そうじを おえる",2,50,25),
    ]},
    {title:"まえの 時こくへ もどる",rows:[
      earlier("水やりを はじめた",10,0,25),earlier("どうぐを かりた",3,40,30),earlier("まどを あけた",8,15,35),
    ]},
    {title:"60分を 1時間に まとめる",rows:[bundle(60),bundle(65),bundle(85)]},
    {title:"お昼の 12時を またぐ",rows:[
      later("ポスターを はりおえる",11,50,25,true),earlier("本を 読みはじめた",12,10,25,true),later("楽きを かたづけおえる",11,45,20,true),
    ]},
    {title:"じぶんで たしかめよう",solo:true,rows:[
      span("くつを あらっていたのは",35),elapsed("えはがきを 作る",7,50,30),later("たいこを かたづけおえる",6,35,35),
      earlier("風車を 見はじめた",12,5,35,true),bundle(75),
    ]},
  ];

  const hour = minutes => Math.floor(minutes/60)%12 || 12;
  const period = minutes => minutes < 720 ? "午前" : "午後";
  const clockTime = (minutes,showPeriod = false) => (showPeriod ? period(minutes)+" " : "")+hour(minutes)+"時"+minutes%60+"分";
  const units = q => q.kind === "elapsed" ? ["分"] : [q.kind === "bundle" ? "時間" : "時","分"];
  const reached = q => q.start+q.offset;
  function expected(q) {
    if (q.kind === "classify") return q.point ? "point" : "span";
    if (q.kind === "elapsed") return [q.offset];
    if (q.kind === "bundle") return [Math.floor(q.offset/60),q.offset%60];
    return [hour(reached(q)),reached(q)%60];
  }
  function prompt(q) {
    if (q.kind === "classify") return q.scene+" "+(q.point ? clockTime(q.amount) : q.amount+"分間")+"。これは どっち？";
    if (q.kind === "elapsed") return q.scene+"のは "+clockTime(q.start)+"から "+clockTime(reached(q))+"まで。何分間？";
    if (q.kind === "bundle") return q.offset+"分は 何時間 何分？";
    return q.scene+"のは、"+clockTime(q.start,q.period)+"の "+Math.abs(q.offset)+"分"+
      (q.offset < 0 ? "まえ" : "あと")+"。何時 何分？";
  }
  function operationIssue(q,position,grouped) {
    if (position*q.offset < 0) return "direction";
    if (Math.abs(position) < Math.abs(q.offset)) return "short";
    if (position !== q.offset) return "long";
    if (q.kind === "bundle" && !grouped) return "group";
    return "";
  }
  function numberIssue(q,raw,chosenPeriod) {
    const fields = units(q);
    let values = raw.map(value => (value || "").normalize("NFKC").trim());
    const prefix = /^(午前|午後|am|pm)\s*/i.exec(values[0]);
    if (prefix && q.period) {
      const entered = {am:"午前",pm:"午後"}[prefix[1].toLowerCase()] || prefix[1];
      if (chosenPeriod && entered !== chosenPeriod) return "period";
      chosenPeriod = entered;
      values[0] = values[0].slice(prefix[0].length);
    }
    if (fields.length === 2 && !values[1]) {
      const combined = (q.kind === "bundle" ? /^(\d+)\s*時間\s*(\d+)\s*分?$/ :
        /^(\d+)\s*(?:時|:)\s*(\d+)\s*分?$/).exec(values[0]);
      if (combined) values = combined.slice(1);
      else if (new RegExp("^\\d+\\s*"+fields[0]+"$").test(values[0])) values[1] = "0";
    }
    const parsed = fields.map((unit,i) => {
      const value = values[i] || "";
      const match = /^(\d+)\s*(時|時間|分)?$/.exec(value);
      if (!match) return value ? "number" : "blank";
      if (match[2] && match[2] !== unit) return q.kind === "elapsed" ? "pointSpan" : "unit";
      return Number(match[1]);
    });
    const issue = parsed.find(n => typeof n === "string");
    if (issue) return issue;
    const target = expected(q);
    if (fields.length === 2 && parsed[1] >= 60) return "group";
    if (q.kind === "elapsed" && parsed[0] !== target[0]) {
      if (parsed[0] === reached(q)%60 || parsed[0] === q.start%60) return "pointSpan";
      return "interval";
    }
    if (q.kind === "bundle" && parsed.some((n,i) => n !== target[i])) return "group";
    if ((q.kind === "later" || q.kind === "earlier") && parsed.some((n,i) => n !== target[i])) {
      const other = q.start-q.offset;
      if (parsed[0] === hour(other) && parsed[1] === other%60) return "direction";
      return parsed[0] !== target[0] ? "hour" : "minute";
    }
    return q.period && chosenPeriod !== period(reached(q)) ? "period" : "";
  }

  function solution(q) {
    if (q.kind === "classify") return q.point ? "時こく" : "時間";
    if (q.kind === "later" || q.kind === "earlier") return clockTime(reached(q),q.period);
    return expected(q).map((n,i) => n+units(q)[i]).join(" ");
  }
  return {title,topic,stages,hour,clockTime,prompt,units,expected,reached,operationIssue,numberIssue,solution};
})();

if (typeof module !== "undefined") module.exports = TimeData;
