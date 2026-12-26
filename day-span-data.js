"use strict";
const DaySpanData = (() => {
  const daily = [
    {id:"day-school",kind:"whole",prompt:"午前0時から 次の 午前0時まで、1日の 帯を 作ろう。",blocks:[12,12]},
    {id:"day-river",kind:"whole",prompt:"川を 調べる 1日。朝6時・昼12時・夜6時を 通って、次の 日まで 進もう。",blocks:[6,6,6,6]},
  ];
  function walk(id,start,minutes,independent=false) {
    return {id,kind:independent?"arrival":"walk",start,minutes};
  }
  const stages=[
    {title:"朝と夜を つないで 1日を作る",rows:daily},
    {title:"時と分を 進めて 日が変わる所を 見る",rows:[
      walk("day-two-hours",22*60,120),
      walk("day-cross-hour",23*60+45,35),
      walk("day-same",16*60+30,90),
    ]},
    {title:"別の場面で 日・時・分を たしかめる",independent:true,rows:[
      {id:"day-whole-solo",kind:"duration",hours:24},
      walk("day-cross-solo",23*60+35,50,true),
      {id:"day-over-solo",kind:"duration",hours:27},
      walk("day-afternoon-solo",18*60+40,45,true),
      {id:"day-seconds-solo",kind:"duration",hours:26,extra:15},
      walk("day-boundary-solo",23*60+20,40,true),
    ]},
  ];
  function parts(total) {
    return [Math.floor(total/1440),Math.floor(total/60)%24,total%60];
  }
  function clock(total) {
    const [,hour,minute]=parts(total);
    return (hour<12?"午前":"午後")+(hour%12)+"時"+(minute?minute+"分":"");
  }
  function expected(q) {
    return q.kind==="whole"?[1,24]:q.kind==="duration"?parts(q.hours*60+(q.extra||0)):parts(q.start+q.minutes);
  }
  function issue(q,values,position) {
    if(q.kind==="whole"&&position!==q.blocks.length)return "incomplete-day";
    if(q.kind==="walk"&&position!==q.start+q.minutes)return position<q.start+q.minutes?"short":"long";
    if(values.some(value=>!value.trim()))return "blank";
    const clean=values.map(value=>value.normalize("NFKC").trim());
    if(clean.some(value=>!/^\d{1,2}$/.test(value)))return "format";
    const answer=expected(q);
    const index=answer.findIndex((n,i)=>n!==Number(clean[i]));
    return index<0?"":["day","hour","minute"][index];
  }
  return {title:"1日と 24時間",topic:"s2-time",stages,parts,clock,expected,issue};
})();
if (typeof module==="object") module.exports=DaySpanData;
