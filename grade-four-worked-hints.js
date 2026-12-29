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
    "round-line": "点の 左右に ある、丸める 単位の 数を 先に 見る。真ん中との 位置を 比べる。",
    "round-place": "残す 位に 印を つけ、すぐ 右の 一けたを 見る。5以上なら 残す 位を 一つ 上げる。",
    "round-product-range": "1本の 数直線で 左右の はしを 見る。下の はしと 上の はしに、それぞれ 同じ 本数を かける。",
    "round-range": "丸めた 数の 前後に 境目を 置く。下の 境目を 含み、上の 境目を 含まない。",
    "round-buy": "代金の だいたいの 大きさを たす。買えるかを 安全に 見積もるときは、どちら向きに 丸めるか 考える。",
    "round-expression": "記号を 見て 何を 計算するか 先に 決める。丸める 位を そろえてから 計算する。",
    "multiply-bars": "1倍の 帯を 決める。その 帯が いくつ分 入るか、同じ 端から 比べる。",
    "multiply-pairs": "差は 長い方から 短い方を 取った 長さ。倍は 1倍の 帯で 何組分かを 比べる。",
    "multiply-chain": "最初の 1倍を 決める。次の 量が その 何倍、さらに その 何倍かを 順に たどる。",
    "multiply-decimal": "1倍の 帯に 印を つけ、0.1倍の 長さを 区切る。比べる 帯が 何区切り分か 見る。",
    "multiply-growth": "最初と 後の 量を 一組に する。増えた 長さと、何倍に なったかを 別々に 比べる。",
    "calc-order": "かっこの 中を 一つに する。かっこが なければ、×と ÷の まとまりを 先に 見る。",
    "calc-story": "一箱の 数と 箱の 数を 見つける。全部を 出す 部分と、そこから 取る 部分に 分ける。",
    "calc-array": "点の 並びを、同じ 行の 数の まま 二つに 区切る。それぞれを かける。二つの 部分を 合わせたのか、片方を 取ったのかも 図で 見る。",
    "calc-compare": "二つの 式で、位置を 変えた 数と 記号を 見る。同じ まとまりとして 扱えるか 確かめる。",
    "change-shape": "表の 左の 数から、右へ なぞります。同じ 行の 二つの 数が ひと組です。",
    "large-place": "一の 位から 左へ 4けたずつ 区切る。右から 一・万・億・兆の まとまり。",
    "large-bundle": "一箱の 数を 確かめ、箱を 一つずつ 足す。大きい まとまりに 変わる ところを 見る。",
    "large-line": "数直線の 両端の 差を 目盛りの 間の 数で 分ける。点まで 何目盛りか 数える。",
    "large-compare": "同じ 位を 左から たどり、最初に ちがう 数字を 比べる。",
    "large-arithmetic": "共通の 単位に 直す。同じ 大きさの まとまりが いくつかで 式を 読む。",
    "large-cards": "いちばん 左の 位から カードを 置く。位置を 入れかえると 大きさが どう 変わるか 見る。",
    "g4bridge-grid": "一行の マス数と 行の 数を 別々に 数える。行を 動かし、同じ かけ算の 形に なるか 見る。",
    "g4bridge-symbols": "記号が 表す 量を 一つずつ 確かめ、同じ 記号に 同じ 数を 入れる。",
    "g4bridge-assemble": "□と △が 表す 量を 確かめる。式を 作ってから それぞれの 数を 入れる。",
    "g4bridge-check": "まず 答えの 大きさを 見積もり、次に 商と 組の 数を かけて 元の 全体と 比べる。",
    "g4dec-partition": "1全体を 見つけ、同じ 大きさの 区切りを 一つずつ 数える。1より 小さい 位は、区切りの 細かさで 決まる。",
    "g4dec-place": "小数点から 右へ、十分の一・百分の一・千分の一。使う 位の 列を 指で たどる。",
    "g4dec-exchange": "小さい まとまり 10こを、すぐ 左の 位の 1こと 取りかえる。",
    "g4dec-line": "先に 隣の 数との 差を 読む。目盛りの 線の 数でなく、線と 線の 間を いくつ 進むか 数える。",
    "g4dec-compare": "小数点を そろえ、左から 同じ 位どうしを 比べる。ちがいが 出た 位で 大小が 決まる。",
    "g4dec-convert": "元の 単位と 求める 単位を 見る。1つ分の 大きさが 何倍か、先に たしかめる。",
    "g4dec-calc": "小数点を 縦に そろえる。右から 同じ 位どうしを 計算する。",
    "g4dec-strategy": "小数の 部分を 先に 見る。合わせて ちょうど 1に なる 二つを さがす。",
    "g4fr-bar": "もとの 1の 長さを 先に 見る。次に、同じ 小片が いくつ 集まっているか 数える。",
    "g4fr-calc": "帯の 区切りを そろえる。帯 1本と、それより 小さい 小片を 分けて 動かす。",
    "g4-line-chart": "横の よう日や 回数から 上へ たどり、点の 高さを 見る。たての 1目盛りの 大きさを 先に 読む。",
    "g4-cross-table": "行の 条件に 指を 置き、列の 条件まで 横へ進む。重なる ますを 見る。",
    "g4-graph-purpose": "同じ ものを 何回か はかった 記ろくを さがす。順に 並べて 変化が 見えるか 考える。",
    position: "原点から、横・おく・上の 軸を 一つずつ たどる。どの 向きの 目盛りか 先に たしかめよう。",
  };
  const course = new Set(["angle-size","division-column","solid-space",
    "decimal-place","grade-four-decimal-add-sub","decimal-multiply","decimal-divide",
    "fraction-meaning","fraction-add-sub","line-graph",
    "rounding","multiples","calculation-rules","change-patterns","large-numbers","concept-bridges"]);
  function cueFor(model,step) {
    if(model.kind==="multiply-bars" && step?.kind==="difference") return "左を そろえ、短い 帯の 右はしから 長い 帯の 右はしまでを 見よう。";
    if (model.kind==="g4op-multiply") {
      if (model.mode==="groups") return "小さい 一ますの 量を 確かめ、同じ 量を 一組ずつ ならべる。";
      if (model.mode==="story") return "一つ分の 長さを 見つける。同じ 長さが 何組 あるかを 帯で たしかめる。";
      if (step.kind==="op-mul-dot") return "使った 小数の 位を 確かめ、整数として 計算した 積の 右から 小数点の 位置を 決める。";
      if (model.mode==="estimate") return "もとの 小数を 二つの 整数で はさむ。それぞれを 同じ 数だけ かけて 積の 範囲を 見る。";
      return "わくで 囲んだ 位の 計算を 先に 見る。10こに なったら、左の 位へ 一つ 送る。";
    }
    if (model.kind==="g4op-divide") {
      if (model.mode==="share") return "一人分の こ数を 同時に 一つずつ 増やす。残りが どう 変わるか 見る。";
      if (model.mode==="estimate") return "わる 数の 隣り合う 倍を つくり、もとの 量を その 間に はさむ。";
      if (model.mode==="round") return "小数点の 右から 二つ目を 見る。十分の一の 位に 丸めるために 使う。";
      if (model.mode==="story") return "全部の 量を 同じ 大きさに 分ける。いくつに 分けるかを、図の 区切りと 合わせる。";
      return "今の 位に 印を 置く。わる数が 何組 入るかを 見て、商は 同じ 位に 書く。";
    }
    if (model.kind==="g4-line-chart" && step.kind==="g4-plot")
      return "曜日と 数を 表で 確かめる。曜日から 上に 進み、数と 同じ 高さの 目盛りを 押す。キーなら 上下で 目盛りを たどれます。";
    return cues[model.kind];
  }
  const stable = value => typeof value === "bigint" ? value.toString() : value;
  const sceneKey = model => JSON.stringify(model, (key, value) =>
    key === "n" && model.kind === "protractor" ? undefined : stable(value));
  const stepKey = step => JSON.stringify([step.prompt,step.options,step.answer,step.why],(_,value)=>stable(value));

  function alternative(stage, question, step, seed, move) {
    const zeroRole = (q, item) => item.round===q.model.math.rounds.length-1;
    const locate = sample => {
      if(stage.verifyNotebook && step.kind==="verify-result")
        return sample.steps.findIndex(item=>item.kind==="verify-result" && item.result===step.result);
      if(stage.trialNotebook && step.kind==="trial")
        return sample.steps.findIndex(item=>item.kind==="trial" && item.answer===step.answer);
      if (stage.quotientZero && step.kind==="quotient" && step.answer===0)
        return sample.steps.findIndex(item=>item.kind==="quotient" && item.answer===0 &&
          zeroRole(sample,item)===zeroRole(question,step));
      if (sample.steps[move]?.kind === step.kind) return move;
      return sample.steps.findIndex(candidate => candidate.kind === step.kind);
    };
    const original = sceneKey(question.model);
    const originalStep = stepKey(step);
    const matches = sample => {
      if (!sample || sceneKey(sample.model) === original) return null;
      const at = locate(sample);
      const newOperands = /^g4op-/.test(sample.model.kind) &&
        (sample.model.a!==question.model.a || sample.model.b!==question.model.b);
      const newDivision = sample.model.kind==="division-verify" &&
        (sample.model.n!==question.model.n || sample.model.d!==question.model.d);
      return at >= 0 && (newOperands || newDivision || stepKey(sample.steps[at]) !== originalStep) ? [sample,at] : null;
    };
    const example = matches(stage.example?.(seed,3));
    if (example) return example;
    for (const value of [8,9,7,6,5,4,3,2,1,0]) {
      const other = matches(stage.build(value));
      if (other) return other;
    }
    return null;
  }

  function show({stage,question,step,seed,move,model,initial,full=false}) {
    const pair = alternative(stage,question,step,seed,move);
    if (!pair) return "";
    const [sample,at] = pair;
    const applied = sample.steps[at];
    const visual = model(sample.model,{
      view:initial(sample.model)??0, current:applied, guess:applied.answer,
      support:true, staticExample:true, completed:full ? sample.steps : sample.steps.slice(0,at+1),
      folded:sample.model.kind==="net" ? 2 : 0,
      solved:full || at+1===sample.steps.length
    }).replace(/\s(?:id|data-g4-plot)="[^"]*"/g,"");
    if (full) return '<div class="g4-worked-full"><p><strong>べつの 問題の 見本</strong></p>'+visual+
      '<ol>'+sample.steps.map(item=>'<li>'+item.why+'</li>').join("")+'</ol></div>';
    return '<div class="g4-worked-step"><p><strong>べつの 問題で 一手を 見る</strong></p>'+
      '<p>'+applied.prompt+'</p>'+visual+'<p>'+applied.why+'</p></div>';
  }

  return {course,cueFor,show};
})();
