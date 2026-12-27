"use strict";

const GradeFourLesson = (() => {
  const {courses,issue,workedExample} = GradeFourData;
  const {render:diagram,describe,tilePositions,aid} = GradeFourModel;
  let panel, id, course, stage, index, state, speak;

  const key = () => "sansu-hitotsuzutsu-"+id+"-v1";
  function load() {
    try { return JSON.parse(LessonRuns.storage.getItem(key())) || {}; } catch { return {}; }
  }
  function save() {
    try { LessonRuns.storage.setItem(key(),JSON.stringify({...load(),resume:index,[index]:state})); } catch {}
  }

  const fresh = (results=[],keys=false,retry=0,intro=false) => ({
    results,keys,retry,intro,attempts:[],answer:null,hint:0,level:0,wrong:false,tool:false,marked:[],done:false,note:""
  });
  const question = () => state.intro ? stage.intro : (state.retry ? stage.retries[state.retry-1] : stage.questions)[state.results.length];
  const guidePrompt = q => q.picture.kind==="tiles" ? q.prompt :
    "2本の 線が 交わる ところに、直角カードを あてよう。";
  const spoken = () => stage ? (state.intro ? guidePrompt(question()) : question()?.prompt || "れんしゅう おしまい。") : course?.title;
  const btn = (action,text,attrs="",kind="quiet-button") =>
    '<button type="button" id="g4-'+action+'" class="'+kind+'" '+attrs+'>'+text+'</button>';
  const gridAnswer = q => q.picture?.kind==="tiles" || q.picture?.grid;
  const helpNotes = {
    pick:"一つ えらんでから、たしかめよう。",
    blank:"数を 入れてから、たしかめよう。",
    format:"数字で 入れよう。たんいは 入力らんの となりに あります。",
    wrong:"もう一度、図や 数を たしかめよう。",
  };

  function support(q) {
    if (state.hint===1) return "<p>"+q.clue+"</p>";
    if (state.hint===2) {
      const p=q.picture;
      if (p?.kind==="convert") {
        const length = p.family==="field" ? 10 : Math.sqrt(p.factor);
        return "<p>1 "+p.from+"の 正方形を 小さい 正方形で うめます。"+
          "横に "+length+"こ、たてにも "+length+"列。両方を かけると、小さい 正方形の 数が わかります。</p>";
      }
      if (p?.kind==="draw") return "<p>線の 向きを、横に いくつ、たてに いくつで 見よう。"+
        (p.parallel ? "Pから 同じ 進み方を する 点を さがそう。" : "直角に するには、進む 向きを 4分の1回転 させよう。")+"</p>";
      if (gridAnswer(q)) return "<p>ぬった マスだけを 数えよう。「次の マスに 印」で 一つずつ 移れます。</p>";
      if (aid(q)) return "<p>図の すぐ 下の ボタンを おすと、図で たしかめられます。</p>";
      if (p?.kind==="composite") return "<p>分ける 線を へこんだ 角から 辺まで のばすと、どんな 形が できますか？</p>";
      if (p?.kind==="quad") return "<p>4つの 辺を 一周しよう。辺に 同じ 印が ついている とき、その 辺の 長さは 同じです。</p>";
      return "<p>1 cmの 正方形、1 mの 正方形、1 kmの 正方形を 一つ分に した とき、どれで 数えると よさそう？</p>";
    }
    if (state.hint===3) {
      const p=q.picture;
      const cue = p?.kind==="convert" ? "べつの 例で、1 m²は 100×100 cm²。たてと 横の 分を 両方 かけるよ。" :
        p?.kind==="draw" ? "べつの 例で、右に 2、上に 1の 線と 平行なら 同じ 動き。垂直なら 左に 1、上に 2の 動き。" :
        p?.kind==="composite" ? "べつの 例で、2×3 と 4×1 の 長方形に 分けたら、2×3＋4×1 の 形で 式を 書けるよ。" :
        p?.kind==="rectangle" && p.unknown ? "べつの 例で、面積が 24 cm²、たてが 4 cm なら、24÷4 で 横を 出せるよ。" :
        p?.kind==="rectangle" || p?.kind==="tiles" || p?.kind==="half" ? "べつの 例で、1列に 4マスが 3列 ある とき、4×3で 全体の マスを 数えられるよ。" :
        p?.kind==="quad" ? "べつの 例で、ABと CDが 平行 なら、まず 1組。つぎに BCと DAを しらべるよ。" :
        p?.kind==="lines" ? "べつの 例で、たての 線と 横の 線が 交わると、直角が できるよ。" :
        "べつの 例で、運動場なら 1 mずつ たてと 横に 区切った 正方形を 一つ分に できるよ。";
      const sample=workedExample(stage,q);
      if (sample.picture && JSON.stringify(sample.picture)!==JSON.stringify(p))
        return '<div class="g4-worked-step"><p><strong>べつの 図で 一手を 見る</strong></p><p>'+sample.prompt+'</p>'+
          diagram(sample,{tool:true,choice:null})+'<p>'+sample.clue+'</p></div>';
      return "<p>"+cue+"</p>";
    }
    const sample=workedExample(stage,q);
    return '<p><strong>べつの 問題の 見本</strong></p><p>'+sample.prompt+'</p>'+
      diagram(sample,{tool:true,choice:sample.options ? sample.answer : null})+"<p>"+sample.reason+"</p>";
  }

  function model(q) {
    const available = aid(q);
    const positions = q.picture ? tilePositions(q.picture) : [];
    const supportTools = !state.done && (!stage.solo || state.hint>=2);
    return '<div class="g4-model">'+diagram(q,{...state,choice:q.options ? state.answer : null})+
      (describe(q) ? '<p class="visually-hidden" data-read-question>'+describe(q)+'</p>' : "")+
      (supportTools && available ? btn("tool",available,'aria-pressed="'+state.tool+'"') : "")+
      (supportTools && positions.length ? '<div class="g4-tools">'+
        btn("mark","次の マスに 印",'aria-disabled="'+(state.marked.length===positions.length)+'"')+
        btn("undo","印を 一つ もどす",'aria-disabled="'+(!state.marked.length)+'"')+
        '<p role="status">印を つけた マス '+state.marked.length+'こ</p></div>' : "")+"</div>";
  }

  function form(q) {
    const options = q.options ? '<div class="g4-choices" role="group" aria-label="答えの えらび方">'+q.options.map((option,i)=>
      btn("option-"+i,option,'aria-pressed="'+(state.answer===i)+'"')).join("")+"</div>" :
      '<label class="g4-input"><span>答え</span><input id="g4-value" inputmode="numeric" autocomplete="off" maxlength="16"><span>'+
        q.unit+'</span></label>'+
      (state.keys ? '<div class="g4-keys" aria-label="数字ボタン">'+[1,2,3,4,5,6,7,8,9,0].map(d=>btn("key-"+d,d)).join("")+
        btn("erase","けす")+"</div>" : "")+
      btn("keys",state.keys ? "数字ボタンを とじる" : "数字ボタン", 'aria-expanded="'+state.keys+'"');
    return '<form class="g4-form">'+options+'<button type="submit" id="g4-check" class="primary">たしかめる</button></form>';
  }

  function results() {
    const independent=state.results.filter(row=>row.original==="independent").length;
    const support=state.results.filter(row=>[row.original,...row.retries].includes("supported")).length;
    const retry=state.results.filter(row=>row.retries.includes("independent")).length;
    const unfinished=state.results.filter(row=>row.retries.length && !row.retries.includes("independent")).length;
    return '<h3 id="g4-prompt" tabindex="-1">れんしゅう おしまい</h3>'+
      '<p>はじめに 自分で できた '+independent+'問／'+stage.questions.length+'問</p>'+
      '<p>やり直して できた '+support+'問。べつの 問題で 自分で できた '+retry+'問。</p>'+
      (unfinished ? '<p>自分で できるか、また たしかめたい 問題 '+unfinished+'問。</p>' : "")+
      btn("restart","はじめから")+
      (course.stages[index+1] ? '<a class="back-link" href="#'+id+'/'+(index+2)+'">次の ステップへ</a>' : "");
  }

  function guide(q) {
    const tiles=tilePositions(q.picture).length;
    const ready=tiles ? state.marked.length===tiles : state.tool;
    return '<p class="carry-progress">見本</p><h3 id="g4-prompt" tabindex="-1">'+
      guidePrompt(q)+'</h3>'+
      model(q)+(ready ? '<p class="g4-success" role="status">'+q.reason+'</p>' : "")+
      btn("guide-next","べつの 問題を 自分で やってみる",'aria-disabled="'+!ready+'"',"primary");
  }

  function render(focus="") {
    const q=question();
    const progress=(state.results.length+1)+" / "+stage.questions.length+"問";
    const body=state.intro ? guide(q) : q ? '<p class="carry-progress">'+progress+(state.retry ? "　べつの 問題で たしかめ" : "")+'</p>'+
      '<h3 id="g4-prompt" tabindex="-1">'+q.prompt+'</h3>'+
      model(q)+
      (state.done ? '<p role="status" class="g4-success">'+q.reason+'</p>'+
        btn("next",nextAction()=== "retry" ? "べつの 問題を 自分で" :
          state.results.length+1===stage.questions.length ? "きろくを 見る" : "次の 問題","", "primary") :
        form(q)+
        (state.note ? '<p id="g4-note" class="carry-status" role="status">'+helpNotes[state.note]+'</p>' : "")+
        (!stage.solo || state.wrong ? btn("hint",state.hint ? "ヒントを とじる" : "ヒント",
          'aria-expanded="'+!!state.hint+'" aria-controls="g4-help"') : "")+
        '<div id="g4-help" class="carry-help" tabindex="-1" '+(state.hint ? "" : "hidden")+'>'+
          (state.hint ? support(q)+(state.hint<4 ? btn("hint-more",state.hint===3 ? "べつの 見本" : "次の ヒント") : "") : "")+"</div>") :
      results();
    panel.innerHTML='<a class="back-link" href="#home">もくじへ</a><h2 id="stage-title" tabindex="-1">'+stage.title+"</h2>"+body;
    panel.querySelector("a[href='#home']").href=SansuContents.hashFor(id);
    const field=panel.querySelector("#g4-value");
    if (field) field.value=state.answer ?? "";
    if (focus) panel.querySelector("#"+focus)?.focus({preventScroll:focus!=="g4-help"});
  }

  function nextAction() {
    return (state.wrong || state.level>0) && state.retry<stage.retries.length ? "retry" : "next";
  }

  function next() {
    const current={kind:state.wrong || state.level>0 ? "supported" : "independent",level:state.level,wrong:state.wrong};
    const attempts=[...state.attempts,current];
    if (nextAction()==="retry") {
      const replacement=fresh(state.results,state.keys,state.retry+1);
      state={...replacement,attempts};
    } else {
      const row={original:attempts[0].kind,retries:attempts.slice(1).map(attempt=>attempt.kind),attempts};
      state=fresh([...state.results,row],state.keys);
    }
  }

  function check() {
    const q=question();
    if (!q || state.intro || state.done) return;
    const problem=issue(q,state.answer);
    state.note=problem;
    if (!problem) {
      state.done=true;
      state.hint=0;
    } else if (problem==="wrong") {
      state.wrong=true;
      if (!stage.solo) state.hint=Math.max(state.hint,1);
      state.level=Math.max(state.level,state.hint);
    }
    save();
    render(!problem ? "g4-next" : state.hint ? "g4-help" : q.options ? "g4-check" : "g4-value");
    if (!problem) speak("できたね。");
  }

  function edit(value) {
    state.answer=value;
    state.note="";
    panel.querySelector("#g4-note")?.remove();
    save();
  }

  function keypad(action) {
    const field=panel.querySelector("#g4-value");
    const end=field.selectionEnd;
    const erase=action==="erase";
    const start=erase && field.selectionStart===end ? Math.max(0,end-1) : field.selectionStart;
    if (erase || field.value.length-(end-start)<field.maxLength) {
      field.setRangeText(erase ? "" : action.slice(-1),start,end,"end");
      edit(field.value);
    }
  }

  function click(event) {
    const target=event.target.closest("button[type=button][id^=g4-]");
    if (!target || target.getAttribute("aria-disabled")==="true") return;
    const action=target.id.slice(3);
    let focus=target.id;
    if (action.startsWith("key-") || action==="erase") { keypad(action); return; }
    if (action.startsWith("option-")) {
      state.answer=Number(action.slice(-1));
      state.note="";
    } else {
      switch(action) {
        case "next": next(); focus="g4-prompt"; break;
        case "restart": state=fresh([],state.keys,0,Boolean(stage.intro)); focus="g4-prompt"; break;
        case "guide-next": state=fresh([],state.keys); focus="g4-prompt"; break;
        case "keys": state.keys=!state.keys; break;
        case "hint": state.hint=state.hint ? 0 : 1; if (state.hint) focus="g4-help"; break;
        case "hint-more": state.hint++; focus="g4-help"; break;
        case "tool": state.tool=!state.tool; if (state.tool) state.level=Math.max(2,state.level); break;
        case "mark": state.marked.push(state.marked.length); state.level=Math.max(state.level,2); break;
        case "undo": state.marked.pop(); break;
        default: return;
      }
    }
    state.level=Math.max(state.level,state.hint);
    save();
    render(focus);
    if (focus==="g4-prompt") {
      panel.querySelector("#g4-prompt").scrollIntoView({block:"nearest"});
      speak(spoken());
    }
  }

  function route(host,unit,requested,narrate,focus) {
    id=unit;
    course=courses[id];
    stage=null;
    speak=narrate;
    host.innerHTML='<section class="lesson-panel g4-lesson" aria-label="'+course.title+'"></section>';
    panel=host.firstElementChild;
    const saved=load();
    if (requested===undefined) {
      const [label,link]=course.prerequisite;
      panel.innerHTML='<a class="back-link" href="#home">もくじへ</a><h2 id="stage-title" tabindex="-1">'+course.title+'</h2>'+
        '<ul class="group-menu">'+course.stages.map(({title,questions},i)=>
          '<li><a href="#'+id+'/'+(i+1)+'">'+title+'</a><small> '+(saved[i]?.results.length || 0)+' / '+questions.length+'問</small></li>').join("")+
        '</ul><details><summary>おさらい</summary><p><a href="#'+link+'">'+label+'</a></p></details>';
    } else {
      index=Math.max(0,Math.min(course.stages.length-1,requested));
      stage=course.stages[index];
      state=saved[index] || fresh([],false,0,Boolean(stage.intro));
      render();
      panel.addEventListener("click",click);
      panel.addEventListener("input",event=>{ if (!event.isComposing && event.target.id==="g4-value") edit(event.target.value); });
      panel.addEventListener("compositionend",event=>{ if (event.target.id==="g4-value") edit(event.target.value); });
      panel.addEventListener("submit",event=>{ event.preventDefault(); check(); });
    }
    if (focus) panel.querySelector("#stage-title").focus({preventScroll:true});
    return stage ? index : null;
  }

  return {route,spoken};
})();
