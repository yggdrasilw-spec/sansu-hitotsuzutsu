"use strict";

const GradeFourLineGraph = (() => {
  const graphTopic = "tb-d4-line-read";
  const drawTopic = "tb-d4-line-create";
  const comparisonTopic = "tb-d4-line";
  const tableTopic = "tb-d4-two-criteria";
  const contexts = ["受けつけた 手紙", "集めた 実", "貸し出した ボール", "とどいた 箱"];
  const patterns = [
    [1,3,2,4], [2,1,4,3], [3,5,2,4], [3,2,4,4], [1,4,3,5],
    [2,4,1,3], [4,2,3,5], [2,2,5,4], [3,1,4,5], [1,2,5,3]
  ];
  const days = ["月", "火", "水", "木"];
  const question = (model,steps) => ({model,steps});
  const answer = (kind,prompt,value,clue,why,extra={}) => ({kind,prompt,answer:value,clue,why,...extra});
  const choose = (kind,prompt,options,value,clue,why,extra={}) =>
    answer(kind,prompt,value,clue,why,{options,...extra});
  const slider = (kind,prompt,value,range,clue,why,extra={}) =>
    answer(kind,prompt,value,clue,why,{range,...extra});
  const day = i => days[i]+"よう日";
  const interval = i => day(i)+"から "+day(i+1);
  const count = n => n+"こ";
  const atDay = "下の よう日を 見つけ、その 真上を 見よう。";
  const difference = "2つの 点の 高さを 読んで、数の 差を くらべよう。";

  function series(seed, offset, settings={}) {
    const {low=0, tick=2, mode="read", second=false, max=6, marked=seed%4, section=seed%3} = settings;
    const rows = patterns[(seed+offset)%patterns.length];
    const values = rows.map(index => low+index*tick);
    return {
      kind:"g4-line-chart", mode, low, tick, max, values, marked, section,
      second:second ? values.map((_,i)=>low+patterns[(seed+offset+3)%patterns.length][i]*tick) : null,
      title:contexts[(seed+offset)%contexts.length], days,
      alternate:tick*2
    };
  }

  function plotStep(model,i){
    const value = model.values[i];
    return slider("g4-plot",day(i)+"の 数を 表で 読んで、点を 打とう。",value,
      {min:model.low,max:model.low+model.max*model.tick,initial:model.low,step:model.tick,label:"点の 高さ（こ）",unit:"こ",show:true},
      day(i)+"の たての 線を たどろう。たての 1目盛りは "+count(model.tick)+"。",
      day(i)+"の "+count(value)+"に 点を 打てたね。",{column:i});
  }

  function connectStep(i) {
    const options = days.filter((_,index)=>index!==i);
    return choose("g4-connect",day(i)+"の 点と、その すぐ 右の 点を 結ぼう。",options,options.indexOf(days[i+1]),
      "曜日の 順に つなぐよ。輪の 点と、すぐ 右の 曜日の 点を 見よう。",interval(i)+"の 点を 結んだね。",
      {column:i,endpoints:days.map((_,j)=>j).filter(j=>j!==i)});
  }

  function point(seed) {
    const m=series(seed,0,{mode:"point"});
    return question(m,[plotStep(m,m.marked)]);
  }

  function draw(seed, zero=false) {
    const m=series(seed,1,{mode:"draw",tick:seed%2+1});
    if(zero) m.values[seed%days.length]=0;
    return question(m,[...m.values.map((_,i)=>plotStep(m,i)),...days.slice(1).map((_,i)=>connectStep(i))]);
  }

  function read(seed) {
    const m=series(seed,2,{tick:[1,2,3][seed%3],mode:"readback"});
    return question(m,[answer("g4-read",day(m.marked)+"は 何こですか。グラフを 読んで 表の □を うめよう。",m.values[m.marked],atDay,
      "点と 同じ 高さの 数は "+count(m.values[m.marked])+"。")]);
  }

  function changes(seed, exercise) {
    const m=series(seed,3,{tick:2});
    if(exercise) m.mode="change";
    if(exercise?.flat) m.values[m.section+1]=m.values[m.section];
    const delta=m.values[m.section+1]-m.values[m.section];
    const words=["ふえた","へった","かわらない"];
    const location=exercise ? [answer("g4-interval",interval(m.section)+"の 区間を グラフで えらぼう。",m.section,
      "問題に ある 2つの 曜日の 間を おそう。",interval(m.section)+"の 区間を えらんだね。")] : [];
    return question(m,[...location,
      choose("g4-direction",interval(m.section)+"で、数は どう かわりましたか。",words,delta>0?0:delta<0?1:2,
        "区間の 左の 点と 右の 点を 見くらべよう。","数は "+words[delta>0?0:delta<0?1:2]+"。"),
      answer("g4-difference","左と 右の 点の 数の 差は 何こですか。",Math.abs(delta),difference,
        "数の 差は "+count(Math.abs(delta))+"。",exercise?{tick:m.tick}:{})
    ]);
  }

  function comparePeriods(seed) {
    const m=series(seed,4);
    const gaps=m.values.slice(1).map((v,i)=>Math.abs(v-m.values[i]));
    const largest=Math.max(...gaps);
    const tied=gaps.filter(n=>n===largest).length>1;
    m.comparePeriods=true;
    return question(m,[choose("g4-period","どの 区間の 数の 変化が いちばん 大きいですか。",
      [0,1,2].map(interval).concat("同じ 大きさの 区間が 2つ以上 ある"),tied?3:gaps.indexOf(largest),
      "ふえたときも へったときも、2つの 数の 差を くらべよう。","左から 順に、差は "+gaps.map(count).join("、")+"。")]);
  }

  function tickSize(seed) {
    const m=series(seed,5,{tick:[2,5,3,4][seed%4]});
    return question(m,[
      answer("g4-tick","たての 1目盛りは 何こですか。",m.tick,
        "下から 2つの 数の 間に 目盛りが いくつ あるか 見よう。","1目盛りは "+count(m.tick)+"。"),
      answer("g4-read",day(m.marked)+"は 何こですか。",m.values[m.marked],atDay,
        "1目盛りずつ 数えると "+count(m.values[m.marked])+"。")
    ]);
  }

  function brokenAxis(seed) {
    const m=series(seed,6,{low:20+10*(seed%3),tick:2,mode:"broken"});
    return question(m,[
      answer("g4-baseline","切れ目の すぐ 上に ある 目盛りは 何こですか。",m.low,
        "たての 線の ぎざぎざの すぐ 上を 見よう。","切れ目の 上は "+count(m.low)+"から 始まります。"),
      answer("g4-read",day(m.marked)+"は 何こですか。",m.values[m.marked],
        count(m.low)+"を 始まりにして、その 点まで 目盛りを 数えよう。","その 点は "+count(m.values[m.marked])+"。")
    ]);
  }

  function scale(seed) {
    const m=series(seed,7,{tick:2,mode:"scale"});
    return question(m,[
      choose("g4-scale","1目盛りを 4こに かえてみよう。",["1目盛り 2こ","1目盛り 4こ"],1,
        "下の ボタンで 目盛りを かえよう。","同じ 数でも、目盛りによって 線の 見え方が かわるね。"),
      answer("g4-difference",interval(m.section)+"の 数の 差は 何こですか。",
        Math.abs(m.values[m.section+1]-m.values[m.section]),difference,"目盛りを かえても、2つの 数の 差は 同じです。")
    ]);
  }

  function twoLines(seed) {
    const m=series(seed,8,{second:true});
    const a=m.values[m.marked], b=m.second[m.marked];
    return question(m,[
      choose("g4-series",day(m.marked)+"は、どちらの 数が 多いですか。",["丸の A","三角の B","同じ"],a>b?0:a<b?1:2,
        "同じ よう日で、丸と 三角の 高さを くらべよう。","Aは "+count(a)+"、Bは "+count(b)+"。"),
      answer("g4-dual-difference","その 日の Aと Bの 数の 差は 何こですか。",Math.abs(a-b),
        "丸と 三角の 高さを 別々に 読もう。","差は "+count(Math.abs(a-b))+"。")
    ]);
  }

  function classify(seed, tally) {
    const cells=patterns[(seed+(tally?3:0))%patterns.length].map((v,i)=>v+(seed+i)%2);
    const target=seed%4, row=Math.floor(target/2), col=target%2;
    const rows=["赤","青"], cols=["丸","星"];
    const model={kind:"g4-cross-table",cells,target,rows,cols,tally};
    const item = rows[row]+"の "+cols[col];
    if(!tally) return question(model,[
      choose("g4-row",item+"は、どちらの 行に 入りますか。",rows,row,"色は 左はしの 見出しで さがそう。",rows[row]+"の 行です。"),
      choose("g4-column","つぎに、どちらの 列に 入りますか。",cols,col,"形は 上の 見出しで さがそう。",cols[col]+"の 列です。"),
      answer("g4-cell",item+"は 何こですか。",cells[target],"色と 形が 合う 札だけを 数えよう。",item+"は "+count(cells[target])+"。")
    ]);
    const byRow=cells[row*2]+cells[row*2+1];
    const byCol=cells[col]+cells[col+2];
    return question(model,[
      answer("g4-cell",item+"は 何こですか。",cells[target],"行と 列の 交わる ところを 読もう。",item+"は "+count(cells[target])+"。"),
      answer("g4-row-total",rows[row]+"の 札は 合わせて 何こですか。",byRow,
        "同じ 行に ある 2つの 数を たそう。",rows[row]+"の 合計は "+count(byRow)+"。"),
      answer("g4-column-total",cols[col]+"の 札は 合わせて 何こですか。",byCol,
        "同じ 列に ある 2つの 数を たそう。",cols[col]+"の 合計は "+count(byCol)+"。")
    ]);
  }

  const dataKinds = [
    ["花だんの 月ごとの 水やり回数","今月の 当番ごとの 人数","色ごとの 筆箱の 数"],
    ["曜日ごとの 放課後の 気温","クラスごとの 今日の 人数","形ごとの カードの 数"],
    ["時刻ごとの 水そうの 水の 深さ","学年ごとの 今日の 人数","遊びの 種類ごとの 人数"],
    ["朝から 昼までの 風の 強さ","いろいろな 本の ページ数","場所ごとの 昨日の 落とし物の 数"],
    ["日の 出の 週ごとの 時こく","クラスごとの 赤い ぼうしの 数","色ごとの はさみの 数"],
    ["毎日の 駅前の 朝の 人通り","駅ごとの 今日の お客の 数","店ごとの 今日の パンの 種類"],
    ["月ごとの 朝の 日なたの 長さ","学校ごとの 門の 数","公園ごとの ベンチの 数"],
    ["日ごとの 鉢植えの 高さ","鉢ごとの 今日の 土の 重さ","鉢の 色ごとの 個数"],
    ["時刻ごとの 読書室の 人数","机ごとの いすの 数","本の 種類ごとの 冊数"],
    ["週ごとの 返した 本の 数","図書室ごとの 本だなの 数","大きさごとの ノートの 数"]
  ];
  function purpose(seed) {
    const rows=dataKinds[seed%dataKinds.length];
    const valid=seed%3;
    const options=rows.map((_,i)=>rows[(i+3-valid)%3]);
    return question({kind:"g4-graph-purpose"},[choose("g4-purpose","折れ線グラフで、時間と ともに かわる ようすを 表せるのは どれですか。",
      options,valid,"同じ ものを、時間を 追って はかった 記ろくを さがそう。","時間ごとの 同じ ものの 変化は 折れ線で 表せます。")]);
  }

  function relation(seed){
    const tick=1+seed%5;
    const initial=tick*(1+Math.floor(seed/5)%2);
    const values=Array.from({length:4},(_,i)=>initial+tick*i);
    const model={kind:"g4-line-chart",mode:"relation",low:0,tick,max:6,values,section:0,
      days:["0回","1回","2回","3回"],title:"カードを しまった後の ぜんぶの 枚数"};
    const formula=(start,gain)=>start+" ＋ "+gain+" × 回数";
    const rules=[formula(initial,tick),formula(initial-tick,2*tick),formula(0,tick)];
    const correct=rules[0];
    const offset=seed%rules.length;
    const options=rules.slice(offset).concat(rules.slice(0,offset));
    return question(model,[
      slider("g4-relation-follow","横の 目盛りを 動かして、2回の 点まで たどろう。",2,
        {min:0,max:3,initial:0,step:1,label:"点を たどる",unit:"回",show:true},
        "下の 2回を 見つけて、点まで 上に たどろう。","2回の 点を 見つけました。"),
      answer("g4-relation-gain","0回から 1回で、何まい ふえましたか。",tick,
        "1回の 点の 高さと、0回の 点の 高さの 差を 見よう。",values[1]+" − "+values[0]+" ＝ "+tick+"まい。"),
      choose("g4-relation-rule","ぜんぶの 枚数は、どの 回数でも どの 式で 求められますか。",
        options,options.indexOf(correct),"0回の 高さは はじめの 数。1回で ふえる 数を、回数分 たします。",
        "はじめの "+initial+"まいに、1回に ふえる "+tick+"まいを 回数分 たす式です。"),
      answer("g4-relation-verify","回数に 3を 入れ、3回の 点と 同じ 数に なるか たしかめよう。何まい？",
        values[3],"式で 求めたら、横の 3回から 点へ、点から 左の 目盛りへ たどろう。",
        initial+" ＋ "+tick+" × 3 ＝ "+values[3]+"まい。3回の 点と 同じです。")
    ]);
  }

  const stage=(title,topics,build,solo=false)=>({title,topics,build,solo});
  const title="折れ線グラフと 表";
  const stages=[
    stage("表に 合わせて 1つの 点を 打つ",[drawTopic],point),
    {...stage("点を 打って、となりの 点を 線で 結ぶ",[drawTopic],draw),zeroRetry:true},
    stage("よう日と 点の 高さを 読む",[graphTopic],read),
    {...stage("ふえた・へったと、数の 差を 調べる",[graphTopic,comparisonTopic],changes),selectInterval:true},
    stage("数の 変化が 大きい 区間を くらべる",[comparisonTopic],comparePeriods),
    stage("1目盛りを たしかめてから 点を 読む",[graphTopic],tickSize),
    stage("切れ目の ある 目盛りを 読む",[graphTopic],brokenAxis),
    stage("目盛りを かえて、同じ 記ろくを 見くらべる",[graphTopic,comparisonTopic],scale),
    stage("2本の 折れ線を 見分けて くらべる",["tb-d4-multiseries"],twoLines),
    stage("2つの 条件から 表の ますを 選ぶ",[tableTopic],seed=>classify(seed,false)),
    stage("表の 行と 列の 合計を 求める",[tableTopic],seed=>classify(seed,true)),
    stage("折れ線で 表す 記ろくを 自分で 選ぶ",["tb-r4-linegraph-relation"],purpose,true),
    stage("折れ線の 点を たどって、全部に 合う 式を 選ぶ",["tb-r4-linegraph-relation"],relation)
  ];
  return {title,stages,series};
})();

if(typeof module!=="undefined") module.exports=GradeFourLineGraph;
