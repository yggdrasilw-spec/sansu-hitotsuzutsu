"use strict";

const GradeSixGeometryData = (() => {
  const circle = "s6-circle";
  const symmetry = "tb-g6-symmetry";
  const properties = "tb-g6-symmetry-properties";
  const stage = (title,topics,rows,solo=false) => ({title,topics,rows,solo});
  const disk = (r,parts,phases) => ({r,parts,phases,mode:"disk"});
  const diameter = d => ({r:d/2,diameter:d,phases:["radius","area"],mode:"disk"});
  const portion = (r,den) => ({r,den,phases:["portion","area"],mode:"portion"});
  const ring = (r,inner) => ({r,inner,phases:["subtract","area"],mode:"ring"});
  const scale = (r,factor) => ({r,factor,phases:["factor"],mode:"scale"});
  const legacyCircleOffset = (round,practice) => 1+(2*(round-1)+Number(!practice))%8;
  function circleVariant(original,round,practice,issue,offset=legacyCircleOffset(round,practice)) {
    const r = original.r+offset;
    let next;
    if (original.mode==="scale") next=scale(r,2+(original.factor-2+offset)%9);
    else if (original.mode==="ring") next=ring(r,original.inner+(offset%3));
    else if (original.mode==="portion") next=portion(r,original.den);
    else if (original.diameter) next=diameter(original.diameter+2*offset);
    else {
      const steps = issue==="perimeter" ? ["quantity","base","height","area"] : ["base","height","area"];
      next=disk(r,8,steps);
    }
    return practice ? next : {...next,phases:original.phases};
  }

  // Compare the mathematical conditions, regardless of which scaffold was displayed.
  const circleKey = q => JSON.stringify([q.mode,q.diameter??null,q.r,q.den??null,q.inner??null,q.factor??null]);
  const circleAt = (row,offset) => circleKey(circleVariant(row,1,false,"",offset));

  function legacyCircleVisits(row,count) {
    return Array.from({length:row?Math.min(8,count):0},(_,index)=>circleAt(row,index+1));
  }

  function circleHistory(stages,saved,index,current) {
    const seen=new Set(stages.flatMap(stage=>stage.rows.map(circleKey)));
    for(const [i,stage] of stages.entries()) {
      const record=i===index?current:saved[i];
      if(!record) continue;
      for(const key of record.seen||[]) seen.add(key);
      for(const [n,result] of record.results.entries()) {
        for(const key of result.visits??legacyCircleVisits(stage.rows[n],2*(result.practice||0))) seen.add(key);
      }
      const active=record.recovery;
      if(i===index || !active?.round) continue;
      const visits=active.visits??legacyCircleVisits(stage.rows[record.results.length],2*(active.round-1)+(active.mode==="practice"?1:2));
      for(const key of visits) seen.add(key);
    }
    return [...seen];
  }

  function restoreCircleRecovery(row,recovery,seen,firstAttempt) {
    if(!recovery || recovery.offset!==undefined) return recovery;
    if(!recovery.round) return firstAttempt?{...recovery,firstAttempt}:recovery;
    const practice=recovery.mode==="practice";
    const offset=legacyCircleOffset(recovery.round,practice);
    const earlier=legacyCircleVisits(row,2*(recovery.round-1)+Number(!practice));
    const active=circleAt(row,offset);
    return {...recovery,offset,visits:[...new Set([...earlier,active])],repeated:seen.includes(active)||earlier.includes(active)};
  }

  const axis = (kind,k) => ({kind,k});
  const plot = (line,points,phases) => ({mode:"grid",line,points,phases});
  const shape = points => ({mode:"shape",points,phases:["classify"]});

  const units = {
    "circle-area":{
      title:"円の面積",
      stages:[
        stage("囲まれた面を選ぶ",[circle],[
          disk(8,0,["fill","quantity"]),disk(11,0,["quantity"]),disk(15,0,["quantity"]),
        ]),
        stage("扇形に分けて交互に並べる",[circle],[
          disk(9,8,["slice","move"]),disk(12,12,["slice","move"]),disk(14,16,["slice","move"]),
        ]),
        stage("並べた図から式を作る",[circle],[
          disk(6,8,["base","height","area"]),disk(16,12,["base","height","area"]),
          disk(17,16,["base","height","area"]),
        ]),
        stage("直径から半径を求める",[circle],[diameter(13),diameter(22),diameter(27)]),
        stage("円の一部の面積を求める",[circle],[portion(10,2),portion(8,4),portion(18,2)]),
        stage("輪の面積を引き算で求める",[circle],[ring(7,3),ring(12,7),ring(16,9)]),
        stage("半径と面積の変わり方を比べる",[circle],[scale(3,2),scale(5,3),scale(2,4)]),
        stage("別の円で自分で確かめる",[circle],[
          disk(21,0,["area"]),{...diameter(15),phases:["area"]},{...portion(14,4),phases:["area"]},
          {...ring(13,4),phases:["area"]},scale(6,5),
        ],true),
      ],
    },
    "shape-symmetry":{
      title:"対称な図形",
      stages:[
        stage("折り返して対称軸を見つける",[symmetry],[
          plot(axis("vertical",4),[[2,1],[6,1],[5,5],[3,5]],["traceAxis","fold","axis"]),
          plot(axis("horizontal",4),[[2,2],[6,3],[6,5],[2,6]],["fold","axis"]),
          plot(axis("vertical",3),[[0,1],[6,1],[5,6],[2,7]],["fold","axis"]),
        ]),
        stage("縦や横の軸から同じ距離に点を置く",[properties],[
          plot(axis("vertical",4),[[1,6]],["point","distance"]),
          plot(axis("horizontal",5),[[2,7]],["point","distance"]),
          plot(axis("vertical",3),[[2,2]],["point","distance"]),
        ]),
        stage("ななめの軸の反対側に対応点を置く",[properties],[
          plot(axis("diagonal",0),[[1,5]],["point"]),
          plot(axis("diagonal",0),[[6,2]],["point"]),
          plot(axis("diagonal",0),[[3,7]],["point"]),
        ]),
        stage("半回転させて中心と対応点を結ぶ",[symmetry,properties],[
          plot(axis("center",[4,4]),[[1,3]],["turn","point"]),
          plot(axis("center",[5,3]),[[8,2]],["turn","point"]),
          plot(axis("center",[3,5]),[[5,8]],["turn","point"]),
        ]),
        stage("対応点を置いて図形を完成させる",[properties],[
          plot(axis("vertical",4),[[2,1],[3,3],[1,6]],["point","point","point"]),
          plot(axis("horizontal",4),[[1,5],[4,7],[6,6]],["point","point","point"]),
          plot(axis("center",[4,4]),[[1,2],[3,1],[2,4]],["point","point","point"]),
        ]),
        stage("軸の上や中心そのものにある点を考える",[properties],[
          plot(axis("vertical",4),[[4,7]],["point"]),
          plot(axis("center",[2,4]),[[2,4]],["point"]),
          plot(axis("diagonal",0),[[2,2]],["point"]),
        ]),
        stage("線対称と点対称を区別する",[symmetry],[
          shape([[1,1],[7,1],[4,6]]),
          shape([[1,1],[6,1],[8,5],[3,5]]),
          shape([[1,1],[7,1],[7,4],[1,4]]),
          shape([[1,1],[6,1],[2,5]]),
        ]),
        stage("別の図で自分で確かめる",[symmetry,properties],[
          plot(axis("vertical",5),[[7,3]],["point"]),
          plot(axis("diagonal",0),[[7,1]],["point"]),
          plot(axis("center",[4,3]),[[6,1]],["point"]),
          shape([[2,2],[6,2],[6,7],[2,7]]),
          shape([[1,3],[5,1],[8,4],[4,6]]),
          shape([[0,5],[4,1],[8,5]]),
          shape([[1,1],[8,1],[6,5],[2,7]]),
        ],true),
      ],
    },
  };

  const prompts = {
    fill:"円の中を、一つずつぬってみよう。",
    traceAxis:"目印を進め、折り返す線をなぞってみよう。",
    quantity:"円の面積を表すところはどこ？",
    slice:"同じ大きさの扇形に分けよう。",
    move:"扇形を一枚ずつ移し、上下に交互に並べよう。",
    base:"並べた図の横の長さは、円周のどれだけ？",
    height:"細かく分けた並べ方で、たての長さが近づくのはどれ？",
    radius:"半径は何 cm？",
    area:"求める面積は何 cm²？",
    portion:"色の部分は円全体のどれだけ？",
    subtract:"輪の面積を求めるには、どんな計算をする？",
    factor:"元の円に比べて、広げた円の面積は何倍？",
    fold:"図形を折り返し、元の図形と重なるか調べよう。",
    axis:"示された直線を軸とすると、ぴったり重なる？",
    point:"印のついた点に対応する点を置こう。",
    distance:"軸から元の点まで、直角に何マス？",
    turn:"図形を回し、中心のまわりで半回転させよう。",
    classify:"この図形の対称性はどれ？",
  };

  const choiceLabels = {
    quantity:[["face","円の内側にある面の広さ"],["edge","円のふちの長さ"]],
    base:[["half","円周の半分"],["all","円周と同じ"],["radius","半径と同じ"]],
    height:[["diameter","直径"],["radius","半径"],["half","円周の半分"]],
    portion:[["1","円の全部"],["2","円の半分"],["4","円の4分の1"]],
    subtract:[["add","外側の円と内側の円の面積を足す"],["sub","外側の円の面積から内側の円の面積を引く"]],
    axis:[["yes","重なる"],["no","重ならない"]],
    classify:[["line","線対称だけ"],["point","点対称だけ"],["both","線対称でも点対称でもある"],["neither","どちらでもない"]],
  };

  function mirror([x,y],{kind,k}) {
    if (kind==="vertical") return [2*k-x,y];
    if (kind==="horizontal") return [x,2*k-y];
    if (kind==="diagonal") return [y,x];
    return [2*k[0]-x,2*k[1]-y];
  }
  const samePoint = (p,q) => p[0]===q[0] && p[1]===q[1];

  function samePolygon(a,b) {
    return a.length===b.length && b.some((start,i)=>samePoint(start,a[0]) &&
      [1,-1].some(direction=>a.every((point,j)=>samePoint(point,b[(i+j*direction+b.length)%b.length]))));
  }

  function classify(points) {
    const [x,y] = points[0];
    // Every symmetry sends the first vertex to some vertex of the same polygon.
    const point = points.some(([u,v])=>samePolygon(points,points.map(([p,q])=>[x+u-p,y+v-q])));
    const line = points.some(([u,v])=> {
      const dx=u-x, dy=v-y;
      if (dx===0 && dy===0) {
        // An axis through this vertex bisects its two incident sides.
        const [ax,ay]=points[1], [bx,by]=points.at(-1);
        const vx=ax-x, vy=ay-y, wx=bx-x, wy=by-y;
        return vx*vx+vy*vy===wx*wx+wy*wy && reflected([x,y],[vx-wx,vy-wy]);
      }
      return reflected([(x+u)/2,(y+v)/2],[dx,dy]);
    });
    function reflected([cx,cy],[dx,dy]) {
      const squared=dx*dx+dy*dy;
      if (!squared) return false;
      return samePolygon(points.map(([u,v])=>[u*squared,v*squared]),points.map(([u,v])=>{
        const projection=dx*(u-cx)+dy*(v-cy);
        return [u*squared-2*dx*projection,v*squared-2*dy*projection];
      }));
    }
    return line && point ? "both" : line ? "line" : point ? "point" : "neither";
  }

  const area = q => 314*((2*q.r)**2-(2*(q.inner||0))**2)/(400*(q.den||1));
  const targets = {
    fill:()=>4, traceAxis:()=>4, quantity:()=>"face", slice:q=>q.parts, move:q=>q.parts, base:()=>"half", height:()=>"radius",
    radius:q=>q.r, area, portion:q=>String(q.den), subtract:()=>"sub",
    factor:q=>q.factor**2, fold:()=>1, axis:q=>samePolygon(q.points,q.points.map(p=>mirror(p,q.line))) ? "yes" : "no",
    turn:()=>2, point:(q,i)=>mirror(q.points[i],q.line).join(","),
    distance:q=>Math.abs(q.points[0][q.line.kind==="vertical"?0:1]-q.line.k), classify:q=>classify(q.points),
  };
  const numeric = new Set(["radius","area","factor","distance"]);
  const board = new Set(["fill","traceAxis","slice","move","fold","turn"]);
  const suffix = {radius:/\s*cm$/i, area:/\s*cm2$/i, factor:/\s*倍$/, distance:/\s*マス$/};
  function check(q,key,value,i=0) {
    const expected = targets[key](q,i);
    if (numeric.has(key)) {
      const text = String(value).normalize("NFKC").trim().replace(suffix[key],"");
      if (!/^(?:\d{1,6}(?:\.\d{1,6})?|\.\d{1,6})$/.test(text)) return "format";
      if (Number(text)===expected) return "";
      if (key==="area" && Number(text)===Math.round(628*q.r)/100) return "perimeter";
      if (key==="area" && q.den && Number(text)===area({r:q.r})) return "whole";
      if (key==="area" && q.inner && Number(text)===area({r:q.r})+area({r:q.inner})) return "add";
      return key;
    }
    return value === expected ? "" : value === "" ? "empty" : key;
  }

  return {circleVariant,circleAt,circleHistory,restoreCircleRecovery,units,prompts,choiceLabels,mirror,samePolygon,classify,targets,numeric,board,check};
})();
if (typeof module==="object" && module.exports) module.exports=GradeSixGeometryData;
