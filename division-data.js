"use strict";

const DivisionData = (() => {
  const title = "わり算";
  const roles = {
    share: "一人分の 数",
    group: "できる 組の 数",
  };
  const share = (d, q, item = "木の実") => ({
    d, q, mode: "share", unit: "こ",
    story: `${item}が ${d*q}こ あります。${d}人に 同じ数ずつ 配ると、一人分は 何こですか。`,
  });
  const group = (d, q, item = "色石") => ({
    d, q, mode: "group", unit: "組",
    story: `${item}が ${d*q}こ あります。${d}こで 一組にすると、何組 できますか。`,
  });
  const compare = (d, q, mode) => ({
    ...({share, group}[mode](d, q, "タイル")),
    contrast: true,
  });
  const calc = (d, q) => ({d, q});
  const stages = [
    {title:"同じ数ずつ 配る", topics:["b-share"], phases:["board","number"],
      rows:[share(2,3),share(3,2,"まつぼっくり"),share(4,3,"紙の星")]},
    {title:"同じ大きさの 組を かこむ", topics:["b-group"], phases:["board","number"],
      rows:[group(2,4),group(3,3,"ボタン"),group(4,2,"貝がら")]},
    {title:"配った 図から 式へ", topics:["b-share","b-basic"], phases:["board","equation"],
      rows:[share(3,4,"小石"),share(2,5,"ビーズ"),share(4,4,"青い玉")]},
    {title:"かこんだ 図から 式へ", topics:["b-group","b-basic"], phases:["board","equation"],
      rows:[group(3,5,"紙の花"),group(5,2,"木の玉"),group(4,5,"木の葉")]},
    {title:"同じ 式で 何を もとめるか", topics:["b-share","b-group"], phases:["role"],
      rows:[compare(5,3,"share"),compare(5,3,"group"),compare(3,6,"group")]},
    {title:"かけ算で 答えを たしかめる", topics:["b-inverse","b-basic"], phases:["number","inverse"],
      rows:[calc(4,6),calc(7,3),calc(5,5)]},
    {title:"0や 1が ある わり算", topics:["b-zero","b-one","b-basic"], phases:["number"],
      rows:[share(3,0,"どんぐり"),group(1,7,"カード"),share(6,1,"シール"),share(1,4,"折り紙")]},
    {title:"場面を 読んで 式を 書く", topics:["b-share","b-group","b-basic"], phases:["role","equation"],
      rows:[share(5,4,"赤いビーズ"),group(7,2,"貝がら"),group(6,3,"青いタイル")]},
    {title:"自分で たしかめよう", topics:["b-share","b-group","b-basic","b-inverse"], phases:["role","equation"], solo:true,
      rows:[
        share(6,4,"紙のしおり"),group(4,7,"ビー玉"),group(5,6,"木の輪"),share(7,5,"紙の風車"),
        {...calc(8,3),phases:["number","inverse"]}, {...calc(4,0),phases:["number"]},
        {...calc(9,1),phases:["number"]}, {...calc(1,8),phases:["number"]},
      ]},
  ];
  const total = ({d,q}) => d*q;
  const phases = (stage,row) => row.phases || stage.phases;
  const parseNumber = (text, unit = "") => {
    const value = text.normalize("NFKC").replace(/\s/g,"");
    const number = value.replace(new RegExp("(?:こ|個|組)$"), suffix =>
      suffix === unit || (suffix === "個" && unit === "こ") ? "" : suffix);
    return /^\d+$/.test(number) ? Number(number) : null;
  };
  function checkEquation(row,text) {
    const match = /^(\d+)[÷/](\d+)=(\d+)(.*)$/.exec(text.normalize("NFKC").replace(/\s/g,""));
    if (!match || parseNumber(match[3]+match[4], row.unit) === null) return "formatEquation";
    if (Number(match[1]) !== total(row)) return "total";
    if (Number(match[2]) !== row.d) return "divisor";
    return Number(match[3]) === row.q ? "" : "quotient";
  }
  function checkNumber(row,phase,text) {
    const value = parseNumber(text,phase==="inverse"?"":row.unit);
    if (value === null) return "formatNumber";
    return value === (phase==="inverse"?total(row):row.q) ? "" : phase==="inverse"?"inverse":"quotient";
  }
  return {title,roles,stages,total,phases,parseNumber,checkEquation,checkNumber};
})();
if (typeof module !== "undefined") module.exports = DivisionData;
