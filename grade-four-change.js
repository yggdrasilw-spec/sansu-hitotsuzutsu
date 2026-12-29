"use strict";

const GradeFourChange = (() => {
  const pair="tb-m-corresponding-pairs";
  const covary="tb-r4-covary";
  const feature="tb-r4-change-feature";
  const expression="tb-r4-table-expression";
  const choose=(kind,prompt,options,answer,clue,why)=>({kind,prompt,options,answer,clue,why});
  const number=(kind,prompt,answer,clue,why)=>({kind,prompt,answer,clue,why});
  const shapeNames={rect:"長方形",triangles:"三角形の 列",strip:"正方形の 一列",stairs:"正方形の 階だん"};
  const xNames={rect:"たて（マス）",triangles:"三角形（まい）",strip:"正方形（まい）",stairs:"段数（だん）"};
  const yNames={rect:"横（マス）",triangles:"外まわり（cm）",strip:"外まわり（cm）",stairs:"外まわり（cm）"};

  function polygons(type,n,total=0){
    if(type==="rect"){
      return Array.from({length:n},(_,y)=>Array.from({length:total-n},(_,x)=>[[x,y],[x+1,y],[x+1,y+1],[x,y+1]])).flat();
    }
    if(type==="triangles")return Array.from({length:n},(_,i)=>{
      const x=Math.floor(i/2);
      return i%2 ? [[x+1,0],[x,1],[x+1,1]] : [[x,0],[x+1,0],[x,1]];
    });
    if(type==="stairs"){
      return Array.from({length:n},(_,y)=>Array.from({length:y+1},(_,x)=>[[x,y],[x+1,y],[x+1,y+1],[x,y+1]])).flat();
    }
    return Array.from({length:n},(_,x)=>[[x,0],[x+1,0],[x+1,1],[x,1]]);
  }

  function edges(cells){
    const counts=new Map();
    for (const [index,cell] of cells.entries()) for(const [i,a] of cell.entries()){
      const b=cell[(i+1)%cell.length];
      const key=[a.join(","),b.join(",")].sort().join(";");
      const prior=counts.get(key);
      counts.set(key,prior?{...prior,count:prior.count+1}:{a,b,count:1,index});
    }
    return [...counts.values()];
  }

  function dimensions(type,n,total,unit){
    if(type==="rect") return total-n;
    return edges(polygons(type,n)).filter(edge=>edge.count===1).length*unit;
  }
  const context=(type,total,unit)=>type==="rect" ?
    "たてと 横を 合わせると "+total+"マスに なる 長方形です。" :
    shapeNames[type]+"を、辺を 合わせて 順に つなぎます。図形の 1辺は "+unit+" cmです。";

  function task(type,n,mode){
    const total=7+n%7+(n>=15?4:0);
    const unit=2+n%5+(n>=15?5:0);
    const start=1+n%3;
    const target=start+1;
    const y=x=>dimensions(type,x,total,unit);
    const people=type==="stairs"?"段":type==="rect"?"マス":"まい";
    const rows=[start,start+1,start+2].map(x=>({x,y:y(x)}));
    const model={kind:"change-shape",type,total,unit,start,target,xLabel:xNames[type],yLabel:yNames[type],
      story:context(type,total,unit),rows:rows.map((row,i)=>({...row,hide:mode==="build"&&i===1}))};
    const change=y(start+1)-y(start);
    const clue=type==="rect" ? "たてを 1マス のばすと、たてと 横の 合わせた 数を たもつため、横は どうなるかな？" :
      "青い 太線の 外まわりだけを 見よう。つないだ ところの 辺は、外まわりから 外れるよ。";
    const one=change<0 ? "1へる" : change+"ふえる";
    if(mode==="build"){
      return {model,steps:[
        {...number("change-move",xNames[type].split("（")[0]+"を "+target+people+"に 動かそう。",target,
          "1つずつ 動かすと 図と 表の 目印が いっしょに 動くよ。",
          target+people+"に なりました。つぎは 対応する 数を 表に 入れよう。"),range:{min:1,max:type==="rect"?total-1:6,initial:start,label:"図を 1つずつ 動かす"}},
        number("change-cell","色の ついた 行の 右の □に 入る 数は いくつ？",y(target),clue,
          target+people+"の ときは "+y(target)+(type==="rect"?"マス":" cm")+"。表の 同じ 行に 書きます。"),
        choose("change-direction","一つ ふやすと、もう一方の 量は？",["ふえる","へる","変わらない"],change<0?1:0,clue,
          "もとの 数を 一つ ふやすごとに、もう一方は "+one+"。"),
      ]};
    }
    if(mode==="difference")return {model,steps:[
      choose("change-direction","左の 量を 一つ ふやすと、もう一方の 量は？",["ふえる","へる","変わらない"],change<0?1:0,clue,
        "図を 一つ 分だけ 動かして、表の となりの 値を くらべます。"),
      number("change-delta","一つ ふやした とき、もう一方は いくつ 変わる？",Math.abs(change),
        "となり合う 2つの 値を くらべる。変わった 量を ひき算で 出そう。",Math.abs(change)+"だけ "+(change<0?"へります。":"ふえます。")),
    ]};
    const unitRate=type==="triangles"?unit:type==="strip"?2*unit:4*unit;
    const extra=type==="stairs"?0:2*unit;
    const valid=type==="rect" ? total+"−□" : "□×"+unitRate+(extra?"＋"+extra:"");
    const wrong=type==="rect" ? [total+"＋□","□×"+total] : extra ? ["□×"+unitRate,"□＋"+extra] :
      ["□＋"+unitRate,"□×"+(unitRate+2)];
    const i=n%3;
    const options=[...wrong];
    options.splice(i,0,valid);
    const future=type==="rect"?total-1:7+n%5;
    if(mode==="formula")return {model,steps:[
      choose("change-formula","左の 量を □と すると、もう一方を 出す 式は？",options,i,
        type==="rect" ? "たてと 横の 合わせた 数は いつも "+total+"。" :
          "一つ ふえる ときの 長さが 何回分か。それに、いつも 残る 外まわりの 部分が あるかも 見よう。",
        valid+"で いつでも 表せます。"),
      number("change-future",future+people+"に した とき、もう一方は いくつ？",y(future),
        "さっき えらんだ 式の □に、新しい 数を 入れよう。","□に "+future+"を 入れると "+y(future)+"です。"),
    ]};
    return {model,steps:[
      number("change-reverse",y(future)+(type==="rect"?"マス":" cm")+"に なるのは 何"+people+"の とき？",future,
        "何が 分かっているか、表の 上と 下を 確かめよう。決まりを 逆に たどって もとの 数を 出そう。",
        future+people+"に すると "+y(future)+(type==="rect"?"マス":" cm")+"に なります。"),
    ]};
  }

  const stage=(title,topics,build,solo=false)=>({title,topics,build,solo});
  const stages=[
    stage("長方形を 動かして、たてと 横を 表に する",[pair,covary],n=>task("rect",n,"build")),
    stage("長方形の 横が どのように へるか",[covary,feature,"tb-m-covariation"],n=>task("rect",n,"difference")),
    stage("三角形を つないで、外まわりを 表に する",[pair,covary],n=>task("triangles",n,"build")),
    stage("正方形を つなぐ とき、外の 辺と 内の 辺を 分ける",[covary,feature],n=>task("strip",n,"build")),
    stage("階だんを 1だん ふやした ときの 長さ",[covary,feature],n=>task("stairs",n,"difference")),
    stage("三角形の まい数と 外まわりを 式に する",[expression,feature],n=>task("triangles",n,"formula")),
    stage("正方形の 一列の きまりを 式に する",[expression],n=>task("strip",n,"formula")),
    stage("階だんの 外まわりの きまりを 式に する",[expression],n=>task("stairs",n,"formula")),
    stage("長方形の たてと 横を 式で つなぐ",[expression],n=>task("rect",n,"formula")),
    stage("外まわりの 長さから 段数を もとめる",[expression],n=>task("stairs",n,"reverse")),
    stage("別の 図や 表の 変わり方を 自分で しらべる",[covary,expression],
      n=>task(["rect","strip","triangles"][n%3],n+15,n%3===1?"reverse":"formula"),true),
  ];

  return {title:"変わり方調べ",stages,polygons,edges,dimensions};
})();
if(typeof module==="object") module.exports=GradeFourChange;
