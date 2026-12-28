"use strict";

const GradeFourDecimalModel = (() => {
  const {places,mill,split,sizes}=GradeFourDecimals;
  const note=(value)=>'<p class="g4dec-note" data-read-question>'+value+'</p>';
  const done=(ctx,kind)=>ctx.completed?.find(step=>step.kind===kind);
  const is=(step,kind)=>step?.kind===kind;
  const strip=(used,legend)=>'<div class="g4dec-strip" role="img" aria-label="'+legend+'">'+
    Array.from({length:10},(_,i)=>'<span class="'+(i<used?"filled":"")+'"></span>').join("")+'</div>';

  function partition(m,ctx) {
    const set=done(ctx,"dec-fill");
    const interactive=is(ctx.current,"dec-fill") && !set;
    const fallback=set?.answer ?? ctx.guess ?? 0;
    const painted=ctx.paint ?? Array.from({length:fallback},(_,i)=>i);
    const cells=Array.from({length:10},(_,i)=>{
      const marked=painted.includes(i);
      return interactive ? '<button type="button" data-paint-cell="'+i+'" aria-label="'+(i+1)+
        'ばんめの ます" tabindex="'+(i===0?0:-1)+'" aria-pressed="'+marked+'"></button>' :
        '<span class="'+(marked?"filled":"")+'"></span>';
    }).join("");
    const rest=Array.from({length:90},()=>'<span aria-hidden="true"></span>').join("");
    const visual=m.index===2 ? '<div class="g4dec-hundred"><div class="g4dec-paint-cells" role="group" aria-label="0.1の わく。1ますが 0.01">'+cells+'</div>'+
      '<div class="g4dec-hundred-rest" aria-hidden="true">'+rest+'</div></div>' :
      '<div class="g4dec-paint-cells" role="group" aria-label="'+mill(m.previous)+'の わく。1ますが '+mill(m.unit)+'">'+cells+'</div>';
    const zoom=m.index===3 ? '<div class="g4dec-zoom" aria-hidden="true"><span></span>'+rest+'<span></span>'.repeat(9)+'</div>'+
      note("100ますの うち、1ますを 大きく して 10に 分けたよ。") : "";
    return note(mill(m.previous)+"を 10に 分けました。小さい 1ますは "+mill(m.unit)+"。")+
      (interactive ? '<p data-action-cue="tap">わくの ますを おすか なぞって ぬろう。もう一度 おすと けせるよ。</p>' : "")+
      zoom+visual+'<p id="g4next-paint-count" aria-live="polite">ぬった ますは '+painted.length+'こ。</p>';
  }

  function placeCells(n,precision,ctx,mode) {
    const digits=split(n), step=ctx.current;
    const whole=Math.floor(n/1000);
    return '<div class="g4dec-places" aria-label="位の 表">'+Array.from({length:precision+1},(_,i)=>{
      const current=step?.column===i;
      const value=i===0?whole:digits[i];
      const active=current&&(ctx.support||mode==="compose");
      const hidden=mode==="compose"&&current&&!done(ctx,"dec-digit");
      let output=hidden?"なし":String(value);
      if(mode==="compose"&&!ctx.solved&&!done(ctx,"dec-digit")) output=value?value+"こ":"なし";
      return '<section class="'+(active?"focus-place":"")+(i===1?" decimal-boundary":"")+'"><h4>'+places[i]+
        '</h4><span>'+output+'</span></section>';
    }).join("")+'</div>';
  }

  function place(m,ctx) {
    const shifted=Boolean(done(ctx,"dec-shift"));
    const mode=m.mode;
    const shown=shifted?m.product:m.n;
    const precision=mode==="shift"?Math.max(3,m.precision):m.precision;
    const visual=mode==="compose" || mode==="shift" || ctx.support || ctx.solved;
    const label=mode==="compose" ? 'それぞれの 位の まとまりを 合わせます。' :
      mode==="shift" ? "もとの 数は "+mill(m.n)+"。" : mill(m.n);
    return note(label)+(visual?placeCells(shown,precision,ctx,mode):"")+
      (shifted&&!ctx.solved?note("点は 一の位と 十分の一の位の あいだのまま。"):"");
  }

  function exchange(m,ctx) {
    const moved=Boolean(done(ctx,"dec-exchange"));
    const old=m.n-(moved?1:0);
    return '<div class="g4dec-exchange">'+
      '<section><h4>'+mill(m.unit)+'の まとまり</h4><div class="g4dec-blocks" aria-label="'+old+'こ">'+
      Array.from({length:old},()=>'<span></span>').join("")+'</div></section>'+
      '<section><h4>'+mill(m.smaller)+'の まとまり</h4>'+
      (moved?strip(10,"分けて できた、同じ 大きさの 10こ"):'<p>まだ なし</p>')+'</section></div>'+
      (moved?note("左の 1つが、右で 10こに なりました。"):"");
  }

  function numberLine(m,ctx) {
    const x=i=>27+26.5*i, lineY=46;
    const dot='<circle cx="'+x(m.i)+'" cy="'+lineY+'" r="5" class="number-dot"/>';
    const ticks=Array.from({length:11},(_,i)=>'<line x1="'+x(i)+'" x2="'+x(i)+'" y1="39" y2="54"/>').join("");
    const hint=ctx.support?'<line class="unit-mark" x1="'+x(0)+'" x2="'+x(1)+'" y1="64" y2="64"/>':"";
    return '<div class="g4dec-axis-ends"><span>左 '+mill(m.start)+'</span><span>右 '+mill(m.start+10*m.interval)+'</span></div>'+
      '<svg class="g4dec-line" viewBox="0 0 320 77" role="img" aria-label="左 '+mill(m.start)+'、右 '+mill(m.start+10*m.interval)+
      '。10目盛り。左から '+m.i+'つ目の 目盛りに 点。">'+
      '<line x1="'+x(0)+'" x2="'+x(10)+'" y1="'+lineY+'" y2="'+lineY+'"/>'+ticks+dot+hint+'</svg>'+
      (done(ctx,"dec-tick")?note("1目盛りは "+mill(m.interval)+"。"):"");
  }

  function compare(m,ctx) {
    if(!ctx.support) return '<div class="g4track-compare">'+m.spelling.map((text,i)=>
      '<div><strong>'+["ア","イ"][i]+'</strong><span>'+text+'</span></div>').join("")+'</div>';
    return m.values.map((value,i)=>note(["ア","イ"][i]+"の 位")+
      placeCells(value,3,ctx,"compare")).join("");
  }

  function convert(m,ctx) {
    const reference=mill(m.n);
    return note((m.back?reference+" "+m.large:m.n+" "+m.small))+
      ((ctx.support||ctx.solved)?note("0.001 "+m.large+"と 1 "+m.small+"は 同じ 大きさ。"):"");
  }

  function board(m,ctx) {
    const event=ctx.current?.event;
    const confirmed=ctx.completed?.filter(step=>step.event)||[];
    const last=confirmed.at(-1)?.event;
    const choosing=is(ctx.current,"dec-align");
    const alignment=done(ctx,"dec-align");
    const rawLeft=m.workings.left, rawRight=m.workings.right;
    // A carry changes the next column; a borrow updates both affected digits.
    const marks=last?.marks||rawLeft;
    const filled=new Map(confirmed.filter(step=>step.event.type==="digit").map(step=>[step.event.column,step.event.n]));
    const width=Math.max(m.precision+2,m.workings.results.length);
    const column=i=>i<=m.precision?["一","0.1","0.01","0.001"][m.precision-i]:i===m.precision+1?"十":"百";
    const cells=(fn,style="",offset=0)=>Array.from({length:width},(_,j)=>{
      const i=width-1-j, boundary=i===m.precision-1+offset;
      return '<span class="'+style+(event?.column===i?" active-col":"")+(boundary?" decimal-boundary":"")+'">'+fn(i)+'</span>';
    }).join("");
    const first=rawLeft.map((value,i)=>{
      const visible=i>=m.precision-m.dpA;
      const leading=i>m.precision && value===0;
      if(!visible&&!ctx.support&&event?.column!==i&&!filled.has(i)&&marks[i]===value) return "";
      if(leading&&marks[i]===0) return "";
      return marks[i]!==value ? '<small>'+value+'</small><b>'+marks[i]+'</b>' : value;
    });
    const offset=choosing && ctx.guess!=null ? (ctx.guess===0?1:ctx.guess===2?-1:0) : 0;
    const second=(i)=>{
      if(choosing&&ctx.guess==null) return "";
      i-=offset;
      if(i<0||i>=width||i>m.precision&&!rawRight[i]) return "";
      if(i<m.precision-m.dpB&&!ctx.support&&event?.column!==i&&!filled.has(i)) return "";
      return rawRight[i];
    };
    const hasResult=filled.size>0;
    const math=m.showOnly&&!done(ctx,"dec-operation")&& !ctx.solved ? "" : note(mill(m.a,m.dpA)+" "+m.sign+" "+mill(m.b,m.dpB));
    const story=m.story?note(m.story):"";
    if(m.showOnly && !done(ctx,"dec-operation")) {
      return story+(ctx.support ? note("はじめの 量と、合わせる 量や 使った 量に 分けて 読もう。") : "");
    }
    if(m.showOnly && !ctx.support && !ctx.solved) return story+math;

    return story+math+'<div class="g4dec-board" style="--dec-cols:'+width+'" aria-label="位と 小数点を 使う 計算の 表">'+
      '<div class="g4dec-row">'+cells(column,"head")+'</div>'+
      '<div class="g4dec-row">'+cells(i=>first[i]??"")+'</div>'+
      '<div class="g4dec-row lower"><b class="sign">'+m.sign+'</b>'+cells(second,"",offset)+'</div>'+
      (hasResult?'<div class="g4dec-row result">'+cells(i=>filled.get(i)??"")+'</div>':"")+
      '</div>'+
      (alignment&&!ctx.solved?note("小数点の 位置が そろいました。"):"")+
      (last?.type==="carry"&&event?.type==="digit"?note("いまの 位から 10こを まとめて、左に 1こ 送りました。"):"")+
      (m.showTrailing&&ctx.solved?note(mill(m.workings.total,m.precision)+"と "+mill(m.workings.total)+"は 同じ 大きさです。"):"");
  }

  function strategy(m,ctx){
    const picked=done(ctx,"dec-pair");
    return note("ア "+mill(m.a)+"　イ "+mill(m.b)+"　ウ "+mill(m.d))+
      (picked?note("アと イを たすと "+mill(m.a+m.b)+"。"):ctx.support?note("二つを たして、小数の 部分が 1に なる 組を さがそう。"):"");
  }
  function render(m,ctx) {
    switch(m.kind){
      case "g4dec-partition":return partition(m,ctx);
      case "g4dec-place":return place(m,ctx);
      case "g4dec-exchange":return exchange(m,ctx);
      case "g4dec-line":return numberLine(m,ctx);
      case "g4dec-compare":return compare(m,ctx);
      case "g4dec-convert":return convert(m,ctx);
      case "g4dec-calc":return board(m,ctx);
      case "g4dec-strategy":return strategy(m,ctx);
      default:return "";
    }
  }
  return {render};
})();
