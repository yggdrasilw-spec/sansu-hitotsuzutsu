"use strict";

const nextHour = (h) => h % 12 + 1;

function answer(prompt, correct, choices, visual, hints, explanation = "") {
  const options = [...new Set([correct, ...choices])].map((value) => ({ value, label: String(value) }));
  return { prompt, correct, options, visual, hints, explanation };
}

function counts(total, mode) {
  const tens = Math.floor(total/10);
  const ones = total % 10;
  let q;
  if (mode === "tens") {
    q = answer("10の まとまりは いくつ？", tens, [tens-1,tens+1], {type:"bundles", total},
      ["わくに はいった つぶが 10こで ひとつ。", "わくの かずを かぞえよう。"]);
  } else if (mode === "ones") {
    q = answer("ばらの つぶは いくつ？", ones, [ones-1,ones+1], {type:"bundles", total},
      ["わくの そとを みよう。", "わくに はいっていない つぶを かぞえよう。"]);
  } else if (mode === "compose") {
    q = answer("10が "+tens+"こ、1が "+ones+"こ。ぜんぶで いくつ？", total, [total-10,total+1], {type:"bundles",total},
      ["わく 1つに 10こ。", "わくの ぶんを 10ずつ かぞえて、ばらを たそう。"]);
  } else {
    q = answer("つぶは ぜんぶで なんこ？", total, [total-1,total+10], {type:"bundles", total, groupable:true},
      ["「10こで まとめる」を おして みよう。", "10の まとまりと、のこりの つぶを かぞえよう。"]);
  }
  q.visual.countMode = mode;
  q.explanation = "10が " + tens + "こ、1が " + ones + "こで " + total + "。";
  return q;
}

function placeValue(n, build) {
  const tens = Math.floor(n/10);
  const ones = n % 10;
  return build
    ? answer("十のくらいが " + tens + "、一のくらいが " + ones + "。この かずは？", n,
      [ones * 10 + tens,n + 10], {type:"places", n}, ["ひだりの わくが 十のくらい。", "ひだりから 十のくらい、一のくらいの じゅんに よもう。"])
    : answer(n + "の 一のくらいは？", ones, [(ones+1)%10,tens,(ones+2)%10], {type:"places",n,unlabeled:true},
      ["一のくらいは いちばん みぎ。","十のまとまりに はいっていない 1の かずだよ。"]);
}

function compare(values, sameTens) {
  return answer("いちばん おおきい かずは？", Math.max(...values), values,
    {type:"compare", values}, [sameTens ? "十のくらいを くらべると おなじだね。" : "まず 十のくらいを くらべよう。",
      "十のくらいが おなじなら、一のくらいを くらべよう。"]);
}

function numberLine(start, target, move = 0, spacing = 1) {
  const current = start + target * spacing;
  const correct = current + move;
  const prompt = move ? current+"より "+Math.abs(move)+(move>0?" おおきい":" ちいさい")+" かずは？" : "？の めもりの かずは？";
  return answer(prompt, correct, [correct-spacing, correct+spacing],
    {type:"line",start,target, move, spacing}, [move ? (move > 0 ? "みぎへ すすもう。" : "ひだりへ もどろう。") : "ひだりに ある かずから はじめよう。",
      move ? "めもりを 1つずつ、" + Math.abs(move) + "こ うごこう。" : "めもりを 1つずつ かぞえよう。"]);
}

function sequence(start, stride, missing) {
  const values = Array.from({length:5}, (_,i)=>start+i*stride);
  const correct = values[missing];
  return answer("？に はいる かずは？", correct, [correct-1,correct+1],
    {type:"sequence",values,missing}, ["となりあう かずを くらべよう。",
      Math.abs(stride)+"ずつ "+(stride>0?"ふえて":"へって")+" いるよ。"]);
}

function hundreds(variant) {
  if (variant === 0) return answer("10の まとまりが 10こ。ぜんぶで いくつ？", 100, [90,110], {type:"bundles",total:100},
    ["わく 1つに 10こ あるよ。","10、20…と かぞえると、10こめが 100。"]);
  if (variant === 1) return answer("100は 99より いくつ おおきい？", 1, [10,11], {type:"sequence",values:[97,98,99,100,101],missing:-1},
    ["99の となりを みよう。","となりへ 1だけ すすむと 100。"]);
  return answer("100に なるには、10の まとまりが いくつ いる？", 10, [9,11], {type:"bundles",total:100},
    ["100の まとまりを、10の まとまりに わけて みよう。","わくを 1つずつ かぞえよう。"]);
}

function fromHundred(rest) {
  const n = 100+rest;
  return answer("つぶは ぜんぶで なんこ？", n, [n+1,n+10], {type:"bundles",total:n,hundreds:true},
    ["100の まとまりが ひとつ あるよ。", "100と、のこりの " + rest + "を あわせよう。"]);
}

