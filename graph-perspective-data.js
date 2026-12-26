"use strict";
const GraphPerspectiveData=(()=>{
  const graph=typeof GraphData==="object"?GraphData:require("./graph-data");
  const axes=["色","形"];
  const colors=["赤","青","黄"];
  const shapes=["丸","三角","四角"];
  const marks=["●","▲","■"];
  const cardLabels=[colors,shapes];
  const goals=[
    ["色の はこに しまうよ。いちばん 多く 入る はこは？","形ごとの たなの うち、いちばん たくさん 置くのは？"],
    ["同じ 色を 一つの ふくろに 入れるよ。いちばん 多く 入る ふくろは？","同じ 形は 同じ はこへ。いちばん 多く 入る はこは？"],
    ["かざりを 色ごとの ひもに つるすよ。いちばん たくさん つるす ひもは？","同じ 形の かざりを ならべるよ。いちばん 多く ならぶ 形は？"],
    ["同じ 色だけを 同じ さらに 置くよ。いちばん 多く のる さらは？","形ごとに 引き出しに 入れるよ。いちばん 多く 入る 引き出しは？"],
    ["同じ 色を まとめて 展示するよ。いちばん 多い 色は？","形ごとに ケースに 入れるよ。いちばん 多く 入る ケースは？"],
    ["色が 同じ 札を 同じ 板に はるよ。いちばん 多く はる 板は？","形が 同じ 札を つないで ならべるよ。いちばん 長く ならぶ 形は？"],
  ];
  function dataset(id,context,source,order,story) {
    const cards=source.split(" ").map(pair=>[Number(pair[0]),Number(pair[1])]);
    return {id,context,cards,goals:order.map(axis=>({axis,prompt:goals[story][axis]}))};
  }
  const stages=[
    {title:"調べたいことに 合う 分け方を えらぶ",rows:[
      dataset("sort-box","教室の 札","00 10 01 20 02",[0],0),
      dataset("sort-shelf","かざりの 札","11 20 21 02 01 10",[1],1),
    ]},
    {title:"同じ 札を べつの 分け方で 整理する",rows:[
      dataset("regroup-display","展示に 使う 札","00 10 01 11 02 12 21",[0,1],2),
    ]},
    {title:"べつの 札で 分け方と 根拠を たしかめる",independent:true,rows:[
      dataset("new-plate","手作りの 札","02 12 01 20 22 12",[1,0],3),
      dataset("new-case","見つけた 札","21 11 01 02 12 21 10",[0,1],4),
      dataset("new-board","あそびに 使う 札","01 11 02 12 12 11 01 02",[1,0],5),
    ]},
  ];
  function problem(q,axis) {
    const pictures=q.cards.map(card=>card[axis]);
    const counts=[0,0,0];
    for(const value of pictures)counts[value]++;
    return {names:cardLabels[axis],pictures,counts,order:[0,1,2]};
  }
  function evidence(q,axis,choices,amount) {
    const {counts}=problem(q,axis);
    const max=Math.max(...counts);
    const expected=counts.flatMap((n,i)=>n===max?[i]:[]);
    const actual=[...choices].sort((a,b)=>a-b);
    if(!actual.length||!amount.trim())return {code:"absent"};
    if(actual.length!==expected.length||actual.some((n,i)=>n!==expected[i])){
      return {code:expected.length>1&&actual.every(n=>expected.includes(n))?"tie":"conclusion"};
    }
    return {code:amount.normalize("NFKC").trim()===String(max)?"ok":"evidence"};
  }
  function verdict(q,phase,attempt,goal) {
    if(phase==="axis")return {code:attempt.axis===goal.axis?"ok":attempt.axis===null?"absent":"criterion"};
    if(phase==="claim")return evidence(q,goal.axis,attempt.choices,attempt.amount);
    if(phase==="table"){
      const numbers=attempt.numbers.map(n=>n.normalize("NFKC").trim());
      const bad=numbers.findIndex(n=>n!==""&&!/^[0-9]$/.test(n));
      if(bad>=0)return {code:"format",target:bad};
      return graph.verdict(problem(q,goal.axis),phase,{...attempt,numbers});
    }
    return graph.verdict(problem(q,goal.axis),phase,attempt);
  }
  return {title:"分け方を えらんで 表と 図にする",topic:"tb-d2-table-graph",axes,colors,shapes,marks,stages,
    problem,verdict,evidence,emptyColumn:()=>graph.graphColumn(0)};
})();
if(typeof module==="object")module.exports=GraphPerspectiveData;
