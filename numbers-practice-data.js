"use strict";

const NumbersPracticeData = (() => {
  const lessons = {
    0: {kind:"bundle", rows:[
      [17, 21, 23], [24, 27, 28], [35, 32, 36],
    ]},
    2: {kind:"place", rows:[
      [46, 43, 52], [70, 50, 80], [38, 62, 75],
    ]},
    15: {kind:"equation", rows:[
      [[37,2], [24,2], [42,1]],
      [[69,4], [51,1], [58,3]],
      [[95,3], [83,2], [76,4]],
    ]},
  };

  function split(total) {
    return {tens:Math.floor(total/10), ones:total%10};
  }

  function bundleStatus(selected) {
    return selected < 10 ? "few" : selected > 10 ? "many" : "";
  }

  function checkNumber(value, target, limit = 2) {
    const text = String(value ?? "").normalize("NFKC").trim();
    if (!text) return "blank";
    if (!/^\d+$/.test(text) || text.length > limit) return "digit";
    return Number(text) === target ? "" : "count";
  }

  function checkEquation(value, [start, taken]) {
    const text = String(value ?? "").normalize("NFKC").replace(/\s/g,"").replace(/[−–]/g,"-");
    if (!text) return "blank";
    const expression = /^(\d{1,2})([+-])(\d{1,2})=(\d{1,2})$/.exec(text);
    if (!expression) return "format";
    const [,first,operation,second,result] = expression;
    if (+first !== start) return "start";
    if (operation !== "-") return "symbol";
    if (+second !== taken) return "taken";
    return +result === start-taken ? "" : "rest";
  }

  return {lessons,split,bundleStatus,checkNumber,checkEquation};
})();

if (typeof module !== "undefined") module.exports = NumbersPracticeData;
