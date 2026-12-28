"use strict";

const GradeSixRelationsStatsVisuals = (() => {
  const d=GradeSixRelationsStatsData;
  const old=(ctx,key)=>ctx.done.find(entry=>entry.key===key)?.value;
  const pickedRow=ctx=>{
    const value=ctx.pick.startsWith("row-")?ctx.pick:old(ctx,"relationPair")||old(ctx,"constantRow");
    return typeof value==="string"&&value.startsWith("row-")?Number(value.slice(4)):null;
  };
  const ordinate=q=>q.form==="inverse"?"y = "+q.k+" ÷ x":q.form==="prop"?"y = "+q.k+" × x":"";
  const labels=q=>q.labels||["横の量","縦の量"];
  const dataText=values=>values.join("、");
  const rows=q=>q.xs.map(x=>[x,d.y(q,x)]);

  function information(q,key,ctx) {
    if (q.mode==="relationship") {
      const [xName,yName]=labels(q);
      const names="x は"+xName+"、y は"+yName+"。";
      if (key==="zeroRelation") return names+" 二つの量は"+(q.form==="prop"?"比例":"反比例")+"します。";
      if (key==="readGraph") return names+" グラフで x = "+q.readX+" の位置を見よう。";
      const picked=old(ctx,"relationPair")||old(ctx,"constantRow");
      const transferFormula=ctx.solo&&key==="plotRelation"?" "+ordinate(q)+" のグラフを考えます。":"";
      const formula=old(ctx,"relationFormula")?" 選んだ式は "+ordinate(q)+"。":"";
      const ask=["constantRow","relationPair","relationY","plotRelation"].includes(key)?" 調べる x は "+q.x+"。":"";
      const selected=picked&&(key!=="relationY"||q.intro)?" 選んだ組は x = "+q.x+"、y = "+d.y(q,q.x)+"。":"";
      return names+transferFormula+formula+ask+selected;
    }
    const text="データ（"+q.unit+"） "+dataText(q.values)+"。";
    if (key==="classBin") return text+" 今入れる値は "+q.values[ctx.phaseIndex]+" "+q.unit+"。";
    if (key==="barHeight" || key==="histFrequency") return text+" 調べる階級は "+d.interval(q,q.bin)+"。";
    if (key==="dotCount") return text+" 点が表す "+q.mark+" "+q.unit+" の回数を調べます。";
    if (d.rangeKeys.includes(key) || key==="rangeGroup" && d.rangeKeys.includes(q.phases?.[0])) return "AとBは同じ目盛りです。単位は "+q.unit+"。";
    if (key==="compareView" || key==="rangeGroup") return "A のデータ "+dataText(q.values)+"。B のデータ "+dataText(q.other)+"。単位は "+q.unit+"。";
    if (key==="evidence") return q.explanation+" "+text;
    if (key==="representative") return text+(q.purpose==="typical"?" 一つだけとても大きい値があります。グループ全体のおおよその様子を、この一つに引っぱられにくい数で伝えたい。":
      "合計を変えずに、全員に同じ量を配ったときの一人分を知りたい。");
    const values=ctx.statsPiles.length?ctx.statsPiles:q.values;
    if (key==="mean" && old(ctx,"balance")) return text+" 移し替えた後は "+dataText(values)+"。";
    if (key==="median" && old(ctx,"sortValues")) return "小さい順（"+q.unit+"） "+dataText(d.sorted(q.values))+"。";
    return text;
  }

  function relationTable(q,key,ctx) {
    const choose=key==="relationPair"||key==="constantRow";
    if (key==="readGraph"||key==="plotRelation"&&ctx.solo) return "";
    const selected=pickedRow(ctx);
    const rendered=rows(q).map(([x,y])=>'<tr'+(selected===x?' class="rs-selected"':"")+'><th scope="row">'+x+'</th><td>'+y+
      '</td>'+(choose?'<td>'+ctx.button("pick-row-"+x,"選ぶ", 'aria-label="x が '+x+'、y が '+y+' の組を選ぶ" aria-pressed="'+(selected===x)+'"')+'</td>':"")+'</tr>').join("");
    return '<table class="rs-table"><caption>x と y の対応</caption><thead><tr><th scope="col">x</th><th scope="col">y</th>'+
      (choose?'<th scope="col">組を選ぶ</th>':"")+'</tr></thead><tbody>'+rendered+'</tbody></table>';
  }

  const lineX=(value,limit)=>30+246*value/limit;
  function doubleLine(q,ctx) {
    const x=pickedRow(ctx);
    if (x===null) return "";
    const now=d.y(q,x), xmax=Math.max(...q.xs,1), ymax=Math.max(...q.xs.map(v=>d.y(q,v)),1);
    const xa=lineX(x,xmax), ya=lineX(now,ymax);
    const ticks=(values,max,row,picked)=>[...new Set([0,...values])].map(v=>
      '<path d="M'+lineX(v,max)+' '+(row-4)+'v8"/>'+
      (v===picked||v===0&&picked<max/3||v===max&&picked<max*0.8?
        '<text x="'+lineX(v,max)+'" y="'+(row+15)+'">'+v+'</text>':"")).join("");
    return '<figure class="geo-figure rs-line-pair"><svg viewBox="0 0 302 90" role="img" aria-label="x の数直線では '+x+
      '、y の数直線では '+now+' に印があります。">'+
      '<g class="rs-axis"><path d="M30 23H280 M30 61H280"/>'+ticks(q.xs,xmax,23,x)+ticks(q.xs.map(v=>d.y(q,v)),ymax,61,now)+
      '<text x="9" y="26">x</text><text x="9" y="64">y</text></g>'+
      '<path class="rs-connection" d="M'+xa+' 23L'+ya+' 61"/>'+
      '<circle class="rs-point" cx="'+xa+'" cy="23" r="4"/><circle class="rs-point" cx="'+ya+'" cy="61" r="4"/>'+
      '</svg><figcaption>表で選んだ一組を、上下の数直線に表しました。</figcaption></figure>';
  }

  function coordinatePicture(q,key,ctx) {
    const draw=key==="readGraph";
    const x=draw?q.readX:q.x;
    const y=d.y(q,x);
    const coord=(u,v)=>[3+u*9,75-v*9];
    const axis=Array.from({length:9},(_,i)=>'<path d="M'+(3+9*i)+' 3V75 M3 '+(3+9*i)+'H75"/>'+
      '<text x="'+(3+i*9)+'" y="81">'+i+'</text>'+(i?'<text x="-1" y="'+(76-i*9)+'">'+i+'</text>':"")).join("");
    const all=rows(q).filter(([a,b])=>a>=0&&a<=8&&b>=0&&b<=8);
    let line="";
    if (draw) {
      const first=q.form==="inverse"?q.k/8:0, last=q.form==="inverse"?8:Math.min(8,8/q.k);
      const guide=Array.from({length:49},(_,i)=>{
        const u=first+(last-first)*i/48;
        return coord(u,d.y(q,u)).join(",");
      });
      line='<polyline class="rs-relation-guide" points="'+guide.join(" ")+'"/>';
    }
    const placed=old(ctx,"plotRelation");
    const marker=draw?[x,y]:placed?placed.split(",").map(Number):null;
    const dot=([a,b],style)=>'<circle class="'+style+'" cx="'+coord(a,b)[0]+'" cy="'+coord(a,b)[1]+'" r="1.6"/>';
    const cells=draw?"":Array.from({length:81},(_,i)=>ctx.pointButton(i%9,8-Math.floor(i/9))).join("");
    return '<figure class="geo-figure"><div class="geo-grid rs-grid"'+(!draw?' role="group" aria-label="方眼。横は x、縦は y。矢印で移動、Enter で点を置く。"':"")+'>'+
      '<svg viewBox="-4 -4 86 86" aria-hidden="true"><g class="rs-grid-marks">'+axis+
      '</g><path class="rs-main-axes" d="M3 3V75H75"/>'+line+
      all.filter(([a])=>draw||a!==x).map(p=>dot(p,"rs-example-dot")).join("")+
      (marker?dot(marker,"rs-point"):"")+'<text class="rs-axis-letter" x="78" y="76">x</text><text class="rs-axis-letter" x="4" y="0">y</text></svg>'+cells+'</div>'+
      '<figcaption>横は x、縦は y。1目盛りは1です。</figcaption>'+
      (draw?'<details class="rs-text-graph"><summary>点をことばで確認</summary><p>横、縦の順で '+all.map(p=>"("+p.join(", ")+")").join("、")+' に点があります。</p></details>':"")+
      '</figure>';
  }

  function relationPicture(q,key,ctx) {
    if (key==="readGraph"||key==="plotRelation") {
      const shown=key==="plotRelation"&&ctx.solo?"":relationTable(q,key,ctx);
      return shown+coordinatePicture(q,key,ctx);
    }
    if (key==="zeroRelation") return ctx.solo?"":relationTable(q,key,ctx);
    if (key==="relationY"&&old(ctx,"relationPair")) return relationTable(q,key,ctx)+doubleLine(q,ctx);
    return relationTable(q,key,ctx)+(ctx.solo?"":doubleLine(q,ctx));
  }

  function histogram(q,key,ctx) {
    const counts=d.hist(q);
    const selected=key==="barHeight"?q.bin:-1;
    const interactive=selected>=0 && ctx.statsInteractive;
    const current=ctx.value("barHeight");
    const visible=counts.map((value,i)=>i===selected?current:value);
    const max=Math.max(5,...counts), width=230/counts.length;
    const svgWidth=286, svgHeight=218, left=34, baseline=176;
    const x=i=>left+i*width;
    const y=n=>baseline-154*n/max;
    const bars=visible.map((n,i)=>'<rect class="'+(selected===i?"rs-bar rs-current":"rs-bar")+'" x="'+x(i)+
      '" y="'+y(n)+'" width="'+width+'" height="'+(baseline-y(n))+'"/>').join("");
    const ticks=q.bounds.map((bound,i)=>'<text x="'+x(i)+'" y="192">'+bound+'</text>').join("");
    const grid=Array.from({length:max+1},(_,n)=>'<path d="M'+left+' '+y(n)+'H264"/><text x="20" y="'+(y(n)+3)+'">'+n+'</text>').join("");
    const active=selected<0?"":'<rect class="rs-edit-column" x="'+x(selected)+'" y="'+y(max)+'" width="'+width+
      '" height="'+(baseline-y(max))+'"/><path class="rs-edit-level" d="M'+x(selected)+' '+y(current)+'h'+width+'"/>';
    const description='階級の度数。低い階級から '+visible.join("、")+' 件。';
    const steps=interactive?Array.from({length:max+1},(_,i)=>{
      const n=max-i;
      return ctx.button("histogram-height-"+n,String(n),'style="left:'+100*x(selected)/svgWidth+
        '%;top:'+100*y(n)/svgHeight+'%;width:'+100*width/svgWidth+
        '%" aria-label="棒を '+n+' 件の目盛りに合わせる" aria-pressed="'+(n===current)+'"',"rs-height-tick");
    }).join(""):"";
    return '<figure class="geo-figure rs-histogram"'+(interactive?' data-action-cue="tap"':"")+'>'+
      '<figcaption>'+(interactive?"点線の列で、度数の目盛りを押そう。":"横は階級、縦は度数（件）。")+'</figcaption>'+
      '<div class="rs-chart"><svg viewBox="0 0 '+svgWidth+' '+svgHeight+'" role="img" aria-label="'+description+'"><g class="rs-axis">'+
      grid+ticks+'<text x="19" y="11">件</text><text x="253" y="210">（'+q.unit+'）</text></g>'+bars+
      '<path class="rs-main-axes" d="M34 22V176H264"/>'+active+'</svg>'+steps+'</div>'+
      (interactive?'<p role="status">'+d.interval(q,q.bin)+'（'+q.unit+'）の棒は '+current+' 件。</p>':"")+'</figure>';
  }

  function dotplot(q,values,min,max,name,{ends=[],active=false,button}={}) {
    const map=d.frequencies(values);
    const point=(v)=>20+(v-min)/Math.max(1,max-min)*246;
    const ticks=Array.from({length:max-min+1},(_,i)=>{
      const t=min+i;
      return '<path d="M'+point(t)+' 58v5"/><text x="'+point(t)+'" y="75">'+t+'</text>';
    }).join("");
    const dots=[...map.entries()].map(([v,count])=>Array.from({length:count},(_,i)=>
      '<circle class="'+(v===q.mark?"rs-point":"rs-example-dot")+'" cx="'+point(v)+'" cy="'+(51-i*9)+'" r="3"/>').join("")).join("");
    const span=ends.length===2?'<path class="rs-range-span" d="M'+point(ends[0])+' 16H'+point(ends[1])+'"/>':"";
    const marks=ends.map(v=>'<path class="rs-range-end" d="M'+point(v)+' 14V57"/>').join("");
    const hitWidth=Math.min(42,246/Math.max(1,max-min));
    const selections=active?[...map.keys()].sort((a,b)=>a-b).map(v=>button("range-point-"+v,
      '<span class="visually-hidden">'+name+'の '+v+' '+q.unit+' の点</span>',
      'aria-pressed="'+ends.includes(v)+'" style="left:'+100*(point(v)-hitWidth/2)/286+'%;width:'+100*hitWidth/286+'%"',
      "rs-range-target")).join(""):"";
    const status=active?'<p role="status">'+(!ends.length?"まず左はしの点を押そう。":
      ends.length===1?"一つ目は "+ends[0]+q.unit+"。次は右はしの点。":
        "選んだ点 "+ends.join("、")+q.unit+"。「たしかめる」を押そう。")+'</p>':"";
    return '<figure class="geo-figure rs-dots'+(d.rangeKeys.includes(q.phases?.[0])?' rs-range-dots':'')+'"'+(active?' data-action-cue="tap"':"")+'>'+
      '<figcaption>'+name+'（'+q.unit+'）</figcaption><div class="rs-chart">'+
      '<svg viewBox="0 0 286 82" role="img" aria-label="'+name+'。データは '+dataText(values)+'。"><g class="rs-axis">'+
      '<path d="M20 58H269"/>'+ticks+'</g>'+span+marks+dots+'</svg>'+selections+'</div>'+status+'</figure>';
  }

  function dotsPicture(q,key,ctx) {
    const everything=[...q.values,...(q.other||[])], min=Math.min(...everything), max=Math.max(...everything);
    if (!q.other) return dotplot(q,q.values,min,max,"データ");
    if (key==="compareView") return ctx.value("compareView") ? dotplot(q,q.other,min,max,"B") : dotplot(q,q.values,min,max,"A");
    return [q.values,q.other].map((series,i)=>{
      const step=d.rangeKeys[i], active=key===step && ctx.statsInteractive;
      const selected=active?ctx.pick:old(ctx,step);
      return dotplot(q,series,min,max,i===0?"A":"B",
        {ends:selected?selected.split(",").map(Number):[],active,button:ctx.button});
    }).join("");
  }

  function assigned(q,ctx) {
    const interactive=ctx.statsInteractive;
    return '<ol class="rs-bins" aria-label="値を入れた階級"'+(interactive?' data-action-cue="tap"':"")+'>'+q.bounds.slice(0,-1).map((_,i)=>{
      const inside=ctx.done.filter(e=>e.key==="classBin"&&e.value===String(i)).map(e=>q.values[e.index]);
      const name=d.interval(q,i)+"（"+q.unit+"）";
      const contents=inside.length?dataText(inside):"まだなし";
      const label='<strong>'+name+'</strong><span>'+contents+'</span>';
      return '<li>'+(interactive?ctx.button("pick-"+i,label,
        'aria-pressed="'+(ctx.pick===String(i))+'" aria-label="'+name+'。入れた値 '+contents+'"'):label)+'</li>';
    }).join("")+'</ol>';
  }

  function balancePicture(q,ctx,locked=false) {
    const piles=ctx.statsPiles.length?ctx.statsPiles:q.values;
    const total=piles.reduce((a,b)=>a+b,0);
    const stack=(count,i)=>{
      const selected=ctx.statsFrom===i;
      const face='<span class="rs-stack" aria-hidden="true">'+("<i></i>").repeat(count)+'</span>'+
        '<strong>箱 '+(i+1)+'</strong><span>'+count+' '+q.unit+'</span>';
      return locked?'<div class="rs-pile">'+face+'</div>':
        ctx.button("stats-pile-"+i,face,'aria-label="箱 '+(i+1)+'、'+count+' '+q.unit+
          '" aria-pressed="'+selected+'"',"rs-pile quiet-button");
    };
    const instructions=locked?"ならした後の、同じ高さを見よう。":ctx.statsFrom===null?
      "積み木を移す元の箱を押そう。":"移す先の箱を押すと、1 "+q.unit+"移ります。";
    const ruler=[0,5,10,15].filter(n=>n<=total).map(n=>'<span style="--tick:'+n+'">'+n+'</span>').join("");
    return '<figure class="geo-figure rs-balance" data-action-cue="tap"><figcaption>'+instructions+'</figcaption>'+
      '<div class="rs-piles" style="--pile-max:'+total+'"><div class="rs-stack-axis" aria-hidden="true">'+ruler+'</div>'+
      piles.map(stack).join("")+'</div>'+
      '<p role="status">合計 '+total+' '+q.unit+'。積み木一つが 1 '+q.unit+'。</p>'+
      (!locked&&ctx.statsBack?ctx.button("stats-move-back","一つ分の移動を戻す"):"")+'</figure>';
  }

  function orderPicture(q,ctx,locked=false) {
    const values=ctx.statsOrder||(locked||ctx.value("sortValues")?d.sorted(q.values):q.values);
    const cards=values.map((n,i)=>locked?'<span>'+n+'</span>':
      ctx.button("stats-sort-"+i,String(n),'aria-label="'+(i+1)+' 番目の札、'+n+' '+q.unit+
        '" aria-pressed="'+(ctx.statsFrom===i)+'"')).join("");
    return '<figure class="geo-figure rs-order" data-action-cue="tap"><figcaption>'+
      (locked?"小さい順の札。真ん中の位置を見よう。":ctx.statsFrom===null?"入れ替えたい札を一枚押そう。":
        "次の札を押すと、二枚の場所が入れ替わります。")+
      '</figcaption><div class="rs-order-cards" aria-label="数札（'+q.unit+'）">'+cards+'</div></figure>';
  }

  function statsPicture(q,key,ctx) {
    if (key==="classBin") return assigned(q,ctx);
    if (key==="barHeight"||key==="histTotal") return histogram(q,key,ctx);
    if (key==="dotCount"||key==="compareView"||key==="rangeGroup"||d.rangeKeys.includes(key)) return dotsPicture(q,key,ctx);
    if (key==="balance") return balancePicture(q,ctx);
    if (key==="mean" && old(ctx,"balance")) return balancePicture(q,ctx,true);
    if (key==="sortValues") return orderPicture(q,ctx);
    if (key==="median" && old(ctx,"sortValues")) return orderPicture(q,ctx,true);
    return "";
  }

  function controls(q,key,ctx,button) {
    if (d.rangeKeys.includes(key)) return '<span class="visually-hidden">図の点が解答欄です。</span>';
    if (key==="relationPair"||key==="constantRow") return '<span class="visually-hidden">表の選ぶボタンが解答欄です。</span>';
    if (key==="plotRelation") return ctx.coordinateControls();
    if (key==="classBin") return '<span class="visually-hidden">値が入る階級の箱を押します。</span>';
    if (key==="balance") return '<span class="visually-hidden">移す元、移す先の順に箱を選ぶと、一つ移ります。</span>';
    if (key==="barHeight") {
      const count=ctx.value(key);
      return '<div class="geo-options">'+button("minus","棒を1下げる",count<=0?"disabled":"")+
        button("plus","棒を1上げる",count>=Math.max(5,...d.hist(q))?"disabled":"")+'</div>';
    }
    if (key==="sortValues") return '<span class="visually-hidden">数札は二枚ずつ入れ替えられます。</span>';
    if (key==="compareView") return button("plus",ctx.value(key)?"A を見る":"B を見る");
    return null;
  }

  const guide={
    inverse:[
      "x が増えたとき、同じ全体をいくつに分けるか考えよう。",
      "反比例では、二つの数をかけた積が同じです。x を2倍にすると y は半分になります。",
      "別の例。24本を2人に分けると12本ずつ。4人に分けると6本ずつ。2 × 12 と 4 × 6 を比べます。",
      "別の例の全体は24本。x 人に分けると一人分は y = 24 ÷ x。0人に分けることはできません。"],
    proportional:[
      "表では、同じ横一列にある二つの数を一組として読もう。",
      "比例では、x が2倍になると y も2倍になります。x が0でない組なら、y ÷ x が同じです。",
      "別の例。1 m で9円なら、2 m で18円。18 ÷ 2 で1 m あたりの数を確かめます。",
      "別の例では y = 9 × x。x が2なら y は18、x が3なら y は27。x が0なら y は0ですが、0 ÷ 0 は計算できません。"],
    graph:[
      "横に x の目盛り、そこから縦に y の目盛りをたどろう。",
      "表の一列と、グラフ上の一点は同じ組を表します。数の順は必ず横の x、縦の y です。",
      "別の方眼で (2, 5) を打つなら、横の2の縦線を探すところから始めます。",
      "別の方眼の (2, 5) は、横に2、そこから縦に5。逆に (5, 2) とすると、別の場所に来ます。"],
    hist:[
      "階級の左端は「以上」、右端は「未満」。境目の値は、右の階級に入ります。",
      "階級ごとに数えた件数が度数です。横に階級の境目、縦に度数を取り、棒の高さで件数を示します。",
      "別の表では「50以上55未満」と「55以上60未満」。55は「55以上」の方だけに入ります。",
      "別のデータ 51、54、55、58、59。最初の階級は2件、次は3件。棒の高さの合計は5件です。"],
    mean:[
      "平均は、全部を同じ量になるよう分けた一つ分です。",
      "多い場所から少ない場所へ移しても合計は変わりません。平均はデータの合計を、データの個数で割ります。",
      "別のデータが 3、6、9 なら、まず合計は 18 です。",
      "別の 3、6、9 は合計18。三つに等しく分けると 18 ÷ 3 = 6。9から3へ3つ移せば、どれも6になります。"],
    median:[
      "中央値は、数を小さい順にしたとき、列の真ん中にある値です。",
      "個数が偶数のときは、中央の二つの値の平均を取ります。全部を足す平均とは見方が違います。",
      "別の 8、2、11、4 を順に並べると 2、4、8、11。中央は 4 と 8 の間にあります。",
      "別の 2、4、8、11 の中央値は (4 + 8) ÷ 2 = 6。列の左右に同じ個数があります。"],
    spread:[
      "同じ位置にある点は、同じ値の個数を表します。",
      "いちばん左の点と右の点の距離が広がりの一つの見方です。最頻値は点の数ではなく、点が最も高く積んである位置の値です。",
      "別の分布 2、4、4、4、9 では、値4の上に点が3つあります。",
      "別の分布 2、4、4、4、9 の最頻値は4。最大値と最小値の差は 9 − 2 = 7 です。"],
    evidence:[
      "調べた人、場所、日だけを、問題文で確かめよう。",
      "集められた範囲では、記録された数を比較できます。調べていない人や別の日については、そのまま言い切れません。",
      "別の観察。月曜日に測った三人の記録が 7分、9分、12分なら、測った範囲はその三人です。",
      "別の観察では、月曜日の三人のうち一人が12分だったと言えます。ほかの日に全員が12分だったかは、この記録では分かりません。"],
  };
  function support(q,key) {
    const kind=q.mode==="relationship"?(key==="plotRelation"||key==="readGraph"?"graph":q.form==="inverse"?"inverse":"proportional") :
      ["classBin","barHeight","histTotal","histFrequency"].includes(key)?"hist":key==="balance"||key==="mean"||q.purpose==="equal"?"mean":
      key==="median"||key==="sortValues"||q.purpose==="typical"?"median":key==="evidence"?"evidence":"spread";
    const sketches={
      inverse:'<text x="18" y="26">x</text><text x="18" y="57">y</text><text x="55" y="26">2</text><text x="108" y="26">4</text><text x="55" y="57">12</text><text x="108" y="57">6</text><path d="M64 31L101 50 M64 50L101 31"/>',
      proportional:'<text x="18" y="25">x</text><text x="18" y="57">y</text><text x="55" y="25">1</text><text x="108" y="25">2</text><text x="55" y="57">9</text><text x="108" y="57">18</text><path d="M62 23H98 M62 55H98"/>',
      graph:'<path d="M25 7V58H130 M25 21H65V58"/><circle class="rs-point" cx="65" cy="21" r="3"/><text x="65" y="69">2</text><text x="13" y="24">5</text>',
      hist:'<rect class="rs-bar" x="27" y="39" width="51" height="20"/><rect class="rs-bar" x="78" y="29" width="51" height="30"/><path d="M25 15V59H133"/><text x="27" y="70">50</text><text x="78" y="70">55</text><text x="129" y="70">60</text>',
      mean:'<text x="45" y="30">3</text><text x="80" y="30">6</text><text x="115" y="30">9</text><path d="M45 36V50 M80 36V50 M115 36V50"/><text x="45" y="67">6</text><text x="80" y="67">6</text><text x="115" y="67">6</text>',
      median:'<path d="M63 28V38H95V28"/><text x="31" y="22">2</text><text x="63" y="22">4</text><text x="95" y="22">8</text><text x="126" y="22">11</text><text x="79" y="54">真ん中</text>',
      spread:'<path d="M22 56H140"/><circle cx="30" cy="51" r="2"/><circle cx="58" cy="51" r="2"/><circle cx="58" cy="43" r="2"/><circle cx="58" cy="35" r="2"/><circle cx="127" cy="51" r="2"/><text x="30" y="67">2</text><text x="58" y="67">4</text><text x="127" y="67">9</text>',
      evidence:'<rect x="23" y="9" width="113" height="54"/><text x="78" y="28">月曜日の三人</text><text x="78" y="48">7・9・12 分</text>',
    };
    return {examples:guide[kind],visual:'<figure class="geo-figure rs-help-figure"><svg viewBox="0 0 155 76" aria-hidden="true">'+
      sketches[kind]+'</svg><figcaption>別の例で、数の位置やまとまりを見よう。</figcaption></figure>'};
  }

  function solved(q,key) {
    if (key==="rangeGroup") {
      return [q.values,q.other].map((points,i)=>(i===0?"A":"B")+"の範囲は "+
        Math.max(...points)+" − "+Math.min(...points)+" ＝ "+d.range(points)+q.unit).join("。")+"。";
    }
    if (key==="relationFormula"||key==="relationY") return ordinate(q)+"。";
    if (key==="zeroRelation") return q.form==="prop"?"x が 0 のとき、比例の y は 0。":"0 で割ることができないので、x が 0 のときは y が決まりません。";
    if (key==="mean") return "合計 "+q.values.reduce((a,b)=>a+b,0)+" ÷ "+q.values.length+" = "+d.average(q)+"。";
    if (key==="histTotal") return "各階級の度数を足すと "+q.values.length+" 件です。";
    return "";
  }
  return {supports:q=>q.mode==="relationship"||q.mode==="statistics",information,
    picture:(q,k,ctx)=>q.mode==="relationship"?relationPicture(q,k,ctx):statsPicture(q,k,ctx),controls,support,solved};
})();
