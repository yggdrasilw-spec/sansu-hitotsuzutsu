"use strict";

const GradeFourCalculation = (() => {
  const orderTopic="s4-order";
  const property="tb-o4-four-properties";
  const symbols={"+":"＋","-":"−","*":"×","/":"÷"};
  const node=(op,left,right,group=false)=>({op,left,right,group});
  const value=t=>{
    if(typeof t==="number")return t;
    const a=value(t.left),b=value(t.right);
    return {"+":()=>a+b,"-":()=>a-b,"*":()=>a*b,"/":()=>a/b}[t.op]();
  };
  const spoken=t=>typeof t==="number" ? String(t) :
    (t.group?"（":"")+spoken(t.left)+" "+symbols[t.op]+" "+spoken(t.right)+(t.group?"）":"");
  const opLabel=t=>symbols[t.op];
  const num=(kind,prompt,answer,clue,why)=>({kind,prompt,answer,clue,why});
  const pick=(kind,prompt,options,answer,clue,why)=>({...num(kind,prompt,answer,clue,why),options});

  function operators(tree,path=""){
    if(typeof tree==="number")return [];
    return [...operators(tree.left,path+"L"),{tree,path},...operators(tree.right,path+"R")];
  }
  function replace(tree,path,n){
    if(!path)return n;
    const [key,rest]=[path[0],path.slice(1)];
    return key==="L" ? {...tree,left:replace(tree.left,rest,n)} : {...tree,right:replace(tree.right,rest,n)};
  }
  function sequence(tree){
    const states=[];
    while(typeof tree!=="number"){
      const ops=operators(tree);
      // Every authored ordered problem has at most one ready operation on each tree.
      const chosen=ops.findIndex(({tree})=>typeof tree.left==="number"&&typeof tree.right==="number");
      const item=ops[chosen];
      states.push({tree,ops,chosen,result:value(item.tree)});
      tree=replace(tree,item.path,value(item.tree));
    }
    return {states,answer:tree};
  }

  function orderProblem(tree,story=""){
    const {states,answer}=sequence(tree);
    const model={kind:"calc-order",states,answer,story};
    const steps=states.flatMap(({ops,chosen,result},index)=>{
      const current=ops[chosen].tree;
      const locate=n=>n===0 ? "いちばん 左" : n===ops.length-1 ? "いちばん 右" : "左から "+(n+1)+"番目";
      const clue=current.group ? "かっこで かこんだ 中から 計算しよう。" :
        ["*","/"].includes(current.op) ? "かけ算・わり算が 先。同じ 順位なら 左から 見よう。" :
          "たし算と ひき算だけが のこったら、左から 進めよう。";
      const mark=pick("order-pick","先に 計算する 記号は どれ？",ops.map(({tree:t},i)=>locate(i)+" の "+opLabel(t)),
        chosen,clue,spoken(current)+"を 先に 計算します。");
      const calculate=num("order-value","えらんだ 部分は いくつ？",result,
        "式に 印が ついた ところだけを 計算しよう。",spoken(current)+"＝"+result+"。");
      return ops.length>1?[{...mark,index},{...calculate,index}]:[{...calculate,index}];
    });
    return {model,steps};
  }

  const a=n=>3+n%6;
  const b=n=>2+Math.floor(n/2)%8;
  const c=n=>2+n%5;
  function parentheses(n){
    const first=n%2 ? "+" : "-";
    const x=first==="-" ? a(n)+b(n)+2 : a(n);
    const y=b(n);
    const z=3+Math.floor(n/3);
    return orderProblem(node("*",node(first,x,y,true),z));
  }

  function priority(n){
    const d=c(n),extra=18+n;
    return n%2===0 ? orderProblem(node("+",extra,node("*",a(n),d))) :
      orderProblem(node("-",extra,node("/",b(n)*d,d)));
  }

  function equalRank(n,mult){
    return mult ? orderProblem(node("*",node("/",(a(n)+4)*b(n),b(n)),c(n))) :
      orderProblem(node("+",node("-",27+n*3,a(n)),b(n)));
  }

  function nested(n){
    const q=n+14;
    return orderProblem(node("+",node("*",node("-",q,b(n),true),c(n)),4+n));
  }

  function story(n){
    const group=7+n,remove=2+n%3,boxes=3+n%4;
    const model={kind:"calc-story",group,remove,boxes,text:"カードが "+group+"まいずつ 入った 箱が "+boxes+
      "こ あります。どの 箱からも "+remove+"まいずつ 取り出します。残る カードは ぜんぶで 何まい？"};
    const expression="（"+group+" − "+remove+"） × "+boxes;
    const single=group-remove;
    return {model,steps:[
      pick("story-form","一つの 式に 表そう。",[
        group+" − "+remove+" × "+boxes,
        expression,
        group+" × "+boxes+" − "+remove,
      ],1,"どの 箱でも、残る 数は まず 一箱ずつ 求めるよ。",
      "一箱分 "+group+"−"+remove+"を かっこで まとめます。"),
      num("order-value","一箱に 残る カードは 何まい？",single,"一箱分だけを ひき算で 求めよう。",group+"−"+remove+"＝"+single+"。"),
      num("total","ぜんぶで 何まい 残る？",single*boxes,"同じ 残りが 箱の 数だけ あります。",single+"×"+boxes+"＝"+single*boxes+"まい。"),
    ]};
  }

  function properties(n,mode){
    const x=27+n*7,y=10+n,z=100-x;
    if(mode==="multiply"){
      const factor=6+n,big=n%2?25:5,other=n%2?4:20;
      const result=factor*100;
      return {model:{kind:"calc-compare",left:factor+" × "+big+" × "+other,
        right:factor+" × （"+big+" × "+other+"）"},steps:[
        pick("pair","かけ算の どの 二つを 先に まとめると 100に なる？",
          [factor+"と "+big,big+"と "+other,factor+"と "+other],1,
          "25×4と 5×20は 100。まとまりを 作ると 計算しやすいよ。",big+"×"+other+"＝100。"),
        num("total","積は いくつ？",result,"先に 作った 100を 残りの 数に かけよう。",factor+"×100＝"+result+"。"),
      ]};
    }
    if(mode==="decimal"){
      const w=24+n,h=100-w,k=31+n*3;
      const show=v=>(v/10).toFixed(1);
      const tokens=[show(w),show(h),show(k)];
      return {model:{kind:"calc-compare",left:tokens[0]+" ＋ "+tokens[2]+" ＋ "+tokens[1],
        right:"（"+tokens[0]+" ＋ "+tokens[1]+"） ＋ "+tokens[2]},steps:[
        pick("pair","どの 二つを 先に たすと 10に なる？",
          [tokens[0]+"と "+tokens[1],tokens[0]+"と "+tokens[2],tokens[1]+"と "+tokens[2]],0,
          "小数点を そろえて、0.1が いくつ分かを 見よう。",tokens[0]+"＋"+tokens[1]+"＝10。"),
        {...num("total","和を もとめよう。",(100+k)/10,"最初の 10に、残った 数を たそう。","10＋"+tokens[2]+"＝"+show(100+k)+"。"),decimal:true},
      ]};
    }
    return {model:{kind:"calc-compare",left:x+" ＋ "+y+" ＋ "+z,
      right:"（"+x+" ＋ "+z+"） ＋ "+y},steps:[
      pick("pair","どの 二つを 先に たすと 100に なる？",[x+"と "+y,x+"と "+z,y+"と "+z],1,
        "100までの あと いくつかを 見つけ、たす 順を 工夫しよう。",x+"＋"+z+"＝100。"),
      num("total","和を もとめよう。",100+y,"100に、まだ たして いない 数を たそう。","100＋"+y+"＝"+(100+y)+"。"),
    ]};
  }

  function commute(n){
    const x=11+n,y=3+n%7;
    const op=n%2?"+":"-";
    return {model:{kind:"calc-compare",left:spoken(node(op,x,y)),right:spoken(node(op,y,x))},steps:[
      pick("equal","数の ならびを 入れかえると、計算の 答えは？",["同じ","同じでは ない"],op==="+"?0:1,
        "たす 数の 順を 変えても 合計は 同じ。ひく 量と ひかれる 量は 入れかえて いいかな？",
        op==="+" ? "たし算は たす 順を 変えても 同じ 和になります。" :
          "ひき算では、どちらから どちらを ひくかで 意味が 変わります。"),
    ]};
  }

  function distribute(n,mode){
    const rows=a(n)-1;
    const split=mode==="reverse" ? 5+n%5 : 4+n%6;
    const tail=2+n%4;
    const count=mode==="remove" ? split-tail : split+tail;
    const sign=mode==="remove" ? "−" : "＋";
    const result=rows*count;
    const m={kind:"calc-array",rows,count,split,tail,mode,n};
    if(mode==="reverse") {
      const l=rows*split,r=rows*tail;
      return {model:m,steps:[
        pick("merge","二つの かけ算を、一つの かけ算に まとめよう。",
          [rows+" × （"+split+" ＋ "+tail+"）",rows+" ＋ （"+split+" × "+tail+"）",
            "（"+rows+" ＋ "+tail+"） × "+split],0,
          "どちらも たてに "+rows+"こ。横の 数だけ 合わせられるよ。",
          l+"＋"+r+"＝"+rows+"×（"+split+"＋"+tail+"）。"),
        num("total","まとめて 計算すると いくつ？",result,
          "かっこの 中を 先に たしてから、たての 数を かけよう。",rows+"×"+count+"＝"+result+"。"),
      ]};
    }
    const first=rows*split,second=rows*tail;
    const steps=[];
    if(mode==="split"){
      steps.push({...num("cut","左から "+split+"列で 分けよう。",split,
        "分ける 線を 1列ずつ 動かせるよ。左から 列を 数えよう。",split+"列と "+tail+"列に 分けました。"),
        range:{max:count,unit:"列",label:"分ける 線を 動かす"}});
    }
    steps.push(
      num("first",mode==="remove"?"最初の 長方形には いくつ ある？":"左の まとまりは いくつ？",first,
        "たての 列と 左の 横の 長さを かけよう。",rows+"×"+split+"＝"+first+"。"),
      num("second",mode==="remove"?"取る 部分は いくつ？":"右の まとまりは いくつ？",second,
        "右の まとまりも、たての 数は 同じ。横の 数を くらべよう。",rows+"×"+tail+"＝"+second+"。"),
      num("total",mode==="remove"?"取った あとは いくつ？":"二つを 合わせると いくつ？",result,
        "二つの 部分の 数を 使って しあげよう。",first+sign+second+"＝"+result+"。"),
    );
    return {model:m,steps};
  }

  function powers(n){
    const base=3+n%5;
    const groups=2+n%6;
    const unit=n%2?100:10;
    return {model:{kind:"calc-compare",left:base*unit+" × "+groups,right:"（"+base+" × "+groups+"） × "+unit},
      steps:[
        num("first","まず、"+unit+"の まとまりの 数を もとめよう。",base*groups,
          base*unit+"は、"+unit+"が "+base+"こ。まとまりだけを "+groups+"倍に しよう。",base+"×"+groups+"＝"+base*groups+"こ。"),
        num("total","もとの 単位で 答えると いくつ？",base*groups*unit,
          unit+"の まとまりの 数に、"+unit+"を かけよう。",base*groups+"×"+unit+"＝"+base*groups*unit+"。"),
      ]};
  }

  const stage=(title,topics,build,solo=false)=>({title,topics,build,solo});
  const stages=[
    stage("かっこの 中を 先に 計算する",[orderTopic],parentheses),
    stage("たし算・ひき算より かけ算・わり算を 先に",[orderTopic],priority),
    stage("たす・ひくが ならぶ 式を 左から 進める",[orderTopic],n=>equalRank(n,false)),
    stage("かける・わるが ならぶ 式を 左から 進める",[orderTopic],n=>equalRank(n,true)),
    stage("4つの 数の 式を 一手ずつ 短く する",[orderTopic],nested),
    stage("一箱分を かっこに 入れて 場面を 式に する",[orderTopic,"tb-x-all-model"],story),
    stage("たす 順を 入れかえて 100を 作る",[property],n=>properties(n,"add")),
    stage("小数の まとまりで 10を 作る",[property],n=>properties(n,"decimal")),
    stage("かける 順を 工夫して 100を 作る",[property],n=>properties(n,"multiply")),
    stage("順を 入れかえられる 計算を 見分ける",[property],commute),
    stage("点の 配列を 分けて 二つの 積を たす",[property],n=>distribute(n,"split")),
    stage("取りのぞく 部分を ひいて 積を もとめる",[property],n=>distribute(n,"remove")),
    stage("同じ 一つ分を 見つけ、二つの 積を まとめる",[property],n=>distribute(n,"reverse")),
    stage("何十・何百の まとまりで かける",[property],powers),
    stage("自分で 計算の きまりを 使う",[orderTopic,property],
      n=>n%3===1 ? nested(n+10) : n%3===2 ? distribute(n+11,"reverse") : properties(n+11,"decimal"),true),
  ];

  return {title:"計算のきまり",stages,value,node,sequence,spoken,symbols};
})();
if(typeof module==="object") module.exports=GradeFourCalculation;
