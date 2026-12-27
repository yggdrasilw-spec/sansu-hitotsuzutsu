"use strict";

// Placement uses the same buttons for tap, keyboard and pointer drop.
const ColumnWork = (() => {
  const placeNames = ["百のくらい","十のくらい","一のくらい"];
  const countToMove = work => work.model.before[work.from]-work.model.after[work.from];

  function prompt(work,state) {
    if (work.kind==="place") return state.picked?"どの くらいに おく？":"「"+work.digit+"」を ひっ算の わくに おこう。";
    const count=countToMove(work);
    return state.tiles?.length===count ?
      "えらんだ まとまりを、うつす くらいに おこう。" :
      count===10?"10こ タップして、ひとつの まとまりに しよう。":"ほどく まとまりを 1こ えらぼう。";
  }

  function hint(work,state) {
    const level=state.level;
    if(work.kind==="place") return [
      "上と 下の 数の、いちばん 右を 見よう。",
      "一けたの 数は、一の まとまり。上と 下で 同じ くらいに おくよ。",
      "うすい 数を 見て、おなじ ところへ 自分で おこう。",
      "べつの しきでも、いちばん 右を そろえよう。"
    ][level-1];
    const grouping=countToMove(work)===10;
    return [
      placeNames[work.from]+"の まとまりを 見よう。",
      grouping?"同じ くらいで 10こ えらんだら、すぐ 左へ はこぼう。":"同じ くらいで 1こ えらんだら、すぐ 右へ はこぼう。",
      grouping?"左へ うつすと、10こが 大きな まとまり 1こに なるよ。":"右へ うつすと、1こが 小さな まとまり 10こに なるよ。",
      "べつの しきで、どの くらいから どちらへ かえたか たしかめよう。"
    ][level-1];
  }

  function feedback(work, verdict, destination) {
    if(work.kind==="place") {
      if(verdict==="pick") return "さきに「"+work.digit+"」を おそう。";
      return placeNames[destination]+"に おいたね。いちばん 右の 数字 どうしを そろえよう。";
    }
    if(verdict==="pick") return "さきに、うつす まとまりを えらぼう。";
    if(verdict==="source") return "ちがう くらいが まざっているよ。"+placeNames[work.from]+"だけ えらぼう。";
    if(verdict==="count"||verdict==="tiles") return "いま えらんだ 数を たしかめよう。"+countToMove(work)+"こで かえられるよ。";
    return countToMove(work)===10?"大きな まとまりに するよ。えらんだ くらいの すぐ 左は どこ？":
      "小さな まとまりに するよ。えらんだ くらいの すぐ 右は どこ？";
  }

  function alignmentBoard(work,cell,esc,names) {
    const digits=String(work.large).padStart(3," ").split("");
    const row='<div class="column-work-row"><span aria-hidden="true">'+(work.upper?"＋":"")+'</span>'+
      digits.map((digit,i)=>'<span class="p'+i+'">'+esc(digit)+'</span>').join("")+'</div>';
    const placement='<div class="column-work-row"><span aria-hidden="true">'+(work.upper?"":"＋")+'</span>'+
      names.map((_,i)=>cell(i)).join("")+'</div>';
    return '<div class="column-placement"><div class="column-work-row column-work-axis"><span></span>'+
      names.map((name,i)=>'<span class="p'+i+'">'+name+'</span>').join("")+'</div>'+
      (work.upper?placement+row:row+placement)+'<div class="column-work-baseline"></div></div>';
  }

  function render(work,state,esc,names,fadeResult) {
    const target=(i,contents,guide=false)=>'<button type="button" id="column-work-to-'+i+'" class="column-work-target p'+i+
      (guide?' column-work-guide':'')+'" data-column-action="work-drop" data-place="'+i+'" aria-label="'+names[i]+'に おく">'+contents+'</button>';
    if (work.kind==="place") {
      const model=!state.hideModel&&(work.model||state.level>=3);
      const cell=i=>state.done?'<span class="p'+i+'">'+(i===2?work.digit:"")+'</span>':
        target(i,i===2&&model?'<span class="column-work-ghost">'+work.digit+'</span>':'<span aria-hidden="true">□</span>',
          state.guide==="place"&&i===2);
      return (state.done?"":'<button class="quiet-button column-work-token" type="button" id="column-work-first" data-column-action="work-pick" data-work-drag aria-pressed="'+Boolean(state.picked)+'" aria-label="'+work.digit+'を もつ">'+work.digit+'</button>')+
        alignmentBoard(work,cell,esc,names)+
        (state.done?"":'<p class="column-work-instructions">数字を おしてから わくを おす。<br>数字を はこんでも いいよ。'+
        (model?'<br>うすい 数は おく ばしょの お手本。':'')+'</p>');
    }
    const model=work.model;
    if(state.done&&fadeResult) return "";
    const granted=state.done?model.after:model.before;
    const tiles=state.tiles||[];
    const mark=(count,column)=>Array.from({length:count},(_,i)=>{
      const selected=tiles.some(([c,index])=>c===column&&index===i);
      const changed=state.done&&column===work.to&&i>=model.before[column];
      const glyph='<span aria-hidden="true" class="unit-glyph shape'+column+(changed?' exchanging':'')+'"></span>';
      return state.done?glyph:'<button type="button" id="'+(column===model.before.findIndex(Boolean)&&i===0?'column-work-first':'column-work-'+column+'-'+i)+
        '" data-column-action="work-tile" data-place="'+column+'" data-tile="'+i+'" class="column-work-tile" aria-label="'+names[column]+' '+(i+1)+'こめ" aria-pressed="'+selected+'">'+glyph+'</button>';
    }).join("");
    return '<div class="column-active-exchange"><div class="column-work-bundles">'+granted.map((n,i)=>
      '<section class="p'+i+(!state.done&&i===work.from&&(state.level||state.guide==="source")?' column-work-guide':'')+
      '"><b>'+names[i]+'<br>'+n+'こ</b>'+
      (state.done?"":target(i,"ここへ",i===work.to&&(state.guide==="destination"||state.level>=2)))+
      '<div class="column-work-tiles">'+mark(n,i)+'</div></section>').join("")+'</div>'+
      (state.done?'<p class="column-work-instructions">'+esc(placeNames[work.from])+'の '+countToMove(work)+'こを、'+esc(placeNames[work.to])+'の '+(model.after[work.to]-model.before[work.to])+'こに かえたよ。'+
        '</p>':
        '<div class="column-work-controls"><span class="column-work-token column-work-group"'+(tiles.length?' data-work-drag':'')+'>'+tiles.length+'こ えらんだ</span>'+
        '<button type="button" class="quiet-button" data-column-action="work-clear"'+(tiles.length?'':' disabled')+'>えらびなおす</button></div>'+
        '<p class="column-work-instructions">えらんだら、うつす くらいの「ここへ」を おそう。</p>')+'</div>';
  }

  function exchangeLanes(counts, before, names, writing) {
    return '<div class="column-work-bundles column-exchange-lanes">'+counts.map((count,i)=>{
      const changed=before&&before[i]!==count;
      const old=writing&&changed ? '<del aria-label="もとの 数 '+before[i]+'">'+before[i]+'</del> ' : "";
      const marks=('<span class="unit-glyph shape'+i+'"></span>').repeat(count);
      return '<section class="p'+i+(changed ? ' column-work-guide' : '')+'">'+
        '<b>'+names[i]+'</b><span>'+old+'<strong data-count="'+count+'">'+count+'こ</strong></span>'+
        '<div class="bundle-icons" aria-hidden="true">'+marks+'</div></section>';
    }).join("")+'</div>';
  }
  function exchangeExample(grouping, moved) {
    const shape = moved === grouping ? 0 : 1;
    const count = shape === 0 ? 1 : 10;
    const unit = shape === 0 ? "百の まとまり" : "十の たば";
    const name = unit+" "+count+"こ";
    const pieces = ('<span class="unit-glyph shape'+shape+'"></span>').repeat(count);
    return '<div class="column-exchange-demo" role="img" aria-label="'+name+'">'+
      '<strong>'+name+'</strong><div class="column-exchange-pieces" aria-hidden="true">'+pieces+'</div></div>';
  }

  function bindPlacement(host, drop, targetSelector = "[data-column-action=work-drop]") {
    let gesture;
    host.addEventListener("pointerdown",event=>{
      const token=event.target.closest("[data-work-drag]");
      if (!token || token.disabled || !event.isPrimary || event.button!==0) return;
      gesture={id:event.pointerId,token,x:event.clientX,y:event.clientY,moving:false};
      token.setPointerCapture(event.pointerId);
    });
    host.addEventListener("pointermove",event=>{
      if (gesture?.id!==event.pointerId) return;
      const dx=event.clientX-gesture.x, dy=event.clientY-gesture.y;
      if (!gesture.moving && Math.hypot(dx,dy)<8) return;
      gesture.moving=true;
      gesture.token.classList.add("column-work-moving");
      gesture.token.style.transform="translate("+dx+"px,"+dy+"px)";
    });
    function end(event) {
      if(gesture?.id!==event.pointerId) return;
      const {token,moving}=gesture;
      gesture=undefined;
      token.style.transform="";
      token.classList.remove("column-work-moving");
      if(!moving || event.type!=="pointerup") return;
      const to=document.elementFromPoint(event.clientX,event.clientY)?.closest(targetSelector);
      if(to&&host.contains(to)) drop(token,to);
    }
    host.addEventListener("pointerup",end);
    host.addEventListener("pointercancel",end);
    host.addEventListener("lostpointercapture",end);
  }

  return {render,prompt,hint,feedback,bindPlacement,alignmentBoard,exchangeExample,exchangeLanes};
})();
