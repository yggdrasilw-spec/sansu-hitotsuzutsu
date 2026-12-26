"use strict";
const RecordContextData=(()=>{
  const topics=["tb-d3-classify-table","tb-d3-bar-read"];
  const fields=[
    ["いつ",["登校前","昼","放課後"]],
    ["どこ",["東","西","中庭"]],
    ["何を",["葉","石","実"]],
  ];
  function item(id,title,labels,raw,axis,pair,chartIndex,tick=1,otherAxis=false) {
    return {id,title,fields:labels??fields,records:raw.split(" ").map(code=>[...code].map(Number)),axis,pair,chartIndex,tick,otherAxis};
  }
  const stages=[
    {title:"記録を 一つずつ 分けて 表にする",trial:true,topics:[topics[0]],rows:[
      item("yard-first","校庭の 観察記録",null,"001 012 100 111 202 221",1,[0,2],0),
      item("yard-second","学校の 落とし物の 記録",[
        ["いつ",["朝","昼","放課後"]],["どこ",["入口","廊下","校庭"]],["何を",["文具","服","かさ"]],
      ],"000 002 121 102 201 010",0,[0,1],1),
    ]},
    {title:"調べたいことに 合う 表と 棒グラフを 使う",topics,rows:[
      item("museum-guide","展示を 見た 記録",[
        ["いつ",["朝","昼","夕方"]],["どこ",["入口","2階","広場"]],["何を",["絵","写真","工作"]],
      ],"001 011 101 121 112 201 212 020",1,[0,1],1,1,true),
      item("garden-guide","花だんの 作業記録",[
        ["いつ",["月曜","水曜","金曜"]],["どこ",["東","西","中庭"]],["何を",["水やり","植えかえ","そうじ"]],
      ],"000 011 102 111 122 202 211 221",0,[1,2],0,2),
    ]},
    {title:"別の 記録から 自分で 根拠を たしかめる",solo:true,topics,rows:[
      item("books-solo","本を 返した 記録",[
        ["いつ",["朝","昼","放課後"]],["どこ",["入口","階段","図書室"]],["何を",["物語","詩","図鑑"]],
      ],"001 022 101 102 120 200 202 221",1,[0,1],0,2),
      item("weather-solo","天気を 観察した 記録",[
        ["いつ",["月曜","火曜","木曜"]],["どこ",["校庭","屋上","中庭"]],["何を",["雲","風","気温"]],
      ],"002 022 100 112 121 212 221",0,[0,2],1,1,true),
      item("play-solo","休み時間の 遊びの 記録",[
        ["いつ",["朝","中休み","昼休み"]],["どこ",["校庭","体育館","広場"]],["何を",["走る","なわ","ボール"]],
      ],"011 022 101 122 201 211 220",1,[0,1],1,2),
      item("lunch-solo","給食の お手伝い記録",[
        ["いつ",["月曜","水曜","金曜"]],["どこ",["教室","廊下","給食室"]],["何を",["配る","集める","はこぶ"]],
      ],"000 021 102 111 200 210 222 121",0,[0,1],0,1,true),
    ]},
  ];
  function counts(q,axis) {
    return [0,1,2].map(group=>q.records.filter(record=>record[axis]===group).length);
  }
  function graphs(q) {
    const right={labels:q.fields[q.axis][1],values:counts(q,q.axis)};
    const wrongAxis=1-q.axis;
    const shifted=[...right.values];
    const from=shifted.findIndex(n=>n>0);
    shifted[from]--;shifted[(from+1)%3]++;
    const wrong=q.otherAxis?{labels:q.fields[wrongAxis][1],values:counts(q,wrongAxis)}:{labels:right.labels,values:shifted};
    return q.chartIndex===0?[right,wrong]:[wrong,right];
  }
  function read(q) {
    const tally=counts(q,q.axis);
    const [a,b]=q.pair.map(i=>tally[i]);
    const relation=a===b?"same":a>b?"first":"second";
    return {tally,a,b,relation,gap:Math.abs(a-b)};
  }
  function decode(value) {
    const text=value.normalize("NFKC").trim();
    return text===""?{code:"blank"}:/^\d{1,2}$/.test(text)?{value:Number(text)}:{code:"format"};
  }
  function assess(q,phase,s) {
    switch(phase){
    case "criterion":
      return s.axis===null?"choose":s.axis!==q.axis?"criterion":"";
    case "sort":
      if(s.placed.includes(null))return "unplaced";
      return q.records.every((card,i)=>card[q.axis]===s.placed[i])?"":"classification";
    case "table": {
      const {tally}=read(q);
      for(const [i,raw] of s.counts.entries()){
        const input=decode(raw);
        if(input.code)return input.code;
        if(input.value!==tally[i])return tally[i]===0?"zero":"count";
      }
      return "";
    }
    case "graph":
      return s.chart===null?"choose":s.chart!==q.chartIndex?(q.otherAxis?"chart-axis":"chart-values"):"";
    case "read": {
      const {a,b,relation,gap}=read(q);
      const [first,second,amount]=s.answers.map(decode);
      if(first.code||second.code||amount.code)return first.code||second.code||amount.code;
      if(first.value!==a||second.value!==b)return "evidence";
      if(s.relation===null)return "choose";
      if(s.relation!==relation)return "relation";
      return amount.value===gap?"":"difference";
    }
    default:
      throw new Error("Unknown records phase");
    }
  }
  return {title:"記録を 分けて、表と 棒で くらべる",topics,stages,counts,graphs,read,assess};
})();
if(typeof module==="object")module.exports=RecordContextData;
