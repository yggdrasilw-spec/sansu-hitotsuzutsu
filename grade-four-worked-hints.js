"use strict";

const GradeFourWorkedHints = (() => {
  const cues = {
    "angle-compare": "頂点から、片方の 辺に 沿って 指を 置く。もう 片方の 辺までの 開きを 比べよう。",
    protractor: "角の 頂点に 分度器の 中心。基準の 辺に ある 0°を 起点に、もう 一方の 辺まで たどる。",
    "angle-triangle": "三角定規の 角を 一つずつ 見る。頂点を そろえ、開きが つながる 部分を 見よう。",
    chunks: "一人に 一束ずつ 配ると、箱に 一束ずつ 増えます。全員に 同じ 数ずつ 配り、一人の 分を 数えよう。",
    work: "上の 途中の 数に 注目。たてた 商を わる数に かけ、その 列で ひく。",
    trial: "点線は、今 分ける 数。ためした 商と わる数を かけた 帯が、点線を こえるか 見よう。",
    invariant: "わられる数と わる数の 両方を、同じ 数で わる。片方だけ 変えない。",
    box: "箱を 回して、ふち・角の 点・中を ぬった 面の どれが 印か 見よう。",
    net: "つながった ふちを 軸に 折る。ふたと 底に なる面が、同じ場所に 重ならないか 見よう。",
    "net-build": "先に 横の面が つながる 帯を 見る。ふたと 底が 別の 側に つくように 置く。",
    "box-sketch": "まず 頂点を 二つ 見つける。結ぶ 辺が 手前なら 実線、かくれるなら 点線。",
    position: "原点から、横・おく・上の 軸を 一つずつ たどる。どの 向きの 目盛りか 先に たしかめよう。",
  };
  const course = new Set(["angle-size","division-column","solid-space"]);
  const sceneKey = model => JSON.stringify(model, (key, value) =>
    key === "n" && model.kind === "protractor" ? undefined : value);
  const stepKey = step => JSON.stringify([step.prompt,step.options,step.answer,step.why]);

  function alternative(stage, question, step, seed, move) {
    const locate = sample => {
      if (sample.steps[move]?.kind === step.kind) return move;
      return sample.steps.findIndex(candidate => candidate.kind === step.kind);
    };
    const built = [8,9,7,6,5,4,3,2,1,0].map(value => stage.build(value));
    const candidates = stage.example ? [stage.example(seed,3),...built] : built;
    return candidates.map(sample => [sample,locate(sample)]).find(([sample,at]) =>
      at >= 0 && sceneKey(sample.model) !== sceneKey(question.model) &&
      stepKey(sample.steps[at]) !== stepKey(step));
  }

  function show({stage,question,step,seed,move,model,initial,full=false}) {
    const pair = alternative(stage,question,step,seed,move);
    if (!pair) return "";
    const [sample,at] = pair;
    const applied = sample.steps[at];
    const visual = model(sample.model,{
      view:initial(sample.model)??0, current:applied, guess:applied.answer,
      support:true, completed:full ? sample.steps : sample.steps.slice(0,at+1),
      folded:sample.model.kind==="net" ? 2 : 0,
      solved:full || at+1===sample.steps.length
    }).replace(/\s(?:id|data-g4-plot)="[^"]*"/g,"");
    if (full) return '<div class="g4-worked-full"><p><strong>べつの 問題の 見本</strong></p>'+visual+
      '<ol>'+sample.steps.map(item=>'<li>'+item.why+'</li>').join("")+'</ol></div>';
    return '<div class="g4-worked-step"><p><strong>べつの 問題で 一手を 見る</strong></p>'+
      '<p>'+applied.prompt+'</p>'+visual+'<p>'+applied.why+'</p></div>';
  }

  return {course,cues,show};
})();
