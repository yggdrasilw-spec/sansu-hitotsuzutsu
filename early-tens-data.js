"use strict";

const EarlyTensData = (() => {
  const title = "10より おおきい かず";
  const stages = [
    { title: "10こを えらんで ひとたばに", topics: ["s1-tens"], phases: ["circle", "trade", "total"],
      rows: [12, 16, 19].map(total => ({ total })) },
    { title: "かずを たばと ばらで つくる", topics: ["s1-tens", "tb-n1-two-digit"], phases: ["build", "digits"],
      rows: [13, 18, 20].map(total => ({ total })) },
    { title: "めもりを たどって しるしを つける", topics: ["s1-order"], phases: ["start", "jump"],
      rows: [
        { base: 7, from: 9, jumps: 3, stride: 1 },
        { base: 12, from: 13, jumps: 3, stride: 1 },
        { base: 15, from: 16, jumps: 2, stride: 2 },
      ] },
    { title: "かずの せんで くらべる", topics: ["s1-order", "s1-compare"], phases: ["locate", "compare"],
      rows: [
        { base: 8, left: 9, right: 13 },
        { base: 15, left: 20, right: 17 },
        { base: 10, left: 14, right: 14, fade: true },
      ] },
  ];
  const ticks = 6;
  const tens = total => Math.floor(total / 10);
  const ones = total => total % 10;
  const relation = ({ left, right }) => left < right ? "less" : left > right ? "more" : "equal";

  function check(q, phase, state) {
    switch (phase) {
      case "circle": return state.marked.length < 10 ? "short" : state.marked.length > 10 ? "extra" : "";
      case "trade": return "";
      case "total":
        if (state.values[0] === "") return "blank";
        if (Number(state.values[0]) === ones(q.total)) return "onlyOnes";
        return Number(state.values[0]) === q.total ? "" : "total";
      case "build":
        if (state.bundles !== tens(q.total)) return "bundles";
        return state.loose !== ones(q.total) ? "loose" : "";
      case "digits": {
        const [ten, one] = state.values;
        if (ten === "" || one === "") return "blank";
        if (Number(ten) !== tens(q.total)) return "tenDigit";
        return Number(one) === ones(q.total) ? "" : "oneDigit";
      }
      case "start": return state.point === null ? "noPoint" : state.point !== q.from ? "start" : "";
      case "jump": {
        const origin = state.landings.at(-1) ?? q.from;
        if (state.point === null) return "noPoint";
        if (state.point <= origin) return "direction";
        return state.point !== origin + q.stride ? "stride" : "";
      }
      case "locate": {
        const target = state.landings.length ? q.right : q.left;
        return state.point === null ? "noPoint" : state.point !== target ? "locate" : "";
      }
      case "compare": return !state.choice ? "choose" : state.choice !== relation(q) ? "compare" : "";
      default: return "";
    }
  }
  return { title, stages, ticks, tens, ones, relation, check };
})();
if (typeof module !== "undefined") module.exports = EarlyTensData;
