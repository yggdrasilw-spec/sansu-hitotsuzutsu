"use strict";

const WaterData = (() => {
  const title = "水のかさ";
  const dl = "s2-capacity-dl";
  const ml = "s2-capacity-ml";
  const add = "s2-capacity-add";
  const sub = "s2-capacity-sub";
  const units = ["L", "dL", "mL"];
  const sizes = [1000, 100, 1];
  const mixed = [0, 1];

  const calc = (sign, left, right, scene) => ({kind:"calc", sign, left, right, scene, fields:mixed});
  const stages = [
    {title:"1dLずつ はかる", topics:[dl], rows:[
      ...[3,6,8].map(amount => ({kind:"measure", amount, fields:[1]})),
      {kind:"measure", amount:7, fields:[1], independent:true},
    ]},
    {title:"ぴったりの たんいを えらぶ", topics:[dl,ml], rows:[
      {kind:"unit", scene:"小さな スプーンに 入る 水。5 くらい。", unit:2},
      {kind:"unit", scene:"台所の 大きな なべに 入る 水。4 くらい。", unit:0},
      {kind:"unit", scene:"ふつうの コップに 入る 水。2 くらい。", unit:1},
    ]},
    {title:"たんいを かえて 同じ かさに", topics:[dl,ml], rows:[
      {kind:"change", left:[1,7,0], fields:[1], exchange:"openL"},
      {kind:"change", left:[0,3,70], fields:[2], exchange:"openDl"},
      {kind:"change", left:[0,18,0], fields:mixed, exchange:"pack"},
      {kind:"change", left:[0,2,40], fields:[2], independent:true, mlReading:true},
      {kind:"change", left:[0,26,0], fields:mixed, independent:true},
    ]},
    {title:"同じ たんい どうしで 計算", topics:[add,sub], rows:[
      calc("+",[2,1,0],[1,4,0],"じょうろの 水を あわせる。"),
      calc("-",[3,7,0],[1,4,0],"タンクから 水を つかう。"),
      calc("+",[1,5,0],[4,0,0],"二つの バケツの 水を あわせる。"),
    ]},
    {title:"10dLと 1Lを とりかえて 計算", topics:[add,sub], rows:[
      {...calc("+",[1,7,0],[2,6,0],"水を つぎ足す。"), exchange:"pack"},
      {...calc("-",[4,2,0],[2,7,0],"水を くみ出す。"), exchange:"openL"},
      {...calc("+",[2,4,0],[1,6,0],"二つの 入れものの 水を あわせる。"), exchange:"pack"},
    ]},
    {title:"じぶんで たしかめよう", topics:[dl,ml,add,sub], solo:true, rows:[
      {kind:"change",left:[1,0,650],fields:[2]},
      calc("+",[3,8,0],[2,5,0],"雨水が 二つの 入れものに たまった。あわせた かさは？"),
      calc("-",[5,1,0],[3,6,0],"タンクの 水を 花に あげた。のこりの かさは？"),
    ]},
  ];

  const millilitres = amount => amount.reduce((sum,n,i) => sum + n*sizes[i],0);
  const expected = q => {
    let total = q.kind === "measure" ? 100*q.amount : millilitres(q.left);
    if (q.kind === "calc") total += (q.sign === "+" ? 1 : -1)*millilitres(q.right);
    return q.fields.map(i => {
      const value = Math.floor(total/sizes[i]);
      total %= sizes[i];
      return value;
    });
  };
  const initial = q => ({tank:[...(q.left || [0,0,0])], pending:[...(q.right || [0,0,0])]});
  function move(q, model, action) {
    const tank = [...model.tank];
    const pending = [...model.pending];
    if (action === "exchange") {
      if (q.exchange === "pack" && tank[1] >= 10) { tank[1] -= 10; tank[0]++; }
      else if (q.exchange === "openL" && tank[0] > 0) { tank[0]--; tank[1] += 10; }
      else if (q.exchange === "openDl" && tank[1] > 0) { tank[1]--; tank[2] += 100; }
      else if (q.exchange === "openMl" && tank[0] > 0) { tank[0]--; tank[2] += 1000; }
      else return {issue:q.exchange === "pack" ? "needTen" : "empty"};
    } else {
      if (!pending[action]) return {issue:"moved"};
      if (q.sign === "-" && !tank[action]) return {issue:q.exchange === "openL" ? "needOpen" : "empty"};
      tank[action] += q.sign === "+" ? 1 : -1;
      pending[action]--;
    }
    return {tank,pending};
  }
  function modelIssue(q, model) {
    if (model.pending.some(Boolean)) return "finishMove";
    return q.fields.some((unit,i) => model.tank[unit] !== expected(q)[i]) ||
      model.tank.some((n,i) => n && !q.fields.includes(i)) ? "finishExchange" : "";
  }
  function nextAction(q, model) {
    const i = model.pending.findIndex((n, i) => n && (q.sign === "+" || model.tank[i]));
    return i >= 0 ? "move-"+i : modelIssue(q,model) ? "exchange" : "check";
  }
  function parse(value, unit) {
    const match = /^([0-9]+) *(dl|ml|l)?$/i.exec(value.normalize("NFKC").trim());
    if (!match) return {issue:value.trim() ? "number" : "blank"};
    if (match[2] && match[2].toLowerCase() !== units[unit].toLowerCase()) return {issue:"unit"};
    return {value:Number(match[1])};
  }
  function numberIssue(q, values) {
    const parsed = q.fields.map((unit,i) => parse(values[i] || "",unit));
    const invalid = parsed.find(p => p.issue);
    if (invalid) return invalid.issue;
    const given = parsed.map(p => p.value);
    if (given.every((n,i) => n === expected(q)[i])) return "";
    if (given.length === 2 && given[1] >= 10) return "normalize";
    if (q.exchange === "openDl" || q.mlReading) {
      if (given[0] === q.left[2]) return "mlUnchanged";
      if (given[0] === 100*q.left[1]) return "mlRemainder";
    }
    if (q.kind === "change") return "convert";
    if (q.kind === "measure") return "read";
    return "calculate";
  }

  return {title, stages, units, sizes, millilitres, expected, initial, move, modelIssue, nextAction, numberIssue};
})();

if (typeof module !== "undefined" && module.exports) module.exports = WaterData;
