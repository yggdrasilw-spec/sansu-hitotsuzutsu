"use strict";

const ReviewDecimalModel=(()=>{
  const {showTenths}=ReviewDecimalData;
  const describe=p=>p?.kind==="decimalLine" ?
    "左はしは "+showTenths(p.from)+"、右はしは "+showTenths(p.to)+"。間は "+p.count+
    "つ。三角は 左から "+p.index+"つ目の 間の 先です。" : "";
  function render(p,{active,marked,guide,marker,axis}) {
    if (p.kind==="decimalLine"||p.kind==="decimalWalk") {
      return axis(p,active,marked,guide,showTenths);
    }
    if (p.kind==="decimalStrip"){
      const total=active?marked:p.target;
      return Array.from({length:p.units},(_,u)=>{
        const cells=Array.from({length:10},(_,i)=>{
          const index=u*10+i;
          return marker(index,(index+1)+"つ目の 0.1 "+p.unit,{
            active,marked:index<total,guide:guide&&index===total&&index<p.target,
          });
        });
        return '<p>'+ (u+1) +'つ目の 1 '+p.unit+'</p><div class="ns-strip rd-tenths">'+cells.join("")+'</div>';
      }).join("")+(active?'<p>印 '+total+'こ</p>':"");
    }
    if (p.kind==="clockHops"){
      const hops=p.parts.map((n,i)=> active?marker(i,(i+1)+"つ目の 時間",{active,marked:i<marked,guide:guide&&i===marked}):
        '<span class="ns-marker" data-marked aria-hidden="true">✓</span>');
      return '<div class="rd-clock-labels">'+p.labels.map(label=>'<span>'+label+'</span>').join("")+'</div>'+
        '<div class="rd-clock-hops">'+hops.join("")+'</div>'+
        '<div class="rd-clock-hops">'+p.parts.map((n,i)=>'<span>'+(!active||i<marked?n+"分":"")+'</span>').join("")+'</div>';
    }
    if (p.kind==="circleReview"){
      const diameter=p.highlight==="diameter";
      return '<figure class="rd-circle"><svg viewBox="0 0 190 115" role="img" aria-label="円の 中心と 円周を '+(diameter?"直径":"半径")+
        'の 線で つないだ 図"><circle cx="95" cy="57" r="42"/><line x1="'+(diameter?53:95)+
        '" y1="57" x2="137" y2="57"/><circle class="rd-center" cx="95" cy="57" r="3"/><text x="95" y="78" text-anchor="middle">中心</text></svg></figure>';
    }
    return null;
  }
  return {describe,render};
})();
