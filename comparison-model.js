"use strict";

const ComparisonModel = (() => {
  const types = new Set(["times","timesWalk","timesKnown","timesUnknown","classify","table","bars","drawBars","barAid"]);
  const known = p => types.has(p?.kind);
  function describe(p) {
    if (!known(p)) return "";
    if (p.kind==="table") return p.names.map((name,i)=>name+"は "+p.values[i]+p.unit).join("。");
    if (!["bars","drawBars","barAid"].includes(p.kind)) return "";
    const intervalCounts = p.names.map((name,i)=>name+(p.kind==="drawBars"&&p.category===i?"は まだ かいて いません":
      "の 棒は 0から "+p.values[i]/p.scale+"区間")).join("。");
    return (p.table ? describe(p.table)+"。" : "")+"たて軸は 0から "+p.maxTicks*p.scale+p.unit+"までを "+p.maxTicks+"区間に 分けています。"+intervalCounts+"。";
  }

  function table(p) {
    return '<table class="cp-table"><caption>'+p.title+'</caption><thead><tr><th scope="col">なかま</th><th scope="col">数（'+p.unit+
      '）</th></tr></thead><tbody>'+p.names.map((name,i)=>'<tr><th scope="row">'+name+'</th><td>'+p.values[i]+'</td></tr>').join("")+
      '</tbody></table>';
  }

  function classify(p,{active,marked,guide,button}) {
    const values = GraphData.tally({names:p.names,pictures:p.items},p.items.map((_,i)=>i<marked));
    const current = p.items[marked];
    const cards = p.items.slice(marked).map((kind,i)=>'<span class="cp-card"'+(i===0?' data-current':"")+'>'+p.names[kind]+'</span>').join("");
    const choices = p.names.map((name,i)=>button("mark-"+i,name,' data-mark="'+i+'"'+(guide&&i===current?' data-guide':"")));
    if(!active || marked===p.target) return (active?"<p>分けおわったよ。</p>":"")+table({...p,values});
    return '<div class="cp-classification"><p>いまの カード <strong>'+p.names[current]+'</strong></p><div class="cp-cards" aria-label="のこりの カード">'+
      cards+'</div><div class="ns-options">'+choices.join("")+'</div></div>'+table({...p,values});
  }

  function tapes(p,{active,marked,guide,marker}) {
    const unknownBase = p.kind==="timesUnknown";
    const unknownLong = p.kind==="timesKnown";
    const unit = '<span class="cp-tape-piece" aria-hidden="true"></span>';
    const unitLabel = p.unit || "cm";
    const top = unknownBase ? '<span class="cp-tape-piece cp-unknown">？</span>' : unit;
    const bottom = Array.from({length:p.factor},(_,i)=>active ?
      marker(i,(i+1)+"つ目の まとまり",{active:true,marked:i<marked,guide:guide&&i===marked}) : unit);
    return '<div class="cp-tapes" style="--parts:'+p.factor+'"><p>'+p.a+'　'+(unknownBase?"？":p.base)+" "+unitLabel+(p.unit?"":"（1倍）")+"</p>"+
      '<div class="cp-tape cp-tape-base">'+top+'</div><p>'+p.b+'　'+(unknownLong?"？":(p.long??p.base*p.factor))+" "+unitLabel+"</p>"+
      '<div class="cp-tape">'+bottom.join("")+'</div>'+
      (active?'<p>しるしを つけた 長さ '+marked+'つ分</p>':"")+'</div>';
  }

  function chart(p,{selected,button,chartStep,barGuide}) {
    const draw=p.kind==="drawBars";
    const reference=p.kind==="barAid";
    const active=Boolean(chartStep)||draw&&!p.example;
    const ticks=Array.from({length:p.maxTicks+1},(_,i)=>i);
    const offset=i=>i*100/p.maxTicks+"%";
    const columnCenter=i=>(i+0.5)*100/p.names.length+"%";
    const opts=ticks.map(i=>{
      const value=i*p.scale;
      const label=draw||i===0||i===p.maxTicks||reference ?
        '<span class="cp-tick-caption">'+value+'</span>':"";
      const target=draw&&!p.example?button("option-"+i,value,
        ' data-option="'+i+'" style="left:'+columnCenter(p.category)+'" aria-label="'+p.names[p.category]+"を "+value+p.unit+
        'の 高さにする" aria-pressed="'+(selected===i)+'"',"quiet-button cp-tick-button"):"";
      return '<div class="cp-tick" style="--offset:'+offset(i)+'">'+label+target+'</div>';
    }).join("");
    const bars=p.names.map((_,i)=>{
      const height=draw&&i===p.category?(selected??0)*p.scale:i===p.omit?0:p.values[i];
      return '<div class="cp-bar-slot"'+(draw&&i===p.category?' data-edit-bar':"")+'><span class="cp-bar" style="--height:'+
        height/(p.maxTicks*p.scale)*100+'%"></span></div>';
    }).join("");
    const intervals=chartStep==="scale"?ticks.slice(1).map(i=>button("bar-guide-"+i,"↕",
      ' data-bar-guide="'+i+'" style="--offset:'+offset(i-0.5)+'" aria-label="下から '+i+
      ' ばんめの 目盛りの 間" aria-pressed="'+(barGuide===i)+'"',"quiet-button cp-interval-button")).join(""):"";
    const exampleGuide=p.exampleInterval??barGuide;
    const band=(chartStep==="scale"||p.exampleInterval)&&exampleGuide?
      '<span class="cp-spacing-band" style="--offset:'+offset(exampleGuide-1)+';--height:'+offset(1)+'" aria-hidden="true"></span>':"";
    const barRead=chartStep==="read"?barGuide:p.exampleRead;
    const sight=barRead!=null?'<span class="cp-sight" style="--offset:'+offset(p.values[barRead]/p.scale)+
      ';--width:'+columnCenter(barRead)+'" aria-hidden="true"></span>':"";
    const names=p.names.map((name,i)=>chartStep==="read"?button("bar-guide-"+i,name,
      ' data-bar-guide="'+i+'" aria-pressed="'+(barGuide===i)+'"',"quiet-button cp-name-button"):
      '<span'+(draw&&i===p.category?' data-edit-bar':"")+'>'+name+'</span>').join("");
    const prompt=draw&&!p.example?p.names[p.category]+"の 列で、棒の 先に する 高さを 押そう。":
      chartStep==="scale"?"たての 線と 線の 間を 一つ 押そう。":
      chartStep==="read"?"名前を 押すと、棒の 先から 左へ 線が のびるよ。":"";
    const status=draw&&!p.example&&selected!=null?p.names[p.category]+"の 棒を "+selected*p.scale+p.unit+"に したよ。":
      chartStep==="scale"&&barGuide?"青い ところは 線と 線の 間、一つ分。":
      chartStep==="read"&&barGuide!=null?p.names[barGuide]+"の 棒は 0から "+p.values[barGuide]/p.scale+"区間。":"";
    return (p.table?table(p.table):"")+'<figure class="cp-chart"'+(active?' data-action-cue="tap"':"")+
      ' style="--columns:'+p.names.length+';--max-ticks:'+p.maxTicks+'"><figcaption>'+p.title+'（'+p.unit+'）</figcaption>'+
      (prompt?'<p class="cp-chart-cue">'+prompt+'</p>':"")+
      '<div class="cp-plot'+(draw?" cp-draw":"")+(chartStep==="scale"?" cp-scale":"")+(reference?" cp-reference":"")+'">'+opts+
      '<div class="cp-bars" aria-hidden="true">'+bars+'</div>'+band+intervals+sight+'</div>'+
      '<div class="cp-chart-names">'+names+'</div>'+(active?'<p class="cp-chart-status" role="status">'+status+'</p>':"")+'</figure>';
  }

  function render(p,context) {
    if (!known(p)) return "";
    if (p.kind==="classify") return classify(p,context);
    if (p.kind==="table") return table(p);
    if (p.kind.startsWith("times")) return tapes(p,context);
    return chart(p,context);
  }

  function nextMark(p,marked) {
    return p.kind==="classify" ? p.items[marked] : marked;
  }
  return {known,render,describe,nextMark};
})();
