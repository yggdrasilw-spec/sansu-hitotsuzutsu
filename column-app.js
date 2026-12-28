"use strict";

// Dedicated learning controller; the shared entry point owns navigation and audio.
const ColumnLesson = (() => {
  const data = window.ColumnArithmetic;
  const key = "sansu-hitotsuzutsu-column-v1";
  const supports = {diagram:"まとまりの 図", frame:"くらいの わく", position:"見る くらい", example:"べつの お手本"};
  const names = ["百の位","十の位","一の位"];
  const esc = (value) => String(value ?? "").replace(/[&<>"']/g, ch => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[ch]);
  let host, audio, toggle, stageIndex, stage, live, active = false;
  let records = {};
  try { const parsed=JSON.parse(LessonRuns.storage.getItem(key)); if (parsed && typeof parsed === "object") records=parsed; } catch {}
  const fresh = () => ({item:0,phase:0,value:"",verified:false,used:false,retry:false,copied:false,aidLog:{},outcomes:[],done:false,overrides:{},work:{},workLog:{}});
  const save = () => {
    records[stage.id] = live;
    records.latest = stageIndex;
    try { LessonRuns.storage.setItem(key, JSON.stringify(records)); } catch {}
  };
  const current = () => data.problem(stage.id,live.item);
  const phase = () => current().phases[live.phase];
  const resumeIndex = () => Number.isInteger(records.latest) ? records.latest : 0;
  const back = '<a class="back-link" href="#home">もくじ</a>';
  const aidActive = (id,q) => live.overrides[id] ?? (q.aid?.[id]===true);
  const equationVisible = q => q.showEquation!==false && q.view!=="story";
  const verticalVisible = q => equationVisible(q)&&q.view!=="horizontal";
  let message = "", detail = false, settings = false, modelShown = false;
  const stageIndices = () => data.stages.map((_,i)=>i);
  function nav() {
    const groups=[["たし算",stageIndices().slice(0,5)],["ひき算",stageIndices().slice(5,11)],["なおす・せつめい",stageIndices().slice(11,14)],["3けたに ひろげる",stageIndices().slice(14)]];
    return '<details class="steps"><summary>やる ところを えらぶ</summary><p class="column-teacher-goal">めあて：'+esc(stage.goal)+'</p>'+groups.map(([title,indices])=>
      '<h3 class="column-nav-heading">'+title+'</h3><div class="step-list">'+indices.map(i=> {
        const s=data.stages[i], finished=records[s.id]?.done===true;
        return '<a class="step-button" href="#column/'+(i+1)+'"'+(i===stageIndex?' aria-current="step"':'')+'>'+String(i+1)+'. '+esc(s.title)+(finished?' <span aria-label="おわり">✓</span>':'')+'</a>';
      }).join("")+'</div>').join("")+'</details>';
  }
  const bound = new WeakSet();
  function route(element, index, onSpeak, available, shouldFocus) {
    if (!bound.has(element)) {
      bound.add(element);
      ColumnWork.bindPlacement(element,(token,target)=>{
        if (!active||live.done||live.verified) return;
        if(token.dataset.columnAction==="work-pick") live.work.picked=true;
        doWork("work-drop",target);
      });
    }
    active = true; host=element; audio=onSpeak; toggle=available;
    stageIndex=Math.min(Math.max(index ?? resumeIndex(),0),data.stages.length-1);
    stage=data.stages[stageIndex];
    live=records[stage.id];
    if (!live || !Number.isInteger(live.item) || live.item<0 || live.item>=stage.count ||
      !Array.isArray(live.outcomes) || !live.overrides || !Number.isInteger(live.phase) ||
      live.phase<0 || live.phase>=current().phases.length) live=fresh();
    live.work ||= {};
    if(live.verified&&phase().work?.kind==="place") live.work.done=true;
    message=live.verified ? "できたね。" : ""; detail=false; settings=false; modelShown=false; save();
    host.innerHTML='<div class="unit-bar">'+back+'<h1>たし算と ひき算の ひっ算</h1></div><section class="lesson-panel column-lesson" aria-labelledby="stage-title"><div class="lesson-header"><h2 id="stage-title">'+esc(stage.title)+'</h2><div id="column-progress" class="progress"></div></div><div id="column-body"></div><p id="column-announcement" role="status" aria-atomic="true" class="visually-hidden"></p></section><div id="column-nav">'+nav()+'</div>';
    const origin="/"+(stageIndex+1);
    const storyLink=/^(story-|repair$|add-three-|subtract-three-)/.test(stage.id) ? PositionLesson.storyLink(origin) : "";
    host.querySelector("#column-nav").insertAdjacentHTML("afterend",PositionLesson.link("column",origin)+storyLink);
    addDbReturn("column", stageIndex);
    render(shouldFocus?"column-prompt":null);
    if (shouldFocus) { window.scrollTo(0,0); if(!live.done) audio(ColumnLesson.spoken()); }
  }
  function equation(problem,q) {
    if (!equationVisible(q)) return "";
    if (q.view==="horizontal") return '<p class="column-horizontal">'+esc(problem.a)+' '+esc(problem.op)+' '+esc(problem.b)+'</p>';
    const frame=aidActive("frame",q), position=!q.work&&aidActive("position",q), verified=live.verified;
    const align=problem.rightAlign!==false;
    const digits=(number,right) => {
      const str=String(number);
      return (right?str.padStart(3," "):str.padEnd(3," ")).split("");
    };
    const bridgeZero = stage.id==="zero-calculate";
    const inlineBorrow = stage.id==="borrow-hundreds" || bridgeZero;
    const completed = problem.phases.slice(0,live.phase);
    const borrows = new Map();
    const crossed = new Map();
    if(inlineBorrow) {
      for(const previous of completed.filter(entry=>entry.writing==="borrow")) {
        if(!borrows.has(previous.work.from)) crossed.set(previous.work.from,previous.work);
        borrows.set(previous.column,previous.answer);
      }
    }
    const cells=(list, annotations=new Map())=>list.map((x,i)=>{
      const current=annotations.get(i);
      return '<span class="column-place p'+i+(position&&q.column===i?" column-focus":"")+
        '"'+(inlineBorrow&&!current?' aria-hidden="true"':'')+'>'+(current || (x===" "?"&nbsp;":esc(x)))+'</span>';
    }).join("");
    const cancel = q.writing==="borrow" && live.work.done && !live.work.crossed && !live.verified;
    const writing = q.writing && live.work.done && !cancel;
    const donor=q.work?.from;
    const activeBorrow=inlineBorrow && live.work.done && q.writing==="borrow";
    const crossedMemo=activeBorrow && borrows.has(donor);
    const cancelNumber = (work,pending=false,source="もとの 数") => {
      const name=names[work.from], value=work.model.before[work.from];
      return pending ?
        '<button type="button" id="column-cancel" data-column-action="cross" class="column-cancel" aria-label="'+name+'の '+source+'を けす">'+value+'</button>' :
        '<s aria-label="'+name+'の '+source+' '+value+'を けした">'+value+'</s>';
    };
    const annotations=new Map([...crossed].map(([i,work])=>[i,cancelNumber(work)]));
    if(bridgeZero && borrows.has(1)) annotations.set(1,'<s aria-label="十の位の もとの 0を けした">0</s>');
    if(activeBorrow&&!crossedMemo) annotations.set(donor,cancelNumber(q.work,cancel));
    const changeRow=!inlineBorrow && q.writing==="borrow" && live.work.done ?
      '<div class="column-writing-row"><span></span>'+names.map((_,i)=>
        '<div class="column-writing-cell">'+(i===donor?cancelNumber(q.work,cancel):"")+'</div>').join("")+'</div>' : "";
    const carries = ["carry-hundreds","carry-chain"].includes(stage.id) ? new Map(completed
      .filter(previous=>previous.writing==="carry").map(previous=>[previous.column,previous.answer])) : new Map();
    function memo(i,name) {
      const carry=carries.get(i), borrowed=borrows.get(i);
      const crossedNote=crossedMemo && i===donor ? cancelNumber(q.work,cancel,"メモの 数") : "";
      if(writing&&i===q.column) return crossedNote+numberInput(name+'に 書く 数',true);
      if(crossedNote) return crossedNote;
      if(carry!==undefined) return '<small class="column-carry-mark" aria-label="'+name+'に くり上げた '+carry+'">'+carry+'</small>';
      if(borrowed!==undefined) return '<small class="column-carry-mark" aria-label="'+name+'の メモ '+borrowed+'">'+borrowed+'</small>';
      return "";
    }
    const writingRow = writing || carries.size || borrows.size ? '<div class="column-writing-row"><span></span>'+names.map((name,i)=>
      '<div class="column-writing-cell">'+memo(i,name)+'</div>').join("")+'</div>' : "";
    const wrong=problem.wrong!==undefined && q.showWrong!==false;
    const reveal=verified && live.phase===problem.phases.length-1 && q.type==="number" && Number(q.answer)===problem.result && q.showResult!==false;
    const text=problem.a+" "+problem.op+" "+problem.b+(wrong?"。まちがいれい "+problem.wrong:!align?"。位が ずれた れい。":"")+(reveal?"。こたえ "+problem.result:"");
    return '<figure class="column-figure">'+((wrong||!align)?'<figcaption>まちがいの れい</figcaption>':'')+
      '<div class="column-board'+(frame?" column-framed":"")+'">'+
      '<span class="visually-hidden">'+esc(text)+'</span>'+changeRow+writingRow+'<div'+(inlineBorrow?'':' aria-hidden="true"')+' class="column-grid">'+
      '<span></span>'+names.map((n,i)=>'<span'+(inlineBorrow?' aria-hidden="true"':'')+' class="p'+i+' column-place column-axis">'+n+'</span>').join("")+
      '<span></span>'+cells(digits(problem.a,true),annotations)+
      '<span class="column-symbol"'+(inlineBorrow?' aria-hidden="true"':'')+'>'+esc(problem.op)+'</span>'+cells(digits(problem.b,align))+
      '<span></span>'+cells(wrong?digits(problem.wrong,true):reveal?digits(problem.result,true):[" "," "," "])+'</div></div></figure>';
  }
  function diagram(q) {
    if (q.work || !aidActive("diagram",q) || !q.model?.before) return "";
    const mark=(value,i,active)=>Array.from({length:value},(_,j)=>'<i class="unit-glyph shape'+i+(j<active?" exchanging":"")+'" aria-hidden="true"></i>').join("");
    const row=(values,label,exchange) => '<div class="bundle-label">'+label+'</div><div class="bundle-row">'+values.map((count,i)=>'<div class="bundle-cell p'+i+'"><b>'+names[i]+'：'+count+'こ</b><span class="bundle-icons">'+mark(count,i,exchange?.[i]||0)+'</span></div>').join("")+'</div>';
    const m=q.model, after=(live.verified||modelShown)&&m.after;
    return '<div class="column-model">'+row(m.before,after?"かえる まえ":"まとまりを 見よう",after?m.before.map((n,i)=>Math.max(0,n-after[i])):null)+(after?'<p class="bundle-arrow">'+esc(m.from)+' から '+esc(m.to)+' へ</p>'+row(m.after,"かえた あと",m.after.map((n,i)=>Math.max(0,n-m.before[i]))):'')+
      (!live.verified&&m.after?'<button type="button" class="quiet-button column-model-action" id="column-model-action" data-column-action="model" aria-expanded="'+modelShown+'">'+(modelShown?"かえる まえに もどす":"まとまりを かえてみる")+'</button>':"")+'</div>';
  }
  function supportAvailable(id,q) {
    if (id==="diagram") return !q.work && !!q.model?.before;
    if (id==="example") return !!q.example;
    if (id==="position") return q.column!==undefined && verticalVisible(q) && !q.work;
    return verticalVisible(q);
  }
  function supportPanel(q) {
    if (!settings) return "";
    return '<fieldset class="column-supports"><legend>この もんだいの てだすけ</legend>'+Object.entries(supports).map(([id,label])=>{
      const available=supportAvailable(id,q);
      return available?'<label><input type="checkbox" data-column-aid="'+id+'"'+(aidActive(id,q)?" checked":"")+(live.verified?" disabled":"")+'> '+label+'</label>':"";
    }).join("")+'<p>つぎの もんだいでは、もとの てだすけに もどります。</p></fieldset>';
  }
  function markAid(id) {
    live.used=true;
    if(phase().work&&!live.work.done) live.work.helped=true;
    live.aidLog ||= {};
    (live.aidLog[live.item] ||= {})[live.phase+":"+id]=true;
  }
  function worked(prob,q) {
    const add=prob.op==="+";
    if(q.work?.kind==="place") {
      const [a,b]=[[45,3],[72,6]].find(([large,small])=>!(large===q.work.large&&small===q.work.digit));
      return '<div class="column-example"><b>べつの お手本</b><p>'+a+' ＋ '+b+' では、'+b+'を '+(a%10)+'と たてに そろえるよ。どちらも 一のくらい。</p></div>';
    }
    const pairs=add?(q.work?.from===2?[[34,28],[67,25]]:[[68,57],[59,68]]):
      q.work?.from===1?[[357,29],[243,16]]:q.model?.before[1]===0?[[502,76],[603,48]]:[[326,64],[615,73]];
    const pair=pairs.find(([a,b])=> !(prob.a===a&&prob.b===b) && !(add&&prob.a===b&&prob.b===a));
    const a=pair[0], b=pair[1], info=data.analyze(a,b,prob.op);
    const transfers=info.transitions.map(t=>t.from+"の "+(add?"10こ":"1こ")+"を、"+t.to+"の "+(add?"1こ":"10こ")+"に かえます。").join("");
    return '<div class="column-example"><b>べつの お手本</b><p>'+esc(q.example)+'</p><p>'+esc(a+" "+prob.op+" "+b+"。一のくらいから はじめます。"+transfers+"答えは "+info.result+"。")+'</p></div>';
  }
  function recordAid(problem,q) {
    if (verticalVisible(q)) for(const id of ["frame","position"]) {
      if(aidActive(id,q)&&supportAvailable(id,q)) markAid(id);
    }
    if (supportAvailable("diagram",q)&&aidActive("diagram",q)) markAid("diagram");
    if (q.example&&aidActive("example",q)) markAid("example");
  }
  function numberInput(label="こたえ", inline=false) {
    return '<label class="'+(inline?'visually-hidden':'column-number-label')+'" for="column-value">'+esc(label)+'</label>'+
      '<input type="text" inputmode="numeric" autocomplete="off" spellcheck="false" maxlength="8" id="column-value" name="column-value"'+
      (inline?' form="column-form"':'')+' value="'+esc(live.value)+'"'+(live.verified?' readonly':'')+'>';
  }
  const zeroSamples = {
    "zero-model": [406,38],
    "zero-calculate": [603,8],
  };
  const exchangeSamples = {
    "carry-hundreds": {
      numbers:[260,170],
      text:["十の位は 6と7で 13こ。十のたば10こを 百へ うつそう。","十の位に 3こ のこり、百の位は 4こに なったね。"],
      buttons:["十から 百へ うつす","れんしゅうへ"],
    },
    "carry-chain": {
      numbers:[268,157],
      text:["一の位は 8と7で 15こ。ばら10こを 十へ うつそう。","十の位は、もとの11こに 1こ ふえて 12こ。つぎは 百へ。","十の位に 2こ、一の位に 5こ。百の位は 4こに なったね。"],
      buttons:["一から 十へ うつす","十から 百へ うつす","れんしゅうへ"],
    },
    "borrow-hundreds": {
      numbers:[412,171], op:"−",
      text:["一の位は 2から1を ひけるね。十の位は 1から7を ひけない。","百を 1こへらすと、十は 11こ。これなら 7こを ひけるね。"],
      buttons:["百から 十へ 分ける","れんしゅうへ"],
    },
    "borrow-chain": {
      numbers:[514,268], op:"−",
      text:["一の位は 4から8を ひけない。となりの 十から もらおう。","一の位は 14こ。わたした 十は 0こ。つぎは 百から 十へ 分けよう。","いまは 百が4こ、十が10こ、一が14こ。この数から ひくよ。"],
      buttons:["十から 一へ 分ける","百から 十へ 分ける","れんしゅうへ"],
    },
    "explain-add": {
      numbers:[236,127],
      text:["一の位は 6＋7で 13こ。ばら10こを となりへ。","一のばら10こが、十のたば1こに なったね。「十に 1を たす」と せつめいできるよ。"],
      buttons:["一から 十へ うつす","れんしゅうへ"],
    },
    "explain-subtract": {
      numbers:[415,172], op:"−",
      text:["十の位は 1から7を ひけないね。十の すぐ 左は どこかな。","百は1こ へって、十は10こ ふえた。「百の まとまり1こを 分けた」と せつめいできるよ。"],
      buttons:["百から 十へ 分ける","れんしゅうへ"],
    },
  };
  const thinkingSamples = {
    "story-add": {
      text:["青24まい、白18まい。あわせて 何まいかな。","青と 白を あわせた 上の 帯が、聞かれた 数。□を おこう。","□は 2つの 部分を あわせた 数。24＋18 と 書けるね。"],
      buttons:["聞かれた 数に □を おく","式を 見る","れんしゅうへ"],
      whole:["あわせた 数","□"], parts:[["青","24まい",24],["白","18まい",18]], unknown:0,
      expression:"24 ＋ 18 ＝ □",
    },
    "story-subtract": {
      text:["48まいの うち、18まいを 使ったよ。のこりは 何まいかな。","使った 分は ぜんぶの 一部分。のこりの わくに □を おこう。","48から、使った 18を ひく。のこりを 聞かれたら、式は 48−18 だね。"],
      buttons:["のこりに □を おく","式を 見る","れんしゅうへ"],
      whole:["はじめ","48まい"], parts:[["のこり","□",30],["使った 分","18まい",18]], unknown:1,
      expression:"48 − 18 ＝ □",
    },
    repair: {
      text:["48＋27。65と 書いたよ。まず 一の位を たしかめよう。","一の位は 15。下の 5は 合っているね。十の計算に、くり上げた 1が 入っているかな。","十は 4＋2＋1で 7。まちがっていた 十の位を、6から7に 直そう。"],
      buttons:["一の位を たしかめる","十の位を 直す","れんしゅうへ"],
    },
    "add-three-flat": {
      column:[423,154,"+",2],
      text:["3けたでも、右は 一の位。まず 3と4を 見よう。","3＋4は 7。一の位に 7を 書くよ。ここでは となりの 位へ うつさないね。"],
      buttons:["一の位を 計算する","れんしゅうへ"],
    },
    "subtract-three-flat": {
      column:[674,231,"−",2],
      text:["3けたでも、一の位から。上の 4と 下の 1を 見よう。","4−1は 3。一の位に 3を 書くよ。ここでは 十から もらわないね。"],
      buttons:["一の位を 計算する","れんしゅうへ"],
    },
    "add-three-mixed": {
      column:[254,163,"+",1],
      text:["一の位は 4＋3で 7。次に 十の位の 5と6を 見よう。","十の位は 11こ。十のたば10こを 百の位に うつすよ。"],
      buttons:["十の位が 10こ 以上か 見る","れんしゅうへ"],
    },
    "subtract-three-mixed": {
      column:[326,154,"−",1],
      text:["一の位は 6−4で 2。次に 十の位の 2と5を 見よう。","十の位は 2から5を ひけない。すぐ 左の 百から 十へ 分けよう。"],
      buttons:["十の位で ひけるか 見る","れんしゅうへ"],
    },
  };
  function thinkingBoard(sample,step) {
    if (sample.parts) {
      const slot=([name,value],i)=>'<div class="diagram-slot'+
        (step>0&&i===sample.unknown?' diagram-target':'')+'"><span>'+name+'</span><strong>'+
        (i===sample.unknown&&!step?'…':value)+'</strong></div>';
      return '<div class="diagram-band" role="group" aria-label="ぜんぶと 2つの 部分" style="grid-template-columns:'+
        sample.parts.map(part=>part[2]+'fr').join(' ')+'">'+[sample.whole,...sample.parts].map(slot).join("")+'</div>'+
        (step===2?'<p class="column-horizontal">'+sample.expression+'</p>':"");
    }
    if (sample.column) return threeDigitBoard(sample.column,step);
    const row=(label,tens,ones,selected)=>{
      const cell=(value,active)=>'<span'+(active?' class="column-work-guide"':'')+'>'+value+'</span>';
      return '<div class="column-work-row"><span>'+label+'</span><span></span>'+
        cell(tens,selected===1)+cell(ones,selected===2)+'</div>';
    };
    return '<div class="column-placement" role="group" aria-label="たし算の まちがいを 直す 図">'+
      row("","十","一")+(step?row("くり上げ","1","",1):"")+
      row("","4","8",step===0?2:1)+row("＋","2","7",step===0?2:1)+
      '<div class="column-work-baseline"></div>'+
      row(step===2?"直す":"はじめ",step===2?"7":"6","5",step===0?2:1)+'</div>';
  }
  function threeDigitBoard([left,right,operation,place],step) {
    const math=data.analyze(left,right,operation);
    const next=place===1?math.transitions[0]:null;
    if(next&&step) {
      return '<p class="column-horizontal">'+left+' '+operation+' '+right+'</p>'+
        ColumnWork.exchangeLanes(next.after,next.before,names,operation==="−");
    }
    const highlighted=place;
    const row=(label,values)=>'<div class="column-work-row"><span>'+label+'</span>'+
      values.map((value,i)=>'<span class="p'+i+(i===highlighted?' column-work-guide':'')+'">'+value+'</span>').join("")+'</div>';
    return '<div class="column-placement" role="group" aria-label="3けたの ひっ算の 見本">'+
      row("",names)+row("",math.aa)+row(operation,math.bb)+'<div class="column-work-baseline"></div>'+
      row("",["","",step||place===1?math.calculated[2]:""])+'</div>';
  }
  const exchangeStep = () => live.exchangeExample ?? 0;
  const hasZeroSample = () => Object.hasOwn(zeroSamples,stage.id);
  const exampleForStage = () => exchangeSamples[stage.id];
  const isAlignmentExample = () => stage.id==="align-short";
  function showExchangeExample() {
    const sample=exampleForStage() ?? thinkingSamples[stage.id];
    return (hasZeroSample() || sample || isAlignmentExample() || ["bundle-up","bundle-down"].includes(stage.id)) && !live.done && !live.verified &&
      live.item===0 && live.phase===0 && !live.used && !live.retry &&
      !live.work.tiles?.length && !live.work.done && !live.work.picked && !live.value &&
      exchangeStep()<(sample?.text.length ?? (hasZeroSample() ? 3 : 2));
  }
  function exchangeExampleText() {
    const sample=exampleForStage() ?? thinkingSamples[stage.id];
    if (sample) return sample.text[exchangeStep()];
    if (isAlignmentExample()) return exchangeStep() ?
      "4も 3も 一の位。たてに そろったね。" : "63の いちばん 右は 3。4を 書く ときも 一の位を そろえよう。";
    if (hasZeroSample()) {
      return [
        "一の くらいが たりないね。十の くらいは 0。百から 分けよう。",
        "十の くらいが 10こに なったね。ここから 一の くらいへ 分けよう。",
        "十の くらいには 9こ。一の くらいには、はじめの 数に 10こを たした 数を 書こう。",
      ][exchangeStep()];
    }
    const grouping = stage.id==="bundle-up";
    return live.exchangeExample===1 ?
      (grouping ? "十の たば10こが、百の まとまり1こに なったね。" : "百の まとまり1こが、十の たば10こに なったね。") :
      (grouping ? "十の たばを ひとつに まとめよう。" : "百の まとまりを 十の たばに ばらそう。");
  }
  function exchangeExample() {
    let drawing,label;
    const sample=exampleForStage();
    const thinking=thinkingSamples[stage.id];
    if (thinking) {
      drawing=thinkingBoard(thinking,exchangeStep());
      label=thinking.buttons[exchangeStep()];
    } else if (isAlignmentExample()) {
      const placed=exchangeStep()===1;
      drawing='<p class="column-horizontal">63 ＋ 4</p>'+
        ColumnWork.alignmentBoard({large:63,digit:4,upper:false},(i)=>'<span class="p'+i+
          (i===2?' column-work-guide':'')+'">'+(i===2?(placed?'4':'□'):'')+'</span>',esc,names);
      label=placed ? "れんしゅうへ" : "4を 一の位に おく";
    } else if (hasZeroSample() || sample) {
      const [a,b]=sample?.numbers ?? zeroSamples[stage.id];
      const op=sample ? sample.op ?? "+" : "−";
      const {transitions}=data.analyze(a,b,op);
      const step=exchangeStep();
      const change=step ? transitions[step-1] : null;
      drawing='<p class="column-horizontal">'+a+' '+op+' '+b+'</p>'+
        ColumnWork.exchangeLanes(change?.after || transitions[0].before,change?.before,names,stage.id==="zero-calculate"||sample?.op==="−");
      label=(sample?.buttons ?? ["百から 十へ 分ける","十から 一へ 分ける","れんしゅうへ"])[step];
    } else {
      const grouping=stage.id==="bundle-up", moved=exchangeStep()===1;
      drawing=ColumnWork.exchangeExample(grouping,moved);
      label=moved ? "れんしゅうへ" : grouping ? "1こに まとめる" : "十の たばに ばらす";
    }
    return '<div class="question column-question"><small>べつの お手本</small>'+
      '<h3 id="column-prompt" tabindex="-1">'+exchangeExampleText()+'</h3>'+
      drawing+'<button id="column-example-next" type="button" class="primary" data-action-cue="action" data-column-action="exchange-example">'+label+'</button></div>';
  }

  function activityPrompt(q) {
    if(q.work && !live.work.done && !live.verified) return ColumnWork.prompt(q.work,live.work);
    if(q.work?.kind==="place") return "くらいが そろったね。";
    if(q.writing==="borrow" && !live.work.crossed && !live.verified) {
      const fromMemo=stage.id==="zero-calculate" && live.phase>0;
      return names[q.work.from]+(fromMemo?"の メモの 数":"の もとの 数")+"を おして、せんで けそう。";
    }
    if(q.writing==="carry") return names[q.column]+"の 上に、くり上げた 数を 書こう。";
    if(q.writing==="borrow") return names[q.column]+"に、かえた あとの まとまりの 数を 書こう。";
    return q.prompt;
  }

  function render(focus) {
    const body=host.querySelector("#column-body"), p=host.querySelector("#column-progress");
    const showExample=showExchangeExample();
    p.hidden=showExample;
    p.textContent=live.done ? stage.count+"もん おわり" : (live.item+1)+" / "+stage.count;
    if (live.done) {
      const solo=live.outcomes.filter(x=>x==="solo").length;
      const supported=live.outcomes.filter(x=>x==="support").length;
      const observed=live.outcomes.filter(x=>x==="model").length;
      const actions=Object.values(live.workLog||{}).flatMap(Object.values);
      const actionSummary=actions.length?'<p>数字を おく・まとまりを かえる<br>じぶんで：'+actions.filter(x=>x==="solo").length+
        'かい　てだすけあり：'+actions.filter(x=>x==="support").length+'かい</p>':"";
      body.innerHTML='<div class="complete"><h3 id="column-prompt" tabindex="-1">'+stage.count+'もん おわったね</h3><p>じぶんで：'+solo+'もん　てだすけあり：'+supported+'もん　ひっ算の うごきを 見て：'+observed+'もん</p>'+actionSummary+'<div class="action-row"><button type="button" data-column-action="restart" class="quiet-button">もう いちど</button>'+
        (stageIndex<data.stages.length-1?'<a href="#column/'+(stageIndex+2)+'" class="primary">つぎの ステップ</a>':'<a href="#home" class="primary">もくじへ</a>')+'</div></div>';
      host.querySelector("#column-nav").innerHTML=nav();
    } else if (showExample) {
      body.innerHTML=exchangeExample();
    } else {
      const prob=current(), q=phase();
      recordAid(prob,q); save();
      const working=q.work&&!live.work.done&&!live.verified;
      const crossing=q.writing==="borrow"&&live.work.done&&!live.work.crossed&&!live.verified;
      const options=working||q.work?.kind==="place"||q.writing&&live.work.done ? "" : q.type==="choice" ? '<fieldset class="column-choices"><legend class="visually-hidden">えらぶ</legend>'+q.options.map((v,i)=>
        '<label class="column-option"><input type="radio" name="column-choice" id="column-choice-'+i+'" value="'+esc(v)+'"'+(String(v)===live.value?' checked':'')+(live.verified?' disabled':'')+'><span>'+esc(v)+'</span></label>').join("")+'</fieldset>' :
        numberInput();
      const reading=prob.story?'<p class="column-story">'+esc(prob.story)+'</p>':'';
      const confirmedStory=prob.story&&live.phase>0?'<p class="column-story-work">'+prob.phases.slice(0,live.phase).map(previous=>'<span>✓ '+esc(previous.answer)+'</span>').join("")+'</p>':'';
      const trail=!prob.story&&live.phase>0?prob.phases.slice(0,live.phase).map(previous=>previous.note).filter(Boolean):[];
      const memo=trail.length?'<details class="column-memo"><summary>とちゅうの メモ</summary><ul>'+trail.map(x=>'<li>'+esc(x)+'</li>').join("")+'</ul></details>' : "";
      const note=live.verified&&q.note?'<p class="column-note">'+esc(q.note)+'</p>':'';
      if (working && q.work.model===true && !live.work.hideModel) { markAid("placement-model"); save(); }
      const prompt=activityPrompt(q);
      body.innerHTML='<div class="question column-question">' +reading+confirmedStory+
        '<h3 id="column-prompt" tabindex="-1">'+esc(prompt)+'</h3>'+
        (prob.phases.length>1?'<p class="column-phase">てじゅん '+(live.phase+1)+' / '+prob.phases.length+'</p>':'')+
        (q.work?.kind==="place"?"":equation(prob,q))+
        (q.work && (working||live.work.done) ? ColumnWork.render(q.work,live.work,esc,names,Boolean(q.writing&&live.item>=2&&!live.verified)):"")+diagram(q)+memo+
        '<form id="column-form" novalidate>'+options+
        '<p id="column-result" class="result-slot"'+(live.verified?' data-kind="success"':'')+'>'+esc(message)+'</p>'+note+
        '<div class="action-row column-actions">'+
        (toggle?'<button type="button" class="quiet-button" data-column-action="read">よみあげ</button>':'')+
        (!live.verified?'<button type="button" class="quiet-button" id="column-hint" data-column-action="hint" aria-expanded="'+Boolean(detail||live.work.level)+'">'+(working&&live.work.level?(live.work.level===4?'ヒントを とじる':'つぎの ヒント'):'ヒント')+'</button>':'')+
        (live.verified?'<button type="button" class="primary" id="column-next" data-column-action="next">'+(live.phase+1<prob.phases.length?"つぎの てじゅん":"つぎへ")+'</button>':
          working||crossing?"":'<button class="primary" id="column-check" type="submit">たしかめる</button>')+'</div></form>'+
        (working&&live.work.level?'<div class="column-hint" id="column-hint-text">'+esc(ColumnWork.hint(q.work,live.work))+
          (live.work.level===4?worked(prob,q):"")+'</div>':detail&&!live.verified?'<p class="column-hint" id="column-hint-text">'+esc(q.hint)+'</p>':'')+
        (aidActive("example",q)&&q.example?worked(prob,q):'')+
        (Object.keys(supports).some(id=>supportAvailable(id,q))?
          '<button type="button" class="quiet-button column-support-button" data-column-action="settings" id="column-settings" aria-expanded="'+settings+'">てだすけの 表示</button>'+supportPanel(q):"")+'</div>';
    }
    const announcement=host.querySelector("#column-announcement");
    const announcementText=message || (!live.done && (detail?phase().hint:
      phase().work?.kind==="exchange"&&!live.work.done&&live.work.tiles?.length?live.work.tiles.length+"こ えらんだ":"")) || "";
    if (announcement.textContent!==announcementText) announcement.textContent=announcementText;
    if (focus) {
      const el=host.querySelector("#"+focus) || host.querySelector("#column-prompt");
      el?.focus({preventScroll:focus==="column-prompt"});
    }
  }
  function onInput(event) {
    if (!active || live.done || live.verified) return;
    if (event.target.name==="column-value" || event.target.name==="column-choice") {
      live.value=event.target.value; save();
    }
    const id=event.target.dataset.columnAid;
    if (id) {
      live.overrides[id]=event.target.checked; if(event.target.checked) markAid(id);
      render(); host.querySelector('[data-column-aid="'+id+'"]')?.focus();
    }
  }
  function onSubmit(event) {
    if (!active || event.target.id!=="column-form") return;
    event.preventDefault(); if(live.done||live.verified) return;
    const q=phase(), value=live.value;
    if(q.work&&!live.work.done || q.writing==="borrow"&&!live.work.crossed) return;
    if (!value.trim()) { message=q.type==="choice"?"ひとつ えらぼう。":"こたえを いれよう。"; render(q.type==="choice"?"column-choice-0":"column-value"); return; }
    if (q.type==="number" && !/^[0-9]+$/.test(value.normalize("NFKC").trim())) { message="すうじを いれよう。"; render("column-value"); return; }
    const result=data.check(q,value);
    if(result.ok) { live.verified=true; detail=false; message="できたね。"; }
    else { live.retry=true; if(result.hint) markAid("error"); message=result.hint||"もういちど たしかめよう。"; }
    save();
    render(result.ok?"column-next":q.type==="number"?"column-value":"column-choice-"+q.options.map(String).indexOf(value));
    audio(message);
  }
  function doWork(action, button) {
    const q=phase(), work=q.work, state=live.work;
    if (!work || state.done || live.verified) return;
    if (action==="work-pick") {
      state.picked=!state.picked; message="";
      save(); render(button.id); return;
    }
    if (action==="work-tile") {
      const tile=[Number(button.dataset.place),Number(button.dataset.tile)];
      const tiles=state.tiles ||= [];
      const index=tiles.findIndex(([c,i])=>c===tile[0]&&i===tile[1]);
      if(index>=0) tiles.splice(index,1);
      else tiles.push(tile);
      message=""; save(); render(button.id); return;
    }
    if (action==="work-clear") {
      state.tiles=[]; state.picked=false; message="";
      save(); render("column-work-first"); return;
    }
    const to=Number(button.dataset.place);
    const verdict=data.checkWork(work,state,to);
    if(verdict==="correct") {
      state.done=true;
      live.workLog ||= {};
      (live.workLog[live.item] ||= {})[live.phase]=state.helped?"support":"solo";
      message=work.kind==="place"?"一のくらいが そろったね。":"同じ 大きさの まま、まとまりが かわったね。";
      // The successful placement itself completes the alignment phase.
      if(work.kind==="place"){ live.verified=true; live.value=q.answer; }
    } else {
      state.guide=verdict;
      if (verdict!=="pick") {
        live.retry=true; markAid("work-"+verdict);
      }
      message=ColumnWork.feedback(work,verdict,to);
    }
    save();
    render(verdict==="correct"?(live.verified?"column-next":q.writing==="borrow"?"column-cancel":"column-value"):button.id);
    audio(message);
  }
  function onClick(event) {
    if (!active) return;
    const button=event.target.closest("[data-column-action]");
    if(!button || !host.contains(button)) return;
    const action=button.dataset.columnAction;
    if (action==="restart") { live=fresh(); live.exchangeExample=3; message=""; detail=false; settings=false; modelShown=false; save(); render("column-prompt"); audio(ColumnLesson.spoken()); return; }
    if (live.done) return;
    if (action==="exchange-example"&&showExchangeExample()) {
      live.exchangeExample=(live.exchangeExample??0)+1;
      save(); render("column-prompt"); audio(ColumnLesson.spoken()); return;
    }
    if (action==="cross"&&phase().writing==="borrow"&&live.work.done&&!live.verified) {
      live.work.crossed=true; message=""; save(); render("column-value");
      if(["borrow-hundreds","zero-calculate"].includes(stage.id)) audio(activityPrompt(phase()));
      return;
    }
    if (action.startsWith("work-")) { doWork(action,button); return; }
    if (action==="read"){audio(ColumnLesson.spoken(),true); return;}
    if (action==="settings") {settings=!settings; render("column-settings"); return;}
    if (action==="model"&&!live.verified&&phase().model?.after) {
      modelShown=!modelShown;
      if(modelShown){ live.copied=true; markAid("model"); save(); }
      render("column-model-action");
      return;
    }
    if (action==="hint"&&!live.verified) {
      if (phase().work&&!live.work.done) {
        live.work.level=((live.work.level||0)+1)%5;
        live.work.hideModel=live.work.level===0;
        if(live.work.level) markAid("work-hint-"+live.work.level);
        message=""; save(); render("column-hint");
        if(live.work.level) {
          host.querySelector("#column-hint-text")?.scrollIntoView({block:"nearest"});
          audio(ColumnWork.hint(phase().work,live.work));
        }
        return;
      }
      detail=!detail;
      if(detail){ markAid("hint"); message=""; save(); }
      render("column-hint"); if(detail){ host.querySelector("#column-hint-text")?.scrollIntoView({block:"nearest"}); audio(phase().hint); } return;
    }
    if (action==="next"&&live.verified) {
      const prob=current();
      if (live.phase+1<prob.phases.length) { live.phase++; }
      else {
        live.outcomes.push(live.copied?"model":live.used||live.retry?"support":"solo");
        if (live.item+1>=stage.count) live.done=true;
        else { live.item++; live.phase=0; live.overrides={}; live.retry=false; live.used=false; live.copied=false; }
      }
      live.value=""; live.work={}; live.verified=false; message=""; detail=false; settings=false; modelShown=false; save();
      render("column-prompt");
      host.querySelector("#column-progress").scrollIntoView({block:"nearest"});
      audio(live.done?stage.count+"もん おわったね。":ColumnLesson.spoken());
    }
  }
  return {route, onInput, onSubmit, onClick, deactivate:()=>{active=false;}, active:()=>active, resumeIndex,
    spoken:()=>active&&!live.done?(showExchangeExample()?exchangeExampleText():(current().story?current().story+"。":"")+(["borrow-hundreds","zero-calculate"].includes(stage.id)?activityPrompt(phase()):
      phase().work&&!live.verified&&!live.work.done?ColumnWork.prompt(phase().work,live.work):phase().prompt)):""};
})();
