"use strict";

const GradeFourModel = (() => {
  const point = ([x,y]) => x+","+y;
  const line = (a,b,style) => '<line class="'+style+'" x1="'+a[0]+'" y1="'+a[1]+'" x2="'+b[0]+'" y2="'+b[1]+'"/>';
  const label = ([x,y],text,anchor="middle") =>
    '<text x="'+x+'" y="'+y+'" text-anchor="'+anchor+'">'+text+'</text>';
  const polygon = (points,style) => '<polygon class="'+style+'" points="'+points.map(point).join(" ")+'"/>';
  const frame = body => '<svg class="g4-diagram" viewBox="0 0 320 225" aria-hidden="true">'+body+'</svg>';
  const length = ([x,y],[a,b]) => Math.hypot(a-x,b-y);
  const geometryGrid = (map, columns, rows) =>
    Array.from({length:2*columns+1},(_,i) => line(map([i-columns,-rows]),map([i-columns,rows]),"grid")).join("")+
    Array.from({length:2*rows+1},(_,i) => line(map([-columns,i-rows]),map([columns,i-rows]),"grid")).join("");
  const dot = ([x,y]) => '<circle class="g4-point" cx="'+x+'" cy="'+y+'" r="4"/>';
  const between = (a,b,t) => a.map((v,i)=>v+(b[i]-v)*t);
  const translated = ([x,y],dx,dy) => [x+dx,y+dy];

  function lines(q,tool,choice) {
    const {picture:p} = q;
    const coordinates = p.segments.flat().concat(p.endpoints || [],p.origin ? [p.origin] : []);
    const max = Math.max(5,...coordinates.flat().map(Math.abs));
    const columns = Math.max(5,...coordinates.map(([x])=>Math.abs(x)));
    const extentY = Math.max(1,...coordinates.map(([,y])=>Math.abs(y)));
    const rows = Math.max(4,extentY);
    // Scale both axes together so the given line, points and labels fit even on retries.
    const step = p.kind==="draw" ? Math.min(24,140/columns,96/rows,86/extentY) : Math.min(24,93/max);
    const map = ([x,y]) => [160+x*step,110-y*step];
    const segments = p.segments.map(pair => pair.map(map));
    let body = (p.kind==="draw" ? geometryGrid(map,columns,rows) : "") +
      segments.map(([a,b],i) => line(a,b,i ? "other" : "edge")).join("");
    if (p.kind === "draw") {
      const origin = map(p.origin);
      const positions = p.endpoints.map(map);
      if (choice != null) body += line(origin,positions[choice],"trace");
      body += dot(origin)+label(translated(origin,-10,16),"P");
      body += positions.map((at,i)=>dot(at)+label(translated(at,0,-9),q.options[i])).join("");
    }
    if (tool && p.kind==="lines") {
      if (q.prompt.includes("平行") && !q.prompt.includes("垂直")) {
        [0.27,0.72].forEach(t => {
          body += line(between(...segments[0],t),between(...segments[1],t),"guide");
        });
      } else {
        // Align a right angle to one given line without tracing the second line.
        const [a,b] = segments[0];
        const d = length(a,b);
        const dx = (b[0]-a[0])*27/d;
        const dy = (b[1]-a[1])*27/d;
        const mid = between(a,b,0.5);
        body += polygon([mid,translated(mid,dx,dy),translated(mid,dx-dy,dy+dx),translated(mid,-dy,dx)],"right-angle");
      }
    }
    return frame(body);
  }

  function quad(p,tool) {
    const x = p.points.map(at=>at[0]);
    const y = p.points.map(at=>at[1]);
    const min = [Math.min(...x),Math.min(...y)];
    const max = [Math.max(...x),Math.max(...y)];
    const step = Math.min(215/(max[0]-min[0]),138/(max[1]-min[1]));
    const center = between(min,max,0.5);
    const points = p.points.map(([x,y])=>[160+(x-center[0])*step,110-(y-center[1])*step]);
    let body = polygon(points,"shape");
    if (tool && p.property==="parallel") {
      body += line(points[0],points[1],"guide")+line(points[2],points[3],"guide");
      body += line(points[1],points[2],"other dashed")+line(points[3],points[0],"other dashed");
    }
    if (p.property==="diagonal") body += line(points[0],points[2],"edge")+line(points[1],points[3],"other");
    if (tool && p.property==="diagonal") {
      const center = between(points[0],points[2],0.5);
      const along = between(center,points[1],0.22);
      const dx = along[0]-center[0];
      const dy = along[1]-center[1];
      const aside = translated(center,-dy,dx);
      body += polygon([center,along,[along[0]+aside[0]-center[0],along[1]+aside[1]-center[1]],aside],"right-angle");
    }
    if (p.property==="sides") {
      const initial=length(points[0],points[1]);
      body += points.map((point,i)=>{
        const next=points[(i+1)%4];
        const at=between(point,next,0.5);
        const far=translated(at,(at[0]-160)*0.31,(at[1]-110)*0.31);
        return label(far,Math.abs(length(point,next)-initial)<0.01 ? "｜" : "‖");
      }).join("");
    }
    return frame(body+points.map((at,i)=>dot(at)+label(translated(at,(at[0]-160)*0.16,(at[1]-110)*0.14+5),"ABCD"[i])).join(""));
  }

  const tile = ([x,y],w,h,style) => '<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" class="'+style+'"/>';
  function area(p,tool,marked,choice) {
    const step = Math.min(235/p.width,128/p.height);
    const left = (320-p.width*step)/2;
    const top = (194-p.height*step)/2+4;
    const at = (col,row) => [left+col*step,top+row*step];
    const w=p.width,h=p.height;
    const right=w-(p.cut || 0);
    const lshape = p.kind==="composite";
    let body;
    if (p.kind === "half") {
      body = polygon([at(0,h),at(w,h),at(w,0)],"shape");
      if (tool) body += polygon([at(0,0),at(0,h),at(w,0)],"shape-light");
    } else {
      body = polygon(lshape ? [at(0,0),at(right,0),at(right,p.cutHeight),at(w,p.cutHeight),at(w,h),at(0,h)] :
        [at(0,0),at(w,0),at(w,h),at(0,h)],"shape");
    }
    if (p.kind==="tiles" && p.cut) body += tile(at(right,0),p.cut*step,step,"empty-tile");
    if (p.kind==="tiles" || p.kind==="half" || p.grid || tool) {
      for(let i=0;i<=w;i++) body += line(at(i,0),at(i,h),"grid");
      for(let i=0;i<=h;i++) body += line(at(0,i),at(w,i),"grid");
    }
    if (p.kind==="tiles" || p.grid) {
      const tiles = tilePositions(p);
      body += marked.map(i => {
        const [c,r]=tiles[i];
        return label(translated(at(c+0.5,r+0.5),0,5),"✓");
      }).join("");
      body += label([160,189],"1マスの 1辺は 1 cm");
    } else if (p.kind==="half") {
      body += label([160,189],"1マスの 1辺は 1 cm");
    } else {
      body += label(translated(at(w/2,h),0,22),p.unknown ? "？ cm" : w+" cm");
      body += label(translated(at(0,h/2),-8,5),h,"end");
      if (lshape) {
        body += label(translated(at(right+p.cut/2,p.cutHeight),0,-8),p.cut+" cm");
        body += label(translated(at(right,0),8,15),p.cutHeight+" cm","start");
        if (p.mode==="sum" || p.mode==="seam" && p.lines[choice]===0) body += line(at(right,p.cutHeight),at(right,h),"trace");
        if (p.mode==="seam" && p.lines[choice]===1) body += line(at(0,p.cutHeight),at(right,p.cutHeight),"other dashed");
        if (p.mode==="seam" && p.lines[choice]===2) body += line(at(right,p.cutHeight),at(0,h),"trace");
        if (tool && p.mode==="subtract") body += line(at(right,0),at(w,0),"trace")+line(at(w,0),at(w,p.cutHeight),"trace");
      }
      body += label([160,208],"辺の 長さの たんいは cm");
    }
    return frame(body);
  }

  function tilePositions(p) {
    if (!(p.kind==="tiles" || p.grid)) return [];
    return Array.from({length:p.height},(_,r)=>Array.from({length:p.width},(_,c)=>[c,r])).flat()
      .filter(([c,r])=>r!==0 || c < p.width-(p.cut || 0));
  }
  function render(q,{tool=false,marked=[],choice=null}={}) {
    const p=q.picture;
    if (!p || p.kind==="convert") return "";
    if (p.kind==="lines" || p.kind==="draw") return lines(q,tool,choice);
    if (p.kind==="quad") return quad(p,tool);
    return area(p,tool,marked,choice);
  }

  function aid(q) {
    switch(q.picture?.kind) {
      case "lines": return q.prompt.includes("平行") && !q.prompt.includes("垂直") ? "はばを 見る 線" : "直角カード";
      case "draw": return "";
      case "quad": return q.picture.property==="diagonal" ? "対角線に 直角カードを あてる" :
        q.picture.property==="parallel" ? "向かい合う 辺に 印を つける" : "";
      case "half": return "同じ 三角形を 合わせる";
      case "rectangle": return "方眼を かさねる";
      case "composite": return q.picture.mode==="subtract" ? "外側の 長方形を かく" : "";
      default: return "";
    }
  }

  function describe(q) {
    const p = q.picture;
    if (!p) return "";
    if (p.kind==="draw") {
      const delta = ([x,y]) => (x ? (x>0?"右":"左")+Math.abs(x) : "")+(y ? (y>0?"上":"下")+Math.abs(y) : "");
      const difference = ([x,y],[a,b])=>[a-x,b-y];
      return "青い 線の 向きは "+delta(p.base)+"。Pから "+p.endpoints.map((e,i)=>q.options[i]+"は "+delta(difference(p.origin,e))).join("、")+"です。";
    }
    if (p.kind==="composite") return "外側の たては "+p.height+" cm、横は "+p.width+" cm。"+
      "右上の あきは、たて "+p.cutHeight+" cm、横 "+p.cut+" cmです。";
    if (p.kind==="rectangle") return "たては "+p.height+" cm"+(p.unknown ? "。" : "、横は "+p.width+" cmです。");
    if (p.kind==="tiles" || p.kind==="half") return "方眼の 1マスの 1辺は 1 cmです。";
    if (p.property==="sides") return "同じ 印の 辺は、長さが 同じです。";
    return "";
  }

  return {render,tilePositions,aid,describe};
})();
