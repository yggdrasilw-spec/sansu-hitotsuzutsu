"use strict";

const GraphLesson = (() => {
  const { title, height, stages, problem, graphColumn, verdict, sortReview, sortReviewCount, tallyReview, tallyReviewCount,
    comparisonReview, comparisonReviewCount } = GraphData;
  const key = "sansu-hitotsuzutsu-graph-v1";
  const labels = { sort:"なかま分け", tally:"しるし", table:"ひょう", readTable:"グラフから ひょう", graph:"グラフ", compare:"くらべ方", expression:"しき", amount:"こたえ" };
  const storage = read();
  let view, stage, item, say, sound, message, demo, modelOpen;

  function read() {
    try {
      const saved = JSON.parse(LessonRuns.storage.getItem(key));
      if (saved?.stages && Number.isInteger(saved.resume)) return saved;
    } catch {}
    return { resume: 0, stages: {} };
  }

  function save() {
    storage.resume = stage;
    storage.stages[stage] = item;
    try { LessonRuns.storage.setItem(key, JSON.stringify(storage)); } catch {}
  }

  function fresh(outcomes = [], review = null) {
    const q = review ? reviewQuestion(review.index) : problem(stages[stage], Math.min(outcomes.length, stages[stage].rows.length-1));
    return { outcomes, step:0, sorted:q.pictures.map(() => null), marks:q.pictures.map(() => false),
      tallies:[0,0,0], numbers:["","",""], grid:q.counts.map(() => graphColumn(0)), answer:"", choice:null,
      level:0, open:false, error:null, checks:[], aids:[], mistakes:0 };
  }

  const reviews = {
    0:{key:"sort", question:sortReview, count:sortReviewCount, label:"べつの 絵で じぶんで 分ける"},
    1:{key:"tally", question:tallyReview, count:tallyReviewCount, label:"べつの 絵を じぶんで 数える"},
    5:{key:"comparison", question:comparisonReview, count:comparisonReviewCount, label:"べつの グラフで じぶんで くらべる"},
  };
  const reviewKey = () => reviews[stage]?.key+"Review";
  const visitsKey = () => reviews[stage]?.key+"Visits";
  const confirmationKey = () => reviews[stage]?.key+"Confirmation";
  const reviewQuestion = index => reviews[stage].question(index);
  const activeReview = () => item[reviewKey()];
  const pairedTally = () => stage===1 && phase()==="tally";

  function current() {
    if (activeReview()) return reviewQuestion(activeReview().index);
    return item.outcomes.length < stages[stage].rows.length ? problem(stages[stage], item.outcomes.length) : null;
  }

  const phase = () => stages[stage].phases[item.step];
  const nextReview = () => reviews[stage] && !activeReview() && !phase() ?
    Array.from({length:reviews[stage].count},(_,i)=>i).find(i=>!(item[visitsKey()]||[]).includes(i)) : undefined;
  const instruction = {
    sort: () => "絵を 1つ おして、同じ なかまの はこを おそう。絵を はこへ うごかしても いいよ。",
    tally: () => pairedTally()?"絵を 1つ おして、同じ なまえの 行の「＋」を おそう。":"絵を 1つずつ おして、同じ なかまの「＋」で しるしを 1本 書こう。",
    table: () => "なかまごとに 数えて、ひょうに 数を 書こう。",
    readTable: () => "グラフを 読んで、同じ 名まえの 行に 数を 書こう。",
    graph: () => "ひょうを 見て、同じ 名まえの ますに 下から 1つずつ おこう。",
    compare: q => "「"+q.names[q.pair[0]]+"」は「"+q.names[q.pair[1]]+"」より？",
    expression: q => (q.total ? "この 2つを あわせた 数" : "この 2つの ちがい") + "を もとめる しきを えらぼう。",
    amount: q => (q.total ? "この 2つを あわせると" : "この 2つの ちがいは") + " 何こ？",
  };

  function spoken() {
    const q = current();
    if (showIntro()) return introductions[stage].text[introStep()];
    return q && phase() ? q.subject+"。"+instruction[phase()](q) : "";
  }

  function button(action, id, title, options = "") {
    return '<button type="button" id="'+id+'" data-graph="'+action+'" '+options+'>'+title+'</button>';
  }

  function picture(q, kind) {
    return '<span aria-hidden="true" class="graph-icon">'+q.icons[kind]+'</span>';
  }

  function name(q, kind) {
    return picture(q,kind)+'<span>'+q.names[kind]+'</span>';
  }

  function focusTarget(q) {
    if (!item.open || !item.level) return -1;
    if (pairedTally() && item.pendingTally!=null && item.level>=2) return q.pictures[item.pendingTally];
    const { target } = item.error ?? verdict(q,phase(),item);
    return target ?? -1;
  }

  function pictures(q, mode, target, indices = q.pictures.map((_,i) => i)) {
    const sorted = mode === "sort";
    const editable = sorted || mode === "tally" || mode === "table";
    return '<div class="graph-pictures" role="group" aria-label="数える 絵">'+indices.map(i => {
      const kind = q.pictures[i];
      if (sorted && item.sorted[i] !== null) return "";
      const marked = item.marks[i];
      const guide = (sorted ? i === target : item.level >= 2 && kind === target) ? " graph-guide" : "";
      const pending = pairedTally() && item.pendingTally===i;
      const contents = picture(q,kind)+(marked && !sorted ? '<small aria-hidden="true">✓</small>' : "");
      return editable ? button(sorted ? "select" : "mark", "graph-picture-"+i, contents,
        'class="option graph-picture'+guide+(pending?" graph-tally-picked":"")+'" data-i="'+i+'" aria-label="'+q.names[kind]+'、絵 '+(i+1)+
        (pending?"、えらんだ":marked&&pairedTally()?"、かぞえた":"")+'" aria-pressed="'+(sorted ? item.selected === i : marked||pending)+'"'+(sorted ? ' data-work-drag' : '')) :
        '<span class="graph-picture">'+contents+'</span>';
    }).join("")+'</div>';
  }

  function sorting(q, target) {
    const remaining=item.sorted.filter(k=>k===null).length;
    const status=item.selected==null?"のこり "+remaining+"こ":q.names[q.pictures[item.selected]]+"を えらんだよ。どの はこ？";
    return '<div class="graph-sort-board" data-action-cue="tap">'+pictures(q,"sort",target)+
      '<p class="graph-sort-status" role="status">'+status+'</p><div class="graph-bins">'+q.names.map((label,k) => {
      const moved = q.pictures.map((kind,i) => item.sorted[i] === k ? button("undo","graph-undo-"+i,picture(q,kind),
        'class="quiet-button graph-picture'+(i === target ? " graph-guide" : "")+'" data-i="'+i+'" aria-label="'+label+'から '+q.names[kind]+'の 絵 '+(i+1)+'を もどす"') : "").join("");
      const guide = item.level >= 2 && q.pictures[target] === k ? " graph-guide" : "";
      return '<div class="graph-bin graph-drop-box'+guide+'" data-graph-bin data-i="'+k+'">'+button("sort","graph-bin-"+k,name(q,k),
        'class="option graph-category'+guide+'" data-i="'+k+'" aria-label="'+label+'の わくに おく"')+
        '<div class="graph-sorted">'+moved+'</div><div class="graph-drop-space" aria-hidden="true">ここへ</div></div>';
    }).join("")+'</div></div>';
  }

  function grouped(q,target) {
    return '<div class="graph-bins">'+q.names.map((label,k) => '<div class="graph-bin"><strong>'+label+'</strong>'+
      pictures(q,"table",target,item.sorted.flatMap((kind,i) => kind === k ? [i] : []))+'</div>').join("")+'</div>';
  }

  function field(id, value, label, attrs = "") {
    return '<input id="'+id+'" form="graph-form" inputmode="numeric" type="text" maxlength="2" value="'+value+
      '" aria-label="'+label+'" '+attrs+'>';
  }

  function table(q, mode, target, shown=q.counts, selected=[]) {
    return '<table class="graph-table"><thead><tr><th scope="col">なかま</th>'+
      (mode === "tally" || mode === "tallied" ? '<th scope="col">しるし</th>' : "")+
      (mode !== "tally" ? '<th scope="col">数（こ）</th>' : '')+
      '</tr></thead><tbody>'+q.names.map((label,k) => {
        const n = item.tallies[k];
        const marks = '<span class="graph-tallies" aria-label="しるし '+n+'本">'+
          '<span aria-hidden="true">'+("│".repeat(n) || "・")+'</span></span>';
        const controls = mode === "tally" ?
          button("minus","graph-minus-"+k,"−",'class="quiet-button" data-i="'+k+'" aria-label="'+label+'の しるしを けす"'+(n === 0 ? " disabled" : ""))+
          marks+button("plus","graph-plus-"+k,"＋",'class="quiet-button" data-i="'+k+'" aria-label="'+label+'に しるしを 書く"'+(n === 12 ? " disabled" : "")) : marks;
        return '<tr class="'+(target === k ? 'graph-guide ' : '')+(selected.includes(k) ? 'graph-column-picked' : '')+'"'+'><th scope="row">'+name(q,k)+'</th>'+
          (mode === "tally" || mode === "tallied" ? '<td><div class="graph-tally-row">'+controls+'</div></td>' : "")+
          (mode === "tally" ? "" : '<td>'+(mode === "read" ? shown[k] : field("graph-number-"+k,item.numbers[k],label+"の 数",'data-i="'+k+'"'))+'</td>')+'</tr>';
      }).join("")+'</tbody></table>';
  }

  function grid(q, edit, target, modelView, selectable=false) {
    const cells = edit ? item.grid : q.counts.map(n=>graphColumn(modelView==="empty"?0:n));
    const [a,b] = q.pair.map(k => q.counts[k]);
    const selected = selectable ? item.columns ?? [] : [];
    const highlightPair = !edit && (modelView==="pair"||modelView==="difference"||modelView==="total"||
      !modelView&&(phase() === "expression" || phase() === "amount" || phase() === "compare" && item.open));
    return '<table class="graph-grid'+(selectable?' graph-reading':'')+'"><caption>1ますに 1こ</caption><thead><tr><th scope="col">こ</th>'+
      q.order.map(k => '<th scope="col"'+(k === target || highlightPair && q.pair.includes(k) ? ' class="graph-guide"' : "")+'>'+
        (selectable ? button("column","graph-column-"+k,name(q,k),'class="quiet-button graph-column-select" data-i="'+k+'" aria-pressed="'+selected.includes(k)+'"') : name(q,k))+'</th>').join("")+
      '</tr></thead><tbody>'+Array.from({length:height}, (_, row) => {
        const i = height-1-row;
        return '<tr><th scope="row">'+(i+1)+'</th>'+q.order.map(k => {
          const filled = cells[k][i];
          const label = q.names[k]+"、下から "+(i+1)+"ます目";
          const guide = edit && item.level >= 2 && item.open && k === target && i === cells[k].findIndex((v,j) => v !== (j < q.counts[k]));
          const unmatched = highlightPair && !q.total && (modelView==="difference"||item.open&&item.level>=2) &&
            q.pair.includes(k) && filled && i >= Math.min(a,b);
          const included = modelView==="total" && filled && q.pair.includes(k);
          const css = 'class="graph-cell'+(filled ? " filled" : "")+(guide || unmatched || included ? " graph-guide" : "")+'"';
          return '<td'+(selected.includes(k)?' class="graph-column-picked"':"")+'>'+(edit ? button("cell","graph-cell-"+k+"-"+i,filled ? picture(q,k) : " ",
            css+' data-i="'+k+'" data-row="'+i+'" aria-label="'+label+'" aria-pressed="'+filled+'"') :
            '<span '+css+' aria-label="'+label+(filled ? "、1こ" : "、空")+'">'+(filled ? picture(q,k)+'<span class="visually-hidden">1こ</span>' : "")+'</span>')+'</td>';
        }).join("")+'</tr>';
      }).join("")+'</tbody><tfoot><tr><th scope="row">0</th>'+q.order.map(() => '<td></td>').join("")+'</tr></tfoot></table>';
  }

  function activity(q) {
    const mode = phase();
    const target = focusTarget(q);
    switch (mode) {
      case "sort": return sorting(q,target);
      case "tally": {
        const pending=item.pendingTally;
        const prompt=item.marks.every(Boolean)?"ぜんぶ 数えたよ。「たしかめる」を おそう。":
          pending==null?"まだ ✓ が ない 絵を えらぼう。":q.names[q.pictures[pending]]+"の 絵を えらんだよ。同じ 行に しるしを 1本。";
        return pictures(q,mode,target)+(pairedTally()?'<p class="graph-tally-instruction" role="status">'+prompt+'</p>':"")+table(q,mode,target);
      }
      case "table":
        return (stages[stage].phases.includes("tally") ? table(q,"tallied",target) :
          (stages[stage].phases.includes("sort") ? grouped(q,target) : pictures(q,mode,target))+table(q,mode,target));
      case "readTable": return '<p class="diagram-repair">'+(activeReview()?"名まえを おすと、れつに しるしを つけられるよ。":"グラフの 名まえを おすと、ひょうの 同じ 行が わかるよ。")+'</p>'+
        '<div class="graph-views">'+grid(q,false,target,undefined,true)+table(q,"table",target,q.counts,activeReview()?[]:item.columns)+'</div>';
      case "graph": return '<div class="graph-views">'+table(q,"read",target)+grid(q,true,target)+'</div>'+
        '<p class="diagram-repair">おいた ますは、もう一度 おすと けせるよ。</p>';
      case "compare":
        return (stage===5?'<p class="diagram-repair">くらべる 2つの 名まえを おすと、れつに しるしを つけられるよ。</p>':"")+
          '<div class="graph-views">'+(stage===5 ? grid(q,false,-1,undefined,true)+table(q,"read",-1,q.counts,activeReview()?[]:item.columns) :
          table(q,"read",-1)+grid(q,false,-1))+'</div>'+choices([
          ["more","多い"],["equal","同じ"],["less","少ない"]
        ]);
      case "expression":
        return grid(q,false,-1)+'<p class="graph-pair">'+q.pair.map(k => q.names[k]).join(" と ")+'</p>'+choices([
          ["+",q.operands[0]+" ＋ "+q.operands[1]],["−",q.operands[0]+" − "+q.operands[1]]
        ]);
      case "amount":
        return grid(q,false,-1)+'<p class="graph-pair">'+q.pair.map(k => q.names[k]).join(" と ")+'</p>'+
          '<label class="diagram-answer">こたえ '+field("graph-answer",item.answer,"こたえ")+' こ</label>';
    }
  }

  function choices(entries) {
    return '<div class="diagram-choices">'+entries.map(([value,label], i) => button("choice","graph-choice-"+i,label,
      'class="option diagram-choice" data-choice="'+value+'" aria-pressed="'+(item.choice === value)+'"')).join("")+'</div>';
  }

  function advice(q) {
    const mode = phase(), { code } = item.error ?? {};
    const tips = {
      sort:["絵の 形と、わくの 名まえを 見くらべよう。","点線の 絵を、同じ 絵が ついた わくへ うつそう。","わくに おいた 絵は、もう 一度 おすと もどせるよ。"],
      tally:pairedTally()?["えらんだ 絵と 同じ なまえの 行を 見よう。","同じ 行の ＋ を おすと、しるしが 1本、絵に ✓ が 1つ。","かぞえた 絵か、同じ 行の − を おすと、1つ分 もどせるよ。"]:
        ["しるしを つけた なかまの 行を 見よう。","絵に ✓ が 1つ ついたら、同じ 行に しるしを 1本。✓ が ある 絵は もう 数えないよ。","しるしは ＋ で 1本 ふえて、− で 1本 へるよ。絵の ✓ と 1つずつ つき合わせよう。"],
      table:["点線の 行の 名まえを 見て、同じ なかまだけ 数えよう。","数えた 絵に ✓ を つけると、同じ 絵を 2回 数えずに すむよ。しるしが ある ときは、1本ずつ 数えよう。","何も ない なかまも 行が あるよ。0こなら、数の らんに 0 と 書こう。"],
      readTable:["ひょうと グラフで、同じ 名まえを さがそう。","グラフは 下から 1ますずつ 数えるよ。","色が ついた いちばん 上の ますを 左の めもりと くらべよう。"],
      graph:["ひょうの 行と グラフの 上の 名まえを 見よう。","同じ 名まえの れつに、0の すぐ 上から すきまを あけずに おこう。","たとえば 2こなら、下から 1つ目と 2つ目。0こなら、どの ますにも おかないよ。"],
      compare:["聞かれた じゅんに、2つの 名まえを たしかめよう。","同じ たかさの ますを 下から 見くらべよう。上に はみ出す 分は あるかな。","2つの いちばん 上が 同じ たかさなら、数も 同じだよ。"],
      expression:q.total ? ["「あわせる」の ことばを 見よう。","2つの なかまの ますを、どちらも ぜんぶ 数えるよ。","あわせる ときは ＋ を つかうよ。"] :
        ["「ちがい」の ことばを 見よう。","下から ますを そろえて、はみ出した 分を 見よう。","ちがいは、多い 数から 少ない 数を ひくと わかるよ。"],
      amount:q.total ? ["聞かれた 2つの なかまを 見よう。","2つの 数を たそう。聞かれて いない なかまは 入れないよ。","ひとつの れつを 数えて、もう ひとつの れつの 分だけ 数えたそう。"] :
        ["聞かれた 2つの れつを 見よう。","下から くらべて、片方だけに ある ますを 数えよう。","2つが 同じ 数なら、はみ出す ますは 0こ だよ。"],
    };
    const repair = {
      sort:"はこに 入れた 絵と はこの しるしを 見くらべよう。ちがう 絵は おすと もどせるよ。",
      double:"同じ 絵を もう 一度 数えたか、しるしが 多く ないか、たしかめよう。",
      unmarked:"まだ ✓ が ついて いない 絵が あるよ。点線の 行の なかまを さがそう。",
      tally:"✓ を つけた 同じ なかまの 絵と、しるしの 本数を そろえよう。",
      zero:mode === "graph" ? "ひょうで 0この れつは、ますを ぜんぶ 空に するよ。" : "絵が ない なかまも 数を 書くよ。0こ だね。",
      gap:"ますの あいだが 空いて いるよ。0の すぐ 上から つめて おこう。",
      equal:stage===5?"2つの いちばん 上を 見よう。同じ たかさかな。":"2つの なかまを 下から そろえると、上の たかさも 同じだよ。",
      difference:"「ちがい」は ぜんぶの 数より、はみ出した 分を 見るよ。",
      total:"「あわせる」は、この 2つの 分を どちらも 数えるよ。",
    };
    return (item.level === 1 && repair[code]) || tips[mode][Math.min(item.level,3)-1];
  }

  const model = { names:["はた","かばん"], icons:["⚑","🎒"] };
  const introductions = {
    0:{counts:[2,1],order:[0,1],text:["はたの 絵を えらんで、同じ 名まえの わくに おこう。","はたが はたの わくに 入ったね。かばんは かばんの わくへ。"],buttons:["はたを 同じ わくに おく","れんしゅうへ"]},
    1:{counts:[2,1],order:[0,1],text:["はたの 絵を 1つ えらぶよ。","はたの 行に しるしを 1本。えらんだ 絵に ✓ が ついたね。","しるしは はた2本、かばん1本。数の らんにも 2と1を 書くよ。"],buttons:["はたの 行に 1本","のこりを 数えて ひょうへ","れんしゅうへ"]},
    2:{counts:[3,0],order:[0,1],text:["はたが3こ。かばんの わくには 何も ないよ。","かばんは 0こ。ひょうの 数の らんにも 0と 書くよ。"],buttons:["0を ひょうに 書く","れんしゅうへ"]},
    3:{counts:[1,3],order:[0,1],text:["ひょうで、かばんは3こ。グラフでも かばんの 名まえを 見つけよう。","かばんの れつに 下から3ます。はたは 下から1ます。"],buttons:["0の すぐ 上から おく","れんしゅうへ"]},
    4:{counts:[4,1],order:[1,0],text:["ひょうでは はたが 上。グラフでは はたは 右。名まえを そろえるよ。","はたの4こは 右の れつ。かばんの1こは 左の れつに おくよ。"],buttons:["同じ 名まえの れつに おく","れんしゅうへ"]},
    5:{counts:[2,2],order:[1,0],text:["右の はたは 2ます。ひょうで はたの 行を 見つけよう。","はたの 行に 2。かばんも 同じ 名まえの 行に 2を 書くよ。","上の ますが 同じ 高さ。はたと かばんは 同じ 数だね。"],buttons:["ひょうに 数を 書く","2つを くらべる","れんしゅうへ"]},
    6:{counts:[4,2],order:[0,1],text:["はた4こと かばん2こ。同じ 2つの れつでも、何を 聞かれたか 見よう。","ちがいは、下から そろえて はみ出した 2ます。","あわせた 数は、2つの れつの ますを ぜんぶ。"],buttons:["ちがいを 見る","あわせた 数を 見る","れんしゅうへ"]},
  };
  const introStep = () => item.intro ?? 0;
  function showIntro() {
    const selected=introductions[stage];
    return !activeReview() && selected && introStep()<selected.text.length && !item.outcomes.length && !item.step && !item.level &&
      item.choice===null && !item.answer && item.numbers.every(n=>!n) && item.grid.every(stack=>stack.every(v=>!v));
  }
  function sortSample(step) {
    const sampleCards=[0,1,0], placed=step===2?3:step;
    const card=(kind,i)=>'<span class="graph-picture graph-sample-card" data-sample-card="'+i+'">'+picture(model,kind)+'</span>';
    return '<div class="graph-intro-sort"><div class="graph-model-pictures" aria-label="まだ はこに 入って いない 絵">'+
      sampleCards.map((kind,i)=>i>=placed?card(kind,i):"").join("")+'</div>'+
      '<div class="graph-bins">'+model.names.map((_,k)=>'<div class="graph-bin"><strong>'+name(model,k)+
        '</strong><div class="graph-sorted">'+sampleCards.map((kind,i)=>i<placed&&kind===k?card(kind,i):"").join("")+
        '</div></div>').join("")+'</div></div>';
  }

  function introBoard() {
    const sample=introductions[stage], step=introStep(), [left,right]=sample.counts;
    const q={...model,counts:sample.counts,order:sample.order,pair:[0,1],total:stage===6&&step===2};
    const target=stage===2?1:stage===3?1:stage===4||stage===5&&step<2?0:-1;
    const showEmpty=!step&&(stage===3||stage===4);
    const mode=stage===6&&step?(q.total?"total":"difference"):showEmpty?"empty":stage===5&&step===2?"pair":"static";
    const notation=stage===6&&step?'<p class="diagram-instruction">'+(q.total?left+' ＋ '+right:left+' − '+right)+'</p>':"";
    const heading=stage===2?'<p class="graph-model-pictures" aria-label="はた3こ、かばんは空">'+picture(q,0).repeat(left)+'</p>':"";
    const tableValues=stage===2&&!step?[left,"…"]:stage===5&&!step?["",""]:sample.counts;
    const board=stage===0 ? sortSample(step) :
      stage===1 ? '<div class="graph-model-pictures" aria-label="はた2こ、かばん1こ">'+[0,0,1].map((k,i)=>
        '<span'+(!step&&i===0?' class="graph-tally-picked"':"")+'>'+picture(q,k)+(step===2||step===1&&i===0?" ✓":"")+'</span>').join("")+'</div>'+
        '<table class="graph-table graph-intro-tally"><thead><tr><th scope="col">なかま</th><th scope="col">しるし</th><th scope="col">数</th></tr></thead><tbody>'+
        q.names.map((_,k)=>{const count=step===2?q.counts[k]:step===1&&k===0?1:0;
          return '<tr><th scope="row">'+name(q,k)+'</th><td aria-label="'+count+'本">'+"│".repeat(count)+
            '</td><td>'+(step===2?q.counts[k]:"")+'</td></tr>';}).join("")+'</tbody></table>' :
      heading+'<div class="graph-views graph-intro-board">'+table(q,"read",target,tableValues)+grid(q,false,target,mode)+'</div>'+notation;
    return '<div class="question"><small>べつの 見本</small><h3 id="graph-prompt" tabindex="-1">'+sample.text[step]+'</h3>'+board+
      button("intro","graph-intro-next",sample.buttons[step],'class="primary" data-action-cue="action"')+'</div>';
  }

  const cards = [0,1,0];
  const demoText = [
    "はたと かばんの 絵を、1つずつ 数えるよ。",
    "はたが 1つ。はたの 行に しるしを 1本。",
    "かばんが 1つ。かばんの 行に しるしを 1本。",
    "もう 1つの はた。はたの 行に しるしを 1本 たすよ。",
    "しるしを 数えて、同じ 行の 数の らんに 書くよ。",
    "ひょうの 名まえを 見て、グラフの 同じ れつに 下から おくよ。",
  ];

  function demoBoard() {
    if (phase()==="sort") return '<div class="graph-demo" aria-label="なかま分けの べつの 見本"><p role="status">'+
      ["はたの 絵を 見つけよう。","はたを、同じ しるしの はこに うつすよ。","かばんは かばんの はこへ。残りの はたも 同じ はこへ。"][demo]+
      '</p>'+sortSample(demo)+'<div class="action-row">'+
      button("backDemo","graph-demo-back","まえ",'class="quiet-button"'+(!demo?" disabled":""))+
      button("nextDemo","graph-demo-next",demo===2?"もう 一度":"すすむ",'class="quiet-button"')+'</div></div>';
    return '<div class="graph-demo" aria-label="べつの 絵の 見本"><p role="status">'+demoText[demo]+'</p>'+
      '<div class="graph-model-pictures">'+cards.map((k,i) =>
        '<span id="graph-model-card-'+i+'"'+(i < demo ? ' class="counted"' : '')+'>'+picture(model,k)+'</span>').join("")+'</div>'+
      '<div class="graph-views"><table class="graph-table"><thead><tr><th scope="col">なかま</th><th scope="col">しるし</th><th scope="col">数</th></tr></thead><tbody>'+
      model.names.map((_,k) => '<tr><th scope="row">'+name(model,k)+'</th><td>'+
        cards.map((kind,i) => kind === k && i < demo ? '<span class="graph-model-mark" id="graph-model-mark-'+i+'">│</span>' : "").join("")+
        '</td><td id="graph-model-number-'+k+'">'+(demo >= 4 ? (k === 0 ? 2 : 1) : "")+'</td></tr>').join("")+
      '</tbody></table><table class="graph-grid graph-model-grid"><thead><tr><th scope="col">こ</th>'+[1,0].map(k => '<th scope="col">'+name(model,k)+'</th>').join("")+
      '</tr></thead><tbody>'+[2,1].map(n => '<tr><th scope="row">'+n+'</th>'+[1,0].map(k => {
        const placed = demo >= 5 && n <= (k === 0 ? 2 : 1);
        return '<td><span id="graph-model-cell-'+k+'-'+n+'" class="graph-cell'+(placed ? ' filled' : '')+'">'+(placed ? picture(model,k) : "")+'</span></td>';
      }).join("")+'</tr>').join("")+'</tbody><tfoot><tr><th scope="row">0</th><td></td><td></td></tr></tfoot></table></div>'+
      '<div class="action-row">'+button("backDemo","graph-demo-back","まえ",'class="quiet-button"'+(demo === 0 ? " disabled" : ""))+
      button("nextDemo","graph-demo-next",demo === 5 ? "もう 一度" : "すすむ",'class="quiet-button"')+'</div></div>';
  }

  function animateDemo() {
    if (phase()==="sort") return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const move = (from, to, delay = 0) => {
      const origin = view.querySelector(from).getBoundingClientRect();
      const dest = view.querySelector(to);
      const end = dest.getBoundingClientRect();
      const x = origin.x+origin.width/2-end.x-end.width/2, y = origin.y+origin.height/2-end.y-end.height/2;
      dest.animate([{ transform:"translate("+x+"px,"+y+"px)", opacity:.5 },
        { transform:"translate(0,0)", opacity:1 }], { duration:480, delay, fill:"backwards", easing:"ease-in-out" });
    };
    if (demo >= 1 && demo <= 3) move("#graph-model-card-"+(demo-1),"#graph-model-mark-"+(demo-1));
    if (demo === 4) {
      move("#graph-model-mark-2","#graph-model-number-0");
      move("#graph-model-mark-1","#graph-model-number-1",160);
    }
    if (demo === 5) {
      move("#graph-model-number-0","#graph-model-cell-0-1");
      move("#graph-model-number-0","#graph-model-cell-0-2",240);
      move("#graph-model-number-1","#graph-model-cell-1-1",480);
    }
  }

  function result(q) {
    const mode = stages[stage].phases.at(-1);
    const [a,b] = q.pair.map(k => q.names[k]);
    if (mode === "amount") return a+" と "+b+"。"+q.operands.join(q.total ? " ＋ " : " − ")+" ＝ "+q.amount+"こ。";
    if (mode === "compare") return q.relation === "equal" ? a+" と "+b+"は 同じ 数。" :
      a+"は "+b+"より "+(q.relation === "more" ? "多い。" : "少ない。");
    return q.names.map((name,k) => name+" "+q.counts[k]+"こ").join("、")+"。";
  }

  function sortRecap(q) {
    return '<div class="graph-bins graph-sort-recap">'+q.names.map((label,k)=>'<div class="graph-bin"><strong>'+name(q,k)+
      '</strong><div class="graph-sorted">'+picture(q,k).repeat(q.counts[k])+'</div></div>').join("")+'</div>';
  }

  function summary() {
    const solo = item.outcomes.filter(row => !row.aids.length).length;
    return '<div class="complete"><h3 id="graph-prompt" tabindex="-1">'+item.outcomes.length+'もん おわったね</h3>'+
      '<p>じぶんで '+solo+'もん　てだすけあり '+(item.outcomes.length-solo)+'もん</p>'+
      (reviews[stage]?'<p>べつの もんだいで じぶんで できた '+item.outcomes.filter(row=>row[confirmationKey()]?.independent).length+'もん</p>':"")+
      '<dl class="diagram-summary">'+stages[stage].phases.map((mode,i) => {
        const count = item.outcomes.filter(row => row.checks[i].result === "solo").length;
        return '<div><dt>'+labels[mode]+'</dt><dd>じぶんで '+count+'　てだすけあり '+(item.outcomes.length-count)+'</dd></div>';
      }).join("")+'</dl><div class="action-row">'+button("restart","graph-restart","もう 一度",'class="quiet-button"')+
      '<a class="primary" href="'+(stage+1 < stages.length ? '#graph/'+(stage+2)+'">つぎの ステップ' : '#home">もくじへ')+'</a></div></div>';
  }

  function render(focus, preventScroll = false) {
    const q = current(), mode = phase();
    const body = view.querySelector("#graph-body");
    const progress=view.querySelector("#graph-progress");
    progress.hidden=Boolean(showIntro());
    progress.textContent = q ?
      (item.outcomes.length+1)+" / "+stages[stage].rows.length : item.outcomes.length+"もん おわり";
    if (!q) body.innerHTML = summary();
    else if (showIntro()) body.innerHTML = introBoard();
    else body.innerHTML = '<div class="question"><h3 id="graph-prompt" tabindex="-1">'+q.subject+'</h3>'+
      (activeReview()?'<p>べつの もんだいで じぶんで たしかめよう。</p>':"")+
      (mode ? '<p class="diagram-instruction">'+instruction[mode](q)+'</p>'+activity(q) :
        (stage===0?sortRecap(q):"")+'<div class="graph-views">'+table(q,"read",-1)+(stage===0?"":grid(q,false,-1))+'</div><p>'+result(q)+'</p>')+
      '<p id="graph-result" class="result-slot"'+(!mode ? ' data-kind="success"' : '')+'>'+message+'</p>'+
      '<form id="graph-form" class="action-row">'+
      (sound && mode ? button("read","graph-read","よみあげ",'class="quiet-button"') : "")+
      (mode ? (!activeReview()?button("hint","graph-hint",item.open ? "ヒントを とじる" : "ヒント",
        'class="quiet-button" aria-controls="graph-support" aria-expanded="'+item.open+'"'):"")+
        (mode==="sort"?button("check","graph-check","たしかめる",'class="primary"'):'<button type="submit" id="graph-check" class="primary">たしかめる</button>') :
        (nextReview()===undefined?"":button("review","graph-"+reviews[stage].key+"-review",reviews[stage].label,'class="primary"'))+
        button("next","graph-next","つぎへ",nextReview()===undefined?'class="primary"':'class="quiet-button"'))+
      '</form><div id="graph-support" class="column-hint"'+(item.open && mode ? "" : " hidden")+'>'+
      (item.open && mode ? '<p>'+advice(q)+'</p>'+(item.level < 4 ?
        button("more","graph-more",item.level === 3 ? "べつの 絵の 見本" : "つぎの ヒント",'class="quiet-button"') : demoBoard()) : "")+
      '</div></div>';
    const modelHost = view.querySelector("#graph-example");
    modelHost.hidden=Boolean(showIntro()||activeReview());
    modelHost.querySelector("summary").textContent=mode==="sort"?"絵を はこへ うつす 見本":"絵が グラフに なる 見本";
    if (modelHost.open !== modelOpen) modelHost.open = modelOpen;
    modelHost.querySelector("#graph-model").innerHTML = modelOpen && !(mode && item.open && item.level === 4) ? demoBoard() : "";
    const status = view.querySelector("#graph-status");
    const announcement = message || (q && mode && item.open ? advice(q) : "");
    if (status.textContent !== announcement) status.textContent = announcement;
    if (focus) (view.querySelector("#"+focus+':not(:disabled)') ?? view.querySelector("#graph-prompt"))?.focus({preventScroll});
    save();
  }

  function aid(level) {
    item.level = level;
    if (!item.aids.some(a => a.phase === phase() && a.level === level)) item.aids.push({ phase:phase(), level });
  }

  function verify() {
    const q = current(), mode = phase();
    if (!q || !mode) return;
    const check = verdict(q,mode,item);
    if (check.code !== "ok") {
      if (activeReview()) {
        item.mistakes++;
        message=stage===0?(check.code==="missing"?"まだ はこに 入って いない 絵が あるよ。":"絵と はこの しるしを 見くらべよう。"):
          stage===5?(mode==="readTable"?"れつと 行の 名まえ、ますの 数を もう 一度 見よう。":"聞かれた 2つを もう 一度 くらべよう。"):
          "絵と しるし、ひょうの 数を もう 一度 たしかめよう。";
        render("graph-check");
        return;
      }
      item.error = check;
      if (check.code === "missing" || check.code === "unmarked" && !item.marks.some(Boolean) && !item.tallies.some(Boolean)) {
        message = {sort:"わくに まだ おいて いない 絵が あるよ。", tally:"絵を 数えて、しるしを 書こう。",
          table:"空いて いる らんにも 数を 書こう。", readTable:"空いて いる らんにも 数を 書こう。", compare:"どれか 1つ えらぼう。",
          expression:"しきを 1つ えらぼう。", amount:"こたえを 書こう。"}[mode];
      } else {
        item.mistakes++;
        item.open = true;
        aid(Math.max(item.level,1));
        message = advice(q);
      }
      const focus = check.target === undefined ? "graph-check" :
        mode === "table" || mode === "readTable" ? "graph-number-"+check.target :
        mode === "sort" ? (check.code === "missing" ? "graph-picture-" : "graph-undo-")+check.target : "graph-check";
      render(focus);
      return;
    }
    item.checks.push({ phase:mode, result:item.aids.some(a => a.phase === mode) ? "support" : "solo", mistakes:item.mistakes });
    item.step++;
    modelOpen = false;
    Object.assign(item,{ level:0, open:false, error:null, mistakes:0, choice:null,pendingTally:null,columns:[] });
    message = phase() ? labels[mode]+"が できたね。" : "できたね。";
    render(phase() ? "graph-prompt" : "graph-next");
    if (phase()) say(spoken());
  }

  function place(k, i = item.selected, keyboard = false) {
    if (phase() !== "sort" || !current()) return;
    if (i == null || item.sorted[i] !== null) {
      message = "さきに 絵を 1つ えらぼう。";
      render("graph-bin-"+k);
      return;
    }
    item.sorted[i] = k;
    item.selected = null;
    item.error = null;
    message = current().names[k]+"の わくに おいたよ。";
    const remaining=item.sorted.indexOf(null);
    render(keyboard ? (remaining<0?"graph-check":"graph-picture-"+remaining) : "graph-bin-"+k,!keyboard);
  }

  function tallyAction(q,action,k,keyboard) {
    const pending=item.pendingTally;
    const order=item.tallyOrder??q.pictures.flatMap((_,i)=>item.marks[i]?[i]:[]);
    item.error=null;
    let focus;
    if(action==="mark") {
      if(item.marks[k]) {
        const row=q.pictures[k];
        const rowOrder=order.filter(i=>item.marks[i]&&q.pictures[i]===row);
        const position=rowOrder.indexOf(k);
        if(position>=0 && position<item.tallies[row]) item.tallies[row]--;
        item.marks[k]=false;
        item.tallyOrder=order.filter(i=>i!==k);
        item.pendingTally=null;
      } else item.pendingTally=pending===k?null:k;
      focus="graph-picture-"+k;
    } else if(action==="plus") {
      focus="graph-plus-"+k;
      if(pending==null) message="先に、まだ ✓ が ない 絵を 1つ えらぼう。";
      else if(q.pictures[pending]!==k) {
        item.mistakes++;
        message="えらんだ 絵と、行の なまえを くらべよう。";
      } else {
        item.tallies[k]++;
        item.marks[pending]=true;
        item.tallyOrder=[...order,pending];
        item.pendingTally=null;
        if(keyboard) {
          const next=item.marks.indexOf(false);
          focus=next<0?"graph-check":"graph-picture-"+next;
        }
      }
    } else {
      const matched=order.filter(i=>item.marks[i]&&q.pictures[i]===k);
      if(item.tallies[k]<=matched.length && matched.length) {
        const last=matched[item.tallies[k]-1];
        item.marks[last]=false;
        item.tallyOrder=order.filter(i=>i!==last);
      }
      item.tallies[k]--;
      focus=item.tallies[k]?"graph-minus-"+k:"graph-plus-"+k;
    }
    render(focus,!keyboard);
  }

  function click(event) {
    const el = event.target.closest("[data-graph]");
    if (!el) {
      const box=event.target.closest("[data-graph-bin]");
      if (box) place(Number(box.dataset.i));
      return;
    }
    if (el.disabled) return;
    const { graph:action, i, row, choice } = el.dataset;
    const k = Number(i);
    let focus = el.id;
    let sampleOrigin;
    message = "";
    if(pairedTally() && ["mark","plus","minus"].includes(action)) return tallyAction(current(),action,k,event.detail===0);
    switch (action) {
      case "intro":
        if(!showIntro()) return;
        if(reviews[stage] && introStep()===0) {
          if(stage===0) sampleOrigin=view.querySelector('[data-sample-card="0"]')?.getBoundingClientRect();
          if(!item.aids.some(entry=>entry.phase===phase()&&entry.level===0)) item.aids.push({phase:phase(),level:0});
        }
        item.intro=introStep()+1; focus="graph-prompt"; break;
      case "read": say(spoken(),true); return;
      case "check": verify(); return;
      case "select": item.selected = item.selected === k ? null : k; break;
      case "sort": place(k,item.selected,event.detail===0); return;
      case "undo": item.sorted[k] = null; focus = "graph-picture-"+k; break;
      case "mark": item.marks[k] = !item.marks[k]; break;
      case "plus": item.tallies[k]++; if (item.tallies[k] === 12) focus = "graph-minus-"+k; break;
      case "minus": item.tallies[k]--; if (item.tallies[k] === 0) focus = "graph-plus-"+k; break;
      case "cell": item.grid[k][row] = !item.grid[k][row]; break;
      case "column": {
        const columns = item.columns ?? [];
        const limit = phase()==="compare" ? 2 : 1;
        item.columns = columns.includes(k) ? columns.filter(value=>value!==k) : [...columns,k].slice(-limit);
        if (phase()==="readTable" && !activeReview() && item.columns.length && !item.aids.some(a=>a.phase==="readTable"&&a.level===0)) {
          item.aids.push({phase:"readTable",level:0});
        }
        render(focus,event.detail!==0);
        return;
      }
      case "choice": item.choice = choice; break;
      case "hint":
        item.open = !item.open;
        if (item.open) aid(Math.max(item.level,1));
        break;
      case "more":
        aid(item.level+1);
        if (item.level === 4) { demo = 0; modelOpen = false; focus = "graph-demo-next"; }
        break;
      case "backDemo": demo--; if (!demo) focus = "graph-demo-next"; break;
      case "nextDemo":
        if(phase()==="sort" && demo===0) sampleOrigin=view.querySelector('.graph-demo [data-sample-card="0"]')?.getBoundingClientRect();
        demo=(demo+1)%(phase()==="sort"?3:6);break;
      case "review": {
        const index=nextReview();
        if (index===undefined) return;
        const review={index,checks:item.checks,aids:item.aids};
        const visits=[...(item[visitsKey()]||[]),index];
        item={...fresh(item.outcomes,review),intro:introductions[stage].text.length,[reviewKey()]:review,[visitsKey()]:visits};
        modelOpen=false;
        render("graph-prompt");
        return;
      }
      case "next": {
        if (phase()) return;
        const review=activeReview();
        const record=review?{checks:review.checks,aids:review.aids,
          [confirmationKey()]:{index:review.index,independent:item.checks.every(check=>!check.mistakes)}}:{checks:item.checks,aids:item.aids};
        const visits=item[visitsKey()];
        item=fresh([...item.outcomes,record]);
        if (visits) item[visitsKey()]=visits;
        modelOpen = false;
        focus = "graph-prompt";
        break;
      }
      case "restart": { const visits=item[visitsKey()]; item = fresh(); if(visits)item[visitsKey()]=visits; item.intro=3; modelOpen = false; focus = "graph-prompt"; break; }
    }
    if (["select","undo","mark","plus","minus","cell","choice"].includes(action)) item.error = null;
    render(focus);
    if (action === "hint" && item.open) view.querySelector("#graph-support").scrollIntoView({block:"nearest"});
    if (sampleOrigin && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const sample=view.querySelector((action==="nextDemo"?".graph-demo ":"")+'[data-sample-card="0"]');
      if(sample) {
        const end=sample.getBoundingClientRect();
        sample.animate([{transform:"translate("+(sampleOrigin.x-end.x)+"px,"+(sampleOrigin.y-end.y)+"px)"},
          {transform:"translate(0,0)"}],{duration:420,easing:"ease-in-out"});
      }
    }
    if (action === "nextDemo") animateDemo();
    if (action === "next" || action === "restart" || action === "intro") say(spoken());
  }

  function bindSortCheck() {
    let press;
    view.addEventListener("pointerdown",event=>{
      if(event.pointerType==="touch" && event.isPrimary && event.target.matches('[data-graph="check"]')) {
        press={id:event.pointerId,target:event.target,x:event.clientX,y:event.clientY};
      }
    });
    view.addEventListener("pointermove",event=>{
      if(press?.id===event.pointerId && Math.hypot(event.clientX-press.x,event.clientY-press.y)>9) press=null;
    });
    view.addEventListener("pointercancel",()=>{press=null;});
    view.addEventListener("pointerup",event=>{
      const tap=press;
      press=null;
      if(tap?.id!==event.pointerId || tap.target!==event.target) return;
      // Touch browsers can suppress the click following a completed card drag.
      event.preventDefault();
      tap.target.click();
    });
  }

  function route(host, requested, speak, canSpeak, focus) {
    stage = Math.min(stages.length-1,Math.max(0,requested ?? storage.resume));
    item = storage.stages[stage] ?? fresh();
    say = speak;
    sound = canSpeak;
    message = current() && !phase() ? "できたね。" : "";
    demo = 0;
    modelOpen = false;
    host.innerHTML = '<div class="graph-lesson"><div class="unit-bar"><a class="back-link" href="#home">もくじ</a><h1>'+title+
      '</h1></div><section class="lesson-panel" aria-labelledby="stage-title"><div class="lesson-header"><h2 id="stage-title">'+stages[stage].title+
      '</h2><div class="progress" id="graph-progress"></div></div><details class="graph-example" id="graph-example"><summary>絵が グラフに なる 見本</summary><div id="graph-model"></div></details>'+
      '<div id="graph-body"></div><p id="graph-status" class="visually-hidden" role="status" aria-atomic="true"></p>'+
      '</section><details class="steps"><summary>やる ところを えらぶ</summary><div class="step-list">'+stages.map(({title},i) =>
        '<a class="step-button" href="#graph/'+(i+1)+'"'+(i === stage ? ' aria-current="step"' : "")+'>'+title+'</a>').join("")+'</div></details></div>';
    view = host.firstElementChild;
    view.addEventListener("click",click);
    bindSortCheck();
    view.addEventListener("submit",event => { event.preventDefault(); verify(); });
    view.addEventListener("input",event => {
      const input = event.target;
      if (!input.matches("#graph-answer, input[data-i]")) return;
      input.value = input.value.normalize("NFKC").replace(/[^0-9]/g,"").slice(0,2);
      if (input.id === "graph-answer") item.answer = input.value;
      else item.numbers[input.dataset.i] = input.value;
      item.error = null;
      save();
    });
    view.querySelector("#graph-example").addEventListener("toggle",event => {
      if (modelOpen === event.target.open) return;
      modelOpen = event.target.open;
      if (modelOpen) {
        demo = 0;
        if (current() && phase()) {
          item.open = false;
          if (!item.aids.some(a => a.phase === phase() && a.level === 4)) item.aids.push({phase:phase(),level:4});
        }
      }
      render();
    });
    ColumnWork.bindPlacement(view,(token,slot) => place(Number(slot.dataset.i),Number(token.dataset.i)),"[data-graph-bin]");
    render(focus ? "graph-prompt" : null);
    if (focus) say(spoken());
    return stage;
  }

  return { route, spoken, resumeIndex: () => storage.resume };
})();
