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
    draw();
    next.addEventListener("click",()=>{ at=(at+1)%frames.length; draw(); });
    box.addEventListener("toggle",()=>{ if(box.open)onOpen(); });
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

  return {attach,mark,columns,division,multiply};
})();

