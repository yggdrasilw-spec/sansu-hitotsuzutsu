"use strict";

const KukuData = (() => {
  const title = "かけ算九九";
  const meaning = "tb-o2-mul-meaning";
  const expression = "tb-o2-mul-expression";
  const properties = "tb-o2-mul-properties";
  const table = "tb-r2-product-view";
  const facts = "s2-kuku";
  const group = (size, count, place, object, unit) => ({
    size, count, unit, story: place+"に "+object+"が "+size+unit+"ずつ。"+place+"が "+count+(place === "ふくろ" ? "ふくろ" : "つ")+" あります。",
  });
  const pair = (size,count) => ({size,count,unit:"こ"});
  const stages = [
    { title: "一つ分と いくつ分", topics: [meaning, expression],
      rows: [group(3,2,"ふくろ","ビーズ","こ"),group(2,5,"トレー","ボタン","こ"),group(4,3,"はこ","カード","まい")],
      phases: ["one","groups","size","count","total"] },
    ...Array.from({length:9}, (_,i) => {
      const size = i+1;
      return {
        title: size+"の段を 一組ずつ", topics: [facts, properties],
        rows: (size === 3 ? [3,4,7] : [2,4,7]).map(count => pair(size,count)), phases: ["add","total"],
      };
    }),
    { title: "九九の表で 一組分の ちがい", topics: [table, properties],
      rows: [pair(3,8),pair(7,5),pair(6,3)], phases: ["pick","change"] },
    { title: "じぶんで たしかめよう", topics: [expression,facts], solo: true,
      rows: [group(2,8,"はこ","ビー玉","こ"),group(5,3,"トレー","消しゴム","こ"),pair(8,6)] },
  ];
  function practiceRows(size, batch) {
    const reserved = stages.at(-1).rows.filter(row=>row.size === size);
    const used = new Set([...stages[size].rows,...reserved].map(row=>row.count));
    const counts = Array.from({length:9},(_,i)=>i+1).filter(count=>!used.has(count));
    return counts.slice(batch*3,batch*3+3).map(count=>pair(size,count));
  }

  const example = group(2,3,"はこ","タイル","まい");

  function numberIssue(row, phase, value) {
    const text = value.normalize("NFKC").trim();
    if (!text) return "blank";
    if (!/^\d{1,2}$/.test(text)) return "number";
    const number = Number(text);
    const { size, count } = row;
    if (number === { size, count, total: size*count, change: size }[phase]) return "";
    if (phase === "size" && number === count) return "countInstead";
    if (phase === "count" && number === size) return "sizeInstead";
    if (phase === "total" && number === size*(count-1)) return "previous";
    if (phase === "total" && number === size+count) return "sum";
    if (phase === "total" && (number === size || number === count)) return "part";
    if (phase === "change" && number === size*count) return "totalInstead";
    return "recount";
  }

  return { title, stages, example, numberIssue, facts, practiceRows };
})();
if (typeof module !== "undefined") module.exports = KukuData;
