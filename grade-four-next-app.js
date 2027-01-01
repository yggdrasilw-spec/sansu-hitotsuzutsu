"use strict";

const GradeFourNextLesson = (() => {
  const courses={"solid-space":GradeFourSolids,"division-column":GradeFourDivision,
    "angle-size":GradeFourAngle,"rounding":GradeFourRounding,
    "multiples":GradeFourMultiples,"calculation-rules":GradeFourCalculation,
    "change-patterns":GradeFourChange,"large-numbers":GradeFourLarge,"line-graph":GradeFourLineGraph,
    "decimal-place":GradeFourDecimals.place,"grade-four-decimal-add-sub":GradeFourDecimals.arithmetic,
    "decimal-multiply":GradeFourDecimalOperations.multiply,"decimal-divide":GradeFourDecimalOperations.divide,
    "fraction-meaning":GradeFourFractions.meaning,"fraction-add-sub":GradeFourFractions.arithmetic,
    "concept-bridges":GradeFourConceptBridges,
    "grade-three-operations":GradeThreeOperations};
  const {render:model,initial}=GradeFourNextModel;
  const prerequisite={
    "solid-space":["box","はこの形"],"division-column":["division","わり算"],
    "angle-size":["parallel-shapes","垂直、平行と四角形"],rounding:["place4","4けたの数"],
    multiples:["division","わり算"],"calculation-rules":["strategy","計算のくふう"],
    "change-patterns":["rectangle","長方形と 正方形"],"large-numbers":["place4","4けたの数"],
    "line-graph":["graph","グラフとひょう"],
    "decimal-place":["place4","4けたの数"],"grade-four-decimal-add-sub":["decimal-place","小数のしくみ"],
    "decimal-multiply":["decimal-place","小数のしくみ"],"decimal-divide":["decimal-multiply","小数のかけ算"],
    "fraction-meaning":["fraction","分数"],"fraction-add-sub":["fraction-meaning","分数とは"],
    "grade-three-operations":["unknown-equation","□を 使った 式"],
    "concept-bridges":["area-measure","面積の はかり方と 表し方"],
  };
  const phases=["quotient","multiply","subtract","drop"];
  const phaseLabels=["たてる","かける","ひく","おろす"];
  const firstRound=()=>stage?.firstRound===true;
  const divisorNotebook=()=>stage?.twoDigitQuotient || stage?.twoDigitDivisor &&
    (!stage.trialNotebook || state.trialNotebook) || stage?.extendedNotebook && active()?.model.kind==="work";
  const notebook=()=>firstRound() || stage?.dropPractice===true || divisorNotebook();
  const setupLabels=["わられる 数を 書く","左の たて線を 書く","わる 数を 左に 書く","上の 線を 書く"];
  let host,id,course,stage,index,state,narrate;
  const key=()=> stage===GradeFourDivision.twoDigitDrop ? "sansu-hitotsuzutsu-divpen-2digits-v1" :
    "sansu-hitotsuzutsu-"+id+"-v1";
  function read() {
    try { return JSON.parse(LessonRuns.storage.getItem(key())) || {}; } catch { return {}; }
  }
  function save() {
    try { LessonRuns.storage.setItem(key(),JSON.stringify({...read(),resume:index,[index]:state})); } catch {}
  }
  const make=(mode,results=[],keys=false,before=null)=>({
    mode,results,keys,before,move:0,answer:null,hint:0,used:0,wrong:false,note:"",
    folded:0,view:0,share:0,applied:false
  });
  const seed=()=> LessonRuns.seed(state.mode==="guide" ? 0 : state.mode==="retry" ? state.results.length+4 : state.results.length+1);
  const active=()=> {
    if(state.mode==="end") return null;
    const legacy=stage.quotientZero && !state.zeroNotebook || stage.twoDigitQuotient && !state.twoDigitNotebook ||
      stage.trialNotebook && !state.trialNotebook ||
      (stage.positionNotebook || stage.verifyNotebook) && !state.positionVerifyNotebook ||
      stage.extendedNotebook && stage.legacyBuild && !state.extendedNotebook;
    if(legacy) return stage.legacyBuild(seed());
    if(state.locateGraphInterval) return stage.build(seed(),{flat:state.mode==="retry" && state.results.length===0});
    return state.zeroGraphExample ? stage.build(seed(),true) : stage.build(seed());
  };
  const button=(action,label,attrs="",kind="quiet-button")=>
    '<button type="button" id="g4next-'+action+'" class="'+kind+'" '+attrs+'>'+label+'</button>';
  const shown=h=>h?"true":"false";
  const current=()=>active()?.steps[state.move];
  const setupActive=()=>notebook() && state.mode==="guide" && state.move===0 && state.notebookSetup!==undefined;
  const dropStep=step=>stage?.dropPractice && (!stage.extendedNotebook || state.extendedNotebook) && step?.kind==="drop";
  const moveDigit=step=>dropStep(step) && state.mode==="guide";
  const writeDrop=step=>dropStep(step) && !state.dropWritten && state.mode!=="guide";
  const cellInput=step=>notebook() &&
    (step?.kind==="drop" ? writeDrop(step) : phases.includes(step?.kind));
  const spoken=()=>stage ? stepPrompt(current()) || (active() ? "この 問題が できたね。" : "れんしゅう おしまい。") : course?.title;

  const gapStep = step => id==="multiples" && step?.kind==="difference";
  function stepPrompt(step) {
    if (gapStep(step) && state.mode==="guide") return state.gapMarked ?
      "しまの ぶんが 差。長い 帯から 短い 帯を ひこう。" :
      "こんどは 差。左を そろえて、右に 余る 長さを 見よう。";
    if(setupActive()) return "筆算の 書き始め";
    if(dropStep(step) && state.mode!=="guide")
      return state.dropWritten ? "あまりと おろした 数字を 合わせると、いくつ？" :
        "上の 次の 数字を、同じ 位の □に 書こう。";
    return step?.prompt;
  }

  function fresh(mode,results=[],keys=false,before=null) {
    state=make(mode,results,keys,before);
    if(stage.zeroRetry && mode==="retry") state.zeroGraphExample=true;
    if(stage.selectInterval) state.locateGraphInterval=true;
    if(stage.quotientZero) state.zeroNotebook=true;
    if(stage.twoDigitQuotient) state.twoDigitNotebook=true;
    if(stage.trialNotebook) state.trialNotebook=true;
    if(stage.extendedNotebook) state.extendedNotebook=true;
    if(stage.positionNotebook || stage.verifyNotebook) state.positionVerifyNotebook=true;
    if(mode!=="end") state.view=initial(active().model);
  }
  function response(step,value) {
    if (value==null || String(value).trim()==="") return "blank";
    if (step.options) return step.answer===value ? "" : step.kind==="zero-start" ? "zero-start" : "wrong";
    const normalized=String(value).normalize("NFKC").trim();
    if(step.fraction){
      const got=GradeFourFractions.read(normalized);
      if(!got)return "fraction-format";
      const [n,d]=step.fraction;
      return got[0]*d===n*got[1]?"":"wrong";
    }
    if(step.milli){
      const actual=GradeFourDecimals.parseMillis(normalized);
      if(actual===null) return "format";
      const expected=GradeFourDecimals.parseMillis(step.answer);
      if(actual===expected) return "";
      const [whole,fraction=""]=step.answer.split(".");
      const omitted=[fraction.replaceAll("0",""),...Array.from(fraction,(_,i)=>fraction[i]==="0"?fraction.slice(0,i)+fraction.slice(i+1):fraction)];
      if(fraction.includes("0")&&omitted.some(digits=>actual===GradeFourDecimals.parseMillis(whole+"."+digits))) return "decimal-zero";
      if(actual===expected*10n||actual===expected*100n||actual===expected*1000n) return "decimal-point";
      return "wrong";
    }
    if(step.decimal){
      if(!/^(?:\d+(?:\.\d+)?|\.\d+)$/.test(normalized)) return "format";
      return Number(normalized)===step.answer ? "" : "wrong";
    }
    if(step.exact){
      if(!/^(?:\d+|\d{1,3}(?:,\d{3})+|\d{1,4}(?: +\d{4})+)$/.test(normalized)) return "format";
      return BigInt(normalized.replace(/[ ,]/g,""))===BigInt(step.answer) ? "" : "wrong";
    }
    if(!/^(?:\d+|\d{1,3}(?:,\d{3})+)$/.test(normalized)) return "format";
    const digits=normalized.replaceAll(",","");
    const actual=Number(digits);
    if (actual===step.answer) return "";
    if (dropStep(step) && step.left>0 && actual===step.digit) return "drop-right";
    if (dropStep(step) && actual===step.left) return "drop-left";
    if (step.kind==="quotient" && actual<=9) return actual*step.divisor>step.partial ? "high" : "low";
    return "wrong";
  }

  function promptHint(step) {
    if(step.kind==="g4-difference" && step.tick && state.note==="wrong" && step.answer>0 && Number(state.answer)===step.answer/step.tick)
      return "目盛りの すきまを 1こ と 数えず、左の 目盛りで 1つ分の 大きさを たしかめよう。";
    if(state.note==="fraction-format") return "分数は 3/5、帯分数は 1 3/5の ように 入れよう。";
    if(state.note==="decimal-zero") return "小数点の 右で、まとまりの ない 位も 0で 表します。位を 一つずつ 見直そう。";
    if(state.note==="zero-start") return "商は まだ 書き始めて いないよ。左はしを 空けて、次の 位も いっしょに 見よう。";
    if(state.note==="decimal-point") return "小数点の 位置を 見直そう。同じ 位が どこか、左から たしかめよう。";
    if(divisorNotebook() && state.note==="wrong" && step.kind==="quotient")
      return "この □には、いまの 位の 商を 1けたで 書こう。";
    if(divisorNotebook() && state.note==="high")
      return "いま 見ている 数より 積が 大きいよ。商を 1 小さくして、もう一度 たしかめよう。";
    if(divisorNotebook() && state.note==="low")
      return "まだ もう一組 入るよ。商を 1 大きくして、もう一度 たしかめよう。";
    if(state.note==="high") return "商が 大きすぎるよ。わる数を かけると、いまの 数を こえるね。";
    if(state.note==="low") return "商が 小さすぎるよ。残った 分に、もう 一組 入るよ。";
    if(notebook() && state.note==="wrong" && step.kind==="multiply")
      return "上に 書いた 商と、左の わる数を かけよう。かける 数を 指で たしかめてね。";
    if(notebook() && state.note==="wrong" && step.kind==="subtract")
      return "いま わっている 数から、その 下に 書いた 積を ひこう。のこりを 下に 書くよ。";
    if(state.note==="drop-digit") return "□には、おろす 数字を 一つだけ 書こう。前の あまりは 左に のこすよ。";
    if(state.note==="drop-right") return "おろした すうじだけに なっているよ。前の あまりを、その 左に のこそう。";
    if(state.note==="drop-left") return "前の あまりは そのまま。右となりの すうじを、同じ 列へ おろそう。";
    if(state.note==="drop-source") return "まだ 使っていない 数字のうち、すぐ 右どなりの 数字を えらぼう。";
    if(state.note==="drop-needs-source") return "先に、上の すうじを えらぼう。";
    if(stage.quotientZero && step.kind==="quotient")
      return "いまの 数に わる数が 何回 入る？ 商を 書き始めて いたら、その 位の マスにも 書こう。";
    return step.clue;
  }

  function productParts(divisor,factor) {
    const digits=[...String(divisor)];
    return digits.map((digit,index)=>Number(digit)*10**(digits.length-1-index))
      .filter(Boolean).map(value=>value+"×"+factor).join(" ＋ ");
  }

  function trialProductLine(d,partial,factor) {
    const product=d*factor;
    const relation=product>partial ? "を こえる" : product===partial ? "と 同じ" : "を こえない";
    return d+"×"+factor+" ＝ "+productParts(d,factor)+" ＝ "+product+"。いまの "+partial+relation+"。";
  }

  function trialProduct(q,step) {
    const factor=state.trialFactor ?? 1;
    return '<div class="g4next-trial-product"><label for="g4next-trial-factor">ためす 商</label> '+
      '<select id="g4next-trial-factor">'+Array.from({length:9},(_,i)=>'<option'+
        (i+1===factor?' selected':'')+'>'+(i+1)+'</option>').join("")+'</select>'+
      '<p aria-live="polite">'+trialProductLine(q.model.d,step.partial,factor)+'</p>'+
      '<p>こえない中で いちばん 大きい 数を、筆算の □に 書こう。</p></div>';
  }

  function positionComparison(q,picked) {
    const {math,d}=q.model;
    const column=math.digits.length-1-picked;
    const seen=Number(math.digits.slice(0,column+1).join(""));
    const previous=Number(math.digits.slice(0,column).join(""));
    if(seen<d) return seen+"には "+d+"が 入らないので、右どなりの 数字も 見よう。";
    if(previous>=d) return "一つ 左までの "+previous+"に もう "+d+"が 入るよ。左の 位から 見直そう。";
    return seen+"には "+d+"が 入るよ。見た 数の 右はしの 上を えらぼう。";
  }

  function hintBox(q,step) {
    if (!state.hint) return "";
    let body='<p>'+promptHint(step)+'</p>';
    if (state.hint===2) body += '<p>図で たしかめよう。'+(q.model.kind==="net" ? "ボタンで 帯と 残りの 面を 順に 折ると、紙の 面と 箱の 面を くらべられます。" :
      q.model.kind==="box" ? "箱を 回して、見えなかった 部分を 見られます。" : "いまの 手だけ、図で たしかめられます。")+'</p>';
    if(state.hint===2 && ["protractor","angle-triangle","round-line","round-range","round-product-range","round-place","net-build","box-sketch","multiply-bars","multiply-decimal","multiply-growth","multiply-pairs","multiply-chain","calc-order","calc-array","change-shape","large-place","large-compare","large-arithmetic","g4-line-chart","g4-cross-table","g4dec-partition","g4dec-place","g4dec-line","g4dec-compare","g4dec-calc","g4op-multiply","g4op-divide","g4fr-bar","g4fr-calc","g4bridge-grid","g4bridge-symbols","g4bridge-assemble","g4bridge-check","g3-ops-undo","g3-ops-expr","g3-ops-metric","g3-ops-estimate"].includes(q.model.kind))
      body+="<p>上の 図に、考える 手がかりを 足しました。</p>";
    if(firstRound() && state.hint===2) {
      body='<p>'+promptHint(step)+'</p><p>いまの 手順は どれ？</p>'+
        '<div class="g4next-choices">'+phaseLabels.slice(0,3).map((label,i)=>
          button("phase-"+i,label,'aria-pressed="'+shown(state.phaseChoice===i)+'"')).join("")+'</div>'+
        (state.phaseChoice===undefined ? "" : '<p role="status">'+
          (phases[state.phaseChoice]===step.kind ? "そうだね。筆算の □に 書こう。" :
            "上から 書いた 数を 見よう。いまの □に 何を 書くか、もう一度 えらぼう。")+'</p>');
    }
    const worked = GradeFourWorkedHints.course.has(id);
    const workedStage=state.locateGraphInterval ? {...stage,build:sample=>stage.build(sample,{})} : stage;
    if(state.hint===2 && stage.positionNotebook && step.kind==="position") {
      const picked=state.answer ?? q.model.math.digits.length-1;
      body='<p>'+positionComparison(q,picked)+'</p>';
    }
    else if(state.hint===2 && step.kind==="verify-result")
      body='<p>二つの 数の 組を くらべよう。足した 数は もとの 数と 同じ？ 下の あまりは わる数より 小さい？</p>';
    else if(state.hint===2 && divisorNotebook() && step.kind==="quotient")
      body='<p>'+promptHint(step)+'</p>'+trialProduct(q,step);
    else if(state.hint===2 && divisorNotebook() && step.kind==="multiply")
      body='<p>'+promptHint(step)+'</p><p>'+productParts(q.model.d,q.model.math.rounds[step.round].q)+
        ' を 合わせよう。積は 位を そろえて 書こう。</p>';
    else if(state.hint===2 && step.kind==="trial" && divisorNotebook()) {
      const {n,d}=q.model;
      const difference=n-d*step.trial;
      body='<p>'+promptHint(step)+'</p><p>'+(difference<0 ?
        "ためしの 積が、わられる 数より "+(-difference)+" 大きいよ。" :
        n+"−"+d*step.trial+"＝"+difference+"。残りの "+difference+"と、わる数の "+d+"を くらべよう。")+'</p>';
    }
    else if (state.hint===2 && step.kind==="zero-start")
      body='<p>'+promptHint(step)+'</p><p>点線で 囲んだ 左はしの 数と、線の 左の わる数を くらべよう。</p>';
    else if (state.hint===2 && dropStep(step))
      body='<p>'+promptHint(step)+'</p><p>'+ (state.dropWritten ?
        (step.left ? "左は 10の まとまり、右は ばら。できた 数を 読もう。" :
          "左に あまりは ないよ。おろした 数を 読もう。") :
        "上と 下の 同じ 列に 印を つけました。")+'</p>';
    else if (state.hint===2 && notebook() && !firstRound() && ["quotient","multiply","subtract"].includes(step.kind))
      body='<p>'+promptHint(step)+'</p><p>筆算で 使う 数に 印を つけました。</p>';
    else if (state.hint===2 && !firstRound() && worked && GradeFourWorkedHints.cueFor(q.model,step))
      body = '<p>'+promptHint(step)+'</p><p>'+GradeFourWorkedHints.cueFor(q.model,step)+'</p>';
    if(state.hint>=3 && step.kind==="zero-start") {
      body+='<p>べつの 例　146 ÷ 4。左はしの 1に 4は 入らないので、百の位は 空けます。</p>'+
        (state.hint===4 ? '<p>十の位までの 14を 4で わると 3。十の位から 商を 書き始めます。</p>' : "");
    } else if (state.hint===3 && worked) {
      body += GradeFourWorkedHints.show({stage:workedStage,question:q,step,seed:seed(),move:state.move,model,initial}) ||
        '<p>上の 図で いまの 手を たしかめよう。</p>';
    } else if(state.hint===3) {
      const sample=stage.example?.(seed(),3) ?? stage.build(8);
      const example=sample.steps.find(s=>s.kind===step.kind) || sample.steps[0];
      body+='<p>べつの 例の 一手</p><p>'+example.prompt+" "+example.why+'</p>';
    }
    if (state.hint===4 && step.kind!=="zero-start" && worked) {
      body += GradeFourWorkedHints.show({stage:workedStage,question:q,step,seed:seed(),move:state.move,model,initial,full:true}) ||
        '<p>今の 手を、上の 図と 最初の ヒントで もう一度 たしかめよう。</p>';
    } else if(state.hint===4 && step.kind!=="zero-start") {
      const sample=stage.example?.(seed(),4) ?? stage.build(9);
      body+='<p>べつの 問題の 見本</p>'+model(sample.model,{view:initial(sample.model)??0,completed:sample.steps})+
        '<ol>'+sample.steps.map(s=>'<li>'+s.why+'</li>').join("")+'</ol>';
    }
    return '<div class="carry-help" id="g4next-help" tabindex="-1">'+body+
      (state.hint<4 ? button("more",state.hint===3 ? "べつの 見本" : "つぎの ヒント") : "")+'</div>';
  }

  function navigator(q,done,view) {
    if(q.model.kind==="chunks" && current()?.kind==="chunks" && (state.mode==="guide" || state.hint>=2)) {
      const full=state.share>=q.model.base/100/q.model.d;
      return '<div class="g4next-tools">'+button("share","一人に 一束ずつ 配る",'aria-disabled="'+shown(full)+'"')+
        button("undo-share","一人 一束ずつ もどす",'aria-disabled="'+shown(!state.share)+'"')+'</div>';
    }
    if(q.model.kind!=="box" && !(q.model.kind==="net" && (state.hint>=2 || state.folded || done))) return "";
    return '<div class="g4next-tools">'+(q.model.kind==="net" ?
      button("fold",["帯の 4枚を 折る","残りの 2枚を 折る","紙に もどす"][state.folded]) : "")+
      (q.model.kind==="box" || state.folded ? button("rotate","箱を 回す") : "")+
      (view ? button("restore","最初の 向き") : "")+"</div>";
  }

  function keypad() {
    return state.keys ? '<div class="g4next-keys" role="group" aria-label="数字ボタン">'+
      [1,2,3,4,5,6,7,8,9,0].map(i=>button("key-"+i,i)).join("")+
      (current()?.decimal ? button("key-dot","小数点") : "")+
      (current()?.fraction ? button("key-slash","/") + button("key-space","空白") : "")+button("erase","けす")+"</div>" : "";
  }

  function displayRange(step,value) {
    return (Number(value??step.range.initial??step.range.min??0)+(step.range.offset??0))+(step.range.unit??"");
  }

  const countedRanges=new Set(["amount","cut","change-move","bundle-fill","op-group","op-mul-dot",
    "op-share","fr-fill","fr-exchange","fr-carry","fr-borrow","bridge-rows","bridge-circle-count"]);

  function pickRange(step) {
    const {min=0,max,step:interval=1,label}=step.range;
    const value=state.answer;
    return '<label class="g4measure-slider">'+label+' <select id="g4next-range"><option value="" disabled'+(value===null?' selected':'')+'>えらぶ</option>'+
      Array.from({length:Math.floor((max-min)/interval)+1},(_,i)=>{
        const n=min+i*interval;
        return '<option value="'+n+'"'+(n===value?' selected':'')+'>'+displayRange(step,n)+'</option>';
      }).join("")+'</select></label>';
  }

  function form(step) {
    const guided=state.mode==="guide";
    if (["dec-fill","g4-plot","g4-connect","g4-interval"].includes(step.kind)) return guided ?
      button("trace",({ "dec-fill":"見本を ぬる", "g4-plot":"見本の 点を 打つ", "g4-connect":"右となりの 点と 結ぶ", "g4-interval":"2つの 曜日の 間を 見る" })[step.kind],"","primary") :
      '<form class="g4next-form"><button type="submit" class="primary" id="g4next-check">たしかめる</button></form>';
    if (guided && gapStep(step)) return button("trace",state.gapMarked ?
      active().model.large+" − "+active().model.base+" で 差を 見る" : "同じ 長さを 重ねる","","primary");
    if(guided && stage.positionNotebook)
      return '<p class="g4next-guide">上の □と、見ている 数の 位を そろえよう。</p>'+
        button("trace",state.positionExample ? "その 位に 商を たてる" : "左から 数を くらべる","","primary");
    if (guided && state.locateGraphInterval && step.kind==="g4-direction") {
      const explanation=["右の 点の 方が 高いよ。","右の 点の 方が 低いよ。","2つの 点は 同じ 高さだよ。"][step.answer];
      return '<p class="g4next-guide">'+explanation+'</p>'+button("trace",step.options[step.answer]+" と 読む","","primary");
    }
    if (guided && state.locateGraphInterval && step.kind==="g4-difference") {
      const gaps=step.answer/step.tick;
      return '<p class="g4next-guide">'+(gaps ? gaps+"目盛り分。1目盛りは "+step.tick+"こだよ。" : "高さが 同じだから 0こだよ。")+
        '</p>'+button("trace","差は "+step.answer+"こ","","primary");
    }
    if (guided && !step.range) {
      if (dropStep(step)) return button("trace",state.dropPicked ? "同じ 列へ おろす" : "おろす すうじを えらぶ","","primary");
      const value=step.options ? step.options[step.answer] : step.range ? displayRange(step,step.answer) : step.answer;
      if(firstRound()) return button("trace",["分けて 商を 書く","かけて 積を 書く","ひいて のこりを 書く"][state.move],"","primary");
      return '<p class="g4next-guide">見本の 手を、指か キーで なぞろう。</p>'+
        button("trace","見本を なぞる　"+value,'aria-label="見本を なぞる '+value+'"',"primary");
    }
    const slider=countedRanges.has(step.kind) ? pickRange(step) : step.range ? '<label class="g4measure-slider">'+(step.range.label || "位置を 動かす")+' <output id="g4next-range-value" '+
      (guided || state.hint>=2 || step.range.show ? "" : "hidden")+'>'+displayRange(step,state.answer)+'</output><input id="g4next-range" type="range" min="'+(step.range.min??0)+'" max="'+step.range.max+'" step="'+(step.range.step??1)+
      '" value="'+(state.answer??step.range.initial??step.range.min??0)+'" aria-valuetext="'+displayRange(step,state.answer)+'"></label>' : "";
    if(guided){
      const target=displayRange(step,step.answer);
      return '<p class="g4next-guide">見本の '+target+'まで 動かそう。</p>'+slider+
        button("trace","見本を なぞる　"+target,'aria-label="見本を なぞる '+target+'"',"primary");
    }
    if(stage.positionNotebook || step.kind==="verify-product" || step.kind==="verify-total")
      return '<form class="g4next-form" id="g4next-first-round-form">'+
        (step.options?"":keypad()+button("keys",state.keys?"数字ボタンを とじる":"数字ボタン",
          'aria-expanded="'+shown(state.keys)+'"'))+
        '<button type="submit" class="primary" id="g4next-check">たしかめる</button></form>';
    if(cellInput(step)) return '<form class="g4next-form" id="g4next-first-round-form">'+keypad()+
      button("keys",state.keys?"数字ボタンを とじる":"数字ボタン",'aria-expanded="'+shown(state.keys)+'"')+
      '<button type="submit" class="primary" id="g4next-check">たしかめる</button></form>';
    return '<form class="g4next-form">'+(slider || (step.options ?
      '<div class="g4next-choices" role="group" aria-label="答えの 選択肢">'+step.options.map((name,i)=>
        button("option-"+i,name,'aria-pressed="'+shown(state.answer===i)+'"')).join("")+"</div>" :
      '<label class="g4next-input">'+(dropStep(step) ? '合わせて できた 数' : '答え')+' <input id="g4next-value" type="text" inputmode="'+(step.fraction?"text":step.decimal?"decimal":"numeric")+'" autocomplete="off" maxlength="'+(step.exact?25:13)+'"></label>'+
      keypad()+button("keys",state.keys?"数字ボタンを とじる":"数字ボタン",'aria-expanded="'+shown(state.keys)+'"')))+
      '<button type="submit" class="primary" id="g4next-check">たしかめる</button></form>';
  }

  function summary() {
    const solved=state.results.filter(x=>x.first.kind==="independent").length;
    const supported=state.results.filter(x=>x.first.kind==="supported").length;
    const retry=state.results.filter(x=>x.retry?.kind==="independent").length;
    return '<h3 id="g4next-prompt" tabindex="-1">れんしゅう おしまい</h3>'+
      '<p>はじめに 自分で できた '+solved+'問 ／ 3問</p>'+
      '<p>支援を 使って できた '+supported+'問。べつの 問題で 自分で できた '+retry+'問。</p>'+
      button("restart","はじめから")+
      (stage===GradeFourDivision.twoDigitDrop ? "" : course.stages[index+1] ? '<a class="back-link" href="#'+id+'/'+(index+2)+'">次の ステップへ</a>' : "");
  }

  function dropControls(q,step) {
    const column=q.model.math.rounds[step.round].index;
    const showHint=state.mode==="guide" || state.hint>=2;
    return {
      source:(index,digit)=>button("drop-source-"+index,digit,
        'aria-label="左から '+(index+1)+'ばんめ、'+digit+'" aria-pressed="'+shown(index===column && state.dropPicked)+'"'+
        (showHint && index===column ? ' data-drop-guide' : ""), "g4next-drop-cell"),
      target:button("drop-target","□",'aria-label="同じ 列の わくに おろす"'+
        (showHint || state.dropPicked ? ' data-drop-guide' : ""), "g4next-drop-cell"),
    };
  }

  function roundDemo(q,completed) {
    const {n,d,math}=q.model;
    const placed=completed.length>0;
    const dots=count=>'<i aria-hidden="true"></i>'.repeat(count);
    const group=placed ? '<span>1人分 '+math.quotient+'こ '+dots(math.quotient)+'</span>' : '<span>まだ 分けていない '+n+'こ '+dots(n)+'</span>';
    return '<p>'+n+'こを '+d+'人に 同じ数ずつ 分ける。</p><div class="g4next-round-model">'+
      (placed ? group.repeat(d) : group)+'</div>';
  }

  function firstPlaceNotebook(q,step,done) {
    const {n,d,math}=q.model;
    const last=math.digits.length-1;
    const demo=state.mode==="guide";
    const answer=q.steps[0].answer;
    const compare=demo ? (state.positionExample || done ? answer : last) :
      (state.hint>=2 ? state.answer ?? last : undefined);
    const board=math.digits.map((_,i)=>{
      const place=last-i;
      if(done) return '<span>'+(place===answer?'<b aria-label="商を たてる 位">○</b>':"")+'</span>';
      if(demo) return '<span'+(state.positionExample && place===answer?' data-notebook-guide':'')+'>'+ (place===compare?"□":"")+'</span>';
      return '<span>'+button("option-"+place,"□",'aria-label="'+step.options[place]+'" aria-pressed="'+shown(state.answer===place)+'"')+'</span>';
    }).join("");
    const digits=math.digits.map((digit,i)=>'<span'+(compare!==undefined && i<=last-compare?' data-notebook-guide':'')+'>'+digit+'</span>').join("");
    return '<div class="g4next-position-notebook"><p data-read-question>'+n+' ÷ '+d+'</p>'+
      (!demo && !done ? '<p data-action-cue="tap">商を たてる 位の □を おそう。</p>' : "")+
      '<div class="g4next-notebook" aria-label="商を たてる 位"><span class="g4next-divisor">'+d+'</span>'+
      '<div><div class="g4next-paper-row g4next-quotient" style="--digits:'+math.digits.length+'">'+board+'</div>'+
      '<div class="g4next-paper-row dividend" style="--digits:'+math.digits.length+'">'+digits+'</div></div></div>'+
      (demo && !done ? '<p class="g4next-guide">'+positionComparison(q,compare)+'</p>' : "")+'</div>';
  }

  function questionModel(q,step,done){
    if(stage.positionNotebook) return firstPlaceNotebook(q,step,done);
    if(q.model.kind==="division-verify") {
      const label=step?.kind==="verify-product" ? "わる数とかけた 積" : "あまりを 足した 数";
      const field=step && !step.options && state.mode!=="guide" ?
        '<input id="g4next-value" class="g4next-round-entry" form="g4next-first-round-form" type="text" inputmode="numeric" '+
        'autocomplete="off" placeholder="□" maxlength="4" aria-label="'+label+'">' : "";
      return (field ? '<p data-action-cue="type">式の □に 書こう。</p>' : "")+
        model(q.model,{current:step,entry:field,solved:done});
    }
    const demo=state.mode==="guide";
    const completed=q.steps.slice(0,state.move);
    const column=q.model.math?.rounds[step?.round]?.index;
    const place=["一","十","百","千"][q.model.math?.digits.length-1-column];
    const cellNames={quotient:stage.quotientZero || divisorNotebook() ? "商の "+place+"の位" : "上の 商",multiply:"わった分の 積",subtract:"下の あまり",drop:place+"の位に おろす 数字"};
    const entryWidth=divisorNotebook() && step?.kind==="multiply" ? column+1 :
      divisorNotebook() && step?.kind==="subtract" ? String(q.model.d).length : 2;
    const entry=cellInput(step) && !demo ? '<input id="g4next-value" class="g4next-round-entry" form="g4next-first-round-form" type="text" inputmode="numeric" autocomplete="off" maxlength="'+entryWidth+'" placeholder="□" aria-describedby="g4next-round-action" aria-label="'+cellNames[step.kind]+'">' : "";
    const interactive=moveDigit(step);
    const message=state.dropPicked ? "えらんだ すうじを、同じ 列の □へ おろそう。" :
      "上の すうじを えらび、同じ 列の □を おそう。";
    const setup=setupActive() ? state.notebookSetup : undefined;
    const setupPanel=demo && notebook() && !state.move ?
      (setup===undefined ? button("notebook-start","筆算の 書き始めを 見る") :
        '<p class="g4next-guide">'+(setup ? setupLabels[setup-1]+"ところ。" : "筆算を、書く 順に 見よう。")+'</p>'+
        (setup ? button("notebook-back","一手 もどす") : "")+
        (setup<4 ? button("notebook-next",setupLabels[setup]) : button("notebook-close","見本の 計算へ"))) : "";
    const zeroDemo=demo && stage.quotientZero && step?.kind==="quotient" && step.answer===0;
    const zeroExample=zeroDemo ?
      '<details><summary>左はしを 空ける 見本</summary>'+
      '<table class="g4next-zero-table"><caption>124 ÷ 6 の 商</caption>'+
      '<thead><tr><th scope="col">百</th><th scope="col">十</th><th scope="col">一</th></tr></thead>'+
      '<tbody><tr><td aria-label="空欄">　</td><td>2</td><td>0</td></tr></tbody></table>'+
      '<p>左はしの 1に 6は 入らないので、百の位は 空けます。十の位から 商を 書き始め、最後の 0は 残します。</p></details>' : "";
    const round=q.model.math?.rounds[step?.round];
    const compareDemo=demo && divisorNotebook() && !stage.trialNotebook && step?.kind==="quotient";
    const placeBase=compareDemo ? 10**(String(q.model.d).length-1) : 1;
    const leadingPart=q.model.d-q.model.d%placeBase;
    const estimate=compareDemo ? Math.min(9,Math.floor(round.partial/leadingPart)) : null;
    const estimateDemo=compareDemo ?
      '<p class="g4next-guide" data-read-question>'+leadingPart+'を もとに、商を '+estimate+'と ためします。'+
      q.model.d+'×'+estimate+'＝'+q.model.d*estimate+'。'+
      (estimate>round.q ? 'いまの '+round.partial+'を こえるので、商を '+round.q+'に 下げます。' :
        'いまの '+round.partial+'を こえません。')+'</p>' : "";
    const factorDemo=demo && divisorNotebook() && step?.kind==="multiply" ?
      '<p class="g4next-guide" data-read-question>'+q.model.d+'を 位ごとに 分けると、'+productParts(q.model.d,round.q)+
        '。合わせて 積を 書きます。</p>' : "";
    const trialCard=step?.trial!==undefined && divisorNotebook() ?
      '<div class="g4next-trial-card"><p>ためしの 商　'+step.trial+'</p><p data-read-question>'+q.model.d+'×'+
        step.trial+'＝'+q.model.d*step.trial+'</p></div>' : "";
    const cellPrompt=divisorNotebook() && step?.kind==="quotient" ?
      "商の "+place+"の位の □に 書こう。" : "筆算の □に 書こう。";
    const placeDemo=compareDemo && stage.twoDigitDivisor ?
      '<p class="g4next-guide">左から 見て、最後の 数字まで 合わせると われます。商は '+place+'の位に 書きます。</p>' : "";
    return setupPanel+(zeroDemo ? '<p class="g4next-guide">商は 百の位から 書き始めたね。十の位が 0回でも、0を 書こう。</p>' : "")+(interactive ? '<p data-action-cue="tap">'+message+'</p>' : "")+
      (firstRound() && demo && setup===undefined ? roundDemo(q,completed) : entry ?
      '<p id="g4next-round-action" data-action-cue="type">'+cellPrompt+'</p>' : "")+
      model(q.model,{entry,paint:state.paint,drop:interactive ? dropControls(q,step) : undefined,
        notebook: notebook() ? {setup,hint:state.hint>=2,written:state.dropWritten} : undefined,
        fadeDrop:dropStep(step),view:state.view,support:setup===undefined && !firstRound() && !stage.quotientZero && !divisorNotebook() && (demo || !notebook() && state.hint>=2),folded:state.folded,
      guide:demo,gapMarked:demo && state.gapMarked,current:step,completed,share:state.share,
      guess:state.answer??(state.mode==="guide" && step?.range && step.kind!=="g4-plot" ? step.range.initial??step.range.min??0 : null),solved:done})+trialCard+placeDemo+estimateDemo+factorDemo+zeroExample;
  }

  function render(focus="") {
    const q=active();
    const step=current();
    const demo=state.mode==="guide";
    const done=q && !step;
    const boxed=notebook();
    host.classList.toggle("g4next-first-round",boxed);
    if(boxed) host.dataset.notebookPhase=step?.kind??"";
    else delete host.dataset.notebookPhase;
    let body=summary();
    if(q) {
      const completed=q.steps.slice(0,state.move);
      const selected=state.view??initial(q.model)??0;
      const nextIsRetry=state.mode==="work" && (state.wrong || state.used);
      const phase=step && phases.includes(step.kind) && !stage.solo && !setupActive() ?
        '<ol class="g4next-phases" aria-label="筆算の 手順">'+phaseLabels.slice(0,q.steps.some(item=>item.kind==="drop")?4:3).map((label,i)=>
          '<li '+(phases[i]===step.kind?'aria-current="step"':"")+'>'+label+'</li>').join("")+"</ol>" : "";
      const cue=!firstRound() && demo && !setupActive() && state.move===0 && GradeFourWorkedHints.course.has(id) && GradeFourWorkedHints.cueFor(q.model,step);
      const progress=demo ? "見本" : (state.results.length+1)+" / 3問"+(state.mode==="retry"?"　べつの 問題":"");
      body='<p class="carry-progress">'+progress+'</p>'+
        '<h3 id="g4next-prompt" tabindex="-1">'+(stepPrompt(step) || (demo ? "見本を なぞれたね。" : "できたね。"))+'</h3>'+
        (cue ? '<p class="g4next-guide">'+cue+'</p>' : "")+
        phase+'<div id="g4next-visual">'+questionModel(q,step,done)+'</div>'+
        navigator(q,done,selected!==initial(q.model))+
        (done ? '<p role="status" class="g4next-success">'+completed.at(-1).why+'</p>'+
          button("next",demo ? "自分で やってみる" : nextIsRetry ? "べつの 問題で たしかめる" :
            state.results.length===2 ? "きろくを 見る" : "次の 問題","","primary") :
          (gapStep(step) ? (demo ? "" : '<p role="status">今度は 差。左を そろえた 帯の、右に 余る 長さを 見よう。</p>') : state.applied ? '<p role="status" class="g4next-success">'+completed.at(-1).why+'</p>' : "")+
          (setupActive() ? "" : form(step))+
          (state.note && (!state.hint || ["blank","format","drop-source","drop-needs-source"].includes(state.note)) ? '<p role="status" class="carry-status">'+({blank:"答えを 入れてから、たしかめよう。",format:"答えを 数字で 入れよう。"}[state.note] || promptHint(step))+'</p>' : "")+
          (!demo && (!stage.solo || state.wrong) ?
            button("hint",state.hint ? "ヒントを とじる" : "ん？ ヒント",'aria-expanded="'+shown(state.hint)+'"')+hintBox(q,step) : ""));
    }
    host.innerHTML='<a class="back-link" href="'+SansuContents.hashFor(id)+'">もくじへ</a>'+
      '<h2 id="stage-title" tabindex="-1">'+stage.title+'</h2>'+body;
    if(q) host.dataset.reviewProblem = (demo ? "intro" : "item-"+(state.results.length+1)+
      (state.mode==="retry" ? "-retry" : ""))+"-part-"+(state.move+1);
    else delete host.dataset.reviewProblem;
    host.dataset.reviewState = !q ? "results" : demo ? "example" : done ? "correct" :
      state.hint ? "hint" : state.note && state.wrong ? "incorrect" : "question";
    if(stage===GradeFourDivision.twoDigitDrop) {
      const link=document.createElement("a");
      link.className=state.mode==="end" ? "primary" : "back-link";
      link.href="?lecture=divpen&practice=standard#division-column/3";
      link.textContent="3けたも ある 練習へ";
      host.append(link);
    }
    const value=host.querySelector("#g4next-value");
    if(value) value.value=state.answer??"";
    if (focus) (host.querySelector("#"+focus) || host.querySelector("#g4next-prompt")).focus({preventScroll:focus!=="g4next-help"});
  }

  function advance() {
    state.move++;
    state.answer=null;
    state.hint=0;
    state.note="";
    state.applied=true;
    delete state.phaseChoice;
    delete state.gapMarked;
    delete state.positionExample;
    delete state.trialFactor;
    delete state.dropPicked;
    delete state.dropWritten;
    delete state.notebookSetup;
    if(!current() && active()?.model.kind==="net") state.folded=2;
    save();
    render(!current() ? "g4next-next" : state.mode==="guide" ? "g4next-trace" : "g4next-prompt");
    narrate(current() ? spoken() : "できたね。");
  }

  function check() {
    const step=current();
    if(!step || state.mode==="guide") return;
    const digit=writeDrop(step);
    const value=step.kind==="dec-fill" ? paintCells().length : state.answer;
    const normalizedDigit=digit ? String(value??"").normalize("NFKC").trim() : "";
    const issue=digit ? (!normalizedDigit ? "blank" : normalizedDigit===String(step.digit) ? "" : "drop-digit") :
      response(step,value);
    if(!issue && digit) {
      state.dropWritten=true;
      state.answer=null;
      state.note="";
      state.hint=0;
      save();
      render("g4next-value");
      narrate(spoken());
      return;
    }
    if(!issue) {advance();return;}
    state.note=issue;
    if(!["blank","format","fraction-format"].includes(issue)) {
      state.wrong=true;
      if(stage.example) state.firstMiss ??= {kind:step.kind,prompt:step.prompt,input:step.options?.[state.answer] ?? state.answer};
    }
    save();
    const direct=["dec-fill","g4-plot","g4-connect","g4-interval"].includes(step.kind);
    render(step.options||direct?"g4next-check":step.range?"g4next-range":"g4next-value");
  }

  function setRange(value) {
    state.answer=value;
    state.note="";
    host.querySelector("#g4next-visual").innerHTML=questionModel(active(),current(),false);
    host.querySelector(".carry-status")?.remove();
    save();
  }

  const chartTarget = step => ["g4-plot","g4-connect","g4-interval"].includes(step?.kind) ? "data-"+step.kind : null;
  function focusChart(target,selector) {
    if (!target) return;
    host.querySelector(selector+'[tabindex="0"]')?.setAttribute("tabindex","-1");
    target.setAttribute("tabindex","0");
    target.focus({preventScroll:true});
  }

  function plotKeys(event) {
    const step=current();
    const attribute=chartTarget(step);
    if (!attribute) return;
    const selector="["+attribute+"]";
    const point=event.target.closest(selector);
    if (!point) return;
    if (event.key===" " || event.key==="Enter") {
      event.preventDefault();
      point.dispatchEvent(new MouseEvent("click",{bubbles:true}));
      return;
    }
    const arrows=step.kind==="g4-plot" ? ["ArrowDown","ArrowUp"] : ["ArrowLeft","ArrowRight"];
    const direction=arrows.indexOf(event.key);
    if (direction<0) return;
    event.preventDefault();
    const next=Number(point.getAttribute(attribute))+(direction===1?1:-1)*(step.range?.step??1);
    focusChart(host.querySelector('['+attribute+'="'+next+'"]'),selector);
  }

  function next() {
    if(state.mode==="guide") {fresh("work",[],state.keys);return;}
    const attempt={kind:state.used || state.wrong ? "supported" : "independent",level:state.used,wrong:state.wrong};
    if (state.firstMiss) attempt.firstMiss=state.firstMiss;
    if(state.mode==="work" && attempt.kind==="supported") {
      fresh("retry",state.results,state.keys,attempt);
      return;
    }
    const row=state.mode==="retry" ? {first:state.before,retry:attempt} : {first:attempt};
    const list=[...state.results,row];
    fresh(list.length===3?"end":"work",list,state.keys);
  }

  function click(event) {
    const attribute=chartTarget(current());
    const point=attribute && event.target.closest("["+attribute+"]");
    if(point) {
      const value=Number(point.getAttribute(attribute));
      setRange(attribute!=="data-g4-plot" && state.answer===value ? null : value);
      focusChart(host.querySelector('['+attribute+'="'+value+'"]'),"["+attribute+"]");
      return;
    }
    const target=event.target.closest("button[type=button][id^=g4next-]");
    if(!target || target.getAttribute("aria-disabled")==="true") return;
    const action=target.id.slice(7);
    let focus=target.id;
    const step=current();
    if (action.startsWith("drop-") && moveDigit(step)) {
      const column=active().model.math.rounds[step.round].index;
      if (action==="drop-target" && state.dropPicked) {advance();return;}
      if (action==="drop-source-"+column) {
        state.dropPicked=true;
        state.note="";
        focus="g4next-drop-target";
      } else if (action==="drop-target") {
        state.note="drop-needs-source";
      } else {
        delete state.dropPicked;
        state.note="drop-source";
        if (state.mode!=="guide") state.wrong=true;
      }
      save();
      render(focus);
      return;
    }
    if(action.startsWith("key-") || action==="erase") {
      const field=host.querySelector("#g4next-value");
      const pos=field.selectionEnd;
      const from=action==="erase" && field.selectionStart===pos ? Math.max(0,pos-1) : field.selectionStart;
      if(action==="erase" || field.value.length-(pos-from)<field.maxLength) field.setRangeText(action==="erase"?"":action==="key-dot"?".":action==="key-slash"?"/":action==="key-space"?" ":action.slice(-1),from,pos,"end");
      state.answer=field.value;
      state.note="";
      save();
      return;
    }
    if(action.startsWith("option-")) {
      state.answer=Number(action.slice("option-".length));
      state.note="";
    } else {
      switch(action) {
        case "notebook-start": state.notebookSetup=0;focus="g4next-notebook-next";break;
        case "notebook-next": state.notebookSetup++;focus=state.notebookSetup===4?"g4next-notebook-close":"g4next-notebook-next";break;
        case "notebook-back": state.notebookSetup--;focus=state.notebookSetup===0?"g4next-notebook-next":"g4next-notebook-back";break;
        case "notebook-close": delete state.notebookSetup;focus="g4next-trace";break;
        case "trace":
          if (gapStep(step) && state.mode==="guide" && !state.gapMarked) {
            state.gapMarked=true;
            save();
            render("g4next-trace");
            narrate(spoken());
            return;
          }
          if(stage.positionNotebook && !state.positionExample && step.answer<active().model.math.digits.length-1) {
            state.positionExample=true;
            break;
          }
          if (step.kind==="dec-fill") state.paint=Array.from({length:step.answer},(_,i)=>i);
          if (dropStep(step) && !state.dropPicked) {
            state.dropPicked=true;
            state.note="";
            break;
          }
          advance();return;
        case "next": next();focus="g4next-prompt";break;
        case "restart": fresh(stage.solo?"work":"guide",[],state.keys);focus="g4next-prompt";break;
        case "rotate": state.view=(state.view+1)%8;break;
        case "restore": state.view=initial(active().model)??0;focus="g4next-rotate";break;
        case "fold": state.folded=(state.folded+1)%3;break;
        case "share": state.share++;break;
        case "undo-share": state.share--;break;
        case "keys": state.keys=!state.keys;break;
        case "phase-0":
        case "phase-1":
        case "phase-2": state.phaseChoice=Number(action.slice(-1));break;
        case "hint": state.hint=state.hint?0:1;delete state.phaseChoice;focus=state.hint?"g4next-help":target.id;break;
        case "more": state.hint++;focus="g4next-help";break;
        default:return;
      }
    }
    state.used=Math.max(state.used,state.hint);
    save();
    render(focus);
    if (focus==="g4next-prompt") narrate(spoken());
  }

  function paintCells() {
    return state.paint ?? Array.from({length:state.answer ?? 0},(_,i)=>i);
  }

  function setPaint(cells) {
    state.paint=cells;
    state.answer=cells.length;
    state.note="";
    save();
  }

  function route(app,unit,requested,speech,focus,twoDigits=false) {
    id=unit;
    course=courses[unit];
    stage=twoDigits ? GradeFourDivision.twoDigitDrop : null;
    narrate=speech;
    app.innerHTML='<section class="lesson-panel g4next-lesson" aria-label="'+course.title+'"></section>';
    host=app.firstElementChild;
    const saved=read();
    if(requested===undefined) {
      host.innerHTML='<a class="back-link" href="#home">もくじへ</a><h2 id="stage-title" tabindex="-1">'+course.title+'</h2>'+
        '<ul class="group-menu">'+course.stages.map(({title},i)=>'<li><a href="#'+id+'/'+(i+1)+'">'+title+'</a> <small>'+
          (saved[i]?.results.length || 0)+" / 3問</small></li>").join("")+"</ul>"+
        '<details><summary>おさらい</summary><p><a href="#'+prerequisite[id][0]+'">'+prerequisite[id][1]+"</a></p></details>";
    } else {
      index=Math.max(0,Math.min(course.stages.length-1,requested));
      if(!twoDigits) stage=LessonRuns.order(course.stages[index]);
      if(saved[index]) state=saved[index];
      else fresh(stage.solo?"work":"guide");
      render();
      host.addEventListener("click",click);
      if(unit==="line-graph") host.addEventListener("keydown",plotKeys);
      if(unit==="decimal-place" && index<3) GradeFourPaint.attach(host,paintCells,setPaint);
      const edit=event=>{
        if(event.target.id==="g4next-range"){
          const display=displayRange(current(),event.target.value);
          const output=host.querySelector("#g4next-range-value");
          if(output) {
            event.target.setAttribute("aria-valuetext",display);
            output.textContent=display;
          }
          setRange(Number(event.target.value));
          return;
        }
        if(event.target.id!=="g4next-value" || event.isComposing)return;
        state.answer=event.target.value;
        state.note="";
        save();
      };
      host.addEventListener("input",edit);
      host.addEventListener("compositionend",edit);
      if(stage.extendedNotebook || divisorNotebook()) host.addEventListener("change",event=>{
        const step=current();
        if(event.target.id!=="g4next-trial-factor" || step?.kind!=="quotient") return;
        state.trialFactor=Number(event.target.value);
        save();
        host.querySelector(".g4next-trial-product [aria-live]").textContent=
          trialProductLine(active().model.d,step.partial,state.trialFactor);
      });
      host.addEventListener("submit",event=>{event.preventDefault();check();});
    }
    if(focus) host.querySelector("#stage-title").focus({preventScroll:true});
    return stage ? index : null;
  }

  return {route,spoken,courses};
})();
