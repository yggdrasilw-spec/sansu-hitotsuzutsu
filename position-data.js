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
  const places = ["一", "十", "百", "千"];
  const mathOp = {"+":"＋","-":"−","×":"×"};
  const tier = ["わくを 見て 書く","線を 見て 書く","自分で 書く"];
  const digit = (n,i) => Math.floor(n/10**i)%10;
  const digits = (n,put) => Array.from(String(n)).reverse().forEach((value,col)=>put(Number(value),col));

  function problem([a,b,op]) {
    const answer = op==="+" ? a+b : op==="-" ? a-b : a*b;
    const width = Math.max(String(a).length,String(answer).length);
    const steps = [];
    const add = (row,col,value,task) => steps.push({row,col,value,task});
    digits(b,(n,i)=>add("lower",i,n,"lower"));
    if(op==="-") {
      const working = Array.from({length:width},(_,i)=>digit(a,i));
      for(let i=0;i<width;i++) {
        const bottom = digit(b,i);
        if(working[i]<bottom) {
          let donor = i+1;
          while(working[donor]===0) donor++;
          for(let j=donor;j>i;j--) {
            add("upper",j,null,"cancel");
            add("memo",j,--working[j],"borrow");
            if(!steps.some(s=>s.row==="upper"&&s.col===j-1)) add("upper",j-1,null,"cancel");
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
  return {units,places,tier,digit,problem};
})();
if (typeof module==="object") module.exports=PositionData;
