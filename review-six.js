"use strict";

const GradeSixReview=(()=>{
  const title="6年生の まとめ";
  const entry="review-six/1";
  const extras={"tb-o6-frac-properties":["fraction-multiply","fraction-divide"]};
  const skill=(id,area,check,practice,issues)=>({id,area,check,practice,issues});
  const skills=[
    skill("fraction-multiply","数と計算",8,4,{compare:2,columns:1,area:1,cancel:5,reduced:5,convert:6,operation:7}),
    skill("fraction-divide","数と計算",8,4,{compare:3,unit:1,groups:1,role:4,reciprocal:4,inverse:5,convert:6,operation:7}),
    skill("circle-area","図形",8,3,{radius:4,diameter:4,perimeter:3,portion:5,subtract:6,ring:6,factor:7}),
    skill("shape-symmetry","図形",8,2,{axis:1,point:2,distance:2,turn:4,classify:7}),
    skill("prism-volume","図形",8,3,{layers:1,baseFaces:2,heightChoice:2,heightLine:2,baseArea:3,heightFromVolume:6,notHalved:3}),
    skill("ratio","変化と関係",8,3,{ratioWrite:2,ratioReverse:2,ratioValue:3,scaledRatio:4,simpleRatio:5,pairedAmount:6,leftShare:7,rightShare:7}),
    skill("scale-drawings","図形",8,3,{matchVertex:1,matchEdge:2,sideFactor:3,matchLength:3,angleRule:4,point:5,lengthOnly:6,areaFactor:6,mapLength:7,mapReverse:7}),
    skill("counting-cases","データと場合の数",8,5,{caseInvalid:5,caseDuplicate:5,caseMissing:5,caseAudit:5,orderRule:4,caseCount:7}),
    skill("proportional-change","変化と関係",9,2,{constantAtZero:2,reverseQuotient:2,relationFormula:3,plotRelation:4,swapAxes:4,readGraph:4,inverseConstant:5,zeroRelation:6,relationshipKind:8}),
    skill("data-investigation","データと場合の数",8,2,{boundary:1,classBin:1,histTotal:2,histFrequency:2,rangeGroup:3,dotCount:3,totalNotMean:4,mean:4,median:5,modeValue:6,representative:6,evidence:7}),
    skill("approximate-measures","図形",7,3,{measureUnit:1,modelRect:1,coverInner:2,coverOuter:2,cellArea:3,tooSmall:4,tooLarge:4,estimateReason:4,heightMeasure:5,lowerMeasure:6,upperMeasure:6}),
    skill("fraction-multiples","数と計算",7,1,{baseRole:1,splitBase:1,takeParts:2,comparedValue:2,timesValue:4,baseValue:5,reverseOperation:5,flipBase:6,reverseTimes:6}),
    skill("letter-expressions","数と計算",7,1,{letterRole:1,letterCard:1,letterOtherCard:2,letterValue:2,letterNextValue:2,letterMissing:3,letterFormat:3,letterExpression:3,letterEquivalent:5}),
  ];
  const getSkill=id=>skills.find(item=>item.id===id);
  const stagePath=(item,stage)=>item.id+"/"+stage;
  const reviewPath=id=>"#review-six/"+id;
  const known=record=>Array.isArray(record?.results)?record.results:[];
  const missList=record=>Array.isArray(record?.misses)?record.misses:[];
  const validState={
    independent:"independent",retried:"retried",retry:"retried",
    assisted:"assisted",supported:"assisted",
  };
  function summarize(item,record) {
    const results=known(record);
    const counts={independent:0,retried:0,assisted:0};
    for(const result of results) {
      const label=result?.type||result?.outcome;
      if(Object.hasOwn(validState,label)) counts[validState[label]]++;
    }
    const recoveryMiss=value=>value?.firstIssue?{issue:value.firstIssue,phase:value.firstAttempt?.phase}:null;
    const current=missList(record).at(-1)||recoveryMiss(record?.recovery);
    const previous=results.findLast(result=>result.firstIssue||missList(result).length);
    const latest=current||(previous && (recoveryMiss(previous)||missList(previous).at(-1)));
    const issues=item.issues;
    const practice=latest?
      (Object.hasOwn(issues,latest.issue)?issues[latest.issue]:Object.hasOwn(issues,latest.phase)?issues[latest.phase]:item.practice):
      item.practice;
    const freshChecks=results.filter(result=>result?.retryIndependent===true &&
      (item.id!=="circle-area" || result.visits?.length)).length;
    const reviewChecks=results.filter(result=>result?.reviewIndependent===true).length;
    const unknownChecks=item.id==="circle-area" ? results.filter(result=>result?.retryIndependent===true&&!result.visits?.length).length : 0;
    return {counts,seen:results.length,started:!!current,practice,freshChecks,reviewChecks,unknownChecks,
      hasDifficulty:!!latest||counts.assisted>0||counts.retried>0};
  }
  function read(item) {
    try {
      const all=JSON.parse(localStorage.getItem("sansu-hitotsuzutsu-"+item.id+"-v1"));
      return all?.[item.check-1];
    } catch {return null;}
  }
  function selection() {return new URLSearchParams(location.search).get("topic");}
  function linkedSkills(topic,steps) {
    return topic?skills.filter(item=>Object.hasOwn(extras,topic)&&extras[topic].includes(item.id)||
      steps.some(([route,,...topics])=>route.startsWith(item.id+"/")&&topics.includes(topic))):[];
  }
  function practiceLink(item,stage) {
    const url=new URL(location.href);
    url.searchParams.set("review6",item.id);
    url.hash=stagePath(item,stage);
    return url.href.replaceAll("&","&amp;");
  }
  function returnLink(item) {
    const url=new URL(location.href);
    url.searchParams.delete("review6");
    url.hash=reviewPath(item.id);
    return url.href;
  }
  function returnSkill(id,route) {
    const item=getSkill(id);
    if(!item) return null;
    const stages=[item.check,item.practice,...Object.values(item.issues)];
    return stages.some(index=>stagePath(item,index)===route)?item:null;
  }
  function updateReturn() {
    const nav=document.getElementById("review-six-return");
    const item=returnSkill(new URLSearchParams(location.search).get("review6"),location.hash.slice(1));
    nav.hidden=!item;
    if(item) nav.firstElementChild.href=returnLink(item);
  }
  function outcomeText(status) {
    const {counts,seen,started,freshChecks,reviewChecks,unknownChecks}=status;
    if(!seen) return started?"取り組み中":"未確認";
    const initial="自力 "+counts.independent+"問、見直し後 "+counts.retried+"問、支援あり "+counts.assisted+"問";
    return initial+(freshChecks?" ／ 別の問題で自力 "+freshChecks+"問":"")+
      (reviewChecks?" ／ 既出の復習で自力 "+reviewChecks+"問":"")+
      (unknownChecks?" ／ 出題履歴のない再確認 "+unknownChecks+"問":"");
  }
  function render(app,id,shouldFocus) {
    const item=getSkill(id);
    const label=item?SansuDbLinks.units[item.id]:title;
    const recommended=linkedSkills(selection(),SansuDbLinks.steps);
    const description=item?"確認の問題を進めて、つまずいたところは練習に戻れます。":"取り組みたい内容を選んでください。";
    let inner;
    if(item) {
      const status=summarize(item,read(item));
      const row=SansuDbLinks.steps.find(([route])=>route===stagePath(item,status.practice));
      inner='<p class="review-six-outcome" data-summary="'+item.id+'">'+outcomeText(status)+'</p>'+
        '<div class="action-row"><a class="primary" data-six-check href="'+practiceLink(item,item.check)+'">自分でたしかめる</a></div>'+
        '<h3>'+(status.hasDifficulty?"つまずいたところの練習":"練習に戻る")+'</h3>'+
        '<p><a class="back-link" data-six-practice href="'+practiceLink(item,status.practice)+'">'+row[1]+'</a></p>'+
        '<p><a class="back-link" href="#grade/6/'+item.id+'">この単元の段階一覧</a></p>'+
        Object.entries(extras).filter(([,ids])=>ids.includes(item.id)).map(([topic])=>
          '<p><a class="back-link" href="'+SansuDbLinks.dbUrl(entry,topic)+'">さんすうステップで分数の計算のきまりを確認する</a></p>').join("");
    } else {
      const areas=[...new Set(skills.map(item=>item.area))];
      inner=(recommended.length?'<p class="review-six-links">'+recommended.map(match=>'<a class="back-link" data-six-topic href="'+reviewPath(match.id)+'">'+SansuDbLinks.units[match.id]+'</a>').join(" ")+'</p>':"")+
        areas.map(area=>'<section class="review-six-area"><h3>'+area+'</h3><ul>'+skills.filter(item=>item.area===area).map(item=>
          '<li><a class="back-link" data-six-skill="'+item.id+'" href="'+reviewPath(item.id)+'">'+SansuDbLinks.units[item.id]+'</a> '+
          '<span class="review-six-outcome">'+outcomeText(summarize(item,read(item)))+'</span></li>').join("")+'</ul></section>').join("");
    }
    app.innerHTML='<section class="review review-six lesson-panel"><a class="back-link" href="'+(item?"#review-six":"#grade/6")+'">'+
      (item?"6年生のまとめに戻る":"6年生のもくじに戻る")+'</a><h2 id="stage-title" tabindex="-1">'+label+
      '</h2><p>'+description+'</p>'+inner+'</section>';
    if(shouldFocus) app.querySelector("#stage-title").focus({preventScroll:true});
  }
  function spoken() {return location.hash==="#review-six"||location.hash==="#review-six/1"?"たしかめたい学習を選びましょう。":"自分でたしかめる問題か、練習に戻る場所を選びましょう。";}
  return {title,entry,skills,extras,summarize,linkedSkills,returnSkill,render,spoken,updateReturn};
})();
if(typeof module==="object"&&module.exports) module.exports=GradeSixReview;
