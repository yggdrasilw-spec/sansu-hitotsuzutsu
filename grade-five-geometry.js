"use strict";

const GradeFiveGeometry = (() => {
  const {turn} = typeof module !== "undefined" ? require("./grade-five-geometry-data.js") : GradeFiveGeometryData;
  const pointText = ([x,y])=>x.toFixed(2)+","+y.toFixed(2);
  const radians = (degrees)=>degrees*Math.PI/180;
  const onCircle = (x,y,r,angle)=>[x+r*Math.cos(radians(angle)),y+r*Math.sin(radians(angle))];
  const offset = ([x,y],[a,b])=>[x+a,y+b];
  const line = ([x1,y1],[x2,y2],style="")=>'<line class="'+style+'" x1="'+x1+'" y1="'+y1+'" x2="'+x2+'" y2="'+y2+'"/>';
  const dot = ([x,y],style="")=>'<circle class="'+style+'" cx="'+x+'" cy="'+y+'" r="3"/>';
  const ring = (x,y,r,style="")=>'<circle class="'+style+'" cx="'+x+'" cy="'+y+'" r="'+r+'"/>';
  const label = ([x,y],text)=>'<text x="'+x+'" y="'+y+'">'+text+'</text>';
  const shape = (points,style="")=>'<polygon class="'+style+'" points="'+points.map(pointText).join(" ")+'"/>';
  const svg = (description,body,height=175)=>'<svg class="g5-geometry" viewBox="0 0 290 '+height+
    '" role="img" aria-label="'+description+'">'+body+"</svg>";
  const placement = (model,s)=>{
    const pos=s.aligned?[110,88]:[213,88];
    return model.source.map(p=>offset(turn(turn(p,model.quarter,model.mirror),s.quarter||0,Boolean(s.mirror)),pos));
  };
  function names(points,labels) {
    const middle=points.reduce(([x,y],[a,b])=>[x+a/points.length,y+b/points.length],[0,0]);
    return points.map((p,i)=>{
      const [dx,dy]=[p[0]-middle[0],p[1]-middle[1]];
      const norm=Math.hypot(dx,dy);
      const at=offset(p,[dx/norm*13,dy/norm*13+3]);
      return dot(p)+label(at,labels[i]);
    }).join("");
  }

  function overlay(model,s) {
    const scale=1.42;
    const view=([x,y],[u,v])=>[u+x*scale,v+y*scale];
    const goal=model.source.map(p=>view(p,[87,88]));
    const points=placement(model,s);
    const moving=points.map(([x,y])=>view([x-points[0][0],y-88],s.aligned?[87,88]:[204,88]));
    return svg("点線の図Aと 動かす図P。"+(s.aligned?"PはAに 合っています。":"Pは右に あります。"),
      shape(moving,"geo-moving")+shape(goal,"geo-guide")+dot(goal[0])+dot(moving[0],"geo-move-point")+
      label(offset(goal[0],[-10,-8]),"A")+label(offset(moving[0],[10,13]),"P"));
  }

  function match(model) {
    const primary=model.source.map(p=>offset(p,[56,88]));
    const other=model.source.map(p=>offset(turn(p,model.quarter,model.mirror),[218,88]));
    const index=model.index;
    const p=primary[index];
    const mark=model.target==="edge" ? line(p,primary[(index+1)%3],"geo-highlight") :
      model.target==="point" ? ring(p[0],p[1],7,"geo-highlight geo-empty") : angleMark(primary,index);
    return svg("合同な 2つの 三角形。左は A、B、C。右は P、Q、R。印の 頂点・辺・角を 見くらべます。",
      shape(primary)+shape(other,"geo-moving")+names(primary,["A","B","C"])+names(other,model.names)+mark);
  }

  function angleMark(points,i) {
    const p=points[i];
    const ends=[points.at(i-1),points[(i+1)%points.length]].map(([x,y])=>{
      const d=14/Math.hypot(x-p[0],y-p[1]);
      return offset(p,[(x-p[0])*d,(y-p[1])*d]);
    });
    return '<path class="geo-highlight geo-empty" d="M'+pointText(ends[0])+' Q'+pointText(p)+' '+pointText(ends[1])+'"/>';
  }

  function fold(model,s) {
    const edge=[[36,79],[242,79]];
    const first=[...edge,[48+model.x,79-model.y]];
    const other=[...edge,[48+model.other,79+(s.folded?-model.y:model.y)]];
    return svg(s.folded?"下の 三角形を 上に 折り返した 図。":"折る線を はさんで 上下に 三角形が あります。",
      shape(first,"geo-guide")+shape(other,"geo-moving")+line(...edge,"geo-guide")+dot(first[2])+dot(other[2],"geo-move-point"));
  }

  function construction(model,s,hint) {
    const unit=14/model.factor;
    const a=[66,151], b=offset(a,[model.base*unit,0]);
    const pts=constructionChoices(model);
    const chosen=s.choice===undefined?null:pts[s.choice];
    const marks=pts.map(([x,y],i)=>{
      const p=offset(a,[x*unit,-y*unit]);
      return dot(p,i===s.choice?"geo-move-point":"")+label(offset(p,[0,-8]),String(i+1));
    });
    const guides=hint>=2?
      ring(...a,model.a*unit,"geo-guide geo-empty")+ring(...b,model.b*unit,"geo-guide geo-empty"):"";
    return svg("作図の候補点は 1、2、3、4。AとBからの 距離を 見くらべます。",
      guides+(chosen?shape([a,b,offset(a,[chosen[0]*unit,-chosen[1]*unit])],"geo-moving"):line(a,b))+
      dot(a)+dot(b)+label(offset(a,[0,14]),"A")+label(offset(b,[0,14]),"B")+marks.join(""),173);
  }
  function constructionChoices(m) {
    const x=m.x,y=m.y;
    const f=m.factor;
    return [[x+f,y-f],[x,y],[x+2*f,y+f],[x-f,y+2*f]]
      .map((_,i,points)=>points[(i+(m.base+m.y)/f+f)%points.length]);
  }

  function classify(model) {
    const points=[
      [[-38,-38],[38,-38],[38,38],[-38,38]],
      [[-58,0],[0,-34],[58,0],[0,34]],
      [[-63,-33],[63,-33],[63,33],[-63,33]],
    ][model.shape].map(p=>offset(turn(p.map(v=>v*model.scale),model.flip?1:0,false),[145,78]));
    return svg("四角形の 辺と 角を 見くらべる 図。",shape(points),159);
  }

  function rectangles(m) {
    const factor=105/Math.max(m.a,m.b,m.c,m.d);
    const corners=(x,y,w,h)=>[[x,y],[x+w*factor,y],[x+w*factor,y+h*factor],[x,y+h*factor]];
    return svg("2つの 長方形の 図。両方を 同じ縮尺で 表示。",shape(corners(15,16,m.b,m.a))+shape(corners(163,16,m.d,m.c),"geo-moving"),136);
  }

  function orbit(m,s) {
    const center=[145,85];
    const pts=Array.from({length:12},(_,i)=>onCircle(...center,60,-90+i*30));
    const chosen=[m.start,...(s.marks||[])].sort((a,b)=>a-b);
    return svg("円周に 1から 12までの 点。出発は "+(m.start+1)+"。",
      ring(...center,60)+dot(center)+
      (chosen.length>=2?shape(chosen.map(i=>pts[i]),"geo-picked"):"")+
      pts.map((p,i)=>dot(p,chosen.includes(i)?"geo-move-point":"")+label(onCircle(...center,76,-90+i*30),i+1)).join(""));
  }

  function axis(m) {
    const center=[145,80];
    const angle=m.tilt*20;
    const points=[
      [[145,80],onCircle(...center,56,-122+angle)],
      [onCircle(...center,56,153+angle),onCircle(...center,56,333+angle)],
      [onCircle(...center,56,39+angle),onCircle(...center,56,92+angle)],
    ];
    return svg("中心を ● で示した 円と、円内の 3本の線。線の名前は A、B、C。",
      ring(...center,56)+points.map((p,i)=>line(...p,"geo-axis-"+i)+label(offset(p[1],[i===2?-11:12,-3]),m.labels[i])).join("")+dot(center),163);
  }

  function roll(m,s) {
    const step=m.complete?4:s.roll||0;
    const total=182;
    const length=total*step/4;
    const diameter=total/Math.PI;
    const x=45+length;
    // Compress only the drawing: the circle follows the real circumference / diameter ratio.
    const center=[x,77-diameter/2];
    const point=onCircle(...center,diameter/2,90+step*90);
    const marks=Array.from({length:4},(_,i)=>[45+i*diameter,117]);
    return svg("円周を ほどいた 帯。円は "+step+"/4回転。下の 区切り1つは 直径分。",
      line([45,77],[227,77],"geo-guide")+line([45,77],[x,77],"geo-highlight")+ring(...center,diameter/2)+
      line(center,point,"geo-tick")+dot(point,"geo-move-point")+
      line(marks[0],marks[3],"geo-tick")+marks.map(p=>line(offset(p,[0,-4]),offset(p,[0,4]),"geo-tick")).join("")+
      marks.map((p,i)=>label(offset(p,[0,17]),i)).join(""),151);
  }

  const diagrams={overlay,match,fold,construction,rectangles,classify,orbit,axis,roll};
  const draw=(m,state,hint)=>diagrams[m.kind](m,state,hint);
  const tool=(button,id,text,attrs="")=>button("geo-"+id,text,' data-geometry="'+id+'"'+attrs);
  function controls(item,s,button) {
    const m=item.model;
    if (m?.kind==="fold") return '<div class="written-tools">'+tool(button,"fold",s.folded?"開く":"線で 折る")+'</div>';
    if (["rotation","reflection"].includes(item.control)) return '<div class="written-tools">'+
      tool(button,"align",s.aligned?"Pを 右に もどす":"Pを Aに 合わせる",' aria-pressed="'+Boolean(s.aligned)+'"')+
      tool(button,"turn","右に 90度 回す")+
      (item.control==="reflection"?tool(button,"flip","裏返す",' aria-pressed="'+Boolean(s.mirror)+'"'):"")+
      button("check","重なりを たしかめる","","primary")+'</div>'+
      '<output>回した 角度 '+(s.quarter||0)*90+'度'+(s.mirror?"、裏返しあり":"")+'</output>';
    if (item.control==="construction") return '<div class="written-tools">'+constructionChoices(m).map((_,i)=>
      tool(button,"choose-"+i,"点 "+(i+1),' aria-pressed="'+(s.choice===i)+'"')).join("")+
      button("check","たしかめる",s.choice===undefined?" disabled":"","primary")+'</div>';
    if (item.control==="orbit") return '<div class="g5-orbit-buttons">'+Array.from({length:12},(_,i)=>
      tool(button,"orbit-"+i,String(i+1),' aria-label="点 '+(i+1)+'" aria-pressed="'+(i===m.start || (s.marks||[]).includes(i))+'"'+
        (i===m.start?' aria-current="true"':""))).join("")+'</div><div class="written-tools">'+
      tool(button,"reset","えらんだ 点を 消す")+button("check","たしかめる","","primary")+'</div>';
    if (item.control==="roll") return '<div class="written-tools">'+tool(button,"back","少し もどす")+
      tool(button,"roll","1/4回転 すすめる")+button("check","たしかめる","","primary")+'</div><output>'+
      (s.roll||0)+' / 4 回転</output>';
    return "";
  }

  function act(state,action,model) {
    const s={...state};
    if (action.startsWith("choose-")) s.choice=Number(action.slice(7));
    else if (action.startsWith("orbit-")) {
      const i=Number(action.slice(6));
      if (i!==model.start) s.marks=(s.marks||[]).includes(i)?s.marks.filter(mark=>mark!==i):[...(s.marks||[]),i];
    } else {
      switch(action) {
        case "align": s.aligned=!s.aligned; break;
        case "turn": s.quarter=((s.quarter||0)+1)%4; break;
        case "flip": s.mirror=!s.mirror; break;
        case "fold": s.folded=!s.folded; s.triedFold=true; break;
        case "roll": s.roll=Math.min(4,(s.roll||0)+1); break;
        case "back": s.roll=Math.max(0,(s.roll||0)-1); break;
        case "reset": s.marks=[]; break;
      }
    }
    return s;
  }

  function check(item,s) {
    const m=item.model;
    switch(item.control) {
      case "rotation":
      case "reflection": return placement(m,s).every((p,i)=>p.every((v,k)=>v===m.source[i][k]+[110,88][k]));
      case "construction": {
        if (s.choice===undefined) return false;
        const [x,y]=constructionChoices(m)[s.choice];
        return Math.hypot(x,y)===m.a && Math.hypot(x-m.base,y)===m.b;
      }
      case "orbit": {
        const marks=[m.start,...(s.marks||[])];
        return marks.length===m.n && marks.every(i=>(i-m.start)%(12/m.n)===0);
      }
      case "roll": return s.roll===4;
      default: return false;
    }
  }

  const warnings={
    rotation:"印の 頂点を 合わせてから、図を 回してみよう。",
    reflection:"頂点を たどる 向きに 注目しよう。",
    point:"印の 頂点から 出る 2本の 辺を くらべよう。",
    angle:"角の 頂点が どこに 対応するか 見よう。",
    edge:"辺の 両はしの 頂点を 1つずつ たどろう。",
    fold:"折った後の 頂点と 辺が、どこに くるか 見よう。",
    construction:"Aからも Bからも 指定の 長さになる 点を さがそう。",
    orbit:"出発の 点から、最後の すき間まで 同じ 間かくに しよう。",
    roll:"円が 1回転した ところまで すすめよう。",
    axis:"両はしが 円周にあり、中心も 通る線を さがそう。",
    classify:"辺の 長さと 角の 大きさを 両方 くらべよう。",
    perimeter:"直径を 使ったか、文の「半径」「直径」を たしかめよう。",
    diameter:"円周から 直径に もどす 計算を 考えよう。",
  };
  return {draw,controls,act,check,warnings};
})();
if (typeof module!=="undefined") module.exports=GradeFiveGeometry;
