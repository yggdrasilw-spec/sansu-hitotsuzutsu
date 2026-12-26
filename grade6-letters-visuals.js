"use strict";

const GradeSixLettersVisuals=(()=>{
  const d=GradeSixLettersData;
  const lookup=(ctx,key)=>ctx.done.find(entry=>entry.key===key)?.value;
  function story(q) {
    const s=d.symbol(q);
    if(q.kind==="groups") return "一つに "+q.k+" 個ずつ入った入れ物が "+s+" 個あり、外にも "+q.b+" 個あります。求めたいのは全部の個数です。";
    if(q.kind==="remaining") return "はじめに "+q.b+" 個あり、"+s+" 個を使いました。求めたいのは残った個数です。";
    if(q.kind==="share") return s+" 個を "+q.k+" 人で同じ数ずつ分けます。求めたいのは一人分の個数です。";
    return "はじめに "+q.b+" 個あり、あとから "+s+" 個増えました。求めたいのは今ある全部の個数です。";
  }
  function information(q,key) {
    if(key==="letterCard"||key==="letterValue") return q.name+"。"+story(q)+" はじめの数は "+q.values[0]+" です。式は "+d.expression(q)+"。";
    if(key==="letterNextCard"||key==="letterNextValue") return q.name+"。"+story(q)+" 次の数は "+q.values[1]+" です。式は "+d.expression(q)+"。";
    if(key==="letterEquivalent") return q.name+"。"+story(q)+" もとの式は "+d.expression(q)+"。";
    return q.name+"。"+story(q);
  }
  function substitution(q,key,ctx) {
    const next=key==="letterNextCard"||key==="letterNextValue";
    const cardPhase=next?"letterNextCard":"letterCard";
    const selected=(key===cardPhase?ctx.pick:lookup(ctx,cardPhase))||"";
    const current=d.symbol(q);
    const template=d.expression(q,"@").split("@");
    return '<figure class="geo-figure letter-model"><div class="letter-terms"><span>'+template[0]+'</span><span class="letter-slot" aria-live="polite">'+
      (selected||current)+'</span><span>'+template[1]+'</span></div><figcaption>'+
      (selected?"文字 "+current+" の場所に "+selected+" を入れました。":"文字 "+current+" の場所に入れる数を選ぼう。")+'</figcaption></figure>';
  }
  function picture(q,key,ctx) {
    if(["letterCard","letterNextCard"].includes(key)||!ctx.solo&&["letterValue","letterNextValue"].includes(key)&&
      (lookup(ctx,"letterCard")||lookup(ctx,"letterNextCard"))) return substitution(q,key,ctx);
    if(ctx.solo||key!=="letterRole"||!q.intro) return "";
    const roles=d.roles[q.kind];
    const s=d.symbol(q);
    return '<figure class="geo-figure letter-model"><dl class="letter-roles"><div><dt>変わる量</dt><dd>'+roles[0]+' <strong>'+s+
      '</strong></dd></div><div><dt>求めたい量</dt><dd>'+roles[1]+'</dd></div></dl><figcaption>場面で、変わる量を文字で表します。</figcaption></figure>';
  }
  function controls(q,key,ctx) {
    if(key!=="letterExpression") return null;
    return '<label class="fo-input">式 <input id="g6-value" type="text" inputmode="text" maxlength="48" autocomplete="off" autocapitalize="none" spellcheck="false"'+
      (ctx.solo?"":' aria-describedby="g6-letter-entry"')+'></label>'+
      (ctx.solo?"":'<p class="fo-format" id="g6-letter-entry">キーボードの * は ×、/ は ÷ として使えます。</p>');
  }
  function support(q,key) {
    const substitutionPhase=["letterCard","letterValue","letterNextCard","letterNextValue"].includes(key);
    const examples=substitutionPhase?[
      "文字が書いてある場所だけを、指定された数に替えよう。",
      "別の数を入れても、式にある計算の順番は変わりません。",
      "別の式 2 × a + 13 に 4 を入れると、2 × 4 + 13 になります。",
      "別の式 2 × a + 13 に 4 を入れると 21。5 を入れると 23。同じ式を別の数で使えます。",
    ]:[
      "最初に、変わる量と求めたい量を分けよう。",
      "いつも同じ数はそのまま書き、変わる量を文字にします。場面の順に計算を組み立てます。",
      "別の例。6個入りの箱が a 箱あり、箱の外に13個あります。箱の中だけなら 6 × a 個です。",
      "別の箱の例では、外の13個を足して 6 × a + 13。13 + a × 6 と書いても、どの箱の数でも同じ値です。",
    ];
    return {examples,visual:'<figure class="geo-figure letter-model letter-example"><div class="letter-terms"><span>'+
      (substitutionPhase?"2 × ":"6 × ")+'</span><span class="letter-slot">'+(substitutionPhase?"a → 4":"a")+'</span><span> + 13</span></div>'+
      '<figcaption>別の問題の例。枠が、変わる量の場所です。</figcaption></figure>'};
  }
  function solved(q,key) {
    if(key==="letterValue"||key==="letterNextValue") {
      const n=q.values[key==="letterValue"?0:1];
      return d.expression(q,String(n))+" = "+d.valueAt(q,n)+" 個。";
    }
    if(key==="letterExpression"||key==="letterBuild"||key==="letterEquivalent") return "場面を表す式の一つは "+d.expression(q)+" です。";
    return "";
  }
  return {supports:q=>q.mode==="letter-expression",information,picture,controls,support,solved};
})();
