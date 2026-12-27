"use strict";

const GradeFivePracticeFour = (() => {
  const isTask=item=>item?.model?.family==="practice-four";
  const sorted=values=>[...new Set(values)].sort((a,b)=>a-b);
  const wrapped=html=>'<div class="written-help g5-practice-model" aria-live="polite">'+html+'</div>';
  const fraction=(mark,n,d)=>{
    const cells=Array.from({length:d},(_,i)=>'<span'+(i<n?' class="g5-practice-filled"':'')+'></span>').join("");
    return '<div><p>'+mark+'　'+n+'/'+d+'</p><div class="g5-practice-bar" style="--parts:'+d+'" aria-hidden="true">'+cells+'</div></div>';
  };

  const decimalProperty=m=>m.kind==="decimal-swap" || m.kind==="decimal-group";

  function draw(m,s) {
    if(decimalProperty(m))return wrapped('<p data-read-question>いまの 式　'+(s.selected===1?m.after:m.before)+'</p>');
    if(m.kind==="fraction-meanings"){
      return wrapped(m.descriptions.map((text,i)=>'<div><p>'+["ア","イ","ウ"][i]+'　'+text+'</p>'+
        (s.selected===i?fraction([
          "1mを "+m.d+"等分。色は "+m.n+"こ分",
          m.n+"本の 1mを、1本ずつ "+m.d+"等分。1人は "+m.n+"こ分",
          "全部の 花 "+m.d+"本を 1と 見る。色は 赤い 花 "+m.n+"本分",
        ][i],m.n,m.d):"")+'</div>').join(""));
    }
    if(m.kind==="diffden-order"){
      const d=s.selected;
      const common=d&&d%m.b===0&&d%m.d===0;
      return wrapped(fraction("左",common?m.a*d/m.b:m.a,common?d:m.b)+fraction("右",common?m.c*d/m.d:m.c,common?d:m.d)+
        (d&&!common?'<p>その 数では 両方を 同じ 大きさに 分けられません。</p>':""));
    }
    if(m.kind==="match-measures"){
      const result=m.count*m.factor;
      const a=s.selected===result?result+" "+m.small:m.count+" "+m.large;
      const b=m.units+" "+m.small;
      return wrapped('<p>左　'+(m.flip?b:a)+'</p><p>右　'+(m.flip?a:b)+'</p>'+
        (s.selected!==undefined&&s.selected!==result?'<p>1 '+m.large+' は '+m.factor+' '+m.small+'。何つ分かを たしかめよう。</p>':""));
    }
    if(m.kind==="quantity-expression"){
      const parts=s.parts||[];
      return wrapped('<p>1袋分の 個数 × 袋の 数</p><p>'+[parts[0]??"□",parts[1]??"□"].join(" × ")+'</p>'+
        (s.mistake?'<p>いま 置くのは '+(parts.length?"袋の 数":"1袋分の 個数")+'です。</p>':""));
    }
    return wrapped('<p>［1袋分 × 袋の 数］ ＋ ばらの 個数</p>'+
      (s.selected===undefined?"":'<p>式で 選んだ 数　'+m.terms[s.selected]+'</p>'));
  }

  function ready(item,s) {
    const m=item.model;
    if(decimalProperty(m))return s.selected===1;
    if(m.kind==="fraction-meanings")return (s.seen||[]).length===3;
    if(m.kind==="diffden-order")return Boolean(s.selected&&s.selected%m.b===0&&s.selected%m.d===0);
    if(m.kind==="match-measures")return s.selected===m.count*m.factor;
    if(m.kind==="quantity-expression")return s.parts?.[0]===m.each&&s.parts?.[1]===m.count;
    return s.selected===m.asked;
  }

  function controls(item,s,button) {
    if(!isTask(item))return "";
    const m=item.model;
    const tool=(value,label,i)=>button("pc-op-"+i,label,' data-geometry="'+value+'"');
    const reset=Object.keys(s).length?button("pc-reset","操作を もどす",' data-geometry="reset"'):"";
    if(ready(item,s))return '<div class="written-tools">'+reset+'</div>';
    let guide,values,labels;
    if(m.kind==="fraction-meanings"){
      const names=["長さ","商","割合"];
      return '<p>それぞれの 図を 開いて、同じ 分け方か たしかめよう。</p>'+
        '<div class="written-tools">'+names.map((label,i)=>tool(i,label,i)).join("")+reset+'</div>';
    }
    if(decimalProperty(m)){
      guide="かけ算の 式を 動かして くらべよう。";
      values=[1];
      labels=[m.kind==="decimal-group"?"先に かける 2つを 変える":"左と 右の 数を 入れかえる"];
    } else if(m.kind==="diffden-order"){
      guide="両方に 使える 同じ 分母を 選ぼう。";
      values=m.guided?[m.common]:sorted([m.b,m.d,m.common,m.b+m.d]);
      labels=values.map(n=>n+"等分");
    } else if(m.kind==="match-measures"){
      const correct=m.count*m.factor;
      guide=m.count+" "+m.large+" を "+m.small+" に 直そう。";
      values=m.guided?[correct]:sorted([m.count,correct,m.factor+m.count]);
      labels=values.map(n=>n+" "+m.small);
    } else if(m.kind==="quantity-expression"){
      const parts=s.parts||[];
      guide=parts.length?"袋の 数を 置こう。":"1袋分の 個数を 置こう。";
      values=m.guided?[parts.length?m.count:m.each]:sorted([m.each,m.count]);
      labels=values.map(String);
    } else {
      guide="式の 中から、聞かれた 数を 押そう。";
      values=m.guided?[m.asked]:[0,1,2];
      labels=values.map(i=>String(m.terms[i]));
    }
    return '<p>'+guide+'</p><div class="written-tools">'+values.map((n,i)=>tool(n,labels[i],i)).join("")+reset+'</div>';
  }

  function act(s,action,m) {
    if(action==="reset")return {};
    const selected=Number(action);
    if(m.kind==="fraction-meanings")return {selected,seen:[...new Set([...(s.seen||[]),selected])]};
    if(m.kind==="quantity-expression"){
      const parts=s.parts||[];
      const expected=parts.length?m.count:m.each;
      if(selected!==expected)return {...s,mistake:true};
      return {parts:[...parts,selected]};
    }
    return {selected};
  }

  return {isTask,draw,ready,controls,act};
})();
if(typeof module!=="undefined")module.exports=GradeFivePracticeFour;
