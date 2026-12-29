"use strict";

const GradeSixWorkedExamples = (() => {
  const equation = text => '<p class="fo-equation">'+text+'</p>';
  const caption = (image,text) => '<figure class="geo-figure">'+image+'<figcaption>'+text+'</figcaption></figure>';

  function fractionScale(q,tape) {
    const width=Math.max(1,q.c/q.d);
    const label=q.divides?"割る数":"かける数";
    return '<div class="fo-compare-scale" role="group" aria-label="右の 数と 1の 帯">'+
      caption(tape(q.d,1/width),"基準の 1")+
      caption(tape(q.c,(q.c/q.d)/width,q.c),label+" "+q.textB)+'</div>';
  }

  function fraction(q,key,area,tape) {
    if (key==="compare") {
      const divide=q.divides;
      const sample={c:1,d:2,textB:"1/2",divides:divide};
      const first=()=>equation("3/4 "+(divide?"÷":"×")+" 1/2")+fractionScale(sample,tape);
      return divide ? [
        [first,"右の 1/2は、基準の 1より 小さい。商を 求める前に、一組の 長さを 見よう。"],
        [()=>caption(tape(3,3/4,3,2),"元の 3/4に 入る 1/2の 組")+equation("3/4 ÷ 1/2 ＝ 1と1/2"),
          "2目盛りで 1組。3目盛りには 1組と 半組が 入る。商の 1と1/2は 元の 3/4より 大きい。"],
      ] : [
        [first,"右の 1/2は、基準の 1より 小さい。積を 求める前に、取る 割合を 見よう。"],
        [()=>caption(tape(6,3/4,3),"元の 3/4の 半分だけを ぬる")+equation("3/4 × 1/2 ＝ 3/8"),
          "元の 帯は 6目盛り。その 半分は 3目盛り。積の 3/8は 元の 3/4より 小さい。"],
      ];
    }
    if (!q.divides) {
      const sample={b:13,d:5};
      return [[()=>area(sample,3,0),"横を13等分し、3列を ぬる。まだ 縦の 行は えらばない。"],
        [()=>area(sample,3,4)+equation("3/13 × 4/5 ＝ 12/65"),"縦を5等分して4行を えらぶ。両方の 印が 重なるのは、65ますの うち12ます。"]];
    }
    if (key==="share") return [
      [()=>caption(tape(1,5/9,1),"5/9 の 帯"),"5/9の 帯そのものを 4等分する。全体の 1を 4等分するのではない。"],
      [()=>caption(tape(4,5/9,4,1),"4つの うち、1つ分を 取る"),"一つ分は 5/9 ÷ 4 ＝ 5/36。4つ 集めると 元の 帯に もどる。"],
    ];
    if (key==="unit" || key==="groups") return [
      [()=>caption(tape(8,8/13,8),"元の帯 8/13")+caption(tape(2,2/13,2),"一組 2/13"),"二つの 帯を 同じ 1/13の 目盛りで 読む。一組は 2目盛り。"],
      [()=>caption(tape(8,8/13,8,2),"2目盛りずつ 並べた 4組"),"一組ずつ つなぎ、元の 帯の 右端まで 進む。8/13 ÷ 2/13 ＝ 4。"],
    ];
    return [
      [equation("5/8 ÷ 3/10"),"÷の 右に ある 3/10が 割る 数。これを 逆数に する。"],
      [equation("5/8 × 10/3 ＝ 25/12"),"最初の 5/8は そのまま。割る 数の 上下だけ 入れかえて かける。"],
    ];
  }

  const exampleContext = (values={},extra={}) => ({
    done:[],pick:"",phaseIndex:0,pointIndex:0,statsPiles:[],statsFrom:null,caseRows:[],caseDraft:[],
    button:(_id,text)=>'<span>'+text+'</span>',pointButton:()=>"",
    value:(key,otherwise=0)=>values[key]??otherwise,...extra,
  });
  const draw=(visuals,q,key,values={},extra={})=>()=>visuals.picture(q,key,exampleContext(values,extra));

  function circle(key,sectors,disc) {
    if (["slice","move","base","height"].includes(key)) return [
      [()=>sectors(12,0),"円を 12枚の 同じ 扇形に 分ける。向きを 変えても、扇形の 広さは 変わらない。"],
      [()=>sectors(12,12),"上向きと 下向きを 交互に 並べる。縦は 半径、横は 円周の 半分に 近づく。"],
    ];
    if (key==="subtract") return [
      [()=>disc({r:14,inner:6}),"外の 円の 半径と、白い 穴の 半径を 中心から 測る。"],
      [equation("(14 × 14 − 6 × 6) × 3.14 ＝ 502.4 cm²"),"外の 面積から、白い 円の 面積だけを 引く。二つの 半径の 差を 二乗するわけではない。"],
    ];
    if (key==="factor") return [
      [()=>disc({r:3}),"半径を 3倍に すると、並べた 図の 縦も 横も 3倍。"],
      [equation("3 × 3 ＝ 9倍"),"縦・横の 二方向の 倍を かけると、広さの 倍に なる。"],
    ];
    const sample=key==="radius"?{r:14,diameter:28}:key==="portion"?{r:14,den:4}:{r:14};
    return [[()=>disc(sample,key==="fill"?0:null),key==="radius"?"中心を 通って ふちから ふちまでが 直径28 cm。面積に 使うのは、中心から ふちまでの 半径。":"中心から ふちまでの 半径14 cmに 注目する。円周の 長さとは 別。"],
      [()=>disc(key==="radius"?{r:sample.r}:sample,key==="fill"?4:null)+equation(sample.den?"14 × 14 × 3.14 ÷ 4 ＝ 153.86 cm²":"14 × 14 × 3.14 ＝ 615.44 cm²"),
        sample.den?"円全体の 面積から、四つに 分けた 一つ分を 取る。":"面積は 半径を 二方向に かけてから、3.14を かける。"]];
  }

  function ratios(key) {
    const sample={mode:"ratio",a:3,b:8,groups:2,labels:["白い石","青い石"],phases:["bundles","ratioWrite"]};
    const example=(q,k,value=0)=>draw(GradeSixVolumeRatioVisuals,q,k,{bundles:value});
    if (key==="ratioWrite") {
      const q={...sample,phases:["ratioWrite"]};
      const reversed={...q,reverse:true};
      return {frames:[[example(q,key),"白、青の 順なら、上にある白3こを 前に書く。3:8。"],
        [example(reversed,key),"青、白の 順と 言いかえると、先に読む列も 入れかわる。8:3。"]],
        seen:[GradeSixVolumeRatioData.ratioIdentity(q),GradeSixVolumeRatioData.ratioIdentity(reversed)]};
    }
    if (key==="partsTotal") {
      const q={...sample,total:44,phases:["partsTotal","onePart","leftShare"]};
      return {frames:[[()=>GradeSixVolumeRatioVisuals.partitionExample(q,null),"白3こ分と青8こ分を合わせて11こ分。全体44こを11等分する。"],
        [()=>GradeSixVolumeRatioVisuals.partitionExample(q,3)+equation("44 ÷ 11 ＝ 4　／　白 4 × 3 ＝ 12こ"),"左から3ます目を押して境目を置く。白は3ます分。"]],seen:[GradeSixVolumeRatioData.ratioIdentity(q)]};
    }
    if (key==="simpleRatio") {
      const q={...sample,a:6,b:14,phases:["simpleRatio"]};
      return {frames:[[example({...q,phases:["ratioWrite"]},"ratioWrite"),"上6こ、下14こ。上下を 同じ 2こずつの 組に する。"],
        [example({...q,a:3,b:7,phases:["ratioWrite"]},"ratioWrite"),"上は 3組、下は 7組。両方を 2で わると 3:7。"]],seen:[GradeSixVolumeRatioData.ratioIdentity(q)]};
    }
    if (key==="pairedAmount") {
      const q={...sample,given:"left",amount:15,phases:[key]};
      return {frames:[[example(q,key),"白は 3こ分から 15こへ。白が 何倍に なったかを 先に 出す。"],
        [equation("15 ÷ 3 ＝ 5　／　8 × 5 ＝ 40こ"),"青も 同じ 5倍に なる。青は 40こ。"]],seen:[GradeSixVolumeRatioData.ratioIdentity(q)]};
    }
    if (key==="ratioValue") {
      const q={...sample,phases:[key]};
      return {frames:[[draw(GradeSixVolumeRatioVisuals,q,key),"白3こが 前、青8こが 後。左はしを そろえて 帯を くらべる。"],
        [draw(GradeSixVolumeRatioVisuals,q,key,{}, {ratioModel:{reference:"last"}}),"後の 青8こを 1と見る。前の 白3こは 3 ÷ 8 ＝ 3/8倍。"]],seen:[GradeSixVolumeRatioData.ratioIdentity(q)]};
    }
    const q=key==="scaledRatio"||key==="sameRule"?{...sample,phases:["bundles","scaledRatio"]}:sample;
    return {frames:[[example(q,"bundles",1),"白い石3こ、青い石8こを 一組に する。比は 白と 青の 順。"],
      [example(q,"bundles",2),"同じ 組を もう 一組 置く。白6こ、青16こ。両方が 同じ 2倍に なった。"]],
      seen:[GradeSixVolumeRatioData.ratioIdentity(q)]};
  }

  function relations(question,key) {
    const inv=question.form==="inverse";
    const q={mode:"relationship",form:inv?"inverse":"prop",k:inv?8:2,xs:inv?[1,2,4,8]:[0,1,2,3,4],x:4,readX:2};
    const picture=(phase,pick)=>draw(GradeSixRelationsStatsVisuals,q,phase,{}, {pick});
    if (["plotRelation","readGraph"].includes(key)) return [
      [picture("relationPair","row-2"),"表で xが2の 行を 見る。同じ 行の yは4。"],
      [picture("readGraph",""),"横へ2、そこから 縦へ4。表で 読んだ 一組を 点に 置く。"],
    ];
    return [[picture("relationPair","row-2"),inv?"同じ 8こを 2人に 分けると4こ。表の (2, 4) を えらぶ。":"1秒に 2 m進む 台車なら、2秒で4 m。表の (2, 4) を えらぶ。"],
      [picture("relationPair","row-4"),inv?"4人なら 2こずつ。2 × 4と 4 × 2は どちらも8。":"4秒なら 8 m。4 ÷ 2と 8 ÷ 4は どちらも2。xが0の 行では わらない。"]];
  }

  function statistics(key) {
    const visuals=GradeSixRelationsStatsVisuals;
    const q={mode:"statistics",values:[11,15,20,23,25,30],unit:"cm",bounds:[10,20,30,40],bin:1};
    const done=q.values.map((v,index)=>({key:"classBin",value:String(Math.floor(v/10)-1),index}));
    if (key==="barHeight") return [
      [draw(visuals,q,"barHeight",{barHeight:0}),"20以上30未満には20、23、25の3件。点線で囲ったこの列の縦の3を探す。"],
      [draw(visuals,q,"barHeight",{barHeight:3}),"3件の目盛りを押すと、棒の上の線が3に合う。横の20・30は長さの境目。"],
    ];
    if (key==="classBin") return [
      [draw(visuals,q,"classBin",{}, {done:done.slice(0,2)}),"20は10以上20未満の右端。次の箱、20以上30未満を押す。"],
      [draw(visuals,q,"classBin",{}, {done:done.slice(0,3)}),"確かめると、20は右側の階級だけに入る。"],
    ];
    if (key==="histFrequency" || key==="histTotal") return [
      [draw(visuals,q,"classBin",{}, {done}),"20は10以上20未満の右端。次の階級、20以上30未満に入れる。"],
      [draw(visuals,q,"histTotal"),"階級ごとに数えると2、3、1件。その件数を棒の高さにする。"],
    ];
    if (key==="balance" || key==="mean") {
      const m={mode:"statistics",values:[3,6,9],unit:"こ"};
      return [[draw(visuals,m,"balance"),"9この 箱から 3この 箱に 1こずつ 移す。"],
        [draw(visuals,m,"balance",{}, {statsPiles:[4,6,8]}),"9この箱を押し、次に3この箱を押す。1こ移ると4、6、8こ。合計18こはそのまま。"]];
    }
    if (key==="rangeEndsA") {
      const sample={mode:"statistics",values:[4,5,5,7],other:[2,3,3,6],unit:"cm",phases:["rangeEndsA","rangeEndsB","rangeGroup"]};
      const picture=(a,b)=>draw(visuals,sample,"rangeGroup",{},{done:[
        {key:"rangeEndsA",value:a},{key:"rangeEndsB",value:b}]});
      return [[picture("4",""),"別の例。Aで、左はしの4の点を押す。"],
        [picture("4,7",""),"次に右はしの7の点を押す。4から7までの幅ができる。"],
        [picture("4,7","2,6"),"Bも、左の2と右の6を押す。右はしはAの方が右にあるけれど、幅はBの方が広い。"]];
    }
    if (key==="sortValues") {
      const sample={mode:"statistics",values:[8,2,5,11],unit:"冊"};
      return [[draw(visuals,sample,"sortValues"),"8冊の札を押し、次に2冊の札を押して入れ替える。"],
        [draw(visuals,sample,"sortValues",{},{statsOrder:[2,8,5,11]}),"2、8、5、11に変わった。次は8と5を入れ替えて、小さい順にする。"]];
    }
    const m={mode:"statistics",values:[7,2,11,4,7],unit:"cm",mark:7};
    return [
      [draw(visuals,m,"dotCount"),"同じ 値は、その 目盛りの 上に 縦に 重ねる。7 cmには 点が 2つ。"],
      [draw(visuals,m,"sortValues",{},{statsOrder:[2,4,7,7,11]}),"小さい 順に 並べると 真ん中は7。中央値の 場所と、最も 点が 多い 値を それぞれ 見る。"],
    ];
  }

  function solid(key) {
    const q={mode:"solid",a:7,b:2,h:4,shape:"rect",phases:["layers","perLayer","volume"]};
    const visuals=GradeSixVolumeRatioVisuals;
    const picture=n=>draw(visuals,q,"layers",{layers:n});
    if (key==="baseFaces" || key==="heightChoice" || key==="heightLine") {
      const box={...q,order:1,sideways:true,phases:[key]};
      const [top,bottom]=GradeSixVolumeRatioData.positions(box);
      return [[draw(visuals,box,"baseFaces"),"横を 向けた 立体で、同じ 形の 二面を 探す。面の 向きが 平行か 確かめる。"],
        [draw(visuals,box,"heightLine",{}, {pick:top,done:[{key:"baseFaces",value:top+bottom}]}),"選んだ 底面と 底面を 直角に 結ぶ 線を見る。紙の 上下ではなく、底面で 高さの 向きを 決める。"]];
    }
    if (key==="heightFromVolume") return [[picture(1),"厚さ1 cmの 一層は 14 cm³。体積56 cm³に、この一層が 何個分 入るかを 調べる。"],
      [picture(4),"56 ÷ 14 ＝ 4。層が 4枚分なので、高さは 4 cm。"]];
    return [[picture(1),"一辺1 cmの 立方体で、底面 7 × 2の 一層を 作る。一層は 14 cm³。"],
      [picture(4),"同じ 層を 高さの 向きに 4枚 重ねる。14 × 4 ＝ 56 cm³。底面の 中の 長さと 高さを 分けて 見る。"]];
  }

  function scale(q,key) {
    if(q.mode==="scale-map") return [[equation("縮尺 1 : 300　／　図で 4 cm"),"図と 実物を cmに そろえる。図の 1 cmが 実物の 300 cmに 当たる。"],
      [equation("図で 4 cm → 実物で 1200 cm ＝ 12 m"),"4 × 300で 実際の 長さ。実際から 図へ もどすなら 300で わる。"]];
    const sample={mode:"scale-pair",points:[[0,0],[5,0],[2,4]],names:["L","M","N"],k:2,corner:0};
    const picture=(k,values)=>draw(GradeSixScaleCasesVisuals,sample,k,values);
    return [[picture("align",{}),"元の 点Aから 出る 二つの 辺を たどり、先の 図の 同じ 位置の 点を さがす。"],
      [picture(key==="overlay"?"overlay":"matchVertex",{align:1,overlay:1}),"AとLを 対応させる。辺ABの 5 cmは 辺LMの 10 cmに なっても、角の 開きは 同じ。"]];
  }

  function symmetry(q,mirrorFigure) {
    const center=q.line?.kind==="center";
    return [[()=>mirrorFigure(center,0),center?"二重丸を 中心に、元の 点までの 道のりを 見る。":"対称の 軸に 直角な 方へ 進み、元の 点から 軸までの ますを 数える。"],
      [()=>mirrorFigure(center,1),center?"中心から 反対の 向きへ 同じ 距離で 印を 置く。180°回した 点。":"軸を こえて、同じ 数の ますを 進む。軸は 二点の 間の 真ん中。"]];
  }

  function other(unit,q,key,mirrorFigure) {
    if (unit==="shape-symmetry") return {frames:symmetry(q,mirrorFigure)};
    if (unit==="ratio") return ratios(key);
    if (unit==="prism-volume") return {frames:solid(key)};
    if (unit==="proportional-change") return {frames:relations(q,key)};
    if (unit==="data-investigation") return {frames:statistics(key)};
    if (unit==="scale-drawings") return {frames:scale(q,key)};
    if (unit==="approximate-measures") {
      const sample={mode:"estimate",width:5,depth:4,scale:2,height:3,volume:Boolean(q.volume)};
      const visual=(phase,pick)=>draw(GradeSixEstimatesFractionsVisuals,sample,phase,{}, {pick});
      return {frames:[[visual("coverInner","inner"),"境界を はみ出さない 内側の 長方形を 先に 選ぶ。1ますの 一辺は2 cm、面積は4 cm²。"],
        [visual("upperMeasure","outer"),"外から 囲む 長方形を 重ねる。内は6ます、外は20ます。面積の 目安は 24〜80 cm²。"+(q.volume?"体積なら 両方に 高さ3 cmを かける。":"")]]};
    }
    if (unit==="fraction-multiples") {
      const example={mode:"fraction-scale",name:"白いひもと黒いひも",base:28,num:5,den:7,unit:"cm"};
      const visual=(phase,values)=>draw(GradeSixEstimatesFractionsVisuals,example,phase,values);
      return {frames:[[visual("splitBase",{splitBase:7}),"28 cmの 帯を 1として、分母の7を 使って 7等分する。"],
        [visual("takeParts",{takeParts:5}),"1区切りは 4 cm。それを 5こ 置くと 20 cm。20 ÷ 28で 倍を 確かめられる。"]]};
    }
    if (unit==="counting-cases") {
      const example={mode:"cases",type:"set",cards:["黒","橙","紫","緑"]};
      const list=(records)=>draw(GradeSixScaleCasesVisuals,{...example,records},"caseAudit");
      if(key==="caseAudit" && q.type==="set") return {frames:[
        [list([["黒","橙"],["黒","紫"],["橙","黒"],["橙","紫"]]),"色の 順を 数えない 場合、「黒・橙」と「橙・黒」は 同じ 組。"],
        [list([["黒","橙"],["黒","紫"],["橙","紫"]]),"「橙・黒」を はずして、同じ 組を 1行に します。"],
      ]};
      if(q.type==="order") {
        const order=(records)=>draw(GradeSixScaleCasesVisuals,{...example,type:"order",records},"caseAudit");
        return {frames:[[order([["黒","橙"],["黒","紫"]]),"最初を 黒に 固定し、次に 置く 札を 一枚ずつ 変える。"],
          [order([["黒","橙"],["黒","紫"],["橙","黒"],["橙","紫"],["紫","黒"],["紫","橙"]]),"次は 橙、その次は 紫を 先頭に する。前後が 入れ替わると 別の 並び。"]]};
      }
      if(q.type==="product") {
        const pairs=(records)=>draw(GradeSixScaleCasesVisuals,{...example,type:"product",columns:["小","大"],records},"caseAudit");
        return {frames:[[pairs([["黒","小"],["黒","大"]]),"黒を 固定し、小と 大を 一つずつ 組み合わせる。"],
          [pairs([["黒","小"],["黒","大"],["橙","小"],["橙","大"]]),"橙も 小・大の 2通り。色2つに 大きさ2つずつで 4通り。"]]};
      }
      return {frames:[[list([["黒","橙"],["黒","紫"],["黒","緑"]]),"最初に 黒と 組む 札を 一つずつ 書き出す。"],
        [list([["黒","橙"],["黒","紫"],["黒","緑"],["橙","紫"],["橙","緑"],["紫","緑"]]),"次の 札を 先頭に する。「黒・橙」と「橙・黒」は 同じ 組なので くり返さない。順を 区別する 場面なら 別々に 数える。"]]};
    }
    if (unit==="letter-expressions") {
      const example={mode:"letter-expression",kind:"groups",k:8,b:3,values:[5,7],intro:true,symbol:"n"};
      const visual=pick=>draw(GradeSixLettersVisuals,example,"letterCard",{}, {pick});
      return {frames:[[visual(""),"1箱に8こ。箱の 数だけが 変わる。nに 箱の 数を 入れる。"],
        [visual("5"),"5箱なら、nに 5を 入れる。8 × 5 ＋ 3 ＝ 43こ。"]]};
    }
    if (unit==="fraction-distributive") {
      const example={mode:"fraction-distributive",a:6,b:3,n:2,d:3,phases:["lawSplit","lawShade","lawExpand"]};
      const picture=pick=>draw(GradeSixDistributive.visuals,example,"lawShade",{}, {pick,done:[{key:"lawSplit"}]});
      return {frames:[[picture(""),"幅6と 幅3の 二つに 分ける。縦は 同じ 高さ。"],
        [picture("both"),"左右とも 縦の 2/3を ぬり、最後に 合わせる。(6＋3)×2/3 と 6×2/3＋3×2/3 は 同じ 面積。"]]};
    }
    if (unit==="g6-fraction-laws") return {frames:[
      [equation("(2/9 × 3/5) × 5/8"),"三つの うち 3/5と 5/8を 一組に する。分子の5と 分母の5が 約分できる。"],
      [equation("2/9 × (3/5 × 5/8) ＝ 2/9 × 3/8 ＝ 1/12"),"かける 数の 並びは そのまま。先に 計算する 組を 変えても 積は 同じ。"]]};
  }


  function attach(anchor,frames,onOpen) {
    if (!frames?.length) return;
    SansuG3Examples.attach(anchor,frames,onOpen);
    const card=anchor.nextElementSibling;
    card.classList.add("g6-worked-example");
    card.querySelector("summary").textContent="別の 例で、最初の 動きを 見る";
  }
  const cues={
    columns:"全体を横に等分したますを見て、最初の分数の分子と同じ列数だけ色をつける。",
    rows:"縦の行を増やすと、横の色と重なるますが増える。二つ目の分数の分子まで進める。",
    area:"重なったますを数える。分母は色の有無を問わず全体のますの数。",
    unit:"上と下で帯の端に目盛りが合うか確かめる。両方に合うまで全体の区切りを増やす。",
    groups:"一組の帯を左から並べる。端が元の帯の右端と重なるかを見る。",
    share:"元の色つきの帯にだけ区切りを入れる。割る数と同じ個数に分け、一切れを見る。",
    role:"÷の右にある分数を指す。掛け算への書き換えで上下を入れ替えるのは、その分数。",
    reciprocal:"÷の右を見て、上の数を下へ、下の数を上へ動かす。",
    inverse:"求めた商の量に、割る数をかける。元の帯の長さまで戻るか確かめる。",
    numerator:"分数線の上の数を二つ指す。その二つをかけた数が新しい分子。",
    denominator:"分数線の下の数を二つ指す。横と縦の区切りをかけると全体のますの数になる。",
    cancel:"分数線の上と下から一つずつ選び、同じ数でどちらも割れる組を探す。",
    fill:"円のふちの内側を一周し、塗るボタンで区画を一つずつ増やす。",
    slice:"扇形を増やすボタンを押し、円のふちの一切れが細かくなるところを見る。",
    move:"扇形を一枚ずつ動かす。外側の曲がった辺が上・下に交互に並ぶところを見る。",
    base:"並べた図の上側を左から右へたどる。元の円のふちの半分が横に並んでいる。",
    height:"並べた図の上側から下側へ線をたどり、扇形一枚の半径と比べる。",
    radius:"中心の点とふちの間だけを測る。直径の線なら、中心で二つに分ける。",
    subtract:"外の円と白い穴の、それぞれの半径を中心から測る。先に面積を二つ出す。",
    traceAxis:"破線の軸にそって目印を進め、両側の図形の間の線に置く。",
    fold:"折り返すボタンを押し、同じ位置に重なる角と辺を見つける。",
    turn:"中心の二重丸を動かさずに90°ずつ回す。二回で元の点の反対側へ来る。",
    layers:"一層の立方体の並びを見て、一層重ねるボタンで同じ並びが増えるか確かめる。",
    perLayer:"一層の手前の列と、奥に続く列を数える。立方体の個数と面の広さを結びつける。",
    baseFaces:"同じ形で、向かい合って平行な二面の印を選ぶ。横に置いた立体でもこの組を探す。",
    heightLine:"選んだ二つの底面を結ぶ線を見る。両方と垂直に交わる線を選ぶ。",
    bundles:"一組の上・下のますを見て、一組置くボタンで同じ組を増やす。",
    ratioWrite:"問題に出てくる二つの量の順を読み、その順でコロンの前と後に数を書く。",
    ratioValue:"比の前の数を先に書き、後の数でわる。大きい方をいつも先にするわけではない。",
    sameRule:"一組増やすと両方がいくつずつ増えるかを見る。両方を同じ倍にする。",
    pairedAmount:"分かっている方の量を比の同じ側に置く。倍率を出して、もう一方にも同じ倍率を使う。",
    partsTotal:"比の二つの数を足す。分ける数を増やして、帯全体をその数と同じ数のますにする。",
    align:"元の図の印の点を指し、その両側の辺をたどる。先の図でも同じ場所の角を探す。",
    matchEdge:"元の辺の両端を一つずつ、先の図で対応する点に置きかえて辺を選ぶ。",
    overlay:"頂点と片方の辺を重ねる。残る一方の辺が同じ方向かを見る。",
    caseDemo:"札を置く順を左から読む。初めの札を決めてから、残りの札で二番目以降を埋める。",
    caseList:"初めの札を一枚に決め、次の札を残りから順に変える。行ごとに同じ組がないかを見る。",
    relationPair:"表の x が指定された値の行を選ぶ。同じ行の y を数直線でたどる。",
    constantRow:"x が0でない行を一つ選び、同じ行から y と x を読む。",
    plotRelation:"方眼の横で x を探し、その位置から縦に y まで進んで点を置く。",
    readGraph:"指定された x から点まで縦に進み、その高さを縦の軸で読む。",
    inverseConstant:"一行の二つの数をかける。別の行もかけて同じ全体の値になるかを見る。",
    classBin:"値を一つ読み、階級の左端以上、右端未満になる箱を押す。",
    barHeight:"指定された階級に入る値を数える。点線の列で、その件数の目盛りを押す。",
    dotCount:"指定の値の目盛りから縦に見る。同じ位置に重なった点だけを数える。",
    balance:"多い箱、少ない箱の順に押して一つ移す。三つの箱を足した数は変わらない。",
    sortValues:"小さい順に並べるボタンを押し、左右の端から同じ個数ずつ除いて真ん中を見る。",
    modelRect:"方眼に囲みを重ね、境界より内側だけに入る形か、全体を包む形か確かめる。",
    coverInner:"境界の線に重ねたとき、線より外に出ない形を選ぶ。",
    coverOuter:"いちばん広がった端まで見て、はみ出す部分が一つもない形を選ぶ。",
    letterRole:"いつも同じ一組の数と、変わる組の数を区別する。変わる側を文字で表す。",
    lawSplit:"面積図の幅が二つに分かれる境目に線を入れる。高さは両側でそろえる。",
    lawShade:"左右に、どちらも元の高さに対して同じ割合だけ色をつける。",
  };

  function cue(key) { return Object.hasOwn(cues,key) ? cues[key] : ""; }


  return {attach,fraction,fractionScale,circle,other,cue};
})();
