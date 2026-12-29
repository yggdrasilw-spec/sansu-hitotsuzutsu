"use strict";

const GradeFourMeasureModel = (() => {
  const point=(x,y,r,degree)=>[x+r*Math.cos(degree*Math.PI/180),y-r*Math.sin(degree*Math.PI/180)];
  const line=(a,b,cls)=>'<line class="'+cls+'" x1="'+a[0]+'" y1="'+a[1]+'" x2="'+b[0]+'" y2="'+b[1]+'"/>';
  const circle=([x,y],cls,r=4)=>'<circle class="'+cls+'" cx="'+x+'" cy="'+y+'" r="'+r+'"/>';
  const text=([x,y],value,cls="")=>'<text class="'+cls+'" x="'+x+'" y="'+y+'">'+value+'</text>';
  const svg=(markup,description,height=224)=>'<svg class="g4measure-art" viewBox="0 0 320 '+height+
    '" role="img" aria-label="'+description+'">'+markup+'</svg>';

  function arc(center,r,start,dir,amount,cls){
    if(!amount) return "";
    if(amount>=360) return circle(center,cls,r);
    const a=point(...center,r,start),b=point(...center,r,start+dir*amount);
    return '<path class="'+cls+'" d="M '+a.join(" ")+' A '+r+" "+r+" 0 "+(amount>180?1:0)+" "+(dir>0?0:1)+" "+b.join(" ")+'"/>';
  }

  function scale(center,full,support,base,radius=full?93:105) {
    const max=full?360:180;
    let result=arc(center,radius,0,1,max,"g4measure-scale");
    if (!full) result+=line(point(...center,radius,0),point(...center,radius,180),"g4measure-scale");
    for(let angle=0;angle<=max;angle++){
      if(full && angle===360) continue;
      const major=angle%10===0,mid=angle%5===0;
      const inner=radius-(major?9:mid?6:3);
      result+=line(point(...center,radius,angle),point(...center,inner,angle),"g4measure-tick"+(major?" major":""));
      if(full && angle%30===0) {
        const value=base===0 ? angle : (180-angle+360)%360;
        result+=text(point(...center,102,angle),value,"full-output");
      } else if (!full && angle%10===0) {
        result+=text(point(...center,radius+8,angle),angle,support&&base===0?"guide-label":"outer");
        result+=text(point(...center,radius-19,angle),180-angle,support&&base===180?"guide-label":"inner");
      }
    }
    return result;
  }

  function compare(m){
    let shapes="";
    m.values.forEach((a,i)=>{
      const middle=[80+i*160,100];
      const longer=(m.n+i)%2===0;
      const r1=longer?65:39,r2=longer?62:41;
      shapes+=line(middle,point(...middle,r1,0),"base")+line(middle,point(...middle,r2,a),"ray")+
        arc(middle,19,0,1,a,"angle-arc")+circle(middle,"center")+text([middle[0],132],["ア","イ"][i]);
    });
    return svg(shapes,"2つの 角。辺の 長さが ちがう。",153);
  }

  function marks(center,base,dir,amount){
    if(amount===0) return text(point(...center,42,base+dir*17),"開かない");
    const tip=point(...center,29,base+dir*(amount===360?340:Math.max(8,amount-8)));
    const prior=point(...center,29,base+dir*(amount===360?326:Math.max(0,amount-21)));
    const delta=[tip[0]-prior[0],tip[1]-prior[1]];
    const size=Math.hypot(...delta);
    if(size<.1) return "";
    const [x,y]=delta.map(t=>t/size);
    return '<path class="angle-arrow" d="M '+(tip[0]-x*6-y*4)+" "+(tip[1]-y*6+x*4)+" L "+tip.join(" ")+" L "+
      (tip[0]-x*6+y*4)+" "+(tip[1]-y*6-x*4)+'"/>';
  }

  function protractor(m,ctx) {
    const {current,completed=[],support=false,guess,solved}=ctx;
    const center=[160,m.full ? 114 : 148];
    const base=m.base,dir=m.dir;
    const angle=m.construct ?
      Number.isInteger(guess) ? guess : (completed.find(s=>s.kind==="draw")?.answer ?? 0) : m.angle;
    const edge=base+dir*angle;
    const place=[
      [center[0]-33,center[1]+29],[center[0],center[1]+29],[center[0]+33,center[1]+29],
    ];
    if(m.arrange) place[m.center]=center;
    const completedCenter=completed.some(x=>x.kind==="center");
    const chosenCenter=current?.kind==="center" && Number.isInteger(guess) ? place[guess] : completedCenter ? center : null;
    const toolCenter=m.arrange && !completedCenter ? (chosenCenter || [center[0]+28,center[1]+33]) : center;
    let out="";
    if(!m.rulers && !m.opposed){
      const flip=m.arrange && current?.kind==="base" && Number.isInteger(guess) && guess!==m.n%2;
      out+=scale(toolCenter,m.full,support,m.base);
      if(flip) out+=text(point(...toolCenter,121,180-base),"選んだ 0°側","guide-label");
      if(m.arrange && current?.kind==="base" && !flip && Number.isInteger(guess))
        out+=text(point(...toolCenter,121,base),"選んだ 0°側","guide-label");
      if(m.arrange) out+=circle(toolCenter,"tool-center",6);
    }
    if(m.opposed) {
      out+=line(point(...center,89,base),point(...center,89,base+180),"base")+
        line(point(...center,84,edge),point(...center,84,edge+180),"ray");
      ["ア","イ","ウ","エ"].forEach((word,i)=>{
        const mid=base+dir*(i%2 ? (angle+180)/2 : angle/2)+dir*180*Math.floor(i/2);
        out+=text(point(...center,51,mid),i===0 ? word+" "+m.angle+"°" : word);
      });
      if(support) out+=arc(center,25,base,dir,angle,"angle-arc")+arc(center,25,base+180,dir,angle,"guide-ray");
    } else if(m.rulers) {
      const [a,b]=m.rulers;
      const poly=(end,start,cls)=>{
        const size=Math.abs(end-start)%360;
        const leg=size===90 ? 75 : 100*Math.cos(size*Math.PI/180);
        const ray=size===90 ? 58 : 100;
        const corners=[center,point(...center,leg,start),point(...center,ray,end)];
        return '<polygon class="'+cls+'" points="'+corners.map(p=>p.join(",")).join(" ")+'"/>';
      };
      const first=m.subtract?Math.max(a,b):a;
      const second=m.subtract?Math.min(a,b):b;
      const pivot=m.subtract?base:base+dir*first;
      out+=poly(base+dir*first,base,"triangle-a")+poly(pivot+dir*second,pivot,"triangle-b")+
        text(point(...center,60,base+dir*first/2),first+"°")+
        text(point(...center,m.subtract?43:62,pivot+dir*second/2),second+"°")+
        arc(center,33,m.subtract?base+dir*second:base,dir,angle,"angle-arc dashed");
    } else {
      out+=line(center,point(...center,119,base),"base")+
        line(center,point(...center,m.short ? 45 : m.full ? 108 : 118,edge),"ray")+
        arc(center,29,base,dir,angle,"angle-arc")+marks(center,base,dir,angle);
      if(m.short && support) out+=line(point(...center,45,edge),point(...center,118,edge),"guide-ray");
      if(m.full && support) out+=line(center,point(...center,93,base+180),"guide-ray");
      if(m.construct && support && !solved) out+=arc(center,13,base,dir,20,"guide-ray");
      out+=text([20+(base===0?265:0),center[1]+21],"基準");
    }
    out+=circle(center,"center");
    if(m.arrange && current?.kind==="center"){
      out+=place.map((p,i)=>circle(p,"candidate",5)+text([p[0],p[1]+17],["P","Q","R"][i])).join("");
    }
    return svg(out,m.construct ? "分度器と、動かせる 角の 辺" : "基準の 辺、頂点と、矢印が 示す 角");
  }

  function triangle(ctx){
    const {current,completed=[],support=false,guess}=ctx;
    const left=[94,176],right=[226,176];
    const leftAngle=completed.find(step=>step.kind==="draw-left")?.answer ??
      (current?.kind==="draw-left" ? Number(guess??0) : 0);
    const rightAngle=completed.find(step=>step.kind==="draw-right")?.answer ??
      (current?.kind==="draw-right" ? Number(guess??0) : 0);
    let out=line(left,right,"base")+circle(left,"center")+circle(right,"center")+
      text([left[0],196],"左の 頂点")+text([right[0],196],"右の 頂点");
    if(current){
      const choosingRight=current.kind==="draw-right";
      out+=scale(choosingRight?right:left,false,support,choosingRight?180:0,89);
    }
    if(leftAngle>0 && rightAngle>0 && leftAngle+rightAngle<180){
      const radL=leftAngle*Math.PI/180,radR=rightAngle*Math.PI/180;
      const distance=(right[0]-left[0])*Math.sin(radR)/Math.sin(radL+radR);
      const apex=point(...left,distance,leftAngle);
      if(apex[1]>=16) {
        out+=line(left,apex,"ray")+line(right,apex,"ray")+circle(apex,"point-mark");
        return svg(out,"基準の 辺と、左右の 頂点から のびる 辺");
      }
    }
    if(leftAngle>0) out+=line(left,point(...left,115,leftAngle),"ray");
    if(rightAngle>0) out+=line(right,point(...right,115,180-rightAngle),"ray");
    return svg(out,"横の 基準線と 左右の 頂点");
  }

  function numberLine(m,ctx) {
    const {current,completed=[],support=false,guess,solved}=ctx;
    const range=m.kind==="round-range";
    const size=range?m.u*2:m.u;
    const x=v=>35+(v-m.start)*250/size;
    const y=65;
    let out=line([35,y],[285,y],"g4measure-axis");
    const count=range ? 20 : 10;
    for(let i=0;i<=count;i++){
      const mark=m.start+i*size/count;
      const big=i%5===0;
      out+=line([x(mark),y-(big?11:5)],[x(mark),y+(big?11:5)],"g4measure-axis");
      if(big && (!range || i%10===0)) out+=text([x(mark),y+28],mark);
    }
    if(range){
      const compareWithRange=support && current?.kind==="endpoint";
      const left=compareWithRange ? m.low : completed.find(s=>s.kind==="lower")?.answer;
      const right=compareWithRange ? m.high : completed.find(s=>s.kind==="upper")?.answer;
      if(left!=null)out+=circle([x(left),y],"closed",6)+text([x(left),y+28],left);
      if(right!=null)out+=circle([x(right),y],"open",6)+text([x(right),y+28],right);
      if(left!=null && right!=null)out+=line([x(left)+6,y],[x(right)-6,y],"span");
      if(m.target!=null){
        out+=line([x(m.target),y-21],[x(m.target),y-6],"pointer")+text([x(m.target),y-26],m.target,"target-label");
      }
      if(support && !solved && !compareWithRange) out+=text([160,24],"中央と 両はしを 見よう");
    }else{
      const value=current?.kind==="locate" ? Number.isInteger(guess)?m.start+guess:null : m.value;
      if(value!=null)out+=circle([x(value),y],"point-mark",6);
      if(support)out+=text([160,31],"真ん中");
    }
    const description=range
      ? support && current?.kind==="endpoint"
        ? m.low+"以上、"+m.high+"未満。調べる数は "+m.target+"。"
        : "数直線と はんいを しらべる 点"
      : "数直線と 点";
    return svg(out,description,112);
  }

  function productRange(m,ctx) {
    const done = kind => ctx.completed?.find(step=>step.kind===kind)?.answer;
    const axis = (y,label,left,right,marks) => {
      let out = text([160,y-20],label)+line([34,y],[286,y],"g4measure-axis");
      out += line([72,y],[248,y],"span");
      for(const [x,value,style] of [[72,left,"closed"],[248,right,"open"]]){
        out += line([x,y-8],[x,y+8],"g4measure-axis");
        if(marks) out += circle([x,y],style,6);
        else if(value==null) out += text([x,y-7],"□");
        if(value!=null) out += text([x,y+26],value+" cm");
      }
      return out;
    };
    const lower = done("lower"), upper = done("upper");
    const step = ctx.current?.kind;
    const pointer = x => line([x,28],[x,43],"pointer");
    const cue = !ctx.support ? "" : step==="lower" ? pointer(72) : step==="upper" ? pointer(248) :
      step==="endpoint" ? pointer(72)+pointer(248) : "";
    const graphic = axis(51,"1本の 長さ",m.low,m.high,true)+cue+
      axis(131,m.factor+"本を つないだ 長さ",lower,upper,ctx.solved);
    return '<p>'+m.low+' cm以上、'+m.high+' cm未満の テープが '+m.factor+'本。</p>'+
      '<div class="g4measure-product-range">'+
      svg(graphic,"1本の 長さと、全部を つないだ 長さの はしを 違う 数直線で 示した 図",174)+'</div>';
  }

  function digits(m,ctx){
    const ns=String(m.n);
    const keep=ns.length-1-Math.round(Math.log10(m.u));
    const seen=ctx.completed?.some(s=>s.kind==="digit");
    let pointer=ctx.current?.kind==="digit" && Number.isInteger(ctx.guess) ? ctx.guess : seen ? keep+1 : -1;
    if(ctx.support && ctx.current?.kind!=="digit") pointer=keep+1;
    const columns=[...ns].map((d,i)=>'<span class="'+(i===keep?"g4measure-keep ":"")+(i===pointer?"g4measure-look":"")+'"><small>'+
      GradeFourRounding.place(10**(ns.length-i-1))+"の位</small><b>"+d+"</b></span>").join("");
    return '<div class="g4measure-digits">'+columns+"</div>"+
      (pointer>=0 ? "<p>見ている 位を 点線で 示しました。</p>" : "");
  }

  function form(m,ctx){
    if(m.kind==="round-buy") return '<div class="g4measure-pair">'+m.prices.map((price,i)=>
      '<span>品物 '+["ア","イ"][i]+"　"+price+"円</span>").join("")+"</div>";
    const completed=ctx.completed||[];
    const a=completed.find(s=>s.kind==="first");
    const b=completed.find(s=>s.kind==="second");
    return '<div class="g4measure-pair"><span data-read-question>'+m.a+" "+m.symbol+" "+m.b+"</span>"+
      (a ? '<span class="g4measure-replace" data-read-question>'+a.answer+" "+m.symbol+" "+(b?.answer??"□")+"</span>" : "")+"</div>";
  }

  function render(m,ctx){
    if(m.kind==="angle-compare") return compare(m);
    if(m.kind==="protractor") return protractor(m,ctx);
    if(m.kind==="angle-triangle") return triangle(ctx);
    if(m.kind==="round-line" || m.kind==="round-range")return numberLine(m,ctx);
    if(m.kind==="round-product-range")return productRange(m,ctx);
    if(m.kind==="round-place")return digits(m,ctx);
    return form(m,ctx);
  }
  return {render,point};
})();
