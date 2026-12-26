"use strict";

const MinuteClockData = (() => {
  const title = "なんじ なんぷん";
  // Each row contains the question, a worked clock, and a different check clock.
  const stages = [
    {title:"ふんの めもり", kind:"choose", rows:[
      [[9,0],[2,0],[4,0]], [[3,20],[1,15],[5,25]], [[8,45],[10,40],[7,50]],
    ]},
    {title:"おおきな めもり", kind:"read", rows:[
      [[6,10],[9,5],[11,15]], [[2,35],[8,30],[3,40]], [[5,0],[8,0],[10,0]],
    ]},
    {title:"ちいさな めもり", kind:"trace", rows:[
      [[7,21],[1,16],[9,31]], [[4,33],[6,27],[10,48]], [[12,59],[5,59],[8,59]],
    ]},
    {title:"おなじ じこく", kind:"read", rows:[
      [[11,59],[3,59],[7,59]], [[12,0],[6,0],[1,0]], [[12,1],[4,1],[2,1]], [[9,42],[5,23],[3,37]],
    ]},
    {title:"ながい はりを おこう", kind:"place", rows:[
      [[9,30],[5,35],[4,25]], [[3,0],[7,0],[11,0]], [[2,59],[9,59],[6,59]],
    ]},
  ];
  const anchor = minute => minute - minute % 5;
  const faceNumber = minute => anchor(minute)/5 || 12;
  const nextHour = hour => hour%12+1;
  const previousHour = hour => (hour+10)%12+1;
  const minuteText = m => m+(m > 0 && [0,1,3,4,6,8].includes(m%10) ? "ぷん" : "ふん");
  const text = ([h,m]) => h+"じ "+minuteText(m);
  const choices = minute => [minute, (minute+5)%60, (minute+55)%60].sort((a,b)=>a-b);

  function exampleStart([hour, minute]) {
    if (minute === 0) return [previousHour(hour),59];
    return [hour,minute%5 ? anchor(minute) : minute-5];
  }

  function check(kind, [hour,minute], values) {
    const wanted = {hour,minute};
    const fields = kind === "read" ? ["hour","minute"] : ["minute"];
    for (const name of fields) {
      const raw = String(values[name] ?? "").normalize("NFKC").trim();
      if (!raw) return {name,type:"blank"};
      if (!/^\d{1,2}$/.test(raw) || (name === "hour" ? +raw < 1 || +raw > 12 : +raw > 59)) return {name,type:"range"};
    }
    const name = fields.find(field => Number(String(values[field]).normalize("NFKC").trim()) !== wanted[field]);
    return name ? {name,type:"wrong"} : null;
  }

  return {title,stages,anchor,faceNumber,nextHour,minuteText,text,choices,exampleStart,check};
})();

if (typeof module !== "undefined") module.exports = MinuteClockData;
