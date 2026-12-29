"use strict";

const GradeFiveMeasure = (() => {
  const dot = ([x,y],css="")=>'<circle class="'+css+'" cx="'+x+'" cy="'+y+'" r="3.2"/>';
  const label = ([x,y],text)=>'<text x="'+x+'" y="'+y+'">'+text+'</text>';
  const line = ([x1,y1],[x2,y2],css="")=>'<line class="'+css+'" x1="'+x1+'" y1="'+y1+'" x2="'+x2+'" y2="'+y2+'"/>';
  const shape = (points,css="")=>'<polygon class="'+css+'" points="'+points.map(p=>p.join(",")).join(" ")+'"/>';
  const svg = (description,body,height=166)=>'<svg class="g5-geometry g5-measure-svg" viewBox="0 0 290 '+height+
    '" role="img" aria-label="'+description+'">'+body+"</svg>";
  const modelTypes=new Set(["height","cut","double","para","triArea","trapArea","kiteArea","composite","sameBase"]);
  const formulaKinds = new Set(["para","triArea","trapArea","kiteArea","composite","sameBase"]);
  const isTask = (item)=>item.model?.family==="measure" || ["density","densityTrace","perArea","perPerson","motion","speed","convert","distance","time"].includes(item.kind) || formulaKinds.has(item.kind);

  function densityItem(row,support) {
    const n=Math.min(row.area,10);
    const per=Math.floor(row.people/row.area);
    const dots=(count)=>count<=11?'<span class="g5-density-dots" aria-hidden="true">'+
      "<i></i>".repeat(count)+'</span>':'<span class="g5-density-large" aria-hidden="true">'+count+'人</span>';
    return '<div><p>'+row.label+'　'+row.area+' m²に '+row.people+'人</p>'+
      '<div class="g5-density-strip" aria-hidden="true">'+Array.from({length:n},(_,i)=>{
        const rem=row.people-per*row.area;
        const count=per+(i<rem?1:0);
        return '<span class="g5-density-unit'+(support>=2 && i===0?" g5-focus-unit":"")+'">'+dots(count)+'</span>';
      }).join("")+(row.area>n?'<span class="g5-density-ellipsis">…</span>':"")+'</div></div>';
  }

  function density(m,support) {
    if (m.perPerson) return '<div class="g5-density"><p>'+m.first.people+'人で 同じ 広さずつに 分けます。</p>'+
      '<div class="g5-density-strip" aria-hidden="true">'+'<span class="g5-density-unit">1人</span>'.repeat(m.first.people)+'</div></div>';
    return '<div class="g5-density" aria-label="同じ 大きさの 1 m²の ますを 並べた 図">'+
      [m.first,m.second].filter(Boolean).map(row=>densityItem(row,support)).join("")+
      '<p>1ますは 1 m²</p></div>';
  }

  function densityTrace(s) {
    return density({first:{label:"A",area:1,people:s.a||0},second:{label:"B",area:1,people:s.b||0}});
  }

  function unitTape(m,s) {
    const {count,total,division,quantity}=m;
    const first=s.unit?'<p class="g5-model-result" data-read-question>選んだ 1'+division+'ぶんは □ '+quantity+'。</p>':"";
    return '<figure class="g5-unit-tape"><figcaption>'+count+' '+division+'で 合わせて '+total+' '+quantity+'</figcaption>'+
      '<div class="g5-model-track"'+(s.split?' data-split style="--unit-width:'+100/count+'%"':'')+
      ' aria-hidden="true">'+(s.unit?'<span class="g5-model-first"></span>':"")+'</div>'+
      (s.split?'<p class="g5-model-result" data-read-question>'+count+'つの 同じ 大きさに 分けたよ。1区切りは 1'+division+'。</p>':"")+first+'</figure>';
  }

  function minuteTape(m,s) {
    const minutes=s.minutes||0, width=100/m.duration;
    const distanceTask=m.kind==="distance-tape";
    const caption=distanceTask?"1分ぶんの 帯を "+m.duration+"分ぶん ならべよう":"全部の 道のり "+m.distance+" m";
    return '<figure class="g5-unit-tape"><figcaption>'+caption+'</figcaption>'+
      '<div class="g5-model-track" aria-hidden="true">'+
      '<span class="g5-minute-fill" style="width:'+width*minutes+'%;--tile-width:'+(minutes?100/minutes:100)+'%;--group-width:'+
      (minutes?500/minutes:500)+'%"></span></div>'+
      '<p class="g5-model-result" data-read-question>帯 1本は 1分ぶんの '+m.speed+' m。'+
      (minutes>=5?"太い 線で 5本ずつ。":"")+
      (distanceTask ? "いま "+minutes+" / "+m.duration+"分ぶん。" :
        (minutes?'<span class="visually-hidden">'+minutes+'本 置いたよ。</span>':"")+
        (minutes?(minutes===m.duration?"全部の 道のりに ぴったり。":"まだ 道のりが 残っているよ。"):"左から 帯を ならべよう。"))+
      '</p></figure>';
  }

  function speedConversion(m,s) {
    const hourly=m.km!=null;
    const row=(time,distance)=>'<tr><td>'+time+'</td><td>'+distance+'</td></tr>';
    const from=hourly ? row(s.timeScale?"60分（1時間）":"1時間",s.metres?(m.km*1000)+" m":m.km+" km") :
      row("1秒",m.rate+" m");
    const to=row(hourly?"1分":s.timeScale?"1分（60秒）":"1分","□ m");
    const scale=!s.timeScale?"":hourly?"60分ぶんを、1分ずつ 同じ 道のりに 分ける。":"1秒ぶんを 60こ 合わせる。";
    return '<div class="g5-speed-conversion"><table class="g5-rate-table" aria-label="速さの 単位を そろえる 表">'+
      '<thead><tr><th scope="col">時間</th><th scope="col">道のり</th></tr></thead><tbody>'+from+to+'</tbody></table>'+
      (scale?'<p class="g5-model-result">'+scale+'</p>':"")+
      (m.compareRate!=null?'<p class="g5-model-result">Bは 1分で '+m.compareRate+' m。Aも 1分に そろえて くらべよう。</p>':"")+'</div>';
  }

  function previewControls(item,s,button) {
    if(item.model?.kind==="speed-conversion") {
      const hourly=item.model.km!=null;
      const tool=(id,label,selected,disabled=false)=>button("measure-model-"+id,label,
        ' data-geometry="model-'+id+'" aria-pressed="'+Boolean(selected)+'"'+(disabled?" disabled":""));
      const metres=hourly?tool("metres",s.metres?"kmの 表示に もどす":"道のりを mで 表す",s.metres):"";
      const scale=tool("time-scale",s.timeScale?"時間の 表示を もどす":hourly?"1時間を 60分で 表す":"1分を 60秒で 表す",
        s.timeScale,hourly&&!s.metres);
      return '<div class="written-tools">'+metres+scale+'</div>';
    }
    if(["minute-tape","distance-tape"].includes(item.model?.kind)) {
      const tool=(id,label,disable)=>button("measure-model-"+id,label,' data-geometry="model-'+id+'"'+(disable?" disabled":""));
      const placed=s.minutes||0, left=item.model.duration-placed;
      return '<div class="written-tools">'+tool("add-minute","1分ぶんの 帯を 置く",!left)+
        (item.model.duration>=10?tool("add-five","1分の 帯を 5本 置く",left<5):"")+
        tool("back-minute","最後の 帯を もどす",!placed)+'</div>';
    }
    if(item.model?.kind!=="unit-tape") return "";
    const tool=(id,text,state,disabled=false)=>button("measure-model-"+id,text,
      ' data-geometry="model-'+id+'" aria-pressed="'+Boolean(state)+'"'+(disabled?" disabled":""));
    return '<div class="written-tools">'+tool("split",s.split?"分ける 前に もどす":"同じ 大きさに 分ける",s.split)+
      tool("unit",s.unit?"1つ分の 印を はずす":"1"+item.model.division+"ぶんを えらぶ",s.unit,!s.split)+'</div>';
  }

  function table(m) {
    return '<table class="g5-rate-table" aria-label="時間と 道のりの 対応">'+
      '<thead><tr><th scope="col">時間</th><th scope="col">道のり</th></tr></thead>'+
      '<tbody><tr><td>'+m.time+(m.perSecond?"秒":"分")+'</td><td>'+m.distance+' m</td></tr>'+
      '<tr><td>1'+(m.perSecond?"秒":"分")+'</td><td>□ m</td></tr></tbody></table>';
  }

  function motion(m,s) {
    const t=s.time||0;
    const start=34, end=251, max=Math.max(m.rate,m.other)*m.seconds;
    const ticks=Array.from({length:6},(_,i)=>start+(end-start)*i/5);
    const lane=(row,v,y)=>{
      const x=start+v*t/max*(end-start);
      return label([13,y],row)+line([start,y],[end,y],"geo-tick")+
        ticks.map(xx=>line([xx,y-6],[xx,y+6],"geo-tick")).join("")+
        '<rect x="'+(x-6)+'" y="'+(y-10)+'" width="12" height="20" rx="3" class="g5-motion-marker"/>'+
        label([273,y],v*t+" m");
    };
    return svg(t+"秒。Aは "+m.rate*t+" m、Bは "+m.other*t+" m。2つの 道のりは 同じ 縮尺です。",
      lane("A",m.rate,34)+lane("B",m.other,79),108);
  }

  function projection(points,angle=0) {
    const rad=angle*Math.PI/180;
    const spin=([x,y])=>[x*Math.cos(rad)-y*Math.sin(rad),x*Math.sin(rad)+y*Math.cos(rad)];
    const rotated=points.map(spin);
    const xs=rotated.map(p=>p[0]), ys=rotated.map(p=>p[1]);
    const x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys);
    const scale=Math.min(200/(x1-x0),108/(y1-y0));
    return p=>{
      const [x,y]=spin(p);
      return [145+(x-(x0+x1)/2)*scale,81-(y-(y0+y1)/2)*scale];
    };
  }

  function height(m,s,support) {
    const {b,h,outside,rotation}=m, x=outside?b+b/3:b*.52;
    const start=[0,0], end=[b,0], top=[x,h], foot=[x,0];
    const wrong1=[outside?0:b,0], wrong2=[b/4,0];
    const candidates=Array.from({length:3},(_,i)=>[foot,wrong1,wrong2][(i-m.answer+3)%3]);
    const project=projection([start,end,top,foot],rotation);
    const labels=candidates.map((p,i)=>{
      const [a,z]=project(p);
      const active=s.pick===i || m.trace&&m.answer===i?"g5-chosen-line":"g5-candidate-line";
      return line(project(top),[a,z],active)+dot([a,z])+label([a,z+14],i+1);
    }).join("");
    const corner=Math.min(b,h)/7;
    const right=support>=2||m.trace?line(project([x-corner,0]),project([x-corner,corner]),"geo-highlight")+
      line(project([x-corner,corner]),project([x,corner]),"geo-highlight"):"";
    return svg("太線は 底辺。頂点からの 候補の 線が 1、2、3。"+(outside?"底辺の 延長は 点線です。":""),
      shape([start,end,top].map(project))+
      (outside?line(project(end),project(foot),"geo-guide"):"")+line(project(start),project(end),"geo-highlight")+labels+right+
      label(project([b*.12,-h*.22]),"底辺"));
  }

  function transform(m,s) {
    const {b,h}=m, v=Math.min(b*.34,h*.7);
    const a=[0,0], b0=[b,0], top=[v,h], c=[b+v,h];
    const pr=projection([a,b0,top,c]);
    if (m.kind==="double") {
      return svg(s.complete?"同じ 三角形を 2枚 合わせた 平行四辺形。":"三角形が 1枚。",
        shape([a,b0,top].map(pr))+(s.complete?shape([b0,top,c].map(pr),"geo-moving"):""));
    }
    const cut=[b,h], piece=s.complete?[[0,0],[0,h],top]:[b0,cut,c];
    return svg(s.complete?"切り取った 三角形を 反対に うつした 長方形。":s.cut?"右はしの 三角形を 切り取った 図。":"右はしに 切る 線を 引いた 平行四辺形。",
      shape([a,b0,cut,top].map(pr))+shape(piece.map(pr),s.cut?"geo-moving":"")+
      (!s.cut?line(pr(b0),pr(cut),"geo-guide"):""));
  }

  function figures(m,state={}) {
    const {b,h,short,outside,rotation}=m;
    const slant=Math.min(b*.34,h*.72);
    const triangleX=outside?b+b/3:b*.55;
    const shapes={
      para:[[0,0],[b,0],[b+slant,h],[slant,h]],
      triArea:[[0,0],[b,0],[triangleX,h]],
      trapArea:[[0,0],[b,0],[slant+short,h],[slant,h]],
      kiteArea:[[-b/2,0],[0,-h/2],[b/2,0],[0,h/2]],
      composite:[[0,0],[b,0],[b,h],[b-short,h],[b-short,h+2],[0,h+2]],
      sameBase:[[0,0],[b,0],[triangleX,2*h]],
    };
    const hull=shapes[m.kind];
    const cutGuide=m.kind==="composite"?[[b,h],[b,h+2],[b-short,h+2]]:[];
    const heightX=m.kind==="triArea"?triangleX:m.kind==="sameBase"?triangleX:slant;
    const byHeight=m.kind==="triArea"||m.kind==="sameBase"||m.kind==="para"||m.kind==="trapArea";
    const copy=state.complete && m.kind==="trapArea" ? hull.map(([x,y])=>[b+slant+short-x,h-y]) : [];
    const box=state.complete && m.kind==="kiteArea" ? [[-b/2,-h/2],[b/2,-h/2],[b/2,h/2],[-b/2,h/2]] : [];
    const source=hull.concat(copy,box,cutGuide,byHeight?[[heightX,0]]:[]);
    const project=projection(source,m.kind==="triArea"?rotation:0);
    let marks="";
    if (m.kind==="kiteArea") {
      marks=line(project([-b/2,0]),project([b/2,0]),"geo-guide")+line(project([0,-h/2]),project([0,h/2]),"geo-guide");
    } else if (m.kind==="composite") {
      marks=line(project(cutGuide[0]),project(cutGuide[1]),"geo-guide")+line(project(cutGuide[1]),project(cutGuide[2]),"geo-guide");
    } else {
      const top=m.kind==="sameBase"?2*h:h;
      const corner=Math.min(b,h)/7;
      marks=line(project([heightX,top]),project([heightX,0]),"geo-guide")+
        (heightX>b?line(project([b,0]),project([heightX,0]),"geo-guide"):"")+
        line(project([heightX-corner,0]),project([heightX-corner,corner]),"geo-tick")+
        line(project([heightX-corner,corner]),project([heightX,corner]),"geo-tick");
      if (m.kind==="sameBase") marks+=shape([[0,0],[b,0],[heightX,h]].map(project),"geo-guide");
    }
    const description=copy.length ? "同じ 台形2枚を 半回転して 合わせた 平行四辺形。" :
      box.length ? "ひし形を 囲む 長方形。4つの 頂点は それぞれの 辺の 真ん中。" :
      "問題の 図。実線で ほしい 面積の 外側を 示す。点線は 考えるための 線。";
    return svg(description,shape(hull.map(project))+
      (copy.length ? shape(copy.map(project),"geo-moving") : "")+
      (box.length ? box.map((point,i)=>line(project(point),project(box[(i+1)%4]),"geo-guide")).join("") : "")+marks);
  }

  function draw(model,state,support) {
    if (model.kind==="densityTrace") return densityTrace(state);
    if (model.kind==="density") return density(model,support);
    if (model.kind==="rate-table") return table(model);
    if (model.kind==="unit-tape") return unitTape(model,state);
    if (model.kind==="speed-conversion") return speedConversion(model,state);
    if (model.kind==="minute-tape" || model.kind==="distance-tape") return minuteTape(model,state);
    if (model.kind==="motion") return motion(model,state);
    if (model.kind==="height") return height(model,state,support);
    if (model.kind==="cut" || model.kind==="double") return transform(model,state);
    return modelTypes.has(model.kind)?figures(model,state):"";
  }

  function controls(item,s,button) {
    const tool=(id,text,attrs="")=>button("measure-"+id,text,' data-geometry="'+id+'"'+attrs);
    const check=attrs=>button("check","たしかめる",attrs||"","primary");
    if (item.control==="densityTrace") {
      const full=s.a===1 && s.b===2;
      return '<div class="written-tools">'+tool("trace-a",s.a===1?"Aに 1人 入れた":"Aに 1人 入れる",s.a===1?" disabled":"")+
        tool("trace-b",s.b===2?"Bに 2人 入れた":"Bに 1人 入れる",s.b===2?" disabled":"")+"</div>"+
        (full?'<p>同じ 広さで 人が 多いのは？</p><div class="written-tools">'+
          tool("trace-pick-a","A",' aria-pressed="'+(s.guess==="A")+'"')+
          tool("trace-pick-b","B",' aria-pressed="'+(s.guess==="B")+'"')+check(s.guess?"":" disabled")+"</div>":"");
    }
    if (item.control==="height") {
      if (item.guided) return '<div class="written-tools">'+
        tool("height-"+item.model.answer,"印の 線を たどる")+(s.pick===item.model.answer?check():"")+"</div>";
      return '<div class="written-tools">'+[0,1,2].map(i=>tool("height-"+i,"線 "+(i+1),
        ' aria-pressed="'+(s.pick===i)+'"')).join("")+check(s.pick===undefined?" disabled":"")+"</div>";
    }
    if (item.control==="motion") {
      const time=s.time||0;
      const late=time===item.model.seconds;
      const actions=tool("time-back","1秒 もどす",time===0?" disabled":"")+
        tool("time-next","1秒 進める",late?" disabled":"");
      const choices=late?'<div class="written-tools">'+["A","B","同じ"].map(name=>tool("race-"+name,name,
        ' aria-pressed="'+(s.guess===name)+'"')).join("")+check(s.guess===undefined?" disabled":"")+"</div>":"";
      return '<output id="g5-measure-motion-time" tabindex="-1">'+time+' 秒</output><div class="written-tools">'+actions+'</div>'+
        (late?'<p id="g5-measure-motion-question" tabindex="-1">同じ 時間に 長く 進んだのは？</p>':"")+choices;
    }
    if (item.control==="cut") {
      return '<div class="written-tools">'+tool("cut",s.cut?"切る前に もどす":"端を 切り取る")+
        tool("move",s.complete?"切り取った 位置に もどす":"反対側に うつす",s.cut?"":" disabled")+
        check(s.complete?"":" disabled")+"</div>";
    }
    if (item.control==="double") {
      return '<div class="written-tools">'+tool("double",s.complete?"2枚目を はずす":"同じ 三角形を もう1枚 置く")+
        check(s.complete?"":" disabled")+"</div>";
    }
    return "";
  }

  function act(state,action,model) {
    const s={...state};
    if (model.kind==="speed-conversion" && action==="model-metres" && model.km!=null) {
      s.metres=!s.metres;
      if(!s.metres) s.timeScale=false;
    } else if (model.kind==="speed-conversion" && action==="model-time-scale" && (model.km==null || s.metres)) {
      s.timeScale=!s.timeScale;
    } else if (["minute-tape","distance-tape"].includes(model.kind) &&
      (action==="model-add-minute" || action==="model-add-five" || action==="model-back-minute")) {
      const step=action==="model-add-five"?5:action==="model-add-minute"?1:-1;
      s.minutes=Math.max(0,Math.min(model.duration,(s.minutes||0)+step));
    } else if (action==="model-split" && model.kind==="unit-tape") {
      s.split=!s.split;
      s.unit=false;
    } else if (action==="model-unit" && model.kind==="unit-tape" && s.split) s.unit=!s.unit;
    else if (action==="trace-a") s.a=1;
    else if (action==="trace-b") s.b=Math.min(2,(s.b||0)+1);
    else if (action.startsWith("trace-pick-")) s.guess=action.endsWith("a")?"A":"B";
    else if (action.startsWith("height-")) s.pick=Number(action.slice(7));
    else if (action.startsWith("race-")) s.guess=action.slice(5);
    else if (action==="time-next" || action==="time-back") {
      const time=Math.max(0,Math.min(model.seconds,(s.time||0)+(action==="time-next"?1:-1)));
      if (s.time!==time) s.guess=undefined;
      s.time=time;
    } else if (action==="cut") {
      s.cut=!s.cut;
      s.complete=false;
    } else if (action==="move" || action==="double") s.complete=!s.complete;
    return s;
  }

  function check(item,s) {
    switch(item.control) {
      case "densityTrace": return s.a===1 && s.b===2 && s.guess==="B";
      case "height": return s.pick===item.model.answer;
      case "motion": return s.time===item.model.seconds && s.guess===item.answer;
      case "cut": return Boolean(s.cut && s.complete);
      case "double": return Boolean(s.complete);
      default: return false;
    }
  }

  const warnings={
    densityTrace:"AとBの ますの 広さは 同じ。入れた 人の 数を くらべよう。",
    height:"高さは、底辺と 直角に 交わる 線。斜めの 辺と くらべてみよう。",
    motion:"同じ 秒まで 進めたときの、AとBの 道のりを くらべよう。",
    density:"人数だけでなく、同じ 広さに そろえた 人数を くらべよう。",
    perArea:"1 m²を 基準にして、人数を 広さで 分けよう。",
    perPerson:"今回は 1人を 基準にして、広さを 人数で 分けよう。",
    speed:"道のりを 時間で 分けて、時間1つ分の 道のりを 求めよう。",
    time:"全体の 道のりを、1分ぶんの 道のりで 分けよう。",
    convert:"秒・分・時を 見くらべよう。どの 時間に そろえますか。",
    triArea:"底辺と高さで 作った 平行四辺形の 半分だよ。",
    trapArea:"上底と下底を 合わせてから、高さを かけて 半分に しよう。",
    kiteArea:"向かいの 頂点を 結ぶ 2本を 使おう。",
    composite:"かけた 右上の 面積を、外側の 面積から 引こう。",
  };
  return {draw,controls,previewControls,act,check,warnings,isTask};
})();
if (typeof module!=="undefined") module.exports=GradeFiveMeasure;
