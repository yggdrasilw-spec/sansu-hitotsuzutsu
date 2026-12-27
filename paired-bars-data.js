"use strict";
const PairedBarsData=(()=>{
  const topics=["tb-d3-bar-read","tb-d3-bar-scale"];
  function task(id,title,categories,series,tick,unit,heights,pair) {
    return {id,title,categories,series,tick,unit,heights,pair};
  }
  const stages=[
    {title:"同じ なまえの 二つの 棒を 見つける",rows:[
      task("books-try","本を 読んだ 記録",["月曜","火曜"],["1組","2組"],5,"冊",[[3,2],[2,4]],[[0,0],[0,1]]),
      task("color-try","使った 画用紙",["白","青"],["午前","午後"],10,"枚",[[2,4],[3,1]],[[1,1],[1,0]]),
    ]},
    {title:"1目盛りが 20や50の 棒を 読む",rows:[
      task("garden-guide","花だんに 来た 人",["東","西","南"],["先週","今週"],20,"人",[[1,4],[2,3],[4,2]],[[2,0],[1,0]]),
      task("supply-guide","倉庫に ある 紙",["小","中","大"],["月曜","水曜"],50,"枚",[[2,1],[3,3],[4,2]],[[1,0],[1,1]]),
    ]},
    {title:"別の 図の 棒を 選び、数を くらべる",solo:true,rows:[
      task("park-solo","公園を 通った 人",["入口","池","広場"],["朝","昼"],20,"人",[[2,4],[0,2],[3,1]],[[1,0],[1,1]]),
      task("paper-solo","回収した 紙",["東","西","南"],["春","秋"],50,"枚",[[4,3],[2,3],[1,4]],[[0,1],[1,1]]),
      task("flags-solo","作った はた",["赤","白","青"],["先週","今週"],5,"本",[[1,4],[4,2],[4,3]],[[1,0],[0,1]]),
      task("museum-solo","展示を 見た 人",["A室","B室","C室"],["月曜","火曜"],50,"人",[[2,3],[4,1],[3,2]],[[1,1],[2,1]]),
    ]},
  ];
  const equal=(a,b)=>Array.isArray(a)&&a[0]===b[0]&&a[1]===b[1];
  const description=(q,point)=>q.categories[point[0]]+"の "+q.series[point[1]];
  const values=q=>q.pair.map(([group,series])=>q.heights[group][series]*q.tick);
  const cap=q=>Math.max(4,...q.heights.flat());
  const compare=([a,b])=>a===b?"same":a>b?"first":"second";
  function number(raw,unit){
    let text=raw.normalize("NFKC").trim();
    if(text.endsWith(unit))text=text.slice(0,-unit.length).trim();
    return text===""?{code:"blank"}:/^\d{1,3}$/.test(text)?{value:Number(text)}:{code:"format"};
  }
  function assess(q,phase,s){
    if(phase==="find"){
      if(s.selected.some(point=>point===null))return "choose";
      if(!s.selected.every((point,i)=>equal(point,q.pair[i])))return "legend";
      return "";
    }
    if(phase==="scale"){
      const received=number(s.tick,q.unit);
      return received.code||(received.value===q.tick?"":"scale");
    }
    const answer=values(q);
    for(const [i,raw] of s.answers.entries()){
      const got=number(raw,q.unit);
      if(got.code)return got.code;
      const expected=i<2?answer[i]:Math.abs(answer[0]-answer[1]);
      if(got.value!==expected)return i===2?"difference":expected===0?"zero":got.value*q.tick===expected&&q.tick!==1?"tick-count":"value";
    }
    if(s.relation===null)return "choose";
    return s.relation===compare(answer)?"":"relation";
  }
  return {title:"二つの 棒グラフを 組み合わせて 読む",topics,stages,description,values,cap,compare,assess,equal};
})();
if(typeof module==="object")module.exports=PairedBarsData;