function arithmetic(a,b,subtract,bundled = false) {
  const symbol = subtract ? "−" : "＋";
  const correct = subtract ? a-b : a+b;
  const hint = bundled
    ? "10の まとまりだけを "+(subtract?"へらそう。":"あわせよう。")
    : "十の まとまりは そのまま。ばらを "+(subtract?"へらそう。":"ふやそう。");
  const distractor = correct >= 10 ? correct - 10 : correct + 2;
  return answer("いくつに なるかな？", correct, [correct+1,distractor], {type:"arithmetic",a,b,subtract,bundled,symbol}, [
    hint, bundled ? "まとまりの かずで けいさんして、10ずつ かぞえよう。" : "ばらだけで けいさんして、十の まとまりと あわせよう。"
  ], a + " " + symbol + " " + b + " ＝ " + correct);
}

const units = {
  numbers: { title:"おおきい かず", description:"10の まとまりから、100の さきへ。", icon:"number", stages:[
    ["10こずつ まとめよう", i=>counts([17,24,35][i],"group")],
    ["10と 1は いくつ？", i=>counts([34,60,47][i],["tens","compose","ones"][i])],
    ["十のくらいと 一のくらい", i=>placeValue([46,70,38][i],i!==1)],
    ["一のくらいを くらべよう", i=>compare([[42,49,45],[80,83,87],[61,68,64]][i],true)],
    ["おおきい かずは どちら？", i=>compare([[49,52],[74,68],[80,79]][i],false)],
    ["かずの せんを よもう", i=>numberLine([30,60,80][i],[3,4,2][i])],
    ["おおきい かず・ちいさい かず", i=>numberLine([40,60,90][i],[2,5,3][i],[3,-4,2][i])],
    ["2けたの ならびかた", i=>sequence([48,83,30][i],[1,-1,10][i],[2,3,1][i])],
    ["10が 10こで 100", hundreds],
    ["100を こえる かず", i=>fromHundred([4,10,23][i])],
    ["3けたの ならびかた", i=>sequence([98,103,117][i],[1,-1,1][i],[2,2,3][i])],
    ["十の まとまりに たそう", i=>arithmetic([30,60,80][i],[4,2,7][i],false)],
    ["2けたと 1けたを たそう", i=>arithmetic([24,51,83][i],[3,5,4][i],false)],
    ["10の まとまりの たしざん", i=>arithmetic([20,60,30][i],[30,40,50][i],false,true)],
    ["ばらを ぜんぶ ひこう", i=>arithmetic([34,58,71][i],[4,8,1][i],true)],
    ["2けたから 1けたを ひこう", i=>arithmetic([37,69,95][i],[2,4,3][i],true)],
    ["10の まとまりの ひきざん", i=>arithmetic([60,100,80][i],[20,50,30][i],true,true)]
  ]}
};

// The added question keeps the same task, with different numbers or clock hands.
function legacyVariant(q, variant) {
  const v = q.visual;
  switch (v.type) {
    case "bundles":
      if (v.hundreds) return fromHundred((v.total-100+3*variant)%28+1);
      if (v.countMode==="tens") return counts(v.total+10*variant,v.countMode);
      if (v.countMode) return counts(v.total%10+variant<10 ? v.total+variant : v.total-variant,v.countMode);
      return answer("10の まとまりが "+(10-variant)+"こ。100まで あと なんまとまり？",
        variant,[variant+1,10],{type:"bundles",total:100-10*variant},
        ["10の まとまりを みよう。","いくつ たすと、10の まとまりが 10こに なるかな。"],
        (10-variant)+"こに "+variant+"こ たすと、10こに なるね。");
    case "places": return placeValue(v.n+variant,!v.unlabeled);
    case "compare": {
      const shift = Math.max(...v.values)+10*variant>99 ? -10*variant : 10*variant;
      return compare(v.values.map(n=>n+shift),Math.floor(v.values[0]/10)===Math.floor(v.values[1]/10));
    }
    case "line": return numberLine(v.start+variant*v.spacing,v.target,v.move,v.spacing);
    case "sequence":
      if (v.missing<0) return numberLine(96+variant,99-(96+variant));
      return sequence(v.values[0]+variant*(Math.abs(v.values[1]-v.values[0])),v.values[1]-v.values[0],v.missing);
    case "arithmetic": {
      if (v.bundled) {
        const shift = v.a+(v.subtract?0:v.b)+10*variant>100 ? -10*variant : 10*variant;
        return arithmetic(v.a+shift,v.b,v.subtract,true);
      }
      const tens = 10*((Math.floor(v.a/10)-2+variant)%8+2);
      const removeAll = v.subtract && v.a%10===v.b;
      const ones = removeAll ? (v.b+variant-1)%9+1 : v.a%10;
      return arithmetic(tens+ones,removeAll?ones:v.b,v.subtract);
    }
  }
}
