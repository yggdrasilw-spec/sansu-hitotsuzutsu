"use strict";

const FoundationOperationsLesson = (() => {
  const key = "sansu-hitotsuzutsu-foundation-operations-v1";
  const same = (a,b) => a.length === b.length && [...a].sort((x,y)=>x-y).every((x,i)=>x === b[i]);
  const range = size => Array.from({length:size}, (_,i)=>i);
  const storyKey = q => [q.op,q.a,q.b].join(":");
  const storyFocus = q => q.op===2?"ずつ":q.op===1?"のこる":"合わせる";
  const storyAnswer = q => [q.a+q.b,q.a-q.b,q.a*q.b][q.op];
  const storyCheck = (q,pair) => {
    if (!pair) return q;
    const [a,b]=pair;
    const story=[
      "黄色い 花が "+a+"本、むらさきの 花が "+b+"本。二つを 合わせると 何本？",
      "シールが "+a+"まい。"+b+"まいを わたすと、何まい のこる？",
      "おさらが "+b+"まい。どの おさらにも、いちごが "+a+"こずつ あります。ぜんぶで 何こ？",
    ][q.op];
    return {...q,a,b,story};
  };
  function newStoryPair(q, items, results) {
    const seen = new Set([...items.map(storyKey),...results.map(row=>row.question)]);
    const start = q.op===1?10:2;
    const count = q.op===1?20:8;
    // Start near the current quantities, then try other pairs of the same operation.
    for (let shift=1;shift<=count;shift++) {
      const a = start+((q.a-start+shift)%count+count)%count;
      for (let extra=0;extra<8;extra++) {
        const b = 2+((q.b-2+extra)%8+8)%8;
        if (!seen.has(storyKey({op:q.op,a,b}))) return [a,b];
      }
    }
    return null;
  }
  const stripTarget = q => range(q.length).map(i=>q.start+i);
  const stripCovered = (q,pieces) => pieces.flatMap(p=>range(q.size).map(i=>p+i));
  const numbers = typeof GradeTwoNumberOperations === "undefined" ? null : GradeTwoNumberOperations;
  const isNumber = q => numbers?.handled(q);
  const curriculum = typeof CurriculumOperations === "undefined" ?
    (typeof module === "object" ? require("./curriculum-operations.js") : null) : CurriculumOperations;
  const upperCurriculum = typeof UpperCurriculumOperations === "undefined" ?
    (typeof module === "object" ? require("./upper-curriculum-operations.js") : null) : UpperCurriculumOperations;
  const middleCurriculum = typeof MiddleCurriculumOperations === "undefined" ?
    (typeof module === "object" ? require("./middle-curriculum-operations.js") : null) : MiddleCurriculumOperations;
  const direct = typeof DirectConditions==="undefined" ? (typeof module==="object" ? require("./direct-conditions.js") : null) : DirectConditions;
  const curriculumFor = q=>[curriculum,upperCurriculum,middleCurriculum,direct].find(subject=>subject?.handled(q));
  const directions=[["ひだり","まんなか","みぎ"],["まえ","まんなか","うしろ"],["うえ","まんなか","した"]];
  const correct = (q,d) => {
    const subject=curriculumFor(q);
    if(subject)return subject.correct(q,d);
    if(q.kind==="share") {
      const each=q.total/q.trays;
      return d.trays.length===q.trays && d.trays.every(count=>count===each) && Number(d.answers.each)===each;
    }
    if(q.kind==="relative") return d.answers.place===String(q.put) && d.answers.read===String(q.other);
    if (q.kind === "equation-part") return d.answers.part === String(q.unknown);
    if (q.kind === "sub-part") return d.answers.part === "1";
    if (q.kind === "same-number") return d.answers.op === (q.change > 0 ? "0" : "1");
    if (q.kind === "scene") {
      if (!q.options) return d.sceneStep === 3;
      const choice = q.options[d.sceneChoice];
      return d.sceneStep === 3 && Boolean(choice) && choice[0] === q.start && choice[1] === q.change;
    }
    if (isNumber(q)) return numbers.correct(q,d);
    if (q.kind === "operation") {
      const answer=storyAnswer(q);
      const placed=!d.storyGroups || same(d.storyGroups,range(q.b));
      return placed && d.answers.op===String(q.op) && d.answers.total===String(answer);
    }
    if (q.kind === "strip") {
      return same(stripCovered(q,d.pieces),stripTarget(q)) && d.answers.tiles === String(q.length/q.size);
    }
    if (q.kind === "area") {
      return same(d.tiles[0],q.left) && same(d.tiles[1],q.right) &&
        d.answers.compare === String(Math.sign(q.left.length-q.right.length));
    }
    const tokens = d.groups.flat();
    return d.groups.length === Math.floor(q.total/q.unit) &&
      d.groups.every(g=>g.length === q.unit) &&
      new Set(tokens).size === tokens.length && tokens.every(i=>i>=0 && i<q.total) &&
      d.answers.groups === String(Math.floor(q.total/q.unit)) &&
      d.answers.loose === String(q.total%q.unit);
  };

  const draft = (q,guided=false) => ({
    ...(isNumber(q)?{number:numbers.state(q,guided)}:{}),
    ...(curriculumFor(q)?{curriculum:curriculumFor(q).state(q)}:{}),
    pieces:q.pieces?.slice() || [], tiles:q.tiles?.map(row=>row.slice()) || [],
    trays:q.kind==="share" ? q.initial?.slice() || Array(q.trays).fill(0) : undefined,
    groups:[], selected:[], answers:{}, tried:false, done:false, help:false,
    ...(q.kind === "scene" ? {sceneChoice:null, sceneStep:0} : {}),
    ...(guided && q.kind==="operation" && q.op===2 ? {storyGroups:[]} : {}),
  });

  const read = () => {
    try { return JSON.parse(LessonRuns.storage.getItem(key)) || {}; } catch { return {}; }
  };

  const introductions={
    "g2-sort-groups": {
      text:["形を 見て、丸と 三角を べつの 皿に おこう。","同じ 形を 2こずつ。三角が 1こ のこっても、数に 入れるよ。"],
      diagrams:[["● ▲ ● ▲ ▲"],["丸　[ ●● ]","三角　[ ▲▲ ] ＋ ▲"]],
      action:"同じ 形の 皿に まとめる",
    },
    "g2-inverse-parts": {
      text:["4こと6こで、ぜんぶは10こ。場所を 入れかえても、ぜんぶは 同じ。","10こから6こを とると、入れかえる 前と 同じ 4こが のこるよ。"],
      diagrams:[["[ 4こ ] ＋ [ 6こ ] ＝ 10こ","[ 6こ ] ＋ [ 4こ ] ＝ 10こ"],["10こ − [ 6こ ] ＝ [ 4こ ]"]],
      action:"6この 部分を とる",
    },
    "g2-number-range": {
      text:["8より 大きくて、12より 小さい 数を さがそう。","8と12は 端なので 入らない。まん中の 10だけが、二つの 条件に 合うよ。"],
      diagrams:[["8　　10　　12"],["入らない 8　｜　入る 10　｜　入らない 12"]],
      action:"両方の 条件を たしかめる",
    },
    "g2-group-count": {
      text:["玉が 11こ。2こずつ まとめるよ。1こ のこったね。","今度は 3こずつ。くみの 数と ばらの 数は かわっても、ぜんぶは 11こ。"],
      diagrams:[["[●●] [●●] [●●] [●●] [●●] ＋ ●"],["[●●●] [●●●] [●●●] ＋ ●●"]],
      action:"3こずつに まとめ直す",
    },
    "g2-hundreds-rest": {
      text:["百の 箱が 1つ、十の たばが 2本、ばらが 3まい。","箱は 100。たばは 20。ばらは 3。ぜんぶを 合わせて 123まい。"],
      diagrams:[["百の 箱 × 1　｜　十の たば × 2　｜　ばら × 3"],["100 ＋ 20 ＋ 3 ＝ 123"]],
      action:"それぞれを 数で 書く",
    },
    "choose-operation": {
      text:["おさらが 3まい。1さらに 2こずつ おきます。","どの さらにも 2こずつ。2こが 3くみで、式は 2 × 3。"],
      action:"ほかの おさらにも おく",
    },
    "make-units": {
      text:["玉が 7こ。3こを えらぶと、1くみが できるよ。","もう一度 3こを まとめると 2くみ。くみに 入らない 玉は 1こ。"],
      diagrams:[["[●●●]　●●●●"],["[●●●] [●●●] ＋ ●"]],
      action:"もう 1くみ つくる",
    },
  };

  function route(app,id,speak,focus) {
    const lesson = FoundationOperationsData[id] || numbers.units[id] || curriculum.units[id] || upperCurriculum.units[id] || middleCurriculum.units[id] || direct?.units[id];
    const targeted=!!direct?.units[id];
    const pass = read()[id];
    const storyLesson = id==="choose-operation";
    const state = pass && Array.isArray(pass.results) &&
      (storyLesson?pass.results.filter(row=>!row.followUp).length:pass.results.length) <= lesson.items.length
      ? pass : {index:0,results:[],intro:0,draft:draft(lesson.items[0],true)};
    if(targeted&&LessonRuns.ordinal)state.repeated=true;
    const current = () => {
      const item=lesson.items[state.index];
      return item&&storyLesson?storyCheck(item,state.storyPair):item;
    };
    const panel = document.createElement("section");
    panel.className = "lesson-panel foundation-operations";
    panel.setAttribute("aria-labelledby","stage-title");
    app.replaceChildren(panel);
    const save = () => {
      try { LessonRuns.storage.setItem(key,JSON.stringify({...read(),[id]:state})); } catch {}
    };
    const button = (key,label,attrs="") => '<button type="button" data-action="'+key+'" '+attrs+'>'+label+'</button>';
    const toggle = (key,label,on) => button(key,label,'aria-pressed="'+on+'"');
    const input = (d,id,label,limit=2) => '<label>'+label+' <input data-answer="'+id+'" inputmode="numeric" maxlength="'+limit+'" value="'+
      (d.answers[id] || '')+'"></label>';

    function storyTrays(q,filled,active) {
      return '<div class="fo-story-trays" role="group" aria-label="同じ 数ずつ 入れる わく">'+range(q.b).map(i=>{
        const has=filled.includes(i);
        const label='<span>'+(i+1)+'つ目</span><span class="fo-story-dots" aria-hidden="true">'+
          (has?'<i></i>'.repeat(q.a):"")+'</span><strong>'+(has?q.a+"こ":"からっぽ")+'</strong>';
        return active?button("storytray-"+i,label,'aria-pressed="'+has+
          '" aria-label="'+(i+1)+'つ目の わく。'+(has?q.a+'こを もどす':q.a+'こを 入れる')+'"'):
          '<div class="fo-story-tray">'+label+'</div>';
      }).join("")+'</div>';
    }

    function makeNumberBoard(q, changed) {
      const chips = (count, tone="") => '<span class="fo-number-chips '+tone+'" aria-hidden="true">'+
        '<i></i>'.repeat(count)+'</span>';
      const taken = Math.abs(q.change);
      const left = changed && q.change < 0 ? q.start-taken : q.start;
      const extra = changed ? chips(taken,q.change < 0 ? "fo-number-away" : "fo-number-added") : "";
      const label = changed
        ? "台に "+(q.start+q.change)+q.unit+"。"+taken+q.unit+(q.change<0?"を 外に 出した。":"を 入れた。")
        : "台に "+q.start+q.unit+"。";
      return '<figure class="fo-number-board" role="img" aria-label="'+label+'">'+
        '<figcaption>'+label+'</figcaption>'+
        '<div class="fo-number-tray">'+chips(left)+(q.change>0?extra:"")+'</div>'+
        (q.change<0&&changed?'<div class="fo-number-out"><span>外に 出した 分</span>'+extra+'</div>':"")+
        '</figure>';
    }

    function makeNumberExample(step) {
      const sample={start:2,change:2,unit:"こ"};
      const larger={start:7,change:-3,unit:"こ"};
      const boards=[
        [sample,false,"台に 2こ。4こに するには、2こ 入れる。","2こ 入れる"],
        [sample,true,"2 ＋ 2 で 4こに なったよ。こんどは 7こから 4こに しよう。","7こから はじめる"],
        [larger,false,"台に 7こ。4こに するには、3こ 外に 出す。","3こ 外に 出す"],
        [larger,true,"7 − 3 でも 4こに なったよ。","れんしゅうへ"],
      ];
      const [q,changed,copy,action]=boards[step];
      return '<div class="question"><small>べつの 見本</small><p>'+copy+'</p>'+makeNumberBoard(q,changed)+
        button("intro",action,'class="primary" data-action-cue="action"')+'</div>';
    }

    const sceneParts = q => ["はじめに あった",q.change<0?"わたした":"もらった","いま ある"];
    const sceneAmounts = q => [q.start, Math.abs(q.change), q.start+q.change];

    function equationPart(q,d,demonstration=false,guided=false) {
      const labels=sceneParts(q);
      const amounts=sceneAmounts(q);
      const terms=amounts.map((n,i)=>i===q.unknown?"□":String(n));
      const equation=terms[0]+(q.change<0?" − ":" ＋ ")+terms[1]+" ＝ "+terms[2];
      const story="はじめに "+q.name+"が "+amounts[0]+q.unit+" ありました。"+
        amounts[1]+q.unit+(q.change<0?" わたして、":" もらって、")+"いま "+amounts[2]+q.unit+"です。";
      const model=demonstration || guided || d.help;
      const drawn=labels.map((label,i)=>{
        const unknown=i===q.unknown;
        const selected=demonstration?unknown:d.answers.part===String(i);
        const dots=model?'<span class="fo-equation-objects" aria-hidden="true">'+
          '<i></i>'.repeat(amounts[i])+'</span>':"";
        const copy='<span>'+label+'</span>'+dots;
        const aria=' aria-label="'+label+(model?"、"+amounts[i]+q.unit:"")+'"';
        return demonstration?'<span class="fo-equation-chapter"'+aria+' data-picked="'+unknown+'">'+copy+'</span>':
          button("quantitypart-"+i,copy,aria+' aria-pressed="'+selected+'"');
      }).join("");
      return '<p data-read-text>'+story+'</p><p class="fo-expression" data-read-question>'+equation+'</p>'+
        (demonstration?'<p>□は「'+labels[q.unknown]+'」かず。</p>':
          '<p data-action-cue="choose">□は どこの かず？ おはなしの ばめんを おそう。</p>')+
        '<div class="fo-equation-timeline" role="group" aria-label="はじめ、うごいた ぶん、いま">'+drawn+'</div>'+
        (!demonstration&&d.help?'<p>お話は、はじめ → うごいた ぶん → いま の じゅん。式の □が ある ばしょを 見よう。</p>':"");
    }

    function equationPartExample(step) {
      if(step>2) return "";
      const q={start:7,change:-3,unknown:step,name:"きのみ",unit:"こ"};
      return '<div class="question"><small>同じ おはなしの 見本</small>'+
        equationPart(q,{},true)+button("intro",step===2?"れんしゅうへ":"□の ばしょを かえる",
          'class="primary" data-action-cue="action"')+'</div>';
    }

    const subtractionText = {
      remain:["さいしょ","わたした あと","まだ ある ぶん","わたした 分は 下で からに なるよ。まだ ある 分を 見よう。"],
      difference:["多い さら","少ない さら","多い ぶん","上と 下を 1こずつ くらべよう。下に 相手が いない 分を 見よう。"],
      shortage:["めあて","いま","たりない ぶん","めあてと いまを 1こずつ くらべよう。下の からの ますを 見よう。"],
    };

    function subtractionBoard(q,selected,interactive) {
      const [top,bottom]=subtractionText[q.mode];
      const chips = (count, filled) => Array.from({length:count},()=>
        '<i class="'+(filled?"fo-sub-fill":"")+'"></i>').join("");
      const group = part => {
        const resultPart=part===1;
        const count=resultPart?q.whole-q.part:q.part;
        const stillThere = q.mode==="remain"?resultPart:!resultPart;
        const rows='<span class="fo-sub-cells" aria-hidden="true">'+chips(count,true)+
          '</span><span class="fo-sub-cells" aria-hidden="true">'+chips(count,stillThere)+'</span>';
        const aria=' aria-label="上は '+count+'。下は '+(stillThere?count:"から")+'。"';
        return interactive
          ? button("quantitypart-"+part,rows,aria+' aria-pressed="'+(selected===part)+'"')
          : '<div class="fo-sub-group"'+aria+' data-picked="'+(selected===part)+'">'+rows+'</div>';
      };
      return '<div class="fo-sub-board" role="group" aria-label="どの ぶんか くらべる 図">'+
        '<div class="fo-sub-labels"><span>'+top+'</span><span>'+bottom+'</span></div>'+
        (q.flip?[1,0]:[0,1]).map(group).join("")+'</div>';
    }

    function subtractionExample(step) {
      const modes=["remain","difference","shortage"];
      if(step>=modes.length*2) return "";
      const q={mode:modes[Math.floor(step/2)],whole:6,part:4,flip:step>=2};
      const [, , answer, guide]=subtractionText[q.mode];
      const shown=step%2===1;
      return '<div class="question"><small>べつの 見本</small><p>'+guide+'</p>'+
        subtractionBoard(q,shown?1:undefined,false)+
        (shown?'<p>6 − 4 ＝ 2。'+answer+'は 2こ。</p>':"")+
        button("intro",shown?(step===5?"れんしゅうへ":"つぎの 見本へ"):answer+'を 見る','class="primary" data-action-cue="action"')+'</div>';
    }

    function subtractionActivity(q,d) {
      const part=d.answers.part===undefined?undefined:Number(d.answers.part);
      return '<p data-read-text>'+q.story+'</p>'+
        '<p data-action-cue="choose">あてはまる ぶんを、図で えらぼう。</p>'+
        subtractionBoard(q,part,true)+(d.help?'<p>'+subtractionText[q.mode][3]+'</p>':"");
    }

    const numberExpression = q => q.start+(q.change>0?" ＋ ":" − ")+Math.abs(q.change)+" ＝ "+q.goal;

    function makeNumberActivity(q,d,guided) {
      const count = Math.abs(q.change);
      const help = guided || d.help;
      const actions = ["入れる","外に 出す"];
      const signs = ["＋","−"];
      const order = (q.change<0) === (q.goal%2===0) ? [1,0] : [0,1];
      const prompt = '<p data-read-text>'+q.noun+'を '+q.goal+q.unit+'に します。'+
        '台には '+q.start+q.unit+'。'+count+q.unit+(q.change>0?' 入れます。':' 外に 出します。')+'</p>';
      const board = help ? makeNumberBoard(q,Boolean(d.numberMoved))+
        button("numbermodel",d.numberMoved?"もとに もどす":count+q.unit+' '+actions[q.change>0?0:1],
          'aria-pressed="'+Boolean(d.numberMoved)+'"') : "";
      return prompt+board+'<p data-action-cue="choose">この おはなしに 合う 式を えらぼう。</p>'+
        '<div class="fo-entry" role="group" aria-label="しき">'+order.map(i=>
          toggle("operation-"+i,q.start+" "+signs[i]+" "+count+" ＝ □",d.answers.op===String(i))).join("")+'</div>';
    }

    function scene(q,d) {
      const verb = change => change < 0 ? "とった" : "たした";
      const [start,change] = q.options ? q.options[d.sceneChoice] || [] : [q.start,q.change];
      const expression = q.start+(q.change < 0 ? " − " : " ＋ ")+Math.abs(q.change);
      const direction = change < 0 ? "とる" : "たす";
      const story = q.options
        ? '<p>'+q.object+'の おはなしを えらぼう。</p><div class="fo-scene-choices">'+
          q.options.map(([first,next],i)=>toggle("scene-"+i,
            'はじめに '+first+'こ。'+Math.abs(next)+'こ '+verb(next)+'。',d.sceneChoice===i)).join("")+'</div>'
        : '<p>'+q.object+'の おはなしを つくろう。</p>';
      let board = "";
      if (start !== undefined) {
        const count = d.sceneStep === 1 ? start : start+change;
        if (d.sceneStep > 0) board = '<p class="fo-scene-count"><span aria-hidden="true">'+q.icon.repeat(count)+
          '</span> '+count+'こ</p>';
        const steps = [
          "はじめに "+start+"こ おく",
          Math.abs(change)+"こ "+direction,
          change < 0 ? "のこった かずを みる" : "ぜんぶの かずを みる",
        ];
        if (d.sceneStep < steps.length) board += button("act-scene",steps[d.sceneStep]);
        else board += '<p>はじめ '+start+'こ → '+Math.abs(change)+'こ '+verb(change)+' → '+count+'こ</p>';
      }
      return '<p class="fo-expression" data-read-question>'+expression+'</p>'+story+board;
    }

    function stripDiagram(q, pieces, columns = 10) {
      const width = 30;
      const lanes = [];
      const piecesSvg = [...pieces].sort((a,b)=>a-b).map(start=>{
        const available = lanes.findIndex(end=>end<=start);
        const lane = available<0 ? lanes.length : available;
        lanes[lane] = start+q.size;
        return '<rect class="fo-strip-piece" data-piece-start="'+start+'" x="'+(start*width+1)+'" y="'+
          (44+lane*21)+'" width="'+(q.size*width-2)+'" height="17" rx="3"/>';
      }).join("");
      const height = 45+21*Math.max(lanes.length,1);
      const legend = "おびは "+(q.start+1)+"ばんから "+(q.start+q.length)+"ばんまで。"+
        (pieces.length ? "こまを おいた ばんごうは "+[...pieces].sort((a,b)=>a-b).map(i=>i+1).join("、")+"。" : "まだ こまは ない。");
      const cells = range(columns).map(i=>'<path d="M'+(i*width)+' 21v'+(height-22)+'"/>'+
        '<text x="'+(i*width+width/2)+'" y="16">'+(i+1)+'</text>').join("");
      return '<svg class="fo-measure-strip" role="img" aria-label="'+legend+'" viewBox="-1 0 '+(columns*width+2)+' '+height+
        '"><rect class="fo-strip-grid" x="0" y="21" width="'+(columns*width)+'" height="'+(height-22)+'"/>'+
        '<rect class="fo-strip-target" x="'+q.start*width+'" y="22" width="'+q.length*width+'" height="17"/>'+
        cells+piecesSvg+'</svg>';
    }

    function activity(q,d) {
      const subject=curriculumFor(q);
      if(subject)return subject.activity(q,d,{button,toggle,input});
      if(q.kind==="share"){
        const left=q.total-d.trays.reduce((sum,count)=>sum+count,0);
        const example = state.index === 0 ? '<details><summary>わけかたの みほん</summary>'+
          '<p>はじめに おさら 1へ 1こ。つぎは おさら 2へ 1こ。</p>'+
          '<div class="fo-entry"><span class="fo-bundle">おさら 1　●</span><span class="fo-bundle">おさら 2　●</span></div>'+
          '<p>どちらも 1こ。まだ あれば、もういちど 1こずつ。</p></details>' : "";
        return example+'<p>'+q.name+'が '+q.total+'こ。'+q.trays+'まいの おさらに おなじ かずずつ おこう。</p>'+
          '<p aria-live="polite">まだ おいていない 数 '+left+'こ</p><div class="fo-entry">'+
          d.trays.map((count,i)=>'<fieldset><legend>おさら '+(i+1)+'　'+count+'こ</legend>'+
            '<span aria-hidden="true">'+("●".repeat(count)||"・")+'</span><div class="fo-entry">'+
            button("share-add-"+i,"1こ おく",(left===0?"disabled ":"")+'aria-label="おさら '+(i+1)+'に 1こ おく"')+
            button("share-back-"+i,"もどす",(count===0?"disabled ":"")+'aria-label="おさら '+(i+1)+'から 1こ もどす"')+
            '</div></fieldset>').join("")+'</div>'+
          '<div class="fo-entry">'+input(d,"each","おさら 1まいに 何こ？")+'</div>';
      }
      if(q.kind==="relative"){
        const words=directions[q.axis];
        const frame=["みんなと おなじ 向きで、こちらから 見ます。","足あとから 向こうへ すすむ 向きが まえ。","棚を 正面から 見ます。"][q.axis];
        const placed=Number(d.answers.place);
        const mark=(text,label,tone="")=>'<span role="img" class="fo-relative-mark '+tone+'" aria-label="'+label+'">'+text+'</span>';
        const board=words.map((word,i)=>'<div class="fo-relative-cell" role="group" aria-label="'+
          ([["ひだりの マス","まんなか","みぎの マス"],["足あとから とおい マス","まんなか","足あとに ちかい マス"],["棚の うえ","まんなか","棚の した"]][q.axis][i])+
          '">'+(i===1?mark("◇",q.anchor):"")+(i===q.other?mark("かご","かご"):"")+(i===placed?mark(q.marker,q.name,q.tone):"")+
          '</div>').join("");
        const first='<p>'+q.anchor+'の '+words[q.put]+'に、'+q.name+'を おこう。</p>';
        const read='<p>かごは、'+q.anchor+'から 見て どちら？</p>';
        const choices=(key,order)=>'<div class="fo-entry">'+order.map(i=>toggle(key+"-"+i,words[i],d.answers[key]===String(i))).join("")+'</div>';
        return '<p>'+frame+' <strong>◇が '+q.anchor+'。ここから みる。</strong></p>'+
          '<p data-action-cue="choose">おく ときは、もんだいの むきを みよう。かごの むきは、◇から かごを みて えらぼう。</p>'+
          '<div class="fo-relative'+(q.axis===0?" fo-relative-horizontal":"")+'">'+board+'</div>'+
          (q.axis===1?'<p>↑ すすむ　足あと</p>':"")+first+choices("place",[0,2])+read+choices("read",[2,0]);
      }
      if (q.kind === "scene") return scene(q,d);
      if (q.kind === "same-number") return makeNumberActivity(q,d,state.index===0);
      if (q.kind === "sub-part") return subtractionActivity(q,d);
      if (q.kind === "equation-part") return equationPart(q,d,false,state.index===0);
      if (isNumber(q)) return numbers.activity(q,d,{button,toggle,input});
      if (q.kind === "operation") {
        const labels=["たし算","ひき算","かけ算"], signs=["＋","−","×"];
        const selected=d.answers.op;
        const focus=storyFocus(q);
        const story='<p data-read-text>'+(d.storyAid&&d.help?q.story.replace(focus,"<mark>"+focus+"</mark>"):q.story)+'</p>';
        const placed=d.storyGroups;
        const filled=placed?.length===q.b;
        const cue=filled?"できた 図に 合う 計算を えらぼう。":
          "わくを おして、"+q.a+"こずつ 入れよう。もういちど おすと もどるよ。";
        const model=placed?'<p data-action-cue="'+(filled?"choose":"tap")+'">'+cue+'</p>'+
          storyTrays(q,placed,true):"";
        if(placed&&!filled) return story+model;
        return story+model+'<div class="fo-entry" role="group" aria-label="計算の しゅるい">'+
          labels.map((label,i)=>toggle("operation-"+i,label,selected===String(i))).join("")+'</div>'+
          (selected===undefined?"":'<div class="fo-entry"><p aria-label="えらんだ 式">'+q.a+' '+signs[Number(selected)]+
            ' '+q.b+' ＝ □</p>'+input(d,"total","こたえ")+'</div>');
      }
      if (q.kind === "strip") {
        const sample = state.index===0 && !d.tried ? '<figure class="fo-strip-board fo-strip-sample">'+
          '<figcaption>みほん。1と 3の ボタンで、こまの はしを つなぐ。</figcaption>'+
          stripDiagram({start:0,length:4,size:2},[0,2],4)+'</figure>' : "";
        return sample+'<p>おびの 長さを、'+q.size+'マスの こまで はかろう。</p>'+
          '<figure class="fo-strip-board">'+stripDiagram(q,d.pieces)+
          '<figcaption>うえは おび。したは おいた こま。</figcaption></figure>'+
          '<p id="fo-strip-start-instruction" data-action-cue="action">おきはじめる ばんごうの ボタンを おそう。もういちど おすと はずせるよ。</p>'+
          '<div class="fo-starts">'+range(11-q.size).map(i=>button("piece-"+i,String(i+1),
            'aria-pressed="'+d.pieces.includes(i)+'" aria-describedby="fo-strip-start-instruction" aria-label="'+
            (i+1)+'ばんから こまを おく・はずす"')).join("")+'</div>'+
          '<div class="fo-entry">'+input(d,"tiles","つかった こまは 何まい？")+'</div>';
      }
      if (q.kind === "area") {
        const boards = [q.left,q.right].map((target,b)=>{
          const name = ["あ","い"][b];
          return '<fieldset><legend>'+name+'</legend><div class="fo-grid">'+range(9).map(i=>{
            const filled = d.tiles[b].includes(i);
            const nameForCell = name+'の '+(i+1)+'。'+(target.includes(i)?"いろの マス":"白い マス")+(filled?"、しかくあり":"、しかくなし");
            return button("tile-"+b+"-"+i,filled?"■":target.includes(i)?"◇":"・",'aria-label="'+nameForCell+'" aria-pressed="'+filled+'" data-on="'+target.includes(i)+'"');
          }).join("")+'</div></fieldset>';
        }).join("");
        return '<p>◇が いろの マス。おして ■を おこう。もういちど おすと もどせるよ。</p><div class="fo-boards">'+boards+
          '</div><p>どちらが ひろい？</p><div class="fo-entry">'+
          [[1,"あ"],[-1,"い"],[0,"おなじ"]].map(([value,label])=>toggle("compare-"+(value+1),label,d.answers.compare===String(value))).join("")+'</div>';
      }
      const used = new Set(d.groups.flat());
      return '<p>'+q.total+'この 玉を、'+q.unit+'こずつの くみに しよう。</p><div class="fo-tokens">'+
        range(q.total).filter(i=>!used.has(i)).map(i=>button("token-"+i,"●",'aria-label="玉 '+(i+1)+'" aria-pressed="'+d.selected.includes(i)+'"')).join("")+
        '</div><div class="fo-entry">'+button("bundle","えらんだ 玉を くみにする")+
        (d.groups.length?button("unbundle","さいごの くみを もどす"):"")+'</div>'+
        '<p>できた くみ</p><div class="fo-entry">'+d.groups.map(g=>'<span class="fo-bundle" aria-label="玉 '+g.length+'この くみ">'+g.map(()=>"●").join("")+'</span>').join("")+
        '</div><div class="fo-entry">'+input(d,"groups","何くみ？")+input(d,"loose","ばらは 何こ？")+'</div>';
    }

    function storyHelp(q,d) {
      const words=[
        "二つを「合わせる」とき。二つの 花の まとまりを ならべよう。",
        "「のこる」とき。はじめの 数から、わたす 分を とって みよう。",
        "「ずつ」の 前が 一つ分。いくつの くみに 同じ 数が あるか 見よう。",
      ][q.op];
      const action=["二つの まとまりを ならべる","わたす 分を とる","同じ 数ずつ 入れる"][q.op];
      const dots = n=>'●'.repeat(Math.max(n,0));
      const model=[
        '<div class="fo-entry"><span class="fo-bundle">'+q.a+'本 '+dots(q.a)+'</span><span class="fo-bundle">'+q.b+'本 '+dots(q.b)+'</span></div>',
        '<div class="fo-entry"><span class="fo-bundle">まだ ある分 '+dots(q.a-q.b)+'</span><span class="fo-bundle">わたした分 <s>'+dots(q.b)+'</s></span></div>',
        storyTrays(q,range(q.b),false),
      ][q.op];
      return '<div class="question" id="fo-story-help"><p>'+words+'</p>'+
        (d.storyModel?model:button("storymodel",action,'data-action-cue="action"'))+'</div>';
    }

    function introduction() {
      if(targeted)return state.index===0?direct.intro(id,state.intro,button):"";
      const model=introductions[id], step=state.intro;
      if(id==="make-same-number" && step<4) return makeNumberExample(step);
      if(id==="which-subtraction-part") return subtractionExample(step);
      if(id==="which-equation-part") return equationPartExample(step);
      if(!model||state.index!==0||!(step<2)) return "";
      return '<div class="question"><small>べつの 見本</small><p>'+model.text[step]+'</p>'+
        (id==="choose-operation"?storyTrays({a:2,b:3},step?[0,1,2]:[0],false):
          model.diagrams[step].map(line=>'<p class="fo-expression">'+line+'</p>').join(""))+
        button("intro",step?"れんしゅうへ":model.action,'class="primary" data-action-cue="action"')+'</div>';
    }

    function render(focusTarget, message="") {
      const example=introduction();
      const q = current();
      const d = state.draft;
      const results = state.results;
      panel.dataset.reviewState = example ? "example" : !q ? "results" : d.done ? "correct" :
        d.help ? "hint" : d.tried ? "incorrect" : "question";
      panel.dataset.reviewProblem = q ? String(q.id || "item-" + (state.index + 1)) : "";
      panel.dataset.reviewStep = example ? "example-" + (state.intro + 1) : "1";
      const firstCorrect = results.filter(row=>row.observation==="first-independent").length;
      panel.innerHTML = '<a class="back-link" href="#home">もくじへ</a><h2 tabindex="-1" id="stage-title">'+lesson.title+'</h2>'+
        (example || (q ? '<p>'+ (targeted&&d.curriculum.assisted?"ヒントを 使った 問題":targeted&&state.repeated?"もう一度":state.index===0 ? "やってみよう" : "じぶんで たしかめよう")+
          ' '+(state.index+1)+' / '+lesson.items.length+(state.storyPair?'　別の 問題':'')+'</p>' +
          (d.done ? (q.kind==="same-number"?'<p class="fo-expression">'+numberExpression(q)+'</p>':"")+button("next",d.storyAid&&newStoryPair(q,lesson.items,results)?"別の 問題を 自分で":"つぎへ","class=\"primary\"") :
          activity(q,d)+(targeted?button("hint",d.help?"ヒントを とじる":"ヒント",'aria-expanded="'+d.help+'"'):(q.kind==="equation-part"||q.kind==="sub-part"||q.kind==="same-number"?state.index>0||q.kind==="equation-part":state.index===0||storyLesson&&d.storyIssue)?button("hint","ヒント",'aria-expanded="'+d.help+'"'):"")+
          (targeted?"":d.help&&(q.kind==="same-number"||q.kind==="sub-part"||q.kind==="equation-part")?"":d.help&&d.storyAid?storyHelp(q,d):d.help?'<p>'+ (d.storyGroups?"どの わくにも 同じ 数が 入るよ。1わくの 数と、わくの 数を 見よう。":lesson.hint)+'</p>'+(q.kind==="strip" && d.tried ?
            '<figure class="fo-strip-board fo-strip-sample">'+stripDiagram({start:0,length:4,size:2},[0,2],4)+
            '<figcaption>みほん。こまの はしと はしを そろえる。</figcaption></figure>' : ""):"")+(d.done||d.storyGroups&&d.storyGroups.length!==q.b?"":button("check","たしかめる",'class="primary"'))) :
          targeted&&state.repeated?'<p data-stage-complete>同じ 問題の 練習が できました。自力の 記録は ふえません。</p>'+button("dcrepeat","同じ 問題を もう一度"):'<p data-stage-complete>自力で 一度目に できた 新しい 問題 '+firstCorrect+' / '+(lesson.items.length-1)+'</p>'+
          (targeted?"<p>見本の あとの 練習 1問は 自力の 数に 入れません。ヒントつき "+results.filter(r=>r.observation==="supported").length+"問</p>"+button("dcrepeat","同じ 問題を もう一度"):"")+(results.some(r=>r.observation==="retry")?'<p>やり直して できた 問題も あります。</p>':"")))+
        '<p id="fo-status" role="status">'+message+'</p>';
      if (focusTarget) {
        const control=panel.querySelector(focusTarget);
        (control&&!control.disabled?control:panel.querySelector("#stage-title")).focus({preventScroll:true});
      }
    }

    const toggleIndex = (list,i) => list.includes(i) ? list.filter(x=>x!==i) : [...list,i];
    panel.addEventListener("input", event => {
      const name = event.target.dataset.answer;
      if (!name) return;
      const value = event.target.value.normalize("NFKC").replace(/[^0-9]/g,"").slice(0,event.target.maxLength);
      state.draft.answers[name] = value;
      if(value!==event.target.value) event.target.value = value;
      save();
    });
    panel.addEventListener("submit", event=>event.preventDefault());
    panel.addEventListener("click", event => {
      const action = event.target.closest("button[data-action]")?.dataset.action;
      if (!action) return;
      if(targeted&&action==="dcrepeat"&&!current()){
        state.index=0;state.intro=0;state.originalResults??=state.results;state.results=[];state.repeated=true;state.draft=draft(current(),true);save();render("#stage-title");return;
      }
      if(action==="intro"&&introduction()){
        state.intro++;
        save();
        render(introduction()?'[data-action="intro"]':'#stage-title');
        return;
      }
      const [op,first,second] = action.split("-");
      const i = Number(first);
      const d = state.draft;
      const q = current();
      let message = "";
      let focusTarget = '[data-action="'+action+'"]';
      if (op==="scene") {
        if (d.sceneChoice!==i) {
          d.sceneChoice = i;
          d.sceneStep = 0;
        }
      }
      if (op==="act" && second===undefined && first==="scene") {
        d.sceneStep++;
        focusTarget = d.sceneStep===3 ? '[data-action="check"]' : '[data-action="act-scene"]';
      }
      if (op==="storytray" && d.storyGroups && Number.isInteger(i) && i>=0 && i<q.b) {
        d.storyGroups = toggleIndex(d.storyGroups,i);
        delete d.answers.op;
        delete d.answers.total;
        message = (i+1)+"つ目の わく。"+(d.storyGroups.includes(i)?q.a+"こ 入れたよ。":q.a+"こ もどしたよ。");
      }
      if (op==="operation" && d.answers.op!==String(i)) {
        d.answers.op=String(i);
        delete d.answers.total;
      }
      if (q.kind==="share" && op==="share" && Number.isInteger(Number(second))) {
        const tray=Number(second);
        const count=d.trays[tray];
        if (count!==undefined && first==="add" && d.trays.reduce((sum,n)=>sum+n,0)<q.total) d.trays[tray]++;
        if (count>0 && first==="back") d.trays[tray]--;
        if (d.trays[tray]!==count) {
          delete d.answers.each;
          if (first==="add" && d.trays.reduce((sum,n)=>sum+n,0)===q.total) focusTarget='input[data-answer="each"]';
          else if(first==="back"&&d.trays[tray]===0) focusTarget='[data-action="share-add-'+tray+'"]';
        }
      }
      if (q.kind==="relative" && (op==="place" || op==="read") && (i===0 || i===2)) {
        if (d.tried && d.answers[op]!==String(i)) d.help=false;
        d.answers[op]=String(i);
      }
      if (op==="piece") {
        const removing = d.pieces.includes(i);
        d.pieces = toggleIndex(d.pieces,i);
        message = (i+1)+"ばんからの こまを "+(removing?"はずしたよ。":"おいたよ。");
      }
      if (op==="tile") d.tiles[i] = toggleIndex(d.tiles[i],Number(second));
      if (op==="compare") d.answers.compare = String(i-1);
      if (op==="token") d.selected = toggleIndex(d.selected,i);
      if (op==="bundle") {
        if (d.selected.length===q.unit) {
          d.groups.push(d.selected);
          d.selected = [];
          message = "くみが 一つ できたよ。";
        } else {
          message = "えらんだ 玉は "+d.selected.length+"こ。"+q.unit+"こで 一くみに しよう。";
        }
      }
      if (op==="unbundle") d.groups.pop();
      if (isNumber(q)) numbers.act(q,d,op,i,second);
      if (q.kind==="number-sort-groups"&&op==="sortput") {
        const next=q.cards.split("").findIndex((_,card)=>d.number.sorted[card]===undefined);
        focusTarget=next<0?'[data-action="sortgroup-'+i+'"]:not(:disabled), input[data-answer="sum"]':'[data-action="sortpick-'+next+'"]';
      }
      if (q.kind==="number-inverse"&&op==="inverse") {
        focusTarget=i===1?'input[data-answer="forward"]':i===2?'input[data-answer="swapped"]':'input[data-answer="remain"]';
      }
      const subject=curriculumFor(q);
      if(subject){
        const change=subject.act(q,d,op,subject===curriculum?i:first,second);
        if(change.message)message=change.message;
        if(change.focus)focusTarget=change.focus;
      }
      if (op==="quantitypart" && (q.kind==="sub-part"||q.kind==="equation-part")) d.answers.part = String(i);
      if (op==="numbermodel" && q.kind==="same-number") {
        d.numberMoved = !d.numberMoved;
        message = "台に "+(d.numberMoved?q.goal:q.start)+q.unit+"。";
      }
      if (op==="hint") {
        d.help = !d.help;
        if (storyLesson&&state.index>0&&d.help) d.storyAid = true;
        if ((q.kind==="same-number" || q.kind==="sub-part" || q.kind==="equation-part") && d.help) d.numberSupport = true;
      }
      if (op==="storymodel" && d.storyAid) {
        d.storyModel = true;
        focusTarget='button[data-action="hint"]';
      }
      if (op==="check" && !d.done) {
        if (correct(q,d)) {
          d.done = true;
          const observation=targeted&&state.repeated?"repeat":state.index===0?"practice":d.storyAid||d.numberSupport||targeted&&d.curriculum.assisted?"supported":d.tried?"retry":"first-independent";
          state.results.push({item:state.index,observation,
            ...(targeted?{assisted:d.curriculum.assisted,corrected:d.tried,repeated:!!state.repeated}:{}),
            ...(storyLesson?{question:storyKey(q),...(state.storyPair?{followUp:true}:{})}:{})});
          focusTarget = '[data-action="next"]';
          message = q.kind==="same-number"?numberExpression(q)+"。できたよ。":
            q.kind==="sub-part"?subtractionText[q.mode][2]+"が えらべたよ。":
            q.kind==="equation-part"?"□は「"+sceneParts(q)[q.unknown]+"」かず。できたよ。":"できたよ。";
        } else {
          const asked = subject ? subject.fields(q) : (q.kind==="sub-part" || q.kind==="equation-part") ? ["part"] : q.kind==="same-number" ? ["op"] : q.kind==="operation" ? ["op","total"] : q.kind==="share" ? ["each"] : q.kind==="relative" ? ["place","read"] : isNumber(q) ? numbers.fields(q) : q.kind==="bundle" ? ["groups","loose"] : q.kind==="area" ? ["compare"] : ["tiles"];
          const incomplete = q.kind==="scene" ? d.sceneStep < 3 : asked.some(name=>!d.answers[name]);
          if (targeted) {
            if(incomplete)d.curriculum.assisted=true;
            else d.tried=true;
            message=direct.advice(q,d);
          } else if (q.kind==="number-range" && q.cards.some((_,i)=>!d.number.cards[i])) {
            message = "どの カードも、入るか 入らないかを えらぼう。";
          } else if (incomplete) {
            message = q.kind==="scene" ? "おはなしを さいごまで うごかそう。" : "こたえを 入れてから たしかめよう。";
          } else {
            d.tried = true;
            if(storyLesson&&state.index>0) d.storyIssue=d.answers.op!==String(q.op)?"operation":"number";
            message = q.kind==="equation-part"?"式の □は、はじめ・うごいた ぶん・いまの どこかな。":
              q.kind==="sub-part"?"上と 下を くらべて、どの ぶんか えらび直そう。":
              q.kind==="same-number"?"台の かずは ふえるかな、へるかな。お話を 読み直そう。":
              d.storyIssue==="operation"?"計算の しゅるいを えらび直そう。お話の「"+storyFocus(q)+"」の あたりを 読もう。":
              d.storyIssue==="number"?"計算の しゅるいは 合っています。式の 二つの 数を 見ながら、こたえを たしかめよう。":
              q.kind==="strip" && state.index===0?"こまの あいだの すきま、かさなり、おびから はみでた ところを みよう。":
              q.kind==="share" && state.index===0?"のこっている 数と、それぞれの おさらの 数を 見くらべよう。":
              d.storyGroups && d.answers.op!==String(q.op)?"同じ 数が いくつの わくに 入っているかな。図を 見て、計算を えらび直そう。":
              state.index===0 ? "もう一度。ヒントも 見られるよ。" : "もう一度 たしかめよう。";
          }
        }
      }
      if (op==="next") {
        const freshPair = storyLesson&&d.storyAid?newStoryPair(q,lesson.items,state.results):null;
        if (freshPair) state.storyPair = freshPair;
        else {
          delete state.storyPair;
          state.index++;
        }
        if (current()) state.draft = draft(current());
        focusTarget = "#stage-title";
      }
      save();
      render(focusTarget,message);
      if(targeted&&op==="check")panel.querySelector(d.done?'[data-action="next"]':"#fo-status")?.scrollIntoView({block:"nearest"});
      if (message) speak(message);
    });

    render(focus ? "#stage-title" : "");
    return 0;
  }

  return {route,correct,draft};
})();

if (typeof module === "object") module.exports = FoundationOperationsLesson;
