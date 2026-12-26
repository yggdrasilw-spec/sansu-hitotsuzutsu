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
  const arithmeticStages = [
    ["10の たばを のこして たす", [[10, 4], [12, 6], [14, 3]], ["moveOnes", "sumOrDifference"]],
    ["10の たばを のこして ひく", [[16, -3], [18, -4], [17, -7]], ["moveOnes", "sumOrDifference"]],
    ["しきだけで たす・ひく", [[13, 3], [15, -2], [19, -9]], ["sumOrDifference"]],
  ];
  stages.push(...arithmeticStages.map(([title, pairs, phases]) => ({
    title, topics: ["tb-o1-addsub-2digit-simple"], phases, rows: pairs.map(([start, change]) => ({ start, change })),
  })));
  const makeTen = {
    title: "10を つくろう",
    stages: [
      { title: "ブロックを おいて 10に", topics: ["a-complement"], phases: ["fillTen", "tenPart"],
        rows: [4, 8, 5, 10].map(given => ({ given })) },
      { title: "しきだけで 10に", topics: ["a-complement"], phases: ["tenPart"],
        rows: [{ given: 1, blankFirst: true }, { given: 6 }, { given: 0 }, { given: 7, blankFirst: true }] },
    ],
  };
  const takeTen = {
    title: "10から ひく",
    stages: [
      { title: "ブロックを とって かぞえる", phases: ["takeFromTen", "tenRest"],
        rows: [3, 8, 0, 10].map(taken => ({ taken })) },
      { title: "しきだけで のこりを だす", phases: ["tenRest"],
        rows: [6, 1, 9, 4, 2, 7, 5].map(taken => ({ taken })) },
    ],
  };
  const ticks = 6;
  const tens = total => Math.floor(total / 10);
  const ones = total => total % 10;
  const relation = ({ left, right }) => left < right ? "less" : left > right ? "more" : "equal";

  function check(q, phase, state) {
    switch (phase) {
      case "takeFromTen":
        return state.marked.length < q.taken ? "takeShort" : state.marked.length > q.taken ? "takeExtra" : "";
      case "tenRest": {
        const value = state.values[0];
        if (value === "") return "blank";
        if (!/^\d{1,2}$/.test(value)) return "restNumber";
        const rest = Number(value);
        if (rest === 10 - q.taken) return "";
        if (rest === 10) return "wholeTen";
        if (rest === 10 + q.taken) return "addedToTen";
        if (rest > 10) return "restNumber";
        if (rest === q.taken) return "tookInstead";
        return "countRest";
      }
      case "fillTen": {
        const total = q.given + state.added;
        return total < 10 ? "tenShort" : total > 10 ? "tenExtra" : "";
      }
      case "tenPart": {
        const value = state.values[0];
        if (value === "") return "blank";
        if (!/^\d{1,2}$/.test(value) || Number(value) > 10) return "tenWhole";
        const part = Number(value);
        const total = q.given + part;
        if (total === 10) return "";
        if (part === 10) return "tenTotal";
        if (part === q.given) return "tenGiven";
        return total < 10 ? "tenPartShort" : "tenPartExtra";
      }
      case "circle": return state.marked.length < 10 ? "short" : state.marked.length > 10 ? "extra" : "";
      case "trade": return "";
      case "total":
        if (state.values[0] === "") return "blank";
        if (Number(state.values[0]) === ones(q.total)) return "onlyOnes";
        return Number(state.values[0]) === q.total ? "" : "total";
      case "moveOnes": {
        const count = state.marked.length;
        const target = Math.abs(q.change);
        return count < target ? "moveShort" : count > target ? "moveExtra" : "";
      }
      case "sumOrDifference": {
        const value = state.values[0];
        if (!value) return "blank";
        if (!/^\d{1,2}$/.test(value)) return "wholeNumber";
        const answer = Number(value);
        const expected = q.start + q.change;
        if (answer === expected) return "";
        if (answer === expected - 10) return "onlyOnes";
        if (answer === q.start - q.change) return "wrongDirection";
        if (answer === q.start) return "unchanged";
        if (q.change < 0 && answer === Math.abs(q.change)) return "removedInstead";
        return "countAgain";
      }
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
  return { title, stages, makeTen, takeTen, ticks, tens, ones, relation, check };
})();
if (typeof module !== "undefined") module.exports = EarlyTensData;
