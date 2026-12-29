"use strict";

const StatRecordAnalysisData = (() => {
  const title = "問いに 合う 記録の 使い方";
  const topic = "tb-d5-stat-analyze";
  const item = (name, unit, values, kind, offset) => ({name, unit, values, kind, offset});
  const example = item("作った 箱", "こ", [6, 10, 8], "change", 0);
  const stages = [
    {title:"表から 使う 数を 選ぶ",topics:[topic],rows:[
      item("集めた どんぐり", "こ", [27, 18, 15], "share", 1),
      item("作った 飾り", "こ", [16, 22, 10], "mean", 1),
      item("できた 紙飛行機", "機", [14, 21, 12], "change", 1),
    ]},
    {title:"新しい 表を 自分で 調べる",topics:[topic],solo:true,rows:[
      item("使った 色紙", "枚", [13, 8, 19], "change", 2),
      item("用意した 植木ばち", "こ", [22, 14, 34], "share", 1),
      item("作った しおり", "枚", [21, 12, 30], "mean", 0),
    ]},
  ];
  const methods = {change:"前と 後の 差", share:"全体の うち、どれだけ", mean:"同じ 数に ならす"};
  const slots = ["mon", "tue", "wed", "total"];
  const questions = {
    change:"月曜日から 火曜日へ、いくつ 変わった？",
    share:"3日間 全部の うち、火曜日の 分は 何％？",
    mean:"3日間を 同じ 数に ならすと、1日分は いくつ？",
  };
  const needed = {change:["mon","tue"],share:["tue","total"],mean:["mon","tue","wed"]};
  function solution(q) {
    const [a,b] = q.values;
    const total = q.values.reduce((sum, count) => sum + count, 0);
    return {
      change: {value:Math.abs(a-b), direction:a<b?"up":"down", unit:q.unit},
      share: {value:b*100/total, unit:"％"},
      mean: {value:total/3, unit:q.unit},
    }[q.kind];
  }
  const methodOrder = q => Object.keys(methods).map((_,i,keys) => keys[(i+q.offset)%keys.length]);
  return {title, topic, example, stages, methods, slots, questions, needed, solution, methodOrder};
})();
if(typeof module !== "undefined") module.exports = StatRecordAnalysisData;

