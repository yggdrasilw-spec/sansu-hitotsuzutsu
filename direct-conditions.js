"use strict";

// The first item is guided. Later items require a new decision, including at
// equal totals. A hint or a checked error cannot be cleared by undoing a move.
const DirectConditions = (() => {
  const shop=(price,buy,own,ownedFirst=false)=>({kind:"buy-now",price,buy,own,ownedFirst});
  const boxes=(n,counts)=>({kind:"every-box",n,counts});
  const units={
    "g4-buy-now":{
      title:"今 買う 分の 代金",topics:["tb-x4-formula"],
      items:[shop(8,3,1),shop(12,4,2,true),shop(12,2,4),shop(30,3,2,true),shop(15,5,0)]
    },
    "g4-every-box":{
      title:"どの 箱も 同じ 数ずつか たしかめる",topics:["tb-x-all-model"],
      items:[boxes(3,[3,2,4]),boxes(4,[4,4,4]),boxes(4,[4,3,5]),boxes(2,[3,2,2,2]),boxes(5,[5,5,5,5])]
    }
  };
  const handled=q=>q?.kind==="buy-now"||q?.kind==="every-box";
  const state=()=>({picked:[],opened:[],assisted:false});
  const buying=q=>q.kind==="buy-now";
  const fields=q=>buying(q)?["amount"]:["decision"];
  const positions=(q,old)=>Array.from({length:old?q.own:q.buy},(_,i)=>i+(q.ownedFirst===old?0:old?q.buy:q.own));
  const allEqual=q=>q.counts.every(n=>n===q.n);
  function correct(q,d){
    const {picked,opened}=d.curriculum;
    if(buying(q))return picked.length===q.buy&&positions(q,false).every(i=>picked.includes(i))&&
      d.answers.amount!==""&&Number(d.answers.amount)===q.price*q.buy;
    return q.counts.every((_,i)=>opened.includes(i))&&d.answers.decision===(allEqual(q)?"same":"different");
  }
  const dots=n=>'<span class="dc-dots" aria-hidden="true">'+'<i></i>'.repeat(n)+'</span>';
  const ticket=(label,price)=>'<span class="dc-ticket">'+label+(price?'<b>'+price+'円</b>':'')+'</span>';
  const strip=(counts,n)=>'<div class="dc-boxes dc-strip">'+counts.map((c,i)=>
    '<div>'+dots(c)+'<b>'+c+'こ</b>'+(c!==n?'<small>ちがう</small>':'')+'</div>').join('')+'</div>';
  function intro(id,step,button){
    if(step>=3)return "";
    const pay=id==="g4-buy-now";
    const explanation=pay?[
      "1まい 7円。1まい 持っていて、2まい 買うよ。",
      "今 買う 2まいだけに、7円ずつ つけるよ。",
      "7円が 2つ。7 × 2 ＝ 14円。手もちの 分は はらわないよ。"
    ]:[
      "2こずつ 3箱なら、2 × 3。どの 箱も 2こだね。",
      "左から 1こ、右へ 移すよ。全部で 6こは 同じだね。",
      "1こ、2こ、3こ。もう「どの 箱も 2こずつ」とは いえないね。"
    ];
    const art=pay?'<div class="dc-demo">'+ticket("手もち")+ticket("買う",step&&7)+ticket("買う",step&&7)+'</div>':
      strip(step?[1,2,3]:[2,2,2],2);
    return '<div class="dc"><b>べつの 見本</b><p data-read-text>'+explanation[step]+'</p>'+art+
      button("intro",step===2?"やってみる":(pay?["買う 分に 値札を つける","代金を 見る"]:["1こ 移す","箱ごとに くらべる"])[step],'class="primary"')+'</div>';
  }
  function advice(q,d){
    const {picked,opened}=d.curriculum;
    if(buying(q)){
      if(positions(q,true).some(i=>picked.includes(i)))return "手もちの シールは もう 持っています。もう一度 おして 値札を 外そう。";
      if(picked.length!==q.buy)return "「今 買う」の シールを 1まいずつ おして、値札を つけよう。";
      if(!d.answers.amount)return "値札の 分だけ、代金を 入れよう。";
      if(+d.answers.amount===q.price+q.buy)return "円と 枚数は 足せません。1まいの ねだんを 買う 枚数だけ くり返そう。";
      if(q.own&&+d.answers.amount===q.price*(q.buy+q.own))return "手もちの 分まで 入っているよ。「今 買う」の 値札だけを たそう。";
      return q.price+"円の 値札が "+q.buy+"まい。"+q.price+" × "+q.buy+" を たしかめよう。";
    }
    const next=q.counts.findIndex((_,i)=>!opened.includes(i));
    if(next>=0)return (next+1)+"箱目を おして、中を 見よう。";
    if(!d.answers.decision)return "どの 箱にも "+q.n+"こずつ あるか、1箱ずつ 見よう。";
    const j=q.counts.findIndex(n=>n!==q.n);
    return j<0?"どの 箱にも "+q.n+"こずつ 入っているね。箱の 数と 中の 数を 分けて 見よう。":
      (j+1)+"箱目は "+q.counts[j]+"こ。全部の 数だけで 決めず、1箱ずつ "+q.n+"こか 見よう。";
  }
  function activity(q,d,{button,toggle,input}){
    const {picked,opened}=d.curriculum;
    let html;
    if(buying(q)){
      const group=old=>'<fieldset><legend>'+(old?"手もち "+q.own:"今 買う "+q.buy)+'まい</legend><div class="dc-group">'+
        (positions(q,old).map((i,j)=>toggle("dcprice-"+i,
          '<span aria-hidden="true">★</span><span>'+(j+1)+'まい目</span><b>'+(picked.includes(i)?q.price+'円':'値札なし')+'</b>',picked.includes(i))).join('')||'なし')+'</div></fieldset>';
      html='<p data-read-text>シールは 1まい '+q.price+'円。'+q.buy+'まい 買うよ。今 買う 分だけ おして、値札を つけよう。</p>'+
        group(q.ownedFirst)+group(!q.ownedFirst)+
        '<p>値札 '+picked.length+'まい　'+(picked.length?picked.map(()=>q.price).join(' ＋ '):'')+'</p>'+
        input(d,"amount","代金は 何円？",4);
    }else{
      const ready=opened.length===q.counts.length;
      html='<p data-read-text>'+q.n+' × '+q.counts.length+' の 図に なるかな。全部の 箱を おして 開こう。</p>'+
        '<div class="dc-boxes">'+q.counts.map((n,i)=>opened.includes(i)?
          '<div>'+ (i+1)+'箱目'+dots(n)+'<b>'+n+'こ</b></div>':
          button("dcopen-"+i,(i+1)+'箱目<br>開く')).join('')+'</div>'+
        (ready?'<p>どの 箱も '+q.n+'こずつ？</p><div class="dc-group">'+
        toggle("dcjudge-same","どれも "+q.n+"こ",d.answers.decision==="same")+
        toggle("dcjudge-different","ちがう 箱が ある",d.answers.decision==="different")+'</div>':'');
    }
    if(d.help)html+='<p class="question" data-read-text>'+(buying(q)?
      '手もちを のぞき、今 買う '+q.buy+'まいに '+q.price+'円ずつ。1まいの ねだん × 買う 枚数だよ。':
      'この '+dots(q.n)+' が 1箱分。同じ 数が どの 箱にも あるか くらべよう。')+'</p>';
    return '<div class="dc">'+html+'</div>';
  }
  function act(q,d,op,first){
    const s=d.curriculum,i=Number(first);
    if(op==="hint")s.assisted=true;
    if(op==="dcprice"&&buying(q)&&i>=0&&i<q.own+q.buy){
      s.picked=s.picked.includes(i)?s.picked.filter(n=>i!==n):[...s.picked,i];
      return {message:"値札 "+s.picked.length+"まい。"};
    }
    if(op==="dcopen"&&!buying(q)&&q.counts[i]&&!s.opened.includes(i)){
      s.opened.push(i);
      const next=q.counts.findIndex((_,j)=>!s.opened.includes(j));
      return {focus:next<0?'[data-action="dcjudge-same"]':'[data-action="dcopen-'+next+'"]',message:(i+1)+"箱目は "+q.counts[i]+"こ。"};
    }
    if(op==="dcjudge"&&!buying(q)&&s.opened.length===q.counts.length)d.answers.decision=first;
    return {};
  }
  return {handled,units,state,correct,fields,intro,act,activity,advice};
})();
if(typeof module==="object")module.exports=DirectConditions;
