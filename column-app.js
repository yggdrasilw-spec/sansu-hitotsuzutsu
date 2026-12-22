"use strict";

// Dedicated learning controller; the shared entry point owns navigation and audio.
const ColumnLesson = (() => {
  const data = window.ColumnArithmetic;
  const key = "sansu-hitotsuzutsu-column-v1";
  const supports = {diagram:"まとまりの 図", frame:"くらいの わく", position:"見る くらい", example:"べつの お手本", trace:"うすい なぞり"};
  const names = ["百の位","十の位","一の位"];
  const esc = (value) => String(value ?? "").replace(/[&<>"']/g, ch => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[ch]);
  let host, audio, toggle, stageIndex, stage, live, active = false;
  let records = {};
  try { const parsed=JSON.parse(localStorage.getItem(key)); if (parsed && typeof parsed === "object") records=parsed; } catch {}
  const fresh = () => ({item:0,phase:0,value:"",verified:false,used:false,retry:false,copied:false,aidLog:{},outcomes:[],done:false,overrides:{}});
  const save = () => {
    records[stage.id] = live;
    records.latest = stageIndex;
    try { localStorage.setItem(key, JSON.stringify(records)); } catch {}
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
  function route(element, index, onSpeak, available, shouldFocus) {
    active = true; host=element; audio=onSpeak; toggle=available;
    stageIndex=Math.min(Math.max(index ?? resumeIndex(),0),data.stages.length-1);
    stage=data.stages[stageIndex];
    live=records[stage.id];
    if (!live || !Number.isInteger(live.item) || live.item<0 || live.item>=stage.count ||
      !Array.isArray(live.outcomes) || !live.overrides || !Number.isInteger(live.phase) ||
      live.phase<0 || live.phase>=current().phases.length) live=fresh();
    message=live.verified ? "できたね。" : ""; detail=false; settings=false; modelShown=false; save();
    host.innerHTML='<div class="unit-bar">'+back+'<h1>たし算と ひき算の ひっ算</h1></div><section class="lesson-panel column-lesson" aria-labelledby="stage-title"><div class="lesson-header"><h2 id="stage-title">'+esc(stage.title)+'</h2><div id="column-progress" class="progress"></div></div><div id="column-body"></div><p id="column-announcement" role="status" aria-atomic="true" class="visually-hidden"></p></section><div id="column-nav">'+nav()+'</div>';
    addDbReturn("column", stageIndex);
    render(shouldFocus?"column-prompt":null);
    if (shouldFocus) { window.scrollTo(0,0); if(!live.done) audio(ColumnLesson.spoken()); }
  }
  function equation(problem,q) {
    if (!equationVisible(q)) return "";
    if (q.view==="horizontal") return '<p class="column-horizontal">'+esc(problem.a)+' '+esc(problem.op)+' '+esc(problem.b)+'</p>';
    const frame=aidActive("frame",q), position=aidActive("position",q), trace=aidActive("trace",q), verified=live.verified;
    const align=problem.rightAlign!==false;
    const digits=(number,right) => {
      const str=String(number);
      return (right?str.padStart(3," "):str.padEnd(3," ")).split("");
    };
    const cells=(list,marked=false)=>list.map((x,i)=>'<span class="column-place p'+i+(position&&q.column===i?" column-focus":"")+(marked?" column-trace":"")+'">'+(x===" "?"&nbsp;":esc(x))+'</span>').join("");
    const wrong=problem.wrong!==undefined && q.showWrong!==false;
    const reveal=verified && live.phase===problem.phases.length-1 && q.type==="number" && Number(q.answer)===problem.result && q.showResult!==false;
    const text=problem.a+" "+problem.op+" "+problem.b+(wrong?"。まちがいれい "+problem.wrong:!align?"。位が ずれた れい。":"")+(reveal?"。こたえ "+problem.result:"");
    return '<figure class="column-figure">'+((wrong||!align)?'<figcaption>まちがいの れい</figcaption>':'')+
      '<div class="column-board'+(frame?" column-framed":"")+'" role="img" aria-label="'+esc(text)+'"><div aria-hidden="true" class="column-grid">'+
      '<span></span>'+names.map((n,i)=>'<span class="p'+i+' column-place column-axis">'+n+'</span>').join("")+
      '<span></span>'+cells(digits(problem.a,true))+'<span class="column-symbol">'+esc(problem.op)+'</span>'+cells(digits(problem.b,align))+
      '<span></span>'+cells(wrong?digits(problem.wrong,true):reveal?digits(problem.result,true):trace?["・","・","・"]:[" "," "," "],!wrong&&!reveal)+'</div></div></figure>';
  }
  function diagram(q) {
    if (!aidActive("diagram",q) || !q.model?.before) return "";
    const mark=(value,i,active)=>Array.from({length:value},(_,j)=>'<i class="unit-glyph shape'+i+(j<active?" exchanging":"")+'" aria-hidden="true"></i>').join("");
    const row=(values,label,exchange) => '<div class="bundle-label">'+label+'</div><div class="bundle-row">'+values.map((count,i)=>'<div class="bundle-cell p'+i+'"><b>'+names[i]+'：'+count+'こ</b><span class="bundle-icons">'+mark(count,i,exchange?.[i]||0)+'</span></div>').join("")+'</div>';
    const m=q.model, after=(live.verified||modelShown)&&m.after;
    return '<div class="column-model">'+row(m.before,after?"かえる まえ":"まとまりを 見よう",after?m.before.map((n,i)=>Math.max(0,n-after[i])):null)+(after?'<p class="bundle-arrow">'+esc(m.from)+' から '+esc(m.to)+' へ</p>'+row(m.after,"かえた あと",m.after.map((n,i)=>Math.max(0,n-m.before[i]))):'')+
      (!live.verified&&m.after?'<button type="button" class="quiet-button column-model-action" id="column-model-action" data-column-action="model" aria-expanded="'+modelShown+'">'+(modelShown?"かえる まえに もどす":"まとまりを かえてみる")+'</button>':"")+'</div>';
  }
  function supportPanel(q) {
    if (!settings) return "";
    return '<fieldset class="column-supports"><legend>この もんだいの てだすけ</legend>'+Object.entries(supports).map(([id,label])=>{
      const available=id==="diagram"?!!q.model?.before:id==="example"?!!q.example:id==="position"?q.column!==undefined&&verticalVisible(q):verticalVisible(q);
      return available?'<label><input type="checkbox" data-column-aid="'+id+'"'+(aidActive(id,q)?" checked":"")+(live.verified?" disabled":"")+'> '+label+'</label>':"";
    }).join("")+'<p>つぎの もんだいでは、もとの てだすけに もどります。</p></fieldset>';
  }
  function markAid(id) {
    live.used=true;
    live.aidLog ||= {};
    (live.aidLog[live.item] ||= {})[live.phase+":"+id]=true;
  }
  function worked(prob,q) {
    const add=prob.op==="+";
    let pair=add?[68,57]:q.model?.before[1]===0?[502,76]:[326,64];
    if ((prob.a===pair[0] && prob.b===pair[1]) || (add&&prob.a===pair[1]&&prob.b===pair[0])) pair=add?[59,68]:[514,72];
    const a=pair[0], b=pair[1], info=data.analyze(a,b,prob.op);
    const transfers=info.transitions.map(t=>t.from+"の "+(add?"10こ":"1こ")+"を、"+t.to+"の "+(add?"1こ":"10こ")+"に かえます。").join("");
    return '<div class="column-example"><b>べつの お手本</b><p>'+esc(q.example)+'</p><p>'+esc(a+" "+prob.op+" "+b+"。一のくらいから はじめます。"+transfers+"答えは "+info.result+"。")+'</p></div>';
  }
  function recordAid(problem,q) {
    if (verticalVisible(q)) for(const id of ["frame","position","trace"]) {
      if(aidActive(id,q)&&(id!=="position"||q.column!==undefined)) markAid(id);
    }
    if (q.model?.before&&aidActive("diagram",q)) markAid("diagram");
    if (q.example&&aidActive("example",q)) markAid("example");
  }
  function render(focus) {
    const body=host.querySelector("#column-body"), p=host.querySelector("#column-progress");
    p.textContent=live.done ? stage.count+"もん おわり" : (live.item+1)+" / "+stage.count;
    if (live.done) {
      const solo=live.outcomes.filter(x=>x==="solo").length;
      const supported=live.outcomes.filter(x=>x==="support").length;
      const observed=live.outcomes.filter(x=>x==="model").length;
      body.innerHTML='<div class="complete"><h3 id="column-prompt" tabindex="-1">'+stage.count+'もん おわったね</h3><p>じぶんで：'+solo+'もん　てだすけあり：'+supported+'もん　ひっ算の うごきを 見て：'+observed+'もん</p><div class="action-row"><button type="button" data-column-action="restart" class="quiet-button">もう いちど</button>'+
        (stageIndex<data.stages.length-1?'<a href="#column/'+(stageIndex+2)+'" class="primary">つぎの ステップ</a>':'<a href="#home" class="primary">もくじへ</a>')+'</div></div>';
      host.querySelector("#column-nav").innerHTML=nav();
    } else {
      const prob=current(), q=phase();
      recordAid(prob,q); save();
      const options=q.type==="choice" ? '<fieldset class="column-choices"><legend class="visually-hidden">えらぶ</legend>'+q.options.map((v,i)=>
        '<label class="column-option"><input type="radio" name="column-choice" id="column-choice-'+i+'" value="'+esc(v)+'"'+(String(v)===live.value?' checked':'')+(live.verified?' disabled':'')+'><span>'+esc(v)+'</span></label>').join("")+'</fieldset>' :
        '<label class="column-number-label" for="column-value">こたえ</label><input type="text" inputmode="numeric" autocomplete="off" spellcheck="false" maxlength="8" pattern="[0-9０-９ ]*" id="column-value" name="column-value" value="'+esc(live.value)+'"'+(live.verified?' readonly':'')+'>';
      const reading=prob.story?'<p class="column-story">'+esc(prob.story)+'</p>':'';
      const confirmedStory=prob.story&&live.phase>0?'<p class="column-story-work">'+prob.phases.slice(0,live.phase).map(previous=>'<span>✓ '+esc(previous.answer)+'</span>').join("")+'</p>':'';
      const trail=!prob.story&&live.phase>0?prob.phases.slice(0,live.phase).map(previous=>previous.note).filter(Boolean):[];
      const memo=trail.length?'<details class="column-memo"><summary>とちゅうの メモ</summary><ul>'+trail.map(x=>'<li>'+esc(x)+'</li>').join("")+'</ul></details>' : "";
      const note=live.verified&&q.note?'<p class="column-note">'+esc(q.note)+'</p>':'';
      body.innerHTML='<div class="question column-question">'+reading+confirmedStory+
        '<h3 id="column-prompt" tabindex="-1">'+esc(q.prompt)+'</h3>'+
        (prob.phases.length>1?'<p class="column-phase">てじゅん '+(live.phase+1)+' / '+prob.phases.length+'</p>':'')+
        equation(prob,q)+diagram(q)+memo+
        '<form id="column-form" novalidate>'+options+
        '<p id="column-result" class="result-slot"'+(live.verified?' data-kind="success"':'')+'>'+esc(message)+'</p>'+note+
        '<div class="action-row column-actions">'+
        (toggle?'<button type="button" class="quiet-button" data-column-action="read">よみあげ</button>':'')+
        (!live.verified?'<button type="button" class="quiet-button" id="column-hint" data-column-action="hint" aria-expanded="'+detail+'">ヒント</button>':'')+
        (live.verified?'<button type="button" class="primary" id="column-next" data-column-action="next">'+(live.phase+1<prob.phases.length?"つぎの てじゅん":"つぎへ")+'</button>':
          '<button class="primary" id="column-check" type="submit">たしかめる</button>')+'</div></form>'+
        (detail?'<p class="column-hint" id="column-hint-text">'+esc(q.hint)+'</p>':'')+
        (aidActive("example",q)&&q.example?worked(prob,q):'')+
        (Object.keys(supports).some(id=>id==="diagram"?q.model?.before:id==="example"?q.example:id==="position"?q.column!==undefined&&verticalVisible(q):verticalVisible(q))?
          '<button type="button" class="quiet-button column-support-button" data-column-action="settings" id="column-settings" aria-expanded="'+settings+'">てだすけの 表示</button>'+supportPanel(q):"")+'</div>';
    }
    const announcement=host.querySelector("#column-announcement");
    const announcementText=message||(detail&&!live.done?phase().hint:"");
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
    if (!value.trim()) { message=q.type==="choice"?"ひとつ えらぼう。":"こたえを いれよう。"; render(q.type==="choice"?"column-choice-0":"column-value"); return; }
    if (q.type==="number" && !/^[0-9]+$/.test(value.normalize("NFKC").trim())) { message="すうじを いれよう。"; render("column-value"); return; }
    const result=data.check(q,value);
    if(result.ok) { live.verified=true; message="できたね。"; }
    else { live.retry=true; if(result.hint) markAid("error"); message=result.hint||"もういちど たしかめよう。"; }
    save();
    render(result.ok?"column-next":q.type==="number"?"column-value":"column-choice-"+q.options.map(String).indexOf(value));
    audio(message);
  }
  function onClick(event) {
    if (!active) return;
    const button=event.target.closest("[data-column-action]");
    if(!button || !host.contains(button)) return;
    const action=button.dataset.columnAction;
    if (action==="restart") { live=fresh(); message=""; detail=false; settings=false; modelShown=false; save(); render("column-prompt"); audio(ColumnLesson.spoken()); return; }
    if (live.done) return;
    if (action==="read"){audio((current().story?current().story+"。":"")+phase().prompt,true); return;}
    if (action==="settings") {settings=!settings; render("column-settings"); return;}
    if (action==="model"&&!live.verified&&phase().model?.after) {
      modelShown=!modelShown;
      if(modelShown){ live.copied=true; markAid("model"); save(); }
      render("column-model-action");
      return;
    }
    if (action==="hint"&&!live.verified) {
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
      live.value=""; live.verified=false; message=""; detail=false; settings=false; modelShown=false; save();
      render("column-prompt");
      host.querySelector("#column-progress").scrollIntoView({block:"nearest"});
      audio(live.done?stage.count+"もん おわったね。":ColumnLesson.spoken());
    }
  }
  return {route, onInput, onSubmit, onClick, deactivate:()=>{active=false;}, active:()=>active, resumeIndex,
    spoken:()=>active&&!live.done?(current().story?current().story+"。":"")+phase().prompt:""};
})();
