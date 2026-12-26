"use strict";

const GradeSixLettersData = (() => {
  const meaning="tb-x6-letter-meaning", substitution="s6-letter";
  const stage=(title,topics,rows,solo=false)=>({title,topics,rows,solo});
  const task=(name,kind,k,b,values,phases,options={})=>({mode:"letter-expression",name,kind,k,b,values,phases,...options});
  const p=["letterRole","letterCard","letterValue"];
  const units={"letter-expressions":{title:"文字と式",stages:[
    stage("変わる量を選び、文字の場所に数を入れる",[meaning],[
      task("工作に使う袋","groups",3,2,[2,4],p,{intro:true}),
      task("折り紙を配る班","groups",4,1,[3,5],p),
      task("苗を置くトレー","groups",2,5,[6,8],p,{symbol:"a"}),
    ]),
    stage("同じ式に別の数を入れる",[substitution,meaning],[
      task("シールの小袋","groups",5,3,[2,6],["letterCard","letterValue","letterNextCard","letterNextValue"],{intro:true}),
      task("見学を待つ組","groups",6,2,[4,7],["letterCard","letterValue","letterNextCard","letterNextValue"]),
      task("集めた切手","add",1,12,[5,8],["letterNextCard","letterNextValue"]),
    ]),
    stage("一つ分、個数、別にある量を式で表す",[meaning],[
      task("文房具の袋","groups",7,4,[2,3],["letterBuild","letterCard","letterValue"],{intro:true}),
      task("収穫物を入れる箱","groups",8,5,[3,5],["letterBuild","letterExpression"]),
      task("実験のビーズ箱","groups",9,1,[2,4],["letterExpression","letterValue"]),
    ]),
    stage("残る量や、一人分を文字の式で表す",[meaning,substitution],[
      task("使った紙コップ","remaining",1,32,[9,14],["letterBuild","letterExpression","letterValue"]),
      task("ボールを分ける班","share",4,0,[20,36],["letterBuild","letterCard","letterValue"]),
      task("返却された資料","remaining",1,58,[17,26],["letterExpression","letterNextValue"]),
    ]),
    stage("同じ量を表す別の書き方を確かめる",[meaning,substitution],[
      task("積み木の箱","groups",4,9,[3,7],["letterEquivalent","letterExpression"]),
      task("植木のポット","groups",3,11,[2,5],["letterEquivalent","letterNextValue"],{symbol:"a"}),
      task("保管するメダル","add",1,16,[9,14],["letterEquivalent","letterExpression"]),
    ]),
    stage("式と、入れる数と、答えの量を結ぶ",[meaning,substitution],[
      task("寄せ書きのカード","groups",5,7,[4,9],["letterRole","letterExpression","letterNextValue"]),
      task("使った布シール","remaining",1,64,[21,27],["letterBuild","letterCard","letterValue"]),
      task("班で分ける材料","share",6,0,[30,54],["letterRole","letterExpression","letterNextValue"],{symbol:"a"}),
    ]),
    stage("別の場面を、文字と式で自分で確かめる",[meaning,substitution],[
      task("作品の保管ケース","groups",12,7,[3,6],["letterRole","letterExpression"]),
      task("飲み物を分けるカップ","share",8,0,[56,72],["letterValue","letterNextValue"]),
      task("もらった記念の札","add",1,24,[11,19],["letterExpression","letterNextValue"],{symbol:"a"}),
      task("貸し出した予備の鉛筆","remaining",1,78,[13,29],["letterExpression","letterValue"]),
      task("展示会の台","groups",11,8,[5,9],["letterEquivalent","letterNextValue"]),
      task("仕分ける封筒","share",7,0,[42,63],["letterRole","letterExpression","letterValue"]),
    ],true),
  ]}};
  const symbol=q=>q.symbol||"x";
  const tuple=q=>q.kind==="remaining"?[-1,q.b]:q.kind==="share"?[1/q.k,0]:[q.k,q.b];
  const expression=(q,variable=symbol(q))=>q.kind==="remaining"?q.b+" − "+variable:q.kind==="share"?variable+" ÷ "+q.k:
    q.kind==="add"?variable+" + "+q.b:q.k+" × "+variable+" + "+q.b;
  const alternate=q=>q.kind==="remaining"?q.b+" + (0 − "+symbol(q)+")":q.kind==="share"?symbol(q)+" × (1 ÷ "+q.k+")":
    q.kind==="add"?q.b+" + "+symbol(q):q.b+" + "+symbol(q)+" × "+q.k;
  const wrong=q=>q.kind==="remaining"?symbol(q)+" − "+q.b:q.kind==="share"?symbol(q)+" × "+q.k:
    q.kind==="add"?symbol(q)+" − "+q.b:q.k+" × ("+symbol(q)+" + "+q.b+")";
  const valueAt=(q,n)=>{const [a,b]=tuple(q);return q.kind==="share"?n/q.k:a*n+b;};
  const roles={
    groups:["袋や箱などの数","全部の個数","一つに入る個数"],
    remaining:["使った個数","残った個数","はじめの個数"],
    share:["分ける前の全部の個数","一人分の個数","分ける人数"],
    add:["あとから増えた個数","今ある全部の個数","はじめの個数"],
  };
  const prompts={
    letterRole:"数が変わったら別の数を入れます。この文字は、どの量を表しますか。",
    letterCard:"はじめの数のカードを、文字の場所に入れよう。",
    letterValue:"はじめの数を入れたときの、式の値を求めよう。",
    letterNextCard:"次の数のカードを、同じ文字の場所に入れよう。",
    letterNextValue:"次の数を入れたときの、式の値を求めよう。",
    letterBuild:"場面に合う式を選ぼう。",
    letterExpression:"求めたい量を、文字を使う式で書こう。",
    letterEquivalent:"同じ数を入れるといつも同じ値になる式を選ぼう。",
  };
  const letterKeys=["letterValue","letterNextValue","letterExpression"];
  function options(q,key) {
    if(key==="letterRole") return roles[q.kind].map((label,i)=>[["input","output","fixed"][i],label]);
    if(key==="letterCard"||key==="letterNextCard") return q.values.map(n=>[String(n),String(n)]);
    if(key==="letterBuild") return keyChoices(q,expression(q));
    if(key==="letterEquivalent") return keyChoices(q,alternate(q));
    return null;
  }
  function keyChoices(q,correct) {
    const rows=[["first",correct],["swapped",wrong(q)],["difference",symbol(q)+" + "+(q.b+q.k+2)]];
    return q.kind==="groups"?[rows[1],rows[0],rows[2]]:q.kind==="share"?[rows[2],rows[1],rows[0]]:rows;
  }
  const targets={
    letterRole:()=>"input",letterCard:q=>String(q.values[0]),letterNextCard:q=>String(q.values[1]),
    letterValue:q=>valueAt(q,q.values[0]),letterNextValue:q=>valueAt(q,q.values[1]),
    letterBuild:()=>"first",letterEquivalent:()=>"first",letterExpression:expression,
  };

  // Evaluate an elementary expression as [coefficient of the letter, constant].
  // Every multiplication has a constant side, and every divisor is a nonzero constant.
  function affine(text,variable) {
    const source=String(text).normalize("NFKC").replace(/\s/g,"").replace(/[×·]/g,"*").replace(/÷/g,"/").replace(/[−–]/g,"-");
    const tokens=source.match(/\d+(?:\.\d+)?|[a-z()+*/-]/g)||[];
    if (!source||source.length>48||tokens.join("")!==source) return null;
    let i=0,used=false;
    const take=()=>tokens[i++];
    function atom() {
      const token=take();
      if (token==="(") {const value=sum();if(take()!==")")throw Error();return value;}
      if (token==="+") return atom();
      if (token==="-") return atom().map(n=>-n);
      if (token===variable) {used=true;return [1,0];}
      if (token&&/^\d/.test(token)) return [0,Number(token)];
      throw Error();
    }
    function product() {
      let [a,b]=atom();
      while (["*","/",variable,"("].includes(tokens[i])) {
        const operator=tokens[i]==="/"||tokens[i]==="*"?take():"*";
        const [c,d]=atom();
        if(operator==="/") {
          if(c||!d) throw Error();
          a/=d;b/=d;
        } else {
          if(a&&c) throw Error();
          [a,b]=[a*d+b*c,b*d];
        }
      }
      return [a,b];
    }
    function sum() {
      let [a,b]=product();
      while(tokens[i]==="+"||tokens[i]==="-") {
        const s=take()==="+"?1:-1, [c,d]=product();
        a+=s*c;b+=s*d;
      }
      return [a,b];
    }
    try {
      const result=sum();
      return i===tokens.length&&result.every(Number.isFinite)?{result,used}:null;
    } catch {return null;}
  }
  function check(q,key,value) {
    if (key==="letterExpression") {
      const raw=String(value).trim();
      if(!raw) return "empty";
      const parsed=affine(raw,symbol(q));
      if(!parsed) return "letterFormat";
      if(!parsed.used) return "letterMissing";
      return parsed.result.every((n,i)=>Math.abs(n-tuple(q)[i])<1e-10)?"":"letterExpression";
    }
    const expected=targets[key](q);
    if (letterKeys.includes(key)) {
      const raw=String(value).normalize("NFKC").trim().replace(/\s*個$/,"");
      if (!/^[+-]?(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d+)?$/.test(raw)) return "format";
      const result=Number(raw.replace(/,/g,""));
      if (result===expected) return "";
      if (result===targets[key==="letterValue"?"letterNextValue":"letterValue"](q)) return "letterOtherCard";
      return key;
    }
    return expected===value?"":value===""?"empty":key;
  }
  return {units,options,prompts,targets,numeric:letterKeys,board:[],check,symbol,tuple,valueAt,roles,expression,alternate,wrong,affine};
})();
if(typeof module==="object"&&module.exports) module.exports=GradeSixLettersData;
