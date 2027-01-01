"use strict";

const GradeFiveWorkedExamples = (() => {
  const equation = text => '<p class="written-equation">'+text+'</p>';
  const measure = (kind, values, state={}) => () => GradeFiveMeasure.draw({kind,...values},state,2);
  const ratio = (kind, values, state={}) => () => GradeFiveRatio.draw({kind,...values},state,2);
  const fraction = (n,d,factor=1) => GradeFiveDivisionFraction.draw({kind:"frac-split",n,d},{factor},2);
  const average = (kind, values, state={}) => () => GradeFiveNumberGroup.draw({kind,values},state,2);

  function roleExample(kind) {
    const base={base:60,part:42,trace:true};
    const given=ratio("tapes",base,{base:true});
    if (kind==="scale") {
      const model={base:60,part:24,p:40,ticks:[0,.1,.2,.3,.4,.5,.6,.7,.8,.9,1,1.25,1.5]};
      return [[ratio("ratio-line",model),"60 cmの 右はしを 1倍と し、0から 1までを 10区切りに する。"],
        [ratio("ratio-line",model,{pick:.4}),"0.1倍ずつ 4区切り 伸ばすと 0.4倍。60 cmの うち 24 cm。"]];
    }
    if (kind==="ratio-line") {
      const sample={base:30,part:45,p:150,ticks:[0,.5,1,1.5],direct:true};
      return [[ratio("ratio-line",sample),"30 cmの 右はしは 1＝100%。45 cmの 帯は その先まで のびている。"],
        [ratio("ratio-line",sample,{pick:1.5}),"右はしの 真下は 1.5。1に 半分を 足した 長さは 150%。"]];
    }
    if (kind==="rate") {
      const q={base:24,part:30};
      return [[ratio("reference-tapes",q),"青の 24 cmが もと。まず 青の テープを えらぶ。"],
        [ratio("reference-tapes",q,{reference:"blue"}),"青の 右はしが 1＝100%。緑は 青より 長い。30 ÷ 24 ＝ 1.25、つまり 125%。"]];
    }
    if (kind==="percent-convert") return [
      [ratio("percent-grid",{sheets:2}),"まず 1枚の 100ますを 1と 見る。1ますは 0.01（1%）。"],
      [ratio("percent-grid",{sheets:2},{cells:132}),"別の 例の 1.32は、1枚ぜんぶと 32ます。100%と 32%を 合わせて 132%。"],
    ];
    if (kind==="ratio-base") return [
      [ratio("roles",{older:32,newer:40}),"前回の 32本と 今回の 40本。「前回の 何倍」かを 聞いている。"],
      [equation("前回 32本 → 1　／　今回 40本 → くらべる量"),"文で 指定された 前回を 1と する。多い方が いつも 1に なるわけではない。"],
    ];
    if (kind==="original") return [
      [ratio("tapes",{...base,p:70,unknown:"original"},{base:true,split:true}),"42 cmは もとの 70%。短い方は 0.7の 位置、もとは 1の 位置に なる。"],
      [given,"42 ÷ 0.7 ＝ 60 cm。もとの 帯に もどすと 長くなる。"],
    ];
    if (kind==="compared") {
      const sample={base:180,sheets:1};
      return [
        [ratio("percent-portion",sample),"180 cmが 100%。もとの 長さを 100等分する。"],
        [ratio("percent-portion",sample,{split:true,cells:1}),"1ますは 1%。長さは 180 ÷ 100 ＝ 1.8 cm。"],
        [ratio("percent-portion",sample,{split:true,cells:35}),"35%は 1%の 35こ分。1.8 × 35 ＝ 63 cm。180 × 0.35 と 同じ。"],
      ];
    }
    if (kind==="product") return [
      [ratio("tapes",{...base,unknown:"compared"},{base:true}),"60 cmを 1に する。求めるのは その 70%（0.7倍）の 長さ。"],
      [given,"60 × 0.7 ＝ 42 cm。70%は 100%より 小さいので、できた 帯は 短い。"],
    ];
    if (kind==="remaining") return [
      [ratio("remaining-tape",{base:60,removed:70}),"60 cmを 100%と見る。しまの 部分が 切る 70%。"],
      [ratio("remaining-tape",{base:60,removed:70},{removed:true}),"左を はずす。100% − 70% ＝ 30%。残りは 60 × 0.3 ＝ 18 cm。"],
    ];
    return [
      [ratio("tapes",base),"2本の 帯の 左はしを 0に そろえる。「60 cmの 何倍」の 60 cmが もと。"],
      [given,"42 ÷ 60 ＝ 0.7。60 cmの 右はしが 1＝100%、その 手前の 42 cmは 0.7＝70%。"],
    ];
  }

  function unitExample(kind) {
    if (kind==="densityTrace" || kind==="density") return [
      [measure("density",{first:{label:"A",area:2,people:6},second:{label:"B",area:4,people:8}}),"Aは 2 m²に 6人、Bは 4 m²に 8人。同じ 大きさの ますに 分けて 見る。"],
      [measure("density",{first:{label:"A",area:1,people:3},second:{label:"B",area:1,people:2}}),"1 m²ずつを 取り出すと、Aは 3人、Bは 2人。全体では 人数が 少ない Aの 方が こんでいる。"],
    ];
    if (kind==="perArea") return [
      [measure("unit-tape",{count:5,total:15,division:"m²",quantity:"人"},{split:true}),"15人を 5つの 1 m²に 同じ 人数ずつ 分ける。"],
      [measure("unit-tape",{count:5,total:15,division:"m²",quantity:"人"},{split:true,unit:true}),"1ますを 取り出す。15 ÷ 5 ＝ 3人/m²。"],
    ];
    if (kind==="perPerson") return [
      [measure("density",{perPerson:true,first:{people:5}}),"20 m²の 広さを 5人で 使う。帯を 5人分に 分ける。"],
      [equation("20 m² ÷ 5人 ＝ 4 m²/人"),"人を 1人に そろえるので、広さを 人数で わる。"],
    ];
    if (kind==="motion") return [
      [measure("motion",{seconds:4,rate:5,other:6},{time:1}),"同じ 1秒の とき、Aは 5 m、Bは 6 mまで 進む。"],
      [measure("motion",{seconds:4,rate:5,other:6},{time:4}),"時刻を 同じ 4秒に そろえる。24 mの Bは 20 mの Aより 先に いる。"],
    ];
    if (kind==="speed") {
      const sample={count:5,total:30,division:"秒",quantity:"m"};
      return [[measure("unit-tape",sample,{split:true}),"30 mを 5つの 1秒分に 分ける。"],
        [measure("unit-tape",sample,{split:true,unit:true}),"1秒分を 取り出す。30 ÷ 5 ＝ 6 m/秒。"]];
    }
    if (kind==="time") {
      const sample={distance:240,speed:80,duration:3};
      return [[measure("minute-tape",sample,{minutes:1}),"240 mに 1分ぶんの 80 mを 左から 置く。"],
        [measure("minute-tape",sample,{minutes:3}),"80 mの 帯が 3本で ぴったり。240 ÷ 80 ＝ 3分。"]];
    }
    if (kind==="convert") return [
      [measure("speed-conversion",{rate:2}),"1秒に 2 m進む ものを、1分あたりに そろえよう。"],
      [measure("speed-conversion",{rate:2},{timeScale:true}),"1分は 60秒。2 mを 60秒ぶん 集める。2 × 60 ＝ 120 m/分。"],
    ];
    if (kind==="distance") {
      const sample={speed:65,duration:6};
      return [
        [measure("distance-tape",sample,{minutes:1}),"分速65 m。1分に 進む 65 mを 帯1本に する。"],
        [measure("distance-tape",sample,{minutes:6}),"6分なら 同じ 帯を 6本 ならべる。65 × 6 ＝ 390 m。"],
      ];
    }
  }

  function areaExample(kind) {
    const sizes={b:15,h:6,short:7,rotation:25,outside:true,answer:1,trace:false};
    const fig=(type,state)=>measure(type,sizes,state);
    if (kind==="height") return [
      [fig("height",{}),"太い 底辺を のばし、頂点から 直角に 下ろせる 線を さがす。"],
      [fig("height",{pick:1}),"紙を 回しても、底辺と 直角の 線が 高さ。斜めの 辺の 長さは 使わない。"],
    ];
    if (kind==="cut" || kind==="para") return [
      [fig("cut",{cut:true}),"底辺15 cm、高さ6 cm。色が ついた 右端の 三角形だけを 切る。"],
      [fig("cut",{cut:true,complete:true}),"同じ 三角形を 左へ うつす。長方形は 15 × 6 ＝ 90 cm²。切る 前と 広さは 同じ。"],
    ];
    if (kind==="double" || kind==="triArea") return [
      [fig("double",{}),"底辺15 cm、高さ6 cmの 三角形を もう 1枚 用意する。"],
      [fig("double",{complete:true}),"2枚で 同じ 底辺と 高さの 平行四辺形。1枚分は 15 × 6 ÷ 2 ＝ 45 cm²。"],
    ];
    const formula={
      trapArea:["上底7 cmと 下底15 cmは 平行。点線の 高さは6 cm。","同じ 台形 2枚分の 底辺は 7 ＋ 15。1枚は (7 ＋ 15) × 6 ÷ 2 ＝ 66 cm²。"],
      kiteArea:["15 cmと 6 cmの 対角線で、ひし形を 4つの 三角形に 分ける。","対角線を 辺に した 長方形の 半分。15 × 6 ÷ 2 ＝ 45 cm²。"],
      composite:["外わくを 点線で 補う。外は 15 cm × 8 cm、ない 部分は 7 cm × 2 cm。","ない 部分だけ ひく。15 × 8 − 7 × 2 ＝ 106 cm²。"],
      sameBase:["2つの 三角形は 底辺15 cm。高さが 6 cmと 12 cmで ちがう。","底辺が 同じなので、高さが 2倍なら 面積も 2倍。45 cm²と 90 cm²。"],
    }[kind];
    if (formula) return [[fig(kind,{}),formula[0]],[fig(kind,{complete:true}),formula[1]]];
  }

  function averageExample(kind) {
    if (kind==="average-missing") return [
      [average("records",[0,null,18]),"0 cmは 測った 記録。未測定の 欄には 数を 入れない。"],
      [equation("(0 ＋ 18) ÷ 2 ＝ 9 cm"),"測った 2回で わる。0の 記録も 1回に 数える。"],
    ];
    if (kind==="average-compare") return [
      [()=>GradeFiveNumberGroup.draw({kind:"average-compare",a:[10,18],b:[9,12,15]}, {}, 2),"Aは 2回、Bは 3回。合計だけでは くらべられない。"],
      [equation("A：28 ÷ 2 ＝ 14 cm　／　B：36 ÷ 3 ＝ 12 cm"),"どちらも 1回分に ならすと、Aの 平均が 大きい。"],
    ];
    if (kind==="average-fraction") return [
      [average("records",[12,15]),"12 cmと 15 cmの 合計は 27 cm。2回分を 同じ 長さに ならす。"],
      [equation("27 ÷ 2 ＝ 13.5 cm"),"合計が 奇数なら、2回で 分けた 平均は 小数に なる。"],
    ];
    if (kind==="average-inverse") return [
      [average("balance",[8,8,8]),"3回の 平均が 8なら、3つを 8ずつに ならした 量と 同じ。"],
      [equation("8 × 3 ＝ 24"),"ならした 1回分に 3回を かけ、合計に もどす。"],
    ];
    return [
      [average("balance",[5,13,9],{donor:1}),"13この 容器から、5この 容器へ 4こ 移す。どれも 9こに なる。"],
      [average("balance",[5,13,9],{values:[9,9,9]}),"合わせた 27こは 変わらない。27 ÷ 3 ＝ 9。ならした 1つ分が 平均。"],
    ];
  }

  function fractionExample(kind) {
    if (kind==="frac-split" || kind==="frac-reduce") {
      const n=3,d=7,f=2;
      const before=[()=>fraction(n,d),"同じ 幅の 帯。1を 7等分した うちの 3つ分。"];
      const after=[()=>fraction(n,d,f),"区切りを 2つずつに すると 6/14。区切りは 増えても、ぬった 長さは 同じ。"];
      return kind==="frac-split"?[before,after]:[after,[before[0],"となり合う 小片 2つを 一つに まとめる。6/14は 3/7。"]];
    }
    const subtract=kind==="frac-sub";
    const n=subtract?4:1;
    const result=kind==="frac-mixed"?17:subtract?3:7;
    const finished=()=> (kind==="frac-common" ? "" : GradeFiveDivisionFraction.draw({kind:"frac-result",n:result,d:10},{},2))+
      equation(kind==="frac-common"?"5と 2の 最小公倍数は 10":subtract?"8/10 − 5/10 ＝ 3/10":kind==="frac-mixed"?"1 と 1/5 ＋ 1/2 ＝ 17/10":"2/10 ＋ 5/10 ＝ 7/10");
    return [
      [()=>fraction(n,5,2)+fraction(1,2,5),"どちらも 1全体の 幅を そろえる。五分の一を 2つずつ、二分の一を 5つずつに 分ける。"],
      [finished,
        kind==="frac-mixed"?"1は 10/10に して、色の 部分と 合計する。":"同じ 幅の 1/10に そろうので、小片の 個数で 計算できる。"],
    ];
  }

  function decimalDivisionExample(kind) {
    if (kind==="div-scale" || kind==="div-equivalent") {
      const model={kind:"div-scale",a:"0.24",b:"0.06",shift:2};
      const board=(a,b)=>()=>GradeFiveDivisionFraction.draw(model,{a,b},0);
      return [
        [board(0,0),"別の例 0.24 ÷ 0.06。6が あるのは 百分の一の 位。"],
        [board(1,1),"二つを 10倍。2.4 ÷ 0.6。わる数は まだ 小数なので、もう 一つ。"],
        [board(2,2),"もう 一度 10倍すると 24 ÷ 6。二つとも 100倍。どちらの 式も 4つ分。"],
      ];
    }
    if (kind==="div-compare") {
      const diagram=b=>()=>GradeFiveDivisionFraction.draw({kind,a:"4",b,example:true},1);
      return [
        [diagram("0.5"),"別の例 4 ÷ 0.5。半分ずつだと 8つ。1ずつ 分けた 4つより 多い。"],
        [diagram("2"),"4 ÷ 2。2ずつだと 2つ。1ずつ 分けた 4つより 少ない。"],
        [diagram("1"),"4 ÷ 1。1ずつだと 4つ。はじめの 4と 同じ 数。"],
      ];
    }

    if (kind==="div-trial") {
      const model={kind,divisor:16,amount:84,shift:1};
      const attempt=(tried)=>()=>GradeFiveDivisionFraction.draw(model,{tried},2);
      return [
        [attempt(6),"別の例 8.4 ÷ 1.6。6を 試すと 96。84より 大きいので、商を 小さく する。"],
        [attempt(4),"4を 試すと、引いた 残りは 20。16を もう1回 引けるので、商を 大きく する。"],
        [attempt(5),"5なら、引いた 残りは 4。16より 小さいので、商は 5。"],
      ];
    }
    if (kind==="div-remainder") {
      const model={kind,a:"2.72",b:"0.65",q:4,shift:2,scaledR:12};
      const restore=(back)=>()=>GradeFiveDivisionFraction.draw(model,{back},0);
      return [
        [restore(0),"別の例 2.72 mを 0.65 mずつ 切る。272 cm ÷ 65 cmで、4本と 12 cm。"],
        [restore(1),"10 cmを 1 dmと 数えると、12 cmは 1.2 dm。同じ 長さだよ。"],
        [restore(2),"10 dmを 1 mと 数えると、1.2 dmは 0.12 m。4本は そのまま。"],
      ];
    }
    const positioning=kind==="div-zero";
    const transformed=positioning?"30.15":"19.2";
    const divisor=positioning?3:4;
    const steps=GradeFiveDivisionFractionData.trace(transformed,divisor);
    const model={kind,transformed,divisor,shift:1,steps};
    const notebook=(step)=>()=>GradeFiveDivisionFraction.draw(model,{step,point:true},2);
    if (positioning) return [
      [notebook(0),"別の例 3.015 ÷ 0.3。両方を10倍したら、30.15の小数点の真上に点を置く。"],
      [notebook(2),"最初の3から3を引くと0。次の0をおろしても3は入らないので、一の位に0を書く。"],
      [notebook(steps.length),"十分の一の位も0。0を書いたまま次の位へ進むと、商は10.05。"],
    ];
    return [
      [notebook(0),"別の例 1.92 ÷ 0.4。両方を10倍。19には4が4回入るので、最初の□に4を書く。"],
      [notebook(1),"19から16を引くと3。次の2をおろして、今度は32に4が何回入るか考える。"],
      [notebook(steps.length),"32には4が8回入る。小数点をそろえると、商は4.8。"],
    ];
  }
  function frames(unit,item) {
    if (unit==="decimal-division" && (GradeFiveDivisionFraction.digitControl(item)||item.control==="div-remainder"||["div-scale","div-equivalent","div-compare"].includes(item.kind))) return decimalDivisionExample(item.kind);
    if (unit==="percentage-ratio" || unit==="decimal-times") return roleExample(item.kind);
    if (unit==="unit-speed") return unitExample(item.kind);
    if (unit==="polygon-area") return areaExample(item.kind);
    if (unit==="average") return averageExample(item.kind);
    if (unit==="fraction-add-subtract" && item.kind.startsWith("frac-")) return fractionExample(item.kind);
  }

  function attach(anchor,unit,item,onOpen) {
    const slides=frames(unit,item);
    if (!slides) return;
    SansuG3Examples.attach(anchor,slides,onOpen);
    const example=anchor.nextElementSibling;
    example.classList.add("g5-worked-example");
    example.querySelector("summary").textContent="別の 例で、最初の 動きを 見る";
  }

  const cues = {
    base:"「何の 何倍」と ある 部分の 手前を 読む。その テープの 右はしを 1に する。",
    scale:"もとの 帯の 0から 1倍までを 10区切りと 見る。1回 のばすと 1区切り。",
    product:"聞かれた 長さの 帯を 見る。もとの 帯が 1、何倍かは 区切りの 数。",
    factor:"くらべる テープの 右はしを 見る。もとの テープを 1に した とき、どの 位置？",
    original:"分かっている 帯の 長さと 倍を 対応させる。求めるのは 1倍の ところ。",
    tri:"三つの 角の 頂点を 一か所に よせ、辺の 向きを そろえる。□の 部分だけ 残す。",
    shape:"図の 中で、示された 角と □を 指で 指す。向かい合うか、となり合うかを 見る。",
    quad:"四角形の 向かいの 頂点を 結ぶ。2つの 三角形の 角を すべて 合わせると 外側の 4つの 角。",
    split:"Aの すぐ となりの 2点は 辺で つながっている。そこを とばし、ほかの 頂点へ 結ぶ。",
    sum:"三角形ごとに 180°。線の 本数とは 別に、分かれた 三角形の 数を 数える。",
    regular:"まず 全部の 角の 和を 出す。どの 角も 同じなので、頂点の 数で 分ける。",
    rotation:"一つの 頂点を 回して、相手の 対応する 頂点に 重ねる。辺が どちらへ 向くかも 見る。",
    reflection:"折る 線から 頂点までの 垂直な 距離を 見る。反対側に 同じ 距離の 点を さがす。",
    edge:"一方の 辺の 両はしを 指し、相手の 図で 重なる 2点を 同じ 順に たどる。",
    diameter:"円の 中心を 通り、ふちから 反対の ふちまで 届く 長さを 見る。",
    orbit:"中心から 同じ 距離の まま、一周する。半径と 一周の 長さを 別々に 見る。",
    roll:"円に つけた 印の 出発点を そろえ、印が 地面に もう一度 触れるまで 進む。",
    piRead:"円周と 直径を 記録の 同じ 行で 指す。直径を 1と した ときの 円周の 倍を 見る。",
    density:"AとBの 1 m²の ますを 一つずつ 指す。人数の 合計でなく、同じ 広さで 比べる。",
    perArea:"人数を 広さの 数だけに 分け、1 m²の ます 一つに 入る 数を 見る。",
    perPerson:"広さ全体を 人数分の 同じ 区切りに する。欲しいのは 1人分の 区切り。",
    speed:"表の 時間と 道のりを いっしょに たどる。時間が 1に なる ときの 道のりを 見る。",
    height:"底辺を 指し、その 辺か 延長に 直角に 当たる 線を 見る。",
    cut:"端の 三角形を 形の まま 切る。反対側の へこみへ 動かし、ふちを そろえる。",
    double:"2枚目を 半回転し、同じ 長さの 辺を 合わせる。元の 1枚は できた 図の どこ？",
    para:"移した あとの 長方形の 横と たてを、元の 底辺と 高さに 対応させる。",
    triArea:"同じ 三角形 2枚を 合わせる。できた 図の 面積と、ほしい 1枚の 面積を 分けて 見る。",
    trapArea:"平行な 2辺を 指す。高さは、その 2辺の 間の 直角な 距離。",
    kiteArea:"頂点どうしを 結ぶ 2本の 対角線を 見る。外側の 長方形の たて・横と 合わせる。",
    composite:"点線の 外わくを 指で 一周し、欠けた 長方形の 部分だけを 見つける。",
    "ratio-line":"上の 帯の 右はしから 下へ たどり、割合の 数直線の 位置を 読む。",
    rate:"文で「もと」と する 長さに 印を つける。くらべる 量を、その 長さで わる。",
    remaining:"全体を 100%に そろえ、切った 部分と 残った 部分を 分けて 指す。",
    "percent-convert":"割合の 1と 100%を 同じ 目盛りに 置いて、両方の 書き方を つなぐ。",
    "fraction-trace":"0の 目盛りから、線と 線の 間を 一つずつ 進む。",
    "fraction-line":"0から 1までの 区切りが 分母。0から いくつ 分 進むかが 分子。",
    "division-fraction":"最初の 全部の 量を 上に、何人で 分けるかを 下に 書く。",
    "frac-split":"上の 帯の 色の はしは 動かさない。上の 1区切りを 下の 小さい 区切り いくつに するか 見る。",
    "frac-common":"2つの 分母の 倍数を 小さい 順に たどり、最初に 重なる 数を さがす。",
    "frac-add":"2本の 帯の 1全体を そろえる。両方を 同じ 幅の 小片に してから 色の 小片を 足す。",
    "frac-sub":"1全体を そろえ、同じ 幅の 小片に する。初めの 帯から、取る 方の 小片を へらす。",
    "frac-mixed":"整数 1を、通分した 分母ぶんの 小片に 置きかえる。ばらの 小片と 同じ 幅で 数える。",
    "frac-reduce":"色の 長さは そのまま。色の 部分と 全部で、同じ 個数の 小片を まとめられるか 見る。",
    balance:"いちばん 多い 容器と いちばん 少ない 容器を 指し、1こ 動かす。合計が 変わるか 見る。",
    "average-total":"記録の 数を 一つずつ たし、まず 全体で いくつかを 出す。",
    "average-number":"すべての 記録を たし、実際に 測った 回数で 同じ 量ずつ 分ける。",
    "average-fraction":"二つの 量を 合わせ、同じ 長さに ならす。ちょうど 半分に すると 小数に なることも ある。",
    "average-missing":"未測定の 欄は とばす。0と 書いてある 測定は、1回として 数える。",
    "average-compare":"AとBで 記録した 回数を 別に 数え、どちらも 1回分に ならして 比べる。",
    "average-inverse":"平均と 同じ 量を、記録した 回数ぶん 並べると 合計に もどる。",
    "unit-cubes":"1辺1 cmの 立方体を 一つずつ 置く。見える 面の 数でなく、積んだ 立方体を 数える。",
    "layer-grid":"一段だけを 上から 見て、横の 個数と 列の 数を 数える。",
    stack:"一段に 入る 個数を 固定し、同じ 一段が 高さに いくつ 積めるか 見る。",
    "volume-capacity":"箱の 外でなく 中の 底と 高さを 見る。水を 何 cm³入れられるか 考える。",
    "base-faces":"立体を 回し、向かい合って 平行で 同じ 形の 2面を さがす。",
    "fold-net":"つながる 辺に 沿って 折る。折り終わった ときに つながる 辺を 見比べる。",
    "cylinder-width":"円柱の まわりを 開くと、長方形の 横が 円の ふち 一周分に なる。",
    pair:"物を 2こずつ 組に して、最後に 1こ 残るかを 見る。",
    groups:"一組の 大きさを 変えず、何組 つくれるかを 数える。",
    "common-mark":"二つの 列に 同じ 数が あるか、左から 小さい 順に たどる。",
    "chart-read":"凡例と 同じ 模様を さがす。始まりと 終わりの 目盛りを 読み、終わりから 始まりを ひく。",
    "chart-compare":"二つの グラフで 調べる 部分を 指し、全体が 何件かも たしかめる。",
    "chart-build":"帯は 左端、円は 真上が 0%。表の 順に、前の 区切りまでの 割合へ 次の 割合を 足す。",
    "stick-build":"次の 形が となりと 共用する 辺に 印を つける。新しく 足す 棒だけ 数える。",
    "stick-rule":"最初の 形に 使った 本数と、次から 1つ 増える ごとに 足す 本数を 分ける。",
    "prop-table":"表の 同じ 列の 二つの 量を 見る。片方を 何倍に したら、もう一方は どう 変わる？",
    "prop-rule":"一組の 二つの 数から、1つ分の 量を 出す。別の 列でも 同じ 1つ分か 確かめる。",
    "decimal-build":"位の 表で 小数点の 左と 右を 分け、指定の 位に 一つずつ 入れる。",
    "decimal-move":"数を 位置で 読み、10倍なら 数字が 一つ 左の 位に 動くことを 見る。",
    "decimal-scale":"位の 表で 同じ 数字を 追う。10倍ごとに 左に 一つ、10分の1ごとに 右に 一つ。",
    "mul-integerize":"二つの 小数の 位を 見る。整数に する ために 動かした 位の 数を 記録する。",
    "mul-restore":"整数に した ときに 動かした 位の 数を 足す。積を 合計の 位だけ 元へ もどす。",
    "mul-partial":"下の 数の いま 計算する 位を 一つ えらぶ。部分積を書く 位を 合わせる。",
    "div-scale":"わる数が 整数に なるまで、小数の 二つの 数に 同じ 10倍を かける。",
    "div-column":"いま 見る 数を 指す。わる数が 何回 入るか 決め、引いた 残りを 次の 位へ つなぐ。",
    "div-remainder":"整数に する ときの 倍を 見る。商を 変えず、あまりだけを 元の 位へ もどす。",
  };

  function cueFor(item) { return Object.hasOwn(cues,item.kind) ? cues[item.kind] : ""; }


  return {attach,cueFor};
})();
