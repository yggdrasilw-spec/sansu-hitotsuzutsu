"use strict";

const TriangleData = (() => {
  const title = "三角形と角";
  const sideTopic = "tb-g3-isosceles-equilateral";
  const angleTopic = "tb-g3-angle";
  const names = ["ア","イ","ウ","エ"];
  const labels = {
    iso:"二等辺三角形", equi:"正三角形", other:"どちらでもない",
    first:"ア", second:"イ", same:"同じ 大きさ",
  };
  const distance = (a,b) => Math.hypot(a[0]-b[0],a[1]-b[1]);
  const polar = ([x,y],r,degrees) => [x+r*Math.cos(degrees*Math.PI/180), y+r*Math.sin(degrees*Math.PI/180)];
  const close = (a,b) => Math.abs(a-b)<0.01;
  const compare = (a,b) => close(a,b) ? "same" : a>b ? "first" : "second";

  function apex(base,left,right) {
    const x = (base*base+left*left-right*right)/(2*base);
    return [x,Math.sqrt(left*left-x*x)];
  }

  function triangle(kind, sides, turn, reference = 0) {
    const [base,right,left] = sides;
    const nominal = [[0,0],[base,0],apex(base,left,right)];
    const center = [0,1].map(i => nominal.reduce((sum,p) => sum+p[i]/3,0));
    const scale = 133/Math.max(...sides);
    const vertices = nominal.map(([x,y]) =>
      polar([160,105],distance([x,y],center)*scale,Math.atan2(y-center[1],x-center[0])*180/Math.PI+turn));
    return {kind,sides,vertices,reference};
  }

  const angle = (a,b,la,lb,turnA,turnB) =>
    ({kind:"angle",size:[a,b],length:[la,lb],turn:[turnA,turnB]});

  function draw(base,left,right,flip = false) {
    const scale = 21;
    const ends = [[160-base*scale/2,199],[160+base*scale/2,199]];
    const [dx,dy] = apex(base,left,right);
    const point = [ends[0][0]+dx*scale,199-dy*scale];
    const leftTurn = Math.atan2(-dy,dx)*180/Math.PI;
    const rightTurn = Math.atan2(-dy,dx-base)*180/Math.PI;
    const points = [polar(ends[0],left*scale,leftTurn-38),polar(ends[1],right*scale,rightTurn+38),
      [point[0]+4,point[1]+55],point];
    const offset = flip ? 2 : 1;
    return {kind:"draw",ends,points:points.slice(offset).concat(points.slice(0,offset)),
      radii:[left*scale,right*scale],sizes:[base,left,right]};
  }

  function corner(vertices,i) {
    const center = vertices[i];
    const arms = [vertices[(i+1)%3],vertices[(i+2)%3]];
    const turns = arms.map(([x,y]) => Math.atan2(y-center[1],x-center[0])*180/Math.PI);
    const forward = (turns[1]-turns[0]+360)%360;
    return {center, turn:forward<180 ? turns[0] : turns[1], size:Math.min(forward,360-forward)};
  }

  const stages = [
    {title:"同じ 長さの 辺を うつす", topics:[sideTopic], rows:[
      triangle("edges",[5,5,7],-5), triangle("edges",[6,4,6],82,2), triangle("edges",[4,7,7],158,1),
    ]},
    {title:"辺の 長さで 三角形を 分ける", topics:[sideTopic], rows:[
      triangle("name",[6,4,4],-24), triangle("name",[5,5,5],154),
      triangle("name",[3,5,6],64), triangle("name",[4,6,6],-174),
    ]},
    {title:"角を かさねて くらべる", topics:[angleTopic], rows:[
      angle(43,106,77,52,-45,-102), angle(75,75,43,68,-115,-34), angle(108,39,47,79,-77,-132),
    ]},
    {title:"同じ 大きさの 角に しるしを つける", topics:[sideTopic,angleTopic], rows:[
      triangle("corners",[7,5,5],8), triangle("corners",[5,5,5],81), triangle("corners",[6,6,4],-140),
    ]},
    {title:"二等辺三角形を かく", topics:[sideTopic], rows:[
      draw(4,6,6), draw(6,5,5,true), draw(5,4,4),
    ]},
    {title:"正三角形を かく", topics:[sideTopic], rows:[
      draw(5,5,5,true), draw(4,4,4), draw(6,6,6,true),
    ]},
    {title:"じぶんで たしかめよう", topics:[sideTopic,angleTopic], solo:true, rows:[
      triangle("edges",[7,6,7],-91,2), triangle("name",[6,6,6],-82),
      angle(57,87,69,48,-110,-46), triangle("corners",[4,8,8],138),
      draw(7,5,5,true), draw(5.5,5.5,5.5),
    ]},
  ];

  const angleSet = p => {
    const sizes = p.vertices.map((_,i) => corner(p.vertices,i).size);
    return sizes.flatMap((s,i) => sizes.some((t,j) => i!==j && close(s,t)) ? [i] : []);
  };
  const edgeSet = p => p.sides.flatMap((s,i) => i!==p.reference && s===p.sides[p.reference] ? [i] : []);
  const answer = p => {
    switch (p.kind) {
      case "edges": return edgeSet(p);
      case "name": return ["equi","iso","other"][new Set(p.sides).size-1];
      case "angle": return compare(...p.size);
      case "corners": return angleSet(p);
      case "draw": return p.points.findIndex(point =>
        p.ends.every((end,i) => close(distance(end,point),p.radii[i])));
    }
  };
  const normalize = value => value.normalize("NFKC").trim().toUpperCase().replace(/[\s、,・/]+/g,"");
  function readAnswer(p,value) {
    const word = normalize(value);
    if (!word) return null;
    const words = {
      name:{equi:["正三角形","せいさんかくけい","2"],iso:["二等辺三角形","にとうへんさんかくけい","1"],other:["どちらでもない","どちらでもありません","3"]},
      angle:{first:["ア","あ","A","1"],second:["イ","い","B","2"],same:["同じ","おなじ","同じ大きさ","おなじおおきさ","3"]},
    };
    if (words[p.kind]) return Object.keys(words[p.kind]).find(id => words[p.kind][id].includes(word)) ?? null;
    const selected = [...word].map(c => {
      const positions = ["アあA1","イいB2","ウうC3","エえD4"];
      return positions.findIndex(chars => chars.includes(c));
    });
    if (selected.some(i => i<0 || i>=(p.kind==="draw" ? p.points.length : 3))) return null;
    if (p.kind==="draw") return selected.length===1 ? selected[0] : null;
    return [...new Set(selected)].sort();
  }

  function error(p,chosen) {
    if (chosen === null || (Array.isArray(chosen) && !chosen.length)) return "blank";
    const right = answer(p);
    if (Array.isArray(right)) {
      if (p.kind==="edges" && chosen.includes(p.reference)) return "reference";
      if (chosen.some(i => !right.includes(i))) return p.kind==="edges" ? "end" : "opening";
      return chosen.length === right.length ? "" : "missing";
    }
    if (p.kind==="draw") {
      if (chosen===right) return "";
      const matches = p.ends.map((end,i) => close(distance(end,p.points[chosen]),p.radii[i]));
      return matches.includes(true) ? "oneRadius" : "radii";
    }
    if (chosen===right) return "";
    if (p.kind==="name") return chosen==="equi" || right==="equi" ? "three" : "two";
    return chosen==="same" ? "spread" : "arm";
  }

  return {title,stages,sideTopic,angleTopic,names,labels,distance,polar,corner,answer,readAnswer,error,triangle,angle};
})();
if (typeof module === "object") module.exports = TriangleData;
