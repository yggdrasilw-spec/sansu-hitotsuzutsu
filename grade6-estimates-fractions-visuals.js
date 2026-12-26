"use strict";

const GradeSixEstimatesFractionsVisuals = (() => {
  const d=GradeSixEstimatesFractionsData;
  const done=(ctx,key)=>ctx.done.find(r=>r.key===key)?.value;
  const symbol=(q,n)=>n+" "+d.unit(q);
  function information(q,key,ctx) {
    if (q.mode==="estimate") {
      const height=q.volume&&key!=="heightMeasure"?"。高さ "+q.height+" cm の間、底面と同じ形が続きます":"";
      const guide=q.intro&&key==="coverInner"?"　境界の線より中に収まる方を選ぼう。":"";
      return q.name+"。一ますの一辺は "+q.scale+" cm"+height+"。"+guide;
    }
    const [base,compared]=d.role(q);
    const a=q.base+" "+q.unit, b=d.compared(q)+" "+q.unit, ratio=q.num+"/"+q.den+" 倍";
    if (key==="baseRole") return "「"+compared+"」を「"+base+"」の何倍かで表します。";
    if (["baseValue","baseExpression"].includes(key)||key==="takeParts"&&q.phases.includes("baseValue")) {
      return "「"+compared+"」は "+b+"。これは「"+base+"」の "+ratio+" です。";
    }
    if (["timesExpression","timesValue","reverseTimes"].includes(key)) {
      return "前の量「"+base+"」は "+a+"。後の量「"+compared+"」は "+b+"。"+
        (key==="reverseTimes"?" 後の量を 1 と見ます。":" 前の量を 1 と見ます。");
    }
    return "「"+base+"」は "+a+"。「"+compared+"」はその "+ratio+" です。";
  }

  function estimatePicture(q,key,ctx) {
    const x=31,y=13,step=23,w=q.width*step,h=q.depth*step;
    const selected=ctx.pick||done(ctx,"coverOuter")||done(ctx,"coverInner");
    const plot=(a,b)=>[x+a*step,y+b*step].join(",");
    const outline=(q.triangle?[[0,.5],[.45,0],[q.width-.26,.05],[q.width*.66,q.depth*.26],[q.width*.37,q.depth*.54],[.28,q.depth-.47],[0,q.depth-.19]]:[[0,.9],[.72,.16],[q.width-.9,0],[q.width,.85],[q.width-.12,q.depth-.75],
      [q.width-.66,q.depth],[.63,q.depth-.07],[.11,q.depth-.72]]).map(([a,b])=>plot(a,b)).join(" ");
    const grid=Array.from({length:q.width+1},(_,i)=>"M"+(x+i*step)+" "+y+"v"+h)
      .concat(Array.from({length:q.depth+1},(_,j)=>"M"+x+" "+(y+j*step)+"h"+w)).join(" ");
    const bounding=["lowerMeasure","upperMeasure","estimateValue","estimateReason"].includes(key);
    const shape=(kind,triangular)=>{
      const inner=kind==="inner";
      if (triangular) {
        const points=inner?[[1,1],[q.width-2,1],[1,q.depth-2]]:[[0,0],[q.width,0],[0,q.depth]];
        return '<polygon class="ef-'+kind+'" points="'+points.map(([a,b])=>plot(a,b)).join(" ")+'"/>';
      }
      const inset=inner?step:0;
      return '<rect class="ef-'+kind+'" x="'+(x+inset)+'" y="'+(y+inset)+'" width="'+(w-2*inset)+'" height="'+(h-2*inset)+'"/>';
    };
    const rectangles=bounding?shape("inner",q.triangle)+shape("outer",q.triangle):
      selected==="inner"||selected==="outer"?shape(selected,q.triangle):
      selected==="triangle"||selected==="rectangle"?shape("outer",selected==="triangle"):"";
    const bracket='<path class="ef-bracket" d="M'+x+' '+(y+h+4)+'v10 m0 -5h'+(key==="outerLength"?w:step)+' m0 -5v10"/>'+
      '<text x="'+(x+(key==="outerLength"?w:step)/2)+'" y="'+(y+h+26)+'">'+(key==="outerLength"?"横":q.scale+" cm")+'</text>'+
      (key==="outerDepth"?'<text x="15" y="'+(y+h/2)+'">たて</text>':"");
    const height=q.volume?'<path class="ef-bracket" d="M'+(x+w+11)+' '+(y+5)+'v'+(h-10)+' m-4 0h8 m-8 '+(10-h)+'h8"/>'+
      '<text x="'+(x+w+27)+'" y="'+(y+h/2)+'">'+(key==="heightMeasure"?q.height+" cm":"高さ")+'</text>':"";
    return '<figure class="geo-figure ef-estimate"><svg role="img" aria-label="方眼は横 '+q.width+' ます、たて '+q.depth+' ます。一ますの一辺 '+q.scale+' cm。'+(q.triangle?"外側の三角形は方眼全体の横とたてを使い、内側の三角形の底辺と高さはともに3ます短くなります。":"内側の長方形は境界から一ますずつ内側。")+''+
      (q.volume?" 高さ "+q.height+" cm。":"")+'" viewBox="0 0 '+(w+87)+' '+(h+44)+'"><polygon class="ef-shape" points="'+outline+'"/><path class="ef-grid" d="'+grid+'"/>'+rectangles+bracket+height+
      '</svg><figcaption>'+(q.volume?"上から見た底面。右の印は、底面と別に測る高さ。":"上から見た、色が付いた面。")+
      (bounding?" 点線は内側、外枠は外側の目安。":selected==="inner"?" 点線の形は境界の内側。":selected==="outer"?" 太い線は全体を囲む形。":"")+'</figcaption></figure>';
  }

  function fractionPicture(q,key,ctx) {
    const phases=["baseRole","splitBase","takeParts","comparedValue"];
    if (!phases.includes(key)||ctx.solo) return "";
    const role=d.role(q);
    const taking=key==="takeParts"||done(ctx,"takeParts");
    const n=key==="splitBase"?ctx.value(key,1):taking?q.den:0;
    const k=key==="takeParts"?ctx.value(key,0):done(ctx,"takeParts")||0;
    const total=Math.max(q.den,q.num)+2, width=190/total, start=68, reference=width*q.den;
    const base='<rect class="ef-base" x="'+start+'" y="21" width="'+reference+'" height="19"/>';
    const lines=Array.from({length:Math.max(0,n-1)},(_,i)=>{
      const x=start+reference*(i+1)/n;
      return '<path class="ef-tick" d="M'+x+' 21v19"/>';
    }).join("");
    const pieces=Array.from({length:k},(_,i)=>'<rect class="ef-piece" x="'+(start+i*width)+'" y="56" width="'+width+'" height="19"/>').join("");
    const labels='<text x="33" y="34">もと</text><text x="33" y="69">後の量</text>';
    const baseline='<path class="ef-bracket" d="M'+(start+reference)+' 15v64"/><text x="'+(start+reference)+'" y="12">1</text>';
    return '<figure class="geo-figure ef-fractions"><svg viewBox="0 0 277 88" role="img" aria-label="もとの帯は '+d.role(q)[0]+
      '。'+(n?"もとを "+n+" 等分。":"")+(taking?"後の帯に "+k+" 個を置いた。":"")+'">'+baseline+base+lines+pieces+labels+
      '</svg><figcaption>'+(key==="baseRole"&&ctx.pick?"「"+role[ctx.pick==="first"?0:1]+"」を 1 に選びました。":
        taking?"もとの帯の右端が 1。並べた一つ分は、もとの帯を等分した一つ分と同じ長さです。":"もとの帯全体を 1 として見ます。")+'</figcaption></figure>';
  }
  function controls(q,key,ctx,button) {
    if (!d.board.includes(key)) return null;
    const split=key==="splitBase", n=ctx.value(key,split?1:0), limit=Math.max(q.den,q.num)+2;
    return '<div class="geo-options">'+button("plus",split?"分ける数を1増やす":"一つ分を置く",n>=limit?"disabled":"")+
      button("minus",split?"分ける数を1減らす":"一つ分を戻す",n<=(split?1:0)?"disabled":"")+'</div>'+
      '<output class="ef-count" aria-live="polite">'+n+(split?" 等分":" 個")+'</output>';
  }

  const hints={
    area:[
      "境界の線より中に入る形と、全体を囲う形を比べよう。",
      "たてと横の長さを測ります。両方をかけると面積。外側は広め、内側はせまめになります。",
      "別の例。一ますの一辺が 5 cm なら、横2ますは 10 cm。たて3ますは 15 cm。",
      "別の横2ます、たて3ますは 10 × 15 = 150 cm²。内側の値と外側の値の間なら、元の形の面積をおよそで表せます。",
    ],
    volume:[
      "底面の広さと、底面から上までの高さを分けて見よう。",
      "形が途中で変わらないときは、底面を長方形で見積もり、高さをかけます。面積の単位は cm²、体積は cm³ です。",
      "別の箱で底面を 15 cm²、高さを 2 cm と見積もると、厚さ1 cmの層が2つ重なります。",
      "別の箱の 15 cm² × 2 cm は 30 cm³。内側と外側で底面を見積もれば、体積の小さい方と大きい方の目安が求まります。",
    ],
    fraction:[
      "どちらの量を 1 と見るか、先に確かめよう。",
      "分母の数で 1 を等分し、分子の数だけ集めます。何倍かを求めるときは、比べる量をもとの量で割ります。",
      "別の例。もとが 18 cm なら、3等分した一つ分は 6 cm。二つ分を集めます。",
      "別の例では、18 cm の 2/3 は 12 cm。12 cm が 2/3 に当たるなら、12 ÷ 2/3 で 18 cm に戻れます。",
    ],
  };
  function support(q) {
    if (q.triangle) return {examples:["先が細くなる向きと、いちばん広い辺を見よう。","三角形は、横を底辺、たてを高さとして、同じ長方形の半分で面積を求められます。","別の三角形の底辺は 9 cm、高さは 4 cm。9 × 4 の半分を考えます。","別の三角形の面積は 9 × 4 ÷ 2 = 18 cm²。内側と外側の三角形を別々に見積もります。"],visual:'<figure class="geo-figure ef-hint"><svg aria-hidden="true" viewBox="0 0 160 74"><rect x="27" y="10" width="104" height="51" class="ef-inner"/><path d="M27 10H131L27 61Z" class="ef-outer"/></svg><figcaption>同じ底辺と高さの長方形を半分にします。</figcaption></figure>'};
    const kind=q.mode==="estimate"?q.volume?"volume":"area":"fraction";
    const diagram={
      area:'<rect class="ef-outer" x="36" y="9" width="65" height="53"/><rect class="ef-inner" x="46" y="19" width="45" height="33"/><text x="69" y="40">内側</text><text x="124" y="38">外側</text>',
      volume:'<path class="ef-grid" d="M30 25l64 -14 24 15 -63 14z m0 0v31l25 13 63 -14V26 M55 40v29"/><path class="ef-bracket" d="M125 26v29"/><text x="69" y="31">底面と同じ面</text><text x="142" y="45">高さ</text>',
      fraction:'<rect class="ef-base" x="42" y="12" width="90" height="16"/><path class="ef-tick" d="M72 12v16 M102 12v16"/><rect class="ef-piece" x="42" y="38" width="30" height="16"/><rect class="ef-piece" x="72" y="38" width="30" height="16"/><text x="20" y="24">1</text><text x="20" y="50">2/3</text>',
    };
    return {examples:hints[kind],visual:'<figure class="geo-figure ef-hint"><svg aria-hidden="true" viewBox="0 0 160 74">'+diagram[kind]+
      '</svg><figcaption>別の見本で、測るところと量の対応を確かめよう。</figcaption></figure>'};
  }
  function solved(q,key) {
    if (["estimateValue","estimateReason"].includes(key)) return symbol(q,d.lower(q))+" から "+symbol(q,d.upper(q))+" の間が、およその値の目安です。";
    if (key==="baseValue") return d.compared(q)+" ÷ ("+q.num+"/"+q.den+") = "+q.base+" "+q.unit+"。";
    if (key==="comparedValue") return q.base+" × "+q.num+"/"+q.den+" = "+d.compared(q)+" "+q.unit+"。";
    if (key==="timesValue") return d.compared(q)+" ÷ "+q.base+" = "+q.num+"/"+q.den+"。";
    if (key==="reverseTimes") return q.base+" ÷ "+d.compared(q)+" = "+q.den+"/"+q.num+"。";
    return "";
  }
  return {supports:q=>q.mode==="estimate"||q.mode==="fraction-scale",information,
    picture:(q,k,ctx)=>q.mode==="estimate"?estimatePicture(q,k,ctx):fractionPicture(q,k,ctx),controls,support,solved};
})();
