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
      [[43,"×",27,301,1],"一行目は43を7組で301。二行目は43を20組で860。",[860,"+",301,1161,3],"同じ位を足す。百の位は8＋3＝11。1を書き、10百を千の位へくり上げる。"],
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
    const barSample=bars(["なし","みかん","りんご"],[8,16,20]);
    const drawSample={...barSample,kind:"drawBars",table:table(barSample.names,barSample.values),category:1,example:true};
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
        2:[[visual({...barSample,exampleInterval:1}),"線と 線の 間を 一つ 選ぶ。24こを6区間に 分けると、ここは4こ分。"],[visual({...barSample,exampleRead:1}),"みかんの 名前を 押すと、棒の 先と 左の 目盛りが つながる。4こが4区間で16こ。"]],
        3:[[()=>picture(drawSample,{previewSelection:null}),"表では みかん16こ。みかんの 列で、0から4区間目の 高さを さがす。"],[()=>picture(drawSample,{previewSelection:4}),"みかんの 列の16を 押すと、棒の 先が 16こに そろう。"]],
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

  function time(index,face) {
    const clock=(h,m)=>()=>face(h*60+m,h+"時"+m+"分");
    return [
      [[clock(7,25),"７時25分は 針が さす 一つの 時こく。"],[mark("7:25 ── 18分 ── 7:43"),"進んだ 18分は 二つの 時こくの 間に ある 時間。"]],
      [[clock(4,12),"４時12分から、長い 針を 右回りに うごかす。"],[clock(4,26),"４時26分まで。時計の 目盛りの 間を 数えると 14分。"]],
      [[mark("7:42 → 8:00 → 8:13"),"時の さかいの ８時に 印を おく。"],[mark("18分 ＋ 13分 ＝ 31分"),"８時の 左と右に 分けて、二つの 時間を 足す。"]],
      [[clock(3,46),"３時46分から、右へ 19分 進みたい。"],[clock(4,5),"４時まで14分。残り５分で ４時５分。"]],
      [[clock(7,8),"７時８分から、左へ 17分 もどりたい。"],[clock(6,51),"７時まで８分。残り９分 もどると ６時51分。"]],
      [[mark("午前 11:49 → 正午 → 午後 12:07"),"正午の ところで 午前から 午後に かわる。"],[mark("11分 ＋ 7分 ＝ 18分"),"午前と 午後に 分け、かかった 時間だけを 足す。"]],
      [[mark("87分 ＝ 60分 ＋ 27分"),"長い 針の 一周分の 60分を 取る。"],[mark("1時間27分"),"60分の まとまりは１時間。残った27分は 分の まま。"]],
      [[mark("145秒 ＝ 60秒 ＋ 60秒 ＋ 25秒"),"秒を60ずつ まとめる。"],[mark("2分25秒"),"60秒の 組が２つ、残りは25秒。"]],
    ][index];
  }

  function length(index,ruler) {
    const tape=(kind,step,start,end,cursor=0,trace=null)=>()=>ruler({kind,step,start,end,count:12},cursor,trace);
    const example=tape("offset",4,2,10,0,[2,10]);
    return {
      0:[[mark("ノートの 表紙の 横の 長さ"),"mmでは 数が 大きく なり、mでは １より ずっと 小さい。"],[mark("cm の ものさし"),"手で 持てる 長さの 目安に cmを えらぶ。"]],
      1:[[tape("align",1,4,10),"青い 帯の 左はしと、巻きじゃくの０が ずれている。"],[tape("align",1,4,10,4),"帯は 動かさず、０だけを 青い 帯の 左はしに 合わせる。"]],
      2:[[tape("interval",4,0,4),"０から16cmまで。数字が ない 細い線も 見る。"],[mark("16cm ÷ 4区間 ＝ 4cm"),"目盛り線は５本。道の あいだは４つ。"]],
      3:[[tape("read",4,0,8,0,[0,8]),"左はしは０。右はしの 線へ 進む。"],[mark("4cm × 8区間 ＝ 32cm"),"０からの 長さなので、右はしの 値を 読む。"]],
      4:[[example,"青い 帯の 左はしは８cm。ここから 右へ なぞる。"],[mark("40cm − 8cm ＝ 32cm"),"右はしの 数だけでなく、帯が つかう 区間を 読む。"]],
      5:[[mark("2km と 36m"),"kmの 部分だけを 1000mの まとまりに かえる。"],[mark("1000m ＋ 1000m ＋ 36m ＝ 2036m"),"同じ mどうしに してから 足す。"]],
      6:[[mark("0.8kmの 道 → 800m。次の 道は300m。"),"通る 二本の 道を 同じ mに そろえる。"],[mark("800m ＋ 300m ＝ 1100m"),"はじめと おわりを 直線で 結んだ 長さではなく、通った 道を 足す。"]],
      8:[[mark("紙の しおりの 縦 → 10cmより 少し 短い"),"先に 長さの 見当を つけ、cmの ものさしを えらぶ。"],[tape("offset",1,1,9,0,[1,9]),"左はしと 右はしを それぞれ 読む。９から１を ひくと８cm。"]],
    }[index];
  }

  function weight(index,dial,balance) {
    const scale=(kind,step,markAt)=>()=>dial({kind,step,count:12},markAt,null,true);
    return {
      0:[[()=>balance({correct:0},0),"てんびんを 空に して、二つの 皿を 同じ 高さから はじめる。"],[()=>balance({correct:0},3),"両方に のせると 左が 下がった。下がった 方が 重い。"]],
      1:[[mark("小さな 消しゴム"),"１gくらいの 紙１まいより 重く、１kgの 米袋より 軽い。"],[mark("gで 表す"),"比べる 物を 一つ 思いうかべ、重さの 単位の 見当を つける。"]],
      2:[[scale("interval",40,0),"０から160gまでを 見る。間が４つ。"],[mark("160g ÷ 4 ＝ 40g"),"太い 線の 数値の 差を、区間の 数で わる。"]],
      3:[[scale("read",40,7),"針の 左に ある 太い 線は160g。"],[mark("160g ＋ 40g × 3 ＝ 280g"),"針までの 小さい 区間を３つ たどる。"]],
      4:[[scale("read",40,8),"320gは、０から40gずつ ８区間 進んだ線。"],[scale("set",40,6),"240gに するなら、０から６区間の 線に 針を 合わせる。"]],
      5:[[mark("2kgと 80g"),"kgだけを 1000gの まとまりに かえる。"],[mark("1000g ＋ 1000g ＋ 80g ＝ 2080g"),"80gは そのまま 最後に 足す。"]],
      6:[[mark("1kg 460g ＋ 2kg 780g"),"kgどうしと、gどうしを 別に 集める。"],[mark("3kg 1240g → 4kg 240g"),"1240gから1000gを 取り、kgを１つ ふやす。"]],
      8:[[mark("小さな 布の 袋：100gより 軽そう"),"見当を つけ、はかりが 量れる 一番 大きな 数と、目盛りの 細かさを 見る。"],[scale("read",20,5),"80gの 次へ 一つ進んだ 線。100gと、単位まで 読む。"]],
    }[index];
  }

  function written(index) {
    const entries=[
      [[1648,"＋",254,null,1],"一の 位の８と４を 上下に そろえる。",[1648,"＋",254,1902,1],"右はしから 同じ 位どうしを たす。"],
      [[478,"＋",315,13,1],"８＋５で 一の13こ。",[478,"＋",315,793,2],"十に１を うつす。一の 位は３。"],
      [[685,"＋",423,null,3],"百の 位に ６と４。すでに 十の 位からの 繰り上がり１も ある。",[685,"＋",423,1108,4],"11百の うち10百を 千へ うつす。"],
      [[4157,"＋",2186,null,1],"右はしから 一、十、百、千を そろえる。",[4157,"＋",2186,6343,4],"一の 位から、次の 位へ 順に 進む。"],
      [[4382,"−",602,null,3],"百の 位の３から６は ひけない。",[4382,"−",602,3780,4],"千を一つ ほどいて、百を13こに する。"],
      [[2314,"−",786,null,1],"一の４から６を ひくには、十から１つ ほどく。",[2314,"−",786,1528,2],"次に 十の 位が 足りない ときも、その 左から 借りる。"],
      [[5002,"−",374,null,1],"一の 位の２から４は ひけない。となりは０。",[5002,"−",374,4628,4],"千から一つを ほどく。百、十、一の 順に まとまりを うつす。"],
      [[4389,"−",726,null,1],"4389枚から726枚を 出した。取ったので ひき算を 選ぶ。",[4389,"−",726,3663,1],"のこった 数や、合わせた 数を 聞かれているかを 先に 見る。"],
      [[4512,"−",845,3667,1],"のこり3667に、取った845を 足して たしかめる。",[3667,"＋",845,4512,1],"元の4512に もどる。"],
    ][index];
    return entries&&[[columns(...entries[0]),entries[1]],[columns(...entries[2]),entries[3]]];
  }
  return {attach,mark,columns,division,multiply,number,time,length,weight,written};
})();



