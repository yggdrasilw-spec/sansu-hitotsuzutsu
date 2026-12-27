"use strict";

const MultiplyData = (() => {
  const title = "かけ算";
  const question = (kind, a, b, prompt, cut) => ({kind,a,b,prompt,cut});
  const stage = (title, topics, rows, solo = false) => ({title,topics,rows,solo});
  const meaning = "tb-o2-mul-meaning", expression = "tb-o2-mul-expression";
  const growth = "tb-o2-mul-properties", exchange = "tb-o2-mul-exchange", tens = "tb-o2-tens-mul";
  const q = question;
  const stages = [
    stage("一つ分の 列を えらんで 式にする", ["tb-m-represent",meaning,expression], [
      q("read",4,3,"工作台に、同じ数ずつ 入った 部品の トレイが あります。"),
      q("read",7,2,"図書室に、同じ数ずつ 並べた しおりが あります。"),
      q("read",3,5,"花だんに、同じ数ずつ 並んだ 花の 列が あります。"),
    ]),
    stage("式に 合う まとまりを 作る", ["tb-m-model",expression,"tb-x2-mul-expression-read"], [
      q("build",5,3,"5 × 3 の まとまりを 作ろう。"),
      q("build",2,8,"2 × 8 の まとまりを 作ろう。"),
      q("build",6,4,"6 × 4 の まとまりを 作ろう。"),
    ]),
    stage("一組ふえると いくつふえるか", ["tb-m-model",growth], [
      q("grow",4,5,"折り紙が 4まいずつ 5組。もう一組 足します。"),
      q("grow",6,2,"リボンが 6本ずつ 2組。もう一組 足します。"),
      q("grow",3,7,"こまが 3こずつ 7組。もう一組 足します。"),
    ]),
    stage("たてと 横を 入れかえる", ["tb-m-represent",exchange], [
      q("swap",7,3,"横に 7こずつの 列が 3列。こんどは たてを 一つ分に します。"),
      q("swap",2,6,"横に 2こずつの 列が 6列。こんどは たてを 一つ分に します。"),
      q("swap",5,4,"横に 5こずつの 列が 4列。こんどは たてを 一つ分に します。"),
    ]),
    stage("組の数を 分けて 合わせる", ["tb-o3-distributive",growth], [
      q("rows",5,7,"5こずつ 7列。上の 4列と、残りの 列に 分けます。",4),
      q("rows",8,4,"8こずつ 4列。上の 1列と、残りの 列に 分けます。",1),
      q("rows",6,6,"6こずつ 6列。上の 2列と、残りの 列に 分けます。",2),
    ]),
    stage("一つ分を 分けて 合わせる", ["tb-o3-distributive",meaning], [
      q("cols",9,3,"一列に 9こずつ 3列。どの列も 左の 5こと、残りに 分けます。",5),
      q("cols",7,4,"一列に 7こずつ 4列。どの列も 左の 2こと、残りに 分けます。",2),
      q("cols",8,5,"一列に 8こずつ 5列。どの列も 左の 6こと、残りに 分けます。",6),
    ]),
    stage("0と 1の かけ算を 図にする", ["tb-m-model",meaning,"s3-mul-column"], [
      q("build",0,5,"0 × 5。中身が 0この トレイを 5つ 作ろう。"),
      q("build",7,0,"7 × 0。7こ入りの トレイが 0組の ときの 図を 作ろう。"),
      q("build",1,6,"1 × 6 の まとまりを 作ろう。"),
      q("build",9,1,"9 × 1 の まとまりを 作ろう。"),
    ]),
    stage("十の まとまりで かける", ["tb-o3-distributive",tens], [
      q("tens",30,4,"30まい 入りの 箱が 4箱。10まいずつの 束で 考えます。"),
      q("tens",50,3,"50この 部品を 3組。10こずつの 束で 考えます。"),
      q("tens",20,7,"20本の 紙テープを 7組。10本ずつの 束で 考えます。"),
    ]),
    stage("10を かけて 位を 動かす", ["s3-times10"], [
      q("tenfold",16,10,"16 × 10 ＝ □"),
      q("tenfold",25,10,"25 × 10 ＝ □"),
      q("tenfold",38,10,"38を 10倍した 数を 位の 表で 表そう。"),
    ]),
    stage("自分で たしかめよう", ["tb-m-model","tb-o3-distributive","s3-times10",exchange,tens], [
      q("read",8,7,"木の実を 1ふくろに 8こずつ 入れ、7ふくろ 作りました。式と 答えを 書こう。"),
      q("total",3,0,"植木ばちを 1箱に 3こ入れます。箱が 0箱なら、ぜんぶで 何こですか。"),
      q("total",0,8,"8つの ケースに 石が 0こずつ 入っています。石は ぜんぶで 何こですか。"),
      q("total",6,1,"6 × 1 ＝ □"),
      q("swap",8,3,"8 × 3 と 答えが 同じです。二つの 数を 入れかえた 式を 書こう。"),
      q("grow",7,5,"一組に 7こ入った 箱が 5箱。もう一箱 加えると、何こ ふえますか。"),
      q("rows",4,8,"4 × 8 を、4 × 3 と 残りの 組の 式に 分けます。二つの 部分の 答えと、全部の 答えを 書こう。",3),
      q("cols",9,6,"9 × 6 を、4 × 6 と 残りの 式に 分けます。二つの 部分の 答えと、全部の 答えを 書こう。",4),
      q("total",40,5,"40 × 5 ＝ □"),
      q("total",47,10,"47 × 10 ＝ □"),
      q("tens",60,2,"60本 入りの 箱が 2箱。10本を 一束と 数えると、何束分で、全部で 何本ですか。"),
      q("read",5,9,"音楽会の いすを 横に 5きゃくずつ、9列に 並べました。式と 答えを 書こう。"),
      q("total",1,4,"小さな ランプを 1こずつ、4つの 台に のせました。ランプは ぜんぶで 何こですか。"),
    ], true),
    stage("0が どちらに入るか 自分でたしかめる", ["s3-mul-column","tb-m-model"], [
      q("zero",6,0,"一皿に クッキーを 6まいずつ のせます。皿は 1まいも 用意しませんでした。"),
      q("zero",0,4,"植木ばちが 4つあります。どの 植木ばちにも 種を まきませんでした。"),
      q("zero",5,2,"ビー玉を 1ふくろに 5こずつ 入れ、2ふくろ 用意しました。"),
      q("zero",0,0,"紙を 1まいも 入れない はこを 作ることにしました。作った はこは 0こでした。"),
      q("zero",4,0,"一箱に 4こずつ 入れる 予定です。箱は 0箱です。"),
      q("zero",0,6,"6つの かごに おもちゃは 1つも 入っていません。"),
    ], true),
  ];

  const operations = {
    read:"点の 並びから、横の 一列を えらぼう。",
    build:"一組の 中の 数を 決めてから、組を 作ろう。",
    grow:"一組 足そう。",
    swap:"たての 列に 切りかえよう。",
    rows:"列と 列の 間に 区切りを 入れよう。",
    cols:"どの 列も 同じ ところで 区切ろう。",
    tens:"箱の 中を、十の 束に 分けよう。",
    tenfold:"十と 一の 数字を 一つずつ 左へ 動かそう。",
  };
  const fields = p => {
    const {kind,a,b,cut} = p, total = a*b;
    switch (kind) {
      case "zero": case "read": return [["一つ分",a],["いくつ分",b],["ぜんぶ",total]];
      case "swap": return [["一つ分",b],["いくつ分",a],["ぜんぶ",total]];
      case "grow": return [["ふえた 数",a]];
      case "rows": return [["上の 部分の 数",a*cut],["下の 部分の 数",a*(b-cut)],["ぜんぶ",total]];
      case "cols": return [["左の 部分の 数",cut*b],["右の 部分の 数",(a-cut)*b],["ぜんぶ",total]];
      case "tens": return [["十の 束の 数",total/10],["ぜんぶ",total]];
      default: return [["ぜんぶ",total]];
    }
  };
  const parse = raw => {
    const text = raw.normalize("NFKC").trim();
    if (!text) return null;
    const match = /^(\d{1,4})\s*(?:個|こ|組|列|束|枚|まい|本|ほん|きゃく|脚|箱|はこ|つ|分)?$/u.exec(text);
    return match ? Number(match[1]) : NaN;
  };
  function numberFeedback(p, inputs) {
    const targets = fields(p);
    const values = inputs.map(parse);
    const index = targets.findIndex(([,answer],i) => answer !== values[i]);
    if (index < 0) return null;
    const [label] = targets[index], value = values[index], {kind,a,b,cut} = p;
    let message = label+"を もう一度 たしかめよう。";
    if (value == null) message = label+"を 入れよう。";
    else if (Number.isNaN(value)) message = label+"は 数字で 入れよう。";
    else if (["read","swap"].includes(kind) && index < 2 && value === targets[1-index][1]) {
      message = index === 0 ? "それは 組の数。一組の 中だけを 見よう。" : "それは 一組の 中の 数。組を かぞえよう。";
    } else if (kind === "grow" && value === a*(b+1)) message = "それは 足した 後の 全部。新しく 足した 一組だけを 見よう。";
    else if (kind === "grow" && value === b+1) message = "それは 足した 後の 組の数。ふえた 点を 見よう。";
    else if (["rows","cols"].includes(kind) && index < 2) {
      const dimension = kind === "rows" ? b : a;
      if (value === a*b) message = "それは 全部。区切りの 片方だけを かぞえよう。";
      else if (value === targets[1-index][1]) message = "それは 区切りの 反対側。聞かれた 側を 見よう。";
      else if (value === (index ? dimension-cut : cut)) message = "区切った 長さが 分かったね。その 部分の 点を 全部 かぞえよう。";
    } else if (["rows","cols"].includes(kind) && index === 2 && targets.slice(0,2).some(([,answer]) => value === answer)) {
      message = "それは 片方の 数。分けた 二つを 合わせよう。";
    } else if (kind === "tens" && value === targets[1-index][1]) {
      message = index ? "それは 十の束の 数。一束を 10 として 数えよう。" : "それは ばらで 数えた 全部。十の 束を 一つずつ 数えよう。";
    } else if (kind === "tenfold" && value === a) message = "それは かける 前の 数。それぞれの 数字を 一つ 上の 位で 読もう。";
    else if (value === a+b && kind !== "grow") message = "二つの 数を たしたね。一つ分を、組の 数だけ 合わせよう。";
    if (kind !== "zero") return {index,message,blank:value == null};
    const code = value == null ? "blank" : Number.isNaN(value) ? "format" :
      index < 2 && value === targets[1-index][1] ? "factor-role" : index === 0 ? "group-size" :
      index === 1 ? "group-count" : (a === 0 || b === 0) && value === a + b ? "zero-as-addition" : "product";
    return {index,message,blank:value == null,code};
  }
  function boardFeedback(p, model) {
    const {kind,a,b,cut} = p;
    const {size,count,mark,split,changed} = model;
    switch (kind) {
      case "read": return mark === null ? "横の 一列を おすと、しるしが つくよ。" : "";
      case "build":
        if (size === b && count === a && a !== b) return "一つ分と 組の数が 逆だよ。×の 前が 一つ分だよ。";
        if (size !== a) return "一組の 中を たしかめよう。×の 前の 数が 一つ分だよ。";
        return count === b ? "" : "組の 数を たしかめよう。×の 後の 数が 組の 数だよ。";
      case "grow": return changed ? "" : "新しい 一組を 足そう。";
      case "swap": return changed ? "" : "横から たてに、列の 向きを 切りかえよう。";
      case "rows": case "cols":
        return split === cut ? "" : split === null ? "区切りを 一つ えらぼう。" :
          "区切った 位置を たしかめよう。"+(split < cut ? "指定された 数まで、もう少し 広げよう。" : "指定された 数まで、少し もどそう。");
      case "tens": return changed ? "" : "箱の 中を 十ずつに 分けよう。";
      case "tenfold": return model.ten && model.one ? "" : "まだ 動いていない 数字を、左となりの 位に うつそう。";
      default: return "";
    }
  }
  const hints = {
    read:["一つの 列に 注目しよう。","一列の 点と、同じ 列の 数を べつべつに 数えるよ。","一列を えらび、式の 前の しかくと 結びつけよう。","別の 例。2こずつ 4列なら、2 × 4 ＝ 8。"],
    build:["×の 前と 後を 見よう。","前の 数が 一つ分。後の 数が 同じ 組の 数。","まず 一つ分を 決め、次に 同じ まとまりを 増やそう。","別の 例。3 × 2 は、3この トレイを 2つ。全部で 6こ。"],
    grow:["前から あった 組と 新しい 組を 見分けよう。","増える 数は 新しい 一組の 中の 点の 数。","「一組 足す」を おして、足した 列だけ 数えよう。","別の 例。2こずつ 3組から 4組になると、6こから 8こ。2こ 増える。"],
    swap:["点の 数を 保ったまま、列の 向きを 変えよう。","横の 一つ分は、たてで 見ると 列の 数に なるよ。","列の 向きを 変えてから、一列の 点と 列の 数を 調べよう。","別の 例。横に 4こずつ 2列。たてに 見ると 2こずつ 4列。どちらも 8こ。"],
    rows:["上から 指定の 列まで 数えよう。","どちらの 部分も、一列の 中の 数は 同じだよ。","境目を えらび、各部分の 列の 数を かけよう。","別の 例。3こずつ 6列を 4列と 2列に 分けると、12こ と 6こ。合わせて 18こ。"],
    cols:["左から 指定の 点まで 数えよう。","どちらの 部分も、列の 数は 同じだよ。","一列を 分けた 数に、それぞれ 列の 数を かけよう。","別の 例。7こずつ 3列の 一列を 4こと 3こに 分けると、12こ と 9こ。合わせて 21こ。"],
    tenfold:["一の 数字から 位を 見よう。","10倍すると、一の 数字は 十の 位へ、十の 数字は 百の 位へ。","左へ 動かした 後、空いた 一の 位には 0を 書こう。","別の 例。32 × 10。3は 百の 位へ、2は 十の 位へ。320に なる。"],
    tens:["一組を 十ずつの 束で 見よう。","まず 束の 数を かけ算で 出そう。","束の 数が 分かったら、十の 束を 1つで 10と 数えよう。","別の 例。十が 4束ずつ 2組なら 8束。全部で 80こ。"],
  };
  const expressionFor = p => {
    const {kind,a,b,cut} = p, total = a*b;
    switch (kind) {
      case "grow": return a+" × "+(b+1)+" ＝ "+(a*(b+1))+"。"+(a*(b+1))+" − "+total+" ＝ "+a;
      case "swap": return a+" × "+b+" ＝ "+b+" × "+a+" ＝ "+total;
      case "rows": return "("+a+" × "+cut+") ＋ ("+a+" × "+(b-cut)+") ＝ "+total;
      case "cols": return "("+cut+" × "+b+") ＋ ("+(a-cut)+" × "+b+") ＝ "+total;
      case "tens": return a+" × "+b+" ＝ "+total+"。十が "+(total/10)+"束。";
      case "zero": {
        const calculation = a+" × "+b+" ＝ "+total+"。";
        if (a === 0 && b === 0) return calculation+"一つ分も 組の数も 0。";
        if (a === 0) return calculation+"一つ分は 0。"+Array(b).fill("0").join(" ＋ ")+" ＝ 0。";
        if (b === 0) return calculation+a+" × 1 は "+a+"。その 一組を へらすと 0。";
        return calculation;
      }
      default: return a+" × "+b+" ＝ "+total;
    }
  };
  return {title,stages,operations,fields,parse,numberFeedback,boardFeedback,hints,expressionFor};
})();
if (typeof module !== "undefined") module.exports = MultiplyData;
