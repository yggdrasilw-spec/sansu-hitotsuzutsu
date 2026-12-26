"use strict";
const CaseRepairData=(()=>{
  function key(pair,ordered) {
    const [first,second]=pair;
    return ordered||first<second?first+":"+second:second+":"+first;
  }
  function possibilities(size,ordered) {
    const options=Array.from({length:size},(_,i)=>i);
    return options.flatMap(a=>options.filter(b=>ordered?a!==b:a<b).map(b=>[a,b]));
  }
  function task(id,labels,ordered,context,missing,extra=[]) {
    const all=possibilities(labels.length,ordered);
    const rows=all.filter(pair=>!missing.some(gone=>key(pair,ordered)===key(gone,ordered)));
    rows.splice(1,0,...extra);
    return {id,labels,ordered,context,rows};
  }
  function analyze(q,rows) {
    const needed=new Set(possibilities(q.labels.length,q.ordered).map(pair=>key(pair,q.ordered)));
    const seen=new Set();
    const invalid=[],duplicate=[];
    rows.forEach((pair,i)=>{
      const label=key(pair,q.ordered);
      if(!needed.has(label))invalid.push(i);
      else if(seen.has(label))duplicate.push(i);
      else seen.add(label);
    });
    return {invalid,duplicate,missing:[...needed].filter(label=>!seen.has(label))};
  }
  const stages=[
    {title:"記録の 重なりや ぬけを 一つずつ直す",rows:[
      task("case-team-practice",["青","緑","黄"],false,"色の札を 2枚えらんで 一組にする。",[[1,2]],[[1,0]]),
      task("case-order-practice",["東","西","南"],true,"2人が 一番・二番に 並ぶ。",[[2,0]],[[1,1]]),
    ]},
    {title:"別の記録を 自分で 直す",independent:true,rows:[
      task("case-flower-solo",["梅","桃","桜"],false,"花の絵を 2まいえらんで 一組にする。",[[0,2]],[[2,1]]),
      task("case-line-solo",["はる","ゆう","りく"],true,"3人から 2人をえらんで、一番と二番を決める。",[[2,1]],[[0,1]]),
      task("case-fruit-solo",["なし","もも","ぶどう","みかん"],false,"果物を 2しゅるいえらんで 一組にする。",[[1,3],[2,3]],[[1,0]]),
      task("case-flag-solo",["赤","白","青"],true,"旗を 2まいえらんで 左と右に ならべる。",[],[[1,0]]),
    ]},
  ];
  return {title:"場合の数の 記録を 直す",topic:"tb-d6-cases-systematic",stages,key,possibilities,analyze};
})();
if (typeof module==="object") module.exports=CaseRepairData;
