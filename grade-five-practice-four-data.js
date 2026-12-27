"use strict";

const GradeFivePracticeFourData = (() => {
  const specs = {
    "decimal-swap": {
      course:"decimal-multiplication",title:"小数の かける 順を 入れかえる",topic:"tb-o5-dec-properties",
      rows:[[[12,24],[17,35],[26,43]],[[15,28],[31,46],[14,63]],[[22,51],[38,57],[16,75]]],
    },
    "decimal-group": {
      course:"decimal-multiplication",title:"小数の 先に かける まとまりを 変える",topic:"tb-o5-dec-properties",
      rows:[[[11,23,40],[16,25,42],[18,34,50]],[[12,35,60],[21,44,50],[32,15,20]],[[24,15,30],[27,32,50],[19,28,40]]],
    },
    "fraction-meanings": {
      course:"number-representations", title:"一つの 分数で 長さ・商・割合を 表す", topic:"tb-f5-frac-meaning-integrate",
      rows:[[[2,5],[3,7],[4,9]],[[1,4],[2,7],[3,8]],[[3,5],[5,7],[2,9]]],
    },
    "diffden-order": {
      course:"fraction-add-subtract", title:"分母を そろえて 大小を くらべる", topic:"tb-f5-frac-order-diffden",
      rows:[
        [[1,2,1,3],[3,8,5,12],[4,6,6,9]],
        [[1,4,1,5],[4,9,5,12],[5,8,3,6]],
        [[1,6,1,7],[5,6,7,9],[6,10,9,15]]
      ],
    },
    "quantity-expression": {
      course:"simple-proportion", title:"1袋分と 袋の数を 式にする", topic:"tb-x5-quantity-expression",
      rows:[
        [[3,4,"木の実"],[6,5,"ビーズ"],[8,3,"シール"]],
        [[2,5,"カード"],[4,7,"種"],[7,6,"色紙"]],
        [[9,2,"ボタン"],[3,6,"クッキー"],[5,8,"ビー玉"]]
      ],
    },
    "read-expression": {
      course:"simple-proportion", title:"式の 数と 場面を むすぶ", topic:"tb-x5-expression-read-general",
      rows:[
        [[3,5,2,0,"バッジ"],[6,4,3,2,"ビーズ"],[5,7,2,1,"カード"]],
        [[7,3,4,0,"種"],[8,5,2,2,"色紙"],[4,9,3,1,"シール"]],
        [[6,7,5,0,"ボタン"],[9,2,4,2,"クッキー"],[8,3,6,1,"ビー玉"]]
      ],
    },
    "match-measures": {
      course:"unit-speed", title:"単位を そろえて くらべる", topic:"tb-m-equivalence",
      rows:[
        [[100,"m","cm",2,150],[60,"分","秒",3,195],[100,"m","cm",4,400,true]],
        [[100,"m","cm",3,275],[60,"分","秒",4,260],[100,"m","cm",5,460,true]],
        [[100,"m","cm",2,225],[60,"分","秒",5,290],[60,"分","秒",2,120,true]]
      ],
    },
  };
  const hints = {
    "decimal-swap":["かけ算の 左と 右の 数を 見よう。","同じ 二つの 数だけを 使うよ。","かける 順を 入れかえても、積は 同じ。","別の 例。1.5 × 2 と 2 × 1.5 は、どちらも 3。"],
    "decimal-group":["かっこの 中を 先に かけるよ。","3つの 数の 順序は そのまま。","先に かける 2つを 変えても、積は 同じ。","別の 例。（1.5 × 2）× 4 と 1.5 ×（2 × 4）は、どちらも 12。"],
    "fraction-meanings":[
      "長さでは 1m、分けるときは 1人分、割合では 全部の 本数に 注目しよう。",
      "1つ分は、同じ 大きさの いくつに 分けた うちの 一つかな。",
      "長さ・商・割合で、単位や もとに なる 量は ちがう。いくつ分かは 同じ 分数で 表せるよ。",
      "別の 例。1mを 3等分した 2つ分、2mを 3人に 分けた 1人分、3本のうちの 2本は、どれも 2/3で 表せる。"],
    "diffden-order":["二つの 帯は 同じ 大きさの 1から 作る。","両方の 分母の 倍数を 探そう。","同じ 分母に したら、色の ついた 区切りの 数を 比べよう。","別の 例。1/3と1/2を 6等分で 表すと 2/6と3/6。"],
    "quantity-expression":["同じ数が 入った 袋が いくつか ある。","1袋に 入った 数と、袋の 数に 印を つけよう。","1袋の 個数 × 袋の 数で、全部の 個数を 表せる。","別の 例。クレヨンが 1箱に4本ずつ 3箱なら 4 × 3。"],
    "read-expression":["×と＋で、式を まとまりに 分けよう。","かけ算の 左は 1袋分、右は 袋の 数。","かけ算の あとに たす 数は、袋に 入っていない 分。","別の 例。1箱5本が2箱と、ばらが1本。5 × 2 ＋ 1 の 1は ばらの 本数。"],
    "match-measures":["単位が ちがう ときは、数だけで 比べられない。","左右の 量を 同じ 単位で 表そう。","mは100倍して cmに。分は60倍して 秒に。","別の 例。3分は180秒。170秒と 比べると 3分が 長い。"],
  };
  const sides=["左が 大きい","同じ","右が 大きい"];
  const roles=["1袋分の 個数","袋の 数","袋に 入っていない 個数"];
  const relation=(a,b)=>sides[a>b?0:a===b?1:2];
  const gcd=(a,b)=>b?gcd(b,a%b):a;
  const rowsFor=(kind,index,mode)=>specs[kind].rows[mode==="practice"?1:mode==="retry"?2:0][index];

  function build(kind,index,mode="base") {
    const row=rowsFor(kind,index,mode);
    const guided=mode==="base"&&index===0;
    const interactive=guided||mode==="practice";
    const rotate=(values,offset)=>values.map((_,i)=>values[(i+offset)%values.length]);
    const order=index+(mode==="retry"?1:0);
    const prompt="左と 右の どちらが 大きい？";
    const item={kind,guided};
    if(kind==="decimal-swap" || kind==="decimal-group"){
      const [a,b,c]=row.map(n=>String(n/10));
      const group=kind==="decimal-group";
      const before=group?"（"+a+" × "+b+"） × "+c:a+" × "+b;
      const after=group?a+" × （"+b+" × "+c+"）":b+" × "+a;
      const wrong=group?[a+" × （"+b+" ＋ "+c+"）","（"+a+" ＋ "+b+"） × "+c]:[b+" ＋ "+a,b+" − "+a];
      return {...item,story:"もとの 式は "+before+" です。",prompt:group?
        "数の 順を 変えずに、先に かける まとまりを 変えた 式は？":"かける 二つの 数を 入れかえて、同じ 積に なる 式は？",
        answer:after,choices:rotate([after,...wrong],order),
        model:interactive?{family:"practice-four",kind,before,after}:null};
    }
    if(kind==="fraction-meanings"){
      const [n,d]=row;
      const descriptions=[
        "1mを "+d+"等分した "+n+"こ分の 長さ",
        n+"mを "+d+"人で 同じ 長さに 分けた 1人分",
        d+"本の 花の うち、赤い 花 "+n+"本の 割合",
      ];
      const expected=n+"/"+d;
      const wrong=(d-n)+"/"+d;
      const tuple=values=>values.map((fraction,i)=>fraction+(i<2?"m":"")).join("、");
      const answer=tuple([expected,expected,expected]);
      return {...item,story:descriptions.map((line,i)=>["ア","イ","ウ"][i]+" "+line+"。").join(" "),
        prompt:"アの 長さ、イの 1人分、ウの 割合を 順に 表した ものは？",
        answer,choices:rotate([answer,...descriptions.map((_,i)=>tuple(descriptions.map((_,j)=>i===j?wrong:expected)))],order),
        model:interactive?{family:"practice-four",kind,n,d,descriptions,guided}:null};
    }
    if(kind==="diffden-order"){
      const [a,b,c,d]=row;
      const common=b*d/gcd(b,d);
      return {...item,story:"左 "+a+"/"+b+"　右 "+c+"/"+d,prompt,
        choices:rotate(sides,order),answer:relation(a*d,c*b),
        model:interactive?{family:"practice-four",kind,a,b,c,d,common,guided}:null};
    }
    if(kind==="match-measures"){
      const [factor,large,small,count,units,flip]=row;
      const left=count+" "+large,right=units+" "+small;
      return {...item,story:flip?"左 "+right+"　右 "+left:"左 "+left+"　右 "+right,prompt,
        choices:rotate(sides,order),answer:flip?relation(units,count*factor):relation(count*factor,units),
        model:interactive?{family:"practice-four",kind,factor,large,small,count,units,flip,guided}:null};
    }
    const [each,count]=row;
    if(kind==="quantity-expression"){
      return {...item,story:row[2]+"が 1袋に "+each+"こずつ、"+count+"袋 あります。",
        prompt:"全部の 個数を 求める 式は？",choices:rotate([each+" × "+count,each+" ＋ "+count,each+" ÷ "+count],order),answer:each+" × "+count,
        model:interactive?{family:"practice-four",kind,each,count,guided}:null};
    }
    const [, , loose, asked, name]=row;
    const terms=[each,count,loose];
    return {...item,story:name+"が 同じ 個数ずつ 入った 袋と、ばらがあります。1袋分 × 袋の 数に ばらの 個数を たします。全部は "+each+" × "+count+" ＋ "+loose+" です。",
      prompt:terms[asked]+" は 何の 数？",choices:rotate(roles,order),answer:roles[asked],
      model:interactive?{family:"practice-four",kind,terms,asked,guided}:null};
  }

  const stages=Object.entries(specs).map(([kind,spec])=>({
    course:spec.course, kind, title:spec.title, topics:[spec.topic],
    rows:spec.rows[0].map((_,i)=>build(kind,i))
  }));
  const isStage=stage=>stages.includes(stage);
  const variant=(stage,index,recovery)=>build(stage.kind,index,recovery);
  return {hints,stages,isStage,variant};
})();
if(typeof module!=="undefined") module.exports=GradeFivePracticeFourData;
