"use strict";

const CommaPlaceData = (() => {
  const title = "大きな数を 3けたごとに 区切る";
  const topic = "tb-n4-oku-cho";
  const split = (digits, step) => {
    const groups = [];
    for (let end=digits.length; end>0; end-=step) {
      groups.unshift(digits.slice(Math.max(0,end-step),end));
    }
    return groups;
  };
  const commas = digits => split(digits,3).join(",");
  const cuts = digits => split(digits,3).slice(0,-1)
    .map((_, i, groups) => digits.length-3*(groups.length-i));
  function units(digits) {
    const names = ["","万","億","兆"];
    return split(digits,4).reverse()
      .flatMap((part,i) => Number(part) ? [String(Number(part)) + names[i]] : [])
      .reverse().join(" ") || "0";
  }
  function row(kind, digits, alternative, third, answer = 0) {
    const choices = kind === "read" ? [alternative,third].map(units) : [];
    if (kind === "read") choices.splice(answer,0,units(digits));
    return {kind,digits,choices,answer};
  }
  const stages = [
    {title:"右から数えて 区切りを入れる", rows:[
      row("mark","506108"),row("mark","1807034"),row("mark","623000045"),
    ]},
    {title:"区切りを見て 億や兆で読む", rows:[
      row("read","201004200","210042000","201042000",1),
      row("read","3040006050007","304006050007","3040006500007",2),
      row("read","50120000008","512000008","5012000008",0),
    ]},
    {title:"別の数を 区切って読む", independent:true, rows:[
      row("write","7002045"),row("read","400000502","400005020","400050002",2),
      row("write","625000001038"),row("read","8050000020016","805000020016","8050000200016",0),
      row("write","9020140030004"),row("read","3002000700100","32000700100","3002007000100",1),
    ]},
  ];
  function issue(digits, value) {
    const text = value.normalize("NFKC").trim();
    if (!text) return "blank";
    if (!/^[0-9,]+$/.test(text)) return "format";
    if (text.replaceAll(",","") !== digits) return "digits";
    if (text === commas(digits)) return "";
    if (text === digits) return "unmarked";
    if (text === split(digits,4).join(",")) return "four";
    if (text === digits.match(/.{1,3}/g).join(",")) return "left";
    return "cuts";
  }
  function marked(digits, marks) {
    return [...digits].map((d,i)=>d+(marks.includes(i+1)?",":"")).join("");
  }
  return {title,topic,stages,split,commas,cuts,units,issue,marked};
})();
if (typeof module === "object") module.exports = CommaPlaceData;
