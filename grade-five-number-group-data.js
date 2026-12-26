"use strict";

const GradeFiveNumberGroupData = (() => {
  const parity="s5-parity", multiple="s5-multiple", divisor="s5-divisor", gcdTopic="s5-gcd", lcmTopic="s5-lcm";
  const averageTopic="s5-average";
  const parityNames=["偶数","奇数"];
  const divisibility=["割り切れる","余りが 出る"];
  const directionNames=["倍数だけ","約数だけ","どちらでもある","どちらでもない"];
  const order=(items,seed)=>items.map((_,i)=>items[(i+seed)%items.length]);
  const equation=(answer,other,seed)=>({answer,choices:order([answer,other],seed)});
  const divisors=(n)=>Array.from({length:n},(_,i)=>i+1).filter(k=>n%k===0);
  const greatest=(a,b)=>divisors(a).filter(n=>b%n===0).at(-1);
  const least=(a,b)=>a*b/greatest(a,b);
  const sum=values=>values.reduce((a,b)=>a+b,0);
  const sampleMean=values=>{
    const observed=values.filter(n=>n!==null);
    return sum(observed)/observed.length;
  };

  const hints={
    pair:["2こで 1組。最後に 残った 数を 見よう。","同じ 大きさの 2この 組を、もう 作れなくなるまで まとめる。",
      "余りなしは 偶数。1こ 残ると 奇数。","見本。14こは 2こずつ 7組、余りなし。15こなら 7組と 余り1こ。"],
    "parity-number":["2こずつ 組を 作ったら、余るかな。","同じ 2ずつの 組を 考える。0には 余りが ない。",
      "2で 割った 余りが 0なら 偶数。1なら 奇数。","見本。22は 2で 余りなく 割れる。23は 1つ余る。"],
    groups:["同じ 大きさの 1組を、何組 作るか 見よう。","1組ずつ 増やすと、できる 数は 1組の 個数ずつ ふえる。",
      "1組の 個数 × 組の 数。これが 1組の 個数の 倍数。","見本。7こずつ 3組で 21こ。21は 7の 倍数。"],
    share:["全部を 配ったあとに、残る ものが あるか 見よう。","1組の 個数を 固定して、同じ 個数ずつ 分ける。",
      "余りなく 分けられるなら、1組の 個数は 全体の 約数。","見本。15こを 5こずつ 分けると 3組と 余り0。5は15の 約数。"],
    direction:["「何の」あとに ある 数を さがそう。","倍数は その数を 何組か 作った 全体。約数は 全体を 分け切れる 1組ぶん。",
      "24は 6の 倍数。向きを 変えると、6は 24の 約数。","見本。5×4＝20。20は5の倍数、5は20の約数。"],
    "common-mark":["Aの 条件と Bの 条件を それぞれ 見よう。","片方だけに ある 数は、両方に 共通とは いえない。",
      "上と下の 両方に ある 同じ 数を さがす。","見本。4の倍数 4、8、12、16… と 6の倍数 6、12、18… では、12が 両方に ある。"],
    gcd:["それぞれを 同じ 数ずつ、余りなく 分けられるかを 見よう。","AとBの 約数を 別々に 探す。共通する 数が 複数 あることも。",
      "両方に ある 約数の 中で、一番 大きい 数。","見本。12と18の 公約数は 1、2、3、6。その 中で 最大は 6。"],
    lcm:["2つの 周期で、次に 同時に なる日を 考えよう。","Aの倍数とBの倍数を それぞれ 並べ、不足なら 先まで のばす。",
      "正の 公倍数の 中で 一番 小さいのが、今日の 次に 一緒に なる日。","見本。4日ごとと 6日ごと。次に 同時に なるのは 12日後。"],
    balance:["多い ところと 少ない ところを 見よう。","多い ところから 少ない ところへ 1つ 移す。全部の 数は そのまま。",
      "全体を へらしたり 足したりせず、どの 容器も 同じ 数に する。","見本。2、5、8のうち 8から2へ 3こ移すと、5、5、5。合計は 15のまま。"],
    "average-total":["平均の 計算の 前に、記録を 全部 集めよう。","合計を、あとで 記録の 数で 分ける。",
      "合計は 足し算。記録を ただ 数えるのとは ちがう。","見本。6、10、8の 合計は 24。平均は 24÷3。"],
    "average-number":["合計だけでなく、記録が 何個あるか 見よう。","合計を 全ての 記録に 同じだけ 分けた 1つ分が 平均。",
      "合計 ÷ 個数。割る 数は 一番 大きい 記録ではない。","見本。3、6、12の 平均は (3＋6＋12)÷3＝7。7の 観測が あったことを 意味しない。"],
    "average-missing":["0と 書いてある 記録と、未測定を 分けよう。","0は 測って 得た 値。個数にも 入れる。未測定は 記録が ない。",
      "平均の 個数は、実際に 値が 分かった 記録の 数だけ。","見本。0、6、未測定なら 合計6、個数2。平均は3。"],
    "average-fraction":["均した 値は、元の 記録の どれかと 同じとは 限らない。","合計を 個数で 分けると、割り切れない 場合も ある。",
      "測った 長さの 平均には 小数も 使える。","見本。3 cmと 8 cmの 平均は 11÷2＝5.5 cm。"],
    "average-compare":["数が ちがう 2つの 集団を、合計だけでは 比べにくい。","それぞれを、1回あたりの 値に そろえる。",
      "AとBで、それぞれ 自分の 記録の 個数で 割る。","見本。3回で合計18と、5回で合計25。平均は6と5なので、前の方が 大きい。"],
    "average-inverse":["平均は 1回ぶんに 均した 値。","同じ 値を 記録の 個数だけ 足すと、全部の 合計に もどる。",
      "平均 × 個数 ＝ 合計。","見本。4回の 平均が7 cmなら、4回の 合計は28 cm。"],
  };

  function integer(kind,seed,solo=false) {
    if(kind==="pair") {
      const total=7+seed%10;
      return {kind,model:{family:"number-group",kind,total},guided:seed===1,control:kind,
        story:"ボタン1回で、玉2こを 1組に します。",
        prompt:total+"この 玉を 2こずつ 組にして、偶数か 奇数かを たしかめよう。",
        choices:order(parityNames,seed),answer:parityNames[total%2]};
    }
    if(kind==="parity-number") {
      const n=seed===28?0:20+seed;
      return {kind,story:n+"について 考えます。",prompt:"偶数と 奇数の どちら？",choices:order(parityNames,seed),answer:parityNames[n%2]};
    }
    const unit=3+seed%7, count=2+seed%5;
    if(kind==="groups") {
      return {kind,model:{family:"number-group",kind,unit,count},control:kind,answer:count,
        story:unit+"こを 1組にして、同じ 組を 増やします。",
        prompt:unit+"の "+count+"番目の 正の 倍数を、組を 置いて 作ろう。"};
    }
    if(kind==="share") {
      const n=unit*(seed%2?3:2)+(seed%2?0:1);
      return {kind,model:{family:"number-group",kind,total:n,target:unit,sizes:order([unit-1,unit,unit+1],seed)},control:kind,
        story:"玉が "+n+"こ あります。",prompt:unit+"こずつに 分けると、余りが 出る？",
        choices:order(divisibility,seed),answer:divisibility[n%unit===0?0:1]};
    }
    if(kind==="direction") {
      const seedCase=seed%4, a=seedCase===0?unit*count:unit,
        b=seedCase===0?unit:seedCase===1?unit*count:seedCase===2?unit:unit+1;
      const multiply=a%b===0, divide=b%a===0;
      return {kind,story:a+"を、"+b+"を もとにして 調べます。",prompt:a+"は "+b+"の 倍数・約数の どちら？",
        choices:order(directionNames,seed),answer:directionNames[multiply?(divide?2:0):divide?1:3],
        model:solo?null:{family:"number-group",kind:"direction",a,b}};
    }
    const a=seed%2===0?4:6;
    const b=seed%3===0?9:seed%3===1?8:10;
    if(kind==="common-mark") {
      const type=seed%2===0?"multiple":"divisor";
      const x=type==="multiple"?2+seed%4:12+(seed%5)*6;
      const y=type==="multiple"?5+seed%3:15+(seed%4)*6;
      const target=type==="multiple"?least(x,y):greatest(x,y);
      const candidates=order(Array.from(new Set([Math.max(1,target-1),target,target+1,type==="multiple"?target+x:x])),seed);
      return {kind,control:kind,model:{family:"number-group",kind,type,a:x,b:y,candidates},answer:target,
        story:x+"と "+y+"。"+(type==="multiple"?"それぞれの 倍数を 並べます。":"それぞれの 約数を 並べます。"),
        prompt:type==="multiple"?"両方の 列に ある 一番 小さい 正の 数は？":"両方の 列に ある 一番 大きい 数は？"};
    }
    if(kind==="gcd") {
      const x=(seed+6)*a,y=(seed+6)*b;
      return {kind,unit:"こ",answer:greatest(x,y),
        story:"青い玉 "+x+"こ、黄色い玉 "+y+"こを、色ごとに 同じ 個数ずつ 袋に 入れます。どちらも 余りません。",
        prompt:"1袋に 入れる 個数を 一番 多くすると 何こ？",model:solo?null:{family:"number-group",kind:"common-hint",type:"divisor",a:x,b:y}};
    }
    const x=a+(Math.floor(seed/9)%4),y=b+(Math.floor(seed/6)%4);
    return {kind,unit:"日",answer:least(x,y),
      story:"青の 音は "+x+"日ごと。緑の 音は "+y+"日ごと。今日は 両方が 鳴りました。",
      prompt:"次に 両方が 鳴るのは 何日後？",model:solo?null:{family:"number-group",kind:"common-hint",type:"multiple",a:x,b:y}};
  }

  function average(kind,seed,solo=false) {
    const middle=5+Math.floor(seed/5), variation=1+seed%3;
    const values=[middle-variation,middle+variation,middle];
    if(kind==="balance") {
      const display=order(values,seed);
      return {kind,model:{family:"number-group",kind,values:display},guided:seed===1,control:kind,
        story:"3つの 容器に、合わせて "+sum(display)+"こ 入っています。",
        prompt:"多い 容器から 少ない 容器へ 移し、同じ 数に そろえよう。"};
    }
    if(kind==="average-missing") {
      const values=order([0,2*(4+seed),null],seed);
      const m={family:"number-group",kind:"records",values};
      return {kind,model:solo?null:m,story:"3回の 記録は "+values.map(n=>n===null?"未測定":n+" cm").join("、")+"です。",
        prompt:"測れた 記録だけの 平均は？",unit:"cm",answer:sampleMean(values),
        equation:equation(sum(values)+" ÷ 2",sum(values)+" ÷ 3",seed)};
    }
    if(kind==="average-fraction") {
      const a=4+seed,b=a+1,values=[a,b];
      return {kind,story:"同じ 棒の 長さを 2回 測ると "+a+" cmと "+b+" cm。",model:solo?null:{family:"number-group",kind:"records",values},
        prompt:"長さの 平均は？",unit:"cm",answer:sampleMean(values),
        equation:equation("("+a+" ＋ "+b+") ÷ 2",a+" ＋ "+b,seed)};
    }
    if(kind==="average-compare") {
      const v=8+seed, a=[v-2,v+2], b=seed%2?[v-3,v-2,v-1]:[v+1,v+2,v+3];
      const display=(values)=>values.map(n=>n+" cm").join("、");
      return {kind,story:"Aは "+display(a)+"。Bは "+display(b)+"。",
        prompt:"平均の 長さが 大きいのは？",choices:order(["A","B","同じ"],seed),answer:sampleMean(a)>sampleMean(b)?"A":"B",
        model:solo?null:{family:"number-group",kind:"average-compare",a,b}};
    }
    if(kind==="average-inverse") {
      const a=8+seed,n=3+seed%4;
      return {kind,story:n+"回の 長さの 平均は "+a+" cm。",prompt:"長さの 合計は？",unit:"cm",answer:a*n,
        equation:equation(a+" × "+n,a+" ÷ "+n,seed)};
    }
    const total=sum(values), story="3回の 長さは "+values.map(n=>n+" cm").join("、")+"です。";
    if(kind==="average-total") return {kind,story,prompt:"3回の 長さの 合計は？",unit:"cm",answer:total,
      model:solo?null:{family:"number-group",kind:"records",values}};
    return {kind,story,prompt:"長さの 平均は？",unit:"cm",answer:sampleMean(values),
      model:solo?null:{family:"number-group",kind:"records",values},
      equation:equation(total+" ÷ "+values.length,total+" ÷ "+Math.max(...values),seed)};
  }

  const stage=(title,topics,create,pairs,solo=false)=>({title,topics,create,pairs,solo,rows:pairs.map(pair=>create(...pair,solo))});
  const I=(title,topics,kind,seeds)=>stage(title,topics,integer,seeds.map(seed=>[kind,seed]));
  const A=(title,kind,seeds)=>stage(title,[averageTopic],average,seeds.map(seed=>[kind,seed]));
  const courses={
    "number-groups":{title:"偶数と奇数／倍数と約数",stages:[
      I("玉を 2こずつ 組にする",[parity],"pair",[1,2,3]),
      I("同じ 組を 何組か 作る",[multiple],"groups",[4,5,6]),
      I("余らず 分けられる 組を さがす",[divisor],"share",[7,8,9]),
      I("倍数と 約数の 向きを 見分ける",[multiple,divisor],"direction",[10,11,12,13]),
      I("二つの 条件に 印を つけて くらべる",[multiple,divisor,gcdTopic,lcmTopic],"common-mark",[13,14,15,16]),
      I("同じ 個数で 余らず 分け切る",[gcdTopic,divisor],"gcd",[17,18,19]),
      I("次に 二つが 同時に なる 日",[lcmTopic,multiple],"lcm",[20,21,22]),
      stage("別の 数で きまりを たしかめる",[parity,divisor,multiple,gcdTopic,lcmTopic],integer,
        [["parity-number",28],["groups",23],["share",24],["direction",25],["gcd",29],["lcm",30]],true),
    ]},
    average:{title:"平均",stages:[
      A("多い ところから 移して ならす","balance",[1,2,3]),
      A("ならす 前の 合計を 集める","average-total",[4,5,6]),
      A("合計を 記録の 個数で わる","average-number",[7,8,9]),
      A("0の 記録と 未測定を 分ける","average-missing",[10,11,12]),
      A("平均が 小数に なるとき","average-fraction",[13,14,15]),
      A("回数が ちがう 記録を 平均で くらべる","average-compare",[16,17,18]),
      A("平均から 合計に もどす","average-inverse",[19,20,21]),
      stage("別の 記録で 平均を たしかめる",[averageTopic],average,
        [["average-number",22],["average-missing",23],["average-fraction",24],["average-compare",25],["average-inverse",26]],true),
    ]},
  };
  function variant(stage,index,recovery) {
    const [kind,seed]=stage.pairs[index];
    return stage.create(kind,seed+(recovery==="practice"?37:66),recovery==="retry");
  }

  return {courses,hints,variant,divisors,greatest,least,sampleMean};
})();
if(typeof module!=="undefined") module.exports=GradeFiveNumberGroupData;
