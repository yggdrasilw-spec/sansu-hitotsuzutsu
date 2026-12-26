"use strict";

const GradeFourDecimalOperationModel = (() => {
  const {mill}=GradeFourDecimals;
  const {unit,place}=GradeFourDecimalOperations;
  const note=text=>'<p class="g4op-note" data-read-question>'+text+'</p>';
  const done=(ctx,kind)=>ctx.completed?.find(item=>item.kind===kind);
  const item=(ctx,kind)=>ctx.current?.kind===kind;
  const decimal=(n,p)=>mill(n,p);
  const figure=(tot,count,title)=>{
    const ticks=Array.from({length:tot},(_,i)=>'<span class="'+(i<count?"filled":"")+'"></span>').join("");
    return '<div class="g4op-pieces" aria-label="'+title+'">'+ticks+'</div>';
  };

  function groupMultiply(m,ctx){
    const chosen=done(ctx,"op-group")?.answer??ctx.guess??0;
    const rows=Array.from({length:chosen},(_,i)=>'<li><b>'+(i+1)+'組め</b>'+
      figure(m.scaled,m.scaled,m.scaled+"こ")+'</li>').join("");
    return note("1組は "+mill(m.a)+"。小さい ます 一つは "+mill(unit(m.p))+"。")+
      '<ol class="g4op-groups" aria-label="ならべた 小数の 組">'+rows+'</ol>'+
      note("いま "+chosen+"組 ならんでいます。");
  }

  function groupDivide(m,ctx){
    const allocation=done(ctx,"op-share")?.answer??ctx.guess??0;
    const total=m.a/unit(m.p);
    const remaining=total-m.b*allocation;
    return note(mill(unit(m.p))+"の まとまりが "+total+"こ あります。")+
      '<ol class="g4op-groups" aria-label="一人ずつ 同じ 数に 分ける">'+
      Array.from({length:m.b},(_,i)=>{
        const n=Math.max(0,Math.min(allocation,Math.ceil((total-i)/m.b)));
        return '<li><b>'+(i+1)+'人め</b>'+figure(Math.max(1,n),n,n+"こ")+'</li>';
      }).join("")+'</ol>'+
      note(remaining<0?(-remaining)+"こ 足りません。":"残りは "+remaining+"こ。");
  }

  function groupedHint(amount,size,label){
    return '<div class="g4op-hint-groups" role="img" aria-label="'+label+'">'+
      Array.from({length:Math.ceil(amount/size)},(_,i)=>'<span>'+
        '<i></i>'.repeat(Math.min(size,amount-i*size))+'</span>').join("")+'</div>';
  }

  function sizeHint(m,divide){
    const bound=Math.floor(divide?m.a/(1000*m.b):m.a/1000);
    const a=divide?bound*m.b:bound, b=divide?(bound+1)*m.b:bound+1;
    return '<div class="g4op-bounds"><span>'+a+'</span><span>＜ '+mill(m.a)+' ＜</span><span>'+b+'</span></div>'+
      note(divide?"わる 数の "+bound+"倍と "+(bound+1)+"倍で、もとの 数を はさみます。":
        "この 二つの 整数を "+m.b+"倍して、積の 範囲を つかみます。");
  }

  function storyHint(m,divide){
    const count=Math.min(m.b,10);
    return '<div class="g4op-story-band" aria-label="同じ 大きさの '+count+'区切り">'+
      Array.from({length:count},()=>'<span></span>').join("")+
      '</div>'+note(divide?"この 全体を、同じ 大きさの "+m.b+"つに 分けます。":"同じ 長さを "+m.b+"組 集めます。");
  }

  function multiplyBoard(m,ctx){
    const completed=ctx.completed||[];
    const partial=m.mode==="partial";
    const trailingSpace=partial?1:0;
    const width=Math.max(String(m.raw).length,m.p+1,String(m.scaled).length)+trailingSpace;
    const index=Array.from({length:width},(_,j)=>width-1-j-trailingSpace);
    const cells=(field,dot=null,mark=null)=>index.map(i=>'<span class="'+
      (i===dot?"op-decimal ":"")+(i===mark?"active-op":"")+'">'+(field(i)??"")+'</span>').join("");
    const backwards=n=>[...String(n)].reverse();
    const labelRow=(title,body,style="")=>'<div class="g4op-row '+style+'"><span class="g4op-row-label">'+title+'</span>'+body+'</div>';
    const marks=new Map();
    const result=new Map();
    for(const step of completed) {
      if(step.kind==="op-mul-digit") result.set(step.pos.i,step.pos.digit);
      if(step.kind==="op-carry"){
        if(step.pos.last) result.set(step.pos.i+1,step.answer);
        else marks.set(step.pos.i+1,step.answer);
      }
    }
    const now=ctx.current?.pos;
    const selected=done(ctx,"op-mul-dot")?.answer??(item(ctx,"op-mul-dot")?ctx.guess:null);
    const decimalPoint=selected>0?selected-1:null;
    const raw=done(ctx,"op-raw")||ctx.solved;
    const fixedRaw=String(m.raw).padStart(selected==null?1:selected+1,"0");
    const resultCells=raw?backwards(fixedRaw):null;
    const shownParts=m.parts?.map((n,i)=>{
      const committed=done(ctx,i===0?"op-ones-product":"op-tens-product");
      if(!committed&&!ctx.solved) return "";
      const shifted=done(ctx,"op-tens-shift")?.answer??(item(ctx,"op-tens-shift")?ctx.guess:0);
      const offset=i===0?0:shifted===2?-1:shifted===1||ctx.solved?1:0;
      const values=backwards(n);
      return labelRow(i===0?"一の 位":"十の 位",cells(column=>values[column-offset],null,null),"part");
    }).join("")||"";
    const first=backwards(String(m.scaled).padStart(m.p+1,"0"));
    const second=backwards(m.b);
    return '<div class="g4op-paper" style="--op-cols:'+width+'" aria-label="小数の かけ算の 筆算">'+
      (marks.size?labelRow("くり上げ",cells(i=>marks.get(i)), "carry"):"")+
      labelRow("もとの 数",cells(i=>first[i],m.p-1,now?.i))+
      labelRow("×",cells(i=>second[i]),"operand")+shownParts+
      labelRow("積",cells(i=>resultCells?.[i]??result.get(i)??(decimalPoint!=null&&i>=0&&i<=decimalPoint+1?"0":""),decimalPoint,now?.i), "answer")+
      '</div>'+
      (ctx.support&&now?note("この 位では "+now.value+" × "+now.factor+(now.before?" ＋ くり上がり "+now.before:""))+
        groupedHint(now.total,10,"いまの 位の 量。10こごとに 枠で 区切ります。"):"");
  }

  function multiply(m,ctx){
    if(m.mode==="groups") return groupMultiply(m,ctx);
    const formula=note(mill(m.a)+" × "+m.b);
    if(m.mode==="estimate") return formula+(ctx.support?sizeHint(m,false):"");
    if(m.mode==="story") return note(m.story)+(ctx.support?storyHint(m,false):"")+
      (done(ctx,"op-equation")||ctx.solved?formula:"");
    return formula+multiplyBoard(m,ctx);
  }

  function divisionBoard(m,ctx){
    const steps=m.trace.steps, whole=m.trace.whole, current=ctx.current;
    const p=m.p;
    const prior=(ctx.completed||[]).filter(step=>step.kind==="op-quotient-digit");
    const zeroes=(ctx.completed||[]).filter(step=>step.kind==="op-append-zero");
    const point=Boolean(done(ctx,"op-div-dot"));
    const now=current?.column;
    const count=whole+Math.max(p,m.sourceP);
    const cells=(render,showPoint)=>Array.from({length:count},(_,i)=>
      '<span class="'+(showPoint&&i===whole?"op-decimal ":"")+(now?.i===i?"active-op":"")+'">'+render(i)+'</span>').join("");
    const row=(title,body,style="")=>'<div class="g4op-row '+style+'"><span class="g4op-row-label">'+title+'</span>'+body+'</div>';
    const quoted=steps.map((step,i)=>prior[i]?.answer??(ctx.solved?step.q:""));
    const fromSource=i=>i<whole+m.sourceP || zeroes.some(step=>step.column.i===i);
    const last=prior.at(-1)?.column;
    const position=now?place(0,now.place)+"の 位":"";
    const subtraction=col=>col.partial+" − "+(col.q*m.b)+" ＝ ";
    const showRemaining=m.mode==="remainder"&&Boolean(done(ctx,"op-div-total"))&&!ctx.solved;
    return '<div class="g4op-paper" style="--op-cols:'+count+'" aria-label="小数の わり算の 筆算">'+
      row("商",cells(i=>quoted[i]??"",point),"answer")+
      row("÷ "+m.b,cells(i=>fromSource(i)?m.trace.original[i]:"",m.sourceP>0||zeroes.length>0),"operand")+
      '</div>'+
      (position?note("いまは "+position+"。"):"")+
      (ctx.support&&now&&fromSource(now.i)?note("いま、"+now.partial+"を "+m.b+"ずつに 分けます。")+
        groupedHint(now.partial,m.b,"いまの 量。"+m.b+"こずつ 枠で 区切ります。最後に 小さい 枠が あれば 余りです。"):"")+
      (item(ctx,"op-column-rest") ? note(subtraction(now)+"□") :
        last&&!ctx.solved ? note(subtraction(last)+last.carry+"。この 位の 残りは "+last.carry+"こ。") : "")+
      (showRemaining?note("商と 余りは 別々に 書きます。")+(ctx.support?'<div class="g4op-story-band g4op-rem-band" aria-label="配った 全部と 残りの 関係"><span>配った 分</span><span>余り</span></div>'+note("もとの 量から、配った 全部を 取った 分が 余りです。"):""):"");
  }

  function divide(m,ctx){
    if(m.mode==="share") return groupDivide(m,ctx);
    const formula=note(mill(m.a)+" ÷ "+m.b);
    if(m.mode==="estimate") return formula+(ctx.support?sizeHint(m,true):"");
    if(m.mode==="story") return note(m.story)+(ctx.support?storyHint(m,true):"")+
      (done(ctx,"op-equation")||ctx.solved?formula:"");
    if(m.mode==="round"){
      return formula+(done(ctx,"op-round-base")?note("百分の一の 位までの 商 "+decimal(m.trace.quotient,2)):"")+
        (ctx.support?note("小数点の 右から 二つ目を 見て、十分の一の 位に 丸めます。"):"");
    }
    return formula+divisionBoard(m,ctx);
  }
  function render(m,ctx) {
    if(m.kind==="g4op-multiply") return multiply(m,ctx);
    if(m.kind==="g4op-divide") return divide(m,ctx);
    return "";
  }
  return {render};
})();
