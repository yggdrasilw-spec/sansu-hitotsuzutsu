"use strict";

const GradeFourNextModel = (() => {
  const {names,faces,corners,dims,letters,axis}=GradeFourSolids;
  const point=([x,y])=>x+","+y;
  const poly=(points,cls)=>'<polygon class="'+cls+'" points="'+points.map(point).join(" ")+'"/>';
  const line=(a,b,cls)=>'<line x1="'+a[0]+'" y1="'+a[1]+'" x2="'+b[0]+'" y2="'+b[1]+'" class="'+cls+'"/>';
  const text=([x,y],label)=>'<text x="'+x+'" y="'+y+'">'+label+'</text>';
  const circle=([x,y],cls)=>'<circle cx="'+x+'" cy="'+y+'" r="4" class="'+cls+'"/>';
  const avg=points=>points[0].map((_,axis)=>points.reduce((s,p)=>s+p[axis],0)/points.length);
  const canvas=(body,description)=>'<svg class="g4next-art" viewBox="0 0 320 220" role="img" aria-label="'+description+'">'+body+'</svg>';
  const turn=(point,view)=>{
    let [x,y,z]=point;
    if (view>=4) { y=1-y; z=1-z; }
    for(let i=0;i<view%4;i++) [x,y]=[1-y,x];
    return [x,y,z];
  };
  const visible=view=>faces.flatMap((indices,i)=>{
    const p=avg(indices.map(j=>turn(corners[j],view)));
    return p[0]===1 || p[1]===0 || p[2]===1 ? [i] : [];
  });
  const initial=model=>model.kind==="box" && model.face!=null ?
    Array.from({length:8},(_,i)=>i).find(view=>visible(view).includes(model.face)) : 0;

  function relationEndpoints(model) {
    const fixed=axis[model.face];
    const value=corners[faces[model.face][0]][fixed];
    const start=[0,0,0],end=[0,0,0];
    if(fixed!==model.run) start[fixed]=end[fixed]=model.onFace ? value : 1-value;
    end[model.run]=1;
    return [start,end];
  }

  function box(model,view,support,labels=names) {
    const lengths=model.sizes ?? (model.cube ? [3,3,3] : dims(model.n));
    const axes=view%2 ? [lengths[1],lengths[0],lengths[2]] : lengths;
    const scale=Math.min(130/axes[0],70/axes[1],98/axes[2]);
    const project=([x,y,z])=>[70+scale*(axes[0]*x+axes[1]*y*0.63),
      184-scale*(axes[2]*z+axes[1]*y*0.38)];
    const points=corners.map(p=>project(turn(p,view)));
    const seen=visible(view);
    const body=faces.map((f,i)=>seen.includes(i) ? poly(f.map(k=>points[k]),"g4next-face f"+i+(i===model.face ? " reference" : "")) : "").join("");
    let extra="";
    if(model.focus==="relation") extra+=line(...relationEndpoints(model).map(p=>project(turn(p,view))),"g4next-relation");
    if (support && model.focus==="corner") extra+=Array.from(new Set(seen.flatMap(i=>faces[i]))).map(i=>circle(points[i],"g4next-corner")).join("");
    if (support && model.focus==="edge") {
      const edges=new Map();
      for(const i of seen) for(const [j,a] of faces[i].entries()) {
        const b=faces[i][(j+1)%4];
        edges.set([a,b].sort().join(),[a,b]);
      }
      extra+=Array.from(edges.values(),([a,b])=>line(points[a],points[b],"g4next-trace")).join("");
    }
    for(const i of seen) if(labels[i]) extra+=text(avg(faces[i].map(k=>points[k])),labels[i]);
    return canvas(body+extra,model.cube ? "立方体の 図" : "箱の 見取り図")+
      '<p class="visually-hidden">見える 面は '+seen.map(i=>labels[i] || names[i]).join("、")+"。</p>"+
      (model.sizes ? '<p data-read-question>横 '+lengths[0]+" cm　奥 "+lengths[1]+" cm　高さ "+lengths[2]+" cm</p>" : "");
  }

  function net(model,view,folded,solved) {
    const raw=model.cells;
    const w=36;
    const max=Math.max(...raw.map(([x])=>x));
    const left=160-(max+1)*w/2;
    const at=([x,y])=>[left+x*w,19+y*w];
    const positions=raw.map(at);
    const flat=canvas(positions.map(([x,y],i)=>
      '<rect class="g4next-net f'+i+(i===model.first?" reference":"")+'" x="'+x+'" y="'+y+'" width="'+w+'" height="'+w+'"/>'+
      text([x+w/2,y+w/2+5],letters[i])).join(""),"6枚の 正方形の 展開図。"+raw.map(([x,y],i)=>letters[i]+"は 左から "+(x+1)+"、上から "+(y+1)).join("。"),145);
    if(!folded) return flat;
    const labels=names.map((_,j)=>model.folded.flatMap((n,i)=>n===j && (folded===2 || i<4) ? [letters[i]]:[]).join("・"));
    const overlap=labels.filter(label=>label.includes("・"));
    return flat+box({...model,cube:true,face:model.folded[model.first]},view,false,labels)+
      (folded===1 ? "<p>帯の 4枚が 箱を かこみます。残りの 2枚を 折ってみよう。</p>" :
        solved && overlap.length ? '<p>同じ 面に 来る 印は '+overlap.join(" と ")+"。</p>" : "");
  }

  function coordinates(model,support) {
    const at=([x,y,z])=>[45+x*25+y*11,180-y*9-z*17];
    const [x,y,z]=model.amounts;
    const origin=at([0,0,0]);
    let lines=line(origin,at([6,0,0]),"g4next-axis")+line(origin,at([0,6,0]),"g4next-axis")+line(origin,at([0,0,7]),"g4next-axis");
    for(let i=1;i<=7;i++) {
      const [a,b]=at([0,0,i]);
      lines+=line([a-4,b],[a+4,b],"g4next-axis");
      if (i<=6) {
        const [c,d]=at([i,0,0]);
        const [e,f]=at([0,i,0]);
        lines+=line([c,d-4],[c,d+4],"g4next-axis")+line([e-4,f-2],[e+4,f+2],"g4next-axis");
      }
    }
    const points=[[0,0,0],[x,0,0],[x,y,0],[x,y,z]];
    const segment=points.slice(1).map((p,i)=>line(at(points[i]),at(p),
      support && i===model.index ? "g4next-trace" : "g4next-relation")).join("");
    const offsets=[[0,4],[3,3],[4,0]];
    const marks=model.amounts.map((length,axis)=>Array.from({length},(_,i)=>{
      const point=points[axis].map((value,j)=>value+(axis===j?i+1:0));
      const [a,b]=at(point),[dx,dy]=offsets[axis];
      return line([a-dx,b-dy],[a+dx,b+dy],"g4next-axis");
    }).join("")).join("");
    const guides=support ? line(at([x,y,z]),at([0,0,z]),"g4next-relation") : "";
    return canvas(lines+segment+marks+guides+circle(at(points[3]),"g4next-corner")+
      text([193,199],"横")+text([119,115],"奥")+text([45,49],"高さ")+text([32,198],"0"),"横・たて・高さの 目盛りと 目標の 点");
  }

  function work(model,current,completed,entry="",drop,fadeDrop,notebook) {
    const {n,d,math,story}=model;
    const length=math.digits.length;
    const round=math.rounds[current?.round];
    const hint=notebook?.hint;
    const setup=notebook?.setup;
    const trial=notebook && current?.kind==="trial" ? current.trial : undefined;
    const mark=(yes)=>yes?' data-notebook-guide':"";
    const dropped=notebook && fadeDrop && current?.kind==="drop" && current.round>0;
    const grid=(value,index,style="",padding=false,active=false,currentRow=false)=>{
      const chars=value==null ? ["□"] : [...String(value)];
      const start=index+1-chars.length;
      return '<div class="g4next-paper-row '+style+'" style="--digits:'+length+'">'+
        math.digits.map((_,i)=>{
          if (drop && style==="dividend") {
            const digit=math.digits[i];
            return '<span>'+drop.source(i,digit)+'</span>';
          }
          if (drop && style==="drop-active")
            return '<span>'+(i===index ? drop.target : i===index-1 && current.left>0 ? current.left : "")+'</span>';
          if (dropped && style==="drop-entry") {
            if(i===index) {
              const arrow=hint && !notebook.written ? '<b class="g4next-drop-arrow" aria-hidden="true">↓</b>' : "";
              return '<span'+mark(hint)+'>'+arrow+(notebook.written?current.digit:entry)+'</span>';
            }
            return '<span'+mark(hint && i===index-1 && current.left>0)+'>'+
              (i===index-1 && current.left>0 ? current.left : "")+'</span>';
          }
          if (active && entry && i<=index){
            if(i!==index) return "";
            return '<span class="g4next-written-span" style="grid-column:1 / span '+(index+1)+'">'+entry+'</span>';
          }
          const currentOperand=hint && round && i<=round.index && i>=round.index+1-String(round.partial).length &&
            (style==="dividend" && current.round===0 && ["quotient","subtract"].includes(current.kind) ||
             style==="partial" && currentRow && ["quotient","subtract"].includes(current.kind));
          return '<span'+mark(currentOperand || hint && style==="dividend" && (dropped && i===round.index || current.kind==="zero-start" && i===0) ||
            hint && style==="product" && currentRow && current.kind==="subtract" && chars[i-start]!==undefined)+'>'+
            ((padding && i===index ? "↓" : "")+(chars[i-start]??""))+'</span>';
        }).join("")+"</div>";
    };
    const has=(kind,round)=>completed.some(step=>step.kind===kind && step.round===round);
    const rows=math.rounds;
    const quotients=rows.reduce((acc,r,i)=>{
      if (has("quotient",i)) acc[r.index]=r.q;
      else if (current?.kind==="quotient" && current.round===i) acc[r.index]="□";
      return acc;
    },{});
    const checkedPlace=completed.find(step=>step.kind==="position");
    if(checkedPlace) quotients[length-1-checkedPlace.answer]="○";
    const showHistory=completed.length || current?.round!==undefined;
    return '<div class="g4next-paper"><p data-read-question>'+n+" ÷ "+d+"</p>"+
      (story ? '<p id="g4next-story">'+story+"</p>" : "")+
      '<div class="g4next-notebook" aria-label="筆算の 記録"><span class="g4next-divisor"'+
      (notebook ? mark(hint && ["quotient","multiply","zero-start"].includes(current?.kind)) : ' aria-hidden="true"')+'>'+(setup===undefined||setup>=3?d:"")+'</span>'+
      '<div><div class="g4next-paper-row g4next-quotient" style="--digits:'+length+'">'+
      math.digits.map((_,i)=>'<span'+mark(hint && (current?.kind==="multiply" && i===round?.index || current?.kind==="zero-start" && i===0))+'>'+
        (setup!==undefined ? "" : trial!==undefined && i===round.index ?
          '<b class="g4next-provisional" aria-label="ためしの 商 '+trial+'">'+trial+'</b>' :
          entry && quotients[i]==="□" ? entry : quotients[i]??"")+'</span>').join("")+"</div>"+
      grid(setup===0?"":n,length-1,"dividend"+(setup===undefined?"":setup<2?" setup-no-side setup-no-top":setup<4?" setup-no-top":""))+
      (trial!==undefined ? grid(d*trial,round.index,"g4next-trial-row") : "")+
      (showHistory && setup===undefined ? rows.map((r,i)=>{
        if(i>0 && i>(current?.round ?? rows.length-1)) return "";
        const lines=[];
        if(i>0 && (has("drop",i) || current?.kind==="drop" && current.round===i))
          lines.push(drop && current?.kind==="drop" && current.round===i ? grid(null,r.index,"drop-active") :
            dropped && current.round===i ? grid(null,r.index,"drop-entry") :
            grid(has("drop",i)?r.partial:null,r.index,"partial",!fadeDrop && current?.kind==="drop"&&current.round===i,false,current?.round===i));
        if(has("multiply",i) || current?.kind==="multiply"&&current.round===i)
          lines.push(grid(has("multiply",i)?r.product:null,r.index,"product",false,current?.kind==="multiply"&&current.round===i,current?.round===i));
        const movedIntoNextRow=notebook && (has("drop",i+1) ||
          current?.kind==="drop" && current.round===i+1);
        if(!movedIntoNextRow && (has("subtract",i) || current?.kind==="subtract"&&current.round===i))
          lines.push(grid(has("subtract",i)?r.remainder:null,r.index,"remainder",false,current?.kind==="subtract"&&current.round===i));
        return lines.join("");
      }).join("") : "")+"</div></div></div>";
  }

  function chunks(model,completed,share) {
    const total=model.base/100;
    const placed=completed.some(step=>step.kind==="chunks") ? total/model.d : share;
    const small=completed.some(step=>step.kind==="remainder") ? model.rest/model.d : 0;
    const tiles=(count,cls)=>Array.from({length:count},()=>'<i class="'+cls+'" aria-hidden="true"></i>').join("");
    const left=total-placed*model.d;
    return '<p data-read-question>'+model.n+" ÷ "+model.d+"</p>"+
      '<div class="g4next-pieces"><span aria-label="まだ 配っていない 百の まとまり '+left+'こ">まだ 配っていない 百 '+tiles(left,"hundred")+'</span>'+
      '<span aria-label="まだ 配っていない ばら '+(model.rest-small*model.d)+'こ">ばら '+tiles(model.rest-small*model.d,"loose")+'</span></div>'+
      '<div class="g4next-recipients">'+Array.from({length:model.d},(_,i)=>
        '<span aria-label="'+(i+1)+'人目、百が '+placed+'こ、ばらが '+small+'こ">'+(i+1)+'人目<br>'+
        tiles(placed,"hundred")+tiles(small,"loose")+'</span>').join("")+'</div>';
  }

  function storyGroups({math,d}) {
    const {quotient,remainder}=math;
    const boxes=Array.from({length:quotient},()=>'<i>'+d+'こ</i>').join("");
    return '<div class="g4next-story-groups"><p>いっぱいの 箱 '+quotient+'こ</p>'+
      '<div class="g4next-story-boxes" aria-hidden="true">'+boxes+'</div>'+
      '<p>箱に 入っていない 玉 '+remainder+'こ</p>'+
      '<div class="g4next-story-loose" aria-hidden="true">'+'<i></i>'.repeat(remainder)+'</div></div>';
  }

  function invariantDiagram({n,d,reduced,divisor,factor},step,support) {
    const equation='<p data-read-question>'+n+' ÷ '+d+'</p>';
    const smaller='<div class="g4next-pieces"><span>両方を '+factor+'で わる ↓</span>'+
      '<span data-read-question>'+reduced+' ÷ '+divisor+'</span></div>';
    if(step?.kind!=="remainder") return equation+(support?smaller:"");
    const rest=reduced%divisor;
    const units=Array.from({length:rest},()=>'<i>'+factor+'</i>').join("");
    return equation+smaller+'<p>小さく した ときの あまり　'+rest+'</p>'+
      '<div class="g4next-story-boxes" aria-hidden="true">'+units+'</div>'+
      '<p>'+(rest ? "一つを "+factor+"に もどすと、もとの あまりは いくつ？" :
        "あまりが ないときは、もとの 式では どうなる？")+'</p>';
  }

  function visual(model,current,support,guess) {
    const d=model.d;
    if(model.kind==="invariant") return invariantDiagram(model,current,support);
    const round=model.math?.rounds[current?.round] || null;
    const partial=round?.partial || model.n;
    const expectedGuess=Number(String(guess??"").normalize("NFKC").trim());
    const example=model.trial ?? (current?.kind==="quotient" && expectedGuess>=1 && expectedGuess<=9 ? expectedGuess : 1);
    const equation=model.kind==="trial" ? '<p data-read-question>'+model.n+" ÷ "+d+"</p>" : "";
    if(model.kind==="trial" && !support) return equation;
    const fill=Math.min(96,Math.round(example*d/Math.max(partial,example*d)*96));
    const limit=Math.min(96,Math.round(partial/Math.max(partial,example*d)*96));
    return equation+'<figure class="g4next-bar"><figcaption>上の 数 '+partial+"と くらべる</figcaption>"+
      '<div class="g4next-track" style="--fill:'+fill+'%;--limit:'+limit+'%"><span></span><i></i></div>'+
      '<p data-read-question>ためしに '+example+"回分 → "+d+"×"+example+"。点線を こえると 多すぎます。</p></figure>";
  }

  function verification({n,d,q,r,product,sum},current,completed,entry,solved) {
    const workingProduct=current?.kind==="verify-product" && !completed.includes(current);
    const workingTotal=current?.kind==="verify-total" && !completed.includes(current);
    const showComparison=solved || current?.kind==="verify-result";
    const marks=count=>'<span class="g4next-check-marks" aria-hidden="true">'+
      '<i></i>'.repeat(count)+'</span>';
    return '<div class="g4next-check-notebook" aria-label="商と あまりの 検算"><p data-read-question>'+n+' ÷ '+d+'</p>'+
      '<p>たしかめる 答え　商 <strong>'+q+'</strong>　あまり <strong>'+r+'</strong></p>'+
      '<p data-read-question>'+d+' × '+q+' ＝ '+(workingProduct?entry||"□":product)+'</p>'+
      (!workingProduct?'<p data-read-question>'+product+' ＋ '+r+' ＝ '+(workingTotal?entry||"□":sum)+'</p>':"")+
      (showComparison?'<div class="g4next-check-comparison"><p>足して できた 数 <strong>'+sum+
        '</strong>　もとの 数 <strong>'+n+'</strong></p><p>あまり <strong>'+r+'</strong>'+marks(r)+
        '</p><p>わる数 <strong>'+d+'</strong>'+marks(d)+'</p></div>':"")+'</div>';
  }

  function render(model,{view=0,support=false,folded=false,current,completed=[],share=0,guess,solved=false,guide,entry="",drop,fadeDrop,paint,notebook,staticExample,gapMarked}={}) {
    if(model.kind==="division-verify") return verification(model,current,completed,entry,solved);
    if(model.kind==="box") return box(model,view,support);
    if(model.kind==="net") return net(model,view,folded,solved);
    if(model.kind==="net-build") {
      const columnNames=["ア","イ","ウ","エ"];
      const cell=(x,y)=>[24+x*50,28+y*50];
      const grid=Array.from({length:12},(_,i)=>{
        const [x,y]=cell(i%4,Math.floor(i/4));
        const placed=completed.some(s=>s.kind==="net-cell" && s.answer===i);
        return '<rect x="'+x+'" y="'+y+'" width="50" height="50" fill="'+(placed?"#d4e9fc":"#fff")+'" stroke="#365776"/>';
      }).join("");
      const names=columnNames.map((name,i)=>text([cell(i,0)[0]+24,18],name)).join("")+
        ["上","中","下"].map((name,i)=>text([5,cell(0,i)[1]+30],name)).join("");
      const marks=completed.filter(s=>s.kind==="net-cell").map((s,i)=>{
        const [x,y]=cell(...s.cell);
        return text([x+24,y+31],["1","2","3","4","ふた","底"][i]);
      }).join("");
      return canvas(grid+names+marks,"展開図の マス。"+completed.filter(s=>s.kind==="net-cell").map(s=>s.options[s.answer]).join("、"));
    }
    if(model.kind==="box-sketch") {
      const drawn=completed.filter(s=>s.kind==="sketch-edge").map(s=>line(model.points[s.edge[0]],model.points[s.edge[1]],s.dashed?"g4next-sketch-hidden":"")).join("");
      const vertices=model.points.map((p,i)=>'<circle cx="'+p[0]+'" cy="'+p[1]+'" r="4" fill="#28496a"/>'+
        text([p[0]-11,p[1]-8],model.labels[i])).join("");
      return canvas('<g stroke="#28496a" stroke-width="3">'+drawn+'</g>'+vertices,
        "見取図の 頂点 Aから H。"+completed.filter(s=>s.kind==="sketch-edge").map(s=>s.edge.map(i=>model.labels[i]).join("と")).join("、"));
    }
    if(model.kind==="position") return coordinates({...model,index:current?.axis??2},support);
    if(model.kind==="chunks") return chunks(model,completed,share);
    if(model.kind==="work") {
      const groups=model.story && (current?.kind.startsWith("story") || solved);
      return work(model,current,completed,entry,drop,fadeDrop,notebook)+
        (groups ? storyGroups(model) : support && !drop ? visual(model,current,true,guess) : "");
    }
    if (["chunks","trial","invariant"].includes(model.kind)) return visual(model,current,support,guess);
    const context={current,completed,support,guess,solved,guide,paint,gapMarked};
    if(model.kind.startsWith("multiply-") || model.kind.startsWith("calc-"))
      return GradeFourPairModel.render(model,context);
    if(model.kind.startsWith("large-") || model.kind==="change-shape")
      return GradeFourTrackModel.render(model,context);
    if(model.kind.startsWith("g3-ops-")) return GradeThreeOperationModel.render(model,context);
    if(model.kind.startsWith("g4bridge-")) return GradeFourConceptBridgeModel.render(model,context);
    if(model.kind.startsWith("g4fr-")) return GradeFourFractionModel.render(model,context);
    if(model.kind.startsWith("g4op-")) return GradeFourDecimalOperationModel.render(model,context);
    if(model.kind.startsWith("g4dec-")) return GradeFourDecimalModel.render(model,context);
    if(model.kind.startsWith("g4-")) return GradeFourGraphModel.render(model,{...context,staticExample});
    return GradeFourMeasureModel.render(model,context);
  }

  return {render,initial,visible,relationEndpoints};
})();
