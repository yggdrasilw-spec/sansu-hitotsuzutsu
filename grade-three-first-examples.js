"use strict";

const SansuG3Examples = (() => {
  function attach(anchor, frames, onOpen) {
    if (!anchor || !frames?.length) return;
    const box=document.createElement("details");
    box.className="g3-first-example";
    const label=document.createElement("summary");
    label.textContent="別の 数で、最初の 一手を 見る";
    const body=document.createElement("div");
    const figure=document.createElement("div");
    figure.className="g3-example-figure";
    const caption=document.createElement("p");
    caption.setAttribute("aria-live","polite");
    const next=document.createElement("button");
    next.type="button";
    next.id="g3-example-next";
    next.className="quiet-button";
    let at=0;
    function draw(){
      const [visual,words]=frames[at];
      figure.innerHTML=typeof visual==="function"?visual():visual;
      caption.textContent=words;
      next.textContent=at+1===frames.length?"はじめから 見る":"つぎの 動き";
    }
    next.addEventListener("click",()=>{ at=(at+1)%frames.length; draw(); });
    box.addEventListener("toggle",()=>{
      if(box.open){ onOpen(); draw(); }
      else { figure.replaceChildren(); caption.textContent=""; }
    });
    body.append(figure,caption,next);
    box.append(label,body);
    anchor.after(box);
  }

  const mark=(text)=>'<p class="g3-example-equation">'+text+'</p>';
  function columns(a,op,b,partial,focus){
    const width=Math.max(String(a).length,String(b).length,String(partial??"").length,2);
    const row=(n,symbol="",rule=false)=>{
      const digits=String(n??"").padStart(width," ").split("");
      return '<div class="g3-example-row'+(rule?' g3-example-rule':'')+'"><span>'+symbol+'</span>'+
        digits.map((d,i)=>'<span'+(width-i===focus?' data-example-place':'')+'>'+d.trim()+'</span>').join("")+'</div>';
    };
    return '<div class="g3-example-column" style="--example-width:'+width+'">'+row(a)+row(b,op,true)+row(partial)+'</div>';
  }

  function division(index, groupFigure, looseFigure) {
    const sample={d:2,q:7};
    const share={...sample,mode:"share"};
    const group={...sample,mode:"group"};
    const loose=[looseFigure(14),"14こが ぜんぶ。先に、問題の『２』が 何の 数かを 見る。"];
    const deal=[()=>groupFigure(share,"divisor"),"２人の 場所へ、一人ずつ １こ 置いて また 最初の 人へ。"];
    const bunch=[()=>groupFigure(group,"divisor"),"玉を ２こずつ 選んで、同じ 大きさの 組を 作る。"];
    const formulas={
      0:[loose,[deal[0],"２人に 同じ 数ずつ。全部 配ったら、一人の 場所に ある 玉を 数える。"]],
      1:[loose,[bunch[0],"２こ えらぶ ごとに 一組。玉ではなく、できた 組を 数える。"]],
      2:[deal,[mark("14 ÷ 2 ＝ 7"),"÷の 右は ２人、＝の 右は 一人の ７こ。"]],
      3:[bunch,[mark("14 ÷ 2 ＝ 7"),"÷の 右は 一組の ２こ、＝の 右は ７組。"]],
      4:[[()=>groupFigure(share,"quotient"),"２人に 配る ときは、一人の 場所に ある 玉を 数える。"],[()=>groupFigure(group,"quotient"),"２こずつ 組に する ときは、できた 組を 数える。式は 同じでも、答えの 単位が ちがう。"]],
      5:[[mark("14 ÷ 2 ＝ 7"),"２こずつの 組が ７つ。"],[mark("2 × 7 ＝ 14"),"一組分 ２こを ７組に すると、はじめの 14こへ もどる。"]],
      6:[[mark("0 ÷ 8 ＝ 0"),"配る 先は ８人でも、はじめの 玉は ０こ。"],[mark("12 ÷ 1 ＝ 12"),"一組に １こずつなら、玉 一つに 組 一つ。"]],
      7:[deal,[mark("全部 ÷ 人数 ＝ 一人分"),"まず 何を もとめるかを 見つけてから、文の 数を 式に 入れる。"]],
      9:[[mark("14 − 2 ＝ 12"),"一組分の ２こを 取ると、一組 できる。"],[mark("14 → 12 → 10 → … → 0"),"ひく たびに 一組。最初と 最後の 数ではなく、矢印の 回数を 数える。"]],
    };
    return formulas[index];
  }

  function multiply(index) {
    const examples=[
      [[35,"×",4,null,1],"右はしで、一の位の ５と４を そろえる。",[35,"×",4,20,1],"最初の 一手は、一の位の ５×４。"],
      [[42,"×",2,null,1],"一の位の ２から かける。",[42,"×",2,84,2],"十の位へ 進み、４×２の８を 十の位に 書く。"],
      [[28,"×",3,24,1],"８×３で一の まとまりが 24こ。",[28,"×",3,84,2],"20を 十の２こに して 左へ。右に のこるのは ４。"],
      [[46,"×",4,24,1],"６×４＝24。一の位に４、十の位へ２。",[46,"×",4,184,2],"４×４で16十。運んだ２十を 足して18十。"],
      [[327,"×",2,14,1],"一の位の ７×２を はじめに。",[327,"×",2,654,3],"十の位の 次は 百の位。同じように、下から かけて 位ごとに 書く。"],
      [[21,"×",34,null,1],"一行目に 使うのは 下の数の 一の位４。",[21,"×",34,84,1],"一行目は 21×４。下の 十の位３は まだ 使わない。"],
      [[26,"×",31,26,1],"一行目は 26×１。",[26,"×",31,780,2],"二行目の 26×30 は十の位から。右はしの一の位は０。"],
      [[36,"×",24,144,1],"一行目は 36×４で144。",[720,"+",144,864,2],"二行目の 36×20＝720と、一の位を そろえて 足す。"],
      [[67,"×",30,0,1],"下の 一の位は０。最初の 部分積は０。",[67,"×",30,2010,2],"十の位の３は 30を 表す。67×30で2010。"],
    ];
    const row=examples[index];
    return row&&[[columns(...row[0]),row[1]],[columns(...row[2]),row[3]]];
  }


  const numberUnits=new Set(["decimal-meaning","decimal-add-sub","fraction-three","large-division","large-number","times-comparison","bar-table","review-three"]);
  function number(id,index,picture){
    if(!numberUnits.has(id))return;
    const visual=(p,marked=0)=>()=>picture(p,{marked});
    const tenth=(n)=>({kind:"decimalStrip",target:n,units:Math.ceil(n/10),unit:"L"});
    const line=(start,end,count,index)=>({kind:"decimalLine",from:start,to:end,count,index});
    const strip=(n,d)=>({kind:"fractionPieces",n,d});
    const tapes=(base,factor,kind="times",a="短い 帯",b="長い 帯")=>({kind,base,factor,a,b});
    const table=(names,values)=>({kind:"table",title:"見本の 記録",names,values,unit:"こ"});
    const bars=(names,values)=>({kind:"barAid",title:"見本の 記録",names,values,unit:"こ",scale:4,maxTicks:6});
    const df=(a,op,b)=>({kind:"decimalColumns",a,b,op});
    const pair=(a,b,d,e)=>({kind:"fractionPair",items:[strip(a,d),strip(b,e)]});
    const courses={
      "decimal-meaning":{
        0:[[visual({...tenth(1),unit:"m"}),"１ mを 同じ 幅で 10に 分ける。"],[mark("１区間 → 0.1 m"),"色が ついている 一区間が 0.1 m。"]],
        1:[[visual(tenth(16)),"１ Lの 帯を ぜんぶ ぬり、次の 帯の 小さい 区間を ６こ ぬる。"],[mark("1 L ＋ 0.6 L ＝ 1.6 L"),"全部 ぬった 帯と、まだ 余っている 区間を 分けて 読む。"]],
        2:[[visual(tenth(8)),"同じ 0.1 Lを８こ 選ぶ。"],[mark("10分の8 L ＝ 0.8 L"),"分数でも 小数でも 色の 長さは 同じ。"]],
        3:[[visual(line(20,30,10,4)),"２から３までを 10に 分け、左から４つ 進む。"],[mark("2 ＋ 0.4 ＝ 2.4"),"線の 本数ではなく、線と 線の 間を 進む。"]],
        4:[[visual(tenth(8)),"１ Lに 1 dLの 小さい 杯が 10ぱい。"],[mark("8 dL ＝ 0.8 L"),"同じ かさを、小さい 単位と 大きい 単位で 言いかえる。"]],
        6:[[visual(line(0,10,10,7)),"０から１までの ７区間を たどる。"],[mark("0.7 ＝ 7/10"),"どちらも 同じ 印の 位置。"]],
      },
      "decimal-add-sub":{
        0:[[visual(df(31,"＋",26)),"１の 位は１の 位、0.1の 位は0.1の 位と そろえる。"],[mark("3.1 ＋ 2.6 ＝ 5.7"),"0.1が １こ と６こで７こ。１の 位は ３と２で５。"]],
        1:[[visual({kind:"decimalTrade",whole:2,count:14,target:10}),"0.1の 札14この うち、10こを １の 札に かえる。"],[mark("2 ＋ 1.4 ＝ 3.4"),"左の 位に １を うつし、0.1は４こ のこる。"]],
        2:[[visual(df(68,"－",23)),"下の ３を 上の８と 同じ 0.1の 位に 置く。"],[mark("6.8 − 2.3 ＝ 4.5"),"同じ 位どうしを ひく。"]],
        3:[[visual({kind:"decimalBorrow",whole:5,count:2,target:1}),"５つの １から一つ取って、0.1の 10こに 分ける。"],[mark("5.2 − 1.8 ＝ 3.4"),"0.1が12こに なったので８こ 取れる。"]],
        4:[[visual(df(37,"－",12)),"3.7 Lから 1.2 Lを 使った。『のこり』なので ひく。"],[mark("3.7 − 1.2 ＝ 2.5 L"),"ふえた 場面なら たす。どちらかを 選んでから 位を そろえる。"]],
      },
      "fraction-three":{
        0:[[visual({kind:"fractionPartition",d:7}),"線と 線の 間が どれも 同じ 長さの 帯を さがす。"],[visual({kind:"fractionPartitionAid",d:7}),"一つずつの はばが 同じなら 等分。線の 本数だけでは 決まらない。"]],
        1:[[visual(strip(1,9)),"１mを 等しい９つに 分けると 一つは 九分の一 m。"],[visual(strip(5,9)),"５つ 取ったので 九分の五 m。９は 分けた 数、５は 選んだ 数。"]],
        2:[[visual({kind:"fractionAxis",from:0,to:1,count:7,index:4}),"０から１の 間を７等分。▲へは 左から４区間。"],[mark("4/7"),"分母に ７、分子に 今 進んだ４を 書く。"]],
        3:[[visual(pair(1,1,7,9)),"どちらも 元は１m。７等分の 一片と９等分の 一片を 左から くらべる。"],[mark("1/7 ＞ 1/9"),"細かく 多く 分けた 方の 一片が 小さい。"]],
        4:[[visual(pair(6,2,9,9)),"一つ分の はばは 同じ。色の ある 小片を 数える。"],[mark("6/9 ＞ 2/9"),"同じ 分母なら 小片が 多い 方が 長い。"]],
        6:[[visual({kind:"fractionPlus",d:7,a:2,target:3},0),"七分の二の 色の すぐ 右へ、同じ 幅の 小片を３つ 足す。"],[visual({kind:"fractionPlus",d:7,a:2,target:3},3),"同じ 一片が５つで 七分の五。分母は そのまま。"]],
      },
      "large-division":{
        0:[[visual({kind:"bundles",size:10,bundles:12,divisor:4}),"120を 十の たば12本に して、４人に 順に わたす。"],[visual({kind:"bundles",size:10,bundles:12,divisor:4},12),"一人に ３本。たば３本は 30。"]],
        1:[[visual({kind:"bundles",size:100,bundles:9,divisor:3}),"900は 百の たば９本。３人へ 一人ずつ わたす。"],[visual({kind:"bundles",size:100,bundles:9,divisor:3},9),"一人に 百の３本。３ではなく 300。"]],
        2:[[mark("840 ÷ 4 ＝ 210"),"一人分210を ４人分 集め直す。"],[mark("210 × 4 ＝ 840"),"はじめの 全部に もどれば 確かめられる。"]],
        3:[[visual(strip(1,9)),"１mを９人に 配るなら、同じ 長さに９つ 切る。"],[mark("1/9 m"),"一人が 受け取るのは、その 一つ分。"]],
        4:[[visual(strip(1,9)),"１mを９等分した 一片の 長さを 見る。"],[visual(strip(5,9)),"その 一片を５つ 集めた 長さは 9分の5 m。"]],
      },
      "large-number":{
        0:[[mark("十万の まとまり　10こ"),"同じ 十万の まとまりだけを 集める。"],[mark("100000 × 10 ＝ 1000000"),"10こを 一つ 上の 位の１こに かえる。"]],
        1:[[visual({kind:"place",high:26,low:1842}),"右から４けたを 取り、左との 境目に 線を 入れる。"],[mark("26万 と 1842"),"万より 右は 千・百・十・一。"]],
        2:[[visual({kind:"place",high:83,low:26}),"83万と26。万より 右には４列 ある。"],[mark("83 ｜ 0026 → 830026"),"空いている 千と百に０を 入れて、２と６の 位を 守る。"]],
        3:[[visual({kind:"compare",a:751206,b:741936,width:6}),"一番 左から、同じ 位どうしを 順に 見る。"],[mark("751206 ＞ 741936"),"最初に ちがう 万の 位は５と４。その下の 位では 決めない。"]],
        4:[[visual({kind:"line",from:125000,to:165000,count:4,index:3}),"全体の 差40000を ４つの 間で 分ける。"],[mark("125000 → 135000 → 145000 → 155000"),"１間は10000。左から ３間 進む。"]],
        6:[[visual({kind:"power-shift",source:271,step:1,target:2}),"271を、位取り表の 一つ 左へ うつすと 10倍。"],[visual({kind:"power-shift",source:271,step:1,target:2},2),"２回 うつすと100倍。空いた 位に０が 入る。"]],
      },
      "times-comparison":{
        0:[[visual(tapes(4,5)),"短い 帯４cmを１倍の ものさしに 決める。"],[mark("20cmは 4cmの 5倍"),"どちらを１倍と したかを 言ってから、組を 数える。"]],
        1:[[visual(tapes(4,5)),"短い 帯と 同じ 幅を、長い 帯の 左はしから 並べる。"],[mark("4cmの まとまりが 5つ"),"すき間や 重なりが ないように 並べる。"]],
        2:[[visual(tapes(4,5)),"20cmの 中に、４cmが いくつ 入るかを 見る。"],[mark("20 ÷ 4 ＝ 5倍"),"何倍かを 聞かれたので、長さの 差ではなく まとまりの 数。"]],
        3:[[visual(tapes(4,5,"timesKnown")),"１倍の４cmが、同じ 大きさで５つ。"],[mark("4 × 5 ＝ 20cm"),"区画を つなげて、長い 方の 長さを 求める。"]],
        4:[[visual(tapes(4,5,"timesUnknown")),"長い 帯20cmが ５倍。一区画の 長さは まだ わからない。"],[mark("20 ÷ 5 ＝ 4cm"),"５つの 同じ 区画に 分けて、１倍へ もどる。"]],
      },
      "bar-table":{
        0:[[mark("なし → なしの 行 ／ みかん → みかんの 行"),"カードの 種類と 同じ 行を 選び、一枚だけ 印を つける。"],[visual(table(["なし","みかん"],[8,16])),"分け終えたら、行ごとに 印を 数える。"]],
        1:[[visual(table(["なし","みかん"],[8,16])),"左で 名前を さがす。"],[mark("みかんの 行 → 右の 16こ"),"行を 変えずに 右へ 進むと、その 種類の 数。"]],
        2:[[visual(bars(["なし","みかん"],[8,16])),"０から 24までが６区間。一目盛りは24÷６＝４。"],[mark("みかんの 棒は ４区間 → 4 × 4 ＝16こ"),"棒の 上の 位置から、左へ 目盛りを 読む。"]],
        3:[[visual(table(["なし","みかん"],[8,16])),"みかん16こを、一目盛り４こで かく。"],[visual(bars(["なし","みかん"],[8,16])),"０から４区間の 高さに 棒を のばす。"]],
        4:[[visual(bars(["なし","みかん"],[8,16])),"二本の 棒の 先を、同じ 目盛りで 見る。"],[mark("ちがい 16−8＝8 ／ 合計 16＋8＝24"),"先と 先の 差を 聞かれたら ひく。合わせた 数なら たす。"]],
      },
      "review-three":{
        0:[[visual(tapes(4,5)),"20の 中に４が いくつ あるか、帯を 分ける。"],[mark("20 ÷ 4 ＝ 5"),"全部と 一組分から、組の 数を 求めた。"]],
        1:[[visual({kind:"clockHops",labels:["7:42","8:00","8:13"],parts:[18,13]}),"ちょうど８時で 道を 二つに 分ける。"],[mark("18 ＋ 13 ＝ 31分"),"時こくの 数字を 足さず、二つの 間を 足す。"]],
        2:[[visual({kind:"circleReview",highlight:"diameter"}),"中心から ふちまでを 一つ分の 半径と 見る。"],[mark("半径7cm → 直径14cm"),"中心を 通る ふちから ふちまでは 半径２本分。"]],
        3:[[visual(bars(["なし","みかん"],[8,16])),"横の 名前を 選び、同じ 目盛りで 棒の 先を 見る。"],[mark("16−8＝8こ"),"長い 棒の 先から 短い 棒の 先までの 差を 読んだ。"]],
      },
    };
    return courses[id]?.[index];
  }
  return {attach,mark,columns,division,multiply,number};
})();

