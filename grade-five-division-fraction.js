"use strict";

const GradeFiveDivisionFraction = (() => {
  const data=typeof module!=="undefined"?require("./grade-five-division-fraction-data.js"):GradeFiveDivisionFractionData;
  const decimal=typeof module!=="undefined"?require("./grade-five-decimal-structure-data.js"):GradeFiveDecimalStructureData;
  const ratio=typeof module!=="undefined"?require("./grade-five-ratio-data.js"):GradeFiveRatioData;
  const isTask=item=>Object.hasOwn(data.hints,item.kind);
  const wrap=body=>'<div class="g5-df-board">'+body+'</div>';

  function strips(n,d,label) {
    return '<div class="g5-df-stripe"><span>'+label+'</span><div class="g5-df-tape" aria-hidden="true">'+
      Array.from({length:d},(_,i)=>'<i class="'+(i<n?"filled":"")+'"></i>').join("")+'</div></div>';
  }
  function equivalent(m,s,level) {
    if(m.kind==="frac-result") return wrap(Array.from({length:Math.ceil(m.n/m.d)},(_,i)=>
      strips(Math.min(m.d,m.n-i*m.d),m.d,i===0 ? "同じ 幅の 小片" : "次の 1の 帯")).join(""));
    if(m.kind==="frac-split") {
      const factor=s.factor||1;
      return wrap(strips(m.n,m.d,"元の帯 "+data.fmt([m.n,m.d]))+
        strips(m.n*factor,m.d*factor,"分けた帯 "+data.fmt([m.n*factor,m.d*factor]))+
        '<p aria-live="polite">'+(factor===1?"まだ分けていないよ。":"一つの区切りを "+factor+"つに分けたよ。")+'</p>'+
        (level>=2?'<p>色の長さは、上の帯も下の帯も同じだよ。</p>':""));
    }
    if(level<2) return "";
    if(m.kind==="frac-reduce") return wrap(strips(8,12,"別の例 8/12")+strips(2,3,"まとめた例 2/3"));
    const tip=m.kind==="frac-common"?"二つの分母のどちらでもわり切れる数を、小さいほうから探そう。":
      "一つの帯を "+m.common+"等分すれば、同じ大きさの区切りになるよ。";
    return wrap(strips(m.n,m.d,data.fmt([m.n,m.d]))+strips(m.p,m.e,data.fmt([m.p,m.e]))+
      (level>=3?"<p>"+tip+"</p>":""));
  }

  function scale(m,s,level) {
    const a=s.a||0,b=s.b||0;
    return wrap('<div class="g5-df-pair"><span>わられる数</span><span>わる数</span>'+
      '<strong>'+decimal.valueAt(m.a,a)+'</strong><strong>'+decimal.valueAt(m.b,b)+'</strong>'+
      '<span>'+10**a+'倍</span><span>'+10**b+'倍</span></div>'+
      '<p aria-live="polite">'+(a===b?"二つとも同じ倍率。":"二つの倍率がちがうよ。")+'</p>'+
      (a===b?strips(m.q,m.q,"同じ大きさのまとまり "+m.q+"こ"):"")+
      (level>=2?'<p>わる数の小数点の右のけたを見て、両方を同じだけ動かそう。</p>':""));
  }
  function paper(m,s,level) {
    const index=s.step||0, now=m.steps[index];
    const partial=m.steps.slice(0,index).map(x=>x.quotientPart).join("");
    const extra=m.steps.slice(0,index+1).filter(x=>x.extra).length;
    const printed=extra?m.transformed+(m.transformed.includes(".")?"":".")+"0".repeat(extra):m.transformed;
    let action="";
    if(now) {
      const prior=m.steps[index-1];
      action='<div class="g5-df-paper-step"><p>いま見る数 '+now.amount+'</p>'+
        (prior?'<p class="g5-df-worked">かける '+m.divisor+' × '+prior.digit+' ＝ '+m.divisor*prior.digit+
        '　ひく '+prior.amount+' − '+m.divisor*prior.digit+' ＝ '+prior.remainder+'</p>':"")+
        (now.extra?'<p class="g5-df-drop">さらにわるため、右に0を一つ補っておろしたよ。</p>':
          prior?'<p class="g5-df-drop">引いたあとの残りに、次の数字をおろしたよ。</p>':"")+
        '<p>この位に '+m.divisor+' は何回入る？</p></div>';
    }
    return wrap('<div class="g5-df-paper"><span class="g5-df-quotient">商 '+partial+(now?(now.point?".□":"□"):"")+'</span>'+
      '<span class="g5-df-divisor">'+m.divisor+'</span><span class="g5-df-dividend">'+printed+'</span></div>'+
      (index===0?'<p>元の式の二つの数を同じ倍率で動かした式だよ。</p>':"")+action+
      (s.feedback?'<p role="status" class="g5-df-warning">'+s.feedback+'</p>':"")+
      (!now?'<p>すべての位を決めたよ。小数点の位置を確かめよう。</p>':"")+
      (level>=2?'<p>わる数×仮の商を引く。あまりが0以上で、わる数より小さければ進めるよ。</p>':""));
  }
  function draw(m,s,level) {
    if(m.kind.startsWith("frac-")) return equivalent(m,s,level);
    if(m.kind==="div-scale") return scale(m,s,level);
    if(m.kind==="div-column") return paper(m,s,level);
    if(m.kind==="div-remainder") {
      const back=s.back||0;
      const restored=decimal.valueAt(String(m.scaledR),-back);
      return wrap('<p>整数にした式のあまり '+m.scaledR+'（両方を'+10**m.shift+'倍）</p>'+
        '<p aria-live="polite">いまのあまり '+restored+'（右へ '+back+'位）</p>'+
        (level>=2?'<p>元の単位 '+m.a+' m ＝ '+m.b+' m × '+m.q+' ＋ □ m</p>':""));
    }
    if(level<2) return "";
    if(m.kind==="div-equivalent") return wrap('<div class="g5-df-pair"><span>わられる数</span><span>わる数</span>'+
      '<strong>'+m.a+'</strong><strong>'+m.b+'</strong><span>同じ倍率</span><span>同じ倍率</span></div>');
    if(m.kind==="div-trial") return wrap('<p>'+m.divisor+' × □ が '+m.amount+' をこえないようにしよう。</p>');
    return wrap('<div class="g5-df-paper"><span class="g5-df-quotient">商 □</span>'+
      '<span class="g5-df-divisor">'+m.divisor+'</span><span class="g5-df-dividend">'+m.transformed+'</span></div>'+
      '<p>小数点は上にそろえる。商の中の0も位を書こう。</p>');
  }
  function controls(item,s,button) {
    const m=item.model;
    const tool=(key,label,off=false)=>button("df-"+key,label,' data-geometry="'+key+'"'+(off?" disabled":""));
    const check=ready=>button("check","たしかめる",ready?"":" disabled","primary");
    if(item.control==="div-scale") {
      const a=s.a||0,b=s.b||0;
      return '<div class="written-tools">'+tool("scale-both","両方を10倍",a>=2||b>=2||item.guided&&b===m.shift)+
        (!item.guided?tool("scale-left","左だけ10倍",a>=2)+tool("scale-right","右だけ10倍",b>=2):"")+
        tool("reset","もとに戻す",a+b===0)+check(a+b>0&&(!item.guided||b===m.shift))+'</div>';
    }
    if(item.control==="div-remainder") {
      const back=s.back||0;
      return '<div class="written-tools">'+tool("remainder-back","あまりの位を 右へ一つ戻す",back>=2)+
        tool("reset","もとに戻す",!back)+check(back>0)+'</div>';
    }
    if(item.control==="div-column") {
      const step=m.steps[s.step||0];
      const start=Math.min(7,Math.max(0,(step?.digit??0)-1));
      return '<div class="written-tools">'+(step?[start,start+1,start+2].map(n=>tool("digit-"+n,String(n))).join(""):"")+
        tool("reset","はじめから",!s.step&&!s.feedback)+check(!step)+'</div>';
    }
    if(item.control==="frac-split") {
      const factor=s.factor||1;
      return '<div class="written-tools">'+[2,3].map(n=>tool("split-"+n,n+"つずつに 分ける",item.guided&&n!==m.factor)).join("")+
        tool("reset","もとに戻す",factor===1)+check(factor>1)+'</div>';
    }
    return "";
  }
  function act(s,action,m) {
    if(action==="reset") return {};
    if(action==="remainder-back") return {back:Math.min(2,(s.back||0)+1)};
    if(action.startsWith("split-")) return {...s,factor:Number(action.slice(6))};
    if(action.startsWith("digit-")) {
      const i=s.step||0, current=m.steps[i], digit=Number(action.slice(6));
      if(!current) return s;
      const left=current.amount-digit*m.divisor;
      if(left<0) return {...s,mistake:true,feedback:"引く数が大きすぎるよ。小さい数字を試そう。"};
      if(left>=m.divisor) return {...s,mistake:true,feedback:"まだ一つ分以上残るよ。大きい数字を試そう。"};
      return {...s,step:i+1,mistake:false,feedback:""};
    }
    if(action.startsWith("scale-")) {
      const a=s.a||0,b=s.b||0;
      return {a:a+(action!=="scale-right"?1:0),b:b+(action!=="scale-left"?1:0)};
    }
    return s;
  }
  function check(item,s) {
    if(item.control==="div-scale") return s.a===item.model.shift&&s.b===item.model.shift;
    if(item.control==="div-column") return s.step===item.model.steps.length;
    if(item.control==="div-remainder") return s.back===item.model.shift;
    if(item.control==="frac-split") return s.factor===item.model.factor;
    return false;
  }
  const warnings={
    "div-scale":"わる数が整数になるように、二つを同じ倍率で動かそう。",
    "div-remainder":"整数に直した式のあまりを、元の単位に戻してから書こう。",
    "div-stop-q":"商を 指定された 位まで 書こう。次の 位は 書かずに 止めよう。",
    "div-stop-r":"指定された 位までの 商を 使い、元の 数から わる数×商を 引こう。",
    "div-zero":"商の途中で一つ分も入らない位には、0を書こう。",
    "frac-split":"問題で決めた数だけ、一つ一つの区切りを同じ数に分けよう。",
    "frac-common":"二つの分母でわり切れる、一番小さい数を探そう。",
    "frac-reduce":"分母と分子の両方を、同じ数でわってさらに小さくできないか考えよう。",
  };
  function fractionAnswer(raw,item) {
    const text=raw.normalize("NFKC").trim();
    if(/^\d{1,7}$/.test(text)) return Number(text)*item.answer[1]===item.answer[0];
    const same=ratio.fractionMatch(text,item.answer);
    if(same!==true||!item.simplest) return same;
    const denominator=Number(text.match(/\d+$/)?.[0]);
    return denominator===item.answer[1];
  }
  return {isTask,draw,controls,act,check,warnings,fractionAnswer};
})();
if(typeof module!=="undefined") module.exports=GradeFiveDivisionFraction;
