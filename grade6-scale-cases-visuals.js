"use strict";

const GradeSixScaleCasesVisuals = (() => {
  const data=GradeSixScaleCasesData;
  const sourceLabels=["A","B","C"];
  const old=(ctx,key)=>ctx.done.find(entry=>entry.key===key)?.value;
  const shownRow=(q,row)=>row.join(q.type==="order"?" → ":"・");
  const at=(p)=>"("+p[0]+", "+p[1]+")";
  const printable=k=>k===1/3?"1/3":k===2/3?"2/3":String(k);
  function information(q,key,ctx) {
    if (q.mode==="scale-map") return "縮尺は 1 : "+q.den+"。"+(q.real?"実際は "+q.length+" "+q.unit+"。答えの単位は cm。":
      "図の上では "+q.length+" cm。答えの単位は "+q.unit+"。");
    if (q.mode==="scale-plot") {
      const vertex=q.points[ctx.pointIndex];
      return "元の基準点 "+at(q.origin)+" を先の基準点 "+at(q.dest)+" に移します。倍率は "+printable(q.k)+
        "。今の元の点は "+at(vertex)+"。";
    }
    if (q.mode==="scale-pair") {
      if (key==="align"||key==="matchVertex") return "元の図で、点 "+sourceLabels[q.corner]+" に印があります。";
      if (key==="matchEdge") return "元の図の辺 AB に印があります。二つの端を見つけましょう。";
      if (key==="sideFactor") return "元の辺 AB は "+q.points[1][0]+" cm。その対応辺は "+data.targets.matchLength(q)+" cm。";
      if (key==="matchLength") return "元の辺 AB は "+q.points[1][0]+" cm。倍率は "+printable(old(ctx,"sideFactor")??q.k)+"。";
      if (key==="areaFactor") return "辺の長さは元の "+printable(q.k)+" 倍。";
      return q.corner===undefined?"左右の図形を比べましょう。":
        "元の点 "+sourceLabels[q.corner]+" の角と、対応する点 "+q.names[q.corner]+" の角を比べます。";
    }
    const rule=q.type==="order"?"置く順が違うと別の並び。":q.type==="set"?
      (key==="orderRule"?"二つをひと組として選びます。":"選ぶ順は数えません。"):"初めのグループと次のグループから一つずつ選びます。";
    const limits=(q.first?" 最初は "+q.first+" に固定。":"")+(q.omitFirst?" 最初には "+q.omitFirst+" を置けません。":"")+
      (q.avoid?" "+q.avoid.join(" と ")+" の組は選べません。":"");
    const cards="使う札は "+q.cards.join("、")+(q.columns?" と、 "+q.columns.join("、"):"")+"。";
    const sample=key==="caseDemo"?" まず "+shownRow(q,q.sample)+" を作りましょう。":"";
    return q.title+" "+(key==="orderRule"&&q.type==="order"?"役割や場所が決まっています。":rule)+limits+" "+cards+sample;
  }

  function anglePreview(q) {
    const index=q.corner;
    const angle=points=>{
      const [x,y]=points[index], [a,b]=points[(index+1)%points.length], [c,d]=points[(index+2)%points.length];
      const left=[a-x,b-y], right=[c-x,d-y];
      return Math.atan2(Math.abs(left[0]*right[1]-left[1]*right[0]),left[0]*right[0]+left[1]*right[1]);
    };
    const ray=(theta,kind)=>{
      const x=22+62*Math.cos(theta),y=72-62*Math.sin(theta);
      const ax=22+20*Math.cos(theta),ay=72-20*Math.sin(theta);
      return '<path class="'+kind+'" d="M88 72H22L'+x+' '+y+' M42 72 A20 20 0 0 0 '+ax+' '+ay+'"/>';
    };
    return '<div class="sx-angle"><svg aria-hidden="true" viewBox="0 0 94 84">'+
      ray(angle(q.points),"sx-first-ray")+ray(angle(data.transformed(q)),"sx-second-ray")+
      '</svg><p>頂点と一方の辺を重ねました。実線が元の角、破線が先の角です。</p></div>';
  }

  function pairPicture(q,key,ctx) {
    if (["sideFactor","matchLength","areaFactor"].includes(key)) return "";
    const target=data.transformed(q);
    const extent=Math.max(...[...q.points,...target].flat());
    const zoom=99/(extent+1);
    const position=(p,i)=>[15+i*154+zoom*p[0],105-zoom*p[1]];
    const place=(p,i)=>position(p,i).join(",");
    const paired=(ctx.value("align")||old(ctx,"align"))&&["align","matchVertex"].includes(key);
    const focusIndex=q.corner??0;
    const shape=(points,labels,group)=>{
      const centroid=points.reduce(([x,y],[a,b])=>[x+a/3,y+b/3],[0,0]);
      const tag=(p,i)=>{
        const [x,y]=position(p,group);
        const dx=p[0]-centroid[0],dy=p[1]-centroid[1];
        const length=Math.hypot(dx,dy)||1;
        const active=(!group&&i===focusIndex&&["align","matchVertex","overlay","angleRule"].includes(key))||
          (group&&((paired&&i===focusIndex)||ctx.pick===labels[i]&&key==="matchVertex"||
            i===focusIndex&&["overlay","angleRule"].includes(key)));
        return '<circle class="'+(active?"sx-marker":"sx-tip")+'" cx="'+x+'" cy="'+y+'" r="'+(active?4:2)+'"/>'+
          '<text x="'+(x+dx/length*10)+'" y="'+(y-dy/length*10+3)+'">'+labels[i]+'</text>';
      };
      const highlightedEdge=!group&&key==="matchEdge"?[0,1]:null;
      const selectedEdge=group&&key==="matchEdge"&&ctx.pick!==""?Number(ctx.pick):null;
      const ends=highlightedEdge||(selectedEdge===null?null:[selectedEdge,(selectedEdge+1)%3]);
      return '<polygon class="'+(group?"sx-target":"sx-source")+'" points="'+points.map(p=>place(p,group)).join(" ")+'"/>'+
        (ends?'<polyline class="sx-edge" points="'+ends.map(i=>place(points[i],group)).join(" ")+'"/>':"")+
        points.map(tag).join("");
    };
    const guide=paired?'<path class="sx-alignment" d="M'+place(q.points[focusIndex],0)+' L'+place(target[focusIndex],1)+'"/>':"";
    const expanded=(ctx.value("overlay")||old(ctx,"overlay"))&&["overlay","angleRule"].includes(key);
    return '<figure class="geo-figure sx-pair"><div class="sx-pair-labels"><span>元の図</span><span>先の図</span></div>'+
      '<svg aria-hidden="true" viewBox="0 0 308 123">'+shape(q.points,sourceLabels,0)+shape(target,q.names,1)+guide+'</svg>'+
      (expanded?anglePreview(q):"")+
      '<details class="sx-text-diagram"><summary>図をことばで確認</summary><p>元の頂点は '+sourceLabels.map((v,i)=>v+at(q.points[i])).join("、")+
      '。先の頂点は '+q.names.map((v,i)=>v+at(target[i].map(n=>Number(n.toFixed(3))))).join("、")+
      '。それぞれ横、縦の順。二つの図は同じ目盛りです。</p></details></figure>';
  }

  function controls(q,key,ctx,button) {
    if (key==="align"||key==="overlay") {
      const on=ctx.value(key);
      const label=key==="align"?(on?"結んだ線を消す":"点を結ぶ"):(on?"重ねる前に戻す":"角を重ねる");
      return button("plus",label);
    }
    if (!["caseDemo","caseList"].includes(key)) return null;
    const draft=ctx.caseDraft;
    const second=draft.length===1&&q.type==="product";
    const limit=data.slots(q);
    const offered=data.cardsAt(q,draft.length);
    const pickers=offered.map((card,i)=>{
      const disabled=draft.length>=limit||q.type!=="product"&&draft.includes(card)?"disabled":"";
      const guide=q.guide&&key==="caseDemo"&&q.sample[draft.length]===card ? 'data-sx-guide="true"' : "";
      return button("case-card-"+i,card,[disabled,guide].filter(Boolean).join(" "));
    }).join("");
    const separator='<b aria-hidden="true">'+(q.type==="order"?"→":"＋")+'</b>';
    const slots=Array.from({length:limit},(_,i)=>'<span>'+(draft[i]||"空欄")+'</span>').join(separator);
    return '<div class="sx-slots" aria-live="polite">'+slots+'</div>'+
      '<div class="geo-options" role="group" aria-label="'+(second?"次のグループの札":"置く札")+'">'+pickers+'</div>'+
      (key==="caseList"?'<div class="sx-record-controls">'+button("case-add","この場合を記録",draft.length<limit?"disabled":"")+
        button("case-pop","最後の記録を消す",ctx.caseRows.length?"":"disabled")+'</div>':"");
  }

  const rowList=(q,rows)=>'<ol class="sx-records" aria-label="記録された場合">'+
    rows.map(row=>'<li>'+shownRow(q,row)+'</li>').join("")+'</ol>';
  function casePicture(q,key,ctx) {
    if (key==="caseAudit") return rowList(q,q.records);
    const rows=key==="caseList"?ctx.caseRows:old(ctx,"caseList");
    if (!rows && key==="caseCount" && old(ctx,"caseDemo") && q.first) {
      return '<figure class="geo-figure sx-tree"><figcaption>先頭の札 '+q.first+
        ' を置いたあとに残る札</figcaption><ul class="sx-records">'+
        q.cards.filter(card=>card!==q.first).map(card=>'<li>'+card+'</li>').join("")+'</ul></figure>';
    }
    if (!rows) return "";
    if (q.type!=="order" || ctx.solo) return '<p aria-live="polite">記録 '+rows.length+' 件</p>'+rowList(q,rows);
    const bins=q.cards.filter(card=>(!q.first||card===q.first)&&q.omitFirst!==card);
    return '<figure class="geo-figure sx-tree"><figcaption aria-live="polite">記録 '+rows.length+' 件。先頭の札ごとに分けます。</figcaption>'+
      '<ul class="sx-branches">'+bins.map(card=>'<li><strong>'+card+'</strong>'+
        (rows.some(row=>row[0]===card)?rowList(q,rows.filter(row=>row[0]===card)):'<span>記録なし</span>')+'</li>').join("")+'</ul></figure>';
  }
  function picture(q,key,ctx) {
    if (q.mode==="scale-pair") return pairPicture(q,key,ctx);
    if (q.mode==="scale-plot") return ctx.grid();
    if (q.mode==="cases") return casePicture(q,key,ctx);
    return "";
  }

  const guide={
    scale:[
      "角の近くの二本の辺をたどり、元と先で対応する端を見つけます。",
      "二つの点が結びつけば辺も対応します。すべての対応する辺を同じ数倍にして、対応する角が同じなら、形を保って大きさだけが変わります。",
      "別の図で、対応する辺が元 4 cm、先 6 cm なら、長さの倍率は 6 ÷ 4 です。",
      "元の辺 4 cm が 6 cm になる別の拡大図では、倍率は 1.5 倍。元の別の辺が 8 cm なら 12 cm。角の大きさは変わりません。",
    ],
    plot:[
      "基準点から元の点まで、横と縦に何マス動くかを確かめよう。",
      "元の基準点からの横の移動と縦の移動を、同じ倍率にします。先の基準点から、倍率をかけた分だけ動きます。",
      "別の方眼で、基準点から右に2マス、上に1マスなら、2倍で横は右に4マスです。",
      "別の方眼の 2 倍。元の基準点から右に2マス、上に1マスなら、先の基準点から右に4マス、上に2マスの点を置きます。",
    ],
    area:[
      "一つの辺に加え、それと直角な向きの長さも同じ倍率になることを確かめよう。",
      "面積に関わる二方向の長さが、両方とも同じ倍率に変わります。面積に使う長さの倍率を二つかけます。",
      "別の図で、一辺が4倍なら、縦も横も4倍です。",
      "別の図で、長さを4倍にすると、面積は 4 × 4 = 16 倍です。",
    ],
    map:[
      "図で 1 cm が、実際の何 cm を表すか見よう。",
      "図と実際の長さを、まず同じ単位で考えます。実際を求めるときは縮尺の後の数をかけ、図の長さなら割ります。",
      "別の縮尺 1 : 500 の図で 5 cm は、実際に 5 × 500 cm です。",
      "別の縮尺 1 : 500 の図の 5 cm は実際には 2500 cm = 25 m。逆に実際の 25 m を図に戻すと、2500 ÷ 500 = 5 cm です。",
    ],
    order:[
      "一つ目を固定して、二つ目だけを変えて調べてみよう。",
      "最初の札ごとに記録の置き場所を分けます。同じ場所の中で二番目に置ける札を一枚ずつ確かめてから、最初の札を変えます。",
      "別の札 W・Y・Z なら、Wを先頭に固定したとき、W → Y と W → Z の二通りです。",
      "別の札 W・Y・Z の二枚を並べると、Wが先頭のとき2通り、Yが先頭のとき2通り、Zが先頭のとき2通り。全部で6通りです。",
    ],
    set:[
      "同じ二枚を逆に並べた記録がないか確かめよう。",
      "順を数えない場合は、札の種類だけを見ます。一枚目の候補を決めた後、その候補より後に並んでいる札だけを相手にすると二重に数えません。",
      "別の札 W・Y・Z から二枚選ぶとき、W・Y と Y・W は同じ一組です。",
      "別の札 W・Y・Z の組は W・Y、W・Z、Y・Z。逆順の組をもう一度数えないので、3通りです。",
    ],
    product:[
      "初めのグループで一つ決めたら、次のグループの候補を確かめよう。",
      "一つ目ごとに、二つ目の選択を一つずつ分けます。条件で選べない組があるときは、その枝を除きます。",
      "別の例で傘は白と黒、長さは長と短。白には白・長と白・短ができます。",
      "別の例の白・黒の傘と長・短の長さ。白が2通り、黒が2通りで4通り。黒・短を選べない条件なら3通りです。",
    ],
  };
  function support(q,key) {
    const kind=q.mode==="scale-pair"?key==="areaFactor"?"area":"scale":q.mode==="scale-plot"?"plot":q.mode==="scale-map"?"map":q.type;
    const line='<path d="M20 72H62L72 44 M94 72H157L172 30" fill="none" stroke="#335b77" stroke-width="2"/>'+
      '<text x="31" y="87">4 cm</text><text x="112" y="87">6 cm</text>';
    const drawings={
      scale:line,
      plot:'<rect x="15" y="15" width="132" height="64" fill="#fff" stroke="#9aadb7"/><path d="M25 61H65V41 M87 72H138V33" fill="none" stroke="#315b78" stroke-width="2"/><text x="33" y="73">元</text><text x="96" y="84">先</text>',
      area:'<rect x="21" y="47" width="29" height="29" fill="#dcebf9" stroke="#315b78"/><rect x="87" y="16" width="60" height="60" fill="#e6f0e6" stroke="#315b78"/><path d="M117 16V76M87 46H147" fill="none" stroke="#315b78"/>',
      map:'<path d="M20 45H148Z M20 40V50 M148 40V50" stroke="#315b78" stroke-width="2"/><text x="46" y="30">図の長さ</text><text x="30" y="65">実際の長さに直す</text>',
    };
    const cases=q.type==="product"?'<div class="sx-sample-tree"><strong>白</strong><span>白・長<br>白・短</span><strong>黒</strong><span>黒・長<br>黒・短</span></div>':
      q.type==="set"?'<div class="sx-sample-tree"><strong>W</strong><span>W・Y<br>W・Z</span><strong>Y</strong><span>Y・Z</span></div>':
      '<div class="sx-sample-tree"><strong>W</strong><span>W → Y<br>W → Z</span><strong>Y</strong><span>Y → W<br>Y → Z</span></div>';
    const visual=kind in drawings?'<figure class="geo-figure sx-hint-example"><svg aria-hidden="true" viewBox="0 0 183 98">'+
      drawings[kind]+'</svg><figcaption>別の図で、動く向きと長さを確かめよう。</figcaption></figure>':
      '<figure class="geo-figure sx-hint-example">'+cases+'<figcaption>別の題材で場合を分けた例。</figcaption></figure>';
    return {examples:guide[kind],visual};
  }
  function solved(q,key) {
    if (key==="caseCount"||key==="caseList") return "条件に合う場合は "+data.casesFor(q).length+" 通りです。";
    if (key==="caseAudit") {
      const verdict={complete:"重なりもぬけもありません。",duplicate:"同じ場合が二回記録されています。",
        missing:"記録されていない場合があります。",both:"重なっている場合と、記録されていない場合があります。"};
      return verdict[data.targets.caseAudit(q)];
    }
    if (key==="mapLength") return "縮尺の後の数をかけると、実際は "+data.targets.mapLength(q)+" "+q.unit+" です。";
    if (key==="mapReverse") return "実際の長さを cm にそろえ、縮尺の後の数で割ると "+data.targets.mapReverse(q)+" cm です。";
    if (key==="areaFactor") return "縦の倍率と横の倍率をかけ、面積は "+data.targets.areaFactor(q)+" 倍です。";
    if (key==="angleRule"&&!q.stretch) return "辺は同じ倍率で変わり、対応する角の大きさは同じです。";
    return "";
  }
  return {supports:q=>q.mode.startsWith("scale-")||q.mode==="cases",information,picture,controls,support,solved};
})();
