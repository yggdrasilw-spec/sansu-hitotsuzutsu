"use strict";

const DecimalFractionModel=(()=>{
  const kinds=new Set(["decimalColumns","decimalAlignment","decimalBorrow","decimalTrade","decimalRemove",
    "fractionPartition","fractionPartitionAid","fractionCut","fractionPieces","fractionPair","fractionAxis","fractionWalk","fractionPlus","fractionMinus"]);
  const known=p=>kinds.has(p?.kind);
  const describe=p=>p?.kind==="fractionAxis" ? "0から 1までが "+p.count+
    "つに 分かれています。三角は 左から "+p.index+"つ目の 間の 先です。" : "";
  function columns(p){
    const names=p.kind==="decimalColumns"?
      '<tr><th scope="col"></th><th scope="col">1の 位</th><th scope="col">小数点</th><th scope="col">0.1の 位</th></tr>':"";
    const showPoint=v=>p.kind!=="decimalAlignment"||v%10!==0;
    const nums=[p.a,p.b].map((v,i)=>'<tr aria-label="'+(i?"下の 数":"上の 数")+'"><td>'+(i?p.op:"")+
      '</td><td>'+Math.floor(v/10)+'</td><td class="df-point">'+(showPoint(v)?".":"")+'</td><td>'+(showPoint(v)?v%10:"")+'</td></tr>').join("");
    return '<table class="df-columns" aria-label="たてに そろえた 小数">'+(names?'<thead>'+names+'</thead>':"")+'<tbody>'+nums+'</tbody></table>';
  }
  function decimalMotion(p,{active,marked,guide,marker,button}){
    const done=active ? marked : p.target;
    if(p.kind==="decimalBorrow"){
      const tool=active&&!done?button("mark-0","1つを 0.1に 分ける",' data-mark="0"'+(guide?' data-guide':"")):"";
      return '<p>1が '+(p.whole-done)+'こ、0.1が '+(p.count+done*10)+'こ</p>'+tool;
    }
    const added=p.kind==="decimalTrade"&&done===10;
    const remaining=active?p.count:p.count-done;
    const tokens=Array.from({length:remaining},(_,i)=>marker(i,"左から "+(i+1)+"つ目の 0.1",{
      active,marked:active&&i<done,guide:guide&&i===done&&i<p.target,symbol:p.kind==="decimalRemove"?"×":"✓",
    })).join("");
    const rest=p.count-done;
    const status=done===p.target ?
      '1が '+(p.whole+Number(added))+'こ、0.1が '+rest+'こ' :
      '1が '+p.whole+'こ、0.1が '+p.count+'こ。印 '+done+'こ';
    return (!active&&added?"<p class='df-trade'>0.1が 10こ → 1が 1こ</p>":"")+'<div class="df-tokens" role="group" aria-label="0.1の まとまり">'+tokens+'</div><p>'+status+'</p>';
  }

  function partition(p){
    const total=2*p.d;
    const cuts=Array.from({length:p.d-1},(_,i)=>(i+1)*2);
    const equal=FractionData.widths(total,cuts);
    const uneven=FractionData.widths(total,[cuts[0]+1,...cuts.slice(1)]);
    const shown=p.reverse?[uneven,equal]:[equal,uneven];
    const annotate=p.kind==="fractionPartitionAid";
    return '<div class="df-pair">'+shown.map((widths,i)=>
      '<div><p>'+(i?"下":"上")+'の 帯</p><div class="df-band" aria-label="左から '+widths.join("、")+'ます">'+
      widths.map(w=>'<span style="--piece:'+w+'">'+(annotate?w+"ます":"")+'</span>').join("")+'</div></div>').join("")+'</div>';
  }

  function nextMark(p,marked){
    if(p.kind==="fractionPlus")return p.a+marked;
    if(p.kind==="fractionMinus")return p.a-1-marked;
    return p.kind==="fractionCut"?2*(marked+1)-1:null;
  }
  function arithmeticBand(p,{active,marked,guide,marker}){
    const plus=p.kind==="fractionPlus";
    const current=p.a+(plus?marked:-marked);
    const tiles=Array.from({length:p.d},(_,i)=>marker(i,(i+1)+"つ目の 部分"+(i<current?"、色あり":"、空き"),{
      active,marked:i<current,guide:guide&&marked<p.target&&i===nextMark(p,marked),
    })).join("");
    return '<p>1を '+p.d+'等分。今は '+current+'つ分。</p><div class="df-band" role="group" aria-label="等分した 帯">'+tiles+'</div>';
  }

  function band(p,{active,marked,guide,marker}){
    const count=active?marked:p.n;
    const tiles=Array.from({length:p.d},(_,i)=>marker(i,(i+1)+"つ目の 部分",{
      active,marked:i<count,guide:guide&&i===marked&&i<p.n,
    })).join("");
    return '<div class="df-band" role="group" aria-label="1 mを '+p.d+'等分、印 '+count+'">'+tiles+'</div>';
  }
  function cut(p,{active,marked,guide,button}){
    const count=2*p.d-1;
    const ticks=Array.from({length:count},(_,i)=>{
      const set=i%2===1&&i<2*marked;
      const label="左から "+(i+1)+"ますの ところ";
      const attrs=(guide&&i===nextMark(p,marked)?' data-guide':"")+(set?' data-cut':"");
      return active ? button("mark-"+i,set?"線":"・",' data-mark="'+i+'" aria-label="'+label+'" aria-pressed="'+set+'"'+attrs,
        "quiet-button df-cut") : '<span class="df-cut"'+attrs+'></span>';
    });
    return '<div class="df-cut-units" style="--cells:'+(count+1)+'" aria-hidden="true">'+"<span></span>".repeat(count+1)+'</div>'+
      '<div class="df-cut-scale" style="--cells:'+(count+1)+'" role="group" aria-label="切る 位置の 候補">'+
      ticks.join("")+'</div><p>入れた 線 '+marked+'本</p>';
  }

  function render(p,context){
    if(!known(p))return null;
    if(p.kind==="decimalColumns"||p.kind==="decimalAlignment")return columns(p);
    if(p.kind.startsWith("decimal"))return decimalMotion(p,context);
    if(p.kind.startsWith("fractionPartition"))return partition(p);
    if(p.kind==="fractionCut")return cut(p,context);
    if(p.kind==="fractionPlus"||p.kind==="fractionMinus")return arithmeticBand(p,context);
    if(p.kind==="fractionPieces")return '<p>ぜんぶで 1 m</p>'+band(p,context);
    if(p.kind==="fractionPair")return '<p>もとの 長さは、どちらも 1 m</p>'+p.items.map(item=>band(item,{...context,active:false})).join("");
    return context.axis(p,context.active,context.marked,context.guide,String);
  }
  return {known,describe,render,nextMark};
})();
