"use strict";

const GradeSixVolumeRatioVisuals = (() => {
  const {labels,positions,area,volume,targets,ratioOrder,ratioIdentity}=GradeSixVolumeRatioData;
  const names={a:"ア",b:"イ",c:"ウ"};
  const shapeName={rect:"長方形",triangle:"三角形",trapezoid:"台形",notch:"角を切り取った長方形",cylinder:"円",half:"半円"};
  const earlier=(ctx,k)=>ctx.done.find(field=>field.key===k)?.value;

  function information(q,key,ctx) {
    if (q.mode==="ratio") {
      const [left,right]=labels(q);
      const order=q.reverse?right+"、"+left:left+"、"+right;
      if (q.phases.includes("bundles")) return "一組は "+left+" "+q.a+" こ、"+right+" "+q.b+" こ。"+
        "同じ組を "+q.groups+" 組。比は "+order+" の順です。";
      if (key==="pairedAmount") return left+" と "+right+" の比は "+q.a+":"+q.b+"。"+(q.given==="left"?left:right)+" は "+q.amount+" こです。";
      if (q.total) {
        const parts=earlier(ctx,"partsTotal"), one=earlier(ctx,"onePart");
        return "合わせて "+q.total+" こ。"+left+" と "+right+" に "+q.a+":"+q.b+" で分けます。"+
          (parts?" 全部で "+parts+" こ分。":"")+(one?" 一つ分は "+one+" こ。":"") +
          (key==="leftShare"?" 求めるのは"+left+"の数。":key==="rightShare"?" 求めるのは"+right+"の数。":"");
      }
      if (q.phases.includes("scaledRatio")) return left+" と "+right+" の比は "+q.a+":"+q.b+"。"+q.groups+" 倍にした場合を考えます。";
      return q.labels ? left+" "+q.a+"、"+right+" "+q.b+"。比は "+order+" の順です。" : "元の比は "+q.a+" : "+q.b+" です。";
    }
    const base={
      rect:"底面はたて "+q.a+" cm、横 "+q.b+" cm の長方形。",
      triangle:"底面は底辺 "+q.a+" cm、面の中の高さ "+q.b+" cm の三角形。",
      cylinder:"底面は "+(q.diameter?"直径 "+q.a*2:"半径 "+q.a)+" cm の円。円周率は 3.14。",
      half:"底面は "+(q.diameter?"直径 "+q.a*2:"半径 "+q.a)+" cm の半円。円周率は 3.14。",
      trapezoid:"底面は上底 "+q.upper+" cm、下底 "+q.a+" cm、面の中の高さ "+q.b+" cm の台形。",
      notch:"底面は "+q.a+" cm × "+q.b+" cm の長方形の角から、"+
        (q.cut?q.cut[0]+" cm × "+q.cut[1]+" cm":"小さい長方形")+" を取り除いた形。",
    }[q.shape];
    if (key==="heightFromVolume") return "底面積は "+area(q)+" cm²、体積は "+volume(q)+" cm³。";
    if (key==="baseFaces") return "図の三つの面にア・イ・ウの印があります。"+(q.sideways?"立体は横向きです。":"");
    if (key==="heightLine") return "図の三つの線にア・イ・ウの印があります。"+(q.sideways?"立体は横向きです。":"");
    if (key==="heightChoice") return base+" 立体を横に置きました。";
    return base+" 二つの底面の間の高さは "+q.h+" cm。"+
      (earlier(ctx,"baseArea") || earlier(ctx,"perLayer") ? " 底面積は "+area(q)+" cm²。" : "");
  }

  function solidPicture(q,key,ctx) {
    if (ctx.solo || key==="heightFromVolume") return "";
    const layerKey=q.phases.includes("layers"), count=layerKey?ctx.value("layers"):1;
    // The planar section and its translate are a drawing of the same base.
    const project=([u,v],z=0)=>[64+u*104+v*58,176+u*13-v*38-z];
    const vertices=q.shape==="triangle"?[[0,0],[1,0],[0.35,1]]:
      q.shape==="trapezoid"?[[0,0],[1,0],[0.82,1],[0.22,1]]:
      q.shape==="notch"?[[0,0],[1,0],[1,0.70],[0.70,0.70],[0.70,1],[0,1]]:
      [[0,0],[1,0],[1,1],[0,1]];
    const transform=q.sideways?'transform="rotate(-90 148 112)"':"";
    const curve=q.shape==="cylinder"||q.shape==="half";
    const z=count*(layerKey?108/q.h:108);
    const points=(z=0)=>vertices.map(p=>project(p,z));
    const path=p=>p.map(point=>point.join(",")).join(" ");
    const geo=(p,cls)=>'<polygon class="'+cls+'" points="'+path(p)+'"/>';
    const line=(a,b,cls)=>'<path class="'+cls+'" d="M'+a.join(" ")+" L"+b.join(" ")+'"/>';
    const marked=(pair,choice)=>Boolean(pair?.includes(choice));
    const [topName,bottomName,sideName]=positions(q);
    const selected=key==="baseFaces"?ctx.pick:earlier(ctx,"baseFaces");
    const selectedTop=marked(selected,topName);
    const selectedBottom=marked(selected,bottomName);
    const selectedSide=marked(selected,sideName);
    const top=(selectedTop?"vr-highlight ":"")+"vr-top", bottom=(selectedBottom?"vr-highlight ":"")+"vr-foot", wall=(selectedSide?"vr-highlight ":"")+"vr-wall";
    const back=points(0), front=points(z);
    let solid="";
    if (curve) {
      const half=q.shape==="half";
      const topCurve="M64 "+(151-z)+" a80 25 0 0 1 160 0 "+(half?"Z":"a80 25 0 0 1 -160 0 Z");
      const bottomCurve="M64 151 a80 25 0 0 1 160 0 "+(half?"Z":"a80 25 0 0 1 -160 0 Z");
      const sideCurve="M64 "+(151-z)+" L64 151 "+(half?"L224 151":"a80 25 0 0 0 160 0")+" L224 "+(151-z)+" Z";
      const curvePath=(d,cls)=>'<path class="'+cls+'" d="'+d+'"/>';
      solid=curvePath(sideCurve,wall)+curvePath(bottomCurve,bottom)+curvePath(topCurve,top);
    } else {
      solid=geo(back,bottom);
      if (count>0) {
        for (const i of q.shape==="notch"?[0,1,2,3]:[0,1]) {
          const j=(i+1)%vertices.length;
          solid+=geo([back[i],back[j],front[j],front[i]],wall);
        }
      }
      if (count>0) solid+=geo(front,top);
      if (layerKey) {
        const thickness=108/q.h;
        for (let i=1;i<count;i++) {
          for (const [u,v] of [[[0,0],[1,0]],[[1,0],[1,1]]]) solid+=line(project(u,i*thickness),project(v,i*thickness),"vr-layer");
        }
        for (let i=1;i<q.a;i++) {
          solid+=line(project([i/q.a,0],z),project([i/q.a,1],z),"vr-layer");
          solid+=line(project([i/q.a,0]),project([i/q.a,0],z),"vr-layer vr-stack-grid");
        }
        for (let i=1;i<q.b;i++) {
          solid+=line(project([0,i/q.b],z),project([1,i/q.b],z),"vr-layer");
          solid+=line(project([1,i/q.b]),project([1,i/q.b],z),"vr-layer vr-stack-grid");
        }
      }
      if (selectedBottom) solid+=geo(back,"vr-foot vr-highlight");
    }
    const inputs=key==="baseFaces" || key==="heightLine" || key==="heightChoice";
    const measures=key==="heightLine"||key==="heightChoice";
    const baseTags=[[145,curve?151-z:158-z,topName],[141,curve?183:193,bottomName],[155,131-z/2,sideName]];
    const rays=curve?[[[61,151],[61,151-z]],[[145,151-z],[224,151-z]],[[84,151],[212,151-z]]] :
      [[[57,176],[57,176-z]],[[74,170-z],[151,180-z]],[[88,169],[202,140-z]]];
    const rayTags=rays.map(([a,b],i)=>[(a[0]+b[0])/2,(a[1]+b[1])/2,positions(q)[i]]);
    const tags=(measures?rayTags:baseTags).map(([x,y,id])=>{
      const spot=q.sideways?[148+(y-112),112-(x-148)]:[x,y];
      return '<text class="vr-tag" x="'+spot[0]+'" y="'+spot[1]+'">'+names[id]+'</text>';
    }).join("");
    if (measures) solid+=rays.map(([a,b],i)=>line(a,b,"vr-ray vr-ray-"+i+(ctx.pick===positions(q)[i]?" vr-active-ray":""))).join("");
    const description=layerKey?"厚さ 1 cm の層を "+count+" 層。一辺 1 cm の立方体の区切り。":
      "同じ形の "+shapeName[q.shape]+" 二つと、それらを結ぶ側面。";
    const alt=key==="baseFaces" ? '<details class="vr-describedby"><summary>図の面をことばで確認</summary><p>面 '+
      names[topName]+' は一方の端、面 '+names[bottomName]+' は向かい合う端、面 '+names[sideName]+' は二つの端をつないだ側面。</p></details>' :
      key==="heightLine" ? '<details class="vr-describedby"><summary>図の線をことばで確認</summary><p>線 '+
      names[positions(q)[0]]+' は二つの面の同じ位置を結ぶ線、線 '+names[positions(q)[1]]+' は一方の底面内の線、線 '+
      names[positions(q)[2]]+' はずれた位置を結ぶななめの線。</p></details>' : "";
    return '<figure class="geo-figure vr-solid"><svg role="img" aria-label="'+description+'" viewBox="0 0 290 214">'+
      '<g '+transform+'>'+solid+'</g>'+(inputs?tags:"")+'</svg><figcaption>'+
      (layerKey?"重ねた層 "+count+" / "+q.h+" 層。底面の一目盛りは 1 cm。":"立体の見取り図。大きさの関係は問題の寸法に従います。")+
      '</figcaption>'+alt+'</figure>';
  }

  const tones={
    "赤":["#f4d5d2","#a65751"],"青":["#dcecf9","#547b9c"],"緑":["#e5efe3","#507451"],
    "白":["#f9f9f9","#7d8289"],"黒":["#697887","#303940"],"黄":["#f8e9ba","#957825"],
    "金":["#f8e9ba","#957825"],"銀":["#e7ebef","#677583"],
  };
  const blocks=(n,cls,label="")=>{
    const color=Object.keys(tones).find(key=>label.includes(key));
    const [fill,line]=tones[color]||[];
    const style=fill?' style="--vr-fill:'+fill+';--vr-stripe:'+line+'"':"";
    return '<span class="vr-blocks" aria-hidden="true">'+('<i class="'+cls+'"'+style+'></i>').repeat(n)+'</span>';
  };

  function scaleGroups(q,ctx) {
    const [left,right]=labels(q);
    const groups=ctx.ratioModel?.groups??1;
    const bundle='<div class="vr-bundle">'+blocks(q.a,"vr-left",left)+blocks(q.b,"vr-right",right)+'</div>';
    return '<figure class="geo-figure vr-ratio vr-interactive" data-action-cue="tap">'+
      '<figcaption>一組は上が'+left+'、下が'+right+'。図に同じ組を足そう。</figcaption>'+
      '<div class="vr-strips" aria-hidden="true">'+bundle.repeat(groups)+'</div>'+
      '<div class="geo-options">'+ctx.button("ratio-model-add","同じ組を足す",groups>=q.groups?"disabled":"")+
      ctx.button("ratio-model-remove","一組戻す",groups<=1?"disabled":"")+'</div>'+
      '<p role="status">今は '+groups+' 組。目標は '+q.groups+' 組。</p></figure>';
  }

  function divideTape(q,key,ctx) {
    const [left,right]=labels(q);
    const counting=key==="partsTotal";
    const count=counting?(ctx.ratioModel?.count??1):q.a+q.b;
    const cut=ctx.ratioModel?.count===count?ctx.ratioModel.cut:null;
    const cells=Array.from({length:count},(_,i)=>{
      const group=cut?(i<cut?" vr-left":" vr-right"):"";
      const marker=cut===i+1?" vr-marked":"";
      const attrs='aria-label="'+(i+1)+' ます目の右で区切る" aria-pressed="'+(cut===i+1)+'"';
      return '<span class="vr-tape-cell'+group+marker+'">'+
        (ctx.example||counting||i===count-1?'':ctx.button("ratio-model-cut-"+(i+1),String(i+1),attrs))+'</span>';
    }).join("");
    const actions=ctx.example?"":counting?'<div class="geo-options">'+
      ctx.button("ratio-model-split","分ける数を増やす",count>=24?"disabled":"")+
      ctx.button("ratio-model-merge","分ける数を減らす",count<=1?"disabled":"")+'</div>':
      '<div class="geo-options">'+ctx.button("ratio-model-cut-back","境目を左へ",!cut?"disabled":"")+
      ctx.button("ratio-model-cut-forward","境目を右へ",cut===count-1?"disabled":"")+'</div>';
    const caption=ctx.example?"帯の長さが全体。一本の帯を同じ幅に区切る。":counting?"帯全体を、比の二つの数を合わせた数で等分しよう。":
      left+'の分まで数えて、そこまでの最後のますを押そう。';
    const status=cut?left+' '+cut+' ます、'+right+' '+(count-cut)+' ます。':
      count+' 等分。'+(counting?"":"まだ分け目を選んでいません。");
    return '<figure class="geo-figure vr-ratio vr-interactive" data-action-cue="tap">'+
      '<figcaption>'+caption+'</figcaption><div class="vr-tape-total">全体 '+q.total+' こ</div>'+
      '<div class="vr-equal-tape" style="--parts:'+count+'">'+cells+'</div>'+actions+
      '<p role="status">'+status+'</p></figure>';
  }

  function ratioValueFigure(q,ctx) {
    const [first,last]=ratioOrder(q);
    const [left,right]=labels(q);
    const [frontName,backName]=q.reverse?[right,left]:[left,right];
    const selected=ctx.ratioModel?.reference;
    const enabled=ctx.button && ctx.liveRatioModel && ctx.statsInteractive!==false;
    const max=Math.max(first,last);
    const tape=(id,name,value,position,pattern)=>{
      const content='<span>'+position+' '+name+' '+value+(selected===id&&id==="last"?"　1と見る":"")+'</span>'+
        '<span class="vr-value-bar '+pattern+'" aria-hidden="true" style="width:'+100*value/max+'%"></span>';
      return enabled?ctx.button("ratio-model-reference-"+id,content,'aria-pressed="'+(id===selected)+'"'):
        '<div class="vr-value-row">'+content+'</div>';
    };
    return '<figure class="geo-figure vr-ratio vr-value-reference"'+(enabled?' data-action-cue="tap"':'')+'>'+
      '<figcaption>'+(enabled?"基準の 1と 見る 帯を えらぼう。":"前と 後の 帯の 左はしを そろえて くらべる。")+'</figcaption>'+
      tape("first",frontName,first,"前","vr-left")+tape("last",backName,last,"後","vr-right")+
      (selected?'<p role="status">'+(selected==="last"?
        backName+'を 1と見る。'+frontName+'は その 何倍？　'+first+' ÷ '+last+' ＝ □':
        '後の 量を 1と 見ます。「後」の 帯を えらび直そう。')+'</p>':"")+'</figure>';
  }

  function ratioPicture(q,key,ctx) {
    if (ctx.solo || key==="simpleRatio") return "";
    if (key==="ratioValue") return ratioValueFigure(q,ctx);
    if (ctx.button && ctx.liveRatioModel && key==="scaledRatio") return scaleGroups(q,ctx);
    if (ctx.liveRatioModel && q.phases.includes("partsTotal") && ["partsTotal","onePart","leftShare","rightShare"].includes(key)) {
      return divideTape(q,key,ctx);
    }
    const [left,right]=labels(q);
    const strip=(items,description)=>'<div class="vr-strips" role="img" aria-label="'+description+'">'+items+'</div>';
    if (ctx.practice && key==="ratioWrite") {
      const [first,last]=ratioOrder(q);
      const [firstLabel,lastLabel]=q.reverse?[right,left]:[left,right];
      const [firstStyle,lastStyle]=q.reverse?["vr-right","vr-left"]:["vr-left","vr-right"];
      const diagram=blocks(first,firstStyle,firstLabel)+blocks(last,lastStyle,lastLabel);
      return '<figure class="geo-figure vr-ratio">'+strip('<div class="vr-bundle">'+diagram+'</div>',
        '前の量は'+firstLabel+' '+first+'、後の量は'+lastLabel+' '+last)+
        '<figcaption>前の量は上の'+firstLabel+'。後の量は下の'+lastLabel+'。</figcaption></figure>';
    }
    if (q.phases.includes("bundles")) {
      const repeats=ctx.value("bundles"), model='<div class="vr-bundle">'+blocks(q.a,"vr-left",left)+blocks(q.b,"vr-right",right)+'</div>';
      return '<figure class="geo-figure vr-ratio"><span>一組の見本</span><div class="vr-unit">'+model+
        '</div>'+strip(model.repeat(repeats),repeats+'組の見取り図。一組に'+left+q.a+'、'+right+q.b)+
        '<figcaption>置いた組 '+repeats+' / '+q.groups+'。各組の上が'+left+'、下が'+right+'。</figcaption></figure>';
    }
    if (q.total) {
      return '<figure class="geo-figure vr-ratio"><div class="vr-share">'+blocks(q.a,"vr-left",left)+blocks(q.b,"vr-right",right)+
        '</div><figcaption>全体 '+q.total+'。'+left+'は縦の線のます、'+right+'は斜めの線のます。</figcaption></figure>';
    }
    const rows=[
      {label:left,count:q.a,style:"vr-left"},
      {label:right,count:q.b,style:"vr-right"},
    ];
    if (q.reverse) rows.reverse();
    const [first,last]=rows;
    const diagram=rows.map(({label,count,style})=>blocks(Number(count),style,label)).join("");
    return '<figure class="geo-figure vr-ratio">'+strip('<div class="vr-bundle">'+diagram+
      '</div>',first.label+' '+first.count+'、'+last.label+' '+last.count)+
      '<figcaption>上が'+first.label+'、下が'+last.label+'。</figcaption></figure>';
  }

  const guide={
    solid:[
      "上の面と下の面のように、平行で重ね合わせられる二つの面が底面です。底面に直角に層を重ねます。",
      "体積は一層分をいくつ重ねるかで決まります。1 cm の厚さなら、一層分の立方体の個数は底面積と同じ数です。",
      "別の角柱で底面積が 13 cm²、高さが 4 cm なら、まず厚さ 1 cm の一層分が 13 cm³ です。",
      "底面積 13 cm²、高さ 4 cm の別の角柱。13 cm³ の層が四つなので、13 × 4 = 52 cm³。横向きでも二つの底面に垂直な長さが高さです。",
    ],
    height:[
      "紙の上の上下より、二つの平行な底面を結ぶ向きを見よう。",
      "高さは、一方の底面からもう一方の底面までの垂直な長さです。立体を横に置くと、紙の上では横向きやななめに見えることがあります。",
      "別の例で、底面積が 15 cm²、体積が 90 cm³。厚さ 1 cm ごとの層は 15 cm³ ずつです。",
      "底面積 15 cm²、体積 90 cm³ の別の例。層の数は 90 ÷ 15 = 6。層一つは厚さ 1 cm なので、高さは 6 cm です。",
    ],
    ratio:[
      "比の前に置く量と後に置く量を、問題のことばの順に確かめよう。",
      "同じ組を増やすと、二つの量はどちらも同じ倍になります。比の値は、前の数が後の数の何倍かを表します。",
      "別の組で白い玉が2こ、黒い玉が5こなら、白と黒の順は 2:5 です。",
      "別の例の 2:5 を3組にすると 6:15。前項と後項の両方が3倍です。比の値は 2 ÷ 5 = 0.4 で、6 ÷ 15 でも同じです。",
    ],
    partition:[
      "二つの比の数を足し、全部が同じ大きさの何こ分になるかを考えよう。",
      "全体を細かい同じ大きさのますに分けます。全体の数をそのますの数で割ると、一つ分が見つかります。",
      "別の例で 88 こを 3:1 に分けます。ますの数を合わせると 3 + 1 = 4 です。",
      "別の例の 88 こを 3:1 に分けます。一つ分は 88 ÷ 4 = 22 こ。最初は 22 × 3 = 66 こ、後は 22 × 1 = 22 こ。合計は 88 こです。",
    ],
  };
  const baseGuides={
    triangle:[
      ["三角形の底辺と、底面の中でそれに垂直な高さを探そう。",
        "同じ三角形をもう一つ合わせると、底辺と高さが同じ平行四辺形になります。もとの底面はその半分。",
        "別の三角形で、底辺 8 cm、高さ 3 cm。二つ分なら 8 × 3 = 24 cm²。",
        "底辺 8 cm、高さ 3 cm の三角形は 8 × 3 ÷ 2 = 12 cm²。底面積を出してから柱の高さをかけます。"],
      '<path class="vr-foot" d="M20 76H149V20H20Z"/><path class="vr-top" d="M20 76H149L20 20Z"/><path class="vr-ray vr-ray-0" d="M14 76V20"/>' ,
      "別の三角形。破線の四角形の半分が底面。"],
    round:[
      ["中心からふちまでの長さを使おう。直径が分かるときは半分にします。",
        "まず円全体の面積は半径 × 半径 × 3.14。半円なら、円全体の面積を半分にします。",
        "別の円で直径 22 cm のとき、半径は 11 cm。円全体は 11 × 11 × 3.14。",
        "直径 22 cm の別の円の面積は 379.94 cm²。半円なら 379.94 ÷ 2 = 189.97 cm²。"],
      '<circle class="vr-top" cx="79" cy="49" r="35"/><path class="vr-ray vr-ray-0" d="M79 49H114"/><circle cx="79" cy="49" r="2" fill="#285471"/>' ,
      "別の円。中心から端までの線が半径。"],
    trapezoid:[
      ["上下の平行な二辺と、二辺の間の垂直な長さを確認しよう。",
        "同じ台形をひっくり返して合わせると、上底と下底を足した長さの平行四辺形ができます。",
        "別の台形で上底 3 cm、下底 7 cm、高さ 4 cm。二つ合わせると底辺が 10 cm です。",
        "上底 3 cm、下底 7 cm、高さ 4 cm の別の台形は、(3 + 7) × 4 ÷ 2 = 20 cm²。"],
      '<path class="vr-top" d="M26 76H126L104 24H46Z"/><path class="vr-ray vr-ray-0" d="M65 24V76"/>' ,
      "別の台形。平行な上下の辺に垂直な距離が高さ。"],
    notch:[
      ["切り取る前の長方形と、欠けている長方形を見つけよう。",
        "大きい長方形を補って面積を出し、実際にはない角の長方形の面積だけを引きます。",
        "別の底面で、たて 8 cm、横 9 cm の長方形から 2 cm × 5 cm の角を除きます。広い方は 72 cm²。",
        "別の底面は 8 × 9 − 2 × 5 = 62 cm²。その面積が一層分を決めます。"],
      '<path class="vr-foot" d="M21 74H149V18H21Z"/><path class="vr-top" d="M21 74H149V44H99V18H21Z"/>' ,
      "別の形。破線で囲んだ白い角を引く。"],
  };

  function support(q,key) {
    if (q.mode==="solid" && key==="baseArea" && q.shape!=="rect") {
      const [examples,paths,caption]=baseGuides[q.shape==="cylinder"||q.shape==="half"?"round":q.shape];
      return {examples,visual:'<figure class="geo-figure"><svg aria-hidden="true" viewBox="0 0 170 92">'+
        paths+'</svg><figcaption>'+caption+'</figcaption></figure>'};
    }
    if (q.mode==="ratio" && key==="simpleRatio") {
      return {examples:[
        "小数や分数が入っているときは、両方に同じ数をかけて整数にしよう。",
        "両方が整数になってから、前項と後項を同じ公約数で割ると、大小の関係を保って簡単にできます。",
        "別の例の 0.45 : 0.75。両方を100倍すると 45 : 75 です。",
        "別の例の 0.45 : 0.75 は 45 : 75。同じ15で割ると 3 : 5。もう1以外の同じ整数では割れません。",
      ],visual:'<figure class="geo-figure vr-ratio"><div class="vr-share">'+blocks(3,"vr-left")+blocks(5,"vr-right")+
        '</div><figcaption>別の図。同じ大きさのますに直してから、両方のますを数えます。</figcaption></figure>'};
    }
    const kind=q.mode==="solid"?
      (["heightLine","heightChoice","heightFromVolume","baseFaces"].includes(key)?"height":"solid"):
      q.total?"partition":"ratio";
    const visual=kind==="solid"||kind==="height" ?
      '<figure class="geo-figure"><svg aria-hidden="true" viewBox="0 0 175 100">'+
      '<path class="vr-wall" d="M29 33 L102 47 L141 28 L141 61 L102 82 L29 68 Z"/>'+
      '<path class="vr-top" d="M29 33 L70 14 L141 28 L102 47 Z"/><path class="vr-layer" d="M29 45 L102 59 L141 39 M29 57 L102 71 L141 50"/>'+
      '<path class="vr-ray vr-ray-0" d="M18 33 V68"/></svg><figcaption>別の立体。ななめの線とは別に、同じ底面の間の高さを見る。</figcaption></figure>':
      '<figure class="geo-figure vr-ratio"><div class="vr-share">'+blocks(kind==="partition"?3:2,"vr-left")+
      blocks(kind==="partition"?1:5,"vr-right")+'</div><figcaption>別の例。線の模様で二つの量を分け、同じ大きさのますを数える。</figcaption></figure>';
    const exposures=kind==="ratio" ? [ratioIdentity({a:2,b:5,phases:["ratioValue"]})] : [];
    return {examples:guide[kind],visual,exposures};
  }

  function solved(q,key) {
    if (q.mode==="solid" && key==="volume") return area(q)+" × "+q.h+" = "+volume(q)+" cm³";
    if (q.mode==="solid" && key==="heightFromVolume") return volume(q)+" ÷ "+area(q)+" = "+q.h+" cm";
    if (q.mode==="solid" && key==="heightChoice") return "向きが変わっても、二つの底面に垂直な長さが高さです。";
    if (q.mode==="ratio" && key==="ratioValue") return ratioOrder(q).join(" ÷ ")+" = "+targets.ratioValue(q);
    if (q.mode==="ratio" && q.total) return "全体は "+targets.partsTotal(q)+" こ分。一つ分は "+targets.onePart(q)+" こ。";
    return "";
  }

  return {
    supports:q=>["solid","ratio"].includes(q.mode), information,
    picture:(q,k,ctx)=>q.mode==="solid"?solidPicture(q,k,ctx):ratioPicture(q,k,ctx),
    partitionExample:(q,cut)=>divideTape(q,"onePart",{example:true,ratioModel:{count:q.a+q.b,cut}}),
    support, solved,
  };
})();
