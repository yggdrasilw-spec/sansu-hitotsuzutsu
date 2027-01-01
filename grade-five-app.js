"use strict";

const GradeFiveLesson = (() => {
  const {courses,hintSets,parseNumber,variant} = GradeFiveData;
  const storage = () => "sansu-hitotsuzutsu-"+unit+"-v1";
  const {button,insert} = WrittenInput.create("g5-");
  const vertices = "ABCDEFGHIJKL";
  const degrees = value => value*Math.PI/180;
  const add = ([x,y],[dx,dy]) => [x+dx,y+dy];
  const vector = (angle, distance) => [Math.cos(degrees(angle))*distance,Math.sin(degrees(angle))*distance];
  const pointText = (point) => point.map(value=>value.toFixed(2)).join(",");
  const escapeText = text => text.replace(/[&<>"]/g,char=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[char]));
  let panel, course, index, state, say, unit;

  function read() {
    try { return JSON.parse(LessonRuns.storage.getItem(storage())) || {}; } catch { return {}; }
  }

  function save() {
    try { LessonRuns.storage.setItem(storage(),JSON.stringify({...read(),[index]:state})); } catch {}
  }

  const fresh = (results = [], keys = false) => ({
    results,keys,value:"",phase:0,help:0,visible:false,error:"",marks:[],scale:0,anglePieces:0,
    usedHelp:false,firstMiss:false,passed:false,done:false,recovery:"",
    chartPeople:course.stages[index]?.kind==="chart-compare",
    pieReader:unit==="part-graphs" && index===4,
    pieBuilder:unit==="part-graphs" && index===3,
    bandBuilder:unit==="part-graphs" && index===1,
  });
  const stage = () => LessonRuns.order(course.stages[index]);
  function current() {
    const row=state.results.length;
    const original=stage().rows[row];
    if (state.recovery==="practice" && original?.kind==="volume-unit" && !state.volumePractice) {
      return GradeFiveSolidData.variant(stage(),LessonRuns.sourceIndex(row,stage().rows.length),state.recovery,true);
    }
    const item=state.recovery ? variant(course,stage(),LessonRuns.sourceIndex(row,stage().rows.length),state.recovery,state.recovery==="retry" && !state.ratioRetryNotation) : original;
    if(item?.control==="div-zero" && !state.geometry?.point && (state.value || state.passed || state.offer))
      return {...item,control:undefined,prompt:"商はいくつ？"};
    if(item?.control==="div-trial" && state.geometry?.tried===undefined && (state.value || state.passed))
      return {...item,control:undefined,prompt:"この 位に たつ 商の 数字は いくつ？"};
    if(item?.model?.independent && item.model.kind==="div-remainder" && state.geometry?.back!==undefined)
      return {...item,control:"div-remainder",model:{...item.model,independent:false}};
    if(buildSteps() && item) return GradeFiveGraphPattern.builderItem(item);
    return state.pieReader && item ? GradeFiveGraphPattern.readerItem(item) : item;
  }
  const solo = () => state.recovery === "retry" || stage().solo && state.recovery !== "practice";
  const routeFor = (at) => "#"+unit+"/"+(at+1);

  const peopleSteps=()=>state.chartPeople;
  const chartSteps=()=>state.pieReader || peopleSteps();
  const buildSteps=()=>state.pieBuilder || state.bandBuilder;
  const bandReading=()=>unit==="part-graphs" && index===2;
  const showBuildExample=()=>buildSteps() && state.results.length===0 && !state.recovery && (state.geometry?.pieBuildExampleStep||0)<3;
  const showPieExample=()=>state.pieReader && state.results.length===0 && !state.recovery && (state.geometry?.pieExampleStep||0)<3;
  const showPeopleExample=()=>peopleSteps() && state.results.length===0 && !state.recovery && (state.geometry?.exampleStep||0)<3;
  const reductionStage=()=>stage().kind==="frac-reduce";
  const commonStage=()=>stage().kind==="frac-common";
  const arithmeticStage=()=>["frac-add","frac-sub","frac-mixed"].includes(stage().kind);
  const showArithmeticExample=()=>arithmeticStage() && !state.results.length && !state.recovery &&
    !state.passed && !state.offer && !state.value && !state.help && !state.firstMiss && !state.geometry?.arithmeticStarted;
  const showCommonExample=()=>commonStage() && !state.results.length && !state.recovery &&
    !state.passed && !state.offer && !state.value && !state.help && !state.firstMiss && !state.geometry?.commonStarted;
  const showReduceExample=()=>reductionStage() && !state.results.length && !state.recovery &&
    !state.passed && !state.offer && !state.value && !state.help && !state.firstMiss && state.geometry?.reduceExample!==2;

  function task(item) {
    if(state.pieReader) return GradeFiveGraphPattern.readerTask(item,state.phase);
    if(peopleSteps()) return GradeFiveGraphPattern.peopleTask(item,state.phase);
    if (item.equation && state.phase === 0) return {
      prompt:["convert","distance","compared"].includes(item.kind)?item.prompt+" 式を えらぼう。":"どの 式で 求められる？",
      choices:item.equation.choices, answer:item.equation.answer, issue:"equation",
    };
    if (item.count && !state.phase) return {
      prompt:"1つの 頂点から 分けると、三角形は いくつ？", answer:item.count, unit:"つ", issue:"count",
    };
    return {...item, issue:item.control || item.kind};
  }

  function spoken() {
    if (!stage() || !state) return course?.title;
    if (state.done) return "ステップ おしまい。";
    if (state.passed) return "できました。";
    if (showBuildExample()) return GradeFiveGraphPattern.buildExampleText(state.geometry||{},state.bandBuilder?"band":"pie");
    if (showPieExample()) return GradeFiveGraphPattern.pieExampleText(state.geometry||{});
    if (showPeopleExample()) return GradeFiveGraphPattern.exampleText(state.geometry||{});
    if (showCommonExample()) return "お手本、1/2 と 1/3。2本の 帯の 区切りを そろえよう。";
    if (showArithmeticExample()) return GradeFiveDivisionFraction.arithmeticExampleTitle(stage().kind)+
      (stage().kind==="frac-mixed" ? "。まず 1の 帯を 分けよう。" :
        "。2本の 帯を 同じ 大きさに 区切ってから "+(stage().kind==="frac-sub"?"取ろう。":"つなごう。"));
    if (showReduceExample()) return state.geometry?.reduceExample===1 ?
      "4こずつ まとめると、色の ある 組は 2つ。全部の 組は 3つ。色の 長さは 同じ。" :
      "お手本、8/12。4こずつ まとめる ボタンを おそう。";
    const item = current();
    return [item.story,task(item).prompt].filter(Boolean).join(" ");
  }

  function strips(model) {
    const showScale = !model.unknown && current().control === "scale";
    const max = Math.max(model.base, model.compared, showScale ? model.base*1.2 : 0);
    const base = {label:model.colors[0], width:model.base/max*100, value:model.base, isBase:true};
    const compared = {label:showScale?"動かす 帯":model.colors[1], width:(showScale?model.base*state.scale/10:model.compared)/max*100,
      value:showScale ? Number((model.base*state.scale/10).toFixed(2)) : model.compared, isBase:false};
    const lines = model.baseFirst ? [base,compared] : [compared,base];
    return '<div class="g5-strips" aria-label="同じ 縮尺の 2本の 帯">'+lines.map(line=>{
      const unknown = line.isBase ? model.unknown==="original" : model.unknown==="product";
      const role = current().kind !== "base" && line.isBase && !unknown && model.unknown!=="factor";
      const markers = showScale && line.isBase ? '<div class="g5-ticks" style="width:'+line.width+'%">'+
        '<span>0</span><span>0.5倍</span><span>1倍</span></div>' : "";
      return '<div><p>'+line.label+'　'+(unknown?"□ cm":line.value+" cm")+(role?"（1倍）":"")+'</p>'+
        (unknown ? "" : '<div class="g5-strip-track" aria-hidden="true"><span'+(showScale&&line.isBase?' class="g5-unit-ticks"':'')+' style="width:'+line.width+'%"></span></div>')+
        markers+'</div>';
    }).join("")+'</div>';
  }

  function diagonal(points,start,end) {
    return '<line class="g5-cut" x1="'+points[start][0]+'" y1="'+points[start][1]+'" x2="'+points[end][0]+'" y2="'+points[end][1]+'"/>';
  }

  function trianglePoint(origin, a, b, length) {
    return add(origin,vector(-a, length*Math.sin(degrees(b))/Math.sin(degrees(a+b))));
  }

  function fit(points) {
    const axes = [0,1].map(axis => points.map(point=>point[axis]));
    const [left,top] = axes.map(list=>Math.min(...list));
    const [width,height] = axes.map(list=>Math.max(...list)-Math.min(...list));
    const scale = Math.min(190/width,112/height);
    return points.map(([x,y])=>[120+scale*(x-left-width/2),83+scale*(y-top-height/2)]);
  }

  function geometry(model) {
    const first = [0,0], second = [120,0];
    if (model.kind === "triangle") {
      const points = [first,second,trianglePoint(first,model.a,model.b,120)];
      return {points:fit(model.flip?points.map(([x,y])=>[-x,y]):points), marks:model.equal?["","","□"]:[model.a+"°",model.b+"°","□"]};
    }
    if (model.kind === "parallelogram") {
      const offset = vector(-model.angle,model.rhombus?120:83);
      return {points:fit([first,second,add(second,offset),offset]),marks:[model.angle+"°",model.opposite?"":"□",model.opposite?"□":"",""]};
    }
    if (model.kind === "quad") {
      // Build above and below AC from triangles whose angles add to the given corners.
      const splitA = model.a / 2, splitC = 180-model.b-splitA;
      const upper = trianglePoint(first,splitA,splitC,120);
      const lower = trianglePoint(first,model.a-splitA,model.c-splitC,120);
      return {points:fit([first,upper,second,[lower[0],-lower[1]]]),marks:[model.a+"°",model.b+"°",model.c+"°","□"]};
    }
    const points = Array.from({length:model.n},(_,i)=>vector(-100+model.rotation*15+360*i/model.n,100))
      .map(([x,y])=>[x,model.regular?y:y*.78]);
    return {points:fit(points),marks:points.map((_,i)=>vertices[i])};
  }

  function polygon(model) {
    const {points,marks}=geometry(model);
    const label = model.kind === "polygon" ? model.n+"角形。頂点 "+marks.join("、")+"。" :
      "角の 図。"+marks.filter(Boolean).map(mark=>mark==="□"?"求める 角":mark).join("、")+"。";
    const middle = points.reduce(([x,y],[a,b])=>[x+a/points.length,y+b/points.length],[0,0]);
    const arcs = model.kind === "polygon" ? "" : points.map(([x,y],i)=>{
      if (!marks[i]) return "";
      const adjacent = [points.at(i-1),points[(i+1)%points.length]];
      const ends = adjacent.map(([px,py])=>{
        const step=15/Math.hypot(px-x,py-y);
        return [x+(px-x)*step,y+(py-y)*step];
      });
      return '<path class="g5-angle-mark" d="M'+pointText(ends[0])+' Q'+x+','+y+' '+pointText(ends[1])+'"/>';
    }).join("");
    const cuts = current().control === "split" ? state.marks.map(mark=>vertices.indexOf(mark)) :
      state.visible && state.help >= 2 && model.kind === "quad" ? [2] :
      state.visible && state.help >= 2 && model.kind === "polygon" ? Array.from({length:points.length-3},(_,i)=>i+2) : [];
    const labels = points.map(([x,y],i)=>{
      const [dx,dy]=[x-middle[0],y-middle[1]];
      const dist=Math.hypot(dx,dy);
      return marks[i] ? '<circle cx="'+x+'" cy="'+y+'" r="3"/><text x="'+(x+dx/dist*15)+'" y="'+(y+dy/dist*15)+
        '" text-anchor="middle" dominant-baseline="central">'+marks[i]+'</text>' : "";
    });
    return '<svg class="g5-polygon" viewBox="-8 0 256 166" role="img" aria-label="'+label+'">'+
      '<polygon points="'+points.map(pointText).join(" ")+'"/>'+cuts.map(i=>diagonal(points,0,i)).join("")+arcs+labels.join("")+'</svg>';
  }

  function answerForm(target) {
    const pad = state.keys ? '<div class="written-keys">'+[1,2,3,4,5,6,7,8,9,0,"."].map((key,i)=>
      button("key-"+i,key,' data-key="'+key+'"'+(key==="."?' aria-label="小数点"':""))).join("")+(target.unit==="分数"?button("key-slash","/",' data-key="/" aria-label="分数の スラッシュ"'):"")+
      button("erase","けす")+"</div>" : "";
    return '<form id="g5-form" novalidate><label for="g5-value">答え（'+target.unit+'）</label>'+
      '<div class="written-entry"><input type="text" inputmode="'+(target.unit==="分数"?"text":"decimal")+'" autocomplete="off" id="g5-value" maxlength="20" value="'+
      state.value.replace(/[&<>"]/g,char=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[char]))+'"'+
      (state.error?' aria-invalid="true" aria-describedby="g5-status"':"")+'><button class="primary" type="submit">たしかめる</button></div>'+
      button("keys","数字ボタン",' aria-expanded="'+state.keys+'"')+pad+"</form>";
  }

  const manipulator = item => GradeFivePracticeFour.isTask(item) ? GradeFivePracticeFour :
    GradeFiveDivisionFraction.isTask(item) ? GradeFiveDivisionFraction :
    GradeFiveDecimalStructure.isTask(item) ? GradeFiveDecimalStructure :
    GradeFiveProportionExtension.isTask(item) ? GradeFiveProportionExtension :
    GradeFiveGraphPattern.isTask(item) ? GradeFiveGraphPattern :
    GradeFiveNumberGroup.isTask(item) ? GradeFiveNumberGroup :
    GradeFiveSolid.isTask(item) ? GradeFiveSolid : GradeFiveRatio.isTask(item) ? GradeFiveRatio :
    GradeFiveMeasure.isTask(item) ? GradeFiveMeasure : GradeFiveGeometry;
  const onDemand = item => GradeFivePracticeFour.isTask(item) || GradeFiveMeasure.isTask(item) || GradeFiveRatio.isTask(item) || GradeFiveSolid.isTask(item) || GradeFiveNumberGroup.isTask(item) || GradeFiveGraphPattern.isTask(item) || GradeFiveProportionExtension.isTask(item) || GradeFiveDecimalStructure.isTask(item) || GradeFiveDivisionFraction.isTask(item);

  function controls(target) {
    if (target.control === "scale") return '<div class="written-tools">'+
      button("less","0.1倍 ちぢめる",state.scale===0?" disabled":"")+
      button("more-scale","0.1倍 のばす",state.scale===12?" disabled":"")+
      button("check","たしかめる","","primary")+'</div><output>いま '+state.scale/10+'倍</output>';
    if (target.control === "split") return '<div class="written-tools">'+target.choices.map((mark,i)=>
      button("choice-"+i,mark,' data-mark="'+mark+'" aria-label="Aと '+mark+'を 結ぶ" aria-pressed="'+state.marks.includes(mark)+'"')).join("")+
      '</div><div class="written-tools">'+button("clear","線を すべて 消す",state.marks.length?"":" disabled")+
      button("check","たしかめる","","primary")+"</div>";
    const extra = manipulator(target).controls(target,state.geometry || {},button);
    if (target.control && extra) return extra;
    if (GradeFivePracticeFour.isTask(target) && !GradeFivePracticeFour.ready(target,state.geometry || {})) return extra;
    const needFold = target.kind==="fold" && !state.geometry?.triedFold;
    if (target.choices) return extra+ '<div class="written-tools">'+target.choices.map((label,i)=>
      button("check-choice-"+i,label,' data-choice="'+i+'"'+(needFold?" disabled":""))).join("")+"</div>";
    return answerForm(target);
  }

  function assembleAngles(model) {
    const {a,b} = model;
    const angles = [a,b,180-a-b];
    const labels = [a+"°",b+"°","□"];
    const count = state.anglePieces || 0;
    const center = [124,89];
    let start = 180;
    const pieces = angles.slice(0,count).map((angle,i)=>{
      const end = start-angle;
      const first = add(center,vector(-start,64));
      const last = add(center,vector(-end,64));
      const [x,y] = add(center,vector(-(start+end)/2,44));
      start=end;
      return '<path class="g5-angle-piece" d="M'+pointText(center)+' L'+pointText(first)+
        ' A64,64 0 0 1 '+pointText(last)+' Z"/><text x="'+x+'" y="'+y+
        '" text-anchor="middle" dominant-baseline="central">'+labels[i]+'</text>';
    }).join("");
    const description = count===3 ? "ならべた 3つの 角で、一直線の 180°。" : "ならべた 角 "+count+" / 3つ";
    const arranged = labels.slice(0,count).map(label=>label==="□"?"もとめる 角":label);
    const diagramLabel = arranged.length ? "左から "+arranged.join("、")+"を ならべた 図" : "角を 左から ならべる 線";
    return '<div class="g5-angle-assembly"><svg class="g5-polygon" viewBox="0 0 248 104" role="img" aria-label="'+diagramLabel+'">'+
      '<line x1="42" y1="89" x2="206" y2="89"/>'+pieces+'</svg>'+
      '<p role="status" data-read-question>'+description+'</p><div class="written-tools">'+
      (count<3 ? button("add-angle","角を 一つ ならべる") : "")+
      (count?button("reset-angles","角を もどす"):"")+"</div></div>";
  }

  function showTapeLesson() {
    if (unit!=="percentage-ratio" || index!==1 || solo() || state.done || state.passed || state.offer) return;
    state.usedHelp=true;
    save();
    if (JSON.stringify(read()[index])!==JSON.stringify(state)) {
      state.error="今は 保存できないので、ここで 図とヒントを 見てね。";
      render("g5-hint");
      return;
    }
    const target=new URL("../shogakusansu-trial/tutor-lab/?from=endmark#watch/endmark",location.href);
    const context=new URLSearchParams(location.search);
    if (LessonRuns.ordinal) target.searchParams.set("run","percentage-ratio/2~"+LessonRuns.ordinal);
    if (["tb-m-reference-unit","tb-r5-percent-expression"].includes(context.get("topic"))) target.searchParams.set("topic",context.get("topic"));
    if (["checkup","map"].includes(context.get("via"))) target.searchParams.set("via",context.get("via"));
    if (context.get("lecture")==="endmark") target.searchParams.set("lecture","endmark");
    location.assign(target.href);
  }

  function help(item) {
    if (solo() || state.passed) return "";
    const placingPoint=item.control==="div-zero" && !state.geometry?.point;
    const hints = placingPoint ? [
      "下の 段で、整数に 直した 数の 小数点を さがそう。",
      "下の 小数点の 真上まで 指で たどろう。",
      "上の 段の 同じ 場所に ある 点の ボタンを おそう。",
      "別の 例。3.015 ÷ 0.3は 30.15 ÷ 3。商の 点は、30.15の 点の 真上。",
    ] : hintSets[item.kind];
    const pieHelp=state.pieReader && state.phase===2 ? [
      "円 一周に あたる 人数を 見よう。",
      "えらんだ 部分は、その 人数の 何%だったかな。",
      "円 一周の 人数 × 割合の 数 ÷ 100 で 求められるよ。",
      "別の 例。60人の 25%なら、60 × 25 ÷ 100 で 15人。",
    ] : null;
    const original=item.model?.unknown==="original" && GradeFiveRatio.originalHelp(item.model,state.help);
    const wording=original || (pieHelp ? pieHelp[state.help-1] : state.help===1 && GradeFiveWorkedExamples.cueFor(item) || hints[state.help-1]);
    const helpLabel = onDemand(item) ? "ん？ 図とヒントを見る" : "ヒントを見る";
    return '<div class="g5-help-controls">'+button("hint",state.visible?"ヒントを とじる":helpLabel,
      ' aria-expanded="'+state.visible+'"')+
      (unit==="percentage-ratio" && index===1 && item.kind==="ratio-line" && !new URLSearchParams(location.search).has("stepLesson")?
        button("tape-lesson","別の テープで 見る（支援）"):"")+'</div>'+
      (state.visible?'<div class="written-help" id="g5-help"><p>'+wording+'</p>'+
      (item.kind==="tri" && state.help>=2 ? assembleAngles(item.model) : "")+
      (state.help<4?button("more-hint","次の ヒント"):"")+"</div>":"");
  }

  function summary() {
    const independent=state.results.filter(result=>result.outcome==="independent").length;
    const transfer=state.results.filter(result=>result.retry==="independent").length;
    return '<h3 id="g5-prompt" tabindex="-1">ステップ おしまい</h3>'+
      '<p>最初の 問題で 自力で できた '+independent+'問。支援・再挑戦の あった '+(state.results.length-independent)+'問。</p>'+
      '<p>別の 問題で 自力で できた '+transfer+'問。</p>'+
      '<div class="written-tools">'+(course.stages[index+1]?'<a class="primary" href="'+routeFor(index+1)+'">次の ステップ</a>':"")+
      button("restart","この ステップを もう一度")+'</div>';
  }

  function drawModel(model,divisionInput=false,active=false) {
    const support = state.visible && !state.passed && !state.offer ? state.help : 0;
    if (model.family === "practice-four") return GradeFivePracticeFour.draw(model,state.geometry || {});
    if (model.family === "division-fraction") return GradeFiveDivisionFraction.draw(model,state.geometry || {},support,divisionInput);
    if (model.family === "decimal-structure") return GradeFiveDecimalStructure.draw(model,state.geometry || {},support);
    if (model.family === "proportion-extension") return GradeFiveProportionExtension.draw(model,state.geometry || {},support);
    if (bandReading()) return GradeFiveGraphPattern.bandReading(model,state.geometry||{},support,active&&!solo(),button);
    if (model.family === "graph-pattern") return GradeFiveGraphPattern.draw(model,state.geometry || {},support,
      peopleSteps()?{phase:state.phase,active}:null,state.pieReader?{phase:state.phase,active}:null,buildSteps()?{active}:null);
    if (model.family === "number-group") return GradeFiveNumberGroup.draw(model,state.geometry || {},support);
    if (model.family === "solid") return GradeFiveSolid.draw(model,state.geometry || {},support);
    if (model.family === "ratio") return GradeFiveRatio.draw(model,state.geometry || {},support,active);
    if (model.family === "measure") return GradeFiveMeasure.draw(model,state.geometry || {},support);
    if (model.kind === "strips") return strips(model);
    if (["triangle","parallelogram","quad","polygon"].includes(model.kind)) return polygon(model);
    return GradeFiveGeometry.draw(model,state.geometry || {},support);
  }

  function content(item) {
    if(showBuildExample()) return GradeFiveGraphPattern.builderExample(state.geometry||{},button,item.model.style);
    if(showPieExample()) return GradeFiveGraphPattern.readerExample(state.geometry||{},button);
    if(showPeopleExample()) return GradeFiveGraphPattern.peopleExample(state.geometry||{},button);
    if(showReduceExample()) return GradeFiveDivisionFraction.reductionExample(state.geometry?.reduceExample,button);
    if(showCommonExample()) return GradeFiveDivisionFraction.commonExample(state.geometry||{},button);
    if(showArithmeticExample()) return GradeFiveDivisionFraction.arithmeticExample(stage().kind,state.geometry||{},button);
    const t = task(item);
    const active = !state.passed && !state.offer;
    const showModel = item.model;
    const tapeAid=active && !solo() && (!state.results.length || state.recovery==="practice" || state.visible);
    const reduceBoard=reductionStage() && tapeAid;
    const commonBoard=commonStage() && tapeAid;
    const arithmeticBoard=arithmeticStage() && tapeAid;
    const first=state.recovery==="practice" && (state.volumePractice?.firstAttempt || state.firstAttempt);
    return '<p class="written-progress">'+(state.results.length+1)+' / '+stage().rows.length+' 問'+
      (state.recovery==="practice"?"　支援つきの 練習":state.recovery==="retry"?"　別の 問題で 自力確認":stage().solo?"　自力確認":"")+"</p>"+
      (item.story?'<p id="g5-story">'+(peopleSteps()?"一人一つまで 選んだよ。":item.story)+'</p>':"")+
      '<h3 id="g5-prompt" tabindex="-1"'+((chartSteps()&&state.phase===0)||buildSteps()?' data-action-cue="tap"':"")+'>'+t.prompt+'</h3>'+
      (reduceBoard ? GradeFiveDivisionFraction.reductionPractice(item.model,state.geometry||{},button) :
        commonBoard ? GradeFiveDivisionFraction.commonPractice(item.model,state.geometry||{},button) :
        arithmeticBoard ? GradeFiveDivisionFraction.arithmeticTapes(item.model,state.geometry||{},button) :
        showModel?drawModel(item.model,active && GradeFiveDivisionFraction.digitControl(item),active):"")+
      (showModel&&active&&!solo()?manipulator(item).previewControls?.(item,state.geometry || {},button) || "":"")+
      (state.phase && item.equation?'<p class="written-equation">'+item.equation.answer+' ＝ □</p>':"")+
      (active?controls(t):"")+
      (state.offer && state.attempt ? '<p id="g5-attempt" data-read-question>'+escapeText(state.attempt)+'</p>' : "")+
      '<p id="g5-status" role="status" tabindex="-1"'+(state.passed?' data-kind="success"':"")+'>'+
      (state.passed?"できました。":state.error)+'</p>'+
      (state.offer?'<p id="g5-practice-note">ここで 練習してから、別の 問題へ。</p>'+
        button("practice","支援つきの 練習へ",' aria-describedby="g5-practice-note"',"primary"):state.passed?
        button("next",state.recovery==="practice"?"別の 問題へ":"次へ","","primary"):help(item))+
      (first ? '<details><summary>最初の 問題と 答えを 見る</summary><p>'+escapeText(first.story)+
        ' '+escapeText(first.prompt)+'</p><p>あなたの 答え　'+escapeText(first.input)+'</p></details>' : "");
  }

  function render(focus) {
    // Fixed stage positions only. Never copy prompts, input or feedback into the review.
    const variant=state.recovery==="practice"?"-practice":state.recovery==="retry"?"-retry":"";
    if(state.done) delete panel.dataset.reviewProblem;
    else panel.dataset.reviewProblem="item-"+(state.results.length+1)+variant+"-part-"+(state.phase+1);
    panel.dataset.reviewState=state.done?"results":state.passed?"correct":state.offer?"practice":
      state.visible?"hint":state.error && state.firstMiss?"incorrect":
      showBuildExample() || showPieExample() || showPeopleExample() || showReduceExample() ||
      showCommonExample() || showArithmeticExample()?"example":"question";
    panel.innerHTML='<a class="back-link" href="#home">もくじへ</a>　<a class="back-link" href="#'+unit+'">単元の ステップ</a>'+
      '<h2 id="stage-title" tabindex="-1">'+stage().title+'</h2>'+
      (state.done?summary():content(current()));
    if (!state.done && !state.results.length && !state.phase && !state.passed && !state.offer && !solo() && !reductionStage() && !commonStage() && !arithmeticStage()) {
      const item=current();
      const attempt=state;
      GradeFiveWorkedExamples.attach(panel.querySelector("#g5-prompt"),unit,item,()=>{
        if (state!==attempt || !panel.isConnected) return;
        state.usedHelp=true;
        save();
      });
    }
    const divisionEntry=panel.querySelector("#g5-df-value");
    if(divisionEntry) divisionEntry.value=state.geometry?.draft ?? "";
    if (focus) {
      const target=panel.querySelector("#"+focus);
      const nextCup=focus.startsWith("g5-ng-cup-") && target?.disabled ?
        panel.querySelector('[data-geometry^="cup-"]:not(:disabled), #g5-check:not(:disabled)') : null;
      const nextGraphControl=focus.startsWith("g5-gp-") && (!target || target.disabled) ?
        panel.querySelector('[data-geometry^="at-"]:not(:disabled), #g5-gp-add:not(:disabled), #g5-check:not(:disabled)') : null;
      const nextPackControl=focus.startsWith("g5-pr-") && target?.disabled ?
        panel.querySelector("#g5-pr-add-pack:not(:disabled), #g5-check:not(:disabled)") : null;
      const nextDecimalControl=focus.startsWith("g5-dp-") && target?.disabled ?
        panel.querySelector('[data-geometry^="grow-"]:not(:disabled), [data-geometry="restore"]:not(:disabled), #g5-check:not(:disabled)') : null;
      const nextDivisionControl=focus.startsWith("g5-df-") && (!target || target.disabled) ?
        panel.querySelector('#g5-df-value, [data-geometry^="point-"], [data-geometry^="remainder-"]:not(:disabled), #g5-check:not(:disabled)') : null;
      const nextCommonControl=focus.startsWith("g5-common-") && (!target || target.disabled) ?
        panel.querySelector("#g5-common-a:not(:disabled), #g5-common-b:not(:disabled), #g5-common-reset") : null;
      const nextArithmeticControl=focus.startsWith("g5-arithmetic-") && (!target || target.disabled) ?
        panel.querySelector("#g5-arithmetic-convert, #g5-arithmetic-left, #g5-arithmetic-right, #g5-arithmetic-apply, #g5-value, #g5-arithmetic-start") : null;
      const practiceFocus = focus.startsWith("g5-pc-") && (!target || target.disabled) ?
        panel.querySelector('[data-choice], [data-geometry]:not([data-geometry="reset"])') : null;
      (nextCup || nextGraphControl || nextPackControl || nextDecimalControl || nextDivisionControl || nextCommonControl || nextArithmeticControl || practiceFocus || target || panel.querySelector("#g5-prompt")).focus();
    }
  }

  const keepInitialAnswer = () => unit==="polygon-area" && index===0 || unit==="part-graphs" && index===5;
  function rememberInitial(item,result,answer) {
    if (!keepInitialAnswer() || state.recovery || state.firstAttempt) return;
    const input=answer ?? (item.control==="height" ? "線 "+(state.geometry.pick+1) : state.value);
    state.firstAttempt={story:item.story||"",prompt:task(item).prompt,input,result,usedHelp:state.usedHelp};
  }

  function succeed(answer) {
    const item = current();
    if(chartSteps() && state.phase<(state.pieReader?2:3)) {
      state.phase++;
      Object.assign(state,{value:"",error:"",help:0,visible:false});
      save();
      render("g5-prompt");
      say(spoken());
      return;
    }
    rememberInitial(item,"correct",answer);
    if (!state.phase && (item.equation || item.count)) {
      state.phase=1;
      Object.assign(state,{value:"",error:"",help:0,visible:false});
      save();
      render("g5-prompt");
      say(spoken());
      return;
    }
    state.passed=true;
    state.visible=false;
    save();
    render(state.recovery==="practice" && state.volumePractice?"g5-prompt":"g5-next");
    say("できました。");
  }

  function record() {
    const results=state.results;
    const add=result=>results.push(state.firstAttempt?{...result,firstAttempt:state.firstAttempt}:result);
    if (state.recovery==="practice") {
      resetFor("retry");
      return;
    }
    if (state.recovery==="retry") {
      const result={outcome:"supported",practice:true,retry:state.firstMiss?"retried":"independent"};
      if (state.volumePractice?.firstAttempt) result.firstAttempt=state.volumePractice.firstAttempt;
      add(result);
    } else if (current().guided) {
      add({outcome:"supported",intro:true});
    } else if (state.usedHelp || state.firstMiss) {
      state.offer=true;
      state.passed=false;
      state.error="";
      save();
      render("g5-practice");
      return;
    } else {
      add({outcome:"independent"});
    }
    const all=results.length===stage().rows.length;
    state={...fresh(results,state.keys),done:all};
    save();
    render("g5-prompt");
    say(spoken());
  }

  function resetFor(recovery) {
    const volume=current().kind==="volume-unit";
    const prior=state.volumePractice, firstAttempt=state.firstAttempt;
    state={...fresh(state.results,state.keys),recovery,ratioRetryNotation:true};
    if (firstAttempt) state.firstAttempt=firstAttempt;
    if (keepInitialAnswer() && recovery==="practice") {
      Object.assign(state,{visible:true,help:2,usedHelp:true});
    }
    if (volume && recovery==="practice") {
      Object.assign(state,{volumePractice:prior || {},visible:true,help:2,usedHelp:true});
    } else if (prior) {
      state.volumePractice=prior;
    }
    save();
    render("g5-prompt");
    say(spoken());
  }

  function fail(issue,attempt,specific="") {
    state.firstMiss=true;
    const messages = {format:"数字で 書こう。全角の 数字も 使えます。",
      equation:"何を 求めるかを 読み直そう。",scale:"いまの 倍と、問題の 倍を 見くらべよう。",
      split:"三角形だけに 分かれるか、Aからの 線を たしかめよう。",
      count:"線の 本数と、できた 三角形の 数を 分けて 考えよう。"};
    const item=current();
    if (issue!=="format") rememberInitial(item,"incorrect",attempt);
    if (item.kind==="volume-unit" && !state.recovery && issue!=="format") {
      state.volumePractice ??= {firstAttempt:{story:item.story,prompt:task(item).prompt,input:attempt || state.value,issue}};
    }
    const guessed=state.value ? parseNumber(state.value,item.unit) : null;
    const directional = issue==="factor" && guessed === item.model?.base / item.model?.compared ?
      "わる 順を たしかめよう。どちらを 1倍と していますか。" : "";
    const fractional = issue==="format" && item.unit==="分数" ? "分子 / 分母 の 形で 書こう。分母の 0は 使えません。" : "";
    const percentUnit = item.unit==="%" && guessed===item.answer/100 ?
      "小数の 値を 100倍して、%の 数に 直そう。" : "";
    const decimalUnit = item.unit==="小数" && /[%％]/.test(state.value) ?
      "%を はずすだけでは 値が 変わるよ。小数に 直そう。" : "";
    const reversedFraction = item.unit==="分数" && state.value && item.answer[0]!==item.answer[1] &&
      GradeFiveRatioData.fractionMatch(state.value,[item.answer[1],item.answer[0]]) ?
      "分子は 上、分母は 下。スラッシュの 前と 後を たしかめよう。" : "";
    const solidUnit = issue==="format" && ["cm³","m³"].includes(item.unit) && /(?:m2|cm2|平方|cm|m)$/i.test(state.value.normalize("NFKC").trim()) ?
      "体積は 立方単位。長さや 面積の 単位と ちがうよ。" : "";
    const endpoint = bandReading() && !solo() && issue!=="format" ?
      GradeFiveGraphPattern.bandReadingFeedback(item,guessed) : "";
    state.error=specific || endpoint || solidUnit || fractional || percentUnit || decimalUnit || reversedFraction || directional || messages[issue] || manipulator(item).warnings?.[issue] || "答えを たしかめよう。";
    if (!solo() && issue !== "format" && !onDemand(item)) {
      state.help=Math.min(4,state.help+1);
      state.visible=true;
      state.usedHelp=true;
    }
    if (stage().solo && !state.recovery && issue !== "format") {
      state.offer=true;
      state.attempt=attempt || (state.value ? "入力した 答え　"+state.value.trim() : "");
    }
    save();
    render(state.offer ? item.kind==="volume-unit"?"g5-status":"g5-practice" :
      panel.querySelector("#g5-value")?"g5-value":"g5-status");
    say(state.error);
  }

  function click(event) {
    const dial=event.target.closest("[data-g5-pie-dial], [data-g5-band-dial]");
    if(dial && bandReading() && state.geometry?.bandReadOpen && !solo() && !state.offer && !state.passed) {
      const position=GradeFiveGraphPattern.draftFromTap(dial,event);
      if(position!=null) {
        state.geometry=GradeFiveGraphPattern.act(state.geometry,"band-tick-"+position);
        save();
        render();
      }
      return;
    }
    if(dial && buildSteps() && !state.offer && !state.passed) {
      const position=GradeFiveGraphPattern.draftFromTap(dial,event);
      if(position!=null) {
        state.geometry=GradeFiveGraphPattern.act(state.geometry||{},"pie-draft-"+position);
        state.error="";
        save();
        render();
      }
      return;
    }
    const axis=event.target.closest("[data-ratio-axis]");
    if(axis && !state.passed && !state.offer) {
      const i=GradeFiveRatio.axisChoice(current().model,axis,event);
      if(i>=0) panel.querySelector("#g5-ratio-mark-"+i)?.click();
      return;
    }
    const pressed=event.target.closest("button, .g5-percent-grid [data-geometry], .g5-pie-hit");
    if (!pressed) return;
    const {choice,mark,key,geometry}=pressed.dataset;
    const item=state.done?null:current();
    if (choice!==undefined) {
      const t=task(item);
      const selected=t.choices[Number(choice)];
      if (selected===t.answer) succeed(selected);
      else fail(t.issue,(t.issue==="equation"?"えらんだ 式　":"えらんだ 答え　")+selected,
        solo()?"":GradeFiveDivisionFraction.choiceFeedback(t,selected));
      return;
    }
    if (key!==undefined || pressed.id==="g5-erase") {
      insert(panel,state,key??"",save);
      return;
    }
    if (geometry!==undefined) {
      const geometryState=state.geometry || {};
      const boardState=geometry.startsWith("model-arithmetic-") && !showArithmeticExample() ?
        {...geometryState,arithmeticStarted:true} : geometryState;
      state.geometry=manipulator(item).act(boardState,geometry,item.model);
      if (state.geometry.mistake) state.firstMiss=true;
      if (geometry.startsWith("model-") || geometry==="band-open") state.usedHelp=true;
      state.error="";
    } else if (mark!==undefined) {
      state.marks=state.marks.includes(mark)?state.marks.filter(m=>m!==mark):[...state.marks,mark];
      state.error="";
    } else {
      switch (pressed.id) {
        case "g5-restart": state=fresh([],state.keys); break;
        case "g5-reduce-start": state.geometry={...state.geometry,reduceExample:2}; break;
        case "g5-common-start": state.geometry={commonStarted:true}; break;
        case "g5-arithmetic-start": state.geometry={arithmeticStarted:true}; break;
        case "g5-next": record(); return;
        case "g5-practice": resetFor("practice"); return;
        case "g5-keys": state.keys=!state.keys; break;
        case "g5-tape-lesson": showTapeLesson(); return;
        case "g5-hint": state.visible=!state.visible; state.help ||= 1; state.usedHelp=true; break;
        case "g5-more-hint": state.help++; break;
        case "g5-add-angle": state.anglePieces=(state.anglePieces || 0)+1; break;
        case "g5-reset-angles": state.anglePieces=0; break;
        case "g5-more-scale": state.scale++; state.error=""; break;
        case "g5-less": state.scale--; state.error=""; break;
        case "g5-clear": state.marks=[]; state.error=""; break;
        case "g5-check": {
          const t=task(item);
          const correct = item.control==="scale" ? state.scale===item.answer :
            item.control==="split" ? item.answer.length===state.marks.length && item.answer.every(mark=>state.marks.includes(mark)) :
            manipulator(item).check(chartSteps()?t:item,state.geometry || {});
          if (correct) succeed();
          else if (item.control==="div-scale") fail(item.kind,"",GradeFiveDivisionFraction.scaleFeedback(item,state.geometry||{}));
          else if (item.control==="div-remainder") {
            const back=state.geometry?.back||0;
            fail(item.kind,"",back<item.model.shift?
              "まだ mに もどって いないよ。もう一つ 1/10に しよう。":
              "mを 通りすぎたよ。「一つ 戻す」を おそう。");
          }
          else fail(chartSteps()?t.issue:item.control);
          return;
        }
        default: return;
      }
    }
    if(item?.model?.unknown==="original" && state.visible && state.help>=2 &&
        ["g5-hint","g5-more-hint"].includes(pressed.id)) {
      state.geometry={...state.geometry,split:true};
    }
    save();
    const nextMinute=pressed.id.startsWith("g5-measure-model-")&&["minute-tape","distance-tape"].includes(item?.model?.kind) ?
      (state.geometry?.minutes===item.model.duration?"g5-measure-model-back-minute":
        !state.geometry?.minutes || pressed.id==="g5-measure-model-add-five"&&item.model.duration-state.geometry.minutes<5?
          "g5-measure-model-add-minute":""):"";
    const focus = nextMinute || {
      "g5-measure-time-next":state.geometry?.time===item?.model?.seconds?"g5-measure-motion-question":pressed.id,
      "g5-measure-time-back":state.geometry?.time===0?"g5-measure-motion-time":pressed.id,
      "g5-measure-trace-a":state.geometry?.b===2?"g5-measure-trace-pick-a":"g5-measure-trace-b",
      "g5-measure-trace-b":state.geometry?.b===2?(state.geometry?.a===1?"g5-measure-trace-pick-a":"g5-measure-trace-a"):pressed.id,
      "g5-ratio-set-base":"g5-check",
      "g5-ratio-trace-step":state.geometry?.steps===item?.answer?"g5-check":pressed.id,
      "g5-ratio-trace-back":state.geometry?.steps===0?"g5-ratio-trace-step":pressed.id,
      "g5-solid-unit-add":state.geometry?.units===item?.answer?"g5-solid-progress":pressed.id,
      "g5-solid-row-add":state.geometry?.rows===item?.model?.rows?"g5-solid-progress":pressed.id,
      "g5-solid-layer-add":state.geometry?.layers===item?.model?.height?"g5-solid-progress":pressed.id,
      "g5-solid-unit-back":state.geometry?.units===0?"g5-solid-unit-add":pressed.id,
      "g5-solid-row-back":state.geometry?.rows===0?"g5-solid-row-add":pressed.id,
      "g5-solid-layer-back":state.geometry?.layers===1?"g5-solid-layer-add":pressed.id,
      "g5-solid-unfold":"g5-solid-fold",
      "g5-solid-fold":"g5-solid-shape-0",
      "g5-ng-pair-add":state.geometry?.pairs===Math.floor((item?.model?.total||0)/2)?"g5-ng-pair-kind-0":pressed.id,
      "g5-ng-group-add":state.geometry?.groups===item?.answer?"g5-check":pressed.id,
      "g5-ng-pair-back":state.geometry?.pairs===0?"g5-ng-pair-add":pressed.id,
      "g5-ng-group-back":state.geometry?.groups===0?"g5-ng-group-add":pressed.id,
      "g5-gp-pie-plus":state.geometry?.cutDraft===100?"g5-gp-pie-minus":pressed.id,
      "g5-gp-pie-minus":state.geometry?.cutDraft===0?"g5-gp-pie-plus":pressed.id,
      "g5-gp-pie-place":state.geometry?.marks?.length===2?"g5-check":"g5-gp-pie-plus",
      "g5-gp-pie-undo":"g5-gp-pie-plus",
      "g5-more-hint":state.help===4?"g5-hint":pressed.id,
      "g5-add-angle":state.anglePieces===3?"g5-reset-angles":pressed.id,
      "g5-reset-angles":"g5-add-angle",
      "g5-more-scale":state.scale===12?"g5-less":pressed.id,
      "g5-less":state.scale===0?"g5-more-scale":pressed.id,
      "g5-clear":"g5-choice-0",
      "g5-reduce-example":"g5-reduce-start",
      "g5-reduce-reset":"g5-reduce-2",
      "g5-reduce-start":"g5-prompt",
      "g5-common-example":state.geometry?.commonA===3 && state.geometry?.commonB===2?"g5-common-start":pressed.id,
      "g5-common-reset":"g5-common-a",
      "g5-common-start":"g5-prompt",
      "g5-arithmetic-start":"g5-prompt",
      "g5-restart":"g5-prompt",
    }[pressed.id] || pressed.id;
    const chartExample=geometry==="model-example"||geometry==="model-pie"||geometry==="model-build";
    render(chartExample?"g5-prompt":focus);
    if(chartExample || geometry==="model-reduce-example" || ["g5-reduce-start","g5-common-start","g5-arithmetic-start"].includes(pressed.id)) say(spoken());
  }

  function route(host,id,requested,speak,shouldFocus) {
    unit=id;
    course=courses[id];
    index=requested;
    say=speak;
    host.innerHTML='<section class="lesson-panel written-lesson g5-lesson" aria-label="'+course.title+'"></section>';
    panel=host.firstElementChild;
    const saved=read();
    if (!stage()) {
      panel.innerHTML='<a class="back-link" href="#home">もくじへ</a><h2 id="stage-title" tabindex="-1">'+course.title+'</h2>'+
        '<ul class="group-menu">'+course.stages.map((step,i)=>'<li><a href="'+routeFor(i)+'">'+step.title+'</a> <small>'+
          (saved[i]?.results?.length||0)+' / '+step.rows.length+' 問</small></li>').join("")+"</ul>";
      if (shouldFocus) panel.querySelector("#stage-title").focus();
      return null;
    }
    state=saved[index] || fresh();
    if (state.done && state.results.length < stage().rows.length) {
      state=fresh(state.results,state.keys);
      save();
    }
    panel.addEventListener("click",click);
    panel.addEventListener("keydown",event=>{
      const sector=event.target.closest(".g5-pie-hit");
      if(!sector || (event.key!=="Enter" && event.key!==" ")) return;
      event.preventDefault();
      sector.dispatchEvent(new MouseEvent("click",{bubbles:true}));
    });
    const edit = event => {
      if(event.isComposing) return;
      if(event.target.id==="g5-df-value") {
        state.geometry={...state.geometry,draft:event.target.value};
        save();
        return;
      }
      if (event.target.id !== "g5-value") return;
      state.value=event.target.value;
      event.target.removeAttribute("aria-invalid");
      save();
    };
    panel.addEventListener("input",edit);
    panel.addEventListener("compositionend",edit);
    panel.addEventListener("submit",event=>{
      event.preventDefault();
      const t=task(current());
      if(event.target.id==="g5-df-digit-form" && GradeFiveDivisionFraction.digitControl(t)) {
        const digit=panel.querySelector("#g5-df-value");
        state.geometry=GradeFiveDivisionFraction.act(state.geometry || {},"digit-"+digit.value,t.model);
        if(state.geometry.mistake) state.firstMiss=true;
        if(t.control==="div-trial" && GradeFiveDivisionFraction.check(t,state.geometry)) {
          succeed();
          return;
        }
        save();
        render(t.model.steps && state.geometry.step===t.model.steps.length?"g5-check":"g5-df-value");
        return;
      }
      const raw=panel.querySelector("#g5-value").value;
      if (t.unit==="分数") {
        const exact=GradeFiveDivisionFraction.isTask(t) ? GradeFiveDivisionFraction.fractionAnswer(raw,t) :
          GradeFiveRatioData.fractionMatch(raw,t.answer);
        if (exact===null) fail("format");
        else if (!exact) fail(t.issue);
        else succeed();
        return;
      }
      const value=parseNumber(raw,t.unit);
      if (value===null) fail("format");
      else if (value!==t.answer) fail(t.issue);
      else succeed();
    });
    render(shouldFocus?"stage-title":"");
    if (shouldFocus) say(spoken());
    return index;
  }

  return {route,spoken};
})();
