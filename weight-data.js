"use strict";

const WeightData = (() => {
  const title = "重さ";
  const measure = "tb-me3-weight-measure";
  const units = "s3-weight";
  const balance = (left, right, tilt) => ({kind:"balance", left, right, correct:tilt});
  const estimate = (item, options, correct) => ({kind:"estimate", item, options, correct});
  const dial = (kind, step, mark, count = 12) => ({
    kind, step, mark, count, correct:kind==="interval" ? step : step*mark,
  });
  const scales=[
    {step:25,count:16,label:"400gまで・1目盛り25g"},
    {step:250,count:16,label:"4kgまで・1目盛り250g"},
  ];
  const estimates=["400gより かるい","400gから 4kgまで","4kgより 重い"];
  const planned = (item,tool,mark,order) => {
    const {step,count}=scales[tool];
    const reading=dial("read",step,mark,count);
    return {...reading,plan:{item,tool,estimate:reading.correct<400?0:1,order}};
  };
  const convert = (kg, grams, mixed = false) => ({
    kind:mixed ? "mixed" : "convert", kg, grams, correct:kg*1000+grams,
  });
  const add = (a,b,c,d) => ({kind:"add", kg:a+c, grams:b+d, values:[a,b,c,d], correct:1000*(a+c)+b+d});
  const relation = (context, prompt, options, correct) => ({kind:"relation",context,prompt,options,correct});
  const stages = [
    {title:"てんびんで 重さを くらべる",topics:[measure],rows:[
      balance("大きな スポンジ","小さな 石",1),balance("金ぞくの かぎ","紙の かざり",0),
      balance("青い ねん土","黄色い ねん土",2),
    ]},
    {title:"身近な ものの 重さを 見当づける",topics:[units],rows:[
      estimate("ゼムクリップ 1こ",["1g","1kg","10kg"],0),
      estimate("2Lの 水",["2g","20g","2kg"],2),
      estimate("小さな 消しゴム 1こ",["18kg","18g","1800g"],1),
    ]},
    {title:"はかりの 一目盛りを 調べる",topics:[measure],intervalPractice:true,rows:[
      dial("interval",25,0),{...dial("interval",50,0,16),intervalStart:4},dial("interval",20,0),
    ]},
    {title:"針が さす 重さを 読む",topics:[measure],rows:[
      dial("read",50,5),dial("read",25,11),dial("read",100,13,16),
    ]},
    {title:"針を 動かして 重さを 表す",topics:[measure],rows:[
      dial("set",25,7),dial("set",100,9,16),dial("set",50,10),
    ]},
    {title:"kgと gを 入れかえる",topics:[units,"tb-me3-metric-prefix"],rows:[
      convert(1,0),convert(2,460),convert(3,270,true),
      relation("重い 荷物には トン（t）も 使うよ。","1tと 同じ 重さは どれ？",["100kg","1000kg","1kg"],1),
      relation("「キロ」が ついた 単位を くらべよう。","1kmは 1mを 何こ 集めた 長さ？",["1000こ","100こ","10こ"],0),
      relation("1mを 同じ 長さに 分けるよ。","1mmは、1mを どう 分けた 一つ分？",["100こに 分けた 一つ","10こに 分けた 一つ","1000こに 分けた 一つ"],2),
    ]},
    {title:"二つの 重さを 合わせる",topics:[units],rows:[
      add(1,240,2,330),add(2,520,1,480),add(1,760,1,580),
    ]},
    {title:"じぶんで たしかめよう",topics:[measure,units],solo:true,rows:[
      balance("木の つみ木","小さな 鉄の 玉",1),
      estimate("1円玉 1まい",["1kg","100g","1g"],2),
      dial("interval",75,0,16),dial("read",50,15,16),dial("set",25,9),
      convert(4,80),convert(2,615,true),add(2,680,1,470),
      relation("荷物の 重さが 3000kg あります。","tで 表した カードは どれ？",["30t","300t","3t"],2),
      relation("道のりが 4000m あります。","kmで 表した カードは どれ？",["40km","4km","400km"],1),
      relation("同じ 長さの 1mmの 印を ならべます。","1mに なるのは どれ？",["1000こ","100こ","10こ"],0),
    ]},
    {title:"重さの 見当を つけ、はかりを えらんで はかる",topics:[measure],rows:[
      planned("小さな 紙の 箱",0,3,0),
      planned("水が 入った やかん",1,7,1),
      planned("小さな ねん土の 玉",0,7,2),
    ]},
    {title:"別の 品物の 重さを 見当から 自分で はかる",topics:[measure],solo:true,rows:[
      planned("木の しゃもじ",0,5,2),
      planned("野菜が つまった かご",1,11,1),
      planned("手のひらに のる 小さな 石",0,9,0),
    ]},
  ];

  const choices = p => p.kind==="balance" ? [p.left,p.right,"同じ 重さ"] : p.options || [];
  const dialKind = p => ["interval","read","set"].includes(p.kind);
  const numeric = p => !choices(p).length && p.kind!=="set";
  const mixed = p => ["mixed","add"].includes(p.kind);
  const clean = raw => raw.normalize("NFKC").toLowerCase().replace(/\s+/g,"")
    .replace(/キログラム|きろぐらむ/g,"kg").replace(/グラム|ぐらむ/g,"g");
  const integer = value => /^\d+$/.test(value) && Number.isSafeInteger(Number(value)) ? Number(value) : null;

  function readAnswer(p, raw) {
    const value = clean(raw);
    if (!value) return null;
    if (p.kind==="balance") {
      const aliases = [["左","ひだり","ア","あ","a","1"],["右","みぎ","イ","い","b","2"],["同じ","おなじ","同じ重さ","おなじおもさ","ウ","う","c","3"]];
      const found = choices(p).findIndex((label,i) => clean(label)===value || aliases[i].includes(value));
      return found<0 ? null : found;
    }
    if (p.kind==="estimate" || p.kind==="relation") {
      const found = p.options.findIndex((label,i) => label===value || [["ア","あ","a","1"],["イ","い","b","2"],["ウ","う","c","3"]][i].includes(value));
      return found<0 ? null : found;
    }
    if (!mixed(p)) return integer(value.replace(/g$/,""));
    const parts = /^(\d+)kg(?:(\d+)g?)?$/.exec(value);
    if (!parts) return null;
    const kg = integer(parts[1]);
    const grams = integer(parts[2] || "0");
    const total = kg*1000+grams;
    return kg===null || grams===null || !Number.isSafeInteger(total) ? null : {total,grams};
  }

  function error(p, answer) {
    if (answer===null) return "blank";
    if (mixed(p) && answer.grams>=1000) return "regroup";
    const value = mixed(p) ? answer.total : answer;
    if (value===p.correct) return "";
    switch (p.kind) {
      case "interval":
        if (value===4*p.step) return "labelGap";
        if (p.intervalStart && [p.intervalStart*p.step,(p.intervalStart+4)*p.step].includes(value)) return "labelValue";
        if (value===4 || value===5) return "ticks";
        return "interval";
      case "read":
        if (value===p.mark) return "ticks";
        if (value===p.mark%4*p.step && p.mark>=4) return "origin";
        if (value===Math.floor(p.mark/4)*4*p.step) return "labelOnly";
        return "needle";
      case "set": return value<p.correct ? "short" : "past";
      case "convert":
        if (value===p.grams) return "missingKg";
        if (value===p.kg*1000) return "missingGrams";
        return "convert";
      case "mixed": return "mixed";
      case "add":
        if (value===p.kg*1000) return "missingGrams";
        if (value===p.grams) return "missingKg";
        return "add";
      default: return p.kind;
    }
  }

  return {title,stages,choices,dialKind,numeric,mixed,readAnswer,error,scales,estimates};
})();
if (typeof module !== "undefined") module.exports = WeightData;
