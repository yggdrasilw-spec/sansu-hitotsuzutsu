"use strict";

const GradeFourData = (() => {
  const perpendicular = "tb-g4-parallel-perp";
  const quadrilaterals = "tb-g4-quadrilaterals";
  const diagonals = "tb-g4-quad-properties";
  const squareUnit = "tb-me4-area-unit";
  const rectangle = "s4-area";
  const fields = "tb-me4-area-a-ha";
  const letters = ["ア", "イ", "ウ"];
  const relation = ["垂直", "平行", "どちらでもない"];
  const shapes = ["台形", "平行四辺形", "どちらでもない"];
  const units = ["cm²", "m²", "km²"];

  const add = ([x,y], [dx,dy]) => [x+dx,y+dy];
  const times = ([x,y], n) => [x*n,y*n];
  const cross = ([a,b], [c,d]) => a*d-b*c;
  const subtract = ([a,b], [c,d]) => [a-c,b-d];
  const sides = points => points.map((point,i) => subtract(points[(i+1)%points.length],point));
  const shift = ([x,y], turn) => turn % 2 ? [-y,x] : [x,y];
  const number = (prompt, answer, unit, picture, clue, reason) => ({prompt,answer,unit,picture,clue,reason});
  const choose = (prompt, answer, options, picture, clue, reason) => ({prompt,answer,options,picture,clue,reason});

  function lines(seed, family) {
    const type = family === "all" ? Math.floor(seed/3) % 3 : (seed % 2 ? 2 : family === "parallel" ? 1 : 0);
    const vectors = [[4,2],[4,-2],[3,0],[2,4],[4,0],[3,1],[2,0],[3,-2],[3,2],[4,-3],[5,1]];
    const base = shift(vectors[seed],family === "parallel" ? 1 : 0);
    const other = type === 0 ? [-base[1],base[0]] : type === 1 ? base : [base[0], base[1]+2];
    const center = type === 1 ? times([-base[1],base[0]],0.55) : [0,0];
    const segments = [[times(base,-1),base], [add(center,times(other,-0.85)),add(center,times(other,0.85))]];
    return choose(family === "perpendicular" ? "2本の 直線は 垂直ですか？" :
      family === "parallel" ? "2本の 直線は 平行ですか？" : "2本の 直線の 関係を えらぼう。",
      family === "all" ? type : Number(type === 2), family === "all" ? relation : [family === "parallel" ? "平行" : "垂直","ちがう"],
      {kind:"lines",segments}, family === "parallel" ? "2本の 線の 向きと 間の はばに 注目しよう。" :
      "線が 交わる ところに 注目しよう。",
      ["交わって できる 角が 直角なので、2本の 直線は 垂直です。",
        "向きが そろい、間の はばが 同じ ままなので、2本の 直線は 平行です。",
        "2本の 線は ななめに 交わり、そこで 直角も できないので、どちらでも ありません。"][type]);
  }

  function draw(seed, parallel, review=false) {
    const vector = shift([[2,1],[2,-1],[1,2],[1,-2],[2,1],[2,-1],[1,2],[1,-2],[2,1],[1,-2]][seed], parallel ? 1 : 0);
    const base = review ? [vector[0],-vector[1]] : vector;
    const origin = [seed % 5 - 2, Math.floor(seed / 5) * 2 - 1 + Number(review)];
    const target = parallel ? base : [-base[1],base[0]];
    const candidates = [target, parallel ? [-base[1],base[0]] : base, [target[0]+1,target[1]]];
    const answer = seed % 3;
    const endpoints = letters.map((_,i) => add(origin,candidates[(i-answer+3)%3]));
    const midpoint = parallel ? add(origin,[-base[1],base[0]]) : origin;
    return choose("Pから 線を 引きます。青い 線と "+(parallel ? "平行" : "垂直")+"に なる 点は どれ？",answer,letters,
      {kind:"draw",segments:[[subtract(midpoint,base),add(midpoint,base)]],origin,endpoints,parallel,base},
      "Pを たしかめ、そこから それぞれの 点へ 引ける 線を 見よう。",
      "Pから "+letters[answer]+"へ 結ぶと、青い 線と "+(parallel ? "同じ 向きに なります。" : "直角に 交わります。"));
  }

  const quadSamples = [
    [[0,0],[5,0],[4,3],[1,3]], [[0,0],[5,0],[7,3],[2,3]], [[0,0],[5,1],[4,4],[-1,4]],
    [[0,0],[6,0],[5,4],[2,4]], [[0,0],[4,0],[5,5],[1,5]], [[0,0],[5,0],[4,2],[1,4]],
    [[0,0],[5,0],[3,4],[-1,4]], [[0,0],[4,0],[6,4],[2,4]], [[0,0],[6,1],[3,5],[-2,2]],
    [[0,0],[4,0],[3,3],[0,3]],
  ];
  const rhombi = [
    [[3,4],[3,-4]],[[4,3],[4,-3]],[[1,3],[3,1]],[[1,4],[4,-1]],[[5,0],[3,4]],
    [[5,0],[4,3]],[[2,1],[2,-1]],[[3,1],[3,-1]],[[4,1],[4,-1]],[[1,2],[1,-2]],
  ];

  function quadrilateral(seed, classify, review=false) {
    const points = quadSamples[seed].map(([x,y]) => shift([review ? -x : x,y],Math.floor(seed/3)));
    const edge = sides(points);
    const pairs = Number(cross(edge[0],edge[2]) === 0) + Number(cross(edge[1],edge[3]) === 0);
    const explanation = "向かい合う 辺を 2組 しらべると、平行なのは "+pairs+"組です。";
    return choose(classify ? "平行な 辺の 組を 見て、四角形の 名前を えらぼう。" :
      "向かい合う 辺で、平行な 組は いくつ？",classify ? [2,0,1][pairs] : pairs,
    classify ? shapes : ["0組","1組","2組"],{kind:"quad",points,property:"parallel"},
    "ABと CD、BCと DAを それぞれ くらべよう。",
    explanation+(classify && pairs ? " だから "+shapes[pairs-1]+"です。" : ""));
  }

  function rhombus(seed, diagonal) {
    const equal = seed % 3 !== 1;
    const [a,original] = rhombi[seed];
    const b = equal ? original : times([-a[1],a[0]],1.5);
    const points = [[0,0],a,add(a,b),b];
    const options = diagonal ? ["直角","直角 いがい"] : ["4本とも 同じ","4本とも 同じでは ない"];
    return choose(diagonal ? "対角線 ACと BDは、どんな 角で 交わりますか？" : "4本の 辺の 長さを くらべよう。",
      Number(!equal),options,{kind:"quad",points,property:diagonal ? "diagonal" : "sides"},
      diagonal ? "向かい合う 頂点どうしを 結んだ 線を 見よう。" : "向かい合う 辺だけでなく、となりの 辺も 見よう。",
      diagonal ? (equal ? "この ひし形の 2本の 対角線は、直角に 交わります。" :
        "この 長方形の 対角線は、直角に 交わりません。") :
        (equal ? "4本の 辺の 長さが すべて 同じなので、ひし形です。" :
        "向かい合う 辺の 長さは 同じですが、となりの 辺の 長さが ちがいます。"));
  }

  function gridCount(seed) {
    const width = 3+seed%4;
    const height = 2+Math.floor(seed/4);
    const cut = seed%3===0 ? 0 : 1+seed%2;
    const area = width*height-cut;
    return number("色の ついた 部分は 何 cm²？",area,"cm²",
      {kind:"tiles",width,height,cut,cutHeight:1},"1辺が 1 cmの 正方形で 数えよう。",
      "1 cm²の マスが "+area+"こ あるので、面積は "+area+" cm²です。");
  }

  function halfCells(seed) {
    const n = 2+seed;
    return number("三角形の 色の 部分は 何 cm²？",n,"cm²",
      {kind:"half",width:n,height:2},"ななめに 切れた マスも、いくつ分か 考えよう。",
      "同じ 三角形を もう一つ かさねずに 合わせると "+n+"×2の 長方形。半分は "+n+" cm²です。");
  }

  function areaRectangle(seed, form) {
    const w = form==="square" ? 3+seed : 3+seed%5;
    const h = form==="square" ? w : 2+Math.floor(seed/5);
    const picture = {kind:"rectangle",width:w,height:h,grid:form==="rows",unknown:form==="inverse"};
    const area = w*h;
    if (form === "inverse") return number("面積は "+area+" cm²。横の 長さは 何 cm？",w,"cm",picture,
      "面積を、たての 長さで わると 何が わかるかな？",
      area+"÷"+h+"＝"+w+"。横は "+w+" cmです。");
    return number("面積は 何 cm²？",area,"cm²",picture,form==="rows" ?
      "1列に 何マス、同じ 列が いくつ あるかな？" : "たてと 横、両方の 長さを 使おう。",
      h+"×"+w+"＝"+area+"。面積は "+area+" cm²です。");
  }

  function composite(seed, mode, review=false) {
    const w = 5+seed%5+(review ? 5 : 0);
    const h = 4+Math.floor(seed/5);
    const c = 2+seed%3;
    const t = 2;
    const picture = {kind:"composite",width:w,height:h,cut:c,cutHeight:t,mode};
    if (mode === "seam") {
      const names=["たての 線","横の 線","ななめの 線"];
      const lines=names.map((_,i)=>(i+seed)%names.length);
      const accept=lines.flatMap((line,i)=>line<2 ? [i] : []);
      return {...choose("L字を 2つの 長方形に 分ける 線を 一つ えらぼう。",accept[0],lines.map(i=>names[i]),
        {...picture,lines},"内側に へこんだ 角から、上下と 左右の 辺を 見よう。",
        "へこんだ 角から 下へ 引いても、左へ 引いても、2つの 長方形に 分けられます。"),accept};
    }
    const area = w*h-c*t;
    return number("L字の 部分は 何 cm²？",area,"cm²",picture,mode==="subtract" ?
      "外側を 長方形に した とき、色が ついていない すき間は 何 cm²？" :
      "線で 分けた 2つの 長方形の 面積を 使おう。",
      mode==="subtract" ? w+"×"+h+"−"+c+"×"+t+"＝"+area+"。" :
        (w-c)+"×"+h+"＋"+c+"×"+(h-t)+"＝"+area+"。");
  }

  function unitChoice(seed) {
    const contexts = ["切手","遊び場","島","名札","庭","湖","はがき","体育館","市","付せん"];
    const answer = seed%3;
    const value = [6,180,38,45,54,28,150,432,57,56][seed];
    return choose(contexts[seed]+"の 面積は "+value+"。合う たんいは どれ？",answer,units,undefined,
      "その 広さに 合う 1辺の 長さを 考えよう。",
      "1辺が "+["1 cm","1 m","1 km"][answer]+"の 正方形を 1つ分と するので、"+units[answer]+"が 合います。");
  }

  function conversion(seed, family, review=false) {
    const formats = family === "field" ? [["ha","a",100],["a","m²",100]] :
      [["m²","cm²",10000],["km²","m²",1000000]];
    const [from,to,factor] = formats[seed%2];
    const reverse = seed>=4 && seed%3 !== 0;
    const n = 2+seed+(review ? 12 : 0);
    const [given,wanted,value,answer] = reverse ? [to,from,n*factor,n] : [from,to,n,n*factor];
    const edge = family === "field" ? "10こが たてに 10列に なる" :
      (factor === 10000 ? "100×100" : "1000×1000");
    return number(value+" "+given+" は 何 "+wanted+"？",answer,wanted,{kind:"convert",from,to,factor,family,reverse},
      "1 "+from+"に 何 "+to+"が 入るか たしかめよう。",
      "1 "+from+"は "+factor+" "+to+"。"+edge+"と 考え、"+(reverse ? "わります。" : "かけます。"));
  }

  function workedExample(stage, question) {
    const picture = question.picture;
    if (picture?.kind === "convert" && stage.solo) {
      // Take one large square as the example, keeping the item's units and direction.
      const {from,to,factor,reverse} = picture;
      const given = reverse ? factor+" "+to : "1 "+from;
      const wanted = reverse ? from : to;
      const side = Math.sqrt(factor);
      return {
        prompt:given+" は 何 "+wanted+"？",
        reason:"横に "+side+"こ、たてに "+side+"列。"+side+"×"+side+"＝"+factor+
          " なので、1 "+from+"は "+factor+" "+to+"です。"+
          (reverse ? factor+"÷"+factor+"＝1。答えは 1 "+from+"です。" : ""),
      };
    }
    return stage.examples?.[picture?.kind] || stage.example;
  }

  function stage(title, topics, build, intro=null) {
    const rows = Array.from({length:9},(_,seed) => build(seed));
    return {title,topics,questions:rows.slice(0,3),retries:[rows.slice(3,6),rows.slice(6)],example:build(9),intro};
  }

  const courses = {
    "parallel-shapes": {
      title:"垂直、平行と四角形",
      prerequisite:["長方形と正方形","rectangle"],
      stages:[
        stage("直角の かどを あてて 垂直を 見つける",[perpendicular], n=>lines(n,"perpendicular"),lines(10,"perpendicular")),
        stage("同じ 向きに 進む 平行な 線を 見つける",[perpendicular], n=>lines(n,"parallel")),
        stage("点を えらんで 垂直な 線を 引く",[perpendicular], n=>draw(n,false)),
        stage("点を えらんで 平行な 線を 引く",[perpendicular], n=>draw(n,true)),
        stage("四角形の 平行な 辺を 数える",[quadrilaterals], n=>quadrilateral(n,false)),
        stage("台形と 平行四辺形を 分ける",[quadrilaterals], n=>quadrilateral(n,true)),
        stage("ひし形の 4本の 辺を くらべる",[quadrilaterals], n=>rhombus(n,false)),
        stage("ひし形の 対角線を たしかめる",[diagonals], n=>rhombus(n,true)),
        stage("自分で 垂直・平行と 四角形を たしかめる",[perpendicular,quadrilaterals],
          n=>n%3===0 ? lines(n,"all") : n%3===1 ? draw((n+3)%10,true,true) : quadrilateral((n+7)%10,true,true)),
      ],
    },
    "area-measure": {
      title:"面積のはかり方と表し方",
      prerequisite:["かけ算九九","kuku"],
      stages:[
        stage("1 cm²の 正方形で 面積を はかる",[squareUnit], gridCount,
          number("1辺が 1 cmの マスに、一つずつ 印を つけよう。",4,"cm²",
            {kind:"tiles",width:2,height:2,cut:0,cutHeight:1},"1マスが 1 cm²です。",
            "1 cm²の マスが 4こ。面積は 4 cm²です。")),
        stage("三角形を 合わせて 正方形の 数で はかる",[squareUnit],halfCells),
        stage("長方形の マスを 列ごとに 数える",[rectangle,"tb-x4-formula"],n=>areaRectangle(n,"rows")),
        stage("正方形の 1辺から 面積を もとめる",[rectangle],n=>areaRectangle(n,"square")),
        stage("面積から 長方形の 1辺を もとめる",[rectangle],n=>areaRectangle(n,"inverse")),
        stage("L字を 長方形に 分ける 線を 引く",[rectangle],n=>composite(n,"seam")),
        stage("2つの 長方形の 面積を 合わせる",[rectangle],n=>composite(n,"sum")),
        stage("大きな 長方形から すき間を ひく",[rectangle],n=>composite(n,"subtract")),
        stage("cm²、m²、km²を 使い分ける",[squareUnit],unitChoice),
        stage("平方の たんいを なおす",[squareUnit],n=>conversion(n,"square")),
        stage("aと haで 広い 土地の 面積を 表す",[fields],n=>conversion(n,"field")),
        stage("自分で 面積を たしかめる",[rectangle,squareUnit,fields],
          n=>n%3===0 ? composite((n+2)%10,"sum",true) : n%3===1 ? conversion((n+4)%10,"square",true) : conversion((n+1)%10,"field",true)),
      ],
    },
  };
  Object.values(courses).forEach(course => { course.stages.at(-1).solo = true; });
  courses["parallel-shapes"].stages.at(-1).examples = {
    draw:draw(9,true,true),
    quad:quadrilateral(3,true,true),
  };

  function issue(question, value) {
    if (value == null || String(value).trim()==="") return question.options ? "pick" : "blank";
    if (question.options) return (question.accept || [question.answer]).includes(value) ? "" : "wrong";
    const digits = String(value).normalize("NFKC").trim();
    if (!/^(?:\d+|\d{1,3}(?:,\d{3})+)$/.test(digits)) return "format";
    return Number(digits.replaceAll(",",""))===question.answer ? "" : "wrong";
  }

  return {courses,issue,cross,subtract,sides,workedExample};
})();
if (typeof module === "object") module.exports = GradeFourData;
