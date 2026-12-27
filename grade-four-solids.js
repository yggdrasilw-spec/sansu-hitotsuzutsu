"use strict";

const GradeFourSolids = (() => {
  const box="tb-g4-cube-cuboid";
  const planes="tb-g4-lines-planes";
  const nets="tb-g4-net-view";
  const position="tb-g4-position-coordinate";
  const names=["前","後ろ","右","左","上","下"];
  const letters=["A","B","C","D","E","F"];
  const opposite=[1,0,3,2,5,4];
  const axis=[1,1,0,0,2,2];
  const corners=[[0,0,0],[1,0,0],[1,1,0],[0,1,0],[0,0,1],[1,0,1],[1,1,1],[0,1,1]];
  const faces=[[0,1,5,4],[3,2,6,7],[1,2,6,5],[0,3,7,4],[4,5,6,7],[0,1,2,3]];
  const netsA=[
    [[0,1],[1,1],[2,1],[3,1],[1,0],[2,2]],
    [[0,1],[1,1],[2,1],[3,1],[0,0],[1,2]],
    [[0,1],[1,1],[2,1],[3,1],[3,0],[0,2]],
    [[0,1],[1,1],[2,1],[3,1],[1,0],[1,2]],
    [[0,1],[1,1],[2,1],[3,1],[0,0],[3,2]],
  ];
  const netsB=[
    [[0,1],[1,1],[2,1],[3,1],[0,0],[3,0]],
    [[0,1],[1,1],[2,1],[3,1],[1,0],[3,0]],
    [[0,1],[1,1],[2,1],[3,1],[0,0],[2,0]],
    [[0,1],[1,1],[2,1],[3,1],[0,2],[3,2]],
    [[0,1],[1,1],[2,1],[3,1],[0,2],[2,2]],
  ];
  const neg=v=>v.map(n=>-n);
  const equals=(a,b)=>a.every((v,i)=>v===b[i]);
  const normal=[[0,-1,0],[0,1,0],[1,0,0],[-1,0,0],[0,0,1],[0,0,-1]];
  function fold(cells) {
    const rotations=[
      ([u,v,n])=>[neg(n),v,u],([u,v,n])=>[n,v,neg(u)],
      ([u,v,n])=>[u,neg(n),v],([u,v,n])=>[u,n,neg(v)],
    ];
    const dirs=[[1,0],[-1,0],[0,1],[0,-1]];
    const orientation=[[[1,0,0],[0,-1,0],[0,0,1]]];
    const queue=[0];
    for (let j=0;j<queue.length;j++) {
      const i=queue[j];
      const [x,y]=cells[i];
      for (const [direction,[dx,dy]] of dirs.entries()) {
        const k=cells.findIndex(([cx,cy])=>cx===x+dx&&cy===y+dy);
        if(k<0) continue;
        const next=rotations[direction](orientation[i]);
        if (orientation[k]) {
          if(!next.every((v,t)=>equals(v,orientation[k][t]))) return null;
        } else {
          orientation[k]=next;
          queue.push(k);
        }
      }
    }
    if(queue.length!==6) return null;
    return orientation.map(([, ,n])=>normal.findIndex(v=>equals(v,n)));
  }

  const choice=(prompt,options,answer,clue,why)=>({prompt,options,answer,clue,why});
  const edit=(prompt,answer,clue,why)=>({prompt,answer,clue,why});
  const task=(model,steps)=>({model,steps});
  const pick=(indices,value)=>indices.map(i=>value[i]);
  const dims=n=>[2+n%4,2+Math.floor(n/4),3+n%5];

  function classifyTask(n) {
    const cube=n%2===0;
    const side=3+Math.floor(n/2);
    const sizes=cube ? [side,side,side] : [side,side+2,Math.max(2,side-1)];
    return task({kind:"box",n,focus:"shape",sizes},[
      choice("この 箱は、12本の 辺が すべて 同じ 長さですか？",["同じ","ちがう"],Number(!cube),
        "横・奥・高さの 3つの 長さを くらべよう。",
        cube ? "3つの 長さが 同じなので、どの 辺も 同じ 長さです。" : "3つの 長さを くらべると、ちがう 長さが あります。"),
      choice("この 箱の 形を えらぼう。",["立方体","立方体では ない 直方体"],Number(!cube),
        "すべての 面が 正方形なら、立方体です。",
        cube ? "6つの 面が すべて 正方形なので、立方体です。" : "長方形の 面が あるので、この 箱は 立方体では ない 直方体です。"),
    ]);
  }

  function facesTask(n) {
    const start=n%6;
    const shown=(start+2)%6;
    return task({kind:"box",n,face:start,focus:"face"},[
      choice("太い ふちで かこんだ 部分の 名前は？",["面","辺","頂点"],0,
        "指を 中に おける 平らな ところを 見よう。","平らな ところを 面と いいます。"),
      choice("「"+names[shown]+"」の 面を えらんで、箱を 回そう。",names,shown,
        "箱を 回すと、初めは 見えなかった 面も 見えるよ。","はじめに 見えない 面も、箱の 面です。"),
    ]);
  }

  function countTask(n) {
    const targets=["面","辺","頂点"];
    const counts=[6,12,8];
    const i=n%3;
    return task({kind:"box",n,focus:["face","edge","corner"][i]},[
      edit("この 箱の "+targets[i]+"は ぜんぶで いくつ？",counts[i],
        "見えていない ところも 箱を 回して たしかめよう。",
        ["面は、向かい合う 2枚ずつが 3組。2×3＝6。",
          "同じ 方向の 辺は 4本ずつ。方向は 3つ。4×3＝12。",
          "上に 4つ、下に 4つ。4＋4＝8。"][i]),
    ]);
  }

  function oppositeTask(n) {
    const face=n%6;
    return task({kind:"box",n,face,focus:"face"},[
      choice(names[face]+"の 面と 向かい合う 面は？",names,opposite[face],
        "となりの 面とは 辺を 分け合うよ。向かいの 面は どこ？",
        names[face]+"と "+names[opposite[face]]+"は、向かい合っていて 平行です。"),
    ]);
  }

  function edgesTask(n) {
    const face=n%6;
    const run=[0,1,2][Math.floor(n/2)%3];
    const relation=["面と 平行","面に 垂直","面の 上を 通る"];
    // The given edge runs along one axis. If on the face, the face contains it.
    const expected=axis[face]===run ? 1 : n%2 ? 2 : 0;
    return task({kind:"box",n,face,focus:"relation",run,onFace:expected===2},[
      choice("点線の 辺と、太い ふちの 面の 関係は？",relation,expected,
        "辺の 向きが 面に まっすぐ 入るか、面に そって 進むかを 見よう。",
        ["点線の 辺は、面に そって 進み、面とは 交わりません。",
          "点線の 辺の 向きは、面に まっすぐ 入る 向きです。",
          "点線の 辺の 両はしは、太い ふちの 面の 上に あります。"][expected]),
    ]);
  }

  function netTask(n,kind) {
    const good=kind!=="fold" || n%2===0;
    const raw=(good ? netsA : netsB)[Math.floor(n/2)%5];
    const cells=raw.map(([x,y])=>n%2 ? [3-x,y] : [x,y]);
    const folded=fold(cells);
    const first=n%6;
    if(kind==="fold") return task({kind:"net",n,cells,folded,first},[
      choice("6枚を 折ると、重ならずに 立方体に なりますか？",["なる","面が 重なる"],Number(!good),
        "中央の 帯を 横の 4面に すると、ふたと 底は どこに 来る？",
        good ? "残りの 2枚が、ふたと 底に 一枚ずつ 来ます。" :
          "同じ 向きに 2枚 来るので、面が 重なります。"),
    ]);
    const target=folded.indexOf(opposite[folded[first]]);
    return task({kind:"net",n,cells,folded,first},[
      choice("折ると、"+letters[first]+"の 面と 向かい合う 面は？",letters,target,
        "紙で はなれているか より、折った 後の 面の 向きを 見よう。",
        "折ると、"+letters[first]+"と "+letters[target]+"は 反対の 向きに なります。"),
    ]);
  }

  const columns=["ア","イ","ウ","エ"];
  const gridNames=["上","中","下"].flatMap(row=>columns.map(col=>row+"の "+col));
  function buildNet(n,solo=false){
    const configurations=solo?[[2,0],[1,3],[3,2],[0,2],[1,1],[0,3],[3,0],[2,1]]:
      [[1,2],[0,1],[3,3],[2,3],[2,2],[3,1],[1,0],[0,0]];
    const [top,bottom]=configurations[n%configurations.length];
    const cells=[[0,1],[1,1],[2,1],[3,1],[top,0],[bottom,2]];
    const labels=["横の 面1","横の 面2","横の 面3","横の 面4","ふた","底"];
    const steps=cells.map(([x,y],i)=>({
      ...choice(i<4 ? labels[i]+"を、中の "+columns[x]+"に 置こう。" :
        labels[i]+"は 中の "+columns[x]+"の すぐ "+(y===0?"上":"下")+"。どこに 置く？",
        gridNames,y*4+x,"いま 置く 面が、どの 行と 列に あるか を 見よう。",
        gridNames[y*4+x]+"に "+labels[i]+"を 置きました。"),
      kind:"net-cell",cell:[x,y],
    }));
    return task({kind:"net-build",cells,labels,n},steps);
  }

  function buildSketch(n,solo=false){
    const side=solo?72+n*3:58+n*2, height=solo?47+n*3:60+n*2;
    const dx=solo?26+n:37+n, dy=solo?16+n:24+n;
    const left=40,top=43;
    const front=[[left,top],[left+side,top],[left+side,top+height],[left,top+height]];
    const points=[...front,[left+dx,top-dy],[left+side+dx,top-dy],[left+side+dx,top+height-dy],[left+dx,top+height-dy]];
    const labels=["A","B","C","D","E","F","G","H"];
    const edges=[[0,1,"前の 上の 辺"],[1,2,"前の 右の 辺"],[2,3,"前の 下の 辺"],[3,0,"前の 左の 辺"],
      [0,4,"左の 上から 奥へ 向かう 辺"],[1,5,"右の 上から 奥へ 向かう 辺"],[2,6,"右の 下から 奥へ 向かう 辺"],
      [4,5,"奥の 上の 辺"],[5,6,"奥の 右の 辺"],
      [3,7,"点線で かく 左の 下から 奥へ 向かう 辺",true],[7,6,"点線で かく 奥の 下の 辺",true],
      [4,7,"点線で かく 奥の 左の 辺",true]];
    const steps=edges.map(([a,b,label,dashed=false])=>({
      ...choice(label+"。"+labels[a]+"と どの 点を むすぶ？",labels,b,
        "はじめの 点と、辺が 進む 向きを 見よう。",labels[a]+"と "+labels[b]+"を むすびました。"),
      kind:"sketch-edge",edge:[a,b],dashed,
    }));
    return task({kind:"box-sketch",points,labels,n},steps);
  }

  function drawing(n,solo=false) {
    return n%2===0?buildSketch(n,solo):buildNet(n,solo);
  }

  function positionTask(n) {
    const [x,y,z]=dims(n);
    const index=(n+1)%3;
    const amounts=[x,y,z];
    const labels=["横（右）","たて（奥）","高さ（上）"];
    const order=[index,(index+1)%3,(index+2)%3];
    const distances=order.map(axis=>({
      ...edit("原点から 印まで、"+labels[axis]+"に いくつ 進む？",amounts[axis],
        "その 向きに 進む 線と、軸の 目盛りの 間を くらべよう。",
        labels[axis]+"に "+amounts[axis]+" 進みます。"),
      axis,
    }));
    const otherHeight=z===7?z-1:z+1;
    const correct=n%2;
    const heights=correct?[otherHeight,z]:[z,otherHeight];
    return task({kind:"position",n,amounts,index},[
      ...distances,
      choice("横が "+x+"、たてが "+y+" です。印の 点は どちら？",
        heights.map(value=>"高さが "+value+"の 点"),correct,
        "横と たてが 同じでも、上へ 進んだ 数が ちがうと、点の 位置は ちがうよ。",
        "横 "+x+"、たて "+y+"、高さ "+z+"。三つの 数で 点の 位置が 決まります。"),
    ]);
  }

  const stage=(title,topics,build,solo=false)=>({title,topics,build,solo});
  const stages=[
    stage("箱を 回して 面を さがす",[box],facesTask),
    stage("直方体と 立方体の 長さを くらべる",[box],classifyTask),
    stage("見えない ところも 面・辺・頂点を 数える",[box],countTask),
    stage("向かい合う 面を 見つける",[planes],oppositeTask),
    stage("辺と 面の 垂直・平行を たしかめる",[planes],edgesTask),
    stage("6枚を 折って 立方体に なるか しらべる",[nets],n=>netTask(n,"fold")),
    stage("展開図と 箱で 同じ 面を たどる",[nets,planes],n=>netTask(n,"opposite")),
    stage("横・たて・高さで 点の 位置を 表す",[position],positionTask),
    stage("自分で 箱と 展開図を たしかめる",[box,nets,position],
      n=>n%3===0 ? countTask(n+11) : n%3===1 ? netTask(n+11,"fold") : positionTask(n+11),true),
    stage("面を 置き、点を 結んで 箱の 図を かく",[box,nets],drawing),
    stage("別の 箱の 展開図や 見取図を かく",[box,nets],n=>drawing(n,true),true),
  ];

  return {title:"直方体や立方体",stages,fold,faces,corners,names,dims,letters,axis,opposite};
})();
if (typeof module === "object") module.exports = GradeFourSolids;
