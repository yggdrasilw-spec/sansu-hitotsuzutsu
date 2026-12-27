"use strict";
const fs=require("node:fs");
const path=require("node:path");
const [baseline,current,trialFile]=process.argv.slice(2);
if(!baseline||!current||!trialFile)throw Error("Supply baseline JSONL, current JSONL and Trial's worked example asset table");
function lines(file){return fs.readFileSync(file,"utf8").replace(/^\uFEFF/,"").trimEnd().split(/\r?\n/);}
const before=new Map(lines(baseline).map(line=>{const item=JSON.parse(line);return [item.route,item];}));
const after=lines(current).map(line=>JSON.parse(line));
const registry=require("../db-links.js");
const covers=new Map(registry.exerciseSteps.map(([id,,...topics])=>[id,new Set(topics)]));
const tsv=lines(trialFile).slice(1).map(line=>line.split("\t"));
const source={
 triangle:["01","辺を一定の長さに保つ。角は辺の長さと切り分ける。"],
 circle:["02","中心、半径、直径を同じ図で追う。コンパスの針を固定する。"],
 "g3-motif":["01・02","線のつながりと、円や三角形を単位にした繰り返しを見る。"],
 weight:["03","比較する皿の高さ・針・目盛りの間を図の主役にする。"],
 "measure-length":["04","０と物の端を合わせる。途中からなら両端の差を取る。"],
 "g3-metric-compare":["03・04","量の種類を先に決め、同じ単位のまとまりだけを比べる。"],
 "time-calc":["05","時刻の点と時間の幅を分け、境目で数直線を分割する。"],
 multiply:["06","一つ分と組の数を絵で対応し、数式へ移す。"],
 "g3-group-products":["06","括弧で括る対象を指定し、同じ全体が保たれることを見る。"],
 written:["07","位の列と途中の書き込み場所を保ち、交換する量に注目する。"],
 "written-multiply":["08","位をそろえる、一の位を計算、次の位へ移る順を一手ずつ示す。"],
 division:["09","配る人数と一組分を分け、答えの単位まで式につなぐ。"],
 "division-remainder":["10","組に入った分と余りを分け、最後の一組に届くかを見る。"],
 "unknown-equation":["11","分かる量・未知量・全体を帯と式の同じ場所で指す。"],
 "g3-substitute":["11","式の箱に入れる値と、代入後の合計を分ける。"],
 "grade-three-operations":["大きい数・式の補助","変化の前後と、戻す操作に注目する。"],
 "large-division":["12","十や百の束を配る、または等分した長さを分数の一片へ変える。"],
 "large-number":["13","万の境目、空いた位の0、目盛りの区間を別々に観察する。"],
 "times-comparison":["14","もとにする帯を１とし、長さと倍率を別々に示す。"],
 "split-division":["12","束とばらを別々に配り、一人分で合わせる。"],
 "soroban-g3":["大きい数・位取りの補助","梁につく珠と軸の位を見て、珠の数と数値を区別する。"],
 "decimal-meaning":["17","十分の一を同じ幅で並べ、帯・数直線・小数の位を結ぶ。"],
 "decimal-add-sub":["18","小数点で位を合わせ、10個の交換または取り崩しを見せる。"],
 "fraction-three":["19","等分の幅と、選んだ片の個数を別々に示す。"],
 "bar-table":["15","分類名・行・棒の先・目盛りを対応させる。"],
 "review-three":["16","総合確認の場では前提の支援と自力の確認を分ける。"],
 "record-context":["15の補助","分類する観点が変わると、同じ記録でも載る行が変わる。"],
 "paired-bars":["15の補助","同じ目盛りで、二組の値を対応づける。"],
};
const clean=x=>String(x??"").replace(/[\t\r\n]+/g," ").trim()||"—";
if(after.length!==172||before.size!==172)throw Error("Expected 172 Grade 3 stages");
const header=["段階","原典区分または補助","目的","教育原理","初回に見える指示","操作手掛かり","最初のヒント","別例の有無","図の初期幅px","教材対応ID","算数ステップ側の見本","状態","確認範囲"];
console.log(header.join("\t"));
for(const item of after){
 const old=before.get(item.route),[unit]=item.route.split("/");
 if(!old||!source[unit]||!covers.has(item.route))throw Error(item.route);
 const validTrial=new Set(item.trial.filter(id=>covers.get(item.route).has(id)));
 const exact=tsv.filter(row=>row[5]===item.route&&validTrial.has(row[1]));
 const related=tsv.filter(row=>validTrial.has(row[1]));
 const assets=exact.length?exact:related;
 let status="維持";
 if(item.errors.length||!item.heading)status="要再点検";
 else if(item.example||item.cue!==old.cue||item.overflow!==old.overflow)status="変更";
 const verified=item.example?"初期表示・見本を開く・一手進む・戻る・ヒント確認":"初期表示・操作手掛かり・利用可能なヒント確認";
 console.log([
  item.route,...source[unit].slice(0,1),item.title,source[unit][1],item.instruction[0],item.cue,item.hintText,
  item.example?"初回別例を確認":item.model.join("、"),item.figureWidth,[...validTrial].join(","),
  assets.map(row=>row[1]+" / "+row[2]+" / "+row[8]).join("；"),status,verified,
 ].map(clean).join("\t"));
}
