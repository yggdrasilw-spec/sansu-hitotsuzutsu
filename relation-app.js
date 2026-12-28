
"use strict";

const RelationLesson = (() => {
  const {courses,recoveryQuestion,isRemainder,steps,equation,target,options,number,checkEquation} = RelationData;
  const {button,form,insert} = WrittenInput.create("rl-");
  let panel, unit, course, stage, index, state, say;

  const mode = () => state?.recovery?.mode;
  const partBoardStage = () => unit==="unknown-equation" && index===1;
  const solo = () => (stage.solo || Boolean(state.originalChecks)) && mode()!=="practice";
  const current = () => {
    const original = stage?.rows[state.results.length];
    if (!original || !state.recovery?.round) return original;
    const item=recoveryQuestion(stage,original,SansuPractice.variation(state.recovery),
      mode()==="practice" ? state.recovery.issue : "");
    return state.originalChecks && mode()!=="practice"?{...item,steps:["write","answer"]}:item;
  };
  const identify = p => isRemainder(p) ? "÷:"+p.n+":"+p.d : [p.op,p.blank,...p.values].join(":");
  const keyAt = offset => identify(recoveryQuestion(stage,stage.rows[state.results.length],offset));
  const seenQuestions = () => SansuPractice.lessonHistory(course.stages,read(),index,state,identify,recoveryQuestion);
  const nextRecovery = () => SansuPractice.advance(state.recovery,keyAt,seenQuestions());
  const phase = () => current() && steps(stage,current())[state.part];
  const storage = () => "sansu-hitotsuzutsu-"+unit+"-v1";
  const fresh = (results=[],keys=false) => ({
    results,keys,part:0,move:0,checks:[],level:0,open:false,value:"",error:"",missed:false,done:false,
  });
  function read() {
    try { return JSON.parse(LessonRuns.storage.getItem(storage())) || {}; } catch { return {}; }
  }
  function save() {
    try { LessonRuns.storage.setItem(storage(),JSON.stringify({...read(),[index]:state,resume:index})); } catch {}
  }

  function prompt(p,step) {
    return {
      group:"一組ずつ 作ろう。",
      share:"みんなに 1こずつ 配ろう。",
      judge:"この あまりで もう一組 作れますか。",
      quotient:p.share ? "一人分は 何こですか。" : "商（できた 組の数）は いくつですか。",
      remainder:p.kind==="all" || p.kind==="full" ? "あまりは 何まいですか。" : "あまりは 何こですか。",
      used:"できた 組に 入れた 数は、全部で 何こですか。",
      whole:"組に 入れた 数と あまりを 合わせると、何こですか。",
      context:p.kind==="full" ? p.d+"まい 入った ふくろは 何ふくろ できますか。" :
        "全部 入れるには、ふくろが いくつ 必要ですか。",
      role:"どの 数を □に しますか。",
      equation:"お話に 合う 式を えらぼう。",
      inverse:"□の 数を もとめるには、どの 計算を しますか。",
      write:"□を 使って、式を 書こう。",
      answer:"□に 入る 数を 書こう。",
    }[step];
  }
  function heading() {
    if (!current()) return "れんしゅう おしまい";
    if (state.done) return "できたね。";
    if (partBoardStage() && !solo()) {
      if (phase()==="role") return "□に する 数を、図で えらぼう。";
      if (phase()==="inverse") return "あと の 数から ひく 部分を、図で 押そう。";
    }
    return prompt(current(),phase());
  }
  function spoken() {
    const p = current();
    return p ? p.story+" "+heading() : stage ? heading() : course?.title;
  }
  const dots = n => '<span class="rl-dots" aria-hidden="true">'+'<i></i>'.repeat(n)+'</span>';
  const unitOf = (p,step) => {
    if (!isRemainder(p)) return p.units[p.blank];
    if (step==="quotient"&&!p.share) return "組";
    if (step==="context") return "つ";
    if (p.kind==="all" || p.kind==="full") return "まい";
    return "こ";
  };
  const remainderLine = (p,q,r) => p.n+" ÷ "+p.d+" ＝ "+q+" あまり "+r;
  const phaseAnswer = (p,step) => target(p,step)+unitOf(p,step);
  const checked = step => state.checks.some(check=>check.step===step);

  function grouping(p,step) {
    const isJudge = p.kind==="judge";
    const movable = (step==="group" || step==="share") && !state.done;
    const showPractice = mode()==="practice" && (checked("group") || checked("share"));
    if (p.kind!=="group" && !p.share && !isJudge && !movable && !showPractice) return "";
    if (isJudge || movable || showPractice || !solo() && state.move>0) {
      const groups = isJudge ? (step==="judge"?p.shownGroups:p.q) : state.move;
      const left = p.n-groups*p.d;
      const slotCount = p.share ? p.d : groups;
      const perSlot = p.share ? groups : p.d;
      const unit = ["all","full"].includes(p.kind) ? "まい" : "こ";
      const slots = Array.from({length:slotCount},(_,i) => '<li>'+(i+1)+(p.share?"人目":"組目")+" "+perSlot+unit+dots(perSlot)+'</li>').join("");
      const action = p.share ? "一人に 1こずつ 配る" : p.d+unit+"で 一組 作る";
      const fixed = isJudge && step!=="judge" && p.shownGroups!==p.q;
      return '<div class="rl-board" aria-label="分けた 図">'+
        (fixed?'<p>外の 玉から、もう一組 できました。</p>':"")+
        (slots?'<ul class="rl-slots">'+slots+'</ul>':"")+
        '<p data-read-question>まだ 入れていない 数　'+left+unit+'</p>'+dots(left)+
        (movable?'<div class="written-tools">'+button("move",action,left<p.d?" disabled":"","primary")+
          button("undo","一手 もどす",groups?"":" disabled")+
          button("board-check",p.share?"配り終えた":"組が できた",' data-action="check"')+'</div>':"")+'</div>';
    }
    return "";
  }

  function divisionLine(p,step) {
    if (state.done) return '<p class="written-equation">'+remainderLine(p,p.q,p.r)+'</p>'+
      (step==="whole"?'<p>'+p.d+" × "+p.q+" ＋ "+p.r+" ＝ "+p.n+'</p>':"")+
      (step==="context"?'<p>'+phaseAnswer(p,step)+"。"+contextReason(p)+'</p>':"");
    if (["group","share","judge"].includes(step)) return "";
    const q = checked("quotient") ? p.q : "□";
    const r = checked("remainder") ? p.r : "□";
    if (step==="used") return '<p class="written-equation">'+p.d+" × "+p.q+' ＝ □</p>';
    if (step==="whole") return '<p class="written-equation">'+p.d*p.q+" ＋ "+p.r+' ＝ □</p>';
    return '<p class="written-equation">'+remainderLine(p,q,r)+'</p>';
  }

  function contextReason(p) {
    if (!p.r) return "ちょうど 入り、あまりは ありません。";
    return p.kind==="full" ? "あまりの "+p.r+"まいでは、いっぱいの ふくろは 作れません。" :
      "あまりの "+p.r+"まいにも、ふくろが 1つ 要ります。";
  }

  function relationDiagram(p,step) {
    if (solo()) return "";
    const chosen = checked("role");
    const items = p.roles.map((role,i)=>{
      const value = i===p.blank ? (chosen || step==="write" ? "□" : "？") : p.values[i]+p.units[i];
      return '<div class="rl-segment"'+(chosen&&i===p.blank?' data-unknown':"")+'><span>'+role+
        '</span><strong>'+value+'</strong></div>';
    });
    return '<div class="rl-relation" aria-label="量の 関係図"><div>'+items[2]+'</div>'+
      '<div class="rl-parts">'+items[0]+'<span aria-hidden="true">'+p.op+'</span>'+items[1]+'</div></div>';
  }

  function partTape(p,{pick="",known=false,removed=false}={}) {
    const cell=role=>{
      const selectable=pick==="role" || pick==="inverse" && role!==2;
      const value=known ? role===p.blank?"□":p.values[role]+p.units[role] : "";
      const label='<span>'+p.roles[role]+'</span>'+(value?'<strong>'+value+'</strong>':"");
      const marks=known&&role===p.blank?' data-unknown':removed&&role<2?' data-removed':"";
      return selectable?button("tape-"+role,label,' data-part-role="'+role+'"'+marks,"rl-segment"):
        '<div class="rl-segment"'+marks+'>'+label+'</div>';
    };
    const cue=pick==="role"||pick==="inverse"?' data-action-cue="tap"':"";
    return '<div class="rl-tape" role="group" aria-label="はじめ・ふえた分・あとの 帯の図"'+cue+'>'+
      cell(2)+'<div class="rl-tape-parts">'+cell(0)+cell(1)+'</div></div>';
  }

  function attachPartExample(p) {
    if (!partBoardStage() || solo() || mode() || state.results.length || phase()!=="role") return;
    const sample={...p,values:[5,4,9],blank:1};
    const anchor=panel.querySelector(".rl-story");
    SansuG3Examples.attach(anchor,[
      [partTape(sample),"別の例。紙が はじめに 5まい、あとで 9まい。ふえた分が いくつかを 考えます。"],
      [partTape(sample,{known:true}),"図の「ふえた分」を 押すと、そこに □が 入ります。お話の 式は 5 ＋ □ ＝ 9。"],
      [partTape(sample,{known:true,removed:true}),"あと 9まいから、わかっている はじめの 5まいを ひきます。□ ＝ 9 − 5。"],
    ],()=>{
      state.level=Math.max(1,state.level);
      save();
    });
  }

  function equationLine(p,step) {
    if (state.done) return '<p class="written-equation">'+equation(p,true)+'</p>';
    return ["inverse","answer"].includes(step) ? '<p class="written-equation">'+equation(p)+'</p>' : "";
  }

  function hints(p,step) {
    if (!state.open || state.done || solo()) return "";
    const first = {
      group:"まだ 入れていない 数と、一組分の 数を 見くらべよう。",
      share:"まだ 配っていない 玉で、全員に 1こずつ 配れるかな。",
      judge:"できた 組ではなく、わくの 外に ある 玉を 見よう。",
      quotient:p.share?"一人が もらう 数に 目を 向けよう。":"一組の 大きさと、組が いくつ あるかを 分けて 見よう。",
      remainder:"組に 入らず、外に 残る 数を 見よう。",
      used:"かけ算の 一つ分と いくつ分を 見よう。",
      whole:"組の 中と、外に ある 数を 見よう。",
      context:"問題の さいごの 一文で、どんな ふくろを 数えるか 見よう。",
      role:partBoardStage()?"さいごの 文の「もとめます」の 前を 読んで、同じ 名前を 図で 押そう。":"「もとめます」の 前に ある ことばを 読もう。",
      equation:"□を 置く 場所を、図の 量と くらべよう。",
      inverse:partBoardStage()?"図の 下の 二つを 見よう。□と、数が わかっている 部分が あるよ。":"□を 入れた 式を 見て、わかっている 数が どこに あるか 考えよう。",
      write:"お話で わかっている 二つの 数を 見つけよう。",
      answer:"式の □と、聞かれた 量の 名前を くらべよう。",
    }[step];
    const second = isRemainder(p) ? (
      step==="context" ? "あまりも 入れる 場面なら、いっぱいに なった ふくろと、あまりを 入れる ふくろを 分けて 考える。" :
      ["used","whole"].includes(step) ? "一組の 数 × 組の 数で、組に 入った 数が わかる。そこへ あまりを 足すと 全部に もどる。" :
      p.share ? "全員に 1こずつ 配ると、一人分が 1こずつ ふえる。全員分に 足りない 玉が あまりになる。" :
      "一組分を 取るたびに、外の 玉が へる。外の 玉が 一組分より 少なくなったら、そこで 止める。"
    ) : p.op==="+" ? "図の 下は はじめと ふえた分、上は その 二つを 合わせた 数。式では 左の 二つと 右の 一つに あたる。" :
      "一組分を 組の数だけ 合わせると 全部に なる。かけ算の 左に 一組分、その 次に 組の数を 書く。";
    const third = isRemainder(p) ? (
      step==="context" ? "まず いっぱいの ふくろを 数える。あまりの 分を 足すかは、さいごに 考える。" :
      ["used","whole"].includes(step) ? "「一組分 × 組の数 ＋ あまり」の かっこが ない 式では、かけ算を 先に する。" :
      "「全部 ÷ わる 数 ＝ 商 あまり □」。式の さいごの 欄には、組の 外の 数を 書く。"
    ) : ["inverse","answer"].includes(step) ? (
      p.blank===2 ? "□は 式の 右。図の 下の 二つの 数から 上の 数を 作る。" :
      "□は 式の 左。図の 上の 数から、わかっている 下の 数を 使って もどす。"
    ) : "図の 上の 量は、式の「＝」の 右に 書く。下の 二つは 左に 書く。";
    const model = isRemainder(p) ? (
      step==="context" ? "別の例。折り紙 19まいを 6まいずつ 入れると、いっぱいの ふくろは 3つ。あまりの 1まいも 入れるなら 4つ。" :
      p.share ? "別の例。10こを 3人に 同じ数ずつ 配ると、一人 3こ、あまり 1こ。3 × 3 ＋ 1 ＝ 10。" :
      "別の例。20こを 6こずつ 組に すると 3組と 2こ。2こでは もう一組 作れない。6 × 3 ＋ 2 ＝ 20。"
    ) : p.op==="+" ? "別の例。はじめに 9まい、ふえた分が □、あとで 14まいなら 9 ＋ □ ＝ 14。14 ひく 9で、□は 5。" :
      "別の例。一組 2こ、組の数が □、全部で 12こなら 2 × □ ＝ 12。12 わる 2で、□は 6。";
    return '<div class="written-help" id="rl-help" tabindex="-1"><p>'+[first,second,third,model][state.level-1]+'</p>'+
      (state.level<4?button("more","つぎの ヒント"):"")+'</div>';
  }

  function task(p,step) {
    const remainder = isRemainder(p);
    const board = remainder ? grouping(p,step)+divisionLine(p,step) :
      (partBoardStage() && !solo()?partTape(p,{pick:state.done?"":step,known:step!=="role",removed:step==="answer"}):
        relationDiagram(p,step))+equationLine(p,step);
    const partAction=partBoardStage() && !solo() && (step==="role" || step==="inverse");
    const choices = options(p,step);
    const hasBoard = step==="group" || step==="share";
    const input = state.done || hasBoard || partAction || mode()==="offer" ? "" : choices ?
      '<div class="written-tools rl-choices">'+choices.map(([value,label],i)=>
        button("choice-"+i,label,' data-action="check" data-choice="'+value+'"')).join("")+'</div>' :
      form({...state,wrong:state.error},{expression:step==="write",symbols:["＋","×","＝","□"],
        label:step==="write"?"□を 使った 式":step==="answer"?"□の 数":
        {"quotient":p.share?"一人分":"商（組の数）",remainder:"あまり",used:"組に 入れた 数",whole:"もとの 全部",context:"ふくろの 数"}[step]});
    const goal = ["all","full"].includes(p.kind) && step!=="context" ? '<p class="rl-instruction">'+prompt(p,"context")+'</p>' : "";
    const calculation=partBoardStage() && !solo() && !state.done && step==="answer" ?
      '<p class="written-equation">□ ＝ '+p.values[2]+' − '+p.values[1-p.blank]+'</p>':"";
    return '<p class="rl-story">'+p.story+'</p>'+goal+board+calculation+input;
  }
  function finishSummary() {
    const independent = state.results.filter(result=>!result.firstIssue && result.checks.every(check=>!check.support && check.firstTry)).length;
    const assisted = state.results.filter(result=>!result.firstIssue && result.checks.some(check=>check.support)).length;
    const retried = state.results.length-independent-assisted-state.results.filter(result=>result.firstIssue).length;
    return '<p>はじめの 一回で 自分で できた 問題　'+independent+' / '+stage.rows.length+'問</p>'+
      (assisted ? '<p>ヒントを 使った 問題　'+assisted+'問</p>' : "")+
      (retried ? '<p>ヒントなしで やり直して できた 問題　'+retried+'問</p>' : "")+SansuPractice.summary(state.results);
  }

  function render(focus) {
    const p = current();
    const recovery = mode();
    const review = recovery==="retry" && state.recovery.repeated;
    const reviewNext = recovery==="practice" && state.done && nextRecovery().repeated;
    panel.innerHTML = '<a class="back-link" href="#grade/3/'+unit+'">もくじへ</a> <a class="back-link" href="#'+unit+'">単元の 入口</a>'+
      '<h2 id="stage-title" tabindex="-1">'+(recovery==="practice"?"ヒントつきの れんしゅう":stage.title)+'</h2>'+
      (p?'<p class="written-progress">'+(state.results.length+1)+' / '+stage.rows.length+' 問'+
        (recovery==="retry" ? review?"　もう一度、自分で":"　あたらしい 問題を 自分で" : "")+'</p>':"")+
      '<h3 id="rl-prompt" tabindex="-1">'+heading()+'</h3>'+
      (p?task(p,phase())+(recovery==="offer"?SansuPractice.showAttempt(state.recovery.attempt):"")+
        '<p class="result-slot" id="rl-status" role="status">'+state.error+'</p>'+
        '<div class="written-tools">'+(recovery==="offer"?button("practice","れんしゅうする","","primary"):
          state.done?(partBoardStage() && !recovery?button("transfer","別の 問題を 自分で","","primary"):"")+button("next",reviewNext?"もう一度、自分で":recovery==="practice"?"あたらしい 問題へ":"つぎへ","",partBoardStage()&&!recovery?"quiet-button":"primary"):solo()?"":button("hint","ヒント",
          ' aria-expanded="'+state.open+'"'+(state.open?' aria-controls="rl-help"':"")))+
          (review || reviewNext ? '<a class="back-link" href="#'+course.prerequisite[0]+'">'+course.prerequisite[1]+'</a>' : "")+
          '</div>'+hints(p,phase()):
        finishSummary()+'<div class="written-tools">'+(course.stages[index+1]?
          '<a class="primary" href="#'+unit+'/'+(index+2)+'">つぎの ステップ</a>':"")+button("restart","もう一度")+'</div>');
    if (p) attachPartExample(p);
    const field = panel.querySelector("#rl-value");
    if (field) field.setSelectionRange(field.value.length,field.value.length);
    if (focus) (panel.querySelector("#"+focus+":not(:disabled)") || panel.querySelector("#rl-prompt")).focus();
  }

  function update(focus) { save(); render(focus); }
  const practiceFocus = {
    quotient:"できた 組の 数と、一組分の 数を 見分けよう。",
    remainder:"組に 入らず、のこった 数を 見よう。",
    used:"一組分と 組の 数で、組に 入った 数を たしかめよう。",
    whole:"組に 入った 数と、のこった 数を 合わせよう。",
    context:"いっぱいの ふくろだけか、あまりも 入れるかを 見よう。",
    role:"何を もとめる 問題か、さいごの 文を 見よう。",
    write:"聞かれた 量に □を 置いて、わかっている 数との 関係を 見よう。",
    answer:"□は どの 量か、式に もどって 見よう。",
  };
  function fail(focus,message,format=false,attempt=state.value) {
    const step = phase();
    const offer = solo() && !format;
    const shareCue = current().share ? {
      quotient:"一人が もらう 数と、配る 人の 数を 分けて 見よう。",
      remainder:"全員に 同じ 数ずつ 配った あとに、のこる 数を 見よう。",
    }[step] : "";
    if (offer) {
      SansuPractice.miss(state,step);
      if (!Object.hasOwn(state.recovery,"firstAttempt")) state.recovery.firstAttempt=state.recovery.attempt ?? attempt;
      state.recovery.attempt=attempt;
    }
    state.error = message || (offer ? shareCue || practiceFocus[step] :
      "もう一度、考えて みよう。");
    if (!format) state.missed = true;
    update(offer?"rl-practice":focus);
    say(state.error);
  }

  function advanceRecovery() {
    const recovery = nextRecovery();
    state = {...fresh(state.results,state.keys),seen:state.seen,originalChecks:state.originalChecks,recovery};
    if (recovery.mode==="practice") Object.assign(state,{open:true,level:1});
    update("rl-prompt");
    say(spoken());
  }
  function accept() {
    state.checks.push({step:phase(),support:state.level,firstTry:!state.missed});
    state.done = state.part===steps(stage,current()).length-1;
    if (!state.done) state.part++;
    Object.assign(state,{level:0,open:false,value:"",error:"",missed:false});
    update(state.done?"rl-next":"rl-prompt");
    say(spoken());
  }

  function click(event) {
    const b = event.target.closest("button[id^=rl-]");
    if (!b || b.type==="submit") return;
    const id = b.id.slice(3);
    const p = current(), step = phase();
    if (b.dataset.key!==undefined || id==="erase") return insert(panel,state,b.dataset.key??"",save);
    if (b.dataset.partRole!==undefined) {
      const role=Number(b.dataset.partRole);
      if (step==="role") return role===p.blank?accept():
        fail(b.id,"さいごの 文を 読んで、もとめる 数を 図で えらび直そう。",false,b.textContent.trim());
      return role===1-p.blank?accept():
        fail(b.id,"□を 見つけるために、数が わかっている 部分を ひこう。",false,b.textContent.trim());
    }
    if (b.dataset.choice!==undefined) return b.dataset.choice===target(p,step) ? accept() :
      fail(b.id,undefined,false,b.textContent.trim());
    if (id==="transfer") {
      const recovery=SansuPractice.advance({mode:"practice",round:1,practice:0},keyAt,seenQuestions());
      state={...fresh(state.results,state.keys),seen:state.seen,originalChecks:state.checks,recovery};
      update("rl-prompt");
      say(spoken());
      return;
    }
    if (id==="practice" || id==="next" && mode()==="practice") return advanceRecovery();
    if (id==="next" || id==="restart") {
      const seen = id==="restart" ? seenQuestions() : state.seen;
      const evidence=state.originalChecks?{checks:state.originalChecks,confirmationChecks:state.checks}:{checks:state.checks};
      state = {...fresh(id==="next"?[...state.results,{...evidence,...SansuPractice.outcome(state.recovery)}]:[],state.keys),seen};
      update("rl-prompt");
      say(spoken());
    } else if (id==="board-check") {
      if (state.move===p.q) accept();
      else fail(b.id,p.share ? "まだ 全員に 1こずつ 配れるよ。" : "残った 玉で もう一組 作れるよ。");
    } else if (id==="move" || id==="undo") {
      state.move += id==="move"?1:-1;
      state.error = "";
      update(id==="move"&&state.move===p.q ? "rl-board-check" : state.move===0 ? "rl-move" : b.id);
    } else if (id==="keys") {
      state.keys = !state.keys;
      update("rl-keys");
    } else if (id==="hint" || id==="more") {
      if (id==="hint") state.open = !state.open;
      state.level = id==="more" ? state.level+1 : Math.max(1,state.level);
      update(state.open?"rl-help":"rl-hint");
    }
  }

  function route(host,id,requested,speak,focus) {
    unit = id;
    course = courses[id];
    index = requested;
    stage = course.stages[index];
    say = speak;
    const saved = read();
    host.innerHTML = '<section class="lesson-panel written-lesson rl-lesson" aria-label="'+course.title+'"></section>';
    panel = host.firstElementChild;
    if (!stage) {
      panel.innerHTML = '<a class="back-link" href="#grade/3/'+id+'">もくじへ</a><h2 id="stage-title" tabindex="-1">'+course.title+'</h2>'+
        '<ul class="group-menu">'+course.stages.map(({title,rows},i)=>'<li><a href="#'+id+'/'+(i+1)+'">'+title+
          '</a> <small>'+(saved[i]?.results?.length||0)+' / '+rows.length+' 問</small></li>').join("")+'</ul>'+
        '<p><a href="#'+course.prerequisite[0]+'">'+course.prerequisite[1]+'</a></p>';
      if (focus) panel.querySelector("#stage-title").focus();
      return null;
    }
    state = saved[index] || fresh();
    const restored = SansuPractice.restore(state.recovery,keyAt,seenQuestions());
    if (restored!==state.recovery) {
      state.recovery=restored;
      save();
    } else if (!saved[index]) save();
    panel.addEventListener("click",click);
    const edit = event => {
      if (event.target.id!=="rl-value" || event.isComposing) return;
      state.value = event.target.value;
      event.target.removeAttribute("aria-invalid");
      save();
    };
    panel.addEventListener("input",edit);
    panel.addEventListener("compositionend",edit);
    panel.addEventListener("submit",event=>{
      event.preventDefault();
      if (event.target.id!=="rl-form" || state.done || mode()==="offer") return;
      const p = current(), step = phase();
      if (step==="write") {
        const issue = checkEquation(p,state.value);
        if (issue==="format") return fail("rl-value","□を 一つ 使い、＝で 左と 右を つなごう。",true);
        if (issue) return fail("rl-value");
        return accept();
      }
      const value = number(state.value,unitOf(p,step));
      if (value===null) fail("rl-value","数を 書こう。全角でも 書けるよ。",true);
      else if (value===target(p,step)) accept();
      else fail("rl-value");
    });
    render(focus?"stage-title":"");
    if (focus) say(spoken());
    return index;
  }
  return {route,spoken};
})();