// A generic guide may name the first button even when each button is a
// different possible answer. Replace only these Grade 3 choice cues.
if(typeof document!=="undefined")document.addEventListener("DOMContentLoaded",()=>{
  const host=document.getElementById("app");
  if(!host)return;
  const cues={
    "time-calc/1":"時こくか 時間かを えらぶ",
    "time-calc/9":"時こくか 時間かを えらぶ",
    "measure-length/1":"長さを 表す たんいを えらぶ",
    "measure-length/8":"長さを 表す たんいを えらぶ",
    "measure-length/9":"長さの 見当や、はかる 道具を えらぶ",
    "measure-length/10":"長さの 見当や、はかる 道具を えらぶ",
    "weight/9":"重さの 見当や、はかりを えらぶ",
    "weight/10":"重さの 見当や、はかりを えらぶ",
    "multiply/2":"図に 合う 計算の しるしを えらぶ",
    "multiply/7":"図に 合う 計算の しるしを えらぶ",
    "multiply/9":"九九に 合う 数を えらぶ",
    "g3-group-products/1":"まとまりに 合う かけ算の 式を えらぶ",
    "written/2":"動かす 位の まとまりを えらぶ",
    "written/3":"動かす 位の まとまりを えらぶ",
    "written/6":"ほどく 位の まとまりを えらぶ",
    "written/7":"ほどく 位の まとまりを えらぶ",
    "written/8":"お話に 合う 計算の しるしを えらぶ",
    "written-multiply/6":"今の 行に 使う、下の 数の 位を えらぶ",
    "written-multiply/7":"今の 行に 使う、下の 数の 位を えらぶ",
    "written-multiply/8":"今の 行に 使う、下の 数の 位を えらぶ",
    "written-multiply/9":"今の 行に 使う、下の 数の 位を えらぶ",
    "division/5":"答えが 何の 数かを えらぶ",
    "division/8":"答えが 何の 数かを えらぶ",
    "division/9":"答えが 何の 数かを えらぶ",
    "division/10":"一組分として ひく 数を えらぶ",
    "division/11":"一組分として ひく 数を えらぶ",
    "g3-substitute/1":"式に 入れて ためす 数を えらぶ",
    "record-context/2":"問いに 合う 項目を えらぶ",
    "record-context/3":"問いに 合う 項目を えらぶ",
  };
  function isChoice(unit,step,label){
    if(unit==="time-calc")return /^(時こく|時間)$/.test(label);
    if(unit==="measure-length")return ["1","8"].includes(step)?/^(mm|cm|m|km)$/.test(label):/より|から.+まで/.test(label);
    if(unit==="weight")return /より|から.+まで/.test(label);
    if(unit==="multiply")return step==="9"?/^\d+$/.test(label):/^[＋×−÷]$/.test(label);
    if(unit==="g3-group-products")return label.includes("×");
    if(unit==="written")return step==="8"?/^[＋−]$/.test(label):/^[一十百千] *\d+こ$/.test(label);
    if(unit==="written-multiply" || unit==="g3-substitute")return /^\d+$/.test(label);
    if(unit==="division")return /^(一人分の 数|できる 組の 数|\d+こ ひく)$/.test(label);
    return /^(いつ|どこ|何|何を|場所|時こく)$/.test(label);
  }
  function neutralCue(){
    const route=location.hash.slice(1);
    const cue=cues[route];
    if(!cue)return;
    const label=host.querySelector(".lesson-action-note[data-action-cue=action] > span");
    const [unit,step]=route.split("/");
    const match=label?.textContent.match(/^「([^」]+)」/);
    if(match&&isChoice(unit,step,match[1]))label.textContent=cue;
  }
  new MutationObserver(neutralCue).observe(host,{subtree:true,childList:true});
  neutralCue();
});
