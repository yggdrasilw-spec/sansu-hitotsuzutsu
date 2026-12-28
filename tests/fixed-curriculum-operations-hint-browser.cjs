"use strict";
const {run}=require("./fixed-hint-runner.cjs");
const routes=()=>[GradeTwoNumberOperations,CurriculumOperations,MiddleCurriculumOperations,UpperCurriculumOperations]
  .flatMap(course=>Object.keys(course.units).map(unit=>unit+"/1"));
function stage(route){
  const unit=route.split("/")[0], models=[GradeTwoNumberOperations,CurriculumOperations,MiddleCurriculumOperations,UpperCurriculumOperations];
  const model=models.find(model=>Object.hasOwn(model.units,unit)), spec=model.units[unit], root=document.querySelector("#app");
  const key="sansu-hitotsuzutsu-foundation-operations-v1";
  const read=()=>JSON.parse(localStorage.getItem(key))[unit], draft=()=>read().draft;
  const must=(v,m)=>{if(!v)throw Error(m);};
  const get=id=>root.querySelector('[data-action="'+id+'"]');
  function act(id){const b=get(id);must(b&&!b.disabled,"blocked "+id);b.click();}
  function put(name,value){
    const f=root.querySelector('input[data-answer="'+name+'"]');must(f,"missing field "+name);
    f.value=String(value);f.dispatchEvent(new Event("input",{bubbles:true}));
  }
  const sign=(a,b)=>Math.sign(a-b)+1;
  const avg=a=>a.reduce((x,y)=>x+y,0)/a.length;
  const product=a=>a.reduce(([a,b],[c,d])=>[a*c,b*d],[1,1]);
  function solve(q){
    const d=draft(), s=d.number||d.curriculum;
    switch(q.kind){
      case "number-sort-groups":
        for(const [i,k] of [...q.cards].entries())if(s.sorted[i]!==Number(k)){
          act("sortpick-"+i);act("sortput-"+k);
        }
        for(let i=0;i<2;i++)while(!get("sortgroup-"+i).disabled)act("sortgroup-"+i);
        put("sum",q.cards.length);return ()=>put("sum",q.cards.length-1);
      case "number-inverse":
        if(get("inverse-1"))act("inverse-1");
        put("forward",q.parts[0]+q.parts[1]);
        if(get("inverse-2"))act("inverse-2");
        put("swapped",q.parts[0]+q.parts[1]);
        act("inverse-3-"+q.take);put("remain",q.parts[1-q.take]);put("part",q.parts[q.take]);
        return ()=>put("remain",q.parts[1-q.take]+1);
      case "number-range":{
        const belongs=q.cards.map(n=>(q.lowIn?n>=q.low:n>q.low)&&n<q.high);
        belongs.forEach((yes,i)=>act("range-"+i+"-"+(yes?"in":"out")));
        return ()=>act("range-0-"+(belongs[0]?"out":"in"));
      }
      case "number-groups":
        q.choices.slice(0,2).forEach((n,i)=>{
          act("size-"+i+"-"+n);
          while(!get("gather-"+i).disabled)act("gather-"+i);
          put("rest"+i,q.total%n);
        });
        put("total",q.total);return ()=>put("total",q.total-1);
      case "number-hundreds":
        q.parts.forEach((_,i)=>{while(!get("collect-"+i).disabled)act("collect-"+i);});
        put("hundreds",q.parts[0]);put("total",q.parts[0]*100+q.parts[1]*10+q.parts[2]);
        return ()=>put("hundreds",q.parts[0]+1);
      case "substitution":{
        for(const n of q.candidates){
          act("csubpick-"+n);put("evaluate",model.valueFor(q,n));act("csubtest");
        }
        const correct=q.candidates.find(n=>model.valueFor(q,n)===q.target);
        put("solution",correct);return ()=>put("solution",q.candidates.find(n=>n!==correct));
      }
      case "motif":{
        const motif=q.sample||[1,2,5];
        for(let i=q.seed?3:0;i<6;i++){
          act("cmslot-"+i);
          const bits=draft().curriculum.tiles[i]^motif[i%3];
          for(const bit of [1,2,4])if(bits&bit)act("cmshape-"+bit);
        }
        return ()=>{act("cmslot-5");act("cmshape-1");};
      }
      case "new-units":{
        const [a,b]=q.target;
        q.choices.filter(n=>a*n%b===0).slice(0,2).forEach((n,i)=>{
          act("cfden-"+i+"-"+n);
          while(draft().curriculum.bars[i].count<a*n/b)act("cfadd-"+i);
          while(draft().curriculum.bars[i].count>a*n/b)act("cfback-"+i);
          put("numerator"+i,a*n/b);
        });
        return ()=>put("numerator0",0);
      }
      case "group-product":{
        const [a,b,c]=q.factors;
        [a*b,b*c].forEach((inside,i)=>{act("midgroup-"+i);put("inside"+i,inside);put("whole"+i,a*b*c);});
        return ()=>put("whole0",a*b*c+1);
      }
      case "metric-pattern":
        q.units.forEach(([,,,n,,reverse],i)=>{
          act("midmetric-"+i+"-"+Number(Boolean(reverse)));put("amount"+i,reverse?n:n*1000);
        });
        act("midanswer-kilo-0");act("midanswer-milli-1");
        return ()=>act("midanswer-kilo-1");
      case "general-rule":
        for(const i of q.counts.keys())if(!draft().curriculum.shown.includes(i))act("midpair-"+i);
        act("midslot-0");for(const n of [0,1,4,q.offset<0?3:2,5])act("midtoken-"+n);
        act("midanswer-coefficient-0");act("midanswer-constant-1");put("test",q.rate*q.test+q.offset);
        return ()=>put("test",q.rate*q.test+q.offset+1);
      case "combined-chart":{
        q.at.forEach((at,i)=>{
          act("midseries-"+i+"-"+i);act("middate-"+i+"-"+at);put("number"+i,[q.bar,q.line][i][2][at]);
        });
        const [first,last]=q.trend, answer=sign(q.line[2][last],q.line[2][first]);
        act("midanswer-trend-"+answer);return ()=>act("midanswer-trend-"+((answer+1)%3));
      }
      case "fraction-pair":{
        const den=q.choices.find(n=>q.pair.every(([,b])=>n%b===0));
        const nums=q.pair.map(([a,b],i)=>{act("upperden-"+i+"-"+den);put("num"+i,a*den/b);return a*den/b;});
        const cmp=sign(...nums);act("upperanswer-compare-"+cmp);
        return ()=>act("upperanswer-compare-"+((cmp+1)%3));
      }
      case "purpose-unit":{
        act("upperbase-"+q.base);
        const rates=q.rows.map((r,i)=>{const n=r[1-q.base]/r[q.base];put("rate"+i,n);return n;});
        act("upperanswer-compare-"+sign(...rates));return ()=>put("rate0",rates[0]+1);
      }
      case "ratio-pair":{
        const rates=q.rows.map((r,i)=>{
          act("upperratioBase-"+i+"-"+q.whole);act("upperratioPart-"+i+"-"+q.part);
          const n=100*r[q.part]/r[q.whole];
          while(draft().curriculum.bars[i]<n)act("upperbarUp-"+i);
          while(draft().curriculum.bars[i]>n)act("upperbarDown-"+i);
          put("rate"+i,n);return n;
        });
        act("upperanswer-compare-"+sign(...rates));return ()=>put("rate0",rates[0]+1);
      }
      case "product-laws":{
        if(s.order.every((v,i)=>v===i)){act("upperorder-0");act("upperorder-1");}
        act("upperbracket-1");
        const order=draft().curriculum.order.map(i=>q.factors[i]);
        for(const [field,list] of [["pair",order.slice(1)],["swap",order],["changed",order],["base",q.factors]]){
          const [n,b]=product(list);put(field+"Num",n);put(field+"Den",b);
        }
        return ()=>put("pairNum",0);
      }
      case "study-conditions":{
        act("upperplan-0");
        const before=[],after=[];
        for(const [i,values] of q.rows.entries())
          for(const n of values.keys())if(!draft().curriculum.taken[i].includes(n))act("uppertake-"+i+"-"+n);
        for(const [i,values] of q.rows.entries()){
          before.push(avg(values));put("before"+i,before[i]);
          if(!draft().curriculum.omit[i].includes(q.excluded))act("upperomit-"+i+"-"+q.excluded);
          after.push(avg(values.filter((_,n)=>n!==q.excluded)));put("after"+i,after[i]);
        }
        act("upperanswer-startcompare-"+sign(...before));act("upperanswer-compare-"+sign(...after));act("upperanswer-reason-1");
        return ()=>act("upperanswer-reason-0");
      }
      default:throw Error("unsupported kind "+q.kind);
    }
  }
  return spec.items.map((q,i)=>{
    const row={route,position:i+1};
    for(const recovery of [false,true]){
      const label=recovery?"recovery":"independent";
      try{
        const results=Array.from({length:i},(_,item)=>({item,observation:"first-independent"}));
        localStorage.setItem(key,JSON.stringify({[unit]:{index:i,intro:9,results,draft:FoundationOperationsLesson.draft(q,i===0)}}));
        FoundationOperationsLesson.route(root,unit,()=>{},false);
        const makeWrong=solve(q);
        if(recovery){
          makeWrong();act("check");
          must(!draft().done&&draft().tried,"incorrect response did not record attempt");
          if(get("hint")){
            act("hint");must(draft().help,"hint did not open");
            act("hint");must(!draft().help,"hint did not close");
            act("hint");
          }else row.hintUnavailable="later-problems-are-independent";
          row.variantUnavailable="controller-corrects-current-item-before-next";
          solve(q);
        }
        act("check");must(draft().done&&!get("hint"),"correct response not accepted or help visible");
        act("next");
        must(read().results[i]?.observation===(i===0?"practice":recovery?"retry":"first-independent"),"wrong saved observation");
        if(i===0)row.independentUnavailable="first-problem-is-guided-practice";
        row[label]=true;
      }catch(error){row[label]=false;row[label+"Issue"]=error.message;}
    }
    return row;
  });
}
run(routes,stage);
