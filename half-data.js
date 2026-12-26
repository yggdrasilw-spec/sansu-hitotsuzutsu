"use strict";

const HalfClockData = (() => {
  const stages = [
    {title:"みじかい はりを おこう", kind:"short", rows:[[2,0],[9,0],[11,30]]},
    {title:"ながい はりを おこう", kind:"long", rows:[[4,0],[7,30],[12,30]]},
    {title:"2ほんの はりを おこう", kind:"both", rows:[[10,0],[1,30],[6,0]]},
    {title:"とけいを よんで かこう", kind:"guided", rows:[[3,30],[8,0],[5,30]]},
    {title:"じぶんで とけいを よもう", kind:"read", rows:[[12,0],[2,30],[6,30],[11,0]]},
  ];
  const alternatives = [[1,0],[4,30],[3,0],[8,30],[5,0],[9,30],[7,0],[10,30]];
  const nextHour = hour => hour%12+1;
  const text = ([h,m]) => h+"じ"+(m ? "はん" : "");
  const hands = ([h,m]) => ({short:h*2+m/30,long:m/5||12});
  const fields = ["short","long"];
  const isReading = kind => kind === "guided" || kind === "read";
  const needs = kind => kind === "short" || kind === "long" ? [kind] : fields;
  const explanation = {
    short:"みじかい はりで「なんじ」か わかるよ。ちょうどなら すうじの ところ。はんなら つぎの すうじとの あいだだよ。",
    long:"ながい はりで「なんぷん」か わかるよ。12 は 0ふん、6 は 30ぷん（はん）だよ。",
  };

  function check(kind, row, values) {
    const wanted = isReading(kind) ? {short:row[0],long:row[1]} : hands(row);
    const limits = isReading(kind) ? {short:[1,12],long:[0,59]} : {short:[2,25],long:[1,12]};
    const active = needs(kind);
    for (const name of active) {
      const raw = String(values[name] ?? "").normalize("NFKC").trim();
      if (!raw) return {name,type:"blank"};
      const [min,max] = limits[name];
      const value = Number(raw);
      if (!/^\d{1,2}$/.test(raw) || value < min || value > max) return {name,type:"range"};
    }
    const name = active.find(name => Number(String(values[name]).normalize("NFKC").trim()) !== wanted[name]);
    return name ? {name,type:"wrong"} : null;
  }

  return {stages,alternatives,nextHour,text,hands,fields,isReading,needs,explanation,check};
})();

if (typeof module !== "undefined") module.exports = HalfClockData;
