"use strict";

const GradeFourTrackModel = (() => {
  const {polygons,edges}=GradeFourChange;
  const {groupsOf,grouped,reading,names,placeNames}=GradeFourLarge;
  const line=(a,b,cls)=>'<line class="'+cls+'" x1="'+a[0]+'" y1="'+a[1]+'" x2="'+b[0]+'" y2="'+b[1]+'"/>';
  const text=([x,y],label,cls="")=>'<text class="'+cls+'" x="'+x+'" y="'+y+'">'+label+'</text>';
  const dot=([x,y],cls)=>'<circle class="'+cls+'" cx="'+x+'" cy="'+y+'" r="5"/>';
  const figure=(s,description,height=145)=>'<svg class="g4track-art" viewBox="0 0 320 '+height+
    '" role="img" aria-label="'+description+'">'+s+'</svg>';
  const note=(message)=>'<p class="g4track-note" data-read-question>'+message+"</p>";
  const done=(ctx,kind)=>ctx.completed?.find(step=>step.kind===kind);

  function tiles(m,state){
    const limit=m.type==="rect"?m.total-1:6;
    const movable=state.current?.kind==="change-move";
    const displayed=movable && Number.isInteger(state.guess) ? state.guess :
      done(state,"change-move")?.answer ?? m.start;
    const n=Math.max(1,Math.min(displayed,limit));
    const cells=polygons(m.type,n,m.total);
    const before=polygons(m.type,Math.max(1,n-1),m.total);
    const previous=edges(before).filter(e=>e.count===1).map(e=>[e.a.join(","),e.b.join(",")].sort().join(";"));
    const all=cells.flat();
    const offset=m.type==="triangles"?0.5:0;
    const height=m.type==="triangles" ? Math.sqrt(3)/2 : 1;
    const maxX=Math.max(...all.map(([x,y])=>x+offset*y));
    const maxY=Math.max(...all.map(([,y])=>y*height));
    const scale=Math.min(30,250/Math.max(1,maxX),106/Math.max(1,maxY));
    const x0=(320-maxX*scale)/2;
    const y0=(145-maxY*scale)/2;
    const point=([x,y])=>[x0+(x+offset*y)*scale,y0+y*height*scale];
    const key=(edge)=>[edge.a.join(","),edge.b.join(",")].sort().join(";");
    const highlight=state.support || movable;
    const occupied=new Set(before.map(cell=>cell.map(p=>p.join(",")).join(";")));
    const shape=cells.map(cell=>'<polygon class="tile'+(highlight && !occupied.has(cell.map(p=>p.join(",")).join(";"))?" added":"")+'" points="'+
      cell.map(point).map(p=>p.join(",")).join(" ")+'"/>').join("");
    const boundaries=edges(cells).map(e=>{
      const replaced=m.type!=="rect" && n>1 && previous.includes(key(e)) && e.count>1;
      if(e.count>1 && (!highlight || !replaced))return "";
      const cls=e.count===1 ? "outside"+(highlight && n>1 && !previous.includes(key(e))?" fresh":"") : "shared";
      return line(point(e.a),point(e.b),cls);
    }).join("");
    return {n,svg:figure(shape+boundaries,m.xLabel+"が "+n+"の 図。青い 線は 外まわり。")};
  }

  function shape(m,ctx){
    const art=tiles(m,ctx);
    const opened=done(ctx,"change-cell") || ctx.solved;
    const moved=ctx.current?.kind==="change-move" ? art.n : done(ctx,"change-move")?.answer ?? m.start;
    const rows=m.rows.map(({x,y,hide})=>{
      const selected=x===moved;
      return '<tr'+(selected?' class="active-row"':"")+'><td>'+x+'</td>'+
        '<td'+(hide&&!opened?' aria-label="まだ 入れて いない 数"':"")+'>'+(hide&&!opened?"□":y)+"</td></tr>";
    }).join("");
    return note(m.story)+art.svg+
      '<table class="g4track-table"><caption>二つの 量の 対応</caption><thead><tr><th scope="col">'+m.xLabel+
      '</th><th scope="col">'+m.yLabel+'</th></tr></thead><tbody>'+rows+"</tbody></table>";
  }

  function namesOfGroup(i){return i===0?"一のまとまり":names[i];}
  function placeRows(value,ctx,config={}){
    const digits=groupsOf(value);
    const m=config;
    const current=ctx.current;
    const masked=m.hidden && !ctx.solved;
    const shifted=done(ctx,"shift-direction");
    const active=current?.kind==="group-place" && Number.isInteger(ctx.guess) ? ctx.guess : m.focusGroup;
    // A chart can show a leading all-zero group so learners can see the boundary of an unused position.
    const maxGroup=digits[3] ? 3 : digits[2] ? Math.max(m.focusGroup??0,2) : Math.max(m.focusGroup??0,1);
    return '<div class="g4track-places">'+Array.from({length:maxGroup+1},(_,j)=>{
      const i=maxGroup-j;
      const useHint=ctx.support && current?.kind==="group-place";
      const label=m.maskLabels && i===m.focusGroup && !done(ctx,"group-place") && !ctx.solved ?
        "何のまとまり？" : namesOfGroup(i);
      const parts=String(digits[i]).padStart(4,"0");
      return '<section class="'+(i===active?"active-group":"")+'"><h4>'+label+'</h4><div class="g4track-slots">'+
        [...parts].map((d,k)=>{
          const focus=i*4+3-k===m.focusColumn;
          const marked=useHint && i===m.focusGroup ? " support-slot" : "";
          return '<span class="'+(focus?"active-slot":"")+marked+'"><small>'+placeNames[3-k]+"</small><b>"+
            (masked?"□":d)+"</b></span>";
        }).join("")+"</div></section>";
    }).join("")+"</div>"+
      (shifted && !ctx.solved ? "<p>数字の カードが "+m.direction+"へ 一つ うつりました。</p>" : "");
  }

  function place(m,ctx){
    const shifted=done(ctx,"shift-direction")?.answer;
    const work=m.shift && shifted!=null;
    const value=work ? shifted===0? BigInt(m.value)*10n:BigInt(m.value)/10n : BigInt(m.value);
    const original=m.hidden ? m.groups.map((g,i)=>g ? g+names[i] : "").reverse().filter(Boolean).join("　") :
      grouped(m.value);
    return note(original)+placeRows(value,ctx,m)+
      (ctx.solved ? note(reading(value)) : "");
  }

  function bundle(m,ctx){
    const picked=done(ctx,"bundle-kind");
    const filled=done(ctx,"bundle-fill")?.answer ?? ctx.guess ?? 0;
    const cells=Array.from({length:4},(_,i)=>'<span class="'+(i<filled?"packed":"vacant")+'">'+
      (i<filled?"2500こ":"箱を 置く")+'</span>').join("");
    return '<div class="g4track-bundles">'+cells+'</div>'+
      (ctx.current?.kind==="bundle-fill" ? note(filled+"箱で "+(filled*2500)+"こ。") :
        note("1"+names[m.incoming]+"が 10000こ → "+(picked?"1"+names[m.where]:"新しい まとまり")))+
      (picked ? note("新しい まとまりを "+m.count+"こ 集めます。") : "");
  }

function numberLine(m,ctx){
    const revealed=Boolean(done(ctx,"line-step"));
    const start=BigInt(m.start);
    const interval=BigInt(m.step);
    const value=start+BigInt(m.at)*interval;
    const y=57;
    const x=i=>27+i*33.25;
    const ticks=Array.from({length:9},(_,i)=>line([x(i),y-6],[x(i),y+6],"axis")).join("");
    const labels=figure(line([x(0),y],[x(8),y],"axis")+ticks+
      dot([x(m.at),y],"point-mark")+text([x(m.at),y-18],ctx.solved?grouped(value):"点","mark-label"),"8つの 間を もつ 数直線。点は 左から "+m.at+"つめの 目盛り。",91);
    return '<div class="g4track-labels"><span>左はし '+grouped(m.start)+'</span><span>右はし '+grouped(m.end)+'</span></div>'+
      labels+(revealed?note("1目盛りは "+grouped(interval)+"。"):"");
  }

  function compare(m,ctx){
    const columns=m.values.map(value=>String(value).padStart(Math.max(...m.values.map(x=>x.length)),"0"));
    const shift=columns[0].split("").findIndex((d,i)=>columns[1][i]!==d);
    return '<div class="g4track-compare">'+m.values.map((value,i)=>'<div><strong>'+["ア","イ"][i]+'</strong>'+
      '<span class="large-math-number">'+(ctx.support && shift>=0 ?
        columns[i].slice(0,shift)+'<b>'+columns[i][shift]+'</b>'+columns[i].slice(shift+1) : grouped(value))+
      '</span></div>').join("")+"</div>";
  }

  function arithmetic(m,ctx){
    return note(m.left+names[m.unit]+" "+m.symbol+" "+m.rhs)+
      (ctx.support || done(ctx,"group-calc") ? note("1"+names[m.unit]+"を 一つ分に する。"+m.left+" "+m.symbol+" "+m.b) : "")+
      (done(ctx,"group-calc")?note("答えは "+m.result+names[m.unit]+"。数字に 直そう。"):"");
  }

  function cards(m,ctx){
    const placed=(ctx.completed||[]).filter(step=>step.kind==="card").map(step=>step.digit);
    const chosen=ctx.current?.options?.[ctx.guess];
    const remaining=m.picked.filter(d=>!placed.includes(d));
    return note((m.smallest?"いちばん 小さい ":"いちばん 大きい ")+m.size+"けたの 数を 作ろう。カードは 一回ずつ 使います。")+
      '<div class="g4track-cards" aria-label="並べる ところ">'+Array.from({length:m.size},(_,i)=>{
        const current=i===placed.length;
        return '<span class="'+(current?"active-slot":"")+'">'+(placed[i]??(current&&chosen!=null?chosen:"□"))+'</span>';
      }).join("")+'</div>'+
      (remaining.length ? '<p>残りの カード '+remaining.join("、")+'</p>' : "");
  }

  function render(m,ctx){
    switch(m.kind){
      case "change-shape":return shape(m,ctx);
      case "large-place":return place(m,ctx);
      case "large-bundle":return bundle(m,ctx);
      case "large-line":return numberLine(m,ctx);
      case "large-compare":return compare(m,ctx);
      case "large-arithmetic":return arithmetic(m,ctx);
      case "large-cards":return cards(m,ctx);
    }
    return "";
  }
  return {render};
})();