const StatRecordAnalysisLesson = (() => {
  const {title, example, stages, methods, slots, questions, needed, solution, methodOrder} = StatRecordAnalysisData;
  const names = ["月曜日", "火曜日", "水曜日", "3日間の 合計"];
  const key = "sansu-hitotsuzutsu-stat-record-analysis-v1";
  let panel, index, state, say;
  const read = () => {try {return JSON.parse(LessonRuns.storage.getItem(key)) || {};} catch {return {};}};
  const write = () => {try {LessonRuns.storage.setItem(key, JSON.stringify({...read(),[index]:state}));} catch {}};
  const stage = () => stages[index];
  const row = () => state.model ? example : stage()?.rows[state.results.length];
  const fresh = (results=[],model=false) => ({
    results, model, step:0, method:"", picked:[], answer:"", direction:"",
    hint:false, helped:false, status:"", confirmed:false,
  });
  const btn = (id, label, active, cls="quiet-button") =>
    '<button type="button" id="analysis-'+id+'" class="'+cls+'"'+
    (active===undefined?'':' aria-pressed="'+active+'"')+'>'+label+'</button>';
  const spoken = () => index===undefined ? title : !row() ? "れんしゅう おしまい。" :
    state.confirmed ? "使った 数と 答えを たしかめよう。" : row().name+"の 表。"+questions[row().kind];
  const hint = q => ({
    change:"変わる 前と 後の 日を、表から 一つずつ 選ぼう。",
    share:"火曜日の 数と、全体に あたる 数を 表から 選ぼう。",
    mean:"同じ 数に ならすには、3日分が 必要だね。",
  })[q.kind];
  function table(q) {
    const values = [...q.values,q.values.reduce((sum,count)=>sum+count,0)];
    return '<table class="analysis-table"><caption>'+q.name+'（'+q.unit+'）</caption><tbody>'+
      slots.map((id,i) => '<tr><th scope="row">'+names[i]+'</th><td>'+
        (state.model || state.confirmed
          ? '<span class="'+(state.picked.includes(id)?"analysis-picked":"")+'">'+values[i]+'</span>'
          : btn("cell-"+id, (state.picked.includes(id)?"✓ ":"")+values[i]+
              '<span class="analysis-sr"> '+names[i]+'</span>', state.picked.includes(id)))+'</td></tr>').join("")+
      '</tbody></table>';
  }
  function result(q) {
    const [a,b,c] = q.values;
    const wanted = solution(q);
    return ({
      change:Math.max(a,b)+" − "+Math.min(a,b)+" ＝ "+wanted.value+wanted.unit+
        (wanted.direction==="up"?" ふえた":" へった"),
      share:b+" ÷ "+(a+b+c)+" ＝ "+wanted.value+"％",
      mean:"（"+a+" ＋ "+b+" ＋ "+c+"）÷ 3 ＝ "+wanted.value+wanted.unit,
    })[q.kind];
  }
  function feedback(q) {
    const wanted = solution(q);
    if(!state.method || !state.picked.length || !state.answer.trim() || wanted.direction && !state.direction)
      return "考え方、表の 数、答えを 入れよう。";
    state.helped = true;
    if(state.method!==q.kind) return "問いは、変わった 数、全体に しめる 分、ならした 数の どれかな。";
    const target = needed[q.kind];
    if(state.picked.length!==target.length || !target.every(id=>state.picked.includes(id))) return hint(q);
    if(wanted.value!==Number(state.answer.normalize("NFKC"))) return "選んだ 数を 使って、計算を たしかめよう。";
    if(wanted.direction && wanted.direction!==state.direction) return "火曜日は 月曜日より 大きいかな、小さいかな。";
    return "";
  }
  function exercise(q) {
    const wanted = solution(q);
    return '<fieldset><legend>1　考え方を 選ぶ</legend><div class="analysis-choices">'+
      methodOrder(q).map(k=>btn("method-"+k,methods[k],state.method===k)).join("")+'</div></fieldset>'+
      '<p><strong>2　使う 数を 表で 押す</strong>　もう一度 押すと はずせるよ。</p>'+table(q)+
      '<div class="analysis-answer"><label for="analysis-answer">3　答え</label> '+
      '<input id="analysis-answer" type="text" inputmode="numeric" maxlength="6" value="'+
      state.answer.replace(/[^0-9０-９]/g,"")+'"> <span>'+wanted.unit+'</span></div>'+
      (wanted.direction ? '<div class="analysis-choices">'+btn("direction-up","ふえた",state.direction==="up")+
        btn("direction-down","へった",state.direction==="down")+'</div>' : "")+
      '<div class="analysis-actions">'+btn("check","たしかめる",undefined,"primary")+
      (!stage().solo ? '<button type="button" id="analysis-hint" class="quiet-button" aria-expanded="'+state.hint+'">'+
        (state.hint?"ヒントを とじる":"ヒント")+'</button>':"")+'</div>'+
      (state.hint?'<p class="carry-help" id="analysis-help" tabindex="-1">'+hint(q)+'</p>':"");
  }
  function render(focus) {
    const s = stage(), q = row();
    let body;
    if(!q) body = '<p>自分で 答えられた '+state.results.filter(Boolean).length+" / "+s.rows.length+'問</p>'+
      (!s.solo?'<a class="primary" href="#stat-record-analysis/2">新しい 表を 自分で 調べる</a> ':"")+
      btn("restart","はじめから");
    else if(state.confirmed) body = table(q)+'<p class="analysis-result">'+result(q)+'</p>'+btn("next","つぎへ",undefined,"primary");
    else if(state.model) body = table(q)+'<p>'+[
      "月曜日と 火曜日の 数を 見つけよう。",
      "10こと 6この 差は 4こ。火曜日の ほうが 多いね。",
    ][state.step]+'</p>'+btn("model",["使う 数を しるしで 示す","答えを たしかめる"][state.step],undefined,"primary");
    else body = exercise(q);
    panel.innerHTML = '<a class="back-link" href="#stat-record-analysis">れんしゅう 一覧</a>'+
      '<h2 id="stage-title" tabindex="-1">'+s.title+'</h2>'+
      (q?'<small>'+(state.model?"べつの 見本":(state.results.length+1)+" / "+s.rows.length+"問")+'</small>':"")+
      '<h3 id="analysis-prompt" tabindex="-1">'+(q?questions[q.kind]:spoken())+'</h3>'+body+
      '<p class="carry-status" role="status">'+state.status+'</p>';
    if(focus)(panel.querySelector("#"+focus)||panel.querySelector("#analysis-prompt")).focus();
  }
  function choose(event) {
    const target = event.target.closest("button[id^=analysis-]");
    if(!target) return;
    const q = row(), id = target.id.slice(9);
    let focus = target.id;
    state.status = "";
    if(id.startsWith("method-")) state.method = id.slice(7);
    else if(id.startsWith("cell-")) {
      const cell = id.slice(5);
      state.picked = state.picked.includes(cell) ? state.picked.filter(x=>x!==cell) : [...state.picked,cell];
    } else if(id.startsWith("direction-")) state.direction = id.slice(10);
    else switch(id) {
      case "model":
        if(state.step===0) {state.picked = [...needed[q.kind]]; state.step=1;}
        else {state.confirmed=true;focus="analysis-next";}
        break;
      case "hint":
        state.helped=true;state.hint=!state.hint;
        if(state.hint) focus="analysis-help";
        break;
      case "check": {
        const previous = state.helped;
        state.status = feedback(q);
        if(!state.status) {state.helped=previous;state.confirmed=true;state.hint=false;focus="analysis-next";}
        break;
      }
      case "next":
        state = state.model ? fresh() : fresh([...state.results,!state.helped]);
        focus="analysis-prompt";say(spoken());
        break;
      case "restart": state=fresh();focus="analysis-prompt";say(spoken());break;
      default: return;
    }
    if(state.status) say(state.status);
    write();
    render(focus);
  }
  function route(app, requested, speak, shouldFocus) {
    say = speak;
    index = requested===undefined ? undefined : Math.max(0,Math.min(requested,stages.length-1));
    const saved = read();
    app.innerHTML = '<section class="lesson-panel analysis-lesson" aria-label="'+title+'"></section>';
    panel = app.firstElementChild;
    if(index===undefined) {
      panel.innerHTML = '<a class="back-link" href="#home">もくじへ</a><h2 id="stage-title" tabindex="-1">'+title+'</h2>'+
        '<ul class="group-menu">'+stages.map((s,i)=>'<li><a href="#stat-record-analysis/'+(i+1)+'">'+s.title+'</a> <small>'+
          (saved[i]?.results.length||0)+' / '+s.rows.length+'問</small></li>').join("")+'</ul>';
      if(shouldFocus) panel.querySelector("#stage-title").focus({preventScroll:true});
      return null;
    }
    state = saved[index] || fresh([],!stage().solo);
    panel.addEventListener("click",choose);
    panel.addEventListener("input",event => {
      if(event.target.id!=="analysis-answer") return;
      state.answer = event.target.value.replace(/[^0-9０-９]/g,"");
      event.target.value = state.answer;
      write();
    });
    panel.addEventListener("keydown",event => {
      if(event.target.id==="analysis-answer"&&event.key==="Enter") panel.querySelector("#analysis-check")?.click();
    });
    render(shouldFocus?"stage-title":"");
    if(shouldFocus) say(spoken());
    return index;
  }
  return {route, spoken};
})();
