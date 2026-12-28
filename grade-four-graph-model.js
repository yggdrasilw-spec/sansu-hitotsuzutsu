"use strict";

const GradeFourGraphModel = (() => {
  const line = ([x1,y1],[x2,y2],style) =>
    '<line class="'+style+'" x1="'+x1+'" y1="'+y1+'" x2="'+x2+'" y2="'+y2+'"/>';
  const text = ([x,y],value,style) => '<text class="'+style+'" x="'+x+'" y="'+y+'">'+value+'</text>';
  const point = ([x,y],style) => '<circle class="'+style+'" cx="'+x+'" cy="'+y+'" r="4.5"/>';
  const triangle = ([x,y]) => '<polygon class="series-b-point" points="'+x+','+(y-6)+' '+(x+6)+','+(y+5)+' '+(x-6)+','+(y+5)+'"/>';
  const selected = (ctx,kind) => ctx.completed?.find(step=>step.kind===kind);
  const note = value => '<p class="g4track-note" data-read-question>'+value+'</p>';

  function record(m,ctx) {
    const index = ctx.current?.column ?? (m.mode==="readback"?m.marked:null);
    const pending=m.mode==="readback"&&!selected(ctx,"g4-read");
    const marked = ctx.support && index!=null;
    return '<table class="g4track-table g4line-table"><caption>よう日ごとの 記ろく</caption><thead><tr>'+
      '<th scope="col">よう日</th>'+m.days.map(d=>'<th scope="col">'+d+'</th>').join("")+
      '</tr></thead><tbody><tr><th scope="row">数（こ）</th>'+
      m.values.map((value,i)=>'<td'+(marked&&i===index?' class="active-row"':"")+'>'+(pending&&i===index?"□":value)+'</td>').join("")+
      '</tr></tbody></table>';
  }

  function graph(m,ctx) {
    const current=ctx.current;
    const relation=m.mode==="relation";
    const drawing=m.mode==="point"||m.mode==="draw";
    const pickedScale=selected(ctx,"g4-scale")?.answer ?? (current?.kind==="g4-scale" ? ctx.guess : 0);
    const tick=pickedScale ? m.alternate : m.tick;
    const x=i=>72+i*71;
    const y=value=>179-(value-m.low)/tick*24;
    const a=i=>[x(i),y(m.values[i])];
    const b=i=>[x(i),y(m.second[i])];
    const completed=ctx.completed||[];
    const placed=drawing ? completed.filter(step=>step.kind==="g4-plot").map(step=>step.column) : [0,1,2,3];
    const joined=drawing ? completed.filter(step=>step.kind==="g4-connect").map(step=>step.column) : [0,1,2];
    const finding=m.mode==="change" && current?.kind==="g4-interval";
    const inspection=m.mode==="change" ? finding ? ctx.guess ?? (ctx.support ? m.section : null) : m.section : null;
    const pairs=ctx.support && m.comparePeriods ? [0,1,2] :
      (inspection!=null ? [inspection] : ctx.support && ["g4-direction","g4-difference"].includes(current?.kind) ? [m.section] : []);
    const following=current?.kind==="g4-relation-follow";
    const keyColumn=following ? (ctx.guess??(ctx.guide?current.answer:0)) : current?.column ??
      (ctx.support && current?.kind==="g4-relation-verify" ? 3 :
        ctx.support && ["g4-read","g4-series","g4-dual-difference"].includes(current?.kind) ? m.marked : null);
    const inspectGain=ctx.support && ["g4-relation-gain","g4-relation-rule"].includes(current?.kind);
    const gainGuide=inspectGain ? line(a(0),[x(1),a(0)[1]],"guide-column")+
      line([x(1),a(0)[1]],a(1),"reading-pair") : "";
    const vertical=keyColumn==null ? "" : line([x(keyColumn),y(m.low)],[x(keyColumn),35],"guide-column");
    const grid=Array.from({length:m.max+1},(_,i)=>{
      const value=m.low+i*tick;
      return line([53,y(value)],[302,y(value)],"grid")+
        (relation || i%2===0 || (m.low&&i===0) ? text([46,y(value)+4],value,"axis-value") : "");
    }).join("");
    const scaleHint=ctx.support&&current?.kind==="g4-tick" ?
      line([61,y(m.low)],[61,y(m.low+tick)],"reading-pair")+
      line([56,y(m.low)],[67,y(m.low)],"chart-axis")+
      line([56,y(m.low+tick)],[67,y(m.low+tick)],"chart-axis") : "";
    const cutHint=ctx.support&&current?.kind==="g4-baseline" ? line([57,y(m.low)],[83,y(m.low)],"reading-pair") : "";
    const band=inspection==null ? "" : '<rect class="g4line-interval-band" x="'+x(inspection)+'" y="35" width="71" height="144"/>';
    const levels=inspection==null || finding ? "" : [...new Set([inspection,inspection+1].map(i=>m.values[i]))].map(value=>
      line([53,y(value)],[x(inspection+1),y(value)],"g4line-height-guide")).join("");
    const chart=band+grid+vertical+scaleHint+cutHint+gainGuide+levels+
      m.days.map((day,i)=>line([x(i),35],[x(i),179],"grid-vertical")+text([x(i),207],day,"day-label")).join("")+
      line([53,35],[53,m.low?184:179],"chart-axis")+line([53,179],[302,179],"chart-axis")+
      text([27,23],relation?"まい":"こ","unit-label")+
      (m.low ? '<path class="axis-cut" d="M47 188 L51 184 L55 190 L59 186"/><path class="axis-cut" d="M47 193 L51 189 L55 195 L59 191"/>' +
        line([53,195],[53,200],"chart-axis")+text([46,201],0,"axis-value") : "")+
      pairs.map(i=>line(a(i),a(i+1),"reading-pair")).join("")+
      joined.map(i=>line(a(i),a(i+1),"series-a")).join("")+
      (m.second ? [0,1,2].map(i=>line(b(i),b(i+1),"series-b")).join("") : "")+
      placed.map(i=>point(a(i),following&&i===keyColumn?"preview-point":"series-a-point")).join("")+
      (m.second ? [0,1,2,3].map(i=>triangle(b(i))).join("") : "");
    const joining=current?.kind==="g4-connect" && !joined.includes(current.column);
    const connect=joining && ctx.guess!=null ? line(a(current.column),a(current.endpoints[ctx.guess]),"preview-link") : "";
    const anchor=joining ? point(a(current.column),"g4line-anchor") : "";
    const endpoints=joining && !ctx.staticExample ? current.endpoints.map((column,i)=>{
      const [cx,cy]=a(column);
      const style=ctx.guess===i?"g4line-endpoint-ring picked":"g4line-endpoint-ring";
      return '<circle class="'+style+'" cx="'+cx+'" cy="'+cy+'" r="9" aria-hidden="true"/>';
    }).join("") : "";
    const plot=current?.kind==="g4-plot" && !placed.includes(current.column);
    const preview=plot && ctx.guess!=null ? point([x(current.column),y(ctx.guess)],"preview-point") : "";
    const hitHeight=Math.min(24, (y(m.low)-y(m.low+tick)));
    const plotTargets=plot && !ctx.staticExample ? Array.from({length:m.max+1},(_,i)=>{
      const value=m.low+i*m.tick;
      const focused=value===(ctx.guess??m.low);
      return '<rect class="g4line-target" x="'+(x(current.column)-24)+'" y="'+(y(value)-hitHeight/2)+'" width="48" height="'+hitHeight+
        '" role="button" tabindex="'+(focused?0:-1)+'" aria-label="'+value+'こに 点を 打つ" aria-pressed="'+(value===ctx.guess)+
        '" data-g4-plot="'+value+'"/>';
    }).join("") : "";
    const joinTargets=joining && !ctx.staticExample ? current.endpoints.map((column,i)=>{
      const [cx,cy]=a(column);
      const pressed=ctx.guess===i;
      return '<rect class="g4line-target g4line-endpoint" x="'+(cx-25)+'" y="'+(cy-23)+'" width="50" height="46"'+
        ' role="button" tabindex="'+((ctx.guess??0)===i?0:-1)+'" aria-pressed="'+pressed+'" aria-label="'+m.days[column]+'よう日の 点を えらぶ" data-g4-connect="'+i+'"/>';
    }).join("") : "";
    const intervalTargets=finding && !ctx.staticExample ? m.days.slice(0,-1).map((name,i)=>
      '<rect class="g4line-target g4line-interval-target" x="'+(x(i)+1)+'" y="35" width="69" height="144" role="button" tabindex="'+
      ((ctx.guess??0)===i?0:-1)+'" aria-label="'+name+'よう日から '+m.days[i+1]+'よう日の 区間" aria-pressed="'+(ctx.guess===i)+
      '" data-g4-interval="'+i+'"/>').join("") : "";
    const assist=m.low ? " たての 0と "+m.low+"の 間は 省略されています。" : "";
    const chartReading=drawing ? placed.map(i=>m.days[i]+" "+m.values[i]+"こ").join("、") :
      m.days.map((name,i)=>name+" "+(m.second?"A "+m.values[i]+"こ、B "+m.second[i]:m.values[i])+(relation?"まい":"こ")).join("、");
    return note(m.title)+(drawing||m.mode==="readback"?record(m,ctx):"")+
      (m.second?'<p class="g4line-key"><span>● A（実線）</span><span>▲ B（破線）</span></p>':"")+
      (plotTargets?'<p data-action-cue="tap">グラフの 高さを おそう。キーなら ↑↓で えらび、Enterで 打とう。</p>':"")+
      (joinTargets?'<p data-action-cue="tap">輪の 点から 結ぶ 相手の 点を おそう。キーなら ←→で えらび、Enter。</p>':"")+
      (intervalTargets?'<p data-action-cue="tap">グラフの 2つの 曜日の 間を おそう。キーなら ←→と Enter。</p>':"")+
      '<svg class="g4line-chart" viewBox="0 0 320 216" role="'+(plotTargets||joinTargets||intervalTargets?"group":"img")+'" aria-label="'+(relation?"回数と カードの 枚数の グラフ。":"よう日ごとの 数の グラフ。")+assist+
      (chartReading?" "+chartReading:"まだ 点が ありません。")+'">'+chart+connect+anchor+endpoints+preview+plotTargets+joinTargets+intervalTargets+'</svg>'+
      (m.low?note("切れ目は、0から "+m.low+"までの 途中の 目盛りを 省いている しるしです。"):"");
  }

  function classification(m,ctx) {
    const row=Math.floor(m.target/2), col=m.target%2;
    const current=ctx.current?.kind;
    const rowFocus=selected(ctx,"g4-row") || current==="g4-row"&&ctx.guess!=null;
    const columnFocus=selected(ctx,"g4-column") || current==="g4-column"&&ctx.guess!=null;
    const showValue=selected(ctx,"g4-cell");
    const activeRow=rowFocus? (current==="g4-row"?ctx.guess:row) : ctx.support&&current==="g4-row-total" ? row : -1;
    const activeCol=columnFocus? (current==="g4-column"?ctx.guess:col) : ctx.support&&current==="g4-column-total" ? col : -1;
    const showCards=Array.from({length:Math.max(...m.cells)},(_,n)=>
      [0,3,1,2].filter(i=>m.cells[i]>n).map(i=>{
        const r=Math.floor(i/2), c=i%2;
        const lit=(activeRow!==-1||activeCol!==-1)&&(activeRow===-1||r===activeRow)&&(activeCol===-1||c===activeCol);
        return '<span class="'+(lit?"active-slot":"")+'"><b class="'+(r===0?"red-token":"blue-token")+'">'+(c===0?"●":"★")+
          '</b> '+m.rows[r]+m.cols[c]+'</span>';
      }).join("")).join("");
    const table='<table class="g4track-table g4line-table"><caption>色と 形の 表</caption><thead><tr>'+
      '<th scope="col">色 ＼ 形</th>'+m.cols.map((c,i)=>'<th scope="col"'+(i===activeCol?' class="active-row"':"")+'>'+c+'</th>').join("")+
      '</tr></thead><tbody>'+m.rows.map((r,i)=>'<tr'+(i===activeRow?' class="active-row"':"")+'><th scope="row">'+r+'</th>'+
        m.cols.map((_,j)=>'<td'+(j===activeCol?' class="active-row"':"")+'>'+
          (m.tally||i*2+j===m.target&&showValue?m.cells[i*2+j]:"□")+'</td>').join("")+'</tr>').join("")+'</tbody></table>';
    return (m.tally?"":'<div class="g4line-tokens" aria-label="色と 形の 札">'+showCards+'</div>')+table;
  }

  function render(model,context) {
    switch(model.kind) {
      case "g4-line-chart": return graph(model,context);
      case "g4-cross-table": return classification(model,context);
      case "g4-graph-purpose": return note("時間と ともに 同じ ものを 何回か はかった 記ろくを さがします。");
      default: return "";
    }
  }
  return {render};
})();
