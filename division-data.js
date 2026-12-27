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
  const repeat = (d,q,item) => ({d,q,repeat:true,
    story:item+"が "+d*q+"こ。"+d+"こで 一組を 作ると、何組 できる？"});
  function subtraction(row,count){
    return Array.from({length:count+1},(_,i)=>row.d*(row.q-i));
  }
  const stages = [
    {title:"同じ数ずつ 配る", topics:["b-share","tb-n1-equal-share"], phases:["board","number"],
      rows:[share(2,3),share(3,2,"まつぼっくり"),share(4,3,"紙の星")]},
    {title:"同じ 数の 玉で 組を 作る", topics:["b-group"], phases:["board","number"],
      rows:[group(2,4),group(3,3,"ボタン"),group(4,2,"貝がら")]},
    {title:"配った 図から 式へ", topics:["b-share","b-basic"], phases:["board","equation"],
      rows:[share(3,4,"小石"),share(2,5,"ビーズ"),share(4,4,"青い玉")]},
    {title:"玉の 組を 見て 式を 書く", topics:["b-group","b-basic"], phases:["board","equation"],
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
    {title:"同じ 数を ひいて、できた 組を 数える",topics:["b-group","b-inverse"],phases:["subtract","number","equation"],
      rows:[repeat(3,4,"お手玉"),repeat(5,3,"折った 花"),repeat(6,4,"白い 玉")]},
    {title:"別の 場面で、ひいた 回数を わり算に する",topics:["b-group","b-inverse"],phases:["subtract","number","equation"],solo:true,
      rows:[repeat(4,5,"木の タイル"),repeat(7,3,"黄色い チップ"),repeat(5,4,"丸い ボタン")]},
  ];
  function variant(original,round,practice,kind) {
    const serial = 2*(round-1)+(practice?0:1);
    const alternatives = [];
    for (let d=2; d<=9; d++) {
      for (let q=2; q<=9; q++) {
        if (d!==original.d && q!==original.q && d*q!==original.d*original.q &&
            d*q<=24) alternatives.push(calc(d,q));
      }
    }
    if (original.repeat) {
      const fresh = alternatives.filter(({d,q})=>!stages.slice(-2).some(stage=>
        stage.rows.some(row=>row.d===d && row.q===q)));
      const {d,q}=fresh[(serial+original.d+original.q)%fresh.length];
      return repeat(d,q,practice?"練習の ビーズ":"新しい 色紙");
    }
    let {d,q} = alternatives[serial%alternatives.length];
    const distinct = n => Array.from({length:8},(_,i)=>i+2).filter(value=>value!==n);
    if (original.q<=1) { d=distinct(original.d)[serial%7]; q=original.q; }
    if (original.d===1) { d=1; q=distinct(original.q)[serial%7]; }
    if (!original.mode) return {...calc(d,q),phases:practice?[kind]:original.phases};
    const make = original.mode==="share"?share:group;
    return {...make(d,q,practice?"丸い チップ":"星の カード"),
      phases:practice ? (kind==="role"?["role"]:["board","equation"]) : original.phases};
  }
  const total = ({d,q}) => d*q;
  const quantities = p => [
    {key:"total", label:"全部の 数", value:total(p), unit:"こ"},
    {key:"divisor", label:p.mode==="share"?"配る 人数":"一組分の 数", value:p.d, unit:p.mode==="share"?"人":"こ"},
    {key:"quotient", label:roles[p.mode], value:p.q, unit:p.unit},
  ];
  const diagramCounts = p => p.mode==="share" ? {groups:p.d,dots:p.q} : {groups:p.q,dots:p.d};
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
  return {title,roles,stages,total,phases,variant,subtraction,quantities,diagramCounts,parseNumber,checkEquation,checkNumber};
})();
if (typeof module !== "undefined") module.exports = DivisionData;
