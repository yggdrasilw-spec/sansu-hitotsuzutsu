"use strict";

const GradeThreeOperationModel=(()=>{
  const signed=n=>(n>0?"＋ ":"− ")+Math.abs(n);
  const panel=(body)=>'<div class="g3-ops">'+body+'</div>';
  const done=(context,kind)=>context.completed?.find(step=>step.kind===kind);
  const note=text=>'<p class="g3-ops-note">'+text+'</p>';

  function undo(model,context){
    const {deltas,end,item}=model;
    const undoLast=done(context,"undo-value-1")?.answer;
    const undoFirst=done(context,"undo-value-0")?.answer;
    const current=context.current;
    const choice=current?.kind==="undo-order"?current.options[context.guess] : null;
    const present=[undoFirst??"□",undoLast??"□",end];
    const arrow=(i)=>{
      const active=choice===(i?"あとの 矢印":"はじめの 矢印");
      const focus=context.support&&(current?.kind==="undo-order"?i===1:current?.kind.endsWith("-"+i));
      return '<span class="'+(active||focus?"g3-ops-focus":"")+'">'+signed(deltas[i])+' →</span>';
    };
    return panel('<p>'+item+'の 数</p><div class="g3-ops-track" aria-label="左から はじめ、途中、さいご">'+
      '<span>はじめ<br>'+present[0]+'</span>'+arrow(0)+'<span>途中<br>'+present[1]+'</span>'+arrow(1)+
      '<span>さいご<br>'+present[2]+'</span></div>'+
      (undoLast!==undefined?note("さいごから 途中へ もどしました。"):"")+
      (context.support?note("← さいごから、矢印を 一つずつ 逆に たどります。"):""));
  }

  function expression(model,context){
    const {start,end,delta,item}=model;
    const left=46,right=274;
    const increase=delta>0;
    const begin=increase?left:right, finish=increase?right:left;
    const ticks=Array.from({length:Math.abs(delta)+1},(_,i)=>{
      const x=left+(right-left)*i/Math.abs(delta);
      return '<path d="M'+x+' 36v12"/>';
    }).join("");
    const head=increase?finish-9:finish+9;
    const confirmed=done(context,"expr-sign");
    const picked=confirmed?.options[confirmed.answer]??context.current?.options?.[context.guess];
    const count=done(context,"expr-gap")?.answer??"□";
    const total=done(context,"expr-result")?.answer??"□";
    return panel('<p>'+item+'の 数</p><svg class="g3-ops-line" viewBox="0 0 320 82" role="img" aria-label="丸の '+start+
      'から、'+(increase?"右":"左")+'向きの 矢印で 三角の '+end+'に 移ります。">'+
      '<g class="g3-ops-ticks"><path d="M46 42H274"/>'+ticks+'</g><g class="g3-ops-arrow">'+
      '<path d="M'+begin+' 21H'+finish+' M'+head+' 15L'+finish+' 21L'+head+' 27"/></g>'+
      '<text x="'+begin+'" y="66">● '+start+'</text><text x="'+finish+'" y="66">▲ '+end+'</text></svg>'+
      '<p class="g3-ops-expression">式　'+start+' '+(picked??"□")+' '+count+' ＝ '+total+'</p>'+
      (context.support?note("●が はじめ。矢印の 先の ▲まで、目盛りの 間を 数えます。"):""));
  }

  function metric(model,context){
    const index=Number(context.current?.kind.at(-1)??2);
    const {given,from,to}=model.tasks[index];
    const method=done(context,"metric-method-"+index);
    const picked=method?.options[method.answer]??context.current?.options?.[context.guess];
    const result=done(context,"metric-result-"+index)?.answer??"□";
    return panel('<div class="g3-ops-track"><span>'+given+' '+from+'</span><span class="g3-ops-focus">'+(picked??"")+
      ' →</span><span>'+result+' '+to+'</span></div>'+
      (context.support?'<p class="g3-ops-note">同じ 長さ</p><p>1 cm ＝ 10 mm</p><p>1 m ＝ 100 cm ＝ 1000 mm</p>':""));
  }

  function estimate(model,context){
    const {value,factor}=model, x=n=>16+n*2.88;
    const ticks=Array.from({length:11},(_,i)=>'<path d="M'+x(i*10)+' 36v12"/><text x="'+x(i*10)+'" y="66">'+i*10+'</text>').join("");
    const confirmedLow=done(context,"estimate-lower"),confirmedHigh=done(context,"estimate-upper");
    const point=n=>'<circle cx="'+x(n)+'" cy="42" r="5"/>';
    const current=context.current?.range?Number(context.guess??context.current.range.initial):null;
    const low=done(context,"estimate-low-product")?.answer,high=done(context,"estimate-high-product")?.answer;
    return panel('<p data-read-question>調べる 式　'+value+' × '+factor+'</p>'+
      '<svg class="g3-ops-line" viewBox="0 0 320 82" role="img" aria-label="0から100までの 数直線。'+value+'に 印。">'+
      '<g class="g3-ops-ticks"><path d="M16 42H304"/>'+ticks+'</g><g class="g3-ops-cursor">'+
      [confirmedLow?.answer,confirmedHigh?.answer,current].filter(n=>n!=null).map(point).join("")+'</g>'+
      '<path class="g3-ops-arrow" d="M'+x(value)+' 31v18"/><text x="'+x(value)+'" y="24">'+value+'</text></svg>'+
      (context.support?note("数の 点の 左右で、すぐ となりの 十の 目盛りを さがそう。"):"")+
      (low!==undefined&&high!==undefined?note(low+" ＜ "+value+" × "+factor+" ＜ "+high):""));
  }

  const diagrams={"g3-ops-undo":undo,"g3-ops-expr":expression,"g3-ops-metric":metric,"g3-ops-estimate":estimate};
  return {render:(model,context)=>diagrams[model.kind](model,context)};
})();
