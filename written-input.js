"use strict";

const WrittenInput = (() => {
  const esc = value => String(value ?? "").replace(/[&<>"']/g,c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c]);
  function create(prefix) {
    const button=(id,label,attrs="",cls="quiet-button")=>
      '<button type="button" class="'+cls+'" id="'+prefix+id+'"'+attrs+'>'+label+'</button>';
    const select=(panel,id)=>panel.querySelector("#"+prefix+id);
    function tracePad() {
      return '<div class="written-trace"><p>点から 下へ、線を なぞると「1」が 入ります。</p>'+
        '<svg id="'+prefix+'pad" viewBox="0 0 64 72" aria-hidden="true"><path d="M32 14 V58"/>'+
        '<circle cx="32" cy="14" r="4"/><polyline id="'+prefix+'stroke"/></svg></div>';
    }
    function field(state,{expression=false,decimal=false,fraction=false,embedded=false,limit=expression?28:14,label=""}={}) {
      return '<input id="'+prefix+'value" type="text" inputmode="'+(expression||fraction?"text":decimal?"decimal":"numeric")+
        '" autocomplete="off" maxlength="'+limit+'" value="'+esc(state.value)+'"'+(state.wrong?' aria-invalid="true"':'')+
        (embedded?' form="'+prefix+'form" aria-label="'+esc(label)+'" placeholder="□"':'')+'>';
    }
    function form(state,{label,traceable,embedded=false,expression=false,decimal=false,fraction=false,symbols=["÷","＝"]}) {
      const symbolKeys=expression?symbols.map((symbol,i)=>button("symbol-"+i,symbol,' data-key="'+symbol+'"')).join(""):decimal?button("decimal",".",' data-key="." aria-label="小数点"'):fraction?button("fraction","/",' data-key="/" aria-label="分数の 線"'):"";
      const pad=state.keys?'<div class="written-keys">'+Array.from({length:10},(_,i)=>button("key-"+i,i,
        ' data-key="'+i+'"')).join("")+symbolKeys+button("erase","けす")+'</div>':"";
      return '<form id="'+prefix+'form"'+(expression?' data-expression':"")+' novalidate>'+
        (embedded?"":'<label for="'+prefix+'value">'+label+'</label>')+
        '<div class="written-entry">'+(embedded?"":field(state,{expression,decimal,fraction}))+
        '<button class="primary" type="submit" id="'+prefix+'check">たしかめる</button></div>'+
        '<div class="written-tools">'+button("keys","数字ボタン",' aria-expanded="'+state.keys+'"')+
        (traceable?button("trace","なぞって 書く",' aria-expanded="'+state.trace+'"'):"")+'</div>'+
        pad+(traceable&&state.trace?tracePad():"")+'</form>';
    }
    function insert(panel,state,text,save) {
      const el=select(panel,"value");
      if (!el) return;
      const start=!text&&el.selectionStart===el.selectionEnd?Math.max(0,el.selectionStart-1):el.selectionStart;
      if (el.value.length-(el.selectionEnd-start)+text.length>el.maxLength) return;
      el.setRangeText(text,start,el.selectionEnd,"end");
      state.value=el.value;
      el.removeAttribute("aria-invalid");
      save();
    }
    function bindTrace(panel,record) {
      let gesture;
      const point=(pad,event)=>{
        const box=pad.getBoundingClientRect();
        return [(event.clientX-box.left)*64/box.width,(event.clientY-box.top)*72/box.height];
      };
      panel.addEventListener("pointerdown",event=>{
        const pad=event.target.closest("#"+prefix+"pad");
        if(!pad||!event.isPrimary||event.button!==0) return;
        const start=point(pad,event);
        if(Math.abs(start[0]-32)>12||Math.abs(start[1]-14)>11) return;
        pad.setPointerCapture(event.pointerId);
        gesture={pad,id:event.pointerId,points:[start]};
        pad.querySelector("polyline").setAttribute("points",start.join(","));
      });
      panel.addEventListener("pointermove",event=>{
        if(gesture?.id!==event.pointerId) return;
        const {pad,points}=gesture;
        points.push(point(pad,event));
        pad.querySelector("polyline").setAttribute("points",points.map(p=>p.join(",")).join(" "));
      });
      panel.addEventListener("pointercancel",()=>{ gesture=undefined; });
      panel.addEventListener("pointerup",event=>{
        if(gesture?.id!==event.pointerId) return;
        const {pad,points}=gesture;
        gesture=undefined;
        const [x,y]=point(pad,event);
        if(Math.abs(x-32)>12||y<51||y>70||!points.some(([x,y])=>Math.abs(x-32)<12&&y>=28&&y<=44)||
          points.some(([x])=>Math.abs(x-32)>14)) return;
        record();
        const input=select(panel,"value");
        input.value="1";
        input.removeAttribute("aria-invalid");
        select(panel,"status").textContent="1が 入ったよ。";
      });
    }
    return {button,field,form,insert,bindTrace};
  }
  return {create};
})();
