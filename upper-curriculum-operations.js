"use strict";

const UpperCurriculumOperations = (() => {
  const units={
    "g5-compare-converted":{
      title:"二つの 分数を 通分して くらべる",topics:["c-equivalent","c-common","c-order"],
      hint:"帯の 1は 同じ 長さ。両方を 同じ 小片に 分け直したら、ぬった 小片の 数を くらべよう。",
      items:[
        {kind:"fraction-pair",pair:[[2,3],[3,4]],choices:[6,8,12,24],guided:true},
        {kind:"fraction-pair",pair:[[3,5],[5,8]],choices:[15,16,40,80]},
        {kind:"fraction-pair",pair:[[2,6],[3,9]],choices:[12,18,36,60]},
      ],
    },
    "g5-choose-unit":{
      title:"くらべる 目的で 1あたりを えらぶ",topics:["tb-r5-unitize-per1","s5-unit"],
      hint:"一人が 使える 広さなら、人の 数で 割るよ。1 m²に 何人かなら、広さで 割るよ。",
      items:[
        {kind:"purpose-unit",question:"一人が 使える 広さが 大きいのは どちら？",rows:[[6,18],[8,16]],base:0},
        {kind:"purpose-unit",question:"1 m²に 集まる 人数が 多いのは どちら？",rows:[[24,8],[15,5]],base:1},
        {kind:"purpose-unit",question:"一人が 使える 広さが 大きいのは どちら？",rows:[[9,18],[7,28]],base:0},
      ],
    },
    "g5-ratio-two-bases":{
      title:"二組の 基準を えらび、割合を 比べる",topics:["s5-base","s5-part","tb-d5-pie-band","tb-d5-stat-conclude"],
      hint:"割合の 1に なるのは、その 組の 全部。くらべる 量は、その 中の 条件に 合う 量だよ。",
      items:[
        {kind:"ratio-pair",question:"種が 芽を 出した 割合が 大きいのは どちら？",
          labels:["まいた 種","芽が 出た 種","芽が 出なかった 種"],rows:[[20,12,8],[30,15,15]],whole:0,part:1},
        {kind:"ratio-pair",question:"箱のうち 再生紙の 箱の 割合が 大きいのは どちら？",
          labels:["再生紙の 箱","箱の 全部","再生紙ではない 箱"],rows:[[14,20,6],[32,40,8]],whole:1,part:0},
        {kind:"ratio-pair",question:"しおりのうち 緑の 割合が 大きいのは どちら？",
          labels:["青の しおり","緑の しおり","しおりの 全部"],rows:[[6,9,15],[14,21,35]],whole:2,part:1},
      ],
    },
    "g6-fraction-laws":{
      title:"分数の かけ算を 入れかえ、まとめ直す",topics:["tb-o6-frac-properties"],
      hint:"かける 三つの 数を 変えずに、並ぶ 順と、先に かける 二つを 変えてみよう。",
      items:[
        {kind:"product-laws",factors:[[1,2],[2,3],[3,5]],guided:true},
        {kind:"product-laws",factors:[[2,5],[3,4],[5,6]]},
        {kind:"product-laws",factors:[[3,7],[2,3],[7,8]]},
      ],
    },
    "g6-study-conditions":{
      title:"調べ方を 決め、条件を そろえて 比べ直す",topics:["tb-d6-stat-choice","tb-d6-critical"],
      hint:"何を くらべたいのかを 見よう。同じ 条件で 集めた 二組の 記録を 使い、条件の 外の 記録を 外して 比べ直そう。",
      items:[
        {kind:"study-conditions",place:"同じ 教室",unit:"秒",question:"紙の こまが 長く 回るのは どちら？",
          rows:[[8,12,26,10],[12,16,6,14]],excluded:2},
        {kind:"study-conditions",place:"同じ コース",unit:"cm",question:"車が 遠くまで 進むのは どちら？",
          rows:[[19,69,23,21],[25,3,29,27]],excluded:1},
        {kind:"study-conditions",place:"同じ 机",unit:"秒",question:"紙の ふねが 長く 浮くのは どちら？",
          rows:[[22,26,24,4],[17,21,19,39]],excluded:3},
      ],
    },
  };
  const upperKinds=new Set(Object.values(units).map(unit=>unit.items[0].kind));
  const handled=q=>upperKinds.has(q.kind);
  const two=()=>[null,null];
  const recordTypes={
    "fraction-pair":q=>({den:q.guided?[12,null]:two()}),
    "purpose-unit":()=>({base:null}),
    "ratio-pair":()=>({bases:two(),parts:two(),bars:[0,0]}),
    "product-laws":q=>({order:q.guided?[1,0,2]:[0,1,2],selected:null,bracket:0}),
    "study-conditions":()=>({plan:null,taken:[[],[]],omit:[[],[]]}),
  };
  const state=q=>recordTypes[q.kind](q);
  const requested={
    "fraction-pair":["num0","num1","compare"],
    "purpose-unit":["rate0","rate1","compare"],
    "ratio-pair":["rate0","rate1","compare"],
    "product-laws":["pairNum","pairDen","swapNum","swapDen","changedNum","changedDen","baseNum","baseDen"],
    "study-conditions":["before0","before1","after0","after1","startcompare","compare","reason"],
  };
  const fields=q=>requested[q.kind];
  const answer=(d,id,n)=>d.answers[id]===String(n);
  const comparison=(a,b)=>Math.sign(a-b);
  const cmp=(d,a,b,id="compare")=>answer(d,id,comparison(a,b)+1);
  const sum=values=>values.reduce((a,b)=>a+b,0);
  const average=values=>sum(values)/values.length;
  const product=values=>values.reduce(([a,b],[c,e])=>[a*c,b*e],[1,1]);
  const match=(d,key,[n,b])=>{
    const numerator=Number(d.answers[key+"Num"]),denominator=Number(d.answers[key+"Den"]);
    return denominator>0&&numerator*b===n*denominator;
  };
  const ratio=(q,i)=>q.rows[i][q.part]*100/q.rows[i][q.whole];
  function correct(q,d){
    const s=d.curriculum;
    if(q.kind==="fraction-pair"){
      const [common,right]=s.den;
      const nums=q.pair.map(([n,b])=>n*common/b);
      return Number.isInteger(common)&&common===right&&q.choices.includes(common)&&
        q.pair.every(([,b],i)=>common%b===0&&answer(d,"num"+i,nums[i]))&&cmp(d,...nums);
    }
    if(q.kind==="purpose-unit"){
      const rates=q.rows.map(row=>row[1-q.base]/row[q.base]);
      return s.base===q.base&&rates.every((n,i)=>answer(d,"rate"+i,n))&&cmp(d,...rates);
    }
    if(q.kind==="ratio-pair"){
      const rates=q.rows.map((_,i)=>ratio(q,i));
      return rates.every((percent,i)=>s.bases[i]===q.whole&&s.parts[i]===q.part&&s.bars[i]===percent&&
        answer(d,"rate"+i,percent))&&cmp(d,...rates);
    }
    if(q.kind==="product-laws"){
      const values=q.factors;
      const changed=s.order.map(i=>values[i]);
      return new Set(s.order).size===3&&s.order.some((i,j)=>i!==j)&&s.bracket===1&&
        match(d,"pair",product(changed.slice(1)))&&match(d,"swap",product(changed))&&match(d,"changed",product(changed))&&match(d,"base",product(values));
    }
    const before=q.rows.map(average);
    const after=q.rows.map(row=>average(row.filter((_,i)=>i!==q.excluded)));
    return s.plan===0&&q.rows.every((row,i)=>s.taken[i].length===row.length&&
      s.omit[i].length===1&&s.omit[i][0]===q.excluded&&answer(d,"before"+i,before[i])&&answer(d,"after"+i,after[i]))&&
      cmp(d,...before,"startcompare")&&cmp(d,...after)&&answer(d,"reason",1);
  }

  const names=["A","B"];
  const wrap=html=>'<div class="fo-entry">'+html+'</div>';
  const box=(label,html)=>'<fieldset><legend>'+label+'</legend>'+html+'</fieldset>';
  const wrapper=html=>'<div class="g2-number-boards">'+html+'</div>';
  const frac=([n,b])=>n+"/"+b;
  function compare(d,toggle,id="compare"){
    const words=["Bの方が 大きい","同じ","Aの方が 大きい"];
    return wrap(words.map((word,i)=>toggle("upperanswer-"+id+"-"+i,word,answer(d,id,i))).join(""));
  }
  const strip=(color,parts,label)=>'<div class="fo-fraction-strip" role="img" aria-label="'+label+
    '" style="--part-count:'+parts+'">'+Array.from({length:parts},(_,i)=>
      '<span'+(i<color?' class="filled"':"")+'></span>').join("")+'</div>';
  function fractionPair(q,d,{toggle,input}){
    const s=d.curriculum;
    return '<p>AとBを 同じ 大きさの 小片に 分け直し、二つの 分数の 大きさを くらべよう。</p>'+
      wrapper(q.pair.map(([n,b],i)=>{
        const den=s.den[i], canSplit=den&&den%b===0, count=canSplit?n*den/b:n;
        return box(names[i]+"　"+frac([n,b]),wrap(q.choices.map(k=>
          toggle("upperden-"+i+"-"+k,k+"等分",den===k)).join(""))+
          strip(count,canSplit?den:b,canSplit?den+"等分のうち "+count+"こ":b+"等分のもとの帯")+
          (den&&!canSplit?'<p>もとの 区切りを どれも 同じ 数に 分けられるかな。</p>':"")+
          input(d,"num"+i,"新しい 分子は？",3));
      }).join(""))+compare(d,toggle);
  }
  function purposeUnit(q,d,{toggle,input}){
    const selected=d.curriculum.base;
    const baseNames=["人数","広さ"];
    return '<p>'+q.question+'</p><p>Aは '+q.rows[0][0]+'人・'+q.rows[0][1]+' m²。Bは '+q.rows[1][0]+'人・'+q.rows[1][1]+
      ' m²。</p><p>何を 1に そろえる？</p>'+wrap(["1人に そろえる","1 m²に そろえる"].map((text,i)=>
        toggle("upperbase-"+i,text,selected===i)).join(""))+
      (selected===null?"":wrapper(q.rows.map((row,i)=>box(names[i],
        '<p>'+baseNames[1-selected]+' ÷ '+baseNames[selected]+'　'+row[1-selected]+' ÷ '+row[selected]+'</p>'+
        input(d,"rate"+i,selected===0?"1人あたり（m²）":"1 m²あたり（人）",3))).join(""))+compare(d,toggle));
  }
  function ratioPair(q,d,{button,toggle,input}){
    const s=d.curriculum;
    return '<p>'+q.question+'　もとに する 量と、くらべる 量を、二組とも えらぼう。</p>'+
      wrapper(q.rows.map((row,i)=>{
        const picks=(name,current,action)=>box(name,wrap(row.map((n,k)=>toggle(action+"-"+i+"-"+k,
          q.labels[k]+" "+n,current===k)).join("")));
        const ready=s.bases[i]!==null&&s.parts[i]!==null;
        return box(names[i],picks("もとに する 量",s.bases[i],"upperratioBase")+
          picks("くらべる 量",s.parts[i],"upperratioPart")+(ready?
            '<p>'+row[s.parts[i]]+' ÷ '+row[s.bases[i]]+' × 100</p>'+strip(s.bars[i]/5,20,s.bars[i]+"％を ぬった 帯")+
              wrap(button("upperbarUp-"+i,"5％ ふやす",s.bars[i]===100?"disabled":"")+
                button("upperbarDown-"+i,"5％ へらす",s.bars[i]===0?"disabled":""))+
              input(d,"rate"+i,"割合（％）",3):""));
      }).join(""))+compare(d,toggle);
  }
  function productLaws(q,d,{toggle,input}){
    const s=d.curriculum;
    const row=q.factors.map(frac);
    const changed=s.order.map(i=>row[i]);
    const expression=s.bracket===0?"("+changed[0]+" × "+changed[1]+") × "+changed[2]:
      changed[0]+" × ("+changed[1]+" × "+changed[2]+")";
    const fractionInput=(key,label)=>box(label,wrap(input(d,key+"Num","分子",4)+input(d,key+"Den","分母",4)));
    return '<p data-read-question>もとの 式 ('+row[0]+' × '+row[1]+') × '+row[2]+'。</p>'+
      '<p>下の 数を 二つ えらんで 入れかえ、右の 二つを 先に かけよう。</p>'+
      wrap(changed.map((value,i)=>toggle("upperorder-"+i,value,s.selected===i)).join(""))+
      wrap(["左の 二つを 先に","右の 二つを 先に"].map((label,i)=>toggle("upperbracket-"+i,label,s.bracket===i)).join(""))+
      '<p data-read-question>順だけ 変えた 式 ('+changed[0]+' × '+changed[1]+') × '+changed[2]+'。</p>'+
      fractionInput("swap","順だけ 変えた 式の 積")+'<p data-read-question>まとめ方を 変えた 式 <strong>'+expression+'</strong></p>'+
      fractionInput("pair","先に かけた 二つの 積")+fractionInput("changed","入れかえた 式の 積")+
      fractionInput("base","もとの 式の 積");
  }
  function study(q,d,{button,toggle,input}){
    const s=d.curriculum;
    const plan=["同じ 場所で 同じ 回数ずつ","Aだけ 多く 調べる","よい 記録だけ 集める"];
    const note=q.place;
    const plans=wrap(plan.map((method,i)=>toggle("upperplan-"+i,method,s.plan===i)).join(""));
    const ready=s.taken.every((row,i)=>row.length===q.rows[i].length);
    const data=s.plan===null?"":wrapper(q.rows.map((row,i)=>box(names[i],wrap(row.map((v,k)=>{
      if(!s.taken[i].includes(k))return button("uppertake-"+i+"-"+k,(k+1)+"回目を 記録");
      const other=k===q.excluded;
      const mark=s.omit[i].includes(k);
      return toggle("upperomit-"+i+"-"+k,
        (k+1)+"回目 "+v+" "+q.unit+"（"+(other?"別の 場所":note)+"）"+(mark?"・外した":""),mark);
    }).join(""))+(ready?wrap(input(d,"before"+i,"全部の 平均",3)+input(d,"after"+i,"外した 後の 平均",3)):""))).join(""));
    const reasons=["大きな 値は いつでも 外す","条件が ちがう 記録を 外す","同じ 組の 記録は みな 外す"];
    return '<p>'+q.question+'　'+note+'で くらべる 計画を えらぼう。</p><p>練習用の 記録で 調べてみよう。</p>'+plans+
      (s.plan===null?"":'<p>記録を 一つずつ 集めよう。全部の 平均を 出し、条件が ちがう 記録を 押して 外した後の 平均も 出そう。</p>')+
      data+(ready?'<p>全部を 使うと？</p>'+compare(d,toggle,"startcompare")+
        '<p>条件を そろえると？</p>'+compare(d,toggle)+
        '<p>外した 理由は？</p>'+wrap(reasons.map((r,i)=>toggle("upperanswer-reason-"+i,r,answer(d,"reason",i))).join("")):"");
  }
  const views={"fraction-pair":fractionPair,"purpose-unit":purposeUnit,"ratio-pair":ratioPair,
    "product-laws":productLaws,"study-conditions":study};
  const activity=(q,d,controls)=>views[q.kind](q,d,controls);

  function act(q,d,op,raw,value){
    const s=d.curriculum,i=Number(raw),k=Number(value);
    if(op==="upperanswer"&&fields(q).includes(raw))d.answers[raw]=String(k);
    if(op==="upperden"&&s.den&&i>=0&&i<2&&q.choices.includes(k)&&s.den[i]!==k){
      s.den[i]=k;
      delete d.answers["num"+i];
    }
    if(op==="upperbase"&&(i===0||i===1)&&s.base!==i){
      s.base=i;
      delete d.answers.rate0;
      delete d.answers.rate1;
      delete d.answers.compare;
    }
    if((op==="upperratioBase"||op==="upperratioPart")&&s.bars&&i>=0&&i<2&&q.rows[i][k]!==undefined){
      const field=op==="upperratioBase"?s.bases:s.parts;
      if(field[i]!==k){
        field[i]=k;
        s.bars[i]=0;
        delete d.answers["rate"+i];
        delete d.answers.compare;
      }
    }
    if((op==="upperbarUp"||op==="upperbarDown")&&s.bars&&i>=0&&i<2){
      s.bars[i]=Math.max(0,Math.min(100,s.bars[i]+(op==="upperbarUp"?5:-5)));
      if(s.bars[i]===0||s.bars[i]===100)return {focus:'input[data-answer="rate'+i+'"]'};
    }
    if(op==="upperorder"&&s.order&&i>=0&&i<3){
      if(s.selected===null)s.selected=i;
      else{
        const first=s.selected;
        [s.order[first],s.order[i]]=[s.order[i],s.order[first]];
        s.selected=null;
        delete d.answers.pairNum;
        delete d.answers.pairDen;
        delete d.answers.swapNum;
        delete d.answers.swapDen;
      }
    }
    if(op==="upperbracket"&&s.order&&(i===0||i===1)){
      s.bracket=i;
      delete d.answers.pairNum;
      delete d.answers.pairDen;
    }
    if(op==="upperplan"&&s.taken&&i>=0&&i<3)s.plan=i;
    if(op==="uppertake"&&s.taken?.[i]&&q.rows[i][k]!==undefined&&!s.taken[i].includes(k)){
      s.taken[i].push(k);
      return {focus:'[data-action="upperomit-'+i+'-'+k+'"]'};
    }
    if(op==="upperomit"&&s.omit?.[i]&&s.taken[i].includes(k)){
      const omit=s.omit[i];
      s.omit[i]=omit.includes(k)?omit.filter(n=>n!==k):[...omit,k];
      delete d.answers["after"+i];
      delete d.answers.compare;
    }
    return {};
  }
  return {units,handled,state,correct,fields,activity,act};
})();
if(typeof module==="object")module.exports=UpperCurriculumOperations;
