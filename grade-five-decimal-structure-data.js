"use strict";

const GradeFiveDecimalStructureData = (() => {
  const scaleTopic="s5-scale-tenth";
  const placeTopic=scaleTopic;
  const names={3:"千",2:"百",1:"十",0:"一",[-1]:"十分の一",[-2]:"百分の一",[-3]:"千分の一",[-4]:"一万分の一",[-5]:"十万分の一",4:"万",5:"十万"};
  const rotate=(options,seed)=>options.map((_,i)=>options[(i+seed)%options.length]);
  const choice=(answer,options,seed)=>({answer,choices:rotate(options,seed)});
  function digits(value) {
    const [whole,fraction=""]=value.split(".");
    return [...whole+fraction].map((digit,i)=>({digit,power:whole.length-1-i}));
  }
  function valueAt(value,shift) {
    const [whole,fraction=""]=value.split(".");
    const all=whole+fraction;
    const point=whole.length+shift;
    const before=point<=0?"0":all.slice(0,point).padEnd(point,"0");
    const after=(point<0?"0".repeat(-point)+all:all.slice(point)).replace(/0+$/,"");
    return before.replace(/^0+(?=\d)/,"")+(after?"."+after:"");
  }
  const hints={
    "decimal-place":["小数点を見つけて、一の位から見よう。","小数点のすぐ右は 十分の一の位。その右は 百分の一の位。","数字が同じでも、書いてある位で大きさが決まるよ。","別の例。9.47の4は十分の一の位、7は百分の一の位。"],
    "decimal-value":["その数字が何の位にあるかを先に見よう。","十分の一の位なら、数字が0.1いくつ分かを表すよ。","百分の一の位の4は、0.01が4つで0.04だよ。","別の例。18.72の7が表す大きさは0.7。"],
    "decimal-build":["一の位、十分の一の位、百分の一の位を 順に見よう。","途中の位に何もないときも、位を空けたままにはできないよ。","0を必要な位に入れて、小数点と各数字の場所を保とう。","別の例。6と0.02で6.02。6.2にすると2の位が変わるよ。"],
    "decimal-move":["小数点の位置は位取り表で固定。数字のまとまりを動かそう。","10倍は、数字を左へ1つ上の位に。1/10は右へ1つ下の位に。","100倍なら左へ2位、1/100なら右へ2位へ動かす。","別の例。4.6を10倍すると46、1/10にすると0.46。"],
    "decimal-scale":["いくつ分大きくするか、小さくするかを見よう。","10倍は1位上げる。1/10は1位下げる。","空いた一の位などに0を入れ、小数点と数字の位をそろえよう。","別の例。0.35の100倍は35、1/10は0.035。"],
    "decimal-reverse":["元の数と、変わった後の数の大きさをくらべよう。","同じ数字が一の位から十の位に移ると10倍。逆は1/10。","何位変わったかで、10倍・100倍または1/10・1/100を区別する。","別の例。7.4から0.074は右へ2つの位なので1/100。"],
    "decimal-compare":["小数点をそろえて、左の位から比べよう。","小数点以下の桁数が違うときは、右端に0を補って同じ位を比べられるよ。","最初に違う位の数字が大きい方が、数全体でも大きいよ。","別の例。0.8と0.76は、0.80と0.76として比べると0.8が大きい。"],
  };
  const scaleNames={[-3]:"1/1000",[-2]:"1/100",[-1]:"1/10",1:"10倍",2:"100倍",3:"1000倍"};
  const values=["3.06","14.7","0.95","8.04","26.9","4.57","0.48","53.2","7.08","2.31","0.66","16.5","0.73","35.8","6.25","21.3"];
  const transfer=["9.12","17.63","0.82","6.39","24.8","5.37","0.19","48.2","3.79","51.6","7.24","28.4","1.97","0.37","67.5","4.93"];
  const support=["5.19","28.6","0.47","9.08","31.5","6.79","0.26","41.3","2.09","4.71","0.59","13.4","0.86","36.7","8.42","22.8"];
  const retry=["7.19","18.3","0.98","9.64","29.6","5.83","0.31","52.1","2.54","4.89","0.67","15.7","0.74","30.8","8.62","23.5"];
  const operands=(seed,mode)=>{
    const pool=mode==="transfer"?transfer:mode==="practice"?support:mode==="retry"?retry:values;
    return pool[seed%pool.length];
  };
  const modeOffset={base:0,practice:1,retry:2,transfer:3};
  const numeric=(answer)=>({answer:Number(answer),unit:"小数"});
  function question(kind,seed,mode) {
    const solo=mode==="transfer";
    if(kind==="decimal-build") {
      const a=1+modeOffset[mode]*10+seed%8,b=1+Math.floor(seed/3)%8;
      const value=a+".0"+b;
      return {kind,model:{family:"decimal-structure",kind,source:value},
        story:"一の位が "+a+"、十分の一の位が 0、百分の一の位が "+b+"。",prompt:"この数を 小数で書こう。",...numeric(value)};
    }
    if(kind==="decimal-compare") {
      const tenth=2+seed%7, hundredth=1+seed%8, a=modeOffset[mode]+"."+tenth, b=seed%4===0?a+"0":modeOffset[mode]+"."+(tenth-(seed%2))+hundredth;
      return {kind,model:solo?null:{family:"decimal-structure",kind,source:a,other:b},
        story:"二つの数は "+a+" と "+b+"。",prompt:"大きい数は どちら？ 同じなら「同じ」を選ぼう。",...choice(Number(a)===Number(b)?"同じ":Number(a)>Number(b)?a:b,[a,b,"同じ"],seed)};
    }
    const source=operands(seed,mode);
    const m={family:"decimal-structure",kind,source};
    if(kind==="decimal-place"||kind==="decimal-value") {
      const usable=digits(source).filter(t=>t.digit!=="0");
      const token=usable[seed%usable.length];
      const occurrence=token.power>=0?"左から "+(Math.max(...digits(source).map(t=>t.power))-token.power+1)+"番目":"小数点の右 "+(-token.power)+"番目";
      const story="数は "+source+"。"+occurrence+"の数字は "+token.digit+"。";
      if(kind==="decimal-value") return {kind,model:{...m,highlight:token.power},story,
        prompt:"この "+token.digit+" が表す 大きさはいくつ？",...numeric(valueAt(token.digit,token.power))};
      const answer=names[token.power]+"の位";
      return {kind,model:{...m,highlight:token.power},story,prompt:"この "+token.digit+" は どの位？",
        ...choice(answer,[answer,...["一の位","十分の一の位","百分の一の位","十の位"].filter(x=>x!==answer).slice(0,2)],seed)};
    }
    const shift=kind==="decimal-move"?[1,-1,2,-2][((seed-1)%4+4)%4]:[1,-1,2,-2,3,-3][seed%6];
    const label=scaleNames[shift];
    if(kind==="decimal-reverse") {
      const target=valueAt(source,shift);
      return {kind,model:solo?null:{...m,other:target},story:source+" が "+target+" に変わったよ。",prompt:"元の数の何倍、または何分の一？",
        ...choice(label,Object.values(scaleNames),seed)};
    }
    const control=kind==="decimal-move"?kind:undefined;
    return {kind,control,guided:control&&seed===1&&mode==="base",model:{...m,shift},
      story:"元の数は "+source+"。",prompt:control?"数字を動かして "+(shift<0?label+"の数":label)+" にしよう。":
        "元の数の "+(shift<0?label:" "+label)+" は いくつ？",...numeric(valueAt(source,shift))};
  }

  function course(title,entries,make) {
    return {title,stages:entries.map(([kind,title,topics,count,seed])=>{
      const stage={kind,title,topics,count,seed,solo:kind.endsWith("-review")};
      return {...stage,rows:Array.from({length:count},(_,i)=>make(stage,i))};
    })};
  }
  const decimalStages=[
    ["decimal-move","数字を位取り表で動かす",[scaleTopic],4,1],
    ["decimal-place","小数の数字が入る位を見つける",[placeTopic],4,5],
    ["decimal-value","数字が表す大きさを考える",[placeTopic],4,14],
    ["decimal-build","空いた位に0を入れて書く",[placeTopic],4,9],
    ["decimal-scale","10倍・100倍・1000倍とその逆",[scaleTopic],6,12],
    ["decimal-reverse","数字の位から変化の向きを読む",[scaleTopic],4,18],
    ["decimal-compare","小数点をそろえて比べる",[placeTopic],4,23],
    ["decimal-review","別の小数で位のきまりを確かめる",[scaleTopic],5,31],
  ];
  const decimalReview=["decimal-place","decimal-scale","decimal-reverse","decimal-compare","decimal-value"];
  const mulCalc="s5-dec-mul", mulMeaning="tb-f5-dec-mul-meaning", mulProperties="tb-o5-dec-properties";
  const mulPairs=[["2.4","1.3"],["0.6","0.7"],["4.05","1.4"],["3.7","2.6"],["1.8","0.45"],["6.3","0.8"],["0.04","0.9"],["2.25","0.4"],["12.1","0.3"],["3.5","1.6"],["0.7","0.04"],["5.28","2.4"],["7.7","0.2"],["2.3","1.5"],["0.35","0.8"],["4.6","1.1"]];
  const mulTransfer=[["0.45","1.6"],["3.9","0.8"],["6.84","2.2"],["0.36","0.7"],["1.15","0.6"],["9.1","1.9"],["3.52","0.5"],["4.4","2.9"],["0.48","0.5"],["1.07","1.1"],["3.8","0.25"],["2.5","0.14"],["6.12","0.1"],["0.13","1.9"],["1.25","0.48"],["2.44","0.7"]];
  const mulSupport=[["3.1","0.12"],["2.1","0.17"],["4.8","0.19"],["5.3","0.21"],["1.49","0.13"],["7.1","0.18"],["0.67","0.22"],["4.71","0.23"],["5.92","0.26"],["2.98","0.27"],["0.84","0.29"],["8.93","0.31"],["7.34","0.32"],["3.47","0.34"],["0.58","0.37"],["6.27","0.39"]];
  const mulRetry=[["2.07","1.61"],["1.97","1.62"],["4.29","1.64"],["3.25","1.65"],["4.74","1.67"],["0.94","1.68"],["8.34","1.71"],["3.37","1.72"],["6.73","1.73"],["7.34","1.74"],["0.81","1.75"],["5.39","1.76"],["4.12","1.77"],["9.34","1.78"],["0.24","1.79"],["3.14","1.81"]];
  const decimalPlaces=s=>s.split(".")[1]?.length||0;
  const coefficient=s=>Number(s.replace(".",""));
  const product=(a,b)=>valueAt(String(coefficient(a)*coefficient(b)),-(decimalPlaces(a)+decimalPlaces(b)));

  Object.assign(hints,{
    "mul-integerize":["小数点の右に数字が何けたあるかを数えよう。","10倍で、数字を1位ずつ上げる。","小数が2けたなら100倍すると整数になる。","別の例。5.27は100倍して527になる。"],
    "mul-build":["二つの数を一つずつ整数にしよう。","左の数を何倍、右の数を何倍したかを別々に数える。","整数の積を、二つを合わせて拡大した分だけ戻そう。","別の例。0.8×0.9は 8×9=72。積を1/100に戻すと0.72。"],
    "mul-partial":["整数に直した右の数の、十の位の数字を見よう。","十の位の2は2ではなく20を表す。","1けた目の積と十の位の積は、位をそろえてたそう。","別の例。52×23の十の位からの部分積は52×20=1040。"],
    "mul-restore":["元の二つの小数で、右にあったけたを別々に数える。","10倍と100倍なら、積は1000倍に広がっている。","二つの小数のけた数を足したぶんだけ、積の位を下げよう。","別の例。整数の積168を1/1000に戻すと0.168。"],
    "mul-estimate":["右の数が1より小さいか、1と同じか、大きいかを見よう。","正の数の0.5倍は半分。1倍は同じ。1より大きい倍なら広がる。","見当をつけると、小数点の置き違いに気付けるよ。","別の例。7.4×0.2は7.4より小さい。0をかければ積は0。"],
    "mul-property":["右の数を、たして元の数になる二つに分けよう。","それぞれに同じ左の数をかける。","二つの積を最後にたすと、元の式の積と同じになる。","別の例。4.4×1.2＝4.4×1＋4.4×0.2。"],
    "mul-product":["求めるのは元の小数どうしの積だね。","整数の積を計算してから、広げたぶんの位を戻す。","1未満では小数点の前に0を書く。末尾の0を取っても同じ値。","別の例。0.7×0.4は28を1/100に戻して0.28。"],
  });

  function multiply(kind,seed,mode) {
    const solo=mode==="transfer";
    const pairs=solo?mulTransfer:mode==="practice"?mulSupport:mode==="retry"?mulRetry:mulPairs;
    const [a,b]=pairs[seed%pairs.length], da=decimalPlaces(a), db=decimalPlaces(b);
    const x=coefficient(a), y=coefficient(b);
    const model={family:"decimal-structure",kind,a,b,da,db,x,y};
    const story="式は "+a+" × "+b+"。";
    const answer=product(a,b);
    if(kind==="mul-build") return {kind,model,story,control:kind,guided:seed===1&&mode==="base",
      prompt:"二つを整数にしてかけ、積の位を戻そう。",...numeric(answer)};
    if(kind==="mul-integerize") {
      const left=seed%2===0;
      return {kind,model,story,prompt:(left?a:b)+" を "+10**(left?da:db)+"倍すると、どんな整数？",
        answer:left?x:y,unit:"整数"};
    }
    if(kind==="mul-partial") {
      const first=12+seed+(solo?100:0), second=[13,24,32,41,53,62,74,81][seed%8];
      return {kind,model:{...model,x:first,y:second},story:"小数を整数に直したあとの 式は "+first+" × "+second+"。",
        prompt:second+" の十の位からできる 部分積はいくつ？",answer:first*Math.floor(second/10)*10,unit:"整数"};
    }
    if(kind==="mul-restore") return {kind,model:solo?null:model,story:story+" 整数に直した積は "+x*y+"。",
      prompt:"位を戻した 元の積はいくつ？",...numeric(answer)};
    if(kind==="mul-estimate") {
      const right=["0.6","1","1.5","0"][seed%4];
      const left=mode==="base"&&seed===24?"0":a;
      const ans=left==="0"||right==="1"?"同じ":Number(right)<1?"小さい":"大きい";
      return {kind,story:"式は "+left+" × "+right+"。",prompt:"積は、左の数 "+left+" とくらべて？",
        ...choice(ans,["小さい","同じ","大きい"],seed)};
    }
    if(kind==="mul-property") {
      const initial=2+(solo?10:0)+seed%7, tenths=1+seed%8, part="0."+tenths;
      const base="1."+tenths;
      const yes=initial+" × 1 ＋ "+initial+" × "+part;
      return {kind,story:"式は "+initial+" × "+base+"。右の数を 1と "+part+" に分けたよ。",
        prompt:"同じ積を表す 式はどれ？",...choice(yes,[yes,initial+" × 1 ＋ "+part,"1 ＋ "+initial+" × "+part],seed)};
    }
    return {kind,model:solo?null:model,story:seed%2===0?story:"1 mのリボンの重さは "+a+" g。"+b+" m の同じリボンを量るよ。",
      prompt:seed%2===0?"積はいくつ？":"重さは何 g？",...numeric(answer),unit:seed%2===0?"小数":"g"};
  }
  const mulStages=[
    ["mul-build","整数にしてかけ、積の位を戻す",[mulCalc],4,1],
    ["mul-integerize","小数を整数に直す倍率",[mulCalc],4,9],
    ["mul-partial","筆算で十の位の部分積を作る",[mulCalc],4,13],
    ["mul-restore","積の小数点の位置を決める",[mulCalc],4,17],
    ["mul-estimate","積の大きさに見当をつける",[mulMeaning,mulCalc],5,20],
    ["mul-property","分けてかけても積は同じ",[mulProperties],4,25],
    ["mul-product","小数の積を計算する",[mulCalc],4,31],
    ["mul-review","別の計算でかけ算を確かめる",[mulCalc,mulProperties],5,40],
  ];
  const mulReview=["mul-product","mul-partial","mul-restore","mul-property","mul-product"];

  function itemFor(stage,index,offset=0) {
    const kind=stage.kind==="decimal-review"?decimalReview[index]:stage.kind==="mul-review"?mulReview[index]:stage.kind;
    const seed=stage.seed+index+offset;
    const mode=stage.solo?"transfer":offset===13?"practice":offset===39?"retry":"base";
    return kind.startsWith("mul-")?multiply(kind,seed,mode):question(kind,seed,mode);
  }
  const variant=(stage,index,recovery)=>itemFor(stage,index,recovery==="practice"?13:39);
  const courses={
    "decimal-structure":course("整数と小数",decimalStages,itemFor),
    "decimal-multiplication":course("小数のかけ算",mulStages,itemFor),
  };
  return {courses,hints,variant,digits,valueAt,names,product,decimalPlaces,coefficient};
})();
if(typeof module!=="undefined") module.exports=GradeFiveDecimalStructureData;
