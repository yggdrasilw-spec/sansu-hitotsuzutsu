"use strict";

const CurriculumOperations = (() => {
  const units = {
    "g3-substitute": {
      topics:["tb-x3-box-expression"],
      title:"□に 数を 入れて 式を たしかめる",
      hint:"□に カードを 一つ 入れて、左の 式を 計算しよう。左と 右が 同じ 数なら、式は 成り立つよ。",
      items:[
        {kind:"substitution",op:"＋",known:9,target:22,first:false,candidates:[12,13,14]},
        {kind:"substitution",op:"×",known:4,target:28,first:true,candidates:[8,6,7]},
        {kind:"substitution",op:"＋",known:18,target:34,first:true,candidates:[16,15,17]},
      ],
    },
    "g3-motif": {
      topics:["tb-g3-isosceles-equilateral","tb-g3-circle-elements"],
      title:"円と 三角形を 組み合わせて もようを 作る",
      hint:"もようの ひと組を 左から 見よう。円が あるか、三角形が どちらを 向くかを、一つずつ 合わせよう。",
      items:[
        {kind:"motif",sample:[1,2,5],seed:true},
        {kind:"motif",sample:[4,3,2]},
        {kind:"motif",sample:null},
      ],
    },
    "g4-fraction-build": {
      topics:["tb-f4-equivalent-frac"],
      title:"単位分数を かえて 同じ 大きさを 作る",
      hint:"二本の 帯の 1は 同じ 長さ。小片が 小さく なったら、同じ 長さに するには 何こ 必要かな。",
      items:[
        {kind:"new-units",target:[1,2],choices:[2,3,4,6],seed:true},
        {kind:"new-units",target:[2,3],choices:[3,4,6,9]},
        {kind:"new-units",target:[3,4],choices:[2,4,8,12]},
      ],
    },
  };
  const kinds = new Set(["substitution","motif","new-units"]);
  const handled = q=>kinds.has(q.kind);
  const same = (left,right)=>left.length===right.length&&left.every((n,i)=>n===right[i]);
  const valueFor = (q,n)=>q.op==="×"?q.known*n:q.known+n;
  const bits = [1,2,4];
  const plans = {
    substitution: ()=>({candidate:null,checks:{}}),
    motif: q=>({tiles:q.seed?[...q.sample,0,0,0]:[0,0,0,0,0,0],slot:q.seed?3:0}),
    "new-units": q=>({bars:q.seed?[{den:2,count:1},{den:0,count:0}]:[{den:0,count:0},{den:0,count:0}]}),
  };
  const state = q=>plans[q.kind](q);
  const fields = q=>q.kind==="substitution"?["solution"]:q.kind==="new-units"?["numerator0","numerator1"]:[];

  function correct(q,d){
    const s=d.curriculum;
    if(q.kind==="substitution"){
      return q.candidates.every(n=>s.checks[n]===valueFor(q,n))&&
        q.candidates.some(n=>String(n)===d.answers.solution&&valueFor(q,n)===q.target);
    }
    if(q.kind==="motif"){
      const motif=s.tiles.slice(0,3);
      const matches=q.sample?same(q.sample,motif):(
        motif.every(Boolean)&&new Set(motif).size===3&&motif.some(n=>n&1)&&motif.some(n=>n&6)
      );
      return matches&&same(s.tiles.slice(3),motif);
    }
    const [n,b]=q.target;
    return s.bars[0].den!==s.bars[1].den&&s.bars.every(({count,den},i)=>
      q.choices.includes(den)&&count*b===n*den&&d.answers["numerator"+i]===String(count));
  }

  const equation = (q,n)=>q.first?n+" "+q.op+" "+q.known:q.known+" "+q.op+" "+n;
  function substitution(q,d,{button,toggle,input}){
    const s=d.curriculum, active=s.candidate, all=q.candidates.every(n=>s.checks[n]!==undefined);
    const cards=q.candidates.map(n=>toggle("csubpick-"+n,String(n),n===active)).join("");
    const progress=q.candidates.map(n=>{
      if(s.checks[n]===undefined)return "";
      const result=s.checks[n];
      return '<li>'+equation(q,n)+' ＝ '+result+'。右の '+q.target+'と '+(result===q.target?"同じ":"ちがう")+'。</li>';
    }).join("");
    return '<p data-read-question><strong>'+equation(q,"□")+' ＝ '+q.target+'</strong></p>'+
      '<p>カードを 一つずつ □に 入れて、左の 計算を たしかめよう。</p><div class="fo-entry">'+cards+'</div>'+
      (active===null?"":'<p>左は '+equation(q,active)+'。右は '+q.target+'。</p>'+
        '<div class="fo-entry">'+input(d,"evaluate","左の 計算は いくつ？",3)+button("csubtest","この 数を たしかめる")+'</div>')+
      (progress?'<ul class="fo-sub-history" aria-label="ためした カード">'+progress+'</ul>':"")+
      (all?input(d,"solution","式が 成り立つ □の 数は？",3):"");
  }

  const shapes=[["円",1],["上向きの 正三角形",2],["下向きの 二等辺三角形",4]];
  const tileName=mask=>shapes.filter(([,bit])=>mask&bit).map(([name])=>name).join("と")||"空";
  function tile(mask){
    const label=tileName(mask);
    return '<svg class="fo-motif-tile" role="img" aria-label="'+label+'" viewBox="0 0 44 44">'+
      (mask&1?'<circle cx="22" cy="22" r="18" />':"")+
      (mask&2?'<polygon points="22,5 7,'+(5+15*Math.sqrt(3))+' 37,'+(5+15*Math.sqrt(3))+'" />':"")+
      (mask&4?'<polygon points="11,12 33,12 22,39" />':"")+'</svg>';
  }
  function motif(q,d,{button,toggle}){
    const s=d.curriculum;
    const grid=(start)=>'<div class="fo-motif-grid">'+s.tiles.slice(start,start+3).map((mask,i)=>{
      const slot=start+i;
      return button("cmslot-"+slot,tile(mask),'aria-label="マス '+(slot+1)+'：'+tileName(mask)+'" aria-pressed="'+(s.slot===slot)+'"'+(q.seed&&slot<3?" disabled":""));
    }).join("")+'</div>';
    return (q.sample?'<p>見本の 順番を 二回 ならべよう。</p><div class="fo-motif-sample" aria-label="見本">'+q.sample.map(tile).join("")+'</div>':
      '<p>円と 三角形を 使って、ちがう 3枚の かざりを 作ろう。同じ 順で、もう一組 作ろう。</p>')+
      '<p>一組目</p>'+grid(0)+'<p>二組目</p>'+grid(3)+
      '<p>マスを えらび、図形を 入れたり はずしたり しよう。</p><div class="fo-entry">'+
      shapes.map(([label,bit])=>toggle("cmshape-"+bit,label,Boolean(s.tiles[s.slot]&bit))).join("")+'</div>';
  }

  function strip(den,count,label){
    return '<div class="fo-fraction-strip" role="img" aria-label="'+label+'" style="--part-count:'+den+'">'+
      Array.from({length:den},(_,i)=>'<span'+(i<count?' class="filled"':"")+'></span>').join("")+'</div>';
  }
  function newUnits(q,d,{button,toggle,input}){
    const [n,b]=q.target;
    const boards=d.curriculum.bars.map(({count,den},i)=>{
      const label=i===0?"上":"下";
      return '<fieldset><legend>'+label+'の 帯</legend><div class="fo-entry">'+
        q.choices.map(k=>toggle("cfden-"+i+"-"+k,k+"等分",k===den)).join("")+'</div>'+
        strip(den||1,count,den?den+"等分のうち "+count+"こ":"まだ 分けていない 帯")+
        '<div class="fo-entry">'+button("cfadd-"+i,"小片を 1こ おく",count>=den?"disabled":"")+
        button("cfback-"+i,"1こ もどす",count===0?"disabled":"")+
        input(d,"numerator"+i,label+"の帯の 分子は？")+'</div></fieldset>';
    }).join("");
    return '<p>二本の 帯を ちがう 数に 等分して、見本と 同じ 長さを 作ろう。</p>'+
      '<p>見本 '+n+'/'+b+'</p>'+strip(b,n,b+"等分のうち "+n+"こ")+'<div class="g2-number-boards">'+boards+'</div>';
  }
  const activities = {substitution,motif,"new-units":newUnits};
  const activity = (q,d,controls)=>activities[q.kind](q,d,controls);

  function act(q,d,op,i,value){
    const s=d.curriculum;
    if(q.kind==="substitution"){
      if(op==="csubpick"&&q.candidates.includes(i)){
        s.candidate=i;
        d.answers.evaluate=s.checks[i]===undefined?"":String(s.checks[i]);
        return {focus:'input[data-answer="evaluate"]'};
      }
      if(op==="csubtest"&&s.candidate!==null){
        if(!d.answers.evaluate)return {focus:'input[data-answer="evaluate"]',message:"左の 計算を 入れよう。"};
        const result=Number(d.answers.evaluate);
        if(result!==valueFor(q,s.candidate)){
          d.tried=true;
          return {focus:'input[data-answer="evaluate"]',message:"□に 入れた 数で、左を もう一度 計算しよう。"};
        }
        s.checks[s.candidate]=result;
        const next=q.candidates.find(n=>s.checks[n]===undefined);
        return {focus:next===undefined?'input[data-answer="solution"]':'[data-action="csubpick-'+next+'"]',
          message:result===q.target?"左と 右が 同じ。式が 成り立つよ。":"左と 右が ちがうよ。"};
      }
    }
    if(q.kind==="motif"){
      if(op==="cmslot"&&i>=0&&i<s.tiles.length&&!(q.seed&&i<3))s.slot=i;
      if(op==="cmshape"&&bits.includes(i))s.tiles[s.slot]^=i;
    }
    if(q.kind==="new-units"&&s.bars[i]){
      const bar=s.bars[i], den=Number(value);
      if(op==="cfden"&&q.choices.includes(den)&&bar.den!==den){
        bar.den=den;
        bar.count=0;
        delete d.answers["numerator"+i];
      }
      if(op==="cfadd"&&bar.count<bar.den){
        bar.count++;
        if(bar.count===bar.den)return {focus:'input[data-answer="numerator'+i+'"]'};
      }
      if(op==="cfback"&&bar.count>0){
        bar.count--;
        if(!bar.count)return {focus:'[data-action="cfadd-'+i+'"]'};
      }
    }
    return {};
  }
  return {units,handled,state,correct,fields,activity,act,valueFor};
})();
if(typeof module==="object")module.exports=CurriculumOperations;
