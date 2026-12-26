"use strict";

const GradeFiveGraphPattern = (() => {
  const data=typeof module!=="undefined"?require("./grade-five-graph-pattern-data.js"):GradeFiveGraphPatternData;
  const isTask=item=>Object.hasOwn(data.hints,item.kind);
  const symbols=["●","◆","▲"];
  const series=values=>{
    let start=0;
    return values.map((length,index)=>{
      const part={start,length,index};
      start+=length;
      return part;
    });
  };
  const selectedValues=(s)=>[...(s.marks||[]),100].map((n,i,list)=>n-(list[i-1]||0));
  const point=(fraction,r=64)=>[100+r*Math.sin(2*Math.PI*fraction),90-r*Math.cos(2*Math.PI*fraction)];
  function band(values,highlight,build) {
    const parts=series(values).map(({start,length,index})=>{
      if(build&&index===values.length-1) return "";
      const x=10+start*2.8, w=length*2.8;
      return '<rect x="'+x+'" y="8" width="'+w+'" height="35" fill="'+data.colors[index]+'"'+
        (highlight===index?' stroke="#111827" stroke-width="3"':"")+'/>'+
        '<text x="'+(x+w/2)+'" y="31" text-anchor="middle" fill="white">'+symbols[index]+'</text>';
    }).join("");
    const ticks=Array.from({length:21},(_,i)=>{
      const x=10+i*14;
      return '<path d="M'+x+' 43v'+(i%2?4:8)+'"/>'+
        (i%4===0||i===10?'<text x="'+x+'" y="67" text-anchor="middle">'+(i*5)+(i===20?"%":"")+'</text>':"");
    }).join("");
    return '<svg class="g5-gp-band" viewBox="0 0 313 72" aria-hidden="true"><rect x="10" y="8" width="280" height="35" fill="#f1f5f9"/>'+
      parts+'<rect x="10" y="8" width="280" height="35" fill="none" stroke="#475569"/>'+ticks+'</svg>';
  }
  function pie(values,highlight,build) {
    const parts=series(values).map(({start,length,index})=>{
      if(!length||length===100||(build&&index===values.length-1)) return "";
      const a=point(start/100).join(" "), b=point((start+length)/100).join(" ");
      const [x,y]=point((start+length/2)/100,42);
      return '<path d="M100 90 L'+a+' A64 64 0 '+(length>50?1:0)+' 1 '+b+'Z" fill="'+data.colors[index]+'"'+
        (highlight===index?' stroke="#111827" stroke-width="3"':"")+'/>'+
        '<text x="'+x+'" y="'+(y+4)+'" text-anchor="middle" fill="white">'+symbols[index]+'</text>';
    }).join("");
    const ticks=Array.from({length:20},(_,i)=>{
      const a=point(i/20,64),b=point(i/20,i%2?69:73);
      const [x,y]=point(i/20,82);
      return '<path d="M'+a.join(" ")+' L'+b.join(" ")+'"/>'+
        (i%2===0?'<text x="'+x+'" y="'+(y+3)+'" text-anchor="middle">'+(i===0?"0 / 100%":i*5)+'</text>':"");
    }).join("");
    return '<svg class="g5-gp-pie" viewBox="0 0 200 180" aria-hidden="true"><circle cx="100" cy="90" r="64" fill="#f1f5f9"/>'+
      parts+'<circle cx="100" cy="90" r="64" fill="none" stroke="#475569"/>'+ticks+'</svg>';
  }
  function legend(m,showValues) {
    return '<ul class="g5-gp-legend">'+m.names.map((name,i)=>
      '<li><span style="color:'+data.colors[i]+'">'+symbols[i]+'</span> '+name+
      (showValues?" "+m.values[i]+"%":"")+"</li>").join("")+'</ul>';
  }
  function graph(m,s,level) {
    const build=m.kind.endsWith("-build");
    const high=level>=2?m.index:undefined;
    if(m.groups) return '<div class="g5-gp-graph">'+m.groups.map(g=>
      '<div><strong>'+g.name+'（全体 '+g.total+'人）</strong>'+band(g.values,level>=2?0:undefined,false)+
      '<span class="g5-gp-sr">'+m.names[0]+'は0%から'+g.values[0]+'%まで</span></div>').join("")+legend(m,false)+'</div>';
    const marks=s.marks||[];
    const values=build?selectedValues(s):m.values;
    const chart=(m.style==="pie"?pie:band)(values,high,build&&marks.length<2);
    const sequence=series(m.values).map(part=>m.names[part.index]+"は"+part.start+"%から"+(part.start+part.length)+"%まで").join("、");
    const example=build&&level>=2?
      '<div class="g5-gp-example"><p>別の例　15%・30%・55%</p>'+
        (m.style==="pie"?pie:band)([15,30,55],1,false)+'<p>区切りは 15%と 45%。</p></div>':"";
    return '<div class="g5-gp-graph">'+legend(m,build)+chart+
      (build?'<p aria-live="polite">'+(marks.length?"区切り　"+marks.join("%、")+"%":"区切り　まだなし")+'</p>':
        '<span class="g5-gp-sr">'+sequence+'</span>')+example+'</div>';
  }

  function shapeEdges(sides,n) {
    const edges=new Map();
    function edge(a,b) {
      const key=[a.join(","),b.join(",")].sort().join(";");
      const prev=edges.get(key);
      edges.set(key,prev?{a,b,shared:true,added:prev.added}:{a,b,shared:false,added:i});
    }
    let i=0;
    for(;i<n;i++) {
      const x=12+i*(sides===4?35:19);
      const points=sides===4?[[x,12],[x+35,12],[x+35,47],[x,47]]:
        i%2===0?[[x,45],[x+19,12],[x+38,45]]:[[x,12],[x+38,12],[x+19,45]];
      points.forEach((a,j)=>edge(a,points[(j+1)%points.length]));
    }
    return [...edges.values()];
  }
  function sticks(m,s,level) {
    const build=m.kind==="stick-build";
    const n=build?s.count||0:m.count;
    const parts=shapeEdges(m.sides,n);
    const width=(m.sides===4?28:41)+Math.max(2,n)*(m.sides===4?35:19);
    const svg='<svg class="g5-gp-sticks" style="max-width:'+Math.max(180,width*2)+'px" viewBox="0 0 '+width+' 62" aria-hidden="true">'+
      parts.map(({a,b,shared,added})=>'<line x1="'+a[0]+'" y1="'+a[1]+'" x2="'+b[0]+'" y2="'+b[1]+
        '" stroke="'+(shared&&(level>=2||build)?"#a54324":build&&added===n-1?"#247064":"#244e77")+
        '"'+(shared&&(level>=2||build)?' stroke-dasharray="3 7"':"")+'/>').join("")+'</svg>';
    if(build) return '<div class="g5-gp-graph">'+(n?svg:"")+'<p aria-live="polite">形 '+n+'こ · マッチ棒 '+parts.length+'本</p>'+
      (n>1?'<p>点線は、となりと 使い合う辺。</p>':"")+'</div>';
    const counts=m.from?[m.from,m.from+1]:Array.from({length:Math.min(n,3)},(_,i)=>i+1);
    return '<div class="g5-gp-graph">'+svg+(m.kind==="stick-compare"?"":'<table class="g5-gp-table"><tbody>'+
      '<tr><th scope="row">形の数（こ）</th>'+counts.map(i=>'<td>'+i+'</td>').join("")+'</tr>'+
      '<tr><th scope="row">棒の数（本）</th>'+counts.map(i=>'<td>'+data.matches(m.sides,i)+'</td>').join("")+'</tr></tbody></table>')+'</div>';
  }
  function draw(model,state,level) {
    return model.kind.startsWith("stick")?sticks(model,state,level):graph(model,state,level);
  }
  function controls(item,s,button) {
    const tool=(key,label,disabled=false)=>button("gp-"+key,label,' data-geometry="'+key+'"'+(disabled?" disabled":""));
    const done=ready=>button("check","たしかめる",ready?"":" disabled","primary");
    const undo=disabled=>tool("back","一つ もどす",disabled);
    const m=item.model;
    if(item.control==="stick-build") {
      const n=s.count||0;
      return '<div class="written-tools">'+tool("add",n?"次の形を つなぐ":"最初の形を 置く",n>=m.count)+
        undo(!n)+done(n===m.count)+'</div>';
    }
    if(item.control==="chart-build") {
      const marks=s.marks||[];
      const options=marks.length===0?[m.values[0]-5,m.values[0],m.values[0]+5]:
        [m.values[0]+m.values[1]-5,m.values[0]+m.values[1],m.values[0]+m.values[1]+5];
      const display=item.guided?options:options.map((_,i)=>options[(i+m.seed+marks.length)%3]);
      const rows=marks.length>=2?"":display.map(n=>
        tool("at-"+n,n+"%",item.guided&&n!==options[1])).join("");
      return '<div class="written-tools">'+rows+undo(!marks.length)+done(marks.length===2)+'</div>';
    }
    return "";
  }
  function act(s,action,m) {
    if(action==="add") return {...s,count:Math.min(m.count,(s.count||0)+1)};
    if(action==="back") return m.kind.startsWith("stick")?{...s,count:Math.max(0,(s.count||0)-1)}:
      {...s,marks:(s.marks||[]).slice(0,-1)};
    if(action.startsWith("at-")) return {...s,marks:[...(s.marks||[]),Number(action.slice(3))]};
    return s;
  }
  function check(item,s) {
    return item.control==="chart-build"?(s.marks||[]).join(",")===item.answer:
      s.count===item.model.count&&shapeEdges(item.model.sides,s.count).length===item.answer;
  }

  const warnings={
    "chart-build":"最初の区切りは1番目の割合。次の区切りは2つの割合の合計だよ。",
    "chart-compare":"実際の人数を比べるときは、それぞれの組の全体の人数も見よう。",
    "stick-rule":"最初の形に使う本数と、あとから足す本数を 分けて考えよう。",
  };
  return {isTask,draw,controls,act,check,warnings,shapeEdges};
})();
if(typeof module!=="undefined") module.exports=GradeFiveGraphPattern;
