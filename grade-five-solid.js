"use strict";

const GradeFiveSolid = (() => {
  const {hints}=typeof module!=="undefined"?require("./grade-five-solid-data.js"):GradeFiveSolidData;
  const isTask=item=>Object.hasOwn(hints,item.kind);
  const poly=(points,cls="")=>'<polygon class="'+cls+'" points="'+points.map(p=>p.join(",")).join(" ")+'"/>';
  const line=([x1,y1],[x2,y2],cls="")=>'<line class="'+cls+'" x1="'+x1+'" y1="'+y1+'" x2="'+x2+'" y2="'+y2+'"/>';
  const label=([x,y],content)=>'<text x="'+x+'" y="'+y+'">'+content+'</text>';
  const rect=(x,y,w,h,cls="")=>'<rect class="'+cls+'" x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'"/>';
  const ellipse=(x,y,rx,ry,cls="")=>'<ellipse class="'+cls+'" cx="'+x+'" cy="'+y+'" rx="'+rx+'" ry="'+ry+'"/>';
  const svg=(description,body,height=180)=>'<svg class="g5-geometry g5-solid-svg" viewBox="0 0 290 '+height+
    '" role="img" aria-label="'+description+'">'+body+'</svg>';
  const path=(d,cls)=>'<path class="'+cls+'" d="'+d+'"/>';
  const frac=(n)=>Number(n.toFixed(2));

  function voxelProject(w,r,h) {
    const span=w+r*.76;
    const rise=w*.43+r*.52+h*1.03;
    const scale=Math.min(198/span,126/rise);
    const centerX=(w-r*.76)/2,centerY=(w*.43+r*.52-h*1.03)/2;
    return ([x,y,z])=>[frac(145+(x-y*.76-centerX)*scale),frac(82+(x*.43+y*.52-z*1.03-centerY)*scale)];
  }
  function fillUnits(m,s) {
    if (m.kind==="unit-cubes") return s.units ? [s.units,1,1] : [0,0,0];
    if (m.kind==="layer-grid") return s.rows ? [m.width,s.rows,1] : [0,0,0];
    if (m.kind==="stack") return [m.width,m.rows,s.layers||1];
    return [m.width,m.rows,m.height];
  }
  function voxelFaces(m,s,highlight) {
    const [width,rows,height]=fillUnits(m,s);
    const project=voxelProject(m.width,m.rows,m.height);
    const cubes=[];
    for(let x=0;x<width;x++) for(let y=0;y<rows;y++) for(let z=0;z<height;z++) cubes.push([x,y,z]);
    cubes.sort((a,b)=>a[0]+a[1]+a[2]-b[0]-b[1]-b[2]);
    const polygon=(xyz,css)=>poly(xyz.map(project),css);
    const plated=cubes.map(([x,y,z])=>{
      const corn=(a,b,c)=>[x+a,y+b,z+c];
      const top=z===height-1?polygon([corn(0,0,1),corn(1,0,1),corn(1,1,1),corn(0,1,1)],"solid-top"):"";
      const right=x===width-1?polygon([corn(1,0,0),corn(1,1,0),corn(1,1,1),corn(1,0,1)],"solid-right"):"";
      const left=y===rows-1?polygon([corn(0,1,0),corn(1,1,0),corn(1,1,1),corn(0,1,1)],"solid-left"):"";
      return left+right+top;
    }).join("");
    const floor=polygon([[0,0,0],[m.width,0,0],[m.width,m.rows,0],[0,m.rows,0]],"solid-outline");
    const support=highlight>=2 ?
      '<p class="g5-solid-caption">'+(m.kind==="unit-cubes"
        ? "立方体 1この 体積は 1 cm³。"
        : "横に "+m.width+"こ、奥に "+m.rows+"列が 1段。")+'</p>':"";
    return svg("単位立方体の 図。横 "+width+"こ、奥 "+rows+"列、高さ "+height+"段。",
      floor+plated)+support;
  }

  function outline(m,caption=false,bound=m.height) {
    const {width:w,rows:r,height:h}=m;
    const p=voxelProject(w,r,bound);
    const a=p([0,0,0]),b=p([w,0,0]),c=p([w,r,0]),d=p([0,r,0]);
    const e=p([0,0,h]),f=p([w,0,h]),g=p([w,r,h]),j=p([0,r,h]);
    const top=poly([e,f,g,j],"solid-top"), right=poly([b,c,g,f],"solid-right"), left=poly([d,c,g,j],"solid-left");
    const measure=(u,v,t,pad)=>label([(u[0]+v[0])/2+pad[0],(u[1]+v[1])/2+pad[1]],t);
    return svg("直方体。横 "+w+"、奥行き "+r+"、高さ "+h+"。",
      line(a,d,"solid-outline")+line(a,b,"solid-outline")+top+right+left+
      (caption?measure(d,c,w+" cm",[0,13])+measure(b,c,r+" cm",[12,10])+measure(c,g,h+" cm",[20,0]):""),184);
  }

  function solidView(m,s,help) {
    if (["unit-cubes","layer-grid","stack","volume-layer"].includes(m.kind)) return voxelFaces(m,s,help);
    if (m.kind==="volume-proportion") return '<div class="g5-solid-pair"><figure>'+outline(m,false,m.height*m.ratio)+
      '<figcaption>前　高さ '+m.height+' cm</figcaption></figure><figure>'+
      outline({...m,height:m.height*m.ratio})+'<figcaption>後　高さ '+m.height*m.ratio+' cm</figcaption></figure></div>'+
      '<p class="g5-solid-caption">両方の 底面は 同じ 広さ。図は 同じ 縮尺。</p>';
    if (m.kind==="units") {
      if (help<2) return "";
      const meaning=m.inverse
        ? "1 m³に 入る 1 cm³の 立方体の 個数で 分けると、何 m³か 分かります。"
        : "1 m³の 中に 入る 1 cm³の 立方体を、列・段の 順に 数えます。";
      return outline({width:100,rows:100,height:100},true)+
        '<p class="g5-solid-caption">1辺 1 mは 100 cm。<br>1列に 100こ、1段に 100列、全部で 100段。<br>'+meaning+'</p>';
    }
    if (m.kind==="capacity") {
      return outline(m,true)+'<p class="g5-solid-caption">数字は 箱の 中の 長さ（内のり）。</p>';
    }
    return outline(m,true);
  }

  const nGon=(n,cx,cy,r,flat=1)=>Array.from({length:n},(_,i)=>{
    const a=(i*2*Math.PI/n)-Math.PI/2;
    return [frac(cx+r*Math.cos(a)),frac(cy+r*flat*Math.sin(a))];
  });
  const turn=([x,y])=>[145+(y-80),80-(x-145)];
  function prismView(m,s={},hint=0) {
    const move=m.turned?turn:p=>p;
    const selected=s.faces||[];
    const [top,bottom]=m.bases;
    const side=m.side;
    const faceClass=letter=>["solid-base",
      selected.includes(letter)?"solid-selected":"",
      (m.guide||hint>=2)&&letter!==side?"solid-base-guide":""
    ].filter(Boolean).join(" ");
    let body;
    if (m.n===0) {
      // Both circles have the same size. The far half of the lower edge is dashed.
      const cylinder=rect(101,43,88,74,"solid-wall"+(selected.includes(side)?" solid-selected":""))+ellipse(145,118,44,16,faceClass(bottom))+
        path("M101 118 A44 16 0 0 1 189 118","solid-outline")+
        ellipse(145,43,44,16,faceClass(top));
      body=m.turned?'<g transform="rotate(-90 145 80)">'+cylinder+'</g>':cylinder;
    } else {
      const upper=nGon(m.n,145,44,51,.37), lower=upper.map(([x,y])=>[x,y+76]);
      const nearer=upper.map((p,i)=>i).filter(i=>upper[(i+1)%m.n][0]<upper[i][0]);
      body=poly(lower.map(move),faceClass(bottom))+
        nearer.map(i=>{
          const j=(i+1)%m.n;
          return poly([upper[i],upper[j],lower[j],lower[i]].map(move),
            "solid-wall"+(selected.includes(side)?" solid-selected":""));
        }).join("")+
        lower.map((edge,i)=>nearer.includes(i)?"":line(move(edge),move(lower[(i+1)%m.n]),"solid-outline")).join("")+
        poly(upper.map(move),faceClass(top));
    }
    const pointer=line(move([158,130]),move([191,146]),"solid-leader");
    const marks=label(move([145,39]),top)+label(move([203,150]),bottom)+label(move([168,84]),side);
    return svg((m.turned?"横に した":"立てた")+" 立体。面の 印は A、B、C。隠れた 辺は 点線。",
      body+pointer+marks);
  }

  function netView(m,s={},hint=0) {
    const circular=m.n===0;
    const count=circular?1:m.n;
    const unit=circular?158:Math.min(38,184/count);
    const start=145-count*unit/2, top=67, height=46;
    const band=Array.from({length:count},(_,i)=>rect(start+unit*i,top,unit,height,"solid-wall")).join("");
    const at=(side,col,css)=>{
      const x=start+unit*(col+.5), cy=side==="top"?top:top+height;
      if (circular) {
        const r=unit/(2*Math.PI);
        return ellipse(x,cy+(side==="top"?-r:r),r,r,css);
      }
      const sign=side==="top"?-1:1;
      const radius=unit/(2*Math.sin(Math.PI/count));
      const offset=radius*Math.cos(Math.PI/count);
      const edgeAngle=Math.PI/2-Math.PI/count;
      const coordinates=Array.from({length:count},(_,i)=>{
        const a=edgeAngle+i*2*Math.PI/count;
        return [frac(x+radius*Math.cos(a)),frac(cy+sign*(offset-radius*Math.sin(a)))];
      });
      return poly(coordinates,css);
    };
    const fixed=m.kind!=="attach-net";
    // For an attachable regular base, every strip edge has the same length.
    const placements=fixed?["top-0","bottom-"+(count-1)]:s.edges||[];
    const forms=placements.map(key=>{
      const [side,col]=key.split("-");
      return at(side,Number(col),"solid-base solid-selected");
    }).join("");
    const stroke=(side,i,style)=>{
      const y=side==="top"?top:top+height;
      return line([start+i*unit+2,y],[start+(i+1)*unit-2,y],style);
    };
    const marked=(m.guide||hint>=2)&&!fixed?
      stroke("top",0,"solid-guide")+stroke("bottom",0,"solid-guide"):"";
    const wrap=m.kind==="cylinder-width"&&hint>=2?
      ellipse(145,top-unit/(2*Math.PI),unit/(2*Math.PI),unit/(2*Math.PI),"solid-rim")+
      stroke("top",0,"solid-rim"):"";
    return svg(circular?"円柱の 展開図。帯と 2枚の 円。":"側面の 帯と 底面の 展開図。"+placements.length+"枚を つないでいます。",
      band+forms+marked+wrap,184);
  }

  function draw(m,s,help) {
    if (m.kind==="fold-net") return s.open?netView(m,s,help):prismView(m,s,help);
    if (m.kind==="attach-net"||m.kind==="cylinder-width") return netView(m,s,help);
    if (m.kind==="prism"||m.kind==="base-faces") return prismView(m,s,help);
    return solidView(m,s,help);
  }

  function controls(item,s,button) {
    const tool=(key,content,attrs="")=>button("solid-"+key,content,' data-geometry="'+key+'"'+attrs);
    const check=attrs=>button("check","たしかめる",attrs||"","primary");
    const m=item.model;
    const progress=text=>'<p id="g5-solid-progress" tabindex="-1">'+text+'</p>';
    switch(item.control) {
      case "unit-cubes":
        return progress("置いた 立方体 "+(s.units||0)+"こ（"+(s.units||0)+" cm³）")+
          '<div class="written-tools">'+tool("unit-add","1こ 置く",(s.units||0)===item.answer?" disabled":"")+
          tool("unit-back","1こ もどす",s.units?"":" disabled")+check(s.units===item.answer?"":" disabled")+"</div>";
      case "layer-grid":
        return progress("置いた 列 "+(s.rows||0)+"列")+
          '<div class="written-tools">'+tool("row-add","1列 ならべる",(s.rows||0)===m.rows?" disabled":"")+
          tool("row-back","1列 もどす",s.rows?"":" disabled")+check(s.rows===m.rows?"":" disabled")+"</div>";
      case "stack":
        return progress("重ねた 段 "+(s.layers||1)+"段（高さ "+(s.layers||1)+" cm）")+
          '<div class="written-tools">'+
          tool("layer-add","1段 重ねる",(s.layers||1)===m.height?" disabled":"")+
          tool("layer-back","1段 もどす",(s.layers||1)===1?" disabled":"")+check(s.layers===m.height?"":" disabled")+"</div>";
      case "base-faces":
        return '<div class="written-tools">'+m.faces.map((f,i)=>tool("face-"+i,"面 "+f,
          ' aria-pressed="'+(s.faces||[]).includes(f)+'"'+(m.guide&&f===m.side?" disabled":""))).join("")+
          check((s.faces||[]).length===2?"":" disabled")+"</div>";
      case "attach-net": {
        const btns=side=>Array.from({length:m.n},(_,i)=>{
          const edge=side+"-"+i;
          return tool("edge-"+edge,(side==="top"?"上":"下")+" "+(i+1),' aria-pressed="'+(s.edges||[]).includes(edge)+'"');
        }).join("");
        return '<div class="g5-net-tools" aria-label="上の 辺">'+btns("top")+'</div>'+
          '<div class="g5-net-tools" aria-label="下の 辺">'+btns("bottom")+'</div>'+
          '<div class="written-tools">'+tool("detach","どちらも はずす")+check((s.edges||[]).length===2?"":" disabled")+"</div>";
      }
      case "fold-net":
        return '<div class="written-tools">'+tool("unfold","展開図を ひらく",s.open?" disabled":"")+
          tool("fold","もとの 立体に もどす",s.open?"":" disabled")+"</div>"+
          (s.folded && !s.open?'<div class="written-tools">'+item.choices.map((name,i)=>
            tool("shape-"+i,name,' aria-pressed="'+(s.shape===i)+'"')).join("")+
            check(s.shape===undefined?" disabled":"")+"</div>":"");
      default:return "";
    }
  }

  const toggle=(value,list=[],max=2)=>list.includes(value)?list.filter(item=>item!==value):[...list.slice(-(max-1)),value];
  function act(s,action,m) {
    if (action.startsWith("face-")) return {...s,faces:toggle(m.faces[Number(action.slice(5))],s.faces)};
    if (action.startsWith("edge-")) return {...s,edges:toggle(action.slice(5),s.edges)};
    if (action.startsWith("shape-")) return {...s,shape:Number(action.slice(6))};
    switch(action) {
      case "unit-add":return {...s,units:Math.min(m.width,(s.units||0)+1)};
      case "unit-back":return {...s,units:Math.max(0,(s.units||0)-1)};
      case "row-add":return {...s,rows:Math.min(m.rows,(s.rows||0)+1)};
      case "row-back":return {...s,rows:Math.max(0,(s.rows||0)-1)};
      case "layer-add":return {...s,layers:Math.min(m.height,(s.layers||1)+1)};
      case "layer-back":return {...s,layers:Math.max(1,(s.layers||1)-1)};
      case "detach":return {...s,edges:[]};
      case "unfold":return {...s,open:true};
      case "fold":return s.open?{...s,open:false,folded:true}:s;
      default:return s;
    }
  }

  function check(item,s) {
    switch(item.control) {
      case "unit-cubes":return s.units===item.answer;
      case "layer-grid":return s.rows===item.model.rows;
      case "stack":return s.layers===item.model.height;
      case "base-faces":return s.faces?.length===2 && item.model.bases.every(face=>s.faces.includes(face));
      case "attach-net": {
        if (s.edges?.length!==2) return false;
        const safe=s.edges.every(edge=>{
          const parts=/^(top|bottom)-(\d+)$/.exec(edge);
          return parts && Number(parts[2])<item.model.n;
        });
        return safe && new Set(s.edges.map(edge=>edge.split("-")[0])).size===2;
      }
      case "fold-net":return s.folded && !s.open && item.choices[s.shape]===item.answer;
      default:return false;
    }
  }

  const warnings={
    "unit-cubes":"1 cm³の 立方体を、指定された 数だけ 置こう。",
    "layer-grid":"手前だけでなく、奥まで 1段を うめよう。",
    stack:"底面の 1段を、指定された 高さまで 重ねよう。",
    "volume-layer":"見えている 正面だけでなく、奥の 列も 数えよう。",
    "volume-formula":"体積には、1段の 数と 高さの 段数の 両方が 必要。",
    "volume-unit":"たて・横・高さの 3方向を、それぞれ そろえよう。",
    "volume-capacity":"箱の 中に 入る 量。外のりではなく 内のりを 使おう。",
    "base-faces":"立体の 向きではなく、同じ形で 向かい合う 2面を 見よう。",
    "attach-net":"帯の 片側だけでは、反対側が 開いたまま。上と下を 見よう。",
    "fold-net":"両はしの 底面の 形から、立体の 名前を 考えよう。",
    "cylinder-width":"円の 中心を 通る 直径か、ふちの 1周かを 見よう。",
  };
  return {isTask,draw,controls,act,check,warnings};
})();
if(typeof module!=="undefined") module.exports=GradeFiveSolid;
