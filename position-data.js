"use strict";

const PositionData = (() => {
  const units = {
    column: {
      title: "2年 たし算・ひき算の ひっ算",
      rows: [[47,8,"+"],[72,6,"-"],[35,27,"+"],[61,26,"-"],[56,38,"+"],[84,37,"-"]],
    },
    written: {
      title: "3年 たし算・ひき算の 筆算",
      rows: [[267,85,"+"],[503,68,"-"],[468,357,"+"],[703,86,"-"],[584,278,"+"],[904,157,"-"]],
    },
    "written-multiply": {
      title: "3年 かけ算の 筆算",
      rows: [[39,4,"×"],[36,24,"×"],[78,5,"×"],[47,36,"×"],[67,8,"×"],[58,47,"×"]],
    },
  };
  const story = {
    title: "お話から 式と ひっ算へ",
    rows: [
      {pair:[216,48,"+"], sense:"total", text:"一組が 216本、二組が 48本の 花の なえを そだてています。あわせて 何本 ありますか。"},
      {pair:[302,76,"-"], sense:"remain", text:"紙の かざりが 302こ あります。76こ 使いました。のこりは 何こですか。"},
      {pair:[157,68,"+"], sense:"total", text:"ビーズが 箱に 157こ、ふくろに 68こ あります。ぜんぶで 何こですか。"},
      {pair:[386,59,"-"], sense:"difference", text:"黄色の ふせんが 386まい、青の ふせんが 59まい あります。黄色は 青より 何まい 多いですか。"},
    ],
  };
  const places = ["一", "十", "百", "千"];
  const mathOp = {"+":"＋","-":"−","×":"×"};
  const tier = ["わくを 見て 書く","線を 見て 書く","自分で 書く"];
  const digit = (n,i) => Math.floor(n/10**i)%10;
  const digits = (n,put) => Array.from(String(n)).reverse().forEach((value,col)=>put(Number(value),col));

  function problem([a,b,op], {placeUpper=false} = {}) {
    const answer = op==="+" ? a+b : op==="-" ? a-b : a*b;
    const width = Math.max(String(a).length,String(answer).length);
    const steps = [];
    const add = (row,col,value,task) => steps.push({row,col,value,task});
    if (placeUpper) digits(a,(n,i)=>add("upper",i,n,"upper"));
    digits(b,(n,i)=>add("lower",i,n,"lower"));
    if(op==="-") {
      const working = Array.from({length:width},(_,i)=>digit(a,i));
      for(let i=0;i<width;i++) {
        const bottom = digit(b,i);
        if(working[i]<bottom) {
          let donor = i+1;
          while(working[donor]===0) donor++;
          for(let j=donor;j>i;j--) {
            const source = placeUpper && steps.some(s=>s.row==="memo" && s.col===j) ? "memo" : "upper";
            add(source,j,null,"cancel");
            add("memo",j,--working[j],"borrow");
            if(!steps.some(s=>s.row==="upper"&&s.col===j-1&&s.task==="cancel")) add("upper",j-1,null,"cancel");
            working[j-1]+=10;
            add("memo",j-1,working[j-1],"receive");
          }
        }
        add("result",i,working[i]-bottom,"result");
      }
    } else if(op==="+") {
      let carry=0;
      for(let i=0;i<width;i++) {
        const amount=digit(a,i)+digit(b,i)+carry;
        add("result",i,amount%10,"result");
        carry=Math.floor(amount/10);
        if(carry) add("memo",i+1,carry,"carry");
      }
    } else {
      const two = b>=10;
      for(let line=0;line<(two?2:1);line++) {
        const multiplier=digit(b,line);
        const row=two?(line?"second":"first"):"result";
        let carry=0;
        for(let i=0;i<String(a).length;i++) {
          const amount=digit(a,i)*multiplier+carry;
          add(row,i+line,amount%10,two?row:"result");
          carry=Math.floor(amount/10);
          if(carry) add(line?"memo2":"memo",i+line+1,carry,"carry");
        }
        if(carry) add(row,String(a).length+line,carry,two?row:"result");
      }
      if(two) digits(answer,(n,i)=>add("result",i,n,"sum"));
    }
    return {a,b,op:mathOp[op],width,steps,answer,two:op==="×"&&b>=10};
  }
  function checkStoryEquation(raw, [a,b,op]) {
    const text = String(raw ?? "").normalize("NFKC").replace(/\s/g,"").replace(/[−–]/g,"-");
    if (!text) return {issue:"blank"};
    const parts = /^(\d{1,3})([+-])(\d{1,3})(?:=(\d{0,3}))?$/.exec(text);
    if (!parts) return {issue:"format"};
    const [,left,sign,right,end] = parts;
    if (sign !== op) return {issue:"sign"};
    const reverse = +left === b && +right === a;
    if (+left !== a || +right !== b) {
      if (!reverse) return {issue:"numbers"};
      if (op === "-") return {issue:"order"};
    }
    const result = op === "+" ? a+b : a-b;
    if (end && +end !== result) return {issue:"answer"};
    return {pair:[+left,+right,op]};
  }

  return {units,story,places,tier,digit,problem,checkStoryEquation};
})();
if (typeof module==="object") module.exports=PositionData;
