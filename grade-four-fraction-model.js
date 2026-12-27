"use strict";

const GradeFourFractionModel=(()=>{
  const {form}=GradeFourFractions;
  const done=(s,kind)=>s.completed?.find(step=>step.kind===kind);
  const active=(s,kind)=>s.current?.kind===kind;
  const note=text=>'<p class="g4fr-note" data-read-question>'+text+'</p>';
  const strip=(b,fill,{uneven=false,short=false,bundled=false}={})=>'<div class="g4fr-strip'+
    (short?" short":"")+(bundled?" bundle":"")+'" role="img" aria-label="1の 帯。'+b+'区切り。色つき '+fill+'こ。">'+
    Array.from({length:b},(_,i)=>'<span class="'+(i<fill?"filled":"")+'"'+
      (uneven?' style="flex:'+(i===0?2:i===1?0.5:1)+'"':"")+'></span>').join("")+'</div>';
  const rows=(b,n,whole=0)=>'<div class="g4fr-rows">'+Array.from({length:Math.max(1,Math.ceil(n/b))},(_,i)=>
    '<div class="g4fr-row">'+strip(b,Math.max(0,Math.min(b,n-i*b)),{bundled:i<whole})+
    (i<whole?'<b class="g4fr-one">1</b>':"")+'</div>').join("")+'</div>';
  function line(m,s){
    const total=m.b*m.limit;
    const p=done(s,"fr-line")?.answer??(active(s,"fr-line")?s.guess:0)??0;
    const x=i=>18+284*i/total;
    const ticks=Array.from({length:total+1},(_,i)=>'<line x1="'+x(i)+'" x2="'+x(i)+'" y1="'+(i%m.b?28:22)+'" y2="40"/>').join("");
    const labels=Array.from({length:m.limit+1},(_,i)=>'<text x="'+x(i*m.b)+'" y="61">'+i+'</text>').join("");
    return '<svg class="g4fr-line" viewBox="0 0 320 68" role="img" aria-label="0から '+m.limit+'の 数直線。1を '+m.b+
      '等分。点は 0から '+p+'目盛り。"><path d="M18 34H302"/>'+ticks+labels+
      '<circle cx="'+x(p)+'" cy="34" r="5"/></svg>'+
      (s.support?note("1から 次の 整数までに "+m.b+"目盛り あります。"):"");
  }
  function meaning(m,s){
    const {b,n,mode}=m;
    if(mode==="line")return line(m,s);
    if(mode==="whole")return note("色は、どちらも その 帯の 1/"+b+"。")+
      strip(b,1,{short:!m.longFirst})+strip(b,1,{short:m.longFirst})+
      (s.support?note("二つの 帯の 左の はしを そろえ、1の 長さを 見よう。"):"");
    if(mode==="compare")return note("左 "+n+"/"+b+"　右 "+m.other+"/"+m.q)+
      (s.support?'<div class="g4fr-compare"><div><strong>左</strong>'+rows(b,n)+'</div><div><strong>右</strong>'+rows(m.q,m.other)+'</div></div>':"");
    if(mode==="classify")return s.support?rows(b,n,Math.floor(n/b)):"";
    if(mode==="partition"&&active(s,"fr-partition"))return strip(b,0,{uneven:!m.equalFirst})+strip(b,0,{uneven:m.equalFirst})+
      (s.support?note("一つずつ、はしから はしまでの 長さを 比べよう。"):"");
    if(mode==="partition"||mode==="count"){
      const count=done(s,"fr-fill")?.answer??(active(s,"fr-fill")?s.guess:0)??0;
      return strip(b,count)+(s.support?note("1を "+b+"等分。色が ついた 小片を 数えよう。"):"");
    }
    const completed=done(s,"fr-exchange");
    const selected=completed?.answer??(active(s,"fr-exchange")?s.guess:0)??0;
    const whole=Math.floor(n/b);
    const valid=Math.min(whole,selected);
    return note("もとの 大きさ "+(mode==="mixed"?form(n,b):n+"/"+b))+
      rows(b,n,mode==="mixed"?whole-valid:valid)+
      (selected>whole?note("その 数の 1は 作れません。全部の 小片を 見よう。"):"")+
      (s.support?note("小片 "+b+"こで、同じ 大きさの 1が 一つ できます。"):"");
  }
  function calc(m,s){
    const {b,a,h,n,subtract}=m;
    const expression=form(a,b)+(subtract?" − ":" ＋ ")+form(h,b);
    if(m.story&&!done(s,"fr-op"))return note(m.text)+(s.support?note("テープを 合わせるのか、今の テープから 切るのかを 見よう。"):"");
    const exchange=done(s,subtract?"fr-borrow":"fr-carry");
    const manipulating=active(s,"fr-borrow")||active(s,"fr-carry");
    const started=manipulating&&(s.guess??0)>0;
    const show=s.support||manipulating||exchange||active(s,"fr-count")||s.solved;
    const pieces=manipulating?Math.min(b,s.guess??0):0;
    const leftWholes=Math.floor(a/b)-(subtract&&exchange?1:0);
    return (m.story?note(m.text):"")+note(expression)+(show?
      '<div class="g4fr-compare"><div><strong>はじめの 量</strong>'+rows(b,a,leftWholes)+'</div>'+
      '<div><strong>'+(subtract?"取る 量":"加える 量")+'</strong>'+rows(b,h,Math.floor(h/b))+'</div></div>':"")+
      (started?'<div class="g4fr-exchange"><strong>選んだ 小片</strong>'+strip(b,pieces)+
        ((s.guess??0)>b?note("帯 一つに 入る 数を こえています。"):"")+'</div>':"")+
      (exchange?note(subtract?"1を 一つ ほどき、小片 "+b+"こに かえました。":"小片 "+b+"こを 集め、1を 一つ 作りました。"):"")+
      (s.solved?rows(b,n,Math.floor(n/b)):"");
  }
  return {render:(m,s)=>m.kind==="g4fr-calc"?calc(m,s):meaning(m,s)};
})();
