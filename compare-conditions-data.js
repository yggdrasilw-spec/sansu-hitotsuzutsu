"use strict";
const CompareConditionsData=(()=>{
  const topics=["tb-d6-stat-choice","tb-d6-critical"];
  const conditions=[[1,1,0,0],[0,0,1,1]];
  function item(id,title,labels,unit,metric,a,b){
    return {id,title,labels,unit,metric,groups:[a,b].map((values,i)=>values.map((value,j)=>({value,condition:conditions[i][j]??0})))};
  }
  const stages=[
    {title:"記録から 同じ条件のものを えらぶ",trial:true,rows:[
      item("walk","同じ区間を 歩いた時間",["荷物なし","荷物あり"],"秒","mean",[31,35,24,26],[26,28,31,37]),
      item("roll","ボールが 転がった距離",["平らな床","ゆるい坂"],"cm","median",[82,92,54,60],[62,64,89,95]),
    ]},
    {title:"条件を そろえ、発表を 見直す",rows:[
      item("read","1回の読書で 読んだページ",["10分の回","20分の回"],"ページ","mean",[16,18,8,10],[10,12,17,19]),
      item("run","同じ距離を 走った時間",["晴れの日","雨の日"],"秒","median",[16,19,13,15],[13,15,19,21]),
    ]},
    {title:"別の記録で 根拠と 結論を たしかめる",solo:true,rows:[
      item("bottle","1回で 運んだ水の量",["小さい容器","大きい容器"],"mL","mean",[120,160,60,70],[70,80,140,150]),
      item("assembly","同じ工作を 組み立てた時間",["説明書あり","説明書なし"],"分","median",[19,22,8,11,24],[8,10,15,20,13]),
      item("throw","紙飛行機が 飛んだ距離",["無風","追い風"],"cm","mean",[126,130,90,94],[91,93,115,125]),
      item("library","1回に 棚へ戻した本の数",["休み時間","放課後"],"冊","median",[12,14,4,7],[3,4,10,11]),
    ]},
  ];
  // The authored means have two selected integers per group.
  // Store representative values in doubled units so halves compare exactly.
  function stat2(records,metric){
    const values=records.map(r=>r.value).sort((a,b)=>a-b);
    if(metric==="mean") {
      const doubled=2*values.reduce((a,b)=>a+b,0)/values.length;
      if(!Number.isInteger(doubled))throw new Error("Unsupported exact mean");
      return doubled;
    }
    const middle=Math.floor(values.length/2);
    return values.length%2?2*values[middle]:values[middle-1]+values[middle];
  }
  const initial=q=>q.groups.map(g=>stat2(g.slice(0,2),q.metric));
  const observed=q=>q.groups.map(g=>stat2(g.filter(r=>r.condition===0),q.metric));
  const compare=([a,b])=>a===b?"same":a>b?"A":"B";
  const format=value=>String(value/2);
  function number2(value,unit){
    let raw=value.normalize("NFKC").trim();
    if(raw.endsWith(unit))raw=raw.slice(0,-unit.length).trim();
    if(raw==="")return {code:"blank"};
    if(!/^\d{1,4}(?:\.\d{1,2})?$/.test(raw))return {code:"format"};
    const [whole,fraction=""]=raw.split(".");
    const hundredths=Number(whole)*100+Number(fraction.padEnd(2,"0"));
    return {value:hundredths/50};
  }
  function assess(q,phase,s){
    if(phase==="method")return s.metric===null?"choose":s.metric!==q.metric?"method":"";
    if(phase==="select"){
      if(!s.selected.every(row=>row.some(Boolean)))return "both";
      if(s.selected.some((row,i)=>row.some((on,j)=>on&&q.groups[i][j].condition!==0)))return "condition";
      return s.selected.some((row,i)=>row.some((on,j)=>!on&&q.groups[i][j].condition===0))?"omit":"";
    }
    if(phase==="calculate"){
      const answer=observed(q);
      for(const [i,raw] of s.values.entries()){
        const n=number2(raw,q.unit);
        if(n.code)return n.code;
        if(n.value!==answer[i])return "value";
      }
      return "";
    }
    const outcome=compare(observed(q));
    const expectedChange=outcome===compare(initial(q))?"keep":"revise";
    if(!s.result||!s.revision||!s.scope)return "choose";
    if(s.result!==outcome)return "relation";
    if(s.revision!==expectedChange)return "revision";
    return s.scope==="observed"?"":"scope";
  }
  return {title:"条件を そろえて 結論を 見直す",topics,stages,initial,observed,compare,format,assess};
})();
if(typeof module==="object")module.exports=CompareConditionsData;
