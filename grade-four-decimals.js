"use strict";

const GradeFourDecimals = (() => {
  const relative="tb-f4-dec-relative", times="tb-f4-dec-times", addsub="tb-f4-dec-addsub";
  const places=["一","十分の一","百分の一","千分の一"];
  const sizes=[1000,100,10,1];
  const mill=(n,precision=0) => {
    const [whole,decimal]=String(n).padStart(4,"0").replace(/(\d{3})$/,".$1").split(".");
    const clean=decimal.replace(/0+$/,"").padEnd(precision,"0");
    return clean ? Number(whole)+"."+clean : String(Number(whole));
  };
  function parseMillis(input) {
    const text=String(input).normalize("NFKC").trim();
    if(!/^(?:\d+(?:\.\d+)?|\.\d+)$/.test(text)) return null;
    const [whole,raw=""]=text.split(".");
    const digits=raw.replace(/0+$/,"");
    if(digits.length>3 || whole.length>13) return null;
    return BigInt(whole||"0")*1000n+BigInt(digits.padEnd(3,"0"));
  }
  const question=(model,steps)=>({model,steps});
  const answer=(kind,prompt,value,clue,why,extra={})=>({kind,prompt,answer:value,clue,why,...extra});
  const exact=(kind,prompt,value,clue,why,extra={})=>answer(kind,prompt,mill(value),clue,why,{decimal:true,milli:true,...extra});
  const choose=(kind,prompt,options,value,clue,why,extra={})=>answer(kind,prompt,value,clue,why,{options,...extra});
  const slider=(kind,prompt,value,range,clue,why)=>answer(kind,prompt,value,clue,why,{range});
  const split=number=>sizes.map(size=>Math.floor(number/size)%10);
  const positionNames=places.map(name=>name+"の 位");
  const groups=[2,5,7,4,6,8,3,9,1,5];
  const others=[4,3,9,1,8,5,6,2,7,4];
  const digit=(seed,shift=0)=>groups[(seed+shift)%groups.length];
  const placeTip="小数点の すぐ 右から、十分の一、百分の一、千分の一の 位です。";
  const unitTip="同じ 大きさの まとまりを 数えよう。";
  const placeWhy=(index,value)=>positionNames[index]+"は "+value+"です。";

  function partition(seed,index) {
    const n=digit(seed,index), unit=sizes[index], previous=sizes[index-1];
    const model={kind:"g4dec-partition",n,unit,previous,index};
    return question(model,[
      slider("dec-fill",mill(previous)+"を 10等分した うち、"+n+"つ分を ぬろう。",n,
        {min:0,max:10,initial:0,label:"ぬる ますの 数",unit:"こ",show:true},
        "同じ 大きさの ますを 左から 数えよう。",n+"つ分を ぬったね。"),
      exact("dec-read","ぬった 部分は いくつですか。小数で 書こう。",n*unit,
        "1ますが "+mill(unit)+"です。ぬった ますは "+n+"こ。",mill(unit)+"が "+n+"つ分で "+mill(n*unit)+"です。")
    ]);
  }
  function placeWithZero(seed) {
    const integer=seed%4, hundred=digit(seed,3), thousand=seed%2?others[seed%10]:0;
    const n=integer*1000+hundred*10+thousand;
    return question({kind:"g4dec-place",n,mode:"compose",precision:thousand?3:2},[
      answer("dec-digit","十分の一の 位に 入る 数字は いくつですか。",0,
        "十分の一の まとまりは ありません。空いている 位も 数字で 表します。",placeWhy(1,0),{column:1}),
      exact("dec-compose","位の 表から、小数を 書こう。",n,placeTip,
        "空いている 十分の一の 位に 0を 入れると "+mill(n)+"です。")
    ]);
  }
  function decompose(seed) {
    const d=digit(seed,2), z=others[seed%10], n=1000*(1+seed%4)+d*100+(seed%2?0:30)+z;
    const index=seed%2?3:1, value=split(n)[index];
    return question({kind:"g4dec-place",n,mode:"decompose",precision:3},[
      answer("dec-digit",mill(n)+"の "+positionNames[index]+"の 数字は いくつですか。",value,placeTip,placeWhy(index,value),{column:index}),
      answer("dec-count",mill(n)+"は 0.001を いくつ 集めた 数ですか。",n,
        "0.001が 1000こで 1。0.1や 0.01も 0.001の いくつ分かを 考えよう。",
        "0.001を 全部で "+n+"こ 集めた 数です。")
    ]);
  }
  function exchange(seed) {
    const from=1+seed%2, n=digit(seed,4), unit=sizes[from], smaller=sizes[from+1];
    return question({kind:"g4dec-exchange",from,n,unit,smaller},[
      choose("dec-exchange",mill(unit)+"の まとまりを 1つ、となりの 小さい まとまりに かえよう。",
        [mill(smaller)+"を 1こ",mill(smaller)+"を 10こ",mill(smaller)+"を 100こ"],1,
        "となりの 小さい 位は、10こ 集まると 左の 位の 1こになります。",
        "1つの まとまりを、10こに 分けたね。"),
      answer("dec-units","もとの "+mill(unit)+"の まとまり 全部を "+mill(smaller)+"に かえると、何こですか。",n*10,
        "大きい まとまり 1つを かえるたびに、小さい まとまりが 10こ できます。",
        n+"組を 10こずつに 分けると "+(n*10)+"こです。")
    ]);
  }
  function numberLine(seed) {
    const interval=[100,10,1][seed%3], start=1000*(1+seed%5)+(seed%3?400:0), i=digit(seed,1);
    return question({kind:"g4dec-line",interval,start,i},[
      exact("dec-tick","1目盛りの 大きさは いくつですか。",interval,
        "左はしから 右はしまで、線の 間を 10に 分けています。",
        "10目盛りの 差を 10等分すると "+mill(interval)+"です。"),
      exact("dec-line","点の さす 数を 読もう。",start+i*interval,
        "数の 書かれた 左はしから、目盛りを 一つずつ 数えよう。",mill(start)+"に "+mill(i*interval)+"を たします。")
    ]);
  }
  function compare(seed) {
    const base=(seed%5)*1000, a=digit(seed,6);
    const cases=[
      [base+a*100,base+(a-1)*100+90,1,2],
      [base+(a-1)*100+90,base+a*100,2,1],
      [base+a*100+20,base+a*100+20,2,3],
      [base+a*100+7,base+a*100+70,3,2]
    ];
    const [left,right,p,q]=cases[seed%4];
    const options=["アが 大きい","イが 大きい","同じ 大きさ"];
    return question({kind:"g4dec-compare",values:[left,right],spelling:[mill(left,p),mill(right,q)]},[
      choose("dec-compare","アと イの 大きさを くらべよう。",options,left>right?0:left<right?1:2,
        "小数点を そろえ、一の 位から 右に 同じ 位どうしを 見よう。数の 末尾の 0は 量を かえません。",
        mill(left,p)+" と "+mill(right,q)+"は、"+options[left>right?0:left<right?1:2]+"。")
    ]);
  }
  function shift(seed) {
    const n=1000*(seed%2)+digit(seed,5)*100+others[seed%10]*10;
    const up=seed%2===0, multiplier=up?"10倍":"10分の1";
    const product=up?n*10:n/10, answerIndex=up?0:1;
    return question({kind:"g4dec-place",n,mode:"shift",product,precision:3},[
      choose("dec-shift",mill(n)+"を "+multiplier+"に する とき、数字は どちらへ うつりますか。",
        ["左へ 1つ","右へ 1つ"],answerIndex,
        "小数点は そのまま。10倍では 数字を 大きい 位へ、10分の1では 小さい 位へ うつします。",
        "数字を "+(up?"左":"右")+"へ 一つずつ うつしたね。"),
      exact("dec-shift-read",multiplier+"に した 数を 書こう。",product,
        "小数点を 基準に、新しい 位の 数字を 左から 読もう。","もとの 数の "+multiplier+"は "+mill(product)+"です。")
    ]);
  }
  function convert(seed) {
    const n=103+seed*117;
    const units=[["mm","m"],["mL","L"],["g","kg"]];
    const [small,large]=units[seed%3], back=seed%2===1;
    const model={kind:"g4dec-convert",n,small,large,back};
    return question(model,[
      back?answer("dec-convert","同じ 量を "+small+"で 表そう。",n, "0.001 "+large+"は 1 "+small+"です。",
        mill(n)+" "+large+"は "+n+" "+small+"です。"):
        exact("dec-convert","同じ 量を "+large+"で 表そう。",n, "1 "+large+"は 1000 "+small+"です。左の 数は その 1000分の いくつかを 考えよう。",
          n+" "+small+"は "+mill(n)+" "+large+"です。")
    ]);
  }
  function finalPlace(seed) {
    const n=1000*(seed%3)+digit(seed,8)*10+others[seed%10];
    return question({kind:"g4dec-place",n,mode:"compose",precision:3},[
      exact("dec-compose","まとまりを 合わせて、小数で 書こう。",n,placeTip,"すべての 位を 合わせると "+mill(n)+"です。")
    ]);
  }

  // Inputs to a computation are integer thousandths; digits are stored right to left.
  function ledger(a,b,subtract,precision) {
    const unit=10**(3-precision), aa=a/unit, bb=b/unit;
    if(!Number.isSafeInteger(aa)||!Number.isSafeInteger(bb)||aa<0||bb<0||(subtract&&bb>aa)) throw new RangeError("Invalid decimal column operands");
    const widths=Math.max(String(aa).length,String(bb).length,precision+1)+1;
    const columns=n=>String(n).padStart(widths,"0").split("").reverse().map(Number);
    const left=columns(aa), right=columns(bb);
    const work=left.slice(), events=[], results=[];
    for(let i=0;i<widths;i++){
      if(subtract && work[i]<right[i]){
        let j=i+1;
        while(!work[j]) j++;
        for(let from=j;from>i;from--){
          work[from]--; work[from-1]+=10;
          events.push({type:"borrow",column:i,from,to:from-1,marks:[...work]});
        }
      }
      const total=work[i]+(subtract?-right[i]:right[i]);
      if(total>=10){
        work[i+1]++;
        events.push({type:"carry",column:i,from:i,to:i+1,marks:[...work]});
      }
      results[i]=total%10;
      events.push({type:"digit",column:i,n:results[i],marks:[...work]});
    }
    return {left,right,events,results,precision,total:subtract?a-b:a+b};
  }
  function calcSpec(seed,type) {
    const a=digit(seed), b=others[seed%10], c=digit(seed,5);
    switch(type){
      case "align": return [a*1000+400,b*1000+240,false,1,2];
      case "steady-add": return [(a%5+1)*1000+320,(b%4+1)*1000+140,false,2,2];
      case "carry": return [(a%7+1)*1000+880,(b%6+1)*1000+270,false,2,2];
      case "steady-sub": return [(a%4+5)*1000+860,(b%4+1)*1000+210,true,2,2];
      case "borrow": return [(a%6+3)*1000+120,(b%2+1)*1000+380,true,2,2];
      case "zeros": return [(a%7+3)*1000,1000+(b%5+2)*100+c,true,0,3];
      case "tail": return [(a%7+1)*1000+230,(b%5+1)*1000+170,false,2,2];
      case "thousand": return [(a%5+3)*1000+100*c+7,(b%2+1)*1000+(c%6)*100+130,seed%2===1,3,2];
      case "story": return [(a%6+3)*1000+250,(b%2+1)*1000+670,seed%2===1,2,2];
    }
  }
  function columnName(i,precision) {return i<=precision ? positionNames[precision-i] : i===precision+1?"十の 位":"百の 位";}
  function calc(seed,type) {
    const [a,b,subtract,dpA,dpB]=calcSpec(seed,type), precision=Math.max(dpA,dpB);
    const workings=ledger(a,b,subtract,precision);
    const sign=subtract?"−":"＋", value=workings.total;
    const showOnly=type==="story", align=type==="align";
    const model={kind:"g4dec-calc",a,b,dpA,dpB,precision,subtract,sign,workings,align,showOnly,showTrailing:type==="tail"};
    const steps=[];
    if(align){
      steps.push(choose("dec-align","下の 数を 動かして、小数点を そろえよう。",
        ["左へ ずらす","小数点を そろえる","右へ ずらす"],1,
        "数字の 右はしでは なく、小数点を 基準に そろえよう。","同じ 位どうしが たてに そろったね。"));
    }
    if(showOnly){
      const opts=["たし算","ひき算"];
      model.story=subtract ?
        "色水が "+mill(a)+" L あります。"+mill(b)+" L 使うと、何 L 残りますか。" :
        "青い 容器に "+mill(a)+" L、白い 容器に "+mill(b)+" L あります。合わせて 何 L ですか。";
      steps.push(choose("dec-operation","どちらの 計算を 使いますか。",opts,subtract?1:0,
        "合わせるのか、使った 分を へらすのかを 考えよう。",opts[subtract?1:0]+"を 使います。"));
    } else if(!align){
      const lastColumn=Math.max(precision,workings.results.findLastIndex(n=>n!==0));
      for(const event of workings.events){
        const name=columnName(event.column,precision);
        if(event.type==="digit"){
          if(event.column>lastColumn) continue;
          steps.push(answer("dec-column",name+"の 答えの 数字を 書こう。",event.n,
            "この 位だけを 計算しよう。0も、一つの 数字として 書きます。",name+"の 答えは "+event.n+"です。",{event}));
        } else {
          const from=columnName(event.from,precision), to=columnName(event.to,precision), carry=event.type==="carry";
          steps.push(choose("dec-transfer",carry?name+"で 10こ できた まとまりを どう しますか。":
            to+"へ うつすには、"+from+"の 1こを どう しますか。",
            carry?["右の 位に 1こ うつす","左の 位に 1こ うつす","そのまま に する"]:
              ["その 位に 10こ たす","右の 位に 1こ うつす","右の 位の 10こに かえる"],
            carry?1:2,carry?"10個を 1組に すると、左どなりの 位の 1こになります。":
              "左の 位の 1こは、右どなりの 位の 10こに かえられます。",
            carry?to+"に 1こ うつしたね。":from+"の 1こを、"+to+"の 10こに かえたね。",{event}));
        }
      }
    }
    const end=showOnly?"答えを Lで 書こう。":"小数点を つけて、計算の 答えを 書こう。";
    steps.push(exact("dec-total",end,value,"位を そろえて 計算し、小数点は 同じ たての 位置に つけよう。",
      mill(a,dpA)+" "+sign+" "+mill(b,dpB)+" ＝ "+mill(value)+(showOnly?" L":"")+"です。"));
    return question(model,steps);
  }
  function strategy(seed) {
    const c=100*(1+seed%6)+10*(1+seed%7), a=1000*(1+seed%4)+c, b=1000-c, d=305+10*seed;
    const value=a+b+d;
    return question({kind:"g4dec-strategy",a,b,d},[
      choose("dec-pair","先に たすと、整数に なる 2つは どれですか。",["アと イ","イと ウ","アと ウ"],0,
        "小数の 部分を 合わせて、1に なる 2つを さがそう。",mill(a)+"と "+mill(b)+"で "+mill(a+b)+"です。"),
      exact("dec-total","3つを たした 答えを 書こう。",value,"できた 整数に、残った 数を たそう。","全部で "+mill(value)+"です。")
    ]);
  }
  const stage=(title,topics,build,solo=false)=>({title,topics,build,solo});
  const place={title:"小数のしくみ（小数の表し方）",stages:[
    stage("1を 10に 分け、0.1ずつ ぬる",[relative],seed=>partition(seed,1)),
    stage("0.1を 分け、0.01ずつ ぬる",[relative],seed=>partition(seed,2)),
    stage("0.01を 分け、0.001ずつ ぬる",[relative],seed=>partition(seed,3)),
    stage("空いている 位に 0を 入れる",[relative],placeWithZero),
    stage("数字の 位と 0.001の いくつ分を 分ける",[relative],decompose),
    stage("大きい まとまりを 小さい 10こに かえる",[relative],exchange),
    stage("1目盛りを 調べて 小数を 読む",[relative],numberLine),
    stage("位を そろえて 小数の 大きさを くらべる",[relative],compare),
    stage("10倍と 10分の1で 数字を うつす",[times,relative],shift),
    stage("長さ・かさ・重さを 小数で 表す",[relative],convert),
    stage("別の まとまりを 自分で 小数に する",[relative],finalPlace,true)
  ]};
  const arithmetic={title:"小数のたし算・ひき算",stages:[
    stage("小数点を そろえて、位を 合わせる",[addsub],seed=>calc(seed,"align")),
    stage("同じ 位どうしを たす",[addsub],seed=>calc(seed,"steady-add")),
    stage("10こを まとめて 左どなりへ うつす",[addsub],seed=>calc(seed,"carry")),
    stage("同じ 位どうしを ひく",[addsub],seed=>calc(seed,"steady-sub")),
    stage("一つ 左の 位から 10こに かえて ひく",[addsub],seed=>calc(seed,"borrow")),
    stage("0の 位を とおって、右の 位へ うつす",[addsub],seed=>calc(seed,"zeros")),
    stage("答えの 末尾の 0を たしかめる",[addsub],seed=>calc(seed,"tail")),
    stage("百分の一と 千分の一までの 数を 計算する",[addsub],seed=>calc(seed,"thousand")),
    stage("整数に なる 組を 作って、3つ たす",[addsub],strategy),
    stage("場面に 合う 計算を 自分で 選ぶ",[addsub],seed=>calc(seed,"story"),true)
  ]};
  return {place,arithmetic,places,sizes,mill,parseMillis,split,ledger};
})();

if(typeof module!=="undefined") module.exports=GradeFourDecimals;
