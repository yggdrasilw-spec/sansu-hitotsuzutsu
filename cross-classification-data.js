"use strict";
const CrossClassificationData=(()=>{
  const topics=["tb-d4-two-criteria"];
  const scenes=[
    {context:"図書室でかりた本",fields:[
      ["時間",["朝","昼"]],["本",["物語","図鑑"]],["学年",["3年","4年"]],
    ]},
    {context:"体育で使った道具",fields:[
      ["場所",["校庭","体育館"]],["道具",["ボール","なわ"]],["日",["月","火"]],
    ]},
    {context:"花だんの観察カード",fields:[
      ["場所",["東","西"]],["葉",["葉あり","葉なし"]],["花",["花あり","花なし"]],
    ]},
    {context:"校内で見つけた落とし物",fields:[
      ["場所",["廊下","校庭"]],["物",["文具","衣類"]],["日",["水","木"]],
    ]},
    {context:"校外学習の記録",fields:[
      ["班",["A班","B班"]],["乗り物",["バス","電車"]],["時刻",["朝","昼"]],
    ]},
    {context:"図工の材料カード",fields:[
      ["材料",["紙","布"]],["色",["赤","青"]],["作品",["絵","かざり"]],
    ]},
    {context:"朝の水やりの記録",fields:[
      ["日",["月","火"]],["場所",["東","西"]],["当番",["A班","B班"]],
    ]},
  ];
  function item(id,scene,raw,axes,targets) {
    const records=raw.split(" ").map(cell=>[...cell].map(Number));
    return {id,...scenes[scene],records,axes,targets};
  }
  const stages=[
    {title:"札を 行と 列が 重なる ところに おく",trial:true,rows:[
      item("library-trial",0,"000 010 101 110",[0,1],[0,0]),
      item("gym-trial",1,"000 010 011 100 110",[0,1],[1,1]),
    ]},
    {title:"調べたいことに 合う 表を 作る",rows:[
      item("garden-guided",2,"000 001 011 100 101 111",[0,2],[1,1]),
      item("lost-guided",3,"000 010 100 101 110 111 000",[2,1],[0,0]),
    ]},
    {title:"別の 資料を 表に 整理して 答える",independent:true,rows:[
      item("trip-solo",4,"000 001 100 110 001 101",[0,1],[0,1]),
      item("art-solo",5,"000 011 011 100 110 111 111",[0,2],[1,1]),
      item("water-solo",6,"001 011 100 100 110 111",[1,2],[0,1]),
      item("library-solo",0,"001 001 011 111 110 101 100 000",[0,2],[1,0]),
    ]},
  ];
  const fieldKinds=["二つを 組み合わせた 表","一つの 手がかりだけの 棒グラフ","時刻ごとの 折れ線グラフ"];
  const cell=(record,axes)=>2*record[axes[0]]+record[axes[1]];
  function matrix(q,axes) {
    const bins=[0,0,0,0];
    for(const record of q.records)bins[cell(record,axes)]++;
    return bins;
  }
  function measures(q) {
    const [a,b]=q.axes, [x,y]=q.targets;
    const total=q.records.filter(record=>record[a]===x).length;
    const combined=q.records.filter(record=>record[a]===x&&record[b]===y).length;
    return [combined,total];
  }
  function decode(text) {
    const value=text.normalize("NFKC").trim();
    if(value==="")return {code:"blank"};
    if(!/^\d{1,2}$/.test(value))return {code:"format"};
    return {value:Number(value)};
  }
  function assess(q,phase,state) {
    switch(phase) {
    case "plan":
      if(state.chosen.length!==2)return "two";
      return q.axes.every(axis=>state.chosen.includes(axis))?"":"criteria";
    case "kind":
      return state.kind===0?"":state.kind===null?"choose":"kind";
    case "sort":
      if(state.placed.some(position=>position===null))return "unplaced";
      return q.records.every((record,n)=>state.placed[n]===cell(record,state.chosen))?"":"intersection";
    case "table": {
      const answers=matrix(q,state.chosen);
      for(const [i,text] of state.counts.entries()) {
        const parsed=decode(text);
        if(parsed.code)return parsed.code;
        if(parsed.value!==answers[i])return answers[i]===0?"zero":"count";
      }
      return "";
    }
    case "read": {
      const [combined,total]=measures(q);
      const [one,two]=state.answers.map(decode);
      if(one.code||two.code)return one.code||two.code;
      if(one.value!==combined)return total!==combined&&one.value===total?"marginal":"read-cell";
      if(two.value!==total)return "read-total";
      return "";
    }
    default:
      throw new Error("Unknown cross-classification phase");
    }
  }
  return {title:"二つの 観点で 表を 作る",topics,stages,fieldKinds,cell,matrix,measures,assess};
})();
if(typeof module==="object")module.exports=CrossClassificationData;
