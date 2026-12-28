"use strict";

const GradeFourPaint = (() => {
  const selector="#g4next-visual [data-paint-cell]";
  const cellAt=target=>target?.closest?.(selector);

  function attach(host,read,write) {
    let stroke;
    function update(cell,paint) {
      const number=Number(cell.dataset.paintCell);
      const selected=new Set(read());
      if(paint) selected.add(number);
      else selected.delete(number);
      cell.setAttribute("aria-pressed",String(paint));
      write([...selected]);
      host.querySelector("#g4next-paint-count").textContent="ぬった ますは "+selected.size+"こ。";
      host.querySelector(".carry-status")?.remove();
    }
    function visit(cell) {
      if(!cell || !host.contains(cell) || stroke.seen.has(cell)) return;
      stroke.seen.add(cell);
      update(cell,stroke.paint);
    }
    host.addEventListener("pointerdown",event=>{
      const cell=cellAt(event.target);
      if(!cell || !event.isPrimary || event.button!==0) return;
      stroke={id:event.pointerId,x:event.clientX,y:event.clientY,
        paint:cell.getAttribute("aria-pressed")==="false",seen:new Set()};
      cell.setPointerCapture(event.pointerId);
      visit(cell);
    });
    host.addEventListener("pointermove",event=>{
      if(stroke?.id!==event.pointerId) return;
      const {clientX:x,clientY:y}=event;
      const steps=Math.max(1,Math.ceil(Math.hypot(x-stroke.x,y-stroke.y)/8));
      for(let i=1;i<=steps;i++){
        const fraction=i/steps;
        visit(cellAt(document.elementFromPoint(stroke.x+(x-stroke.x)*fraction,stroke.y+(y-stroke.y)*fraction)));
      }
      stroke.x=x;
      stroke.y=y;
    });
    for(const name of ["pointerup","pointercancel","lostpointercapture"]){
      host.addEventListener(name,event=>{if(stroke?.id===event.pointerId) stroke=null;});
    }
    host.addEventListener("click",event=>{
      const cell=cellAt(event.target);
      if(cell && event.detail===0) update(cell,cell.getAttribute("aria-pressed")==="false");
    });
    host.addEventListener("keydown",event=>{
      const cell=cellAt(event.target);
      if(!cell) return;
      const index=Number(cell.dataset.paintCell);
      const next={ArrowLeft:index-1,ArrowRight:index+1,Home:0,End:9}[event.key];
      if(next===undefined) return;
      event.preventDefault();
      const target=host.querySelector(selector+'[data-paint-cell="'+next+'"]');
      if(!target) return;
      host.querySelector(selector+'[tabindex="0"]').tabIndex=-1;
      target.tabIndex=0;
      target.focus();
    });
  }
  return {attach};
})();
