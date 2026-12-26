"use strict";

const LongLengthData = (() => {
  const title = "長い ものの 長さ";
  const estimateTopic = "tb-me2-estimate-unit";
  const lengthTopic = "s2-length";
  const estimate = (object,length) => ({kind:"estimate",object,length});
  const read = length => ({kind:"read",length});
  const convert = (m,cm,toCm) => ({kind:"convert",left:[m,cm],toCm});
  const calc = (sign,a,b,exchange = false) => ({kind:"calc",sign,left:a,right:b,exchange});
  const stages = [
    {title:"1mを おいて 長さの けんとうを つける",topics:[estimateTopic],rows:[
      estimate("げんかんの マット",110),estimate("テントの 入り口の 高さ",190),estimate("図書室の 低い 本だなの はば",310),
    ]},
    {title:"長い ものさしの めもりを たどる",topics:[lengthTopic],rows:[read(130),read(200),read(340)]},
    {title:"1mと 100cmを 入れかえる",topics:[lengthTopic],rows:[
      convert(1,60,true),convert(0,240,false),convert(2,0,true),
    ]},
    {title:"mどうし、cmどうしで 計算する",topics:[lengthTopic],rows:[
      calc("+",[2,10],[1,50]),calc("−",[4,80],[2,30]),calc("−",[3,20],[1,20]),
    ]},
    {title:"1mを 入れかえて 計算する",topics:[lengthTopic],rows:[
      calc("+",[1,70],[2,50],true),calc("−",[4,30],[1,80],true),calc("+",[2,60],[1,40],true),
    ]},
    {title:"じぶんで たしかめよう",topics:[estimateTopic,lengthTopic],solo:true,rows:[
      estimate("たいいくかんの 長い ベンチ",290),
      read(270),convert(0,380,false),calc("+",[2,80],[1,90],true),calc("−",[5,10],[2,40],true),
    ]},
  ];

  const parts = amount => [Math.floor(amount/100),amount%100];
  const total = ([m,cm]) => 100*m+cm;
  const units = q => q.kind === "estimate" ? ["m"] : q.toCm ? ["cm"] : ["m","cm"];
  function expected(q) {
    if (q.kind === "estimate") return [Math.round(q.length/100)];
    if (q.kind === "read") return parts(q.length);
    const length = total(q.left)+(q.kind === "calc" ? (q.sign === "+" ? 1 : -1)*total(q.right) : 0);
    return q.toCm ? [length] : parts(length);
  }
  const initial = q => ({pieces:[...q.left],pending:q.right ? [...q.right] : [0,0]});
  const exchanging = q => q.kind === "convert" ? (q.toCm ? "open" : "pack") : q.sign === "+" ? "pack" : "open";

  function move(q,{pieces,pending},action) {
    const next = {pieces:[...pieces],pending:[...pending]};
    if (action === "exchange") {
      const open = exchanging(q) === "open";
      if (open && !pieces[0]) return {issue:"noMeter"};
      if (!open && pieces[1] < 100) return {issue:"needHundred"};
      const direction = open ? -1 : 1;
      next.pieces[0] += direction;
      next.pieces[1] -= 100*direction;
      return next;
    }
    const i = action === "meter" ? 0 : 1;
    const amount = i === 0 ? 1 : 10;
    if (q.kind !== "calc" || !pending[i]) return {issue:"moved"};
    if (q.sign === "−" && pieces[i] < amount) return {issue:"needOpen"};
    next.pieces[i] += q.sign === "+" ? amount : -amount;
    next.pending[i] -= amount;
    return next;
  }
  function modelIssue(q,{pieces,pending}) {
    if (pending.some(Boolean)) return "pending";
    if (q.toCm ? pieces[0] : pieces[1] >= 100) return "exchange";
    return "";
  }
  function nextAction(q,model) {
    if (model.pending[0]) return "meter";
    if (model.pending[1]) return q.sign === "−" && !model.pieces[1] ? "exchange" : "centimeter";
    return modelIssue(q,model) ? "exchange" : "check";
  }
  function numberIssue(q,raw) {
    const fields = units(q);
    const first = (raw[0] || "").normalize("NFKC").trim();
    const pair = fields.length === 2 && !(raw[1] || "").trim() && /^(\d+)\s*m\s*(\d+)\s*cm$/i.exec(first);
    if (pair) raw = pair.slice(1);
    const values = fields.map((unit,i) => {
      const value = (raw[i] || "").normalize("NFKC").trim();
      const match = /^([0-9]+) *(cm|mm|m)?$/i.exec(value);
      if (!match) return value ? "number" : "blank";
      return match[2] && match[2].toLowerCase() !== unit ? "unit" : Number(match[1]);
    });
    const invalid = values.find(value => typeof value === "string");
    if (invalid) return invalid;
    const target = expected(q);
    if (values.every((n,i) => n === target[i])) return "";
    if (values.length === 2 && values[1] >= 100) return "group";
    if (q.kind === "estimate") return "estimate";
    if (q.kind === "read") return values[0] !== target[0] ? "meters" : "centimeters";
    if (q.kind === "convert") return "relation";
    return "calculate";
  }
  return {title,stages,units,expected,initial,move,modelIssue,nextAction,numberIssue,exchanging};
})();

if (typeof module !== "undefined") module.exports = LongLengthData;
