"use strict";

const RulerData = (() => {
  const title = "長さの たんい";
  const cm = "tb-me2-length-unit";
  const mixed = "s2-length";
  const measure = (kind, unit, lengths) => lengths.map(length => ({kind, unit, length}));
  const stages = [
    {title:"0を そろえて cmで はかる", topics:[cm], rows:[
      {kind:"align",unit:"cm",length:20,offset:-2},
      {kind:"align",unit:"cm",length:40,offset:3},
      {kind:"align",unit:"cm",length:30,offset:-3},
    ]},
    {title:"小さい めもりの あいだを たどる", topics:[cm,mixed], rows:measure("trace","mm",[7,12,9])},
    {title:"cmの まとまりと のこりの mm", topics:[cm,mixed], rows:measure("trace","both",[16,28,33])},
    {title:"ななめの 線に ものさしを あてる", topics:[mixed], rows:[
      {kind:"angle",unit:"both",length:24,angle:-24},
      {kind:"angle",unit:"both",length:15,angle:24},
      {kind:"angle",unit:"both",length:38,angle:-24},
    ]},
    {title:"きめた 長さの 線を ひく", topics:[cm,mixed], rows:[
      {kind:"draw",unit:"cm",length:30},
      {kind:"draw",unit:"mm",length:13},
      {kind:"draw",unit:"both",length:26},
    ]},
    {title:"じぶんで たしかめよう", topics:[cm,mixed], solo:true, rows:[
      {kind:"read",unit:"mm",length:11},
      {kind:"read",unit:"both",length:27},
      {kind:"draw",unit:"both",length:34},
      {kind:"read",unit:"cm",start:20,length:30},
      {kind:"read",unit:"mm",start:7,length:10},
    ]},
  ];
  const units = q => q.unit === "both" ? ["cm","mm"] : [q.unit];
  const expected = q => q.unit === "both" ? [Math.floor(q.length/10),q.length%10] :
    [q.unit === "cm" ? q.length/10 : q.length];
  const label = q => expected(q).map((n,i) => n+units(q)[i]).join(" ");
  const extent = q => q.unit === "mm" ? 20 : 50;
  function boardIssue(q, value) {
    if (q.kind === "align") return value ? "zero" : "";
    if (q.kind === "angle") return value !== q.angle ? "slope" : "";
    return value < q.length ? "short" : value > q.length ? "long" : "";
  }
  function numberIssue(q, values) {
    const entries = units(q).map((unit,i) => {
      const value = (values[i] || "").normalize("NFKC").trim();
      const parts = /^([0-9]+) *(cm|mm)?$/i.exec(value);
      if (!parts) return {issue:value ? "number" : "blank"};
      if (parts[2] && parts[2].toLowerCase() !== unit) return {issue:"unit"};
      return {value:Number(parts[1])};
    });
    const invalid = entries.find(entry => entry.issue);
    if (invalid) return invalid.issue;
    const given = entries.map(entry => entry.value);
    if (given.every((n,i) => n === expected(q)[i])) return "";
    const factor = q.unit === "cm" ? 10 : 1;
    if (q.start && given[0]*factor === q.start+q.length) return "endpoint";
    if (given.length === 2 && given[1] >= 10) return "group";
    if (given.length === 2 && given[0] !== expected(q)[0]) return "cm";
    if (given.at(-1) === expected(q).at(-1)+1) return "ticks";
    return q.unit === "cm" ? "cm" : "mm";
  }
  return {title,stages,units,expected,label,extent,boardIssue,numberIssue};
})();

if (typeof module !== "undefined") module.exports = RulerData;
