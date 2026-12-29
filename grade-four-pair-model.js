"use strict";

const GradeFourPairModel = (() => {
  const {symbols,spoken}=GradeFourCalculation;
  const rule=(kind,completed)=>completed.filter(step=>step.kind===kind).at(-1);
  const phrase=m=>m.story ? '<p class="g4pair-story" data-read-question>'+m.story+'</p>' : "";
  const valueFor=(n,unit)=>n==null ? "□ "+unit : n+" "+unit;

  function bar(text,length,max,marks,emphasis,gap){
    const amount=Math.max(0,Math.min(100,length/max*100));
    const stops=marks.map(p=>'<i style="--pos:'+p/max*100+'%"></i>').join("");
    return '<div class="g4pair-row"><strong>'+text+'</strong><div class="g4pair-track" aria-hidden="true">'+
      '<span class="'+(emphasis?"base":"compare")+'" style="--length:'+amount+'%"></span>'+stops+
      (gap ? '<b class="g4pair-overlap" style="--shared:'+gap+'%"></b><b class="g4pair-extra" style="--shared:'+gap+'%">差</b>' : "")+"</div></div>";
  }

  function bars(m,ctx) {
    const {current,completed=[],support=false,guess,solved}=ctx;
    const nominal=1-m.order;
    const picked=current?.kind==="basis"&&Number.isInteger(guess)?guess:null;
    const connected=rule("basis",completed)?.answer;
    const active=picked ?? connected ?? (m.labelBase || support ? nominal : null);
    const amount=current?.kind==="amount" && Number.isInteger(guess) ? guess : rule("amount",completed)?.answer;
    const real=[m.base,m.large],nums=m.order?real:real.slice().reverse();
    const unknown=m.hide==="large" ? m.order : m.hide==="base" ? nominal : null;
    const disclosed=(m.hide==="large" && rule("product",completed)) || (m.hide==="base" && rule("base",completed)) || solved;
    const compareGap=current?.kind==="difference" || rule("difference",completed);
    const highlight=compareGap && (ctx.guide ? ctx.gapMarked || solved : support || solved);
    const ratioShown=support || amount!=null || Boolean(rule("factor",completed)) || disclosed;
    const showingReverse=active===m.order;
    const leftLabel=compareGap || active==null ? "" : "（1つ分）";
    const max=m.hide==="large" ? Math.max(m.large,m.base*7) : m.large;
    return phrase(m)+'<div class="g4pair-bars">'+m.names.map((label,i)=>{
      const length=unknown===i && !disclosed ? amount==null ? 0 : i===m.order ? amount*m.base : m.base : nums[i];
      // When only one length is known, an unfilled outline does not encode the missing answer.
      const positions=!compareGap && i===m.order && ratioShown && !showingReverse ?
        Array.from({length:Math.max(0,(amount??m.rate)-1)},(_,j)=>(j+1)*m.base).filter(at=>at<length) : [];
      const annotation=unknown===i && !disclosed ? valueFor(null,m.unit) : valueFor(nums[i],m.unit);
      return bar(label+(active===i ? leftLabel:"")+"　"+annotation,length,max,positions,active===i,highlight && i===m.order ? 100*m.base/m.large : 0);
    }).join("")+"</div>"+
      (amount!=null&&support ? "<p>"+amount+"つの 帯を つないで あります。</p>" : "");
  }

  function decimalBars(m,ctx){
    const {current,completed=[],guess,support=false,solved}=ctx;
    const active=current?.kind==="basis" ? guess : rule("basis",completed)?.answer;
    const dividing=!m.solo && current?.kind!=="basis" || support;
    const max=m.base*2;
    const ticks=dividing ? Array.from({length:19},(_,i)=>(i+1)*m.base/10) : [];
    const moved=rule("tenths",completed)?.answer ?? (current?.kind==="tenths" ? guess??0 : null);
    const scale=dividing ? '<p>もとの 帯の 10目もりが 1倍です。</p>' : "";
    return phrase(m)+'<div class="g4pair-bars">'+m.names.map((name,i)=>
      bar(name+"　"+m.amounts[i]+" cm"+(active===i ? "（1つ分）" : ""),m.amounts[i],max,i===active ? ticks.slice(0,9) : [],active===i)
    ).join("")+(moved==null || solved ? "" : bar("動かす 帯　"+moved+"目もり",moved*m.base/10,max,ticks,true))+
      scale+"</div>";
  }

  function growth(m,ctx){
    const {current,completed=[],guess,support=false}=ctx;
    return '<div class="g4pair-collection">'+m.pairs.map(({base,compared},i)=>{
      const moved=i===0 && current?.kind==="pair-tenths"?guess??0:null;
      const max=base*2;
      const marks=moved!=null || support?Array.from({length:9},(_,j)=>(j+1)*base/10):[];
      const rate=rule("growth-"+i,completed)?.answer;
      return '<section><h4>'+["ア","イ"][i]+'</h4>'+
        bar("もとの 長さ "+base+" cm",base,max,marks,true)+
        bar("のびた あとの 長さ "+compared+" cm",compared,max,[],false)+
        (moved==null?"":bar("動かす 帯 "+moved+"目もり",moved*base/10,max,[],true))+
        (rate==null?"":"<p>"+compared+" ÷ "+base+" ＝ "+rate+"倍</p>")+"</section>";
    }).join("")+"</div>";
  }

  function pairs(m,ctx){
    const max=Math.max(m.left,m.right)+m.difference;
    return '<div class="g4pair-collection">'+[m.left,m.right].map((n,i)=>{
      const marks=ctx.support || ctx.solved ? [n] : [];
      return '<section><h4>'+["ア","イ"][i]+'</h4>'+
        bar("もとの 長さ "+n+" cm",n,max,[],true)+
        bar("のびた 後 "+(n+m.difference)+" cm",n+m.difference,max,marks,false)+'</section>';
    }).join("")+"</div>";
  }

  function chain(m,ctx){
    const middle=rule("middle",ctx.completed||[]);
    const max=m.a*m.b*m.c;
    const stages=[m.a,m.a*m.b,max];
    const labels=["ア "+m.a+" cm","イ "+(middle ? middle.answer+" cm":"□ cm"),"ウ "+(ctx.solved?max+" cm":"□ cm")];
    return '<p data-read-question>イは アの '+m.b+"倍。ウは イの "+m.c+"倍。</p>"+
      '<div class="g4pair-bars">'+stages.map((n,i)=>bar(labels[i],
        i===0 || i===1 && middle || ctx.support || ctx.solved ? n : 0,max,
        ctx.support && i>0 ? Array.from({length:(i===1?m.b:m.c)-1},(_,j)=>(j+1)*(i===1?m.a:m.a*m.b)) : [],i===0)).join("")+"</div>";
  }

  function expression(t,selected,path="",support=false){
    if(typeof t==="number") return '<span class="g4pair-number">'+t+'</span>';
    const left=expression(t.left,selected,path+"L",support);
    const right=expression(t.right,selected,path+"R",support);
    return '<span class="g4pair-sub '+(t.group?"group ":"")+(support && t.group?"g4pair-group-help ":"")+(selected===path?"focus":"")+'">'+
      (t.group?'（ ':'')+left+' <span class="g4pair-sign">'+symbols[t.op]+'</span> '+right+
      (t.group?' ）':'')+'</span>';
  }

  function ordered(m,ctx){
    const {current,completed=[],support=false,guess,solved}=ctx;
    const stage=m.states[current?.index ?? m.states.length-1];
    const decision=rule("order-pick",completed);
    const selected=solved ? undefined :
      current?.kind==="order-pick" && Number.isInteger(guess) ? stage.ops[guess]?.path :
      current?.kind==="order-value" ? stage.ops[decision?.index===current.index ? decision.answer : stage.chosen].path :
      undefined;
    // The currently rendered expression replaces only the estimate actually computed by the learner.
    return phrase(m)+'<div class="g4pair-expressions">'+
      (solved || current?.index>0 ? '<p class="g4pair-original" data-read-question>'+spoken(m.states[0].tree)+'</p>' : "")+
      (solved ? '<p class="g4pair-active" data-read-question>＝ '+m.answer+'</p>' :
        '<p class="g4pair-active" data-read-question>'+expression(stage.tree,selected,"",support)+'</p>')+
      '</div>';
  }

  function array(m,ctx){
    const {current,completed=[],guess,support=false,solved}=ctx;
    const width=m.mode==="remove" ? m.split : m.count;
    const split=current?.kind==="cut"&&Number.isInteger(guess) ? guess :
      rule("cut",completed)?.answer ?? (m.mode==="remove" || m.mode==="reverse" || support || solved ?
        (m.mode==="remove"?m.count:m.split) : null);
    const cells=Array.from({length:m.rows*width},(_,i)=>{
      const c=i%width;
      return '<i class="'+(split!=null && c>=split ? "tail ":"")+(c===split && split>0 ? "boundary" : "")+'"></i>';
    }).join("");
    const left=rule("first",completed);
    const right=rule("second",completed);
    return '<p data-read-question>'+(m.mode==="remove" ? m.rows+" × （"+m.split+" − "+m.tail+"）" :
      m.mode==="reverse" ? m.rows+" × "+m.split+" ＋ "+m.rows+" × "+m.tail :
        m.rows+" × "+m.count)+'</p>'+
      '<div class="g4pair-array" style="--columns:'+width+'" role="img" aria-label="たて '+m.rows+'行、横 '+width+
      '列の 点'+(split==null?"":"。分ける 線は 左から "+split+"列")+'">'+cells+"</div>"+
      (left?'<p data-read-question>'+left.answer+(m.mode==="remove"?" − ":" ＋ ")+(right?.answer??"□")+'</p>':"");
  }

  function render(m,ctx){
    switch(m.kind){
      case "multiply-bars":return bars(m,ctx);
      case "multiply-decimal":return decimalBars(m,ctx);
      case "multiply-growth":return growth(m,ctx);
      case "multiply-pairs":return pairs(m,ctx);
      case "multiply-chain":return chain(m,ctx);
      case "calc-order":return ordered(m,ctx);
      case "calc-array":return array(m,ctx);
      case "calc-compare":return '<div class="g4pair-expressions"><p data-read-question>'+m.left+
        '</p><p data-read-question>'+m.right+'</p></div>';
      case "calc-story":return phrase(m)+'<div class="g4pair-boxes" aria-hidden="true">'+
        Array.from({length:m.boxes},(_,i)=>'<span>'+String(i+1)+'箱め<br>'+m.group+'まい</span>').join("")+"</div>";
    }
    return "";
  }
  return {render};
})();
