"use strict";
const fs = require("node:fs");
const [baselineFile,currentFile,assetFile]=process.argv.slice(2);
if(!baselineFile||!currentFile||!assetFile)
  throw Error("Pass baseline JSONL, candidate JSONL and WORKED-EXAMPLE-ASSETS.tsv");
const read=file=>fs.readFileSync(file,"utf8").replace(/^\uFEFF/,"").trimEnd().split(/\r?\n/);
const baseline=new Map(read(baselineFile).map(line=>{const row=JSON.parse(line);return [row.route,row];}));
const current=read(currentFile).map(line=>JSON.parse(line));
const assets=read(assetFile).slice(1).map(line=>line.split("\t"));
const source={
  "fraction-multiply":["01","全体1と、重なった面の対応を方眼と式で見る。","既存の重なり方眼・分数入力"],
  "fraction-divide":["02","元の帯の等分と、決めた一組の帯を並べる二つの意味を分ける。","既存の帯と目盛り・分数入力"],
  "circle-area":["03","円の中心・半径・面を隣に示す。並べ替えでは扇形の個数と元の面積を保つ。","既存の円、扇形の並べ替え"],
  "shape-symmetry":["04","軸や中心を目印に、対応する点が重なる位置までたどる。","方眼、折り返し、回転"],
  "prism-volume":["05","同じ底面をまず平面として見て、一層と複数層の立体へ順に移る。","底面と高さ、一層を積む立体"],
  ratio:["06","同じ組を複製し、二つの量の並ぶ順と記号を対応させる。","模様つきのます、比の帯"],
  "scale-drawings":["07","方眼・同じ向き・対応点を目印にし、変わる長さと変わらない角を比べる。","二つの図・対応線・縮尺"],
  "counting-cases":["08","先頭を固定する手順を段ごとに見せ、順を区別するかで重複を処理する。","配列カード、列挙表"],
  "proportional-change":["09","表の同じ行の二つの数を追い、変化の倍率・商または積とグラフを結ぶ。","表、二本の数直線、方眼"],
  "data-investigation":["10","表の個々の値・件数・集約した量を分けて比べ、必要なら箱の量をならす。","階級表、柱状グラフ、ドットプロット、移し替え"],
  "approximate-measures":["11","方眼の一ますの広さから、境界の内側と外側を別々に見積もる。","方眼、境界、内側と外側の図"],
  "fraction-multiples":["12","もとを1と見た位置と、後の量の位置を別の列で対応づける。","分数倍の帯"],
  "letter-expressions":["13","変わる部分を文字の位置として保ち、数を替えても式の構造が残ることを見る。","文字と数の差し替え枠"],
  "review-six":["14","習った技能を独立に実施し、必要に応じて技能別の練習先へ戻る。","まとめの回答と復習導線"],
  "fraction-distributive":["01・02補","同じ幅の単位に着目し、左右に分けても比例してぬる高さが変わらないことを見る。","分配の面積図"],
  "g6-fraction-laws":["01・02補","先に計算する組を変える操作と、積が変わらない条件に注目する。","式と約分・括弧の比較"],
  "g6-study-conditions":["10補","何を調べるか、そろえる条件、記録の単位を区別する。","調査条件を選ぶ既存教材"],
  "case-repair":["08補","抜けと重なりを、一つずつ表の行に対応させて見つける。","列挙を直す既存教材"],
  "compare-conditions":["10補","測定の条件、回数、比べる単位を先にそろえる。","条件をそろえて記録を比べる既存教材"],
};
if(current.length!==112 || baseline.size!==112 || new Set(current.map(row=>row.route)).size!==112)
  throw Error("Expected 111 lesson stages and the review route");
const heading=["区分","経路","段階の目的","視覚設計の要点","再利用した図と操作","開始指示と操作","図幅 CSS px","第一ヒント","別例を動かした結果","同じ概念IDの算数ステップ資産","判定","確認"];
const rows=current.map(row=>{
  const old=baseline.get(row.route), unit=row.route.split("/")[0];
  if (!old || !source[unit]) throw Error(row.route);
  const [group,principle,reused]=source[unit];
  const related=assets.filter(item=>row.topics.includes(item[1])||row.topics.includes(item[2]))
    .map(item=>item[0]+"年｜"+item[2]+"｜"+item[3]+"｜"+item[8]+(item[7]==="—"?"":"｜"+item[7])).join(" / ");
  const supplemental=["case-repair","compare-conditions","g6-study-conditions","review-six"].includes(unit);
  const changed=Boolean(row.example) || !supplemental && row.hints[0]?.text!==old.hints[0]?.text;
  const status=row.overflow||row.errors.length?"要確認":changed?"改善":"維持";
  const test=["390pxで開始表示",row.openHint?"開始時に利用可能なヒントを展開":"",
    row.example?"別例を開いて進めた":"", row.overflow?"横 "+row.overflow+"px":"",...row.errors].filter(Boolean).join("／");
  return [group,row.route,row.title,principle,reused,[row.solo?"自力":row.mode,row.cue||row.controlKinds.join("・"),row.prompt[0]].filter(Boolean).join("｜"),
    row.figureWidth||"図幅対象外",row.hints[0]?.text||"開始時に表示なし",row.example||"新しい別例なし",related||"対応表で同一ID未確認",status,test];
});
console.log([heading,...rows].map(row=>row.map(item=>String(item).replace(/[\r\n\t]/g," ").trim()).join("\t")).join("\n"));
