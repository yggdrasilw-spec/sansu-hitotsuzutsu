"use strict";

const LengthData = (() => {
  const title = "ながさくらべ";
  const direct = "tb-me1-direct-compare";
  const indirect = "tb-me1-indirect-compare";
  const length = "tb-me1-length-compare";
  // Coordinates and lengths use one shared scale. Thickness is independent of length.
  const row = (kind, a, b, fixed, start, thick) => ({ kind, sizes: [a,b], fixed, start, thick });
  const measuringGap = (a,b,fixed,start,thick) => ({...row("measure",a,b,fixed,start,thick), difference:true});
  const stages = [
    { title: "はしを そろえる", topics: [direct,length], rows: [
      row("direct", 7, 5, 2, 5, 1),
      row("direct", 4, 6, 4, 1, 0),
      row("direct", 6, 6, 3, 5, 0),
    ] },
    { title: "うつして くらべる", topics: [indirect,length], rows: [
      row("copy", 5, 7, 2, 5, 0),
      row("copy", 7, 6, 4, 1, 1),
      row("copy", 4, 4, 2, 5, 1),
    ] },
    { title: "おなじ こまで はかる", topics: [length], rows: [
      measuringGap(5, 3, 2, 5, 1),
      measuringGap(6, 7, 5, 2, 0),
      measuringGap(3, 3, 5, 2, 0),
      row("difference", 5, 8, 1, 4, 0),
    ] },
    { title: "じぶんで たしかめよう", topics: [length,direct,indirect], rows: [
      row("direct", 5, 6, 4, 1, 0),
      row("copy", 7, 7, 2, 5, 1),
      row("measure", 4, 6, 6, 1, 0),
    ] },
  ];
  const example = row("direct", 3, 5, 2, 5, 0);
  const phases = {
    direct: ["align","compare"],
    copy: ["align","compare"],
    measure: ["a","b","compare"],
    difference: ["gapAnswer"],
  };
  const phasesFor = q => q.difference ? [...phases.measure,"gapAnswer"] : phases[q.kind];
  const longer = ([a,b]) => a === b ? "same" : a > b ? "a" : "b";
  function alignment(q, position, leftOnly) {
    const [a,b] = q.sizes;
    const left = position === q.fixed;
    const right = q.kind === "copy" ? position+a === q.fixed+b : position+b === q.fixed+a;
    return left || (!leftOnly && right);
  }
  function issue(q, phase, work, leftOnly) {
    if (phase === "gapAnswer") {
      if (!work.aligned || !work.covered) return "pairFirst";
      if (!/^[0-9]$/.test(work.gapAnswer ?? "")) return "gapBlank";
      return Number(work.gapAnswer) === Math.abs(q.sizes[0]-q.sizes[1]) ? "" : "gapCount";
    }
    if (phase === "align") return q.kind === "copy" && !work.copy ? "copy" :
      alignment(q,work.position,leftOnly) ? "" : leftOnly ? "left" : "ends";
    if (phase === "compare") {
      if (!work.choice) return "blank";
      const answer = longer(q.sizes);
      return work.choice === answer ? "" : q.kind === "measure" ? "count" : answer === "same" ? "equal" :
        work.choice === "same" ? "unequal" : "length";
    }
    const count = work.tiles[phase === "a" ? 0 : 1];
    const goal = q.sizes[phase === "a" ? 0 : 1];
    return count < goal ? "gap" : count > goal ? "over" : "";
  }
  return { title, stages, example, phases, phasesFor, longer, alignment, issue };
})();
if (typeof module !== "undefined") module.exports = LengthData;
