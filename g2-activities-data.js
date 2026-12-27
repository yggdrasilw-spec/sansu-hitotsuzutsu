"use strict";

const G2ActivitiesData = (() => {
  const units = {
    "g2-equal-jumps": {
      title:"同じ はばで くりかえし 進む", topics:["tb-m-iteration"], operation:"jumps",
      stages:[{title:"同じ はばで くりかえし 進む",rows:[{start:1,size:2,count:3},{start:2,size:3,count:3},{start:3,size:2,count:4}]}],
    },
    "g2-add-estimate": {
      title:"たし算の こたえの 見当", topics:["tb-n2-add-estimate"], operation:"estimate",
      stages:[{title:"たし算の こたえの 見当",rows:[{addends:[23,14]},{addends:[32,26]},{addends:[47,38]}]}],
    },
    "g2-factor-pairs": {
      title:"同じ 数を ちがう かけ算で",
      topics:["tb-r2-product-view","tb-o2-mul-expression","tb-m-equalgroups"],
      stages:[
        {title:"同じ 数に なる まとまりを 作る",rows:[{total:12}]},
        {title:"ちがう かけ算を 自分で 二つ 作る",solo:true,rows:[{total:18},{total:24}]},
      ],
    },
    "g2-tiling": {
      title:"正方形と 長方形を しきつめる",
      topics:["tb-g2-rect-square-righttri"],
      stages:[
        {title:"正方形を すき間なく 置く",rows:[{width:4,height:2,square:true,seeded:true}]},
        {title:"長方形を 回して しきつめる",rows:[{width:4,height:3}]},
        {title:"別の わくを 自分で うめる",solo:true,rows:[{width:5,height:2}]},
      ],
    },
  };

  function cells(q,piece) {
    const [x,y,turned]=piece;
    const w=q.square||!turned?2:1, h=q.square||turned?2:1;
    return Array.from({length:h},(_,row)=>Array.from({length:w},(_,col)=>[x+col,y+row])).flat();
  }

  function issue(q,placed,piece) {
    const footprint=cells(q,piece);
    if(footprint.some(([x,y])=>x<0||y<0||x>=q.width||y>=q.height))return "outside";
    const taken=new Set(placed.flatMap(p=>cells(q,p).map(c=>c.join(","))));
    return footprint.some(c=>taken.has(c.join(",")))?"overlap":"";
  }

  function firstEmpty(q,placed) {
    const taken=new Set(placed.flatMap(p=>cells(q,p).map(c=>c.join(","))));
    for(let y=0;y<q.height;y++) for(let x=0;x<q.width;x++) if(!taken.has(x+","+y))return [x,y];
    return null;
  }

  const equivalent=([a,b],[c,d])=>a===c&&b===d||a===d&&b===c;
  function factorIssue(q,answers,pair) {
    if(pair.length!==2)return "two";
    if(pair.some(n=>!Number.isInteger(n)||n<1||n>9)||pair[0]*pair[1]!==q.total)return "product";
    return answers.some(saved=>equivalent(saved,pair))?"reverse":"";
  }

  const nearbyTens=n=>[Math.floor(n/10)*10,Math.ceil(n/10)*10];
  const nearestTen=n=>Math.round(n/10)*10;
  const jumpEnd=(q,steps)=>q.start+q.size*steps;
  return {units,cells,issue,firstEmpty,factorIssue,nearbyTens,nearestTen,jumpEnd};
})();
if(typeof module==="object")module.exports=G2ActivitiesData;
