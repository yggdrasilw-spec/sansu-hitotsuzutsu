"use strict";

const minuteText = (m) => m + (m > 0 && [0,1,3,4,6,8].includes(m%10) ? "ぷん" : "ふん");
const timeText = (h, m) => m ? h + "じ " + minuteText(m) : h + "じ";
const halfText = (h, m) => h + (m ? "じはん" : "じ");
const digital = (h, m) => h + ":" + String(m).padStart(2, "0");
const nextHour = (h) => h % 12 + 1;
const priorHour = (h) => (h + 10) % 12 + 1;
const timeValues = (h, m, h2, m2) => [[h,m],[h2,m],[h,m2]];

function answer(prompt, correct, choices, visual, hints, explanation = "") {
  const options = [...new Set([correct, ...choices])].map((value) => ({ value, label: String(value) }));
  return { prompt, correct, options, visual, hints, explanation };
}

function readClock(h, m, format, minutes) {
  const values = format === digital
    ? [[h,m],[priorHour(h),m],[h,(m + 5) % 60]]
    : timeValues(h, m, nextHour(h), m === 0 ? 30 : minutes ? (m % 5 === 0 ? (m + 5) % 60 : m + 1) : 0);
  if (format === halfText && m === 0 && !minutes) values[2] = [priorHour(h),0];
  const hTip = m===0 ? "みじかい はりが さす すうじを みよう。" : "みじかい はりが とおりすぎた すうじを みよう。";
  const mTip = m % 5 === 0
    ? "ながい はりまで、5ふんずつ かぞえよう。"
    : "まえの おおきな めもりから、1ふんずつ かぞえよう。";
  const hints = format === digital
    ? ["「:」の ひだりが じ、みぎが ふんだよ。", mTip]
    : [hTip, minutes ? mTip : "ながい はりが 12なら ちょうど、6なら はん。"];
  return answer(format === digital ? "おなじ じこくを えらぼう。" : "とけいを よもう。", format(h,m),
    values.map(([hour,minute]) => format(hour,minute)), { type:"clock", h, m, showMinuteScale: minutes }, hints,
    h + "じ。" + (m ? " ながい はりは " + minuteText(m) + "。" : " ながい はりは 12。"));
}

function placeHand(h, m, half) {
  const choices = half ? [0,30] : Array.from({length:12}, (_,i)=> i*5);
  return { prompt: (half ? halfText(h,m) : timeText(h,m)) + "。ながい はりを おこう。",
    correct:m, options:choices.map((value)=>({value,label:minuteText(value)})),
    visual:{type:"hand", h, m, choices}, hints:[
      half ? "ちょうどなら 12。 はんなら 6を みよう。" : "じこくの「ふん」を みよう。",
      "12の ところが 0。おおきな めもりは 5ふんずつ。"
    ], explanation:"ながい はりを " + (m ? minuteText(m) : "12") + "の ところに おけたね。" };
}

function chooseClock(h, m) {
  return { prompt: halfText(h,m) + "の とけいは どれ？", correct:0,
    options:[{value:0,h,m},{value:1,h,m,hourOffset:0},{value:2,h:nextHour(h),m}],
    visual:{type:"none", hour:h}, hints:["ながい はりは どれも 6。みじかい はりを くらべよう。",
      h + "と " + nextHour(h) + "の あいだに ある はりを さがそう。"],
    explanation:"みじかい はりが " + h + "と " + nextHour(h) + "の あいだに あるね。" };
}

function minuteRing(n) {
  const m = n * 5;
  return answer(n + "の めもりは なんぷん？", m, [m - 5, m + 5],
    {type:"clock", h:12, m, faceOnly:true, showMinuteScale:true},
    ["めだつ めもりを みよう。", "12から みぎまわりに、5、10、15…と かぞえよう。"], minuteText(m) + "の めもりだね。");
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
  half: { title:"なんじ なんじはん", description:"ちょうどと、はんを よもう。", icon:"clock", stages:[
    ["なんじ？", i=>readClock([2,9,12][i],0,halfText,false)],
    ["なんじはん？", i=>readClock([7,12,4][i],30,halfText,false)],
    ["ながい はりを おこう", i=>placeHand([4,10,3][i],[30,0,30][i],true)],
    ["とけいを えらぼう", i=>chooseClock([2,12,8][i],30)],
    ["ちょうどと はん", i=>readClock([8,12,5][i],[0,30,0][i],halfText,false)]
  ]},
  minutes: { title:"なんじ なんぷん", description:"5ふんずつ、1ぷんずつ。", icon:"minutes", stages:[
    ["ふんの めもり", i=>minuteRing([2,5,8][i])],
    ["おおきな めもり", i=>readClock([2,7,11][i],[10,35,50][i],timeText,true)],
    ["ちいさな めもり", i=>readClock([4,12,11][i],[13,7,58][i],timeText,true)],
    ["おなじ じこく", i=>readClock([9,12,5][i],[6,3,40][i],digital,true)],
    ["ながい はりを おこう", i=>placeHand([2,8,6][i],[10,45,35][i],false)]
  ]},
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
  const hour = h => (h+variant-1)%12+1;
  const minute = m => (m+5*variant)%60;
  if (q.options[0].h) return chooseClock(hour(v.hour),30);
  switch (v.type) {
    case "clock":
      if (v.faceOnly) return minuteRing((v.m/5+variant-1)%11+1);
      if (v.showMinuteScale) {
        return readClock(hour(v.h),minute(v.m),q.correct.includes(":")?digital:timeText,true);
      }
      return readClock(hour(v.h),v.m,halfText,false);
    case "hand": return placeHand(hour(v.h),v.choices.length===2 ? (v.m+30*variant)%60 : minute(v.m),v.choices.length===2);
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
