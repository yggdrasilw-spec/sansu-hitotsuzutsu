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

  function assemble(model,context){
    const {completed=[],support=false,current}=context;
    const step=kind=>completed.find(s=>s.kind===kind);
    const tokens=Array.from({length:3},(_,i)=>{
      const chosen=step("assembly-"+i);
      return chosen?chosen.options[chosen.answer]:"▢";
    });
    const legend=model.labels.map((name,i)=>'<div><strong>'+model.marks[i]+'</strong> '+name+'</div>').join("");
    const computing=Boolean(step("assembly-2"));
    const numbers=computing?model.values.map((value,i)=>model.marks[i]+"に 入れる 数は "+value).join("。")+"。":"";
    const line=computing?[step("replace-0")?.answer??tokens[0],tokens[1],step("replace-1")?.answer??tokens[2]].join(" "):"";
    return '<div class="g4bridge-panel"><p data-read-question>'+model.question+'を もとめます。</p>'+
      (model.solo&&!support?'<p data-read-question>'+model.labels.map((name,i)=>name+"を "+model.marks[i]+"と します。").join("")+'</p>':
        '<div class="g4bridge-bags">'+legend+'</div>')+
      (current?.kind==="assembly-0"&&!model.solo?'<p>文に 出てくる 順に、量の しるしと 計算の 記号を 置こう。</p>':"")+
      '<p aria-label="作った 式">'+tokens.join(" ")+'</p>'+
      (computing?'<p data-read-question>'+numbers+'</p><p aria-label="数を 入れた 式">'+line+'</p>':"")+'</div>';
  }

  function render(model,context){
    if(model.kind==="g4bridge-grid") return rectangles(model,context);
    if(model.kind==="g4bridge-symbols") return symbols(model,context);
    if(model.kind==="g4bridge-assemble") return assemble(model,context);
    return check(model,context);
  }
  return {render};
})();
