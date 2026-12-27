"use strict";

const GradeFourConceptBridgeModel=(()=>{
  const panel=(description,body,hint="")=>'<div class="g4bridge" role="group" aria-label="'+description+'">'+
    body+(hint?'<p class="g4bridge-hint">'+hint+'</p>':"")+'</div>';

  function grid(label,width,rows,highlight){
    const squares=Array.from({length:width*rows},(_,i)=>
      '<span'+(highlight&&i<width?' class="g4bridge-mark"':'')+'></span>').join("");
    const caption=label+"　横 "+width+"マス、"+rows+"行";
    return '<div><p>'+caption+'</p><div class="g4bridge-grid" aria-hidden="true" style="--columns:'+width+'">'+
      squares+'</div></div>';
  }

  function rectangles(model,{current,guess,support,solved,guide}){
    const moving=current?.kind==="bridge-rows";
    const rows=moving?Number(guess??(guide||solved?model.after:model.before)):model.after;
    return panel("二つの 長方形",
      '<div class="g4bridge-pair">'+grid("左",model.width,model.before,support)+grid("右",model.width,rows,support)+'</div>',
      support?"強く 色の ついた ところが 1行です。左右の 1行を くらべよう。":"");
  }

  function symbols(model,{current,guess,support,guide,solved}){
    const moving=current?.kind==="bridge-circle-count";
    const marked=moving?Number(guess??(guide||solved?model.names.length-1:0)):0;
    const bags=model.names.map((name,index)=>
      '<span class="g4bridge-bag'+((name==="○"&&(index<marked||support))?' g4bridge-mark':'')+'">'+name+'</span>').join("");
    return panel("タイルが 入った ふくろ",
      '<p>○の ふくろは '+model.circle+'まい　△の ふくろは '+model.triangle+'まい</p>'+
      '<div class="g4bridge-bags">'+bags+'</div>',
      support?"同じ しるしが ついた ふくろには、同じ 数の タイルが 入っています。":"");
  }

  function check(model,{current,support}){
    const comparing=["bridge-revise","bridge-quotient"].includes(current?.kind);
    const bags=Array.from({length:model.group},()=>
      '<span class="g4bridge-bag">'+(support&&current?.kind==="bridge-estimate"?"？":model.proposed)+'まい</span>').join("");
    const recovered=model.proposed*model.group;
    const comparison=comparing?'<p>もとの 全部 '+model.total+'まい　たしかめた 全部 '+recovered+'まい</p>':"";
    const hint=comparing?"二つの 全部の 数を 左から くらべよう。":
      current?.kind==="bridge-estimate"?"空の ふくろ 一つずつに、およその 数を 入れると 考えよう。":
      "ふくろ 一つ分の 数を、ふくろの 数だけ 集めよう。";
    const visual=support?'<div class="g4bridge-bags">'+bags+'</div>':"";
    return panel("同じ 数ずつ 分ける 場面",
      '<p>'+model.total+'まいの カードを '+model.group+'ふくろに 同じ 数ずつ 分けます。</p>'+
      '<p>出した 答えは、1ふくろ '+model.proposed+'まいです。</p>'+visual+comparison,support?hint:"");
  }

  function render(model,context){
    if(model.kind==="g4bridge-grid") return rectangles(model,context);
    if(model.kind==="g4bridge-symbols") return symbols(model,context);
    return check(model,context);
  }
  return {render};
})();
