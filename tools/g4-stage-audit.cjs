"use strict";
const fs = require("node:fs");
const [basisPath,afterPath,trialPath] = process.argv.slice(2);
if(!basisPath || !afterPath || !trialPath) throw Error("Pass baseline JSONL, candidate JSONL and WORKED-EXAMPLE-ASSETS.tsv");
const lines = file => fs.readFileSync(file,"utf8").replace(/^\uFEFF/,"").trimEnd().split(/\r?\n/);
const before = new Map(lines(basisPath).map(line=>{const row=JSON.parse(line);return [row.route,row];}));
const after = lines(afterPath).map(line=>JSON.parse(line));
const trial = lines(trialPath).slice(1).map(line=>line.split("\t"));
const curriculum={
  "parallel-shapes":["01","交点に直角の道具を当て、回した図形でも角の開きを見る。"],
  "area-measure":["02","大きく描いた図で比較し、同じ正方形で埋まる数へ移る。"],
  "solid-space":["03","面・辺・頂点を別々の場所として示し、箱と展開図の位置を対応させる。"],
  "division-column":["04","もとの数・人数・一人分の帯と、まとまり・筆算を対応させる。"],
  "angle-size":["05","辺の長さを変えて、共通の頂点と開きが示す量を比較する。"],
  rounding:["06","元の数を数直線に置き、両端と境目に分けて読む。"],
  multiples:["07","同じ左端に帯をそろえ、基準の帯がいくつ分入るか比較する。"],
  "calculation-rules":["08","場面の数量を式の部分と対応させ、括弧内・積などを順に見る。"],
  "change-patterns":["09","動かした図を横一列の表に写し、どの量がどれだけ変わるかを確認する。"],
  "large-numbers":["10","位の行、四桁のまとまり、数の読みを同じ位置でそろえる。"],
  "line-graph":["11","軸・単位・一目盛りを先に見て、表の値から点の場所を決める。"],
  "grade-four-review":["12","習った内容を独立に確認し、必要な技能の練習に戻る。"],
  "decimal-place":["13","数字を位の位置で読み、分割した小片と対応させる。"],
  "grade-four-decimal-add-sub":["14","小数点で縦に合わせ、手を進める列にだけ目印を置く。"],
  "decimal-multiply":["15","同じ小数の量を組ごとに集め、筆算の位や小数点の位置に結ぶ。"],
  "decimal-divide":["16","等しい人数分に小片を配り、残りと同じ位の商を追う。"],
  "fraction-meaning":["17","単位分数を数え、一つ分の帯を目印に仮分数・帯分数を表す。"],
  "fraction-add-sub":["18","同じ分母の小片を動かし、1への交換を帯で示す。"],
  "g4-tile":["01補","図を大きく取り、同じ形の辺を合わせて、重なりとすき間を確かめる。"],
  "soroban-g4":["10補","選ぶ位を明示し、玉を動かして桁の値と対応させる。"],
  "comma-place":["10補","左にカーソルを動かし、三桁ごとの区切りを可視化する。"],
  "g4-fraction-build":["17補","左右の等分した帯の全体をそろえ、端の位置を比較する。"],
  "concept-bridges":["08・09補","図を動かしながら記号と量を対応させ、数を入れて式を確かめる。"],
  "g4-build-general-rule":["08・09補","ふくろの個数と、各ふくろのカード・端数がどう式に入るかを分ける。"],
  "g4-combined-chart":["11補","系列の図形と左右の単位を対応させ、読む軸を先に選ぶ。"],
  "cross-classification":["11補","条件の札を行と列の交点へ動かし、二つの条件を同時に確かめる。"]
};
if (after.length!==218 || before.size!==218 || new Set(after.map(row=>row.route)).size!==218)
  throw Error("Expected 217 practice stages and one review route");
const fields=["区分","教材経路","段階の目的","紙面から抽出した設計","開始状態","最初の操作","導入文","ヒントの段階","図の横幅CSSpx","同IDの算数ステップ資産","差分","判定","検証"];
const rows=after.map(row=>{
  const unit=row.route.split("/")[0];
  const old=before.get(row.route);
  if(!old || !curriculum[unit]) throw Error(row.route);
  const [source,design]=curriculum[unit];
  const hint=(row.hints||[]).filter(item=>item.text).map((item,i)=>
    "H"+(i+1)+(item.visual?" 図":"")+" "+item.text).join(" / ");
  const assets=trial.filter(item=>row.topics.includes(item[2]) || row.topics.includes(item[1]))
    .map(item=>item[0]+"年｜"+item[2]+"｜"+item[3]+"｜"+item[8]+(item[7]==="—"?"":"｜"+item[7])).join(" / ");
  const changes=[];
  if(row.cue!==old.cue && unit==="g4-tile") changes.push("図と操作ボタンの番号を対応");
  if(JSON.stringify(row.guideCue)!==JSON.stringify(old.guideCue)) changes.push("最初に図と操作の対応を案内");
  if(JSON.stringify(row.hints)!==JSON.stringify(old.hints)) changes.push("ヒントと別例");
  if(row.route==="line-graph/1"||row.route==="line-graph/2") changes.push("見本の図をタップして目盛りを選ぶ");
  if(unit==="grade-four-review") changes.push("筆算・角度・面積の復習先を項目に対応");
  const concern=row.errors.length||row.overflow||row.guideTransition===false;
  const status=concern?"要確認":changes.length?"改善":"維持";
  const outcome=["390pxで開始",row.guideTransition?"実画面で見本から本問へ":"",
    row.openHint?"使えるヒントを展開":row.mode==="問題"?"開始時にヒント表示なし":"",
    row.errors.length?row.errors.join(" / "):"",row.overflow?"横 "+row.overflow+"px":""].filter(Boolean).join("／");
  return [source,row.route,row.title,design,row.mode,row.cue||row.actions.join("・")||"本文と操作欄を参照",
    [...(row.guideCue||[]),...row.prompt].join(" / "),hint||"開始時に展開できるヒントなし",
    row.figureWidth||"図幅の対象外",assets||"対応表で同一ID未確認",changes.join("／")||"観察範囲で既存の活動を維持",status,outcome];
});
const clean=item=>String(item).replace(/[\r\n\t]/g," ").trim();
console.log([fields,...rows].map(row=>row.map(clean).join("\t")).join("\n"));
