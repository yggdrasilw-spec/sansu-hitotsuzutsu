"use strict";

const G5TreatmentData = (() => {
  const add = ([x,y],[u,v]) => [x+u,y+v];
  const cross = ([x,y],[u,v]) => x*v-y*u;
  const area2 = poly => Math.abs(poly.reduce((sum,p,i)=>sum+cross(p,poly[(i+1)%poly.length]),0));
  function placement(shape, pin, angle) {
    return shape.map(([x,y])=>add(angle===0?[x,y]:[-x,-y],pin));
  }
  function overlaps(one,two) {
    return [one,two].every(poly=>poly.every(([x,y],i)=>{
      const [u,v]=poly[(i+1)%poly.length], axis=[y-v,u-x];
      const project = points => points.map(([a,b])=>a*axis[0]+b*axis[1]);
      const a=project(one), b=project(two);
      return Math.max(...a)>Math.min(...b) && Math.max(...b)>Math.min(...a);
    }));
  }
  function tile(id,shape,pair,repeat,kind,seed=false,rows=false) {
    const offset=[2,2];
    const forward=add(offset,repeat);
    const pockets=[{pin:offset,angle:0},{pin:add(offset,pair),angle:180},
      {pin:forward,angle:0},{pin:add(forward,pair),angle:180}];
    // Keep anchor order spatial even when the pieces have opposite directions.
    pockets.sort((a,b)=>rows?a.pin[1]-b.pin[1]||a.pin[0]-b.pin[0]:a.pin[0]-b.pin[0]);
    const pieces=pockets.map(p=>placement(shape,p.pin,p.angle));
    const seeded=seed?pockets.findIndex(p=>p.angle===0):-1;
    const shapeName=kind==="rectangle"?"台形":"三角形";
    return {id,shape,shapeName,pockets,pieces,kind,seeded,repeat,
      outline: kind==="rectangle"
        ? [offset,add(offset,[pair[0],0]),add(offset,[pair[0],2*pair[1]]),add(offset,[0,2*pair[1]])]
        : [offset,add(offset,[2*repeat[0],0]),add(offset,add(pair,repeat)),add(offset,[pair[0]-repeat[0],pair[1]])]};
  }
  function tileTranslations(id,u,v,shapeName,guided){
    const origin=[4,3], diagonal=add(u,v);
    const shape=[[0,0],u,diagonal,v];
    const offsets=[origin,add(origin,u),add(origin,v),add(origin,diagonal)];
    const pockets=offsets.map((offset,i)=>{
      const turn=i===1||i===2;
      return {pin:turn?add(offset,diagonal):offset,angle:turn?180:0};
    });
    const double=point=>add(point,point);
    return {id,shape,shapeName,pockets,pieces:pockets.map(({pin,angle})=>placement(shape,pin,angle)),
      kind:"parallelogram",seeded:guided?0:-1,
      outline:[origin,add(origin,double(u)),add(origin,double(diagonal)),add(origin,double(v))]};
  }

  function tileIssue(q,placed,index,angle) {
    if (!Number.isInteger(index) || !q.pockets[index]) return "position";
    if (placed.includes(index)) return "occupied";
    if (q.pockets[index].angle===angle) return "";
    const polygon=placement(q.shape,q.pockets[index].pin,angle);
    return placed.some(i=>overlaps(polygon,q.pieces[i]))?"overlap":"edge";
  }
  function rate(id,milli,kind,source,context="") {
    return {id,milli,kind,source,context};
  }
  const digits = milli => [Math.floor(milli/100),Math.floor(milli/10)%10,milli%10];
  const asWalk = milli => digits(milli).map((digit,i)=>digit+["割","分","厘"][i]).join("");
  const asDecimal = milli => "0."+String(milli).padStart(3,"0");
  const asPercent = milli => Math.floor(milli/10)+"."+milli%10;
  const clean = text => text.normalize("NFKC").trim();
  function rateIssue(q,values,percentage) {
    if(q.kind!=="percent") {
      if(values.some(value=>!clean(value))) return "blank";
      if(values.some(value=>!/^\d$/.test(clean(value)))) return "digit";
      const entered=values.map(value=>Number(clean(value)));
      const correct=digits(q.milli);
      if(entered.every((n,i)=>n===correct[i])) return "";
      const wrong=correct.findIndex((n,i)=>n!==entered[i]);
      return ["wari","bu","rin"][wrong];
    }
    const text=clean(percentage).replace(/%$/,"").trim();
    if(!text) return "blank";
    const match=/^(\d{1,2})(?:\.(\d{1,3}))?$/.exec(text);
    if(!match) return "percent-format";
    const hundredthPercent=Number(match[1])*1000+Number((match[2]||"").padEnd(3,"0"));
    return hundredthPercent===q.milli*100?"":"percent-scale";
  }
  const units = {
    "g5-wari":{
      title:"割合を 割・分・厘で表す", topic:"tb-r5-percent-expression",
      stages:[
        {title:"1割・1分・1厘を 組み合わせる",mode:"build",rows:[
          rate("w-build-1",236,"digits","0.236"),rate("w-build-2",405,"digits","0.405"),rate("w-build-3",780,"digits","0.780"),
        ]},
        {title:"別の割合を 割・分・厘と％で表す",independent:true,rows:[
          rate("w-read-1",347,"digits","34.7％","打った 回数に対する、ヒットの 割合"),rate("w-percent-1",509,"percent","5割9厘","植えた タネのうち、芽を出した 割合"),
          rate("w-read-2",62,"digits","0.062"),rate("w-percent-2",470,"percent","4割7分","アンケートで 歩いて通うと 答えた 割合"),
          rate("w-read-3",801,"digits","80.1％"),rate("w-percent-3",125,"percent","1割2分5厘"),
        ]},
      ],
    },
    "g4-tile":{
      title:"四角形で すき間なく しきつめる",topic:"tb-g4-quadrilaterals",tiling:true,
      stages:[
        {title:"台形・平行四辺形・ひし形を ならべる",rows:[
          tile("g4-trap-a",[[0,0],[5,0],[3,2],[0,2]],[8,2],[0,2],"rectangle",true,true),
          tileTranslations("g4-para-a",[5,0],[2,2],"平行四辺形",true),
          tileTranslations("g4-rhomb-a",[3,2],[3,-2],"ひし形",true),
        ]},
        {title:"別の 台形・平行四辺形・ひし形を 自分で しきつめる",independent:true,rows:[
          tile("g4-trap-b",[[0,0],[6,0],[4,3],[0,3]],[10,3],[0,3],"rectangle",false,true),
          tileTranslations("g4-para-b",[6,0],[1,3],"平行四辺形",false),
          tileTranslations("g4-rhomb-b",[4,3],[4,-3],"ひし形",false),
        ]},
      ],
    },
    "g5-tile":{
      title:"合同な図形で 敷き詰める",topic:"tb-g5-congruence",
      stages:[
        {title:"回して となりへ つなげる",rows:[
          tile("t-tri-1",[[0,0],[4,0],[1,2]],[5,2],[4,0],"parallelogram",true),
          tile("t-trap-1",[[0,0],[4,0],[3,2],[0,2]],[7,2],[0,2],"rectangle",true,true),
        ]},
        {title:"別の図形で すき間をうめる",independent:true,rows:[
          tile("t-tri-2",[[0,0],[5,0],[2,3]],[7,3],[5,0],"parallelogram"),
          tile("t-trap-2",[[0,0],[5,0],[2,3],[0,3]],[7,3],[0,3],"rectangle",false,true),
        ]},
      ],
    },
  };
  return {units,placement,area2,overlaps,tileIssue,digits,asWalk,asDecimal,asPercent,rateIssue};
})();
if (typeof module==="object") module.exports=G5TreatmentData;
