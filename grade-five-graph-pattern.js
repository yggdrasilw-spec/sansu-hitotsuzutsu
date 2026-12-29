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
  const bandLayout={left:10,width:280,view:313};
  const bandX=p=>bandLayout.left+p*bandLayout.width/100;
  function band(values,highlight,build,interaction) {
    const parts=series(values).map(({start,length,index})=>{
      if(build&&index===values.length-1) return "";
      const x=bandX(start), w=length*bandLayout.width/100;
      return '<rect x="'+x+'" y="8" width="'+w+'" height="35" fill="'+data.colors[index]+'"'+
        (highlight===index?' stroke="#111827" stroke-width="3"':"")+'/>'+
        '<text x="'+(x+w/2)+'" y="31" text-anchor="middle" fill="white">'+symbols[index]+'</text>';
    }).join("");
    const ticks=Array.from({length:21},(_,i)=>{
      const x=bandX(i*5);
      return '<path d="M'+x+' 43v'+(i%2?4:8)+'"/>'+
        (i%4===0||i===10?'<text x="'+x+'" y="67" text-anchor="middle">'+(i*5)+(i===20?"%":"")+'</text>':"");
    }).join("");
    const aim=interaction?.draft==null ? "" : '<line class="g5-band-preview" x1="'+bandX(interaction.draft)+'" x2="'+bandX(interaction.draft)+'" y1="4" y2="49"/>';
    const ends=interaction?.ends ?? [];
    const edgeGuides=ends.map((value,index)=>{
      if(value==null) return "";
      const x=bandX(value);
      return '<line class="g5-band-end" x1="'+x+'" x2="'+x+'" y1="4" y2="51"/>'+
        (index===0?'<circle class="g5-band-end-shape" cx="'+x+'" cy="8" r="3.5"/>':
          '<rect class="g5-band-end-shape" x="'+(x-3.5)+'" y="4.5" width="7" height="7"/>');
    }).join("");
    const extra=interaction?.ends ? 6 : 0;
    const input=interaction?.dial ? '<rect class="g5-band-dial" x="'+(bandLayout.left-extra)+'" y="1" width="'+
      (bandLayout.width+2*extra)+'" height="57" data-g5-band-dial=""/>' : "";
    return '<svg class="g5-gp-band" viewBox="0 0 '+bandLayout.view+' 72" aria-hidden="true"><rect x="10" y="8" width="280" height="35" fill="#f1f5f9"/>'+
      parts+'<rect x="10" y="8" width="280" height="35" fill="none" stroke="#475569"/>'+ticks+edgeGuides+aim+input+'</svg>';
  }
  function pie(values,highlight,build,interaction) {
    const parts=series(values).map(({start,length,index})=>{
      if(!length||length===100||(build&&index===values.length-1)) return "";
      const a=point(start/100).join(" "), b=point((start+length)/100).join(" ");
      const [x,y]=point((start+length/2)/100,42);
      const action=interaction?.names ? ' class="g5-pie-hit" id="g5-gp-sector-'+index+'" data-geometry="sector-'+index+
        '" role="button" tabindex="0" aria-label="'+interaction.names[index]+'を えらぶ" aria-pressed="'+(highlight===index)+'"' : "";
      return '<path d="M100 90 L'+a+' A64 64 0 '+(length>50?1:0)+' 1 '+b+'Z" fill="'+data.colors[index]+'"'+action+
        (highlight===index?' stroke="#111827" stroke-width="3"':"")+'/>'+
        '<text class="g5-pie-symbol" x="'+x+'" y="'+(y+4)+'" text-anchor="middle" fill="white">'+symbols[index]+'</text>';
    }).join("");
    const ticks=Array.from({length:20},(_,i)=>{
      const a=point(i/20,64),b=point(i/20,i%2?69:73);
      const [x,y]=point(i/20,82);
      return '<path d="M'+a.join(" ")+' L'+b.join(" ")+'"/>'+
        (i%2===0?'<text x="'+x+'" y="'+(y+3)+'" text-anchor="middle">'+(i===0?"0 / 100%":i*5)+'</text>':"");
    }).join("");
    const selected=interaction?.edges ? series(values)[highlight] : null;
    let edges="";
    if(selected) {
      const [sx,sy]=point(selected.start/100,68);
      const [ex,ey]=point((selected.start+selected.length)/100,68);
      edges='<circle class="g5-pie-boundary" cx="'+sx+'" cy="'+sy+'" r="3.8"/><rect class="g5-pie-boundary" x="'+(ex-3.3)+
        '" y="'+(ey-3.3)+'" width="6.6" height="6.6"/>';
    }
    const aim=interaction?.draft==null ? "" : '<path class="g5-pie-preview" d="M100 90 L'+point(interaction.draft/100,70).join(" ")+'"/>';
    const input=interaction?.dial ? '<circle class="g5-pie-dial" cx="100" cy="90" r="80" data-g5-pie-dial=""/>' : "";
    return '<svg class="g5-gp-pie" viewBox="0 0 200 180" '+(interaction?.names?'role="group" aria-label="円一周が 100%の 円グラフ"':'aria-hidden="true"')+
      '><circle cx="100" cy="90" r="64" fill="#f1f5f9"/>'+
      parts+'<circle cx="100" cy="90" r="64" fill="none" stroke="#475569"/>'+ticks+edges+aim+input+'</svg>';
  }
  function legend(m,showValues) {
    return '<ul class="g5-gp-legend">'+m.names.map((name,i)=>
      '<li><span style="color:'+data.colors[i]+'">'+symbols[i]+'</span> '+name+
      (showValues?" "+m.values[i]+"%":"")+"</li>").join("")+'</ul>';
  }
  const peopleCount=group=>group.total*group.values[0]/100;

  function peopleTask(item,phase) {
    if(phase===0) return {...item,control:"chart-people-parts",issue:"chart-people-parts",
      prompt:"A組と B組の 帯を おして、"+item.model.names[0]+"の 部分を 一つずつ えらぼう。"};
    if(phase===1 || phase===2) {
      const group=item.model.groups[phase-1];
      return {...item,choices:undefined,unit:"人",answer:peopleCount(group),issue:"chart-people-count",
        prompt:group.name+"で "+item.model.names[0]+"を えらんだのは 何人？"};
    }
    return {...item,issue:"chart-compare"};
  }

  function peopleBands(m,s,phase,active) {
    return '<div class="g5-gp-graph g5-band-people">'+m.groups.map((group,g)=>{
      const picked=s.parts?.[g];
      const buttons=active && phase===0 ? series(group.values).map(({start,length,index})=>
        '<button type="button" class="g5-band-hit" id="g5-gp-part-'+g+'-'+index+'" data-geometry="part-'+g+'-'+index+
        '" aria-label="'+group.name+'の '+m.names[index]+'" aria-pressed="'+(picked===index)+'" style="left:'+
        (bandX(start)/bandLayout.view*100)+'%;width:'+(length*bandLayout.width/bandLayout.view)+'%"></button>').join("") : "";
      const note=phase>0 ? m.names[0]+" "+group.values[0]+"%"+(phase>g+1?" → "+peopleCount(group)+"人":"") :
        picked==null?"":m.names[picked]+"を えらんだ";
      return '<div><strong>'+group.name+'　100%は '+group.total+'人</strong><div class="g5-band-interactive">'+
        band(group.values,phase>0?0:picked,false)+buttons+'</div><p class="g5-band-note">'+note+'</p></div>';
    }).join("")+legend(m,false)+'</div>';
  }

  const exampleLines=[
    "同じ 30%を、全体が ちがう 2本の 帯で 見よう。",
    "上の 100%は20人。20 × 30 ÷ 100 ＝ 6人。",
    "下の 100%は50人。50 × 30 ÷ 100 ＝ 15人。同じ 30%でも、人数は ちがうね。",
  ];
  const exampleText=s=>exampleLines[s.exampleStep||0];
  function peopleExample(s,button) {
    const step=s.exampleStep||0;
    return '<section class="g5-gp-graph g5-band-example"><p>別の 例</p><h3 id="g5-prompt" tabindex="-1">'+exampleText(s)+'</h3>'+
      [20,50].map((total,i)=>'<div><strong>100%は '+total+'人</strong>'+band([30,40,30],0,false)+
        (step>i?'<p>●の 30%は '+total*30/100+'人</p>':"")+'</div>').join("")+
      button("gp-model-example",["上の 30%を 人数に 直す","下の 30%も 直す","練習へ"][step],' data-geometry="model-example"',"primary")+
      '</section>';
  }

  const builderItem=item=>({...item,control:"percent-builder",guided:false,
    story:"しるしの 順に 割合を足して、区切りを 2本 入れよう。"});
  const draft=s=>s.cutDraft??null;
  function canPlace(s) {
    const marks=s.marks||[];
    const value=draft(s);
    return marks.length<2 && value!=null && value>(marks.at(-1)||0) && value<=(marks.length?95:90);
  }

  function draftFromTap(dial,event) {
    const transform=dial.ownerSVGElement.getScreenCTM();
    if(!transform) return null;
    const {x,y}=new DOMPoint(event.clientX,event.clientY).matrixTransform(transform.inverse());
    if(dial.hasAttribute("data-g5-band-dial")) {
      const fraction=(x-bandLayout.left)/bandLayout.width;
      return Math.round(fraction*20)*5;
    }
    if(Math.hypot(x-100,y-90)<28) return null;
    const fraction=(Math.atan2(x-100,90-y)/(2*Math.PI)+1)%1;
    return Math.round(fraction*20)*5;
  }

  function builderFigure(m,s,active) {
    const marks=s.marks||[];
    const editing=active && marks.length<2;
    const value=editing?draft(s):null;
    const stats=marks.length?"区切り　"+marks.join("%、")+"%":"区切り　まだなし";
    const place=marks.length===0?"1つ目":"2つ目";
    const feedback=value==null?place+"の 位置を えらぼう。":canPlace(s)?place+"の 候補は "+value+"%。":
      value<=(marks.at(-1)||0)?"前の 区切りより 後ろに しよう。候補 "+value+"%。":"残りの 部分の 場所も あけよう。候補 "+value+"%。";
    const isBand=m.style==="band";
    const shape=isBand?"帯":"円";
    const chart=isBand?band:pie;
    return '<div class="g5-gp-graph">'+legend(m,true)+'<p>'+(isBand?"帯 一本":"円 一周")+'は 100%。</p>'+
      (editing?'<p class="g5-pie-tap">'+shape+'の 目盛りを おして 位置を えらぼう。</p>':"")+
      chart(selectedValues(s),undefined,marks.length<2,{draft:value,dial:editing})+
      '<p role="status">'+stats+(editing?'。 '+feedback:"")+'</p></div>';
  }

  const buildExampleLines=[
    "円 一周は 100%。0%から 時計の 向きに、25%、30%、45%と 並べるよ。",
    "●の 25%は、0%から 25%まで。25%の 目盛りに 区切りを 入れるよ。",
    "◆の 30%は 25%から。25＋30で 55%に 区切ると、残りは 45%だよ。",
  ];
  function buildExampleText(s,style) {
    const step=s.pieBuildExampleStep||0;
    return style==="band" && step===0 ? "帯 一本は 100%。左の 0%から、25%、30%、45%と 並べるよ。" : buildExampleLines[step];
  }
  function builderExample(s,button,style) {
    const step=s.pieBuildExampleStep||0;
    const marks=[25,55].slice(0,step);
    const chart=style==="band"?band:pie;
    return '<section class="g5-gp-graph"><p>別の 例</p><h3 id="g5-prompt" tabindex="-1">'+buildExampleText(s,style)+'</h3>'+
      chart(selectedValues({marks}),undefined,marks.length<2)+
      button("gp-model-build",["25%に 区切りを 入れる","55%に 区切りを 入れる","練習へ"][step],' data-geometry="model-build"',"primary")+'</section>';
  }

  const readerItem=item=>({...item,model:{...item.model,total:20*(2+item.model.seed%9)}});

  function readerTask(item,phase) {
    const name=item.model.names[item.model.index];
    if(phase===0) return {...item,prompt:"円グラフで "+name+"の 部分を おそう。",
      control:"chart-pie-sector",issue:"chart-pie-sector"};
    if(phase===1) return {...item,issue:"chart-pie-percent"};
    return {...item,prompt:name+"を えらんだのは 何人？",unit:"人",
      answer:item.model.total*item.answer/100,issue:"chart-pie-people"};
  }

  function readerFigure(m,s,reader) {
    const {phase,active}=reader;
    const selected=phase>0?m.index:s.sector;
    const {start,length}=series(m.values)[m.index];
    const description=phase>0?"始まりは "+start+"%。終わりは "+(start+length)+"%。":"凡例の しるしと 同じ 部分を えらぶ。";
    return '<div class="g5-gp-graph"><p class="g5-pie-total">円 一周 100%は '+m.total+'人</p>'+
      pie(m.values,selected,false,{names:active&&phase===0?m.names:null,edges:phase>0})+
      '<span class="g5-gp-sr">'+description+'</span>'+legend(m,false)+
      (phase===1?'<p>○ 始まりから ■ 終わりまで。小さい 1目盛りは 5%。</p>':"")+
      (phase>1?'<p>'+m.names[m.index]+'は '+m.values[m.index]+'%</p>':"")+'</div>';
  }

  const pieExampleLines=[
    "円 一周が 100%。この 円では ぜんぶで 80人だよ。",
    "◆は 20%から 55%まで。55 − 20 で 35%だね。",
    "80人の 35%。80 × 35 ÷ 100 で 28人だね。",
  ];
  const pieExampleText=s=>pieExampleLines[s.pieExampleStep||0];
  function readerExample(s,button) {
    const step=s.pieExampleStep||0;
    return '<section class="g5-gp-graph"><p>別の 例</p><h3 id="g5-prompt" tabindex="-1">'+pieExampleText(s)+'</h3>'+
      pie([20,35,45],step?1:null,false,{edges:step>0})+
      button("gp-model-pie",["◆の 目盛りを 見る","35%を 人数に 直す","練習へ"][step],' data-geometry="model-pie"',"primary")+
      '</section>';
  }

  function bandReading(m,s,level,available,button) {
    const open=available && s.bandReadOpen;
    const ends=s.bandReadEnds||[null,null];
    const side=s.bandReadSide||0;
    const tool=(key,label,attributes="")=>button("gp-"+key,label,' data-geometry="'+key+'"'+attributes);
    const hasBoth=ends.every(n=>n!=null);
    const status=(ends[0]==null?"始まりは まだなし":"始まり "+ends[0]+"%")+"、"+
      (ends[1]==null?"終わりは まだなし":"終わり "+ends[1]+"%")+"。"+
      (hasBoth ? ends[1]<=ends[0] ? "終わりは 始まりより 右に しよう。" : "終わりから 始まりを ひこう。" : "");
    const chart=band(m.values,level>=2?m.index:undefined,false,{dial:open,ends:open?ends:[]});
    const toolBar=open?'<div class="g5-band-read-tools"><div class="written-tools">'+
      tool("band-left","○ 始まり",' aria-pressed="'+(side===0)+'"')+
      tool("band-right","■ 終わり",' aria-pressed="'+(side===1)+'"')+'</div>'+
      '<p>'+ (side===0?"始まり":"終わり")+'の 目盛りを おそう。ボタンで 5%ずつ 動かせるよ。</p>'+
      '<div class="written-tools">'+tool("band-minus","−5%",' aria-label="えらんだ 印を 5% 左へ"')+
      tool("band-plus","＋5%",' aria-label="えらんだ 印を 5% 右へ"')+
      tool("band-clear","印を 消す")+'</div><p role="status">'+status+'</p>'+
      tool("band-example",s.bandReadExample?"別の例を とじる":"別の例を みる",' aria-expanded="'+!!s.bandReadExample+'"')+
      (s.bandReadExample?'<div class="g5-gp-example"><p>別の例。◆は 15%から 45%まで。</p>'+
        band([15,30,55],1,false,{ends:[15,45]})+'<p>はばは 45 − 15 ＝ 30%。</p></div>':"")+'</div>':"";
    const bounds=series(m.values).map(({start,length,index})=>m.names[index]+"は"+start+"%から"+(start+length)+"%まで").join("、");
    return '<div class="g5-gp-graph">'+legend(m,false)+
      (available?tool("band-open",open?"印の 道具を とじる":"両はしに 印を つける",' aria-expanded="'+!!open+'"'):"")+
      chart+'<span class="g5-gp-sr">'+bounds+'</span>'+toolBar+'</div>';
  }

  function bandReadingFeedback(item,guess) {
    const {start,length}=series(item.model.values)[item.model.index];
    if(start>0 && guess===start+length) return "終わりの 目盛りは 場所だよ。始まりから 終わりまでの はばを 求めよう。";
    return "";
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
  function draw(model,state,level,people,reader,builder) {
    if(builder) return builderFigure(model,state,builder.active);
    if(reader) return readerFigure(model,state,reader);
    if(people) return peopleBands(model,state,people.phase,people.active);
    return model.kind.startsWith("stick")?sticks(model,state,level):graph(model,state,level);
  }
  function controls(item,s,button) {
    const tool=(key,label,disabled=false,attrs="")=>button("gp-"+key,label,' data-geometry="'+key+'"'+(disabled?" disabled":"")+attrs);
    const done=ready=>button("check","たしかめる",ready?"":" disabled","primary");
    const undo=disabled=>tool("back","一つ もどす",disabled);
    const m=item.model;
    if(item.control==="percent-builder") {
      const marks=s.marks||[];
      const value=draft(s);
      const adjust=marks.length===2?"":tool("pie-minus","−5%",value===0,' aria-label="目盛りを 一つ もどす"')+
        tool("pie-plus","＋5%",value===100,' aria-label="目盛りを 一つ すすむ"')+
        tool("pie-place","区切りを 入れる",!canPlace(s));
      return '<div class="written-tools">'+adjust+tool("pie-undo","一つ もどす",!marks.length)+done(marks.length===2)+'</div>';
    }
    if(item.control==="chart-pie-sector") return done(s.sector!=null);
    if(item.control==="chart-people-parts") return done(s.parts?.[0]!=null && s.parts?.[1]!=null);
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
    if(action==="band-open") return {...s,bandReadOpen:!s.bandReadOpen};
    if(action==="band-left" || action==="band-right") return {...s,bandReadSide:action==="band-left"?0:1};
    if(action==="band-example") return {...s,bandReadExample:!s.bandReadExample};
    if(action==="band-clear") return {...s,bandReadEnds:[null,null],bandReadSide:0};
    if(action==="band-minus" || action==="band-plus" || /^band-tick-\d+$/.test(action)) {
      const side=s.bandReadSide||0, ends=[...(s.bandReadEnds||[null,null])];
      const initial=ends[side]??(side===1?ends[0]??0:0);
      const value=action==="band-minus"?initial-5:action==="band-plus"?initial+5:Number(action.slice(10));
      ends[side]=Math.max(0,Math.min(100,value));
      return {...s,bandReadEnds:ends};
    }
    if(action==="model-build") return {...s,pieBuildExampleStep:Math.min(3,(s.pieBuildExampleStep||0)+1)};
    if(action==="pie-undo") {
      const marks=s.marks||[];
      return {...s,marks:marks.slice(0,-1),cutDraft:marks.at(-1)??null};
    }
    if(action==="pie-place" && canPlace(s)) return {...s,marks:[...(s.marks||[]),s.cutDraft],cutDraft:null};
    if((s.marks||[]).length<2 && (action==="pie-minus" || action==="pie-plus" || /^pie-draft-\d+$/.test(action))) {
      const initial=draft(s)??s.marks?.at(-1)??0;
      const value=action==="pie-minus"?initial-5:action==="pie-plus"?initial+5:Number(action.slice(10));
      return {...s,cutDraft:Math.max(0,Math.min(100,value))};
    }
    if(action==="model-pie") return {...s,pieExampleStep:Math.min(3,(s.pieExampleStep||0)+1)};
    if(action.startsWith("sector-")) {
      const sector=Number(action.slice(7));
      return {...s,sector:s.sector===sector?null:sector};
    }
    if(action==="model-example") return {...s,exampleStep:Math.min(3,(s.exampleStep||0)+1)};
    if(action.startsWith("part-")) {
      const [,group,part]=action.split("-").map(Number);
      const parts=[...(s.parts||[null,null])];
      parts[group]=parts[group]===part?null:part;
      return {...s,parts};
    }
    if(action==="add") return {...s,count:Math.min(m.count,(s.count||0)+1)};
    if(action==="back") return m.kind.startsWith("stick")?{...s,count:Math.max(0,(s.count||0)-1)}:
      {...s,marks:(s.marks||[]).slice(0,-1)};
    if(action.startsWith("at-")) return {...s,marks:[...(s.marks||[]),Number(action.slice(3))]};
    return s;
  }
  function check(item,s) {
    if(item.control==="chart-pie-sector") return s.sector===item.model.index;
    if(item.control==="chart-people-parts") return s.parts?.[0]===0 && s.parts?.[1]===0;
    return ["chart-build","percent-builder"].includes(item.control)?(s.marks||[]).join(",")===item.answer:
      s.count===item.model.count&&shapeEdges(item.model.sides,s.count).length===item.answer;
  }

  const warnings={
    "percent-builder":"1つ目は 表の 最初の割合。2つ目は、そこに 次の割合を 足した 目盛りだよ。まちがえた 区切りは もどせるよ。",
    "chart-build":"最初の区切りは1番目の割合。次の区切りは2つの割合の合計だよ。",
    "chart-compare":"人数と 割合の どちらを くらべるか、もう一度 問題を 読もう。",
    "chart-pie-sector":"凡例で 項目の しるしを 見て、円の 同じ しるしを おそう。",
    "chart-pie-percent":"終わりの 目盛りから、始まりの 目盛りを 引こう。",
    "chart-pie-people":"円 一周の 人数 × 割合の 数 ÷ 100 で たしかめよう。",
    "chart-people-parts":"凡例の 名前と しるしを 見て、両方の 帯で 同じ 項目を えらぼう。押し直すと えらび直せるよ。",
    "chart-people-count":"その 組の 100%は 何人？ 全体の 人数 × 割合の 数 ÷ 100 で たしかめよう。",
    "stick-rule":"最初の形に使う本数と、あとから足す本数を 分けて考えよう。",
  };
  return {isTask,draw,controls,act,check,warnings,shapeEdges,peopleTask,peopleExample,exampleText,
    readerItem,readerTask,readerExample,pieExampleText,
    builderItem,builderExample,buildExampleText,draftFromTap,bandReading,bandReadingFeedback};
})();
if(typeof module!=="undefined") module.exports=GradeFiveGraphPattern;
