"use strict";

const GradeThreeOperations=(()=>{
  const answer=(kind,prompt,value,clue,why)=>({kind,prompt,answer:value,clue,why});
  function choose(kind,prompt,options,value,seed,clue,why){
    const offset=seed%options.length;
    const ordered=options.slice(offset).concat(options.slice(0,offset));
    return {...answer(kind,prompt,ordered.indexOf(value),clue,why),options:ordered};
  }
  const sign=delta=>delta>0?"＋":"−";
  const signed=delta=>sign(delta)+" "+Math.abs(delta);
  const kinds=["シール","カード","ビーズ","おはじき"];

  function undo(seed){
    const start=22+seed*3;
    const change=3+seed%4;
    const second=change+1+Math.floor(seed/2)%4;
    const deltas=seed%2 ? [-change,second] : [change,-second];
    const middle=start+deltas[0], end=middle+deltas[1];
    const model={kind:"g3-ops-undo",deltas,end,item:kinds[seed%4]};
    const steps=[
      choose("undo-order","さいごから もどします。先に もどすのは どちら？",
        ["はじめの 矢印","あとの 矢印"],"あとの 矢印",seed,
        "右はしが さいごの 数。そこに つながる 矢印を 見よう。","右はしに つながる あとの 矢印から もどします。"),
    ];
    for(const i of [1,0]){
      const delta=deltas[i], current=i?end:middle, previous=i?middle:start, label=i?"あとの":"はじめの";
      steps.push(
        choose("undo-sign-"+i,label+" 変化を もどす 式は どれ？",
          [current+" "+signed(delta),current+" "+signed(-delta)],current+" "+signed(-delta),seed+i,
          "ふえた分は ひき、へった分は たすと もどせます。",
          current+" "+signed(-delta)+"で、ひとつ 前に もどします。"),
        answer("undo-value-"+i,i?"ひとつ 前は 何こ？":"はじめは 何こ？",previous,
          "反対の 計算を して、その 矢印の 前の 数を もとめよう。",
          current+" "+signed(-delta)+" ＝ "+previous+"こ。")
      );
    }
    return {model,steps};
  }

  function expression(seed){
    const start=12+seed*2, amount=3+(seed*3)%7;
    const delta=seed%2?-amount:amount;
    const end=start+delta;
    const model={kind:"g3-ops-expr",start,delta,end,item:kinds[seed%4]};
    return {model,steps:[
      choose("expr-sign","矢印の 向きに 合う しるしを 式に 入れよう。",["＋","−"],sign(delta),Math.floor(seed/2),
        "右へ 進むと ふえる、左へ 進むと へる。はじめは 丸です。","この 矢印は "+sign(delta)+" で 表します。"),
      answer("expr-gap","矢印が 動いた 分だけ、式に 入れよう。何こ？",amount,
        "丸から 三角までの 目盛りの 間を、一つずつ 数えよう。","矢印は "+amount+"こ分です。"),
      answer("expr-result","作った 式で、あとの 数を もとめよう。何こ？",end,
        "はじめの 数を、式で えらんだ 向きへ 動かそう。",start+" "+signed(delta)+" ＝ "+end+"こ。"),
    ]};
  }

  const units=[["cm","mm",10],["m","cm",100],["m","mm",1000]];
  function metric(seed){
    const order=units.map((_,i)=>units[(i+seed)%units.length]);
    const tasks=order.map(([large,small,factor],i)=>{
      const reverse=(seed+i)%2===1, count=2+seed+i*2;
      return {from:reverse?small:large,to:reverse?large:small,factor,reverse,
        given:reverse?count*factor:count,result:reverse?count:count*factor};
    });
    const methods=[10,100,1000].flatMap(factor=>["× "+factor,"÷ "+factor]);
    const steps=tasks.flatMap((task,i)=>{
      const {from,to,given,result,factor,reverse}=task;
      const method=(reverse?"÷ ":"× ")+factor;
      return [
        choose("metric-method-"+i,given+" "+from+"を "+to+"に 直す 計算は？",methods,method,seed+i,
          "単位の 組を 見よう。小さい 単位に 直すと 数は ふえ、大きい 単位に 直すと 数は へります。",
          from+"から "+to+"へは "+method+"です。"),
        answer("metric-result-"+i,given+" "+from+"は 何 "+to+"？",result,
          "えらんだ 計算を して、直した 後の 数を 書こう。",
          given+" "+method+" ＝ "+result+" "+to+"。"),
      ];
    });
    return {model:{kind:"g3-ops-metric",tasks},steps};
  }

  function estimate(seed){
    const lower=10*(2+seed%6), upper=lower+10;
    const value=lower+2+seed%7, factor=2+seed%4;
    const slider=(kind,prompt,target,clue,why)=>({...answer(kind,prompt,target,clue,why),
      range:{min:0,max:100,initial:0,step:10,label:"十の 目盛り",show:true}});
    return {model:{kind:"g3-ops-estimate",value,lower,upper,factor},steps:[
      slider("estimate-lower",value+"の すぐ 左に ある 十の 目盛りに 合わせよう。",lower,
        "数の 点から 左へ たどり、はじめの 十の 目盛りを さがそう。","すぐ 左は "+lower+"です。"),
      slider("estimate-upper",value+"の すぐ 右に ある 十の 目盛りに 合わせよう。",upper,
        "今度は 数の 点から 右へ たどろう。","すぐ 右は "+upper+"です。"),
      answer("estimate-low-product","左の "+lower+"に "+factor+"を かけると いくつ？",lower*factor,
        "十の まとまりを "+factor+"組に すると いくつ？",lower+" × "+factor+" ＝ "+lower*factor+"。"),
      answer("estimate-high-product","右の "+upper+"に "+factor+"を かけると いくつ？",upper*factor,
        "右の 十の まとまりも、同じ "+factor+"組に しよう。",upper+" × "+factor+" ＝ "+upper*factor+"。"),
    ]};
  }

  const stage=(title,topic,build)=>({title,topics:[topic],build});
  return {
    title:"数の うごきと 見当",
    stages:[
      stage("二つの 変化を あとから もどす","tb-m-inverse-operation",undo),
      stage("増える・減る 矢印を 式に する","tb-m-represent",expression),
      stage("mm・cm・mを いれかえて 長さを 直す","tb-me3-metric-structure",metric),
      stage("十の はさみうちで 積の 見当を つける","tb-o3-estimate",estimate),
    ],
  };
})();

if(typeof module==="object")module.exports=GradeThreeOperations;
