"use strict";

const PlaceLesson = (() => {
  const { courses, problem, namesFor, weightsFor } = PlaceData;
  const saved = Object.fromEntries(Object.entries(courses).map(([unit, course]) => [unit, readRecords(course.key)]));
  let host, say, canSpeak, index, live, course, routeId, stages, names, weights, records, message = "";

  function readRecords(key) {
    try {
      const result = JSON.parse(LessonRuns.storage.getItem(key));
      return result?.stages ? result : { resume: 0, stages: {} };
    } catch { return { resume: 0, stages: {} }; }
  }

  function store() {
    records.resume = index;
    records.stages[index] = live;
    try { LessonRuns.storage.setItem(course.key, JSON.stringify(records)); } catch {}
  }

  function newItem(outcomes = []) {
    return {
      outcomes, level: 0, shown: false, aids: [], actions: [],
      selected: [], marks: [], digits: names.map(() => null), counts: names.map(() => 0),
      amounts: names.map(() => ""), card: null, tick: 0, placed: false, focus: null, correct: false,
      compared: null, symbol: null, demo: 0,
      phase: 0, added: false,
    };
  }

  function current() {
    const q = problem(stages[index], live.outcomes.length);
    if (q.kind === "boundary" && !live.added) return { ...q, kind: "addOne" };
    if (q.moves && q.moves[live.phase]) return { ...q, series: q.kind, ...q.moves[live.phase], kind: "exchange" };
    if (q.kind === "relative") return { ...q, kind: "relativeAnswer" };
    if (q.kind === "reading" || q.kind === "compose") return { ...q, cardTask: q.kind, kind: "digits" };
    if (q.kind === "neighbors") return { ...q, kind: "line" };
    return q;
  }
  function prompt() {
    if (!live || live.outcomes.length === stages[index].items.length) return "";
    const q = current();
    if (q.kind === "addOne") return q.number+"に ばらを 1こ たそう。";
    if (q.kind === "relativeAnswer") return q.number+"の 十のくらいと、十の まとまりの 数を 書こう。";
    if (q.kind === "exchange") return weights[q.from]+"の まとまりを "+q.take+"こ えらんで、交かんしよう。";
    if (q.cardTask === "reading") return "漢字で 書いた 数を 見て、数字を おこう。";
    if (q.cardTask === "compose") return "カードを 1まいずつ つかって、いちばん "+(q.smallest ? "小さい" : "大きい")+" 4けたの 数を つくろう。";
    if (q.kind === "digits") return "まとまりの 数を かぞえて、数字を おこう。";
    if (q.kind === "compare") return "上と 下の 数を 左から 見て、はじめに ちがう くらいを おそう。";
    if (q.kind === "unitValue") return "百の まとまり "+q.groups+"こは いくつ？";
    if (q.kind === "unitCount") return q.number+"の "+names[q.place]+"と、"+q.unit+"の まとまりの 数を 書こう。";
    if (q.kind === "unitMath") return (q.groups*q.unit)+(q.change > 0 ? " ＋ " : " − ")+(Math.abs(q.change)*q.unit)+"を、百の まとまりで 考えよう。";
    if (q.anchor !== undefined) return q.anchor+"の すぐ "+(q.direction < 0 ? "まえ" : "あと")+"の めもりに しるしを おこう。";
    if (q.kind === "build") return q.number+"に なるように、まとまりを おこう。";
    if (q.kind === "sum") return "それぞれの くらいの ぶんを、たし算の 式に 書こう。";
    return q.number+"の めもりに しるしを おこう。";
  }

  function useAid(level) {
    live.level = level;
    live.shown = true;
    if (!live.aids.includes(level)) live.aids.push(level);
  }

  function act() {
    live.actions.push(live.level ? "support" : "solo");
  }

  function firstMismatch(q) {
    if (q.kind === "digits") return q.answer.findIndex((n, i) => live.digits[i] !== n);
    if (q.kind === "build") return q.answer.findIndex((n, i) => live.counts[i] !== n);
    return q.answer.findIndex((n, i) => live.amounts[i] === "" || Number(live.amounts[i]) !== n);
  }

  function guidedPlace(q) {
    if (q.kind === "addOne") return names.length-1;
    if (q.kind === "relativeAnswer") return live.focus;
    if (q.kind === "exchange") return live.focus ?? (live.selected.length === q.take ? q.to : q.from);
    return live.focus ?? Math.max(0, firstMismatch(q));
  }

  function hint(q) {
    const place = ["line", "compare", "unitValue", "unitCount", "unitMath"].includes(q.kind) ? null : guidedPlace(q);
    const prefix = place === null ? "" : names[place]+"を 見よう。";
    if (q.kind === "addOne") return live.level === 4 ?
      "べつの れい。126に ばらを 1こ たすと、一の ばらは 7こに なるよ。" :
      live.level === 1 ? "一のくらいの ばらを 見よう。" :
        "ばらを 1こ おいて、一のくらいが いくつに なるか たしかめよう。";
    if (q.kind === "relativeAnswer") {
      if (live.level === 1) return live.focus === 0 ? "はじめの 数の まんなかを 見よう。" : "交かんした あとの 十の たばを 見よう。";
      if (live.level === 2) return "10本ずつの たばを おして、十の たばを かぞえよう。";
      if (live.level === 3) return "百の 板 1まいは 十の たば 10本。もとの 十の たばも あわせよう。";
      return "べつの れい。170の 十のくらいは 7。百の 板を ほどくと、十の たばは 10 ＋ 7で 17本。";
    }
    if (q.kind === "exchange") {
      if (live.level === 1) return prefix;
      if (live.level === 2) return "えらんだ まとまりを わくに 入れて、"+q.take+"こに しよう。そろったら、となりへ うつそう。";
      if (live.level === 3) return weights[q.from]+"が "+q.take+"こ → "+weights[q.to]+"が "+q.give+"こ。同じ 大きさだよ。";
      if (q.width) return "べつの れいで、同じ 大きさの まとまりに 交かんする うごきを 見よう。";
      return q.take === 10 && q.from === 2 ? "べつの れい。ばら 10こと 2こが あれば、10この わくを つくると、十の たば 1本と ばら 2こに なるよ。" :
        q.take === 10 ? "べつの れい。十の たば 15本から 10本を かこむと、百の 板 1まいと 十の たば 5本に なるよ。" :
        "べつの れい。百の 板 1まいと ばら 8こが あれば、板を 十の たば 10本に ほどけるよ。ばら 8こは そのまま。";
    }
    if (q.kind === "line") {
      if (q.anchor !== undefined) {
        if (live.level === 1) return "数が 書いてある めもりを 見よう。";
        if (live.level === 2) return "その めもりから、すぐ まえは 左へ 1つ。すぐ あとは 右へ 1つ。";
        if (live.level === 3) return q.anchor+"の めもりに しるしを おいてから、"+(q.direction < 0 ? "左" : "右")+"へ 1つ うごかそう。";
        return "べつの れい。2600の すぐ まえは、左へ 1めもりの 2599。すぐ あとは 2601。";
      }
      if (live.level === 1) return "左の 数から、右の 数へ 大きくなるよ。左は "+q.start+"。";
      if (live.level === 2) return "1めもりで "+q.step+"ずつ。しるしを 1めもりずつ 動かそう。";
      if (live.level === 3) return "左の 数は "+q.start+"。1めもり 右は "+(q.start+q.step)+"。そこから すすもう。";
      return "べつの れい。左が 240で、1めもりが 10なら、250、260と すすむよ。260は 2めもり 右。";
    }
    if (q.kind === "compare") return [
      "千のくらいから 見よう。",
      "同じ 数字なら 右の くらいへ。はじめに ちがう ところを おそう。",
      "口の 広い ほうが 大きい数。同じ ときは ＝。",
      "べつの れい。2467と 2438は、十のくらいで はじめに ちがう。6は 3より 大きいから、2467 ＞ 2438。",
    ][live.level-1];
    if (["unitValue", "unitCount", "unitMath"].includes(q.kind)) return [
      q.kind === "unitMath" ? "はじめの 数と、たすか ひくかを 見よう。" : (q.kind === "unitCount" ? names[q.place]+"の 数字と、その 左を 見よう。" : "百の まとまりの 数を 見よう。"),
      "わくを おして、まとまりを かぞえよう。",
      q.kind === "unitValue" ? "百が 10こで 千 が 1こ。千の ぶんと 百の ぶんを あわせよう。" :
        q.kind === "unitMath" ? "百の まとまりの 数で 計算しよう。その あと、ぜんぶの 数に もどそう。" :
        "大きい くらいの まとまりも、"+q.unit+"の まとまりに ほどいて あわせよう。",
      q.kind === "unitValue" ? "べつの れい。百が 21こなら、千が 2こと 百が 1こで 2100。" :
        q.kind === "unitMath" ? "べつの れい。2500 − 300は、百が 25こから 3こ へって、22こで 2200。" :
        q.unit === 100 ? "べつの れい。2304の 百のくらいは 3。百の まとまりは 20 ＋ 3で 23こ。" :
          "べつの れい。2304の 十のくらいは 0。十の まとまりは 230こ。",
    ][live.level-1];
    if (q.cardTask === "compose") return [
      prefix+"左の くらいほど 大きさが かわるよ。",
      "カードを 1まいずつ おこう。千のくらいには 0を おけないよ。",
      "千のくらいには、つかえる カードの 中で "+(q.smallest ? "いちばん 小さい 0いがいの 数字" : "いちばん 大きい 数字")+"を おこう。",
      "べつの れい。0・2・6・9で いちばん 小さい 数は 2069。千のくらいに 2、その つぎに 0を おくよ。",
    ][live.level-1];
    if (q.cardTask === "reading") return [
      prefix+"同じ くらいの 漢字を さがそう。",
      "千・百・十の まえの 数字を おこう。くらいの 漢字だけなら 1だよ。",
      prefix+"うすい 数字を 手がかりに、その くらいへ おこう。",
      "べつの れい。六千四十は、千が 6、十が 4。百と 一が 0だから 6040。",
    ][live.level-1];
    if (live.level === 1) return prefix+(q.kind === "digits" ? "空の くらいにも 数字を おこう。" : "");
    if (live.level === 2) {
      if (q.kind === "build") return prefix+"その 数字の 分だけ、まとまりを 1こずつ おこう。";
      return prefix+"まとまりを 1こずつ おして、かぞえよう。空なら 0こだね。"+
        (q.kind === "sum" ? "1こぶんは "+weights[place]+"だよ。" : "");
    }
    if (live.level === 3) {
      if (q.kind === "digits") return prefix+"うすい 数字を 手がかりに、その くらいへ おこう。";
      if (q.kind === "sum") return prefix+weights[place]+"が "+q.counts[place]+"こぶん。"+q.answer[place]+"を 書こう。";
      return prefix+q.answer[place]+"こに なるまで、まとまりを おこう。";
    }
    if (q.width) return q.kind === "digits" ? "べつの れい。千が 3こ、百が 0こ、十が 2こ、一が 0こで 3020。" :
      q.kind === "build" ? "べつの れい。4210なら、千を 4こ、百を 2こ、十を 1こ おくよ。一は 0こ。" :
        "べつの れい。2806は 2000 ＋ 800 ＋ 0 ＋ 6。";
    return q.kind === "digits" ? "べつの れい。百が 5こ、十が 0こ、一が 2こ。5・0・2と おくと 502。" :
      q.kind === "build" ? "べつの れい。410なら、百の 板を 4まい、十の たばを 1本 おくよ。一の ばらは 0こ。" :
        "べつの れい。835は、百が 8こで 800、十が 3こで 30、一が 5こで 5。800 ＋ 30 ＋ 5。";
  }

  function tile(place) {
    return '<span class="place-tile p'+(names.length-1-place)+'" aria-hidden="true"></span>';
  }
  function tiles(count, place, mode, transfer = false) {
    const selection = mode === "select" ? live.selected : live.marks;
    return '<div class="place-tiles" role="group" aria-label="'+weights[place]+'の まとまり '+count+'こ">'+
      Array.from({ length: count }, (_, i) => {
        const id = place+"-"+i;
        return mode ? '<button type="button" id="place-tile-'+id+'" data-place-action="'+mode+'" data-place="'+place+'" data-tile="'+i+
          '" aria-label="'+weights[place]+'の まとまり '+(i+1)+'こめ" aria-pressed="'+selection.includes(id)+'">'+
          (transfer && selection.includes(id) ? '<span class="place-removed" aria-hidden="true"></span>' : tile(place))+'</button>' : tile(place);
      }).join("")+'</div>';
  }

  function cell(q, place, content) {
    const guide = !live.correct && live.shown && place === guidedPlace(q) ? " place-guide" : "";
    return '<section class="place-cell'+guide+'"><h4>'+names[place]+'</h4>'+content+'</section>';
  }

  function drop(place, label, content) {
    return '<button id="place-to-'+place+'" class="quiet-button place-drop" type="button" data-place-action="drop" data-place="'+place+'" aria-label="'+label+'">'+content+'</button>';
  }

  function transfersBundle(q) {
    return q.kind === "exchange" && q.take === 10 && weights[q.from] >= 10;
  }

  function bundleExchange(q) {
    const size = live.selected.length;
    const counts = live.correct ? q.after : q.before;
    const source = weights[q.from] === 10 ? "十の たば" : weights[q.from]+"の まとまり";
    const counter = weights[q.from] === 10 ? "本" : weights[q.from] === 100 ? "まい" : "こ";
    const destination = names[q.to];
    const instruction = size === q.take ? "えらんだ まとまりを "+destination+"へ はこぶ" : source+"を "+q.take+counter+" えらぶ";
    const tray = '<div class="place-transfer-tray"'+(size ? ' data-work-drag' : '')+'>'+
      '<strong>えらんだ '+size+' / '+q.take+'</strong><div class="place-transfer-pack" aria-hidden="true">'+
      tile(q.from).repeat(size)+'</div>'+(size === q.take ? '<small>ここから はこぶ</small>' : '')+'</div>';
    const guide = live.correct ? '' : '<p class="place-transfer-guide" data-action-cue="'+(size === q.take ? 'move' : 'tap')+'">'+
      MathIcons.action(size === q.take ? "move" : "tap")+'<span>'+instruction+'</span></p>';
    const order = live.correct ? counts.map((_,i)=>i) : [q.from,q.to,...counts.map((_,i)=>i).filter(i=>i!==q.from && i!==q.to)];
    const cells = order.map(i=>{
      const count = counts[i];
      if (live.correct && i === q.to) {
        return cell(q,i,'<div class="place-tiles" aria-label="'+weights[i]+'の まとまり '+count+'こ">'+
          '<span class="place-transfer-arrival">'+tile(i)+'</span>'+tile(i).repeat(count-q.give)+'</div><small>'+count+'こ</small>');
      }
      if (!live.correct && i === q.from) {
        return '<section class="place-cell place-transfer-source'+(live.shown && guidedPlace(q)===i ? ' place-guide' : '')+'"><h4>'+names[i]+'</h4>'+tiles(count,i,"select",true)+tray+'</section>';
      }
      const content = tiles(count,i,"")+'<small>'+count+'こ</small>';
      if (live.correct || i !== q.to) return cell(q,i,content);
      return '<section class="place-cell place-transfer-target'+(size === q.take ? ' place-transfer-ready' : '')+
        '" data-place-slot data-place="'+i+'"><h4>'+destination+'</h4>'+content+
        drop(i,destination+"へ はこす","ここへ はこす")+'</section>';
    }).join("");
    return guide+'<div class="place-grid place-transfer">'+cells+'</div>'+
      (live.correct ? '<p>'+source+' '+q.take+counter+'が、'+weights[q.to]+'の まとまり '+q.give+'こに。ぜんぶで '+q.number+'の まま。</p>' :
        '<p class="place-transfer-help">'+(size === q.take ? '「ここへ はこす」を おしても はこせるよ。' :  'もう 一度 おすと、えらびなおせるよ。')+'</p>')+
      (q.width && !live.correct ? (live.shown && live.level === 4 ? exchangeExample(q) :
        '<button type="button" class="quiet-button" id="place-example" data-place-action="example">交かんの れいを 見る</button>') : "");
  }

  function exchange(q) {
    if (transfersBundle(q)) return bundleExchange(q);
    const counts = live.correct ? q.after : q.before;
    return (q.series === "boundary" ? '<p>たした あと</p>' : q.series === "relative" ? '<p>百の 板を 1まいずつ ほどこう。</p>' : "")+
      '<div class="place-grid place-exchange">'+counts.map((count, i) =>
      cell(q, i, (live.correct ? "" : drop(i, names[i]+"へ 交かん", "ここへ"))+
        tiles(count, i, live.correct || (q.series === "relative" && i !== q.from && count > 10) ? "" : "select"))).join("")+'</div>'+
      (live.correct ? '<p>'+weights[q.from]+'が '+q.take+'こ から、'+weights[q.to]+'が '+q.give+'こに なったね。ぜんぶで '+q.number+'。</p>' :
        '<div class="action-row"><span class="place-group"'+(live.selected.length ? ' data-work-drag' : '')+'>わく '+live.selected.length+'こ</span>'+
        '<button type="button" class="quiet-button" id="place-clear" data-place-action="clear"'+(live.selected.length ? "" : " disabled")+'>えらびなおす</button></div>')+
      (q.width && !live.correct ? (live.shown && live.level === 4 ? exchangeExample(q) :
        '<button type="button" class="quiet-button" id="place-example" data-place-action="example">交かんの れいを 見る</button>') : "");
  }

  function demoGrid(counts, mark, count, arrival) {
    return '<div class="place-grid place-demo-grid">'+counts.map((n,i)=>{
      const circled=i===mark;
      return '<div class="place-cell"><h4>'+names[i]+'</h4><div class="place-demo-tiles">'+
        (circled ? '<span class="place-demo-circle">'+tile(i).repeat(count)+'</span>'+tile(i).repeat(n-count) :
          i===arrival ? '<span class="place-demo-arrival">'+tile(i)+'</span>'+tile(i).repeat(n-1) : tile(i).repeat(n))+
        '</div><small>'+n+'こ</small></div>';
    }).join("")+'</div>';
  }

  const digitExamples={place:{3:321,4:306},place4:{2:3016,3:5038}};
  const exchangeIntro=()=>routeId==="place"?index<3:index===0||index===10;
  const extraExamples={
    place:{5:315,6:508,7:[250,10,280],8:399,9:350},
    place4:{4:2074,5:4026,6:14,7:2471,8:2643,9:[2600,100,2900],
      11:[5999,1],12:[2845,2871],13:[[0,3,6,1],true],14:[23,-6]},
  };
  const introCount=()=>exchangeIntro()?3:routeId==="place4"&&index===1?5:
    routeId==="place"&&index===8?4:digitExamples[routeId]?.[index]||extraExamples[routeId]?.[index]?2:0;
  const introStep=()=>live.firstExample??0;
  const showIntro=q=>q && introStep()<introCount() && !live.outcomes.length && !live.correct &&
    !live.level && !live.phase && !live.added && !live.actions.length && !live.selected.length &&
    live.card===null && !live.marks.length && live.digits.every(value=>value===null) && !live.amounts.some(Boolean);

  function intro(q) {
    const step=introStep();
    let view,act,description;
    if(exchangeIntro()){
      const d=PlaceData.example(q);
      const done=step===2;
      view=demoGrid(done?d.after:d.before,step===1?d.from:-1,d.take,done?d.to:-1);
      description=[
        "ぜんぶで "+d.number+"。交かんする まとまりを 見よう。",
        weights[d.from]+"を "+d.take+"こ えらんだよ。",
        weights[d.to]+"を "+d.give+"こに かえると、ぜんぶで "+d.number+"の まま。"
      ][step];
      act=["交かんする ぶんを かこむ","となりの くらいへ うつす","れんしゅうへ"][step];
    }else if(stages[index].kind==="boundary"){
      const value=routeId==="place4"?1999:399;
      const lesson=problem({...stages[index],items:[value]},0);
      const change=lesson.moves[step-2];
      const counts=step===0?lesson.counts:step===1?lesson.moves[0].before:change.after;
      view=demoGrid(counts,-1,0,step>1?change.to:-1);
      const last=step===lesson.moves.length+1;
      description=step===0?value+"に、ばらを 1こ たすよ。":
        last?value+"に 1こ たすと "+(value+1)+"。小さい くらいから 交かんしたね。":
        "つぎは "+weights[lesson.moves[step-1].from]+"の まとまり 10こを 交かんするよ。";
      act=step===0?"ばらを 1こ たす":last?"れんしゅうへ":
        weights[lesson.moves[step-1].to]+"の くらいへ うつす";
    }else if(digitExamples[routeId]?.[index]){
      const value=digitExamples[routeId][index], counts=String(value).split("").map(Number);
      const upper=routeId==="place4"&&index===3 ? '<p class="place-number">'+kanji(counts)+'</p>' : "";
      view=upper+demoGrid(counts,-1,0,-1)+
        '<div class="place-grid place-demo-digits">'+counts.map(n=>'<strong>'+ (step?n:"□")+'</strong>').join("")+'</div>';
      description=step? "くらいごとに 書くと "+value+"。"+(counts.includes(0)?"ない くらいは 0を おくよ。":""):
        "まとまりの 数を、その くらいの わくに おこう。";
      act=step?"れんしゅうへ":"数字を わくに おく";
    }else {
      ({view,act,description}=extraIntro(step));
    }
    return '<small>べつの お手本</small><h3 id="place-prompt" tabindex="-1">'+description+'</h3>'+
      '<section class="place-demo">'+view+'<button type="button" class="primary" id="place-first-example" data-place-action="first-example">'+act+'</button></section>';
  }

  function extraIntro(step) {
    const type=stages[index].kind;
    const item=extraExamples[routeId][index];
    const ex=problem({...stages[index],items:[item]},0);
    const head=n=>'<p class="place-number"><strong>'+n+'</strong></p>';
    let view,description,act;
    if(type==="build" || type==="sum"){
      view=type==="build" ? head(ex.number)+demoGrid(step?ex.counts:weights.map(()=>0),-1,0,-1) :
        demoGrid(ex.counts,-1,0,-1)+(step?head(ex.answer.join(" ＋ ")+" ＝ "+ex.number):"");
      description=step ? (type==="build"?"数字の ぶんだけ、それぞれの くらいに おいたよ。":"それぞれの くらいの 大きさを たすと "+ex.number+"。") :
        (type==="build"?"数字を 左から 見て、同じ くらいに まとまりを おこう。":"まとまり 1この 大きさと、いくつ あるかを 見よう。");
      act=type==="build"?"くらいごとに おく":"くらいの 大きさを 式に する";
    }else if(type==="line" || type==="neighbors"){
      const near=type==="neighbors";
      const start=near?ex.anchor-1:ex.start;
      const count=near?3:7;
      const scale=ex.step;
      const mark=(ex.number-start)/scale;
      view='<div class="place-example-line" style="--ticks:'+count+'">'+Array.from({length:count},(_,i)=>
        '<span'+(step&&i===mark?' data-point':'')+'>'+((near||step||i===0||i===count-1)?start+i*scale:"")+'</span>').join("")+'</div>';
      description=step ? (near?"すぐ あとは "+ex.number+"。めもりを ひとつ 右へ。":"一つの あいだが "+scale+"。"+ex.number+"の ところに しるし。") :
        (near?ex.anchor+"の、すぐ あとを 見よう。":"となりの めもりまでの あいだを 見よう。");
      act=near?"ひとつ 右を 見る":"めもりに しるしを おく";
    }else if(type==="relative" || type==="unitCount"){
      const unit=ex.unit||10, place=weights.indexOf(unit);
      const contributions=ex.counts.map((n,i)=>weights[i]>=unit?n*weights[i]/unit:0);
      const count=contributions.reduce((x,y)=>x+y,0);
      view=demoGrid(ex.counts,-1,0,-1)+(step?head(contributions.filter(Boolean).join(" ＋ ")+" ＝ "+count+"こ"):"");
      description=step ? unit+"の まとまりは "+count+"こ。大きい くらいの ぶんも 入れたよ。" :
        names[place]+"の 数字は "+ex.counts[place]+"。"+unit+"の まとまりは ぜんぶで いくつ？";
      act="大きい くらいも 数える";
    }else if(type==="unitValue" || type==="unitMath"){
      const groups=type==="unitMath"&&step?ex.groups+ex.change:ex.groups;
      const value=groups*ex.unit;
      view=step?demoGrid(String(value).padStart(names.length,"0").split("").map(Number),-1,0,-1):
        head(ex.unit+"の まとまり "+groups+"こ");
      description=step ? groups+"こは "+value+"だよ。":type==="unitMath"?
        Math.abs(ex.change)+"こ "+(ex.change<0?"ひこう。":"たそう。"):"10こずつ 大きい まとまりに しよう。";
      act=type==="unitMath"?ex.change<0?"まとまりを へらす":"まとまりを ふやす":"くらいごとに まとめる";
    }else if(type==="compare"){
      view='<div class="place-grid place-compare">'+ex.leftDigits.map((n,i)=>'<div class="place-cell'+
        (step&&i===ex.different?' place-guide':'')+'"><small>'+names[i]+'</small><strong>'+n+'</strong><strong>'+ex.rightDigits[i]+'</strong></div>').join("")+'</div>'+
        (step ? head(ex.leftDigits.join("")+" "+ex.symbol+" "+ex.rightDigits.join("")) : "");
      description=step?names[ex.different]+"で はじめて ちがうよ。":"左から おなじ くらいの 数字を くらべよう。";
      act="はじめに ちがう くらいを 見る";
    }else{
      const cards=item[0], largest=cards.slice().sort((a,b)=>b-a);
      view='<div class="place-grid place-demo-digits">'+cards.map(n=>'<strong>'+n+'</strong>').join("")+'</div>'+
        (step?head("小さい "+ex.answer.join("")+"／大きい "+largest.join("")):"");
      description=step?"小さく するときも、先頭は 0に できないよ。":"同じ 4まいで、小さい 数と 大きい 数を 作ろう。";
      act="カードの じゅんを かえる";
    }
    return {view,description,act:step?"れんしゅうへ":act};
  }

  function exchangeExample(q) {
    const demo = PlaceData.example(q);
    const received = live.demo === 2;
    const counts = received ? demo.after : demo.before;
    const description = [
      "交かんする まえ。ぜんぶで "+demo.number+"。",
      weights[demo.from]+"の まとまり "+demo.take+"こを かこむよ。",
      weights[demo.to]+"の まとまり "+demo.give+"こに なったよ。ぜんぶで "+demo.number+"。",
    ][live.demo];
    return '<section class="place-demo"><h4>べつの れい</h4><p>'+description+'</p>'+
      demoGrid(counts,live.demo===1?demo.from:-1,demo.take,received?demo.to:-1)+'<div class="action-row">'+
      '<button type="button" class="quiet-button" id="place-demo-back" data-place-action="demoBack"'+(live.demo === 0 ? " disabled" : "")+'>1つ もどる</button>'+
      '<button type="button" class="quiet-button" id="place-demo-next" data-place-action="demoNext">'+
      ["かこむ", "交かんを 見る", "はじめから"][live.demo]+'</button></div></section>';
  }

  function kanji(counts) {
    const figures = "〇一二三四五六七八九";
    return counts.map((n,i) => !n ? "" : (n === 1 && i < 3 ? "" : figures[n])+["千","百","十",""][i]).join("");
  }

  function chart(q) {
    const countWithHelp = i => !live.correct && live.shown && live.level >= 2 && guidedPlace(q) === i;
    const counting = i => countWithHelp(i) ? '<small>'+live.marks.filter(id => id.startsWith(i+"-")).length+'こ かぞえた</small>' : "";
    if (q.kind === "digits") {
      const frames = names.map((_, i) => {
        const count = q.counts?.[i] ?? 0;
        const ghost = countWithHelp(i) && live.level === 3 && q.cardTask !== "compose";
        const value = live.digits[i] ?? "□";
        return cell(q, i, (q.cardTask ? "" : tiles(count, i, countWithHelp(i) ? "mark" : "")+counting(i))+
          (live.correct ? '<strong>'+value+'</strong>' : drop(i, names[i]+"に おく。いまは "+(live.digits[i] ?? "空欄"), value)+
            (ghost ? '<small class="place-ghost">見本 '+(q.cardTask ? q.answer[i] : count)+'</small>' : "")));
      }).join("");
      const palette = (q.cards ?? Array.from({ length: 10 }, (_, n) => n)).map(n => {
        const used = q.cards && live.digits.includes(n);
        return '<button type="button" class="quiet-button" id="place-card-'+n+'" data-place-action="card" data-digit="'+n+
          '"'+(used ? ' disabled' : ' data-work-drag')+' aria-pressed="'+(live.card === n)+'">'+n+'</button>';
      }).join("");
      return (q.cardTask === "reading" ? '<p class="place-number"><strong>'+kanji(q.counts)+'</strong></p>' : "")+
        '<div class="place-grid">'+frames+'</div>'+
        (live.correct ? "" : '<p>数字を おしてから、わくへ。はこんでも いいよ。'+
          (q.cards ? '数字を えらばずに わくを おすと、カードが もどるよ。' : '')+
          '</p><div class="place-palette">'+palette+'</div>');
    }
    if (q.kind === "build") {
      return '<p class="place-number"><strong>'+q.number+'</strong></p><div class="place-grid">'+live.counts.map((count, i) =>
        cell(q, i, tiles(count, i, "")+'<div>'+count+'こ</div>'+
          (live.correct ? "" : '<button class="quiet-button" type="button" id="place-more-'+i+'" data-place-action="more" data-place="'+i+
            '" aria-label="'+names[i]+'に 1こ おく" aria-disabled="'+(count === 9)+'">＋</button>'+
            '<button class="quiet-button" type="button" id="place-less-'+i+'" data-place-action="less" data-place="'+i+
            '" aria-label="'+names[i]+'から 1こ もどす" aria-disabled="'+(count === 0)+'">−</button>'))).join("")+'</div>';
    }
    return '<div class="place-grid place-sum">'+q.counts.map((count, i) => cell(q, i,
      tiles(count, i, countWithHelp(i) ? "mark" : "")+counting(i)+
      '<label for="place-amount-'+i+'">'+weights[i]+'の ぶん</label><input id="place-amount-'+i+'" data-amount="'+i+
      '" type="text" inputmode="numeric" maxlength="'+names.length+'" autocomplete="off" value="'+live.amounts[i]+'"'+(live.correct ? ' readonly' : '')+'>')).join("")+'</div>'+
      '<p aria-label="'+weights.map(n => n+"の ぶん").join(" たす ")+'">'+live.amounts.map(n => n || "□").join(" ＋ ")+' ＝ '+(live.correct ? q.number : "□")+'</p>';
  }

  function line(q) {
    const aid = !live.correct && live.shown;
    const amount = q.start + live.tick * q.step;
    const anchorTick = q.anchor === undefined ? null : q.anchor - q.start;
    const widthInput = anchorTick === null ? '<div class="place-line-input place-sum"><label for="place-amount-0">1めもり ぶんの 数</label><input id="place-amount-0" data-amount="0" type="text" inputmode="numeric" maxlength="'+(q.width ?? 3)+'" value="'+live.amounts[0]+'"'+(live.correct ? ' readonly' : '')+'></div>' : "";
    return '<div class="place-line">'+(anchorTick === null ?
      '<div class="place-line-labels"><strong>'+q.start+'</strong><strong>'+q.end+'</strong></div>' : "")+
      '<div class="place-ticks" role="group" aria-label="'+q.start+'から '+q.end+'まで 6つの あいだ">'+
      Array.from({ length: 7 }, (_, i) =>
        '<button class="quiet-button'+(aid && (anchorTick !== null ? i === anchorTick : live.level === 1 ? i === 0 : live.level === 3 && i === 1) ? " place-guide" : "")+
        '" type="button" id="place-tick-'+i+'" data-place-action="tick" data-tick="'+i+'" aria-label="'+
        (i === anchorTick ? q.anchor+"の めもり" : "左から "+(i+1)+"ばんめの めもり")+'" aria-pressed="'+
        ((live.placed || aid && live.level >= 2 && anchorTick === null) && i === live.tick)+'"'+(live.correct ? " disabled" : "")+'>'+
        (i === anchorTick ? '<span class="place-anchor'+(i === 6 ? ' edge' : '')+'">'+q.anchor+'</span>' : "")+'</button>').join("")+'</div></div>'+
      widthInput+
      (live.correct && anchorTick !== null ? '<p>'+q.anchor+'の すぐ '+(q.direction < 0 ? 'まえ' : 'あと')+'は '+q.number+'。</p>' : "")+
      (aid && live.level >= 2 && anchorTick === null ? '<div class="action-row"><button class="quiet-button" id="place-left" type="button" data-place-action="left" aria-disabled="'+
        (live.tick === 0)+'">← 1めもり</button><output>'+amount+'</output><button class="quiet-button" id="place-right" type="button" data-place-action="right" aria-disabled="'+
        (live.tick === 6)+'">1めもり →</button></div>' : "");
  }

  function body(q) {
    if (q.kind === "addOne") return '<div class="place-grid">'+q.counts.map((count, i) =>
      cell(q, i, tiles(count, i, ""))).join("")+'</div>'+
      '<button class="primary" type="button" id="place-add" data-place-action="add">ばらを 1こ おく</button>';
    if (q.kind === "compare") return compare(q);
    if (["unitValue", "unitCount", "unitMath"].includes(q.kind)) return unitQuestion(q);
    if (q.kind === "relativeAnswer") return relativeAnswer(q);
    if (q.kind === "exchange") return exchange(q);
    if (q.kind === "line") return line(q);
    return chart(q);
  }

  function compare(q) {
    const symbols = [["<", "＜", "右が 大きい"], ["=", "＝", "同じ 大きさ"], [">", "＞", "左が 大きい"]];
    const sign = symbols.find(([symbol]) => symbol === live.symbol)?.[1] ?? "□";
    return '<div class="place-grid place-compare">'+q.leftDigits.map((digit, i) =>
      '<button type="button" class="quiet-button place-cell'+(live.shown && live.level <= 2 && i === (live.level === 1 ? 0 : q.different) ? " place-guide" : "")+
      '" id="place-compare-'+i+'" data-place-action="compare" data-place="'+i+'" aria-pressed="'+(live.compared === i)+
      '"'+(live.correct ? ' disabled' : '')+'><small>'+names[i]+'</small><strong>'+digit+'</strong><strong>'+q.rightDigits[i]+'</strong></button>').join("")+'</div>'+
      '<div class="action-row"><button type="button" class="quiet-button" id="place-compare-same" data-place-action="compare" data-place="-1" aria-pressed="'+
      (live.compared === -1)+'"'+(live.correct ? ' disabled' : '')+'>ぜんぶ 同じ</button></div>'+
      '<p class="place-comparison-expression"><strong>'+q.leftDigits.join("")+' '+sign+' '+q.rightDigits.join("")+'</strong></p>'+
      '<div class="action-row place-signs">'+symbols.map(([symbol, glyph, label], i) =>
        '<button type="button" class="quiet-button" id="place-symbol-'+i+'" data-place-action="symbol" data-symbol="'+symbol+'" aria-label="'+glyph+' '+label+
        '" aria-pressed="'+(live.symbol === symbol)+'"'+(live.correct ? ' disabled' : '')+'>'+glyph+'</button>').join("")+'</div>';
  }

  function unitQuestion(q) {
    const counting = live.shown && live.level >= 2 && !live.correct;
    const groups = q.kind === "unitCount" ?
      q.counts.flatMap((n, i) => weights[i] < q.unit ? [] : Array(n).fill(weights[i]/q.unit)) :
      Array(Math.floor(q.groups/10)).fill(10).concat(q.groups%10 ? [q.groups%10] : []);
    const labels = q.kind === "unitCount" ? [names[q.place]+"の 数字", q.unit+"の まとまりは ぜんぶで 何こ"] :
      q.kind === "unitMath" ? ["百の まとまりは 何こに なった？", "ぜんぶで いくつ？"] : ["ぜんぶで いくつ？"];
    const showing = live.shown || live.correct;
    return (q.kind === "unitCount" ? '<div class="place-grid">'+q.counts.map((n,i) =>
      cell(q, i, '<strong>'+n+'</strong>')).join("")+'</div>' : "")+
      (showing ? '<div class="place-tens-groups" aria-label="'+q.unit+'の まとまりを かぞえる わく">'+
        groups.map((n,i) => {
          const visual = n > 10 ? '<span>'+q.unit+'が '+n+'こ</span>' : tile(weights.indexOf(q.unit)).repeat(n);
          const element = counting ? 'button' : 'div';
          return '<'+element+' class="'+(counting ? 'quiet-button' : 'place-tens-group')+' place-unit-group"'+
            (counting ? ' type="button" id="place-group-'+i+'" data-place-action="countGroup" data-tile="'+i+'" aria-label="'+q.unit+
              'の まとまり '+n+'こ" aria-pressed="'+live.marks.includes(String(i))+'"' : '')+'>'+visual+'</'+element+'>';
        }).join("")+'</div>' : "")+
      (counting ? '<p>'+live.marks.reduce((sum, i) => sum+groups[Number(i)], 0)+'こ かぞえた。'+
        (q.kind === "unitMath" ? " ここから "+Math.abs(q.change)+"こ "+(q.change > 0 ? "たそう。" : "ひこう。") : "")+'</p>' : "")+
      '<div class="place-actions-grid place-sum place-relative-input">'+labels.map((label, i) =>
        '<label class="place-cell'+(live.shown && live.focus === i ? ' place-guide' : '')+'">'+label+
        '<input id="place-amount-'+i+'" data-amount="'+i+'" type="text" inputmode="numeric" maxlength="4" value="'+live.amounts[i]+'"'+
        (live.correct ? " readonly" : "")+'></label>').join("")+'</div>';
  }

  function relativeAnswer(q) {
    const counting = live.shown && live.level >= 2 && !live.correct;
    const bundles = Array.from({ length: q.counts[0] }, () => 10);
    if (q.counts[1]) bundles.push(q.counts[1]);
    return '<p><strong>'+q.number+'</strong>　のこった ばら '+q.after[2]+'こ</p>'+
      '<div class="place-tens-groups" aria-label="ほどいた あとの 十の たば">'+bundles.map((n, i) => {
        const visual = tiles(n, 1, "");
        return counting ? '<button type="button" class="quiet-button" id="place-group-'+i+'" data-place-action="countGroup" data-tile="'+i+
          '" aria-label="十の たば '+n+'本の まとまり" aria-pressed="'+live.marks.includes(String(i))+'">'+visual+'</button>' :
          '<div class="place-tens-group">'+visual+'</div>';
      }).join("")+'</div>'+
      (counting ? '<p>'+live.marks.reduce((sum, i) => sum+bundles[Number(i)], 0)+'本 かぞえた</p>' : "")+
      '<div class="place-actions-grid place-sum place-relative-input">'+
      ["もとの 十のくらいの 数字", "十の たばは ぜんぶで 何本"].map((label, i) =>
        '<label class="place-cell'+(live.shown && live.focus === i ? " place-guide" : "")+'">'+label+
        '<input id="place-amount-'+i+'" data-amount="'+i+'" type="text" inputmode="numeric" maxlength="2" value="'+live.amounts[i]+'"'+
        (live.correct ? " readonly" : "")+'></label>').join("")+'</div>';
  }

  function nextExchange() {
    live.phase++;
    live.demo = 0;
    live.selected = [];
    live.marks = [];
    live.focus = null;
    live.shown = false;
    live.level = 0;
  }

  function render(focus) {
    const done = live.outcomes.length === stages[index].items.length;
    const q = done ? null : current();
    const lesson = host.querySelector("#place-body");
    if (q && transfersBundle(q) && !live.correct) live.selected = live.selected.filter(id=>id.startsWith(q.from+"-"));
    const introOn=showIntro(q);
    const progress=host.querySelector("#place-progress");
    progress.hidden=introOn;
    progress.textContent = done ? live.outcomes.length+"もん おわり" : (live.outcomes.length+1)+" / "+q.items.length;
    if (done) {
      const solo = live.outcomes.filter(item => !item.aids.length).length;
      const actions = live.outcomes.flatMap(item => item.actions);
      lesson.innerHTML = '<div class="complete"><h3 id="place-prompt" tabindex="-1">'+live.outcomes.length+'もん おわったね</h3>'+
        '<p>じぶんで '+solo+'もん　てだすけあり '+(live.outcomes.length-solo)+'もん</p>'+
        '<p>できた そうさ<br>じぶんで '+actions.filter(x => x === "solo").length+'かい　てだすけあり '+actions.filter(x => x === "support").length+'かい</p>'+
        '<div class="action-row"><button class="quiet-button" type="button" data-place-action="restart">もう いちど</button>'+
        (index+1 < stages.length ? '<a class="primary" href="#'+routeId+'/'+(index+2)+'">つぎの ステップ</a>' : '<a class="primary" href="#home">もくじへ</a>')+'</div></div>';
    } else if(introOn) {
      lesson.innerHTML=intro(q);
    } else {
      lesson.innerHTML = '<div class="question"><h3 id="place-prompt" tabindex="-1">'+prompt()+'</h3>'+body(q)+
        '<p id="place-result" class="result-slot"'+(live.correct ? ' data-kind="success"' : '')+'>'+message+'</p>'+
        '<form id="place-form" class="action-row">'+
        (canSpeak ? '<button class="quiet-button" type="button" data-place-action="read">よみあげ</button>' : "")+
        (live.correct ? '<button class="primary" id="place-next" type="button" data-place-action="next">つぎへ</button>' :
          '<button class="quiet-button" id="place-hint" type="button" data-place-action="hint" aria-controls="place-hint-text" aria-expanded="'+live.shown+'">'+
          (live.shown ? (live.level === 4 ? "ヒントを とじる" : "つぎの ヒント") : "ヒント")+'</button>'+
          (["exchange", "addOne"].includes(q.kind) ? "" : '<button class="primary" id="place-check" type="submit">たしかめる</button>'))+'</form>'+
        '<p id="place-hint-text" class="column-hint"'+(live.shown && !live.correct ? "" : " hidden")+'>'+
        (live.shown && !live.correct ? hint(q) : "")+'</p></div>';
      lesson.querySelectorAll("[data-amount]").forEach(input => input.setAttribute("form", "place-form"));
    }
    if (focus === "place-demo-next" && live.demo === 2 && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const arrival = lesson.querySelector(".place-demo-arrival");
      const source = lesson.querySelectorAll(".place-demo-grid .place-cell")[q.from];
      if (arrival && source) {
        const from = source.getBoundingClientRect(), to = arrival.getBoundingClientRect();
        const x = from.left + from.width/2 - to.left - to.width/2;
        arrival.animate([{ transform: "translateX("+x+"px)" }, { transform: "translateX(0)" }], { duration: 520, easing: "ease-in-out" });
      }
    }
    animateTransfer(lesson);
    const status = host.querySelector("#place-status");
    const announcement = message || (q && live.shown && !live.correct ? hint(q) : "");
    if (status.textContent !== announcement) status.textContent = announcement;
    if (focus) (host.querySelector("#"+focus) ?? host.querySelector("#place-prompt"))?.focus({ preventScroll: true });
    store();
  }

  let transferOrigin;
  function animateTransfer(lesson) {
    const origin = transferOrigin;
    transferOrigin = undefined;
    const result = lesson.querySelector(".place-transfer-arrival");
    if (!origin || !result || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const to = result.getBoundingClientRect();
    result.animate([
      {transform:"translate("+(origin.left+origin.width/2-to.left-to.width/2)+"px,"+
        (origin.top+origin.height/2-to.top-to.height/2)+"px) scale(.72)",opacity:.65},
      {transform:"translate(0,0) scale(1)",opacity:1}
    ],{duration:380,easing:"ease-out"});
  }

  function verify() {
    if (live.correct) return;
    const q = current();
    const wrongWidth = q.kind === "line" && q.anchor === undefined && Number(live.amounts[0]) !== q.step;
    if (q.kind === "compare") {
      [live.compared === q.different, live.symbol === q.symbol].forEach((correct, place) => {
        if (correct && !live.actions.some(action => action.place === place))
          live.actions.push({ place, result: live.level ? "support" : "solo" });
      });
    }
    const wrong = q.kind === "line" ? wrongWidth || !live.placed || live.tick !== q.tick :
      q.kind === "compare" ? live.compared !== q.different || live.symbol !== q.symbol : firstMismatch(q) >= 0;
    if (wrong) {
      if (q.kind !== "line" && q.kind !== "compare") live.focus = firstMismatch(q);
      useAid(Math.max(live.level, 1));
      const i = live.focus;
      message = q.kind === "compare" ? (live.compared !== q.different ?
        "左から、同じ くらいの 数字を くらべよう。" : "えらんだ くらいの 数字を 見て、しるしを たしかめよう。") :
        ["unitCount", "unitValue", "unitMath"].includes(q.kind) ?
          (q.kind === "unitCount" && i === 0 ? names[q.place]+"の 数字を そのまま 書こう。" : q.kind === "unitMath" && i === 0 ?
            "百の まとまりの 数で 計算しよう。" : "百や 十の まとまりと、ぜんぶの 数を たしかめよう。") :
        q.kind === "line" ? (wrongWidth ? "となりあう めもりの あいだを たしかめよう。" : !live.placed ? "さきに めもりに しるしを おこう。" :
        live.tick < q.tick ? "しるしより 右を さがそう。" : "しるしより 左を さがそう。") : q.kind === "relativeAnswer" ?
        (i === 0 ? "もとの 数の まんなかを たしかめよう。" : "百から ほどいた 十の たばも あわせよう。") :
        names[i]+"を たしかめよう。"+(q.kind === "digits" && !q.cardTask && q.counts[i] === 0 ? "まとまりが ない くらいだよ。" :
          q.kind === "sum" ? "まとまり 1この 大きさも たしかめよう。" : "");
      render("place-check");
      return;
    }
    if (q.kind !== "digits" && q.kind !== "compare") act();
    accept();
  }

  function accept() {
    live.correct = true;
    message = "できたね。";
    render("place-next");
  }

  function move(to, draggedDigit) {
    if (live.correct) return;
    const q = current();
    message = "";
    if (q.kind === "digits") {
      const digit = draggedDigit ?? live.card;
      if (q.cards && digit === null && live.digits[to] !== null) {
        live.digits[to] = null;
      } else if (digit === null) {
        message = "さきに 数字を えらぼう。";
      } else if (q.cards && live.digits.includes(digit)) {
        message = "その カードは、もう おいて あるよ。";
      } else if (q.cards && to === 0 && digit === 0) {
        message = "千のくらいには 0を おけないよ。";
        live.focus = 0;
        useAid(Math.max(1, live.level));
      } else {
        live.digits[to] = digit;
        live.card = null;
        if (digit === q.answer[to] && !live.actions.some(action => action.place === to)) {
          live.actions.push({ place: to, result: live.level ? "support" : "solo" });
        }
        if (live.focus === to && digit === q.answer[to]) live.focus = null;
      }
      render("place-to-"+to);
      return;
    }
    if (live.selected.some(id => !id.startsWith(q.from+"-"))) {
      message = weights[q.from]+"の まとまりだけを えらぼう。";
      live.focus = q.from;
    } else if (live.selected.length !== q.take) {
      message = transfersBundle(q) ? "いま "+live.selected.length+"こ。"+q.take+"こ えらぼう。" : "わくには "+q.take+"こ 入れよう。";
      live.focus = q.from;
    } else if (to !== q.to) {
      message = q.take === 10 ? "大きい まとまりに するよ。左の くらいへ。" : "小さい まとまりに するよ。右の くらいへ。";
      live.focus = q.to;
    } else {
      if (transfersBundle(q)) transferOrigin = host.querySelector(".place-transfer-pack")?.getBoundingClientRect();
      act();
      if (q.series === "relative" || (q.series === "boundary" && live.phase+1 < q.moves.length)) {
        nextExchange();
        message = "交かん できたね。";
        render("place-prompt");
      } else accept();
      return;
    }
    useAid(Math.max(1, live.level));
    render("place-to-"+to);
  }

  function click(event) {
    const button = event.target.closest("[data-place-action]");
    if (!button || button.getAttribute("aria-disabled") === "true") return;
    const action = button.dataset.placeAction;
    const place = Number(button.dataset.place);
    message = "";
    switch (action) {
      case "first-example":
        if(!showIntro(current()))return;
        live.firstExample=introStep()+1;
        render("place-prompt");
        say(host.querySelector("#place-prompt").textContent);
        return;
      case "read": say(prompt(), true); return;
      case "hint":
        if (live.shown && live.level === 4) live.shown = false;
        else useAid(live.shown ? live.level+1 : Math.max(1, live.level));
        break;
      case "example": useAid(4); live.demo = 0; render("place-demo-next"); return;
      case "demoBack":
        live.demo--;
        render(live.demo ? button.id : "place-demo-next");
        return;
      case "demoNext": live.demo = (live.demo+1)%3; break;
      case "compare": live.compared = place; break;
      case "symbol": live.symbol = button.dataset.symbol; break;
      case "select":
      case "mark": {
        const list = action === "select" ? live.selected : live.marks;
        const id = place+"-"+button.dataset.tile;
        const i = list.indexOf(id);
        if (i < 0) list.push(id);
        else list.splice(i, 1);
        if (action === "select") {
          live.focus = null;
          message = "わくに "+list.length+"こ。";
        } else message = names[place]+"を "+list.filter(id => id.startsWith(place+"-")).length+"こ かぞえた。";
        break;
      }
      case "add": live.added = true; act(); render("place-prompt"); return;
      case "countGroup": {
        const id = button.dataset.tile;
        live.marks = live.marks.includes(id) ? live.marks.filter(mark => mark !== id) : [...live.marks, id];
        break;
      }
      case "clear": live.selected = []; live.focus = null; break;
      case "card": live.card = Number(button.dataset.digit); break;
      case "drop": move(place); return;
      case "more": live.counts[place]++; break;
      case "less": live.counts[place]--; break;
      case "tick":
        if (current().anchor === undefined && live.shown && live.level >= 2 && Math.abs(Number(button.dataset.tick)-live.tick)>1) {
          message = "1めもりずつ うごかそう。";
          break;
        }
        live.tick = Number(button.dataset.tick);
        live.placed = true;
        break;
      case "left": live.tick--; live.placed = true; break;
      case "right": live.tick++; live.placed = true; break;
      case "next":
        live = newItem([...live.outcomes, { aids: live.aids, actions: live.actions.map(x => x.result ?? x) }]);
        render("place-prompt");
        host.querySelector(".lesson-panel").scrollIntoView({ block: "nearest" });
        say(prompt());
        return;
      case "restart": live = newItem(); live.firstExample=introCount(); render("place-prompt"); return;
    }
    const focus = action === "clear" ? host.querySelector("[data-place-action=select]")?.id : button.id;
    render(focus);
  }

  function route(container, unit, requested, speak, soundAvailable, focus) {
    host = container;
    say = speak;
    canSpeak = soundAvailable;
    course = courses[unit];
    routeId = unit;
    stages = course.stages;
    records = saved[unit];
    index = Math.min(stages.length-1, Math.max(0, requested ?? records.resume));
    names = namesFor(stages[index]);
    weights = weightsFor(stages[index]);
    live = records.stages[index] ?? newItem();
    message = live.correct ? "できたね。" : "";
    host.innerHTML = '<div class="place-lesson" style="--place-columns:'+names.length+'"><div class="unit-bar"><a class="back-link" href="#home">もくじ</a><h1>'+course.title+'</h1></div>'+
      '<section class="lesson-panel" aria-labelledby="stage-title"><div class="lesson-header"><h2 id="stage-title">'+stages[index].title+
      '</h2><div id="place-progress" class="progress"></div></div><div id="place-body"></div>'+
      '<p id="place-status" class="visually-hidden" role="status" aria-atomic="true"></p></section>'+
      '<details class="steps"><summary>やる ところを えらぶ</summary><div class="step-list">'+stages.map(({ title }, i) =>
        '<a class="step-button" href="#'+routeId+'/'+(i+1)+'"'+(i === index ? ' aria-current="step"' : '')+'>'+title+'</a>').join("")+'</div></details></div>';
    const view = host.firstElementChild;
    view.addEventListener("click", click);
    view.addEventListener("submit", event => { event.preventDefault(); verify(); });
    view.addEventListener("input", event => {
      const input = event.target;
      if (input.dataset.amount === undefined) return;
      input.value = input.value.replace(/[０-９]/g, c => String(c.charCodeAt(0)-0xff10)).replace(/[^0-9]/g, "");
      live.amounts[Number(input.dataset.amount)] = input.value;
      lessonSum();
      store();
    });
    ColumnWork.bindPlacement(view, (token, target) =>
      move(Number(target.dataset.place), token.dataset.digit === undefined ? undefined : Number(token.dataset.digit)),
      "[data-place-action=drop],[data-place-slot]");
    render(focus ? "place-prompt" : null);
    if (focus) say(host.querySelector("#place-prompt").textContent);
    return index;
  }

  function lessonSum() {
    const formula = host.querySelector(".place-sum + p");
    if (!formula) return;
    formula.textContent = live.amounts.map(n => n || "□").join(" ＋ ")+" ＝ □";
  }

  return { route, spoken: prompt, resumeIndex: unit => saved[unit].resume };
})();
