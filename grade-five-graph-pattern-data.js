"use strict";

const GradeFiveGraphPatternData = (() => {
  const graphTopics=["tb-d5-pie-band","tb-d5-pie-band-read","tb-d5-pie-band-create"];
  const patternTopic="tb-r5-proportional-assumption";
  const sum=ns=>ns.reduce((a,b)=>a+b,0);
  const matches=(sides,n)=>n===0?0:sides+(n-1)*(sides-1);
  const colors=["#244e77","#a54324","#247064"];
  const graphNames=["帯グラフ","円グラフ","棒グラフ"];
  const patternNames=["三角形","正方形"];
  const scenarios=[
    ["休み時間の遊び","読書","なわとび","おにごっこ"],
    ["育てたい花","ヒマワリ","コスモス","アサガオ"],
    ["図書室の本","物語","図かん","詩"],
    ["好きな季節の行事","春の遠足","夏祭り","秋の運動会"],
    ["校庭で見つけた生き物","アリ","チョウ","ダンゴムシ"],
    ["行きたい場所","公園","水族館","博物館"],
  ];

  const hints={
    "chart-build":["表の上から、同じ順に 区切りを 入れよう。","帯の左はしや 円の真上を 0%とするよ。次は 今までの割合を 合わせた位置だよ。","2つ目の区切りは、1つ目の割合と 2つ目の割合を 足した位置。","別の例。20%、30%、50%なら、区切りは 20%と 50%（20+30）。"],
    "chart-read":["凡例で、聞かれた項目と同じ模様を 見つけよう。","その部分が 始まる目もりと 終わる目もりを 見よう。","途中の部分は、終わりの目もりから 始まりの目もりを 引こう。","別の例。25%から 55%までの部分は 55−25=30%。"],
    "chart-whole":["1本ぜんぶ、または 円一周の意味を 考えよう。","その調べで 数えたものを 全部合わせると、グラフの全体になるよ。","1項目の数を 調べた全部の数で割ると その項目の割合になるよ。","別の例。20人中 5人なら、全体は20人。そのうち 25%が5人。"],
    "chart-compare":["見たいのは 割合かな。実際の数かな。","グラフの部分と、各組の全体の人数を 別々に見よう。","実際の数を出すときは、それぞれの全体に その割合を かけよう。","別の例。20人の50%は10人。40人の40%は16人。"],
    "chart-choose":["知りたいのは 全体の中での割合か、実際の数かを 考えよう。","一つの全体の内訳は 円グラフでも 帯グラフでも 表せるよ。","2組の割合は 目もりをそろえた帯で比べやすい。数は棒の高さで比べやすい。","別の例。町ごとの自転車通学の割合なら帯、台数なら棒で比べやすい。"],
    "stick-build":["最初の形には まだ となりがないよ。","次の形は、すでにある 辺を 1本使って つなごう。","2こ目からは、形の辺の数より 1本少なく足せばよいね。","別の例。六角形を1辺ずつ使って つなぐと、最初に6本、次から5本ずつ。"],
    "stick-read":["表は、形の数が1こ増えるところを くらべよう。","ならんだ2列で、棒の本数の差を 調べよう。","最初の本数と、2こ目から足す本数を 分けよう。","別の例。5本、9本、13本なら、形が1こ増えるごとに 4本増える。"],
    "stick-rule":["形が1こなら 何本かな。次から 何本ずつかな。","何回 足すかは、形の数から 最初の1こを 引くと求められるよ。","最初の本数 + 次から足す本数 × (形の数 − 1)。","別の例。五角形8こなら、5 + 4 × (8 − 1) = 33本。"],
    "stick-proportion":["形が2倍になる場面を 見よう。","最初と次の辺を 使い合うので、同じ形を 2こ 並べるだけの本数とは ちがうよ。","形の数が2倍になったとき、本数も2倍か くらべよう。","別の例。五角形は1こ5本、2こなら9本。10本にはならないね。"],
    "stick-inverse":["最初の形に 使った本数から 考えよう。","全体の本数から 最初の本数を引くと、あとから使った本数。","あとから使った本数を 1回分で割り、最初の1こを戻そう。","別の例。五角形が17本なら (17 − 5) ÷ 4 = 3こがあとから。全部で4こ。"],
    "stick-compare":["同じ数の形で、つなぎ方だけを 変えて見よう。","離してならべると、となりと 使い合う辺が ないよ。","つなげている場所は、形の数より 1つ少ないよ。","別の例。五角形3こなら、離すと15本。つなぐと2本少ない13本。"],
  };
  const number=(answer,suffix)=>({answer,unit:suffix});
  const choose=(answer,choices,seed)=>({answer,choices:choices.map((_,i)=>choices[(i+seed)%choices.length])});
  function graph(kind,seed,solo,comparisonTotals) {
    const [title,...names]=scenarios[seed%scenarios.length];
    const first=20+5*(seed%5);
    const second=25+5*(Math.floor(seed/5)%4);
    const values=[first,second,100-first-second];
    const chart={family:"graph-pattern",kind,seed,style:kind.startsWith("pie-")?"pie":"band",title,names,values};
    if(kind==="chart-build"||kind==="pie-build") {
      return {kind:"chart-build",model:chart,control:"chart-build",guided:(seed===1||seed===30)&&!solo,
        story:"表の順に 割合を足して、2本の区切りを 入れよう。",
        prompt:title+"の "+(chart.style==="pie"?"円":"帯")+"グラフを 作ろう。",answer:values[0]+","+sum(values.slice(0,2))};
    }
    if(kind==="chart-whole") {
      const all=20*(2+seed%9);
      return {kind,model:{...chart,total:all},story:all+"人に 一つずつ答えてもらったよ。",prompt:"この帯 1本ぜんぶは 何人分？",...number(all,"人")};
    }
    if(kind==="chart-choose") {
      const task=seed%3;
      const purpose=(seed>=20?
        ["学校で出たごみを 種類ごとに分け、全部に占める割合を 円1つで示したい。","2校の通学方法の割合を、横に並べて 同じ目もりで 比べたい。","学級ごとの応募作品の数を、棒の高さで 比べたい。"]:
        ["一つの組の内訳を 円1つで 表したい。","2つの組の割合を、同じ横の目もりで 比べたい。","項目ごとの実際の個数を、棒の高さで 比べたい。"])[task];
      return {kind,story:purpose,prompt:"どのグラフが 使いやすい？",...choose([graphNames[1],graphNames[0],graphNames[2]][task],graphNames,seed)};
    }
    if(kind==="chart-compare") {
      const a=[40+5*(seed%4),20,40-5*(seed%4)];
      const same=seed%3!==0;
      const bFirst=same?a[0]:a[0]-10;
      const b=[bFirst,25,75-bFirst];
      const totals=comparisonTotals||(solo?[40,80]:[20,60]);
      const groups=[{name:"A組",total:totals[0],values:a},{name:"B組",total:totals[1],values:b}];
      const count=seed%2===0;
      const left=count?a[0]*totals[0]:a[0], right=count?b[0]*totals[1]:b[0];
      const answer=left===right?"同じ":left>right?"A組":"B組";
      return {kind,model:{...chart,groups},story:"A組は"+totals[0]+"人、B組は"+totals[1]+"人。一人一つまで 選んだよ。",
        prompt:names[0]+"を 選んだ"+(count?"人数が 多い":"割合が 大きい")+"のは どちら？",...choose(answer,["A組","B組","同じ"],seed)};
    }
    const index=1+(seed%2);
    return {kind:kind==="pie-read"?"chart-read":kind,model:{...chart,index},
      prompt:names[index]+"の 割合は 何パーセント？",...number(values[index],"%")};
  }

  function pattern(kind,seed,solo) {
    const sides=3+(seed%2), name=patternNames[sides-3], count=kind==="stick-build"?2+seed%4:(solo?6:2)+seed%4;
    const title=name+"を 1辺ずつ 使い合って、横一列に つなぐよ。";
    const model={family:"graph-pattern",kind,sides,count};
    if(kind==="stick-build") {
      return {kind,model,control:kind,guided:seed===1&&!solo,story:title,
        prompt:name+"を "+count+"こ つなごう。",answer:matches(sides,count)};
    }
    if(kind==="stick-read") {
      return {kind,model:{...model,count,from:count-1},story:title,
        prompt:name+"が "+(count-1)+"こから "+count+"こに ふえると、マッチ棒は 何本ふえる？",...number(sides-1,"本")};
    }
    if(kind==="stick-compare") {
      return {kind,model:solo?null:model,story:name+"を "+count+"こ、1辺ずつ使い合ってつなぐ場合と 1こずつ離す場合を 比べよう。",
        prompt:"つなぐと 何本 少なくなる？",...number(count-1,"本")};
    }
    if(kind==="stick-proportion") {
      const n=1+seed%3;
      return {kind,model:seed%2===0?{...model,count:n*2}:null,story:seed%2===0?title+" "+n+"こで "+matches(sides,n)+"本、"+(2*n)+"こで "+matches(sides,2*n)+"本。":
        name+"を 離して並べるよ。"+n+"こで "+(sides*n)+"本、"+(2*n)+"こで "+(sides*2*n)+"本。",
        prompt:"形の数が2倍のとき、マッチ棒も2倍に なる？",...choose(seed%2===0?"ならない":"なる",["なる","ならない"],seed)};
    }
    if(kind==="stick-inverse") {
      const n=count+3;
      return {kind,model:solo?null:{...model,count:2},story:title+" マッチ棒を "+matches(sides,n)+"本 使ったよ。",
        prompt:name+"は いくつ つないだ？",...number(n,"こ")};
    }
    const n=6+seed;
    return {kind,model:solo?null:{...model,count:2},story:title,
      prompt:name+"を "+n+"こ つなぐと、マッチ棒は 全部で何本？",...number(matches(sides,n),"本")};
  }

  const chartStages=[
    ["chart-whole","グラフの全体",graphTopics[0],3,0],
    ["chart-build","帯に区切りを入れる",graphTopics[2],4,1],
    ["chart-read","帯グラフを読む",graphTopics[1],4,3],
    ["pie-build","円に区切りを入れる",graphTopics[2],3,30],
    ["pie-read","円グラフを読む",graphTopics[1],4,5],
    ["chart-compare","2本の帯を比べる",graphTopics[1],4,9],
    ["chart-choose","目的に合うグラフ",graphTopics[0],3,14],
    ["chart-review","新しいグラフを読む",graphTopics[1],5,20],
  ];
  const stickStages=[
    ["stick-build","辺を使い合ってつなぐ",patternTopic,4,1],
    ["stick-read","1こ増えると何本増える",patternTopic,4,3],
    ["stick-rule","表からきまりを見つける",patternTopic,4,7],
    ["stick-compare","つなぐ・離す",patternTopic,4,11],
    ["stick-proportion","形が2倍なら本数も2倍？",patternTopic,3,30],
    ["stick-inverse","本数から形の数を考える",patternTopic,4,15],
    ["stick-review","新しいつなぎ方の問題",patternTopic,5,20],
  ];
  const chartReview=["pie-read","chart-read","chart-compare","chart-whole","chart-choose"];
  const stickReview=["stick-read","stick-rule","stick-inverse","stick-compare","stick-rule"];
  function itemFor(stage,index,offset=0) {
    const review=stage.kind.endsWith("-review");
    const kind=stage.kind==="chart-review"?chartReview[index]:
      stage.kind==="stick-review"?stickReview[index]:stage.kind;
    const seed=stage.seed+index+offset;
    return kind.startsWith("stick")?pattern(kind,seed,review||offset>0):graph(kind,seed,review||offset>0);
  }
  function variant(stage,index,recovery) {
    const practice=recovery==="practice";
    if (stage.kind==="chart-compare") {
      // Keep the question about either proportions or counts throughout recovery.
      const seed=stage.seed+index+(practice?14:48);
      return graph(stage.kind,seed,true,practice?[40,80]:[60,100]);
    }
    return itemFor(stage,index,practice?13:47);
  }

  function course(title,entries) {
    return {title,stages:entries.map(([kind,title,topic,count,seed])=>{
      const stage={kind,title,topics:kind==="chart-choose"?[topic,"tb-d5-stat-analyze"]:[topic],count,seed,solo:kind.endsWith("-review")};
      return {...stage,rows:Array.from({length:count},(_,i)=>itemFor(stage,i))};
    })};
  }
  const courses={
    "part-graphs":course("帯グラフと円グラフ",chartStages),
    "match-patterns":course("変わり方調べ（マッチ棒と図形）",stickStages),
  };
  return {courses,variant,hints,matches,colors};
})();
if(typeof module!=="undefined") module.exports=GradeFiveGraphPatternData;
