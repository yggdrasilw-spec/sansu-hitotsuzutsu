"use strict";

const PositionLesson = (() => {
  const {units,story,places,tier,digit,problem,checkStoryEquation} = PositionData;
  const storage = "sansu-hitotsuzutsu-position-v1";
  const {button,form,insert} = WrittenInput.create("pos-");
  const names = {
    upper:"上の数", lower:"下の数", memo:"小さいメモ", memo2:"二行目のメモ",
    first:"部分積 一行目", second:"部分積 二行目", result:"答え",
  };
  const prompts = {
    upper:"式の はじめの 数を、右の数字から 一つずつ 書こう。",
    lower:"下の数を 右の数字から 一つずつ 置こう。",
    carry:"くり上げた 数を 小さいメモに 書こう。",
    cancel:"数が 変わる 位を えらんで、もとの 数に 線を 引こう。",
    borrow:"まとまりを わたした 位の 残りを メモに 書こう。",
    receive:"まとまりを もらった 位の 数を メモに 書こう。",
    first:"一の位を かけた 部分積を、一つずつ 書こう。",
    second:"十の位を かけた 部分積を、一つずつ 書こう。",
    sum:"二つの 部分積を 足した 答えを、一つずつ 書こう。",
    result:"答えを 右の 位から 一つずつ 書こう。",
  };

  function link(unit, origin="") {
    return '<p class="position-link"><a href="#'+unit+'/layout'+origin+'">書く 位置を 自分で きめる</a></p>';
  }

  function storyLink(origin="") {
    return '<p class="position-link"><a href="#column/layout/story'+origin+'">お話から 式と ひっ算へ</a></p>';
  }

  const storyFeedback = {
    blank:"式を 書こう。",
    format:"二つの 数を、＋か − で つなごう。",
    sign:"何を 求めるか、お話の さいごを 読もう。",
    numbers:"お話に 出てくる 二つの 数を たしかめよう。",
    order:"ひく ときは、はじめの 数や 多い方を 先に 書こう。",
    answer:"まずは 答えの 前までの 式を 書こう。",
  };

  function formulaHelp({pair:[a,b,op],sense},level) {
    if (level===1) return "お話の 二つの 数と、さいごの 問いを 見よう。";
    if (level===2) return sense==="total" ? "二つの 数を あわせるよ。" :
      sense==="difference" ? "多い方から 少ない方と 同じ分を ひくと、ちがいが のこるよ。" :
        "はじめの 数から、使った 数を へらすよ。";
    if (level===3) return a+" □ "+b+"。あわせるか、へらすかを しるしで 書こう。";
    return op==="+" ? "べつの 例。38こに 17こを あわせる 式は、38 ＋ 17。" :
      "べつの 例。42こから 18こを へらす 式は、42 − 18。";
  }

  function route(host,unit,back,say,shouldFocus) {
    const storyMode=unit==="column-story";
    const track=storyMode ? story : units[unit];
    let records;
    try { records=JSON.parse(LessonRuns.storage.getItem(storage)) || {}; } catch { records={}; }
    const fresh = (results=[],keys=true) => ({results,keys,part:0,value:"",selected:null,support:false,retries:0,help:false,done:false,...(storyMode ? {formulaHint:0,pair:null} : {})});
    let state=records[unit] || fresh();
    let message="";
    host.innerHTML='<section class="lesson-panel written-lesson position-lesson'+(storyMode?' position-story-lesson':"")+'"></section>';
    const panel=host.firstElementChild;
    const currentRow = () => track.rows[state.results.length];
    const writingEquation = () => storyMode && currentRow() && !state.pair;
    const question = () => currentRow() && problem(storyMode ? state.pair || currentRow().pair : currentRow(),{placeUpper:storyMode});
    const step = () => question()?.steps[state.part];
    const prompt = () => !step() ? "れんしゅう おしまい" : state.done ? "できたね。" :
      writingEquation() ? "お話に 合う 式を 書こう。" :
        step().task==="cancel" && step().row==="memo" ? "数が 変わる 小さいメモに 線を 引こう。" : prompts[step().task];
    const equation = p => p.a+" "+p.op+" "+p.b;
    const save = () => {
      try { LessonRuns.storage.setItem(storage,JSON.stringify({...records,[unit]:state})); } catch {}
    };
    function board(p,level) {
      const q=step();
      const columns=Array.from({length:p.width},(_,i)=>p.width-1-i);
      const confirmed=p.steps.slice(0,state.part+Number(state.done));
      const row=(type,op="",cls="")=>{
        const label=names[type];
        return '<div class="pos-line"><span class="pos-label">'+label+'</span><div class="written-row '+cls+'"><span aria-hidden="true">'+op+'</span>'+
          columns.map(col=>{
            const mark=confirmed.findLast(s=>s.row===type&&s.col===col);
            let content=mark?.value ?? "";
            if (storyMode && type==="memo" && mark?.task==="cancel") {
              const previous=confirmed.findLast(s=>s.row===type && s.col===col && s.value!==null);
              content="<s>"+previous.value+"</s>";
            }
            if (type==="upper" && col<String(p.a).length) {
              if (storyMode ? mark?.task==="cancel" : mark) content="<s>"+digit(p.a,col)+"</s>";
              else if (!storyMode) content=digit(p.a,col);
            }
            const id=type+"-"+col;
            const name=label+"、"+places[col]+"の位"+(content!==""?"、"+String(content).replace(/<\/?s>/g,""):"");
            const attrs=' data-cell="'+id+'" aria-label="'+name+'" aria-pressed="'+(state.selected===id)+'"';
            const guide=state.help&&q.row===type&&q.col===col?' data-guide':"";
            return '<div class="written-cell">'+(state.done?content:button(id,content===""?"&nbsp;":content,attrs+guide,"pos-cell"))+'</div>';
          }).join("")+'</div></div>';
      };
      const labels=level===0||state.help?'<div class="written-row pos-places"><span></span>'+
        columns.map(col=>'<span>'+places[col]+'</span>').join("")+'</div>':"";
      return '<div class="written-paper pos-paper" style="--places:'+p.width+'" data-level="'+level+'" role="group" aria-label="筆算の紙">'+labels+
        row("memo","","pos-memo")+row("upper")+row("lower",p.op)+
        (p.two?row("first","","written-result")+row("memo2","","pos-memo")+row("second","＋"):"")+
        row("result","","written-result")+'</div>';
    }
    function render(focus) {
      const p=question(), q=step(), trial=writingEquation();
      const level=storyMode && state.results.length>=2 ? 2 : Math.floor(state.results.length/2);
      const chosen=state.selected?.split("-");
      const label=chosen?names[chosen[0]]+"・"+places[Number(chosen[1])]+"の位":"書く 数";
      const independent=state.results.slice(storyMode?2:4).filter(result=>!result.support&&result.retries===0).length;
      const supported=state.results.filter(result=>result.support||result.retries>0).length;
      const storyReading=storyMode&&p?'<p class="column-story pos-story">'+currentRow().text+'</p>':"";
      const otherTrack=unit==="column" ? storyLink(back.slice("column".length)) : "";
      panel.innerHTML='<a class="back-link" href="#home">もくじへ</a> <a class="back-link" href="#'+back+'">前の ひっ算へ</a>'+
        '<h2 id="stage-title" tabindex="-1">'+track.title+(storyMode?'':'　書く 位置')+'</h2>'+otherTrack+
        (p?'<p class="written-progress">'+(state.results.length+1)+' / '+track.rows.length+' 問'+(trial ? '' : '　'+tier[level])+'</p>':"")+
        storyReading+'<h3 id="pos-prompt" tabindex="-1">'+prompt()+'</h3>'+
        (trial ? form({...state,wrong:Boolean(message)},{label:"式",expression:true,symbols:["＋","−","＝"]})+
          '<p id="pos-status" role="status" class="result-slot">'+message+'</p><div class="written-tools">'+
          button("formula-hint",state.formulaHint===4?"ヒントを とじる":state.formulaHint===3?"べつの 例":state.formulaHint?"つぎの ヒント":"ヒント",
            ' aria-expanded="'+Boolean(state.formulaHint)+'" aria-controls="pos-help"')+'</div><div id="pos-help"'+
          (state.formulaHint?' class="written-help"><p>'+formulaHelp(currentRow(),state.formulaHint)+'</p>':' hidden>')+'</div>' :
        p?'<p class="written-equation"'+(storyMode?' data-read-question':'')+'>'+equation(p)+(state.done?" ＝ "+p.answer:"")+'</p>'+
          (!state.done&&!chosen?'<p class="pos-instruction">書く だんの 線の 上で、書く ところを えらぼう。</p>':"")+
          board(p,level)+'<p id="pos-status" role="status" class="result-slot">'+message+'</p>'+
          (state.done?button("next","つぎへ","","primary"):
            (!chosen?"":
              '<div class="written-tools">'+button("undo","位置を えらび直す")+'</div>'+
              (q.task==="cancel"?'<p>'+label+'</p>'+button("cross","線を 引く","","primary"):
                form({...state,wrong:message},{label})))+
            '<div class="written-tools">'+button("hint","ヒント",' aria-expanded="'+state.help+'"')+'</div>'+
            (state.help?'<div id="pos-help" class="written-help"><p>'+names[q.row]+'の '+places[q.col]+'の位を 見よう。'+
              (q.task==="second"?"十を かけるので、一行目より 一つ 左から 書くよ。":
                q.task==="receive"?"となりから 10こを もらうよ。":
                q.task==="borrow"?"左の位から 渡した まとまりを 1つ へらすよ。":"")+'</p></div>':"")):
          '<p>自分で できた 新しい 問題は '+independent+' / 2 問。</p>'+
          (storyMode ? '<p>手がかりを 使った 問題は '+supported+' 問。</p>' : "")+button("restart","もう一度"));
      if(focus) panel.querySelector("#"+focus)?.focus({preventScroll:focus!=="pos-value"&&focus!=="pos-cross"});
    }
    function advance(focus,announce=false) {
      save();
      render(focus);
      if(announce) say(prompt());
    }
    function check() {
      if (writingEquation()) {
        const verdict=checkStoryEquation(state.value,currentRow().pair);
        if (verdict.issue) {
          message=storyFeedback[verdict.issue];
          if (verdict.issue!=="blank") state.retries++;
          advance("pos-value");
          say(message);
        } else {
          state.pair=verdict.pair;
          state.value="";
          state.formulaHint=0;
          message="";
          advance("pos-prompt",true);
        }
        return;
      }
      const q=step();
      if(!q||state.done||!state.selected) return;
      const [row,col]=state.selected.split("-");
      const number=state.value.normalize("NFKC").trim();
      if(row!==q.row||Number(col)!==q.col) message="書く だんと 位を たしかめよう。数字は そのまま 使えるよ。";
      else if(q.value!==null&&(!/^\d{1,2}$/.test(number)||Number(number)!==q.value)) message="位置は あっているよ。書く 数を たしかめよう。";
      else {
        message="";
        if(state.part===question().steps.length-1) state.done=true;
        else state.part++;
        Object.assign(state,{value:"",selected:null,help:false});
        return advance(state.done?"pos-next":"pos-prompt",true);
      }
      state.retries++;
      advance(row!==q.row||Number(col)!==q.col?"pos-undo":"pos-value");
      say(message);
    }
    panel.addEventListener("click",event=>{
      const b=event.target.closest("button[id^=pos-]");
      if(!b||b.type==="submit") return;
      const id=b.id.slice(4);
      if(b.dataset.key!==undefined||id==="erase") return insert(panel,state,b.dataset.key??"",save);
      if(id==="cross") return check();
      message="";
      if(b.dataset.cell) {
        state.selected=b.dataset.cell;
        return advance(step().task==="cancel"?"pos-cross":"pos-value");
      }
      if(id==="undo") state.selected=null;
      if(id==="formula-hint") {
        state.formulaHint=(state.formulaHint+1)%5;
        state.support ||= state.formulaHint>0;
      }
      if(id==="hint") {
        state.help=!state.help;
        state.support ||= state.help;
      }
      if(id==="keys") state.keys=!state.keys;
      if(id==="next"||id==="restart") {
        const results=id==="next"?[...state.results,{support:state.support || storyMode&&state.results.length<2,retries:state.retries}]:[];
        state=fresh(results,state.keys);
      }
      advance(["hint","formula-hint","keys"].includes(id)?b.id:"pos-prompt",id==="next"||id==="restart");
    });
    function edit(event) {
      if(event.target.id!=="pos-value"||event.isComposing) return;
      state.value=event.target.value;
      save();
    }
    panel.addEventListener("input",edit);
    panel.addEventListener("compositionend",edit);
    panel.addEventListener("submit",event=>{ event.preventDefault(); check(); });
    render(shouldFocus?"stage-title":"");
    if(shouldFocus) say(prompt());
  }

  return {route,link,storyLink};
})();
