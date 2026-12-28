"use strict";

(function (root, factory) {
  const data = factory();
  if (typeof module === "object" && module.exports) module.exports = data;
  else root.WrittenMultiplyData = data;
})(globalThis, () => {
  const title = "かけ算の筆算";
  const stages = [
    ["一の位を そろえて 始める","align",[[34,2],[23,3],[41,2]],["s3-mul-column"]],
    ["一の位から 一けたずつ 書く","digits",[[43,2],[31,3],[24,2]],["s3-mul-ones-product","s3-mul-write"]],
    ["10こを まとめて 左へ うつす","bundle",[[26,3],[37,2],[19,2]],["s3-mul-carry","s3-mul-write"]],
    ["くり上げた 数を 足す","carry",[[48,7],[76,4],[59,6]],["s3-mul-tens-value","s3-mul-column"]],
    ["百の位まで 同じ 手順で 書く","carry",[[263,4],[374,6],[508,7]],["s3-mul-column"]],
    ["かける数の 一の位で 一行目を 書く","first",[[32,24],[45,13],[62,27]],["s3-mul-two","s3-mul-column"]],
    ["十の位の 段を 一つ 左から 書く","shift",[[23,32],[46,25],[57,43]],["s3-mul-two","s3-mul-tens-value"]],
    ["二つの 部分積を 足す","sum",[[68,36],[74,52],[87,64]],["s3-mul-two","s2-add-column"]],
    ["0が ある 筆算を 使う","zero",[[73,40],[80,26],[205,34,"1箱に シールが 205まい あります。34箱では、シールは 全部で 何まいですか。"]],["s3-mul-two","s3-mul-column"]],
    ["自分で たしかめよう","solo",[[51,6],[38,5],[631,8],[206,4],[49,17],[82,39],[64,50],[308,23],[27,56,"1ふくろに 27この ビーズが 入っています。56ふくろでは、全部で 何こですか。"]],["s3-mul-column","s3-mul-two"]],
  ].map(([title,kind,items,topics]) => ({title,kind,topics,rows:items.map(([a,b,story])=>({a,b,story}))}));

  const digit = (n,i) => Math.floor(n / 10**i) % 10;
  const names = ["一","十","百","千","万"];
  const product = p => p.a*p.b;
  const part = (p,row) => p.a*digit(p.b,row)*10**row;
  const width = p => Math.max(...[p.a,p.b,product(p)].map(n=>String(n).length));

  const independentRows={
    0:[[22,3],[14,2],[33,3]],
    1:[[32,2],[21,4],[23,2]],
    2:[[47,2],[26,2],[16,3]],
    3:[[57,6],[68,4],[79,3]],
    4:[[482,7],[296,4],[607,8]],
    5:[[42,13],[53,24],[64,15]],
    6:[[29,42],[56,34],[67,25]],
    7:[[57,36],[67,48],[96,57]],
    8:[[61,30],[90,27],[307,26]],
  };
  function independent(index,row) {
    const pair=independentRows[index]?.[row];
    if(pair) return {a:pair[0],b:pair[1]};
  }
  const guidesCell=(index,type)=>index<5&&["digit","memo","last"].includes(type)||
    [5,6,7,8].includes(index)&&type==="line"||[7,8].includes(index)&&type==="total";

  // A tens row uses the same right-to-left calculation, one place farther left.
  function partialCells(p,row) {
    const factor=digit(p.b,row);
    if(factor===0) return [{place:row,digit:0,upper:digit(p.a,0),factor,carry:0,amount:0,zero:true}];
    const cells=[];
    let carry=0;
    for(let i=0;i<String(p.a).length;i++) {
      const upper=digit(p.a,i),fact=upper*factor,amount=fact+carry;
      cells.push({place:i+row,digit:amount%10,upper,factor,carry,amount});
      carry=Math.floor(amount/10);
    }
    if(carry) cells.push({place:cells.length+row,digit:carry,carry});
    return cells;
  }

  function sumCells(p) {
    const cells=[];
    let carry=0;
    for(let place=0;place<width(p);place++){
      const upper=digit(part(p,0),place),lower=digit(part(p,1),place);
      const amount=upper+lower+carry;
      const next=Math.floor(amount/10);
      cells.push({place,upper,lower,carry,next,digit:amount%10});
      carry=next;
    }
    return cells;
  }

  function phases(kind,p) {
    const steps=[];
    if (kind==="solo") return [{type:"total",answer:product(p)}];
    if (kind==="align") steps.push({type:"align",answer:0});
    if (p.b<10) {
      let carry=0;
      for (let place=0;place<String(p.a).length;place++) {
        const fact=digit(p.a,place)*p.b;
        const amount=fact+carry;
        const next=Math.floor(amount/10);
        const detail={place,fact,carry,amount};
        if (kind==="bundle" && place===0) {
          steps.push({type:"fact",answer:fact,...detail},
            {type:"bundle",answer:place,to:place+1,...detail});
        }
        steps.push({type:"digit",answer:amount%10,...detail});
        if (next) steps.push({type:"memo",place:place+1,answer:next,amount});
        carry=next;
      }
      if (carry) steps.push({type:"last",place:String(p.a).length,answer:carry});
    } else {
      steps.push({type:"factor",row:0,answer:0},{type:"line",row:0,answer:part(p,0)});
      if (kind!=="first") {
        steps.push({type:"factor",row:1,answer:1},{type:"shift",row:1,answer:1},
          {type:"line",row:1,answer:part(p,1)});
      }
    }
    if (kind==="sum" || kind==="zero") steps.push({type:"total",answer:product(p)});
    return steps;
  }

  function parse(raw) {
    const s=String(raw).normalize("NFKC").trim().replace(/\s*(枚|まい|個|こ)$/u,"").trim();
    if (!/^(?:\d+|\d{1,3}(?:,\d{3})+)$/.test(s)) return null;
    return Number(s.replaceAll(",",""));
  }

  function error(p,q,value) {
    if (value===null) return "format";
    if (q.type==="digit" && q.carry && value===q.fact%10) return "forgot";
    if (q.type==="digit" && value>=10) return "digit";
    if (q.type==="line" && q.row===1 && value===part(p,1)/10) return "shift";
    if (q.type==="total" && value===part(p,0)+part(p,1)/10 && p.b>=10) return "shift";
    return q.type;
  }

  const hints = {
    align:["下の 数字を 右はしに 置こう。","右はしが 一の位。同じ 位を 上下に そろえるよ。"],
    fact:["上の 一の位と 下の 数を 見よう。","上の 一の位の 数が、下の 数の 分だけ あるよ。九九を 使おう。"],
    bundle:["10こ 集まった 位を さがそう。","同じ 位の10こは、左どなりの 位の1こに なるよ。"],
    move:["えらんだ 位の 左どなりへ うつそう。","一が10こで 十が1こ。まとまりの 大きさが 10倍に なるよ。"],
    digit:["今の 位に のこる 数字を 書こう。","10こずつ 左へ まとめたら、今の 位に のこるのは 0から9こ。"],
    forgot:["上に 小さく 書いた くり上げの 数を たそう。","前の 位から 来た まとまりは、今の 位の かけ算の 答えに 足すよ。"],
    memo:["左の 位へ うつす まとまりを 数えよう。","10こで 1まとまり。10のまとまりの 数を 小さく 書こう。"],
    last:["左へ うつした 数を 見よう。","上に かける 数字が なければ、メモの まとまりが そのまま 答えの 一番左に なるよ。"],
    factor:["下の 数の、今 使う 位を えらぼう。","一の位で 一行目。十の位は 10のまとまりの 数で、二行目に 使うよ。"],
    shift:["二行目は 十の位から 書こう。一の位は 0だよ。","十の位が2なら 2ではなく20を かける。できる まとまりも 10倍だよ。"],
    line:["えらんだ 位で、上の数 全体を かけよう。","十の段では 10のまとまりを 一として かけてから、十の位から 書くよ。"],
    total:["二つの 行を 同じ 位で そろえて 足そう。","一の行は 1ずつ、十の行は 10ずつの 分。二つを 合わせると 全部の 答えに なるよ。"],
    "sum-cell":["上下の 同じ 位を 足そう。","右の 位から くり上げた 数も、ここで 足そう。"],
    "sum-carry":["10こずつの まとまりを 左に くり上げよう。","たした 数のうち、10こで 一まとまりだよ。"],
    "zero-cell":["この 段は 0を かけるよ。","1組も ないので、この 段の 答えは 0。"],
    "line-cell":["いまの 位に、数字を 一つ 書こう。","この 位の かけ算を 確かめよう。くり上げが あれば たそう。"],
    format:["数字を 入れよう。","一つの 欄に 書く 数を 確かめよう。"],
  };
  return {title,stages,digit,names,product,part,width,phases,parse,error,hints,independent,guidesCell,partialCells,sumCells};
});
