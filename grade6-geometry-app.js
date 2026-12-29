"use strict";

const GradeSixGeometryLesson = (() => {
  const geometry = GradeSixGeometryData;
  const measurement = GradeSixVolumeRatioData;
  const scaleCases = GradeSixScaleCasesData;
  const relationsStats = GradeSixRelationsStatsData;
  const estimatesFractions = GradeSixEstimatesFractionsData;
  const letters=GradeSixLettersData;
  const distributive = GradeSixDistributive;
  const extensions = [
    {data:distributive,visuals:distributive.visuals},
    {data:letters,visuals:GradeSixLettersVisuals},
    {data:estimatesFractions,visuals:GradeSixEstimatesFractionsVisuals},
    {data:relationsStats,visuals:GradeSixRelationsStatsVisuals},
    {data:measurement,visuals:GradeSixVolumeRatioVisuals},
    {data:scaleCases,visuals:GradeSixScaleCasesVisuals},
  ];
  const extension = question=>extensions.find(({visuals})=>visuals.supports(question));
  const units = {...geometry.units,...measurement.units,...scaleCases.units,...relationsStats.units,...estimatesFractions.units,...letters.units,...distributive.units};
  const prompts = {...geometry.prompts,...measurement.prompts,...scaleCases.prompts,...relationsStats.prompts,...estimatesFractions.prompts,...letters.prompts,...distributive.prompts};
  const choiceLabels = {...geometry.choiceLabels,...measurement.choiceLabels};
  const numeric = new Set([...geometry.numeric,...measurement.numeric,...scaleCases.numeric,...relationsStats.numeric,...estimatesFractions.numeric,...letters.numeric]);
  const board = new Set([...geometry.board,...measurement.board,...scaleCases.board,...relationsStats.board,...estimatesFractions.board,...letters.board]);
  const {circleVariant,circleAt,circleHistory,restoreCircleRecovery,mirror,targets} = geometry;
  const clues = {
    rangeEnds:"点があるところを見よう。今の操作を取り消し、左はし、右はしの順に押し直そう。",
    sortValues:"左から順に、一つ前の札より小さい数がないか見直そう。入れ替える二枚を順に押します。",
    barHeight:"指定された階級に入る値だけ数えよう。その件数と同じ高さを、点線の列で選びます。",
    lawOneSide:"かっこの中の二つの量のうち、まだ分数をかけていない方を確かめよう。",
    constantAtZero:"x が 0 の行では、y を x で割ることができません。x が 0 でない行を見よう。",
    emptyPile:"玉が残っている容器から選ぼう。",
    swapAxes:"横が x、縦が y です。順番を確かめよう。",
    boundary:"「以上」はその数をふくみ、「未満」はその数をふくみません。",
    reverseQuotient:"y を x で割ると、x が 1 のときの分がわかります。",
    totalNotMean:"合計を、データの個数で割ろう。",
    measureUnit:"面だけなら平方の単位、厚みがある量なら立方の単位を使います。",
    coverInner:"線を重ねて、境界の外にはみ出したところがないか見よう。",
    coverOuter:"線を重ねて、境界をすべて囲えているか見よう。",
    cellArea:"一ますのたてと横をかけよう。両方に同じ一辺の長さを使います。",
    splitBase:"もとの帯をいくつに分けるか、分数の下の数を見よう。",
    takeParts:"同じ一つ分をいくつ並べるか、分数の上の数を見よう。",
    timesExpression:"後の量が、もとの量を何個分ふくむか考えよう。",
    baseExpression:"もとの量から後の量にする計算を思い出し、逆の計算で戻そう。",
    letterFormat:"指定された文字と数を使い、かけ算・わり算やかっこの位置を確かめよう。",
    letterMissing:"数を入れる前の式です。変わる量を、問題に出ている文字で表そう。",
    letterExpression:"変わる量と、いつも同じ量に分けて、計算の順番をたしかめよう。",
    letterOtherCard:"もう一つのカードを入れたときの値です。いま入れる数を確かめよう。",
    letterRole:"はじめから決まっている数と、あとで変わる数をくらべよう。",
    estimateUnitInput:"長さ・面積・体積・何倍のどれを答えるかを確かめよう。",
    tooSmall:"内側の形から出した小さい方の目安を下回っています。内側を数えてみよう。",
    tooLarge:"外側の形から出した大きい方の目安を上回っています。外側の広さを確かめよう。",
    flipBase:"今どちらを1として見ているか確かめ、比べる量を1と見る量で割ろう。",
    reverseOperation:"後の量はかけ算をした結果です。もとの量へ戻すには倍率で割ります。",
    empty:"まず一つ選ぼう。",
    align:"元の点と先の点を結び、形の中で同じ位置にあるか見てみよう。",
    matchVertex:"角の両側にある辺をたどると、同じ位置にある点を見つけられます。",
    matchEdge:"辺の両端が、それぞれどの点に対応するか見てみよう。",
    sideFactor:"先の辺の長さを、対応する元の辺の長さで割ろう。",
    matchLength:"元の辺の長さに倍率をかけよう。",
    overlay:"重ねて、頂点と一方の辺を同じ向きにそろえよう。",
    angleRule:"頂点と一方の辺をそろえて、もう一方の辺の向きを比べよう。",
    scaleShape:"対応する辺が同じ倍率で大きくなったり小さくなったりしているか、角も変わらないか確かめよう。",
    areaFactor:"たても横も、辺の倍率と同じ変わり方をします。",
    lengthOnly:"その答えは辺の長さの倍率です。たてと横の倍率をかけよう。",
    reverseScale:"どちらを元にして比べているか、図と問題文の順に確かめよう。",
    mapLength:"図の長さに縮尺の後の数をかけ、指定された単位に直そう。",
    mapReverse:"実際の長さを cm にそろえ、縮尺の後の数で割ろう。",
    caseIncomplete:"札を必要な枚数置き、問題の条件に合っているか見よう。",
    caseInvalid:"最初の札や、選べない組の条件を確かめよう。",
    caseDuplicate:"すでに記録した場合です。組を数えるときは順を逆にしても同じです。",
    caseDemo:"指定された札を、指定された順に置こう。",
    caseMissing:"記録にまだない場合がないか、初めの札を順に変えて調べよう。",
    caseCount:"同じ場合を二度数えず、条件に合う場合を数えよう。",
    caseAudit:"順を入れ替えた同じ組と、記録にない場合を別々に探そう。",
    orderRule:"左・右や前・後に役割があるか、選ぶだけかを考えよう。",
    layers:"厚さ 1 cm の層を一つずつ数えて、高さと照らし合わせよう。",
    perLayer:"一層のたてと横を使って、立方体の数を求めよう。",
    volume:"底面一つの面積と、二つの底面の間の高さをかけよう。",
    baseFaces:"同じ形で平行に向かい合い、重ねられる二つの面を探そう。",
    heightLine:"底面ともう一つの底面に垂直な線はどれか、両端と向きを確かめよう。",
    heightChoice:"二つの底面の間で垂直に測った長さを使います。",
    baseArea:"底面だけを見て、その形の面積を求めよう。深さは次に使います。",
    heightFromVolume:"体積を底面積で割り、厚さ 1 cm の層が何層あるか考えよう。",
    layerOnly:"それは一つの底面の面積です。層を高さの分だけ重ねよう。",
    notHalved:"底面は三角形です。対応する平行四辺形の半分になります。",
    dimensions:"求めるものの単位を見よう。長さは cm、面積は cm²、体積は cm³ です。",
    bundles:"一組に決まった二種類が入ります。組の数を確かめよう。",
    ratioWrite:"前の量と後の量の順に、それぞれの数を書こう。",
    ratioFormat:"正の整数を : または 対 でつなごう。例えば 2:7 と書きます。",
    ratioReverse:"前の量と後の量の向きを確かめよう。",
    formValue:"比の値は数で書きます。分数 2/7 や小数 0.25 の形も使えます。",
    ratioValue:"前項を後項で割ろう。二つの順を確かめます。",
    sameRule:"両方の量が一緒に増えて、同じ組が増える操作を選ぼう。",
    scaledRatio:"前項と後項の両方を、指定された同じ倍にしよう。",
    simpleRatio:"同じ倍にして二つを整数にし、共通の約数で両方を割り切ろう。",
    pairedAmount:"量が分かる側で一つ分を出して、もう片方の数にかけよう。",
    partsTotal:"全体に含まれる、前の量と後の量の同じ大きさの部分を足そう。",
    onePart:"全体の量を、同じ大きさの部分の数で割ろう。",
    leftShare:"一つ分に、最初の量の部分の数をかけよう。",
    rightShare:"一つ分に、後の量の部分の数をかけよう。",
    format:"数字で書こう。全角の数字や、問題の単位を付けた書き方も使えます。",
    fill:"丸いふちの内側に残る白い所をぬろう。",
    traceAxis:"目印を線の端まで進めよう。",
    quantity:"広さは、線で囲んだ内側にあります。",
    slice:"すべての切り口は中心から出ます。扇形の数を確かめよう。",
    move:"元の円に残っている扇形がないか確かめよう。",
    base:"上に向いた弧だけ数えよう。弧は上と下に同じ数ずつ並びます。",
    height:"扇形の先から弧までの長さは、円の中心からの長さです。",
    radius:"直径は中心を通り、半径二つ分の長さです。",
    area:"円の中心からふちまでの長さを二回かけ、そのあと3.14をかけよう。",
    portion:"中心の周りを同じ大きさに分けたとき、色のついた部分がいくつ分か見よう。",
    subtract:"外側の円の中には、色がついていない内側の円も含まれています。",
    perimeter:"その計算で求めるのは円周です。面積を作る二つの長さを見直そう。",
    whole:"円全体の面積まで合っています。色の部分はその何分の1か考えよう。",
    add:"外側の円に、内側の円の広さはすでに含まれています。",
    factor:"半径の倍を、式の二つの半径の両方に当てはめよう。",
    fold:"折り返すと、一つ一つの点が軸をはさんで反対側に移ります。",
    axis:"いちばん外にある点をいくつか選び、重なり方を確かめよう。",
    point:"軸があるときは軸に直角の向きへ。中心があるときは、中心が二点の真ん中になる位置を探そう。",
    distance:"軸に直角な向きに数えます。点から軸までのマスを数えよう。",
    turn:"半回転は90°を二回分です。中心は動きません。",
    classify:"折り返して重なる場合と、180°回して重なる場合を別々に確かめよう。",
  };

  const guides = {
    circle:[
      "扇形を上・下に分けると、上だけの弧は円周の半分。扇形を細くするほどギザギザが小さくなり、たては半径、横は円周の半分の長方形に近づきます。",
      "別の例で、半径が 23 cm なら、上の弧は (23 × 2 × 3.14) ÷ 2 で 72.22 cm です。",
      "半径 23 cm の別の円。面積は半径 × 円周の半分、つまり 23 × 72.22 = 1661.06 cm² です。円を半分にする問題なら、円全体の面積を出してから2で割ります。",
    ],
    ring:[
      "面積を重ねて考えます。外側の円から、ぬっていない内側の円だけを取り除きます。",
      "別の例で、外の半径 21 cm、内の半径 5 cm。まず外の円を 21 × 21 × 3.14 で求めます。",
      "外の半径 21 cm、内の半径 5 cm の別の輪。外の円は 1384.74 cm²、内の円は 78.5 cm²。差は 1306.24 cm² です。",
    ],
    scale:[
      "面積の式に半径は二回出てきます。もう一つの円の式で、半径の変化を両方に入れます。",
      "別の例で半径を6倍にすると、式は (半径 × 6) × (半径 × 6) × 3.14。",
      "半径が6倍の別の例。二つの6をまとめると6 × 6 = 36。面積は36倍になります。",
    ],
    linear:[
      "元の点と対応点を結ぶ直線は、軸に直角。軸はその二点のちょうど真ん中を通ります。軸の上の点はその場に残ります。",
      "別の方眼で、縦の軸が横の位置2にあるとします。点 (1, 4) は軸の左へ1マスにあります。",
      "縦の軸が横の位置2にある別の例。点 (1, 4) から、横に1マスで軸へ。さらに1マス進むと (3, 4) が対応点です。縦の位置は変わりません。",
    ],
    diagonal:[
      "ななめの軸でも、二点を結ぶ線は軸に直角です。横と縦の位置が同じ点を結んだこの軸では、二つの位置を入れ替えると軸の反対側に移ります。",
      "別の方眼で点 (0, 6) の場合、横の位置0を対応点の縦に使います。",
      "同じななめの軸の別の例。点 (0, 6) の横と縦を入れ替え、対応点は (6, 0)。二点の真ん中 (3, 3) は軸の上にあります。",
    ],
    center:[
      "中心から元の点への動きと、中心から対応点への動きは、横も縦も向きが反対です。",
      "別の方眼で中心 (4, 5)、点 (3, 2)。中心から元の点には左に1マス、下に3マス動きます。",
      "中心 (4, 5)、点 (3, 2) の別の例。反対に右へ1マス、上へ3マス進み、対応点は (5, 8)。中心は二点の真ん中です。",
    ],
    kinds:[
      "まず折り返して重なる線があるか、次に180°回して重なる中心があるかを、別々に確かめます。",
      "別の例で、長方形の向かい合う角を結ぶと、線が交わるところが半回転の中心になります。",
      "別の例の正方形では、各辺の真ん中を結ぶ線で折り返して重なります。中心を軸に180°回しても重なるので、線対称でも点対称でもあります。",
    ],
  };
  const chars = {minus:"−",plus:"＋"};
  const read = key => { try { return JSON.parse(LessonRuns.storage.getItem(key)) || {}; } catch { return {}; } };
  let host,unitId,stageIndex,state;
  const key = () => "sansu-hitotsuzutsu-"+unitId+"-v1";
  const unit = () => units[unitId];
  const stage = () => LessonRuns.order(unit()?.stages[stageIndex]);
  const actualStages = () => unit().stages.map((entry,i)=>i===stageIndex?stage():entry);
  const mode = () => state?.recovery?.mode;
  const ratioVisualStage = () => unitId==="ratio" && [2,3,6].includes(stageIndex);
  const histogramStage = () => unitId==="data-investigation" && stageIndex<2;
  const rangeStage = () => unitId==="data-investigation" && stageIndex===2;
  const rangePractice = () => rangeStage() && state.rangeVersion===1 && originalQuestion()?.phases[0]==="compareView";
  const statsPracticeStage = () => rangePractice() || histogramStage() || unitId==="data-investigation" && [3,4].includes(stageIndex);
  const statsPracticeAction = () => histogramStage()?"histogram-review":"representative-review";
  const solo = () => (stage().solo || (ratioVisualStage() || statsPracticeStage()) && mode()==="retry") && mode()!=="practice";
  const ratioVisualFollowup = () => ratioVisualStage() && !mode() && state.uses.length>0;
  const originalQuestion = () => stage().rows[state.results.length];
  const statsAt = offset => relationsStats.practiceIdentity(relationsStats.practiceVariant(activeQuestion(),offset));
  const circleSeen = () => circleHistory(actualStages(),read(key()),stageIndex,state);
  const ratioSeen = () => SansuPractice.lessonHistory(actualStages(),read(key()),stageIndex,state,measurement.ratioIdentity,
    (_stage,original,offset)=>measurement.ratioRecovery(original,offset),measurement.ratioOffsets);
  const ratioAt = offset => measurement.ratioIdentity(measurement.ratioRecovery(originalQuestion(),offset));
  const ratioNext = () => SansuPractice.advance(state.recovery,ratioAt,ratioSeen(),measurement.ratioOffsets);
  const ratioReviewLink = () => '<a class="back-link" href="#ratio/'+
    measurement.ratioPrerequisite[originalQuestion().phases[0]]+'">この考え方をおさらいする</a>';
  const activeQuestion = () => rangePractice()?relationsStats.directRange(originalQuestion()):originalQuestion();
  const q = () => {
    const original=activeQuestion();
    if (!original || !state.recovery?.round) return original;
    if (statsPracticeStage()) return relationsStats.practiceVariant(original,state.recovery.offset);
    if (unitId==="ratio") return measurement.ratioRecovery(original,state.recovery.offset,mode()==="practice");
    if (unitId==="fraction-distributive") return distributive.variant(original,state.recovery.round,mode()==="practice");
    return circleVariant(original,state.recovery.round,mode()==="practice",state.recovery.issue,state.recovery.offset);
  };
  const phase = () => q()?.phases[state.done.length];
  const done = () => state.results.length === stage().rows.length;
  const pointIndex = () => state.done.filter(entry=>entry.key==="point").length;
  const fresh = () => ({...(rangeStage()?{rangeVersion:1}:{}),results:[],done:[],draft:"",pick:"",amount:null,error:"",level:0,hint:false,uses:[],misses:[]});
  function save() {
    const all = read(key());
    all[stageIndex] = state;
    try { LessonRuns.storage.setItem(key(),JSON.stringify(all)); } catch {}
  }
  function spoken() {
    if (!stage()) return unit()?.title+"。段階を選ぼう。";
    if (done()) return "この練習はおわりです。";
    return phase() ? prompt() : "できました。";
  }
  function prompt() {
    return prompts[phase()]+(phase()==="slice" ? " 扇形を "+q().parts+" 枚にしよう。" : "");
  }
  function button(id,text,attrs="",style="quiet-button") {
    return '<button type="button" id="g6-'+id+'" data-geometry="'+id+'" class="'+style+'" '+attrs+'>'+text+'</button>';
  }

  function value(key,fallback=0) {
    if (key===phase()) return state.amount??fallback;
    return state.done.find(entry=>entry.key===key)?.value??fallback;
  }
  // Each upper sector keeps its original radius and angle. Lower sectors use a half-turn.
  // The chords meet at alternating points, while all arcs remain on the outside of the strip.
  function sectorBoard() {
    const question=q();
    const n=value("slice",phase()==="slice"?4:question.parts);
    const moved=question.phases.includes("move") ? value("move") : n;
    return sectorFigure(n,moved,question.phases.includes("move"));
  }
  function sectorFigure(n,moved,showCircle=true,hatch="geo-hatch") {
    const r=44, angle=Math.PI/n, half=r*Math.sin(angle), rise=r*Math.cos(angle);
    const model='<path d="M0 0 L'+(-half)+' '+(-rise)+' A44 44 0 0 1 '+half+' '+(-rise)+' Z"/>';
    let original="", arranged="";
    for (let i=0;i<n;i++) {
      if (i>=moved) {
        const rotate=(i+.5)*360/n-90;
        original+='<g class="'+(i%2?"geo-alt":"geo-part")+'"'+(i%2&&hatch!=="geo-hatch"?' style="fill:url(#'+hatch+')"':"")+' transform="translate(137 52) rotate('+rotate+')">'+model+'</g>';
      } else {
        const x=21+half*(i+1), y=i%2 ? 160-rise : 160;
        arranged+='<g class="'+(i%2?"geo-alt":"geo-part")+'"'+(i%2&&hatch!=="geo-hatch"?' style="fill:url(#'+hatch+')"':"")+' transform="translate('+x+' '+y+') rotate('+(i%2?180:0)+')">'+model+'</g>';
      }
    }
    const view=!moved && hatch==="geo-example-hatch" ? "72 0 130 105" :
      showCircle ? "0 0 280 181" : "0 102 "+(36+(n+1)*half)+" 80";
    const guide=moved===n ? '<path class="geo-guide" d="M14 115 V160 M14 173 H'+(21+n*half)+'"/>' : "";
    return '<figure class="geo-figure"><svg role="img" aria-label="円に残った扇形 '+(n-moved)+' 枚、並べた扇形 '+moved+
      ' 枚" viewBox="'+view+'">'+'<defs><pattern id="'+hatch+'" width="4" height="4" patternUnits="userSpaceOnUse"><rect width="4" height="4" fill="#e5efe4"/><path d="M0 4L4 0" stroke="#779987" stroke-width=".6"/></pattern></defs>'+original+arranged+guide+'</svg><figcaption>円に残り '+(n-moved)+
      ' 枚 ／ 並べた扇形 '+moved+' 枚。斜線の扇形は下向き。</figcaption></figure>';
  }

  function mirrorFigure(center,moved) {
    const line=center ? {kind:"center",k:[4,4]} : {kind:"vertical",k:3};
    const original=center ? [2,3] : [1,5], target=mirror(original,line);
    return '<figure class="geo-figure geo-hint-picture"><svg viewBox="0 0 80 78" role="img" aria-label="'+
      (moved?"元の 点と 対応する 点。":"元の 点と 対称の 基準。")+'">'+lineSvg(line)+
      (moved?shapeSvg([original,target],"geo-axis")+shapeSvg([target],"geo-center-hole"):"")+
      shapeSvg([original],"geo-target")+'</svg></figure>';
  }

  function circleDrawing() {
    return circleFigure(q(),phase()==="fill"?value("fill"):null,state.pick==="edge");
  }
  function circleFigure(a,filled=null,highlight=false) {
    const center=60, outer=43, inner=a.inner ? outer*a.inner/a.r : 0;
    const shade=a.den===4 ? "M60 60 L103 60 A43 43 0 0 0 60 17 Z" :
      a.den===2 ? "M17 60 A43 43 0 0 1 103 60 Z" : "";
    const selected=highlight ? " geo-selected-edge" : "";
    const fill=filled!==null;
    const quarters = fill ? Array.from({length:4},(_,i)=>'<path class="geo-outline '+(i<filled?"geo-filled":"")+
      '" d="M60 60 L60 17 A43 43 0 0 1 103 60 Z" transform="rotate('+(90*i)+' 60 60)"/>').join("") : "";
    const picture='<circle class="geo-outline'+selected+(a.den||fill?"":" geo-filled")+'" cx="60" cy="60" r="43"/>'+quarters+
      (shade ? '<path class="geo-filled geo-outline" d="'+shade+'"/>' : "")+
      (inner ? '<circle class="geo-center-hole" cx="60" cy="60" r="'+inner+'"/>' : "")+
      (a.diameter ? '<path class="geo-measure" d="M17 60 H103"/>' : '<path class="geo-measure" d="M60 60 H103"/>')+
      (inner ? '<path class="geo-guide" d="M60 60 V'+(center-inner)+'"/>' : "")+
      '<circle class="geo-dot" cx="60" cy="60" r="2"/>';
    return '<figure class="geo-figure geo-small"><svg aria-hidden="true" viewBox="0 0 120 120">'+picture+'</svg></figure>';
  }

  const bounds=8, at=(coordinate)=>3+coordinate*9;
  const coord=([x,y])=>at(x)+","+at(bounds-y);
  function shapeSvg(points,style,dx="") {
    const type=points.length>2?"polygon":points.length===2?"polyline":"circle";
    const coordinates = type==="circle" ? 'cx="'+at(points[0][0])+'" cy="'+at(bounds-points[0][1])+'" r="1.9"' :
      'points="'+points.map(coord).join(" ")+'"';
    return '<'+type+' class="'+style+'" '+coordinates+' '+dx+'/>';
  }
  function lineSvg(line) {
    if (!line) return "";
    if (line.kind==="center") return shapeSvg([line.k],"geo-center");
    const endpoints=line.kind==="vertical" ? [[line.k,0],[line.k,8]] : line.kind==="horizontal" ?
      [[0,line.k],[8,line.k]] : [[0,0],[8,8]];
    return '<polyline class="geo-axis" points="'+endpoints.map(coord).join(" ")+'"/>';
  }
  function pointButton(x,y) {
    const name=x+","+y, on=state.pick===name;
    const focus=(state.pick || state.cursor || "4,4")===name;
    return '<button id="g6-cell-'+x+'-'+y+'" type="button" class="geo-cell" data-cell="'+name+'" aria-label="横 '+x+
      '、縦 '+y+'" aria-pressed="'+on+'" tabindex="'+(focus?"0":"-1")+'" style="--x:'+x+';--y:'+(bounds-y)+'"></button>';
  }
  function grid() {
    const a=q(), active=phase()==="point", i=pointIndex();
    const targets=state.done.filter(entry=>entry.key==="point").map(entry=>entry.value.split(",").map(Number));
    const displayPoints=targets.length ? shapeSvg(targets,"geo-placed") : "";
    const marks=a.mode==="scale-plot" ? shapeSvg([a.origin],"sx-origin")+
      '<rect class="sx-dest" x="'+(at(a.dest[0])-1.5)+'" y="'+(at(bounds-a.dest[1])-1.5)+'" width="3" height="3"/>' : "";
    const point=a.points[i];
    const flipped=value("fold") && (phase()==="fold" || phase()==="axis");
    const turns=phase()==="turn" ? value("turn") : 0;
    const shadow=flipped ? shapeSvg(a.points.map(p=>mirror(p,a.line)),"geo-shadow") :
      turns ? shapeSvg(a.points,"geo-shadow",'transform="rotate('+(turns*90)+' '+coord(a.line.k).replace(","," ")+')"') : "";
    const graduations=Array.from({length:9},(_,n)=>'<text x="'+at(n)+'" y="80">'+n+'</text><text x="-1" y="'+(at(bounds-n)+1)+'">'+n+'</text>').join("");
    const steps=Array.from({length:9},(_,n)=>'<path d="M'+at(n)+' 3V75 M3 '+at(n)+'H75"/>').join("");
    const cells=active ? Array.from({length:81},(_,i)=>pointButton(i%9,8-Math.floor(i/9))).join("") : "";
    return '<figure class="geo-figure"><div class="geo-grid" '+(active?'role="group" aria-label="対応点を置く方眼。矢印キーで移動、Enterキーで選択"':"")+'>'+
      '<svg aria-hidden="true" viewBox="-4 -4 86 86"><g class="geo-grid-lines">'+steps+'</g><g class="geo-numbers">'+graduations+'</g>'+
      lineSvg(a.line)+shapeSvg(a.points,"geo-original")+marks+displayPoints+shadow+
      (phase()==="traceAxis" ? shapeSvg([[a.line.k,value("traceAxis")*2]],"geo-target") : "")+
      (active ? shapeSvg([point],"geo-target") : "")+'</svg>'+cells+'</div>'+
      '<figcaption>'+ (a.line?.kind==="center"?"二重丸は回転の中心。":a.line?"破線は折り返しの軸。":"")+
      (a.mode==="scale-plot"?"四角い印の位置が先の基準点。": "")+(active?" 太い丸が元の点。横・縦は左下の0から数える。":"")+'</figcaption></figure>';
  }

  const context = () => ({
      button,pointButton,coordinateControls,phaseIndex:state.done.length,
      statsPiles:state.statsPiles||[],statsFrom:state.statsFrom??null,statsOrder:state.statsOrder,statsBack:state.statsBack,solo:solo(), liveRatioModel:ratioVisualStage(), ratioModel:state.ratioModel,
    practice:unitId==="ratio" && mode()==="practice",done:state.done,pick:state.pick,value,grid,pointIndex:pointIndex(),
    caseDraft:state.caseDraft||[],caseRows:state.caseRows||[],statsInteractive:mode()!=="offer"});
  function information() {
    const a=q();
    const adapter=extension(a);
    if (adapter) return adapter.visuals.information(a,phase(),context());
    if (unitId==="circle-area") {
      const size=a.diameter ? "直径 "+a.diameter+" cm" : "半径 "+a.r+" cm";
      const note=a.inner ? "外の半径 "+a.r+" cm、内の半径 "+a.inner+" cm。" :
        a.mode==="scale" ? "元の円の半径 "+a.r+" cm。広げた円の半径はその "+a.factor+" 倍。" :
        size+"。"+(a.den ? (a.den===2?"半円の面積":"円の4分の1の面積")+"を求めます。" : "");
      const formula=phase()==="area" && a.phases.includes("base") ?
        " 横は円周の半分。半径に、半径 × 2 × 3.14 ÷ 2 をかけます。" : "";
      return note+(["fill","quantity","slice","move"].includes(phase())?"":" 円周率は 3.14 とします。")+formula;
    }
    if (a.mode==="shape") return "図形の頂点。横、縦の順で "+a.points.map(([x,y])=>"("+x+", "+y+")").join("、")+"。";
    const {kind,k}=a.line;
    const axis=kind==="diagonal" ? "軸は (0, 0) と (8, 8) を通ります。" :
      kind==="center" ? "回転の中心は ("+k.join(", ")+") です。" :
      "軸は "+(kind==="vertical"?"横 ":"縦 ")+k+" の位置の直線です。";
    const source=a.points[Math.min(pointIndex(),a.points.length-1)];
    return axis+(phase()==="point" || phase()==="distance" ? " 元の点は ("+source.join(", ")+") です。" : "");
  }

  function hintPicture(kind) {
    if (kind==="circle" || kind==="ring" || kind==="scale") {
      const visuals={
        circle:'<path class="geo-filled geo-outline" d="M12 44 H92 V22 H12 Z"/><path class="geo-guide" d="M12 11H92 M5 22V44"/><text x="24" y="10">円周の半分</text><text x="102" y="37">半径</text>',
        ring:'<circle class="geo-filled geo-outline" cx="40" cy="29" r="23"/><circle class="geo-center-hole" cx="40" cy="29" r="12"/><text x="75" y="24">外の面</text><text x="75" y="43">− 内の面</text>',
        scale:'<rect class="geo-filled geo-outline" x="11" y="34" width="19" height="19"/><rect class="geo-filled geo-outline" x="62" y="9" width="44" height="44"/><path class="geo-guide" d="M84 9V53 M62 31H106"/>',
      };
      const captions={circle:"細かく並べたときの長方形の見取り図",ring:"ぬった外側の面から白い内側の面を除く",scale:"縦と横の両方が長くなる見取り図"};
      return '<figure class="geo-figure geo-hint-picture"><svg class="geo-hint-label" aria-hidden="true" viewBox="0 0 143 58">'+
        visuals[kind]+'</svg><figcaption>'+captions[kind]+'</figcaption></figure>';
    }
    if (kind==="kinds") {
      return '<figure class="geo-figure geo-hint-picture"><svg aria-hidden="true" viewBox="0 0 80 76">'+
        lineSvg({kind:"vertical",k:4})+shapeSvg([[2,2],[6,2],[6,6],[2,6]],"geo-shadow")+
        lineSvg({kind:"center",k:[4,4]})+'</svg><figcaption>別の図形。破線で折る。二重丸を中心に半回転する。</figcaption></figure>';
    }
    const [line,source]=kind==="center" ? [{kind:"center",k:[4,5]},[3,2]] :
      kind==="diagonal" ? [{kind:"diagonal",k:0},[0,6]] : [{kind:"vertical",k:2},[1,4]];
    const dest=mirror(source,line);
    return '<figure class="geo-figure geo-hint-picture"><svg aria-hidden="true" viewBox="0 0 80 78">'+
      lineSvg(line)+shapeSvg([source,dest],"geo-axis")+
      shapeSvg([source],"geo-target")+shapeSvg([dest],"geo-center-hole")+
      '</svg><figcaption>別の図で、二点を結ぶ破線の真ん中を確かめよう。</figcaption></figure>';
  }
  function model() {
    if (!state.hint || solo()) return "";
    const a=q(), k=phase();
    const kind=unitId==="circle-area" ? (a.mode==="scale"?"scale":a.inner?"ring":"circle") :
      extension(a)?"":a.mode==="shape"?"kinds":a.line.kind==="center"?"center":a.line.kind==="diagonal"?"diagonal":"linear";
    const more=extension(a)?.visuals.support(a,k);
    const practiceIssue=unitId==="ratio" && mode()==="practice" && k===a.phases.at(-1) ? state.recovery.issue : "";
    const first=clues[state.error] || clues[practiceIssue] || GradeSixWorkedExamples.cue(k) || clues[k] || more?.examples[0];
    return '<aside id="g6-hint-text"><strong>'+["","見るところ","考え方","別の問題の一手","別の問題の解き方"][state.level]+
      '</strong><p>'+(state.level===1?first:more?more.examples[state.level-1]:guides[kind][state.level-2])+'</p>'+
      (state.level>=2?(more?more.visual:hintPicture(kind)):"")+
      (state.level<4?button("more","次のヒント"):"")+button("close","ヒントをとじる")+'</aside>';
  }

  function coordinateControls() {
    const [x,y]=(state.pick||state.cursor||"4,4").split(",").map(Number);
    const field=(id,n)=>'<label>'+id+' <select id="g6-coordinate-'+id+'">'+
      Array.from({length:9},(_,i)=>'<option'+(i===n?' selected':'')+'>'+i+'</option>').join("")+'</select></label>';
    return '<p class="geo-choice" aria-live="polite">'+(state.pick?"置いた点 ("+state.pick.replace(",",", ")+")":"まだ点を置いていません。")+
      '</p><details class="geo-coordinate-picker"><summary>数字で場所を選ぶ</summary><div class="geo-options">'+
      field("横",x)+field("縦",y)+button("coordinates","この場所に置く")+'</div></details>';
  }

  function controls() {
    const a=q(), k=phase(), adapter=extension(a);
    const extra=adapter?.visuals.controls?.(a,k,context(),button);
    if (extra) return extra;
    const options=adapter?.data.options?.(a,k)||choiceLabels[k];
    if (options) return '<div class="geo-options">'+options.map(([id,label])=>
      button("pick-"+id,label,'aria-pressed="'+(state.pick===id)+'"')).join("")+'</div>';
    if (k==="point") return coordinateControls();
    if (k==="fill" || k==="traceAxis") {
      const count=value(k);
      return button("plus",count===4?"最後までできた":k==="fill"?"次の区画をぬる":"目印を進める",count>=4?"disabled":"")+
        ' <output aria-live="polite">'+count+' / 4</output>';
    }
    if (numeric.has(k)) {
      const ratioText=["ratioWrite","scaledRatio","simpleRatio","ratioValue","sideFactor","areaFactor"].includes(k);
      const format=["ratioValue","sideFactor","areaFactor"].includes(k) ? "分数は 2/7、小数は 0.25 のように書けます。" :
        "二つの数を 2:7 のように、コロンでつなぎます。";
      return '<label class="fo-input">答え <input id="g6-value" type="text" inputmode="'+(ratioText?"text":"decimal")+
        '" maxlength="24" autocomplete="off" '+(ratioText?'aria-describedby="g6-entry-help"':"")+'></label>'+
        (ratioText?'<p id="g6-entry-help" class="fo-format">'+format+'</p>':"");
    }
    if (k==="layers" || k==="bundles") {
      const limit=k==="layers"?a.h:a.groups, count=value(k);
      return '<div class="geo-options">'+button("plus",k==="layers"?"一層重ねる":"一組置く",count>=limit?"disabled":"")+
        button("minus",k==="layers"?"一層戻す":"一組戻す",count<=0?"disabled":"")+'</div>';
    }
    if (k==="slice") return '<div class="geo-options">'+Object.entries(chars).map(([id,text])=>
      button(id,text+"4枚",(id==="minus"?value("slice",4)<=4:value("slice",4)>=20)?"disabled":"")).join("")+'</div>';
    if (k==="move") return '<div class="geo-options">'+button("plus","扇形を一枚並べる",value(k)>=a.parts?"disabled":"")+
      button("minus","一枚戻す",value(k)<=0?"disabled":"")+'</div>';
    if (k==="fold") return button("plus",value(k)?"折り返す前に戻す":"折り返して見る");
    return button("plus","90°回す")+' <output aria-live="polite">'+90*value("turn")+'°</output>';
  }

  function body() {
    const a=q(), k=phase();
    const adapter=extension(a);
    const picture=adapter ? adapter.visuals.picture(a,k,context()) : unitId==="shape-symmetry" ? grid() :
      (["slice","move","base","height"].includes(k) || k==="area" && a.phases.includes("base")) ? sectorBoard() : a.mode==="scale"?"":circleDrawing();
    const error=state.error;
    const offer=mode()==="offer";
    const message=error ? solo() && !offer && !["format","empty","ratioFormat","formValue","dimensions"].includes(error) ? "位置や求める量をもう一度確かめよう。" : (clues[error] || adapter?.visuals.support(a,k).examples[0]) :
      state.done.length ? "ここまで合っています。" : "";
    const attempt = offer ? state.draft.replace(/[&<>]/g,char=>({"&":"&amp;","<":"&lt;",">":"&gt;"}[char])) : "";
    const actions=offer ? button("practice","練習する","","primary") :
      '<button id="g6-check" class="primary" type="submit" '+
      ((["fill","traceAxis"].includes(k) && value(k)<4 || ["layers","bundles"].includes(k) && value(k)<measurement.targets[k](a) || k==="caseDemo" && (state.caseDraft||[]).length<scaleCases.slots(a) || relationsStats.rangeKeys.includes(k) && state.pick.split(",").length!==2)?"disabled":"")+'>たしかめる</button>'+
      (solo()?'<a class="back-link" href="#grade/6/'+unitId+'">練習する段階へ</a>':button("hint","ヒント"))+
      button("undo","今の操作を取り消す",state.pick||state.draft||state.amount!==null||state.ratioModel||state.caseDraft?.length||(["balance","sortValues"].includes(k)&&(state.statsPiles?.length||state.statsOrder||state.statsFrom!=null))?"":"disabled");
    return '<form id="g6-form" novalidate><p data-read-question>'+information()+'</p>'+
      '<h3 id="g6-prompt" tabindex="-1">'+prompt()+'</h3>'+picture+(offer?"":controls())+
      (attempt?'<p data-read-question>あなたの 答え　'+attempt+'</p>':"")+
      '<p id="g6-help" role="status"'+(unitId==="ratio" && offer?' tabindex="-1"':"")+'>'+message+'</p><div class="action-row">'+actions+'</div>'+model()+'</form>'+
      (mode()==="practice" && state.recovery.firstAttempt ?
        '<details id="g6-first-attempt"><summary>最初の問題と答えを見る</summary><p></p><p></p><p></p></details>' : "");
  }
  function solved() {
    const a=q();
    const last=state.done.at(-1);
    const adapter=extension(a);
    if (adapter) {
      const explanation=adapter.visuals.solved(a,last.key);
      return explanation?'<p role="status">'+explanation+'</p>':"";
    }
    if (last.key==="area") {
      const r=a.r;
      const expr=a.inner ? "("+r+" × "+r+" − "+a.inner+" × "+a.inner+") × 3.14" :
        r+" × "+r+" × 3.14"+(a.den?" ÷ "+a.den:"");
      return '<p role="status">'+expr+' = '+targets.area(a)+' cm²</p>';
    }
    if (last.key==="factor") return '<p role="status">'+a.factor+' × '+a.factor+' = '+targets.factor(a)+' 倍</p>';
    if (last.key==="classify") return '<p role="status">'+choiceLabels.classify.find(([id])=>id===last.value)[1]+'。</p>';
    if (last.key==="move") return '<p role="status">並べ替えても、扇形の形と枚数は同じなので、面積も同じです。</p>';
    return "";
  }

  function completed() {
    const trackedResults=["circle-area","ratio"].includes(unitId) ? state.results.map(result=>result.retryIndependent&&!result.visits?.length ?
      {...result,retryIndependent:false} : result) : null;
    const count=type=>state.results.filter(result=>result.type===type).length;
    return '<h3 id="g6-prompt" tabindex="-1">この練習はおわり</h3><p>初回に自分でできた問題 '+count("independent")+' 問</p>'+
      '<p>解き直してできた問題 '+count("retry")+' 問 ／ 支援を使ってできた問題 '+count("supported")+' 問</p>'+
      (trackedResults ? SansuPractice.summary(trackedResults) : state.results.some(result=>result.retryIndependent) ?
        '<p>別の 問題で 自分で できたのは '+state.results.filter(result=>result.retryIndependent).length+'問。</p>' : "")+
      (trackedResults && state.results.some(result=>result.retryIndependent&&!result.visits?.length) ?
        '<p>出題履歴のない再確認は、別の問題での自力確認数に含めていません。</p>' : "")+
      '<div class="action-row">'+(unit().stages[stageIndex+1]?'<a class="back-link" href="#'+unitId+'/'+(stageIndex+2)+'">次の段階へ</a>':"")+
      button("restart","もう一度取り組む")+'</div>';
  }
  function render(focus) {
    const wasOpen=host.querySelector(".geo-coordinate-picker")?.open;
    const wasFirstOpen=host.querySelector("#g6-first-attempt")?.open;
    const title=mode()==="practice" ? "ヒントつきの 練習" : stage().title;
    const ratioReview=unitId==="ratio" && mode()==="retry" && state.recovery.repeated;
    const ratioReviewNext=unitId==="ratio" && mode()==="practice" && !phase() && ratioNext().repeated;
    host.innerHTML='<div class="lesson-header"><h2 id="stage-title" tabindex="-1">'+title+'</h2><span class="progress">'+
      (done()?stage().rows.length:state.results.length+1)+' / '+stage().rows.length+' 問</span></div>'+
      '<a class="back-link" href="#grade/6/'+unitId+'">段階をえらぶ</a>'+
      (mode()==="retry"?'<p>'+(ratioReview?"もう一度、自分で":state.recovery.repeated?"復習問題を自分で":"新しい 問題を 自分で")+'</p>':"")+
      (ratioReview || ratioReviewNext ? ratioReviewLink() : "")+
      (done()?completed():phase()?body():'<h3 id="g6-prompt" tabindex="-1">できました</h3>'+solved()+
        ((unitId==="shape-symmetry" || q().mode==="scale-plot") && (q().mode==="shape" || state.done.some(entry=>entry.key==="point")) ? grid() : "")+
        (unitId==="circle-area" && q().phases.at(-1)==="move" ? sectorBoard() : "")+
        (statsPracticeStage() && !mode() ? button(statsPracticeAction(),"別のデータで自分で確かめる","","primary") : "")+
        button("next",ratioReviewNext?"もう一度、自分で":mode()==="practice" ?
          unitId==="circle-area" ? "確認の問題へ" : "新しい 問題へ" : ratioVisualFollowup() ? "別の問題を自分で" : "次へ","",statsPracticeStage()&&!mode()?"":"primary"));
    if (!done() && phase() && !solo() && !mode() && (!state.results.length || rangePractice() && phase()==="rangeEndsA" && q().intro) && !state.done.length) {
      const step=phase(), attempt=state;
      const circleExample=step==="subtract" ? {mode:"ring",r:14,inner:6} : step==="factor" ? {mode:"scale",r:3,factor:3} :
        step==="portion" ? {mode:"portion",r:14,den:4} : step==="radius" ? {mode:"disk",r:14,diameter:28} : {mode:"disk",r:14};
      const plan=unitId==="circle-area" ? {frames:GradeSixWorkedExamples.circle(step,
        (n,moved)=>sectorFigure(n,moved,moved<n,"geo-example-hatch"),circleFigure),seen:[circleAt(circleExample,0)]} :
        GradeSixWorkedExamples.other(unitId,q(),step,mirrorFigure);
      GradeSixWorkedExamples.attach(host.querySelector("#g6-prompt"),plan?.frames,()=>{
        if (state!==attempt || !host.isConnected) return;
        if (!attempt.uses.some(item=>item.phase===step && item.level===1)) attempt.uses.push({phase:step,level:1});
        if (plan.seen) attempt.seen=[...new Set([...(attempt.seen||[]),...plan.seen])];
        save();
      });
    }
    const first=host.querySelector("#g6-first-attempt");
    if(first) {
      first.open=Boolean(wasFirstOpen);
      const attempt=state.recovery.firstAttempt;
      const [context,question,answer]=first.querySelectorAll("p");
      context.textContent=attempt.context;
      question.textContent=attempt.question;
      answer.textContent="あなたの答え "+attempt.input;
    }
    const picker=host.querySelector(".geo-coordinate-picker");
    if (picker) picker.open=Boolean(wasOpen);
    const input=host.querySelector("#g6-value");
    if (input) {
      input.value=state.draft;
      if (state.error) input.setAttribute("aria-invalid","true");
    }
    const target=focus && host.querySelector("#"+focus);
    if (target && !target.disabled) target.focus({preventScroll:!["g6-practice","g6-prompt"].includes(focus)});
    else if (focus) host.querySelector("#g6-check")?.focus({preventScroll:true});
  }

  function attempt() {
    const k=phase();
    if (!k || mode()==="offer") return;
    const answer=k==="caseDemo"?(state.caseDraft||[]):k==="caseList"?(state.caseRows||[]):
      k==="balance"?(state.statsPiles?.length?state.statsPiles:q().values):
      board.has(k)?value(k,k==="slice"?4:k==="splitBase"?1:0):numeric.has(k)?state.draft:state.pick;
    const data=extension(q())?.data||geometry;
    const issue=data.check(q(),k,answer,data===relationsStats?state.done.length:pointIndex());
    if (issue) {
      state.error=issue;
      if (!["format","empty","ratioFormat","formValue","dimensions"].includes(issue)) {
        state.misses.push({phase:k,issue});
        if (["circle-area","fraction-distributive","ratio"].includes(unitId) && solo()) {
          SansuPractice.miss(state,issue);
          if(unitId==="circle-area" || unitId==="ratio") state.recovery.firstAttempt ??= {phase:k,input:answer,context:information(),question:prompt()};
        }
      }
      save();
      render(mode()==="offer"?unitId==="ratio"?"g6-help":"g6-practice":numeric.has(k)?"g6-value":"g6-check");
      return;
    }
    state.done.push({key:k,value:answer,...(data===relationsStats?{index:state.done.length}:{})});
    state.statsFrom=null;
    state.statsBack=null;
    Object.assign(state,{draft:"",pick:"",amount:null,error:"",level:0,hint:false,caseDraft:[],caseRows:[]});
    save();
    render(phase() || unitId==="ratio" && mode()==="practice"?"g6-prompt":"g6-next");
  }

  function interact(event) {
    const cell=event.target.closest("[data-cell]");
    if (cell) {
      state.pick=cell.dataset.cell;
      state.cursor=state.pick;
      state.error="";
      save();
      render(cell.id);
      return;
    }
    const trigger=event.target.closest("[data-geometry]");
    if (!trigger) return;
    const action=trigger.dataset.geometry;
    if (action==="practice" || action==="next" && mode()==="practice") {
      const recovery=unitId==="circle-area" ?
        SansuPractice.advance(state.recovery,offset=>circleAt(originalQuestion(),offset),circleSeen()) :
        unitId==="ratio" ? ratioNext() : SansuPractice.advance(state.recovery);
      state={...fresh(),results:state.results,previous:state.previous,seen:state.seen,recovery};
      if (action==="practice") {
        state.hint=true;
        state.level=1;
        state.uses.push({phase:phase(),level:1});
      }
      save();
      render("g6-prompt");
      return;
    }
    if (action===statsPracticeAction() && statsPracticeStage() && !phase() && !mode()) {
      const history=[...(state.seen||[]),...state.results.flatMap(result=>result.visits||[])];
      const recovery=SansuPractice.advance({mode:"practice",round:1,practice:0},statsAt,history,measurement.ratioOffsets);
      state={...fresh(),results:state.results,previous:state.previous,seen:history,recovery,
        originalStatsEvidence:{uses:state.uses,misses:state.misses}};
    } else if (action==="next" && ratioVisualFollowup()) {
      const recovery=SansuPractice.advance({mode:"practice",round:1,practice:0,firstIssue:state.misses[0]?.issue},ratioAt,ratioSeen(),measurement.ratioOffsets);
      state={...fresh(),results:state.results,previous:state.previous,seen:state.seen,recovery,uses:state.uses,misses:state.misses};
    } else if (action==="next") {
      const {results,uses,misses,previous,seen,recovery} = state;
      const original=state.originalStatsEvidence;
      const type=(statsPracticeStage() && original?original.uses:uses).length || recovery&&!statsPracticeStage()?"supported":
        (original?.misses||misses).length?"retry":"independent";
      const outcome=SansuPractice.outcome(recovery);
      if (statsPracticeStage() && misses.length) outcome.retryIndependent=false;
      const evidence=original?{uses:original.uses,misses:original.misses,confirmationMisses:misses}:{uses,misses};
      const seenRanges=rangePractice()?[...(seen||[]),relationsStats.practiceIdentity(activeQuestion())]:seen;
      state={...fresh(),previous,seen:seenRanges,results:[...results,{type,...evidence,solo:stage().solo,...outcome}]};
    } else if (action==="restart") {
      state={...fresh(),previous:state.results,seen:unitId==="circle-area"?circleSeen():unitId==="ratio"?ratioSeen():
        statsPracticeStage()||rangeStage()?[...(state.seen||[]),...state.results.flatMap(result=>result.visits||[])]:undefined};
    } else if (action==="hint" || action==="more" || action==="close") {
      state.hint=action!=="close";
      if (state.hint) {
        state.level=action==="more"?Math.min(4,state.level+1):Math.max(1,state.level);
        state.uses.push({phase:phase(),level:state.level});
        if(unitId==="ratio" && state.level===4) {
          const examples=extension(q()).visuals.support(q(),phase()).exposures || [];
          state.seen=[...new Set([...(state.seen || []),...examples])];
        }
      }
    } else if (phase()==="barHeight" && /^histogram-height-\d+$/.test(action)) {
      state.amount=Number(action.slice("histogram-height-".length));
      state.error="";
    } else if (action.startsWith("ratio-model-")) {
      state.ratioModel=measurement.changeRatioModel(q(),phase(),state.ratioModel,action);
      if (!state.uses.some(item=>item.phase===phase() && item.kind==="diagram")) state.uses.push({phase:phase(),level:1,kind:"diagram"});
      state.error="";
    } else if (action==="undo") {
      Object.assign(state,{draft:"",pick:"",amount:null,error:"",caseDraft:[],ratioModel:null});
      if (phase()==="balance") Object.assign(state,{statsFrom:null,statsPiles:[],statsBack:null});
      if (phase()==="sortValues") Object.assign(state,{statsFrom:null,statsOrder:null});
    } else if (action==="stats-move-back" && phase()==="balance") {
      state.statsPiles=state.statsBack;
      state.statsBack=null;
      state.statsFrom=null;
      state.error="";
    } else if (action.startsWith("range-point-") && relationsStats.rangeKeys.includes(phase())) {
      const point=Number(action.slice("range-point-".length));
      const ends=state.pick?state.pick.split(","):[];
      if (ends.length===2 || !relationsStats.rangeSeries(q(),phase()).includes(point)) return;
      state.pick=[...ends,point].join(",");
      state.error="";
    } else if (action.startsWith("stats-sort-") && phase()==="sortValues") {
      const position=Number(action.slice("stats-sort-".length));
      const values=[...(state.statsOrder||(value("sortValues")?relationsStats.sorted(q().values):q().values))];
      const source=state.statsFrom??null;
      if (source===null) state.statsFrom=position;
      else {
        [values[source],values[position]]=[values[position],values[source]];
        state.statsOrder=values;
        state.statsFrom=null;
        state.amount=Number(values.every((n,i)=>i===0 || values[i-1]<=n));
      }
      state.error="";
    } else if (action.startsWith("stats-pile-")) {
      const position=Number(action.slice("stats-pile-".length));
      const piles=state.statsPiles?.length?[...state.statsPiles]:[...q().values];
      const source=state.statsFrom??null;
      state.error="";
      if (source===position) state.statsFrom=null;
      else if (source!==null) {
        state.statsBack=[...piles];
        piles[source]--;
        piles[position]++;
        state.statsPiles=piles;
        state.statsFrom=null;
      } else if (piles[position]>0) state.statsFrom=position;
      else state.error="emptyPile";
    } else if (action.startsWith("case-card-")) {
      const row=state.caseDraft||[];
      const current=q();
      if (row.length>=scaleCases.slots(current)) return;
      const options=scaleCases.cardsAt(current,row.length);
      const chosen=options[Number(action.slice("case-card-".length))];
      if (chosen===undefined || current.type!=="product"&&row.includes(chosen)) return;
      state.caseDraft=[...row,chosen];
      state.error="";
    } else if (action==="case-add") {
      const row=state.caseDraft||[], rows=state.caseRows||[];
      const current=q();
      state.error=!scaleCases.validCase(current,row)?"caseInvalid":
        rows.some(previous=>scaleCases.caseKey(current,previous)===scaleCases.caseKey(current,row))?"caseDuplicate":"";
      if (state.error) state.misses.push({phase:phase(),issue:state.error});
      else {
        state.caseRows=[...rows,row];
        state.caseDraft=[];
      }
    } else if (action==="case-pop") {
      state.caseRows=(state.caseRows||[]).slice(0,-1);
      state.error="";
    } else if (action==="coordinates") {
      state.pick=host.querySelector("#g6-coordinate-横").value+","+host.querySelector("#g6-coordinate-縦").value;
      state.cursor=state.pick;
      state.error="";
    } else if (action.startsWith("pick-")) {
      state.pick=action.slice(5);
      state.error="";
    } else {
      const k=phase();
      const step=action==="plus"?1:-1;
      const old=value(k,k==="slice"?4:k==="splitBase"?1:0);
      state.amount=["fold","align","overlay","compareView"].includes(k)?1-old:k==="turn"?(old+1)%4:old+step*(k==="slice"?4:1);
      state.error="";
    }
    save();
    const afterCard=action.startsWith("case-card-") ?
      (state.caseDraft.length===scaleCases.slots(q()) ? (phase()==="caseList"?"g6-case-add":"g6-check") :
        "g6-case-card-"+scaleCases.cardsAt(q(),state.caseDraft.length)
          .findIndex(card=>q().type==="product"||!state.caseDraft.includes(card))) : "";
    render(action==="next"||action==="restart"||action===statsPracticeAction()?"g6-prompt":action==="more"&&state.level===4?"g6-close":
      action==="hint"?(state.level===4?"g6-close":"g6-more"):action==="close"?"g6-hint":
      action==="undo" && numeric.has(phase())?"g6-value":
      action.startsWith("range-point-") && state.pick.includes(",")?"g6-check":
      afterCard?afterCard:action==="case-add"&&!state.error?"g6-case-card-0":trigger.id);
  }

  function arrow(event) {
    const cell=event.target.closest("[data-cell]");
    const offset={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,1],ArrowDown:[0,-1]}[event.key];
    if (!cell || !offset) return;
    event.preventDefault();
    const [x,y]=cell.dataset.cell.split(",").map(Number);
    const [u,v]=[x+offset[0],y+offset[1]];
    if (u<0 || v<0 || u>bounds || v>bounds) return;
    cell.tabIndex=-1;
    const next=host.querySelector("#g6-cell-"+u+"-"+v);
    next.tabIndex=0;
    next.focus();
    state.cursor=u+","+v;
    save();
  }

  function route(app,id,index,focus) {
    unitId=id;
    stageIndex=index;
    app.innerHTML='<section class="lesson-panel fo-lesson geo-lesson"></section>';
    host=app.firstElementChild;
    if (!stage()) {
      const records=read(key());
      host.innerHTML='<a class="back-link" href="#grade/6">6年生の目次へ</a><h2 id="stage-title" tabindex="-1">'+
        unit().title+'</h2><ul class="group-menu">'+unit().stages.map(({title,rows},i)=>
          '<li><a href="#'+unitId+'/'+(i+1)+'">'+title+'</a> <small>'+(records[i]?.results.length||0)+' / '+rows.length+' 問</small></li>').join("")+'</ul>';
      if (focus) host.querySelector("#stage-title").focus();
      return null;
    }
    const saved=read(key())[index];
    state=saved || fresh();
    if(unitId==="ratio") {
      const restored=SansuPractice.restore(state.recovery,ratioAt,ratioSeen(),measurement.ratioOffsets);
      if (restored!==state.recovery) {
        state.recovery=restored;
        save();
      } else if (!saved) save();
    }
    if(unitId==="circle-area" && state.recovery && originalQuestion()) {
      const first=mode()==="offer" && !state.recovery.round && state.draft ?
        {phase:phase(),input:state.draft,context:information(),question:prompt()} : null;
      state.recovery=restoreCircleRecovery(originalQuestion(),state.recovery,circleSeen(),first);
      save();
    }
    host.addEventListener("click",interact);
    host.addEventListener("keydown",arrow);
    host.addEventListener("submit",event=>{event.preventDefault();attempt();});
    function edit(event) {
      if (event.target.id!=="g6-value" || event.isComposing) return;
      state.draft=event.target.value;
      state.error="";
      event.target.removeAttribute("aria-invalid");
      host.querySelector("#g6-help").textContent="";
      host.querySelector("#g6-undo").disabled=!state.draft&&!state.ratioModel;
      save();
    }
    host.addEventListener("input",edit);
    host.addEventListener("compositionend",edit);
    render(focus?"stage-title":"");
    return index;
  }

  return {route,spoken,units};
})();
