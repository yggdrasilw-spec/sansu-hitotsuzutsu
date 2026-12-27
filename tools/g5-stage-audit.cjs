"use strict";
const fs=require("node:fs");
const [beforeFile,afterFile,assetFile]=process.argv.slice(2);
if (!beforeFile || !afterFile || !assetFile) throw Error("Pass baseline JSONL, candidate JSONL and WORKED-EXAMPLE-ASSETS.tsv");
const lines=file=>fs.readFileSync(file,"utf8").replace(/^\uFEFF/,"").trimEnd().split(/\r?\n/);
const before=new Map(lines(beforeFile).map(line=>{const item=JSON.parse(line);return [item.route,item];}));
const after=lines(afterFile).map(line=>JSON.parse(line));
const assets=lines(assetFile).slice(1).map(line=>line.split("\t"));
const sources={
  "decimal-times":["01","基準の帯を1と決めてから、別の帯の端を割合の数直線に対応","既存の帯・割合の数直線"],
  "shape-angles":["02","別向きの図でも角の頂点と辺の開きを追い、図・式・記入欄を近接","角を並べる図、対角線の作図"],
  congruence:["03","方眼で頂点・辺を対応させ、同じ形と大きさを回転・折り返しで確かめる","合同教材の重ね合わせ"],
  "circle-perimeter":["04","辺と頂点、直径と一周を別々に見る。図形領域を広く取る","円を転がす・一周を測る図"],
  "unit-speed":["05","同じ広さ・同じ時間にそろえ、人数と道のりを1単位ずつ比較","密度のます、動く車、対応表"],
  "polygon-area":["06","等積変形の前後を同じ寸法で対比。底辺に直角な高さと移す部分を表示","底辺・高さ、切り移し、重ねる図"],
  "percentage-ratio":["07","共通の0と基準の1を帯で示す。比較量と割合に別の尺度を使う","割合の帯・数直線"],
  "number-representations":["08","等分した量と商の分数表示を隣に置き、分子・分母の意味を対応","等分と数直線"],
  "box-volume":["09","1 cm³の立方体、1列、1段、全体の順に数える","立方体と層のモデル"],
  "prisms-cylinders":["10","面が見える向きに回し、底面の形と位置から立体を分類","箱・角柱・円柱・展開図"],
  "number-groups":["11","組を作る操作、残り、数の分類、倍数・約数の欄を順に対応","まとまり、数カード"],
  average:["12","量が異なる容器を並べ、移してならす操作と合計一定を見せる","容器・記録表"],
  "part-graphs":["13","帯・円の始まりと終わりを読み、1区間の割合と全体を対応","帯・円・対応表"],
  "match-patterns":["14","実際に形を足し、共有する辺、表の増分、式をつなぐ","棒の連結と変化の表"],
  "simple-proportion":["15","二つの量を同時に変えて値の対応を観察。単に増える場合も区別","数量を動かす表とモデル"],
  "grade-five-checkup":["16","計算・場面・図を分けて独立に確認し、終了後に練習先を示す","まとめの復習導線"],
  "decimal-structure":["17","同じ列に位の値と入れる数字を置き、0の列を残す","位取り表"],
  "decimal-multiplication":["18","整数として計算する段階と、小数点を置き直す手順を分ける","筆算と位の移動"],
  "decimal-division":["19","わる数とわられる数を同じ倍率にし、余りだけ元の単位に戻す","位取り、筆算、倍の対応"],
  "fraction-add-subtract":["20","帯の1全体と端をそろえ、分割数が違っても同じ量を見比べる","等分の帯、通分した結果の帯"],
  "g5-compare-converted":["08・20補","同じ数の表し方をそろえた後に大小を比べる","既存の表現変換"],
  "g5-tile":["04・06補","同じ図形を回して辺と辺の接し方を確かめる","仮置きと回転"],
  "g5-choose-unit":["05補","比較の前に単位の組を決め、値を同じ単位にする","単位変換と比較"],
  "g5-ratio-two-bases":["07補","基準を入れ替えると同じ二つの量の割合が変わる","基準の選択と帯"],
  "g5-wari":["07補","1に対する位の大きさを割・分・厘と対応させる","歩合と帯"],
};
if(before.size!==160 || after.length!==160 || new Set(after.map(item=>item.route)).size!==160)
  throw Error("Expected 159 practice stages and one review route");
const columns=["区分","経路","段階の目的","抽出した紙面設計","利用した実装","開始状態と操作","初期図の幅CSSpx","第1ヒント","別例の操作終了時","対応する算数ステップ資産","判定","検証"];
const records=after.map(item=>{
  const unit=item.route.split("/")[0], previous=before.get(item.route);
  const [source,design,resource]=sources[unit];
  const linked=assets.filter(row=>item.topics.includes(row[1])||item.topics.includes(row[2]))
    .map(row=>row[0]+"年｜"+row[2]+"｜"+row[3]+"｜"+row[8]+(row[7]==="—"?"":"｜"+row[7])).join(" / ");
  const changed=item.example||item.hints[0]?.text!==previous.hints[0]?.text;
  const status=item.overflow||item.errors.length ? "要確認" : changed ? "改善" : "維持";
  const observations=[
    "幅390pxで開始表示",item.openHint?"利用可能ヒントを展開":"",
    item.example?"見本を開き進めて閉じた":"","",
    item.overflow?"横 "+item.overflow+"px":"",item.errors.join(" / ")
  ].filter(Boolean);
  const mode=item.solo ? "自力" : item.mode;
  return [source,item.route,item.title,design,resource,mode+"｜"+(item.cue||item.controlKinds.join("・")||item.actions.join("・")||item.prompt[0]||"開始ボタン"),item.figureWidth||"図幅対象外",
    item.hints[0]?.text||"開始時の表示なし",item.example||"新しい別例なし",linked||"対応表で同一ID未確認",status,observations.join("／")];
});
console.log([columns,...records].map(row=>row.map(item=>String(item).replace(/[\t\r\n]/g," ").trim()).join("\t")).join("\n"));
