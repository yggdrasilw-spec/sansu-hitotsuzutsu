'use strict';
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.ColumnArithmetic = api;
})(globalThis, function () {
  const plus = '+';
  const minus = '−';
  const places = ['百のくらい', '十のくらい', '一のくらい'];
  const powers = [100, 10, 1];
  const digits = n => powers.map(p => Math.floor(n / p) % 10);
  const value = d => d.reduce((n, x, i) => n + x * powers[i], 0);
  const rows = [
    ['bundle-up', '十のたばを 百に', '十のたば10こを、百のまとまり1こに します。', plus, 'up'],
    ['carry-hundreds', '百に くり上がる ひっ算', '十の計算で できた まとまりを、百のくらいに 書きます。', plus, 'up'],
    ['carry-chain', '2つの くり上がり', '一から十、十から百へ。1つずつ くり上げます。', plus, 'chainUp'],
    ['align-short', '一のくらいを そろえる', 'けたの数が ちがっても、同じくらいを そろえます。', plus, 'short'],
    ['story-add', 'あわせた数を 求める', 'お話で わかる数と、求める数を 見つけて 式にします。', plus, 'up'],
    ['bundle-down', '百のまとまりを 十に', '百のまとまり1こを、十のたば10こに ほどきます。', minus, 'down'],
    ['borrow-hundreds', '百から くり下がる ひっ算', '十が たりないとき、百から くり下げます。', minus, 'down'],
    ['borrow-chain', '2つの くり下がり', '一に わたしたあとの 十の数を 使います。', minus, 'chainDown'],
    ['zero-model', '十が 0 のとき、どこから？', '十から もらえないときは、百を 先に ほどきます。', minus, 'zero'],
    ['zero-calculate', '十が 0 の ひっ算', '百、十、一の数が どうかわるか、書いて たしかめます。', minus, 'zero'],
    ['story-subtract', 'のこり・ちがいを 求める', 'お話の かんけいを 見て、ひき算の式に します。', minus, 'down'],
    ['repair', 'さいしょの まちがいを 直す', 'どのくらいから 見なおすか 考え、答えを 直します。', null, 'repair'],
    ['explain-add', 'くり上がりを ことばに', 'どこから どこへ、いくつ うつしたか 説明します。', plus, 'chainUp'],
    ['explain-subtract', 'くり下がりを ことばに', '1つのまとまりを ほどく わけを 説明します。', minus, 'down'],
    ['add-three-flat', '3けたの たし算・交かんなし', '3けたでも、一のくらいから 計算します。', plus, 'largeFlat'],
    ['add-three-mixed', '3けたの たし算・くり上がりを 見分ける', 'くらいごとに、くり上がるかを たしかめます。', plus, 'largeMix'],
    ['subtract-three-flat', '3けたの ひき算・交かんなし', 'けたを そろえ、一のくらいから ひきます。', minus, 'largeFlat'],
    ['subtract-three-mixed', '3けたの ひき算・くり下がりを 見分ける', 'くらいごとに、くり下げるかを たしかめます。', minus, 'largeMix']
  ];
  const stages = rows.map(([id,title,goal]) => ({id,title,goal,count:5}));

  function analyze(a, b, op) {
    const aa = digits(a), bb = digits(b);
    if (![a,b].every(n => Number.isInteger(n) && n >= 0 && n <= 999) ||
        ![plus,minus].includes(op) || (op === minus ? b > a : a + b > 999)) {
      throw new RangeError('Use a nonnegative, three-digit result.');
    }
    const transitions = [], calculated = [], transfers = new Map();
    const working = op === plus ? aa.map((x,i) => x+bb[i]) : aa.slice();
    function exchange(from, to, quantityFrom, quantityTo) {
      const before = working.slice();
      working[from] -= quantityFrom;
      working[to] += quantityTo;
      const model = {before,after:working.slice(),from:places[from],to:places[to]};
      transitions.push(model);
      transfers.set(from + ':' + to, model);
    }
    for (let c=2; c>=0; c--) {
      if (op === plus) {
        if (working[c] >= 10) exchange(c, c-1, 10, 1);
        calculated[c] = working[c];
      } else {
        if (working[c] < bb[c]) {
          let from = c-1;
          while (working[from] === 0) from--;
          for (let i=from; i<c; i++) exchange(i,i+1,1,10);
        }
        calculated[c] = working[c]-bb[c];
      }
    }
    return {aa,bb,result:value(calculated),calculated,transitions,transfers};
  }

  function suitable(a,b,op,kind,i) {
    const aa = digits(a), bb = digits(b);
    const [h,t,u] = aa, [j,s,v] = bb;
    const total = op === plus ? a+b : a-b;
    if (total <= 0 || total >= 1000 || a === b) return false;
    switch (kind) {
      case 'up': return a>=22 && a<100 && b>=22 && b<100 && t+s>=10 && u+v<10 &&
        (i!==0 || u+v===0);
      case 'chainUp': return a>=20 && a<100 && b>=20 && b<100 && u+v>=10 && t+s===9;
      case 'short': return a>=22 && a<100 && b>=2 && b<10 && u+v<10 && u>0 && u!==t;
      case 'down': return h>0 && b>=21 && b<100 && s>t && u>=v;
      case 'chainDown': return h>0 && b>=21 && b<100 && t>0 && s===t && u<v;
      case 'zero': return h>=2 && t===0 && b>= (i>=3 ? 2 : 14) && b<(i>=3 ? 10 : 100) && u<v;
      case 'largeFlat': return h>=2 && a>=210 && b>=11 && (i%2 ? b>=100 : b<100) &&
        (op===plus ? h+j<10 && t+s<10 && u+v<10 : h>=j && t>=s && u>=v);
      case 'largeMix': return h>=2 && b>=101 && (op===plus ?
        (i%2 ? h+j<10 && t+s<10 && u+v<10 : h+j<=8 && t+s>=10 && u+v<10) :
        (i%2 ? h>=j && t>=s && u>=v : h>j && t<s && u>=v));
      default: return false;
    }
  }
  const used = new Set();
  function makePair(rowIndex,i,op,kind) {
    const plan = kind === 'repair' ? op === plus ? 'chainUp' : 'zero' : kind;
    let state = (rowIndex+8)*105019 + (i+11)*20011;
    const random = n => {
      state = (Math.imul(state,1664525)+1013904223) >>> 0;
      return (state>>>9) % n;
    };
    for (let tries=0;tries<300000;tries++) {
      const a = ['up','chainUp','short'].includes(plan) ? random(100) : 100+random(900);
      const b = plan==='short' ? random(10) :
        ['up','chainUp','down','chainDown','zero'].includes(plan) ? random(100) : random(500);
      const key = a+op+b;
      if (!used.has(key) && suitable(a,b,op,plan,i)) {
        used.add(key);
        return [a,b];
      }
    }
    throw new Error('No valid pair: '+rowIndex+'/'+i);
  }
  function aid(diagram=false,frame=false,position=false,example=false) {
    return {diagram,frame,position,example};
  }
  function number(prompt,answer,hint,settings={}) {
    return {type:'number',prompt,answer,hint,...settings};
  }
  function choice(prompt,answer,distractors,hint,settings={}) {
    const options = [answer,...distractors];
    // Deterministic position balancing without storing per-child state.
    const rotate = Array.from(prompt + answer).reduce((n,c)=>n+c.codePointAt(0),0) % options.length;
    return {type:'choice',prompt,answer,options:options.slice(rotate).concat(options.slice(0,rotate)),hint,...settings};
  }
  const genericUp = 'たとえば、十のたば10こは 百のまとまり1こです。';
  const genericDown = 'たとえば、百のまとまり1こを ほどくと、十のたば10こです。';
  const genericAlign = 'たとえば「35」と「7」は、「5」と「7」を たてに そろえます。';
  const genericNoExchange = 'たとえば、一のくらいの筆算は、一のくらいにある数字だけを 先に 見ます。';

  function build(row,i) {
    const [id,, ,operation,kind] = rows[row];
    const op = operation || (i%2 ? minus : plus);
    const storyKinds = id==='story-add' ? ['up','up','chainUp','short','up'] :
      id==='story-subtract' ? ['down','down','chainDown','down','zero'] : null;
    let [a,b] = makePair(row,i,op,storyKinds ? storyKinds[i] : kind);
    if (id==='align-short' && i%2===1) [a,b]=[b,a];
    const m = analyze(a,b,op);
    const p = {id:id+'-'+(i+1),a,b,op,result:m.result,phases:[]};
    const phases = p.phases;
    const add = op === plus;
    const introductory = i < 2;
    const modelAt = (from,to) => m.transfers.get(from+':'+to);
    const variation = (from,to) => ({
      column:to,
      model:modelAt(from,to),
      example:add ? from===2 ? 'たとえば、一のばら10こは 十のたば1こです。' : genericUp :
        from===1 ? 'たとえば、十のたば1こを ほどくと、一のばら10こです。' : genericDown,
      aid:aid(introductory,introductory,introductory)
    });
    const move = (from,to) => ({kind:'exchange',from,to,model:modelAt(from,to)});
    function carry(from,to) {
      const model = modelAt(from,to);
      return number(places[to]+'へ、いくつ くり上げますか。',1,
        places[from]+'のまとまりを 10こずつ かぞえます。となりの くらいに できるまとまりは？',
        {...variation(from,to),work:move(from,to), writing:'carry', mistakes:{0:'10こになる まとまりが あります。となりのくらいに うつせます。',10:'10こは、となりの くらいでは 1つのまとまりに なります。'},
          note:model.from+'から '+model.to+'へ、1つのまとまりを うつします。'});
    }
    function borrow(from,to,target=to) {
      const model = modelAt(from,to);
      const before = model.before[target];
      const type = target === from ? 'いくつ のこりますか。' : 'あわせて いくつに なりますか。';
      const hint = target === from ?
        places[from]+'の まとまりを 1こ ほどきました。もとの 数より 1つ 少なく なります。' :
        'となりから 10こ もらいました。もともと あった '+before+'こも あります。';
      const mistakes = {[before]:target === from ?
        '1つ となりへ わたしたので、もとの数の ままでは ありません。' :
        'もらう まえの 数です。となりのくらいから もらった分も 考えます。'};
      if (target === to && before!==0) mistakes[10] = '10こは もらった分だけです。はじめから あった分も あわせます。';
      if (target === from && before===10) mistakes[8] = '十のたばを 2こではなく、1こだけ 一のくらいへ わたします。';
      return number('1つ ほどいたあと、'+places[target]+'は '+type,model.after[target],hint,
        {...variation(from,to),work:move(from,to),writing:'borrow',column:target,mistakes,note:places[from]+'の1こを、'+places[to]+'の10こに しました。'});
    }
    function alignment() {
      const large = Math.max(a,b), small = Math.min(a,b);
      const right = large%10, left = Math.floor(large/10)%10;
      const correct = small+' と '+right;
      const offset = small+' と '+left;
      const hint = '数の いちばん 右が 一のくらい。けたが ちがっても 右を そろえます。';
      return choice('「'+small+'」を、どの 数字と たてに そろえますか。',correct,[offset],hint,
        {view:'horizontal',work:{kind:'place',digit:small,large,upper:a===small,model:i===0},example:genericAlign,aid:aid(),
          mistakes:{[offset]:'「'+left+'」は 十のくらいです。'+hint},
          note:correct+' は、どちらも 一のくらいです。'});
    }
    function decision(column) {
      const place = places[column];
      const action = add ? 'くり上がる' : 'くり下げる';
      const no = add ? 'くり上がらない' : 'くり下げない';
      const decisionIndex = add ? column+':'+(column-1) : (column-1)+':'+column;
      const model = m.transfers.get(decisionIndex);
      return choice(place+'の 計算では？',model?action:no,model?[no]:[action],
        add ? 'この くらいで 10こ 以上になれば、となりの くらいに まとまりを うつします。' :
          'この くらいで、上の数から 下の数を ひけるか 見ます。たりなければ となりから もらいます。',
        {column,model,example:genericNoExchange,aid:aid(false,false,introductory)});
    }
    function addResult() {
      const mistakes = {};
      const omit = (n,message) => {if (n>=0 && n!==m.result) mistakes[n] = message;};
      if (add) {
        if (modelAt(1,0)) omit(m.result-100,'十のくらいから 百へ うつした まとまりも、答えに 入れます。');
        if (modelAt(2,1)) omit(m.result-10,'一のくらいから 十へ くり上げた1も、十の計算に 入れます。');
        if (Math.min(a,b)<10) omit(Math.max(a,b)+10*Math.min(a,b),'一けたの数は、十のくらいでなく 一のくらいに そろえます。');
      } else {
        omit(value(m.aa.map((x,c)=>Math.abs(x-m.bb[c]))),'上の数が 小さいくらいでは、上下を とりかえず となりから もらいます。');
        if (modelAt(0,1)) omit(m.result+100,'百のくらいが 十へ 1つ わたしたあとに、百を 計算します。');
        if (modelAt(1,2)) omit(m.result+10,'一に わたした 十のたば1こを、十の計算の まえに へらします。');
      }
      const hint = add ?
        '一のくらいから。10こに まとまった分は、となりの くらいに うつします。' :
        '一のくらいから。たりない くらいは となりから もらい、わたした側も へらします。';
      phases.push(number(p.story ? '答えは 何まいですか。' : '答えを 入れましょう。',m.result,hint,
        {aid:aid(false,introductory,false),example:add ? genericUp : genericDown,mistakes,showWrong:false,
          note:p.story ? '答えは '+m.result+'まいです。' : a+' '+op+' '+b+' ＝ '+m.result}));
    }
    function story() {
      const compare = !add && i%2===1;
      const place = ['図書室','集会室','学校の ろうか','体育館','理科室'][i];
      const theme = ['しおり','シール','色カード','おり紙','メモ'][i];
      p.story = add ?
        place+'に、青い'+theme+'が '+a+'まい、白い'+theme+'が '+b+'まい あります。あわせて 何まいですか。' :
        compare ?
          place+'に、青い'+theme+'が '+a+'まい、白い'+theme+'が '+b+'まい あります。青は 白より 何まい 多いですか。' :
          place+'に '+theme+'が '+a+'まい あります。そのうち '+b+'まいを 使いました。のこりは 何まいですか。';
      const target = add?'あわせた数':compare?'多い分の数':'のこった数';
      const options = add?['青い方の数','白い方の数']:compare?['白い方の数','あわせた数']:['使った数','はじめの数'];
      phases.push(choice('何の 数を 求めますか。',target,options,
        '文の さいごの 一文を 読んで、まだ わからない 数を 見つけます。',
        {view:'story',showEquation:false,aid:aid(),example:'わかっている数と、聞かれている数を 分けて よみます。'}));
      const expression = (left,symbol,right)=>left+' '+symbol+' '+right;
      phases.push(choice('お話に あう 式は どれですか。',expression(a,op,b),[
        expression(a,add ? minus : plus,b),
        expression(a,op,a)
      ],add ? '2つの 数を ひとつに まとめます。' :
        compare?'多い方から 少ない方と 同じ数を ひくと、多い分が のこります。':'はじめの数から、つかった数の 分だけ へります。',
      {view:'story',showEquation:false,aid:aid(),example:'式の数が お話の どの数か、1つずつ たしかめます。'}));
    }

    switch (id) {
      case 'bundle-up':
        phases.push(number('十のたば10こで、百のまとまりは いくつ？',1,
          '十のたばを 10こずつ かこみます。1つの まとまりが できます。',{...variation(1,0),work:move(1,0)}));
        break;
      case 'carry-hundreds': phases.push(carry(1,0)); break;
      case 'carry-chain': phases.push(carry(2,1),carry(1,0)); break;
      case 'align-short': phases.push(alignment()); break;
      case 'story-add':
      case 'story-subtract': story(); break;
      case 'bundle-down':
        phases.push(number('百のまとまり1こを ほどくと、十のたばは 何こ ふえますか。',10,
          '百は、十を 10こ あつめた数です。ふえた分だけ 数えます。',{...variation(0,1),work:move(0,1)}));
        break;
      case 'borrow-hundreds': phases.push(borrow(0,1)); break;
      case 'borrow-chain': phases.push(borrow(1,2,1),borrow(0,1)); break;
      case 'zero-model':
        phases.push(choice('右から 見て、さいしょに 数が たりないのは どこ？',places[2],[places[1],places[0]],
          '一のくらいの 上の数と 下の数を くらべます。そのまま ひけますか。',
          {column:2,aid:aid(false,introductory),example:genericNoExchange,
            note:'一のくらいは 上の数が 小さいので、そのままでは ひけません。'}));
        phases.push(choice('一のくらいに わたすため、まず どこを ほどきますか。',places[0],[places[1],places[2]],
          '十のくらいは 0 です。まとまりの あるくらいを さがします。',
          {...variation(0,1),column:1,note:'まず 百を ほどくと、十のたばが 10こ できます。'}));
        phases.push(borrow(1,2,1)); break;
      case 'zero-calculate': phases.push(borrow(0,1),borrow(1,2,1)); break;
      case 'repair': {
        p.wrong = m.result + (add ? -10 : 10);
        const first = 1;
        phases.push(choice('まちがった 答えです。さいしょに 直すのは どこ？',places[first],[places[2],places[0]],
          add ? '一から もらった1を、十の計算に 入れたか 見ます。' :
            '一に わたしたあと、十のたばを 1こ へらしたか 見ます。',
          {view:'error',showWrong:true,aid:aid(false,introductory),
           note:'一のくらいは 合っています。十から 見なおします。'}));
        break;
      }
      case 'explain-add':
        phases.push(choice('一のくらいから、どこへ まとまりを うつしますか。',places[1],[places[0],'うつさない'],
          '一が 10こ あつまると、すぐ左のくらいの まとまりに なります。',variation(2,1)));
        phases.push(choice('十のくらいを 計算するとき、何を たしますか。','一から きた 1',['一から きた 10','百から きた 1'],
          '一の10こは、十のまとまりでは いくつですか。',variation(2,1)));
        break;
      case 'explain-subtract':
        phases.push(choice('十のくらいが たりないとき、どこから もらいますか。',places[0],[places[2],'もらわない'],
          '十のたばを 10こ あつめた まとまりが、すぐ左に あります。',variation(0,1)));
        phases.push(choice('十が 10こ ふえた とき、百は どう なりますか。','1こ へる',['10こ へる','かわらない'],
          '十のたば10こを つくるために、百のまとまりを 1こ ほどきました。',variation(0,1)));
        break;
      case 'add-three-flat':
      case 'subtract-three-flat':
        phases.push(number('一のくらいを 計算しましょう。',m.calculated[2],
          '上と下の いちばん 右の 数を 見ます。',{column:2,aid:aid(false,introductory,introductory),example:genericNoExchange}));
        break;
      case 'add-three-mixed':
      case 'subtract-three-mixed':
        phases.push(decision(1)); break;
    }
    addResult();
    return p;
  }
  const bank = rows.map((_,row) => Array.from({length:stages[row].count},(_,i)=>build(row,i)));
  function problem(stageId,index) {
    const row = stages.findIndex(s=>s.id===stageId);
    if (row<0 || !Number.isInteger(index) || index<0 || index>=stages[row].count) throw new RangeError('Unknown column problem');
    return bank[row][index];
  }
  function check(phase,input) {
    const normalized = String(input ?? '').normalize('NFKC').trim();
    if (!normalized) return {ok:false,kind:'blank',hint:'答えを 入れてから、たしかめましょう。'};
    if (phase.type==='number' && !/^\d+$/.test(normalized)) {
      return {ok:false,kind:'format',hint:'数字で 入れましょう。'};
    }
    const response = phase.type==='number' ? Number(normalized) : normalized;
    const expected = phase.type==='number' ? phase.answer : phase.answer.normalize('NFKC');
    return response===expected ? {ok:true,kind:'correct',hint:''} :
      {ok:false,kind:'try-again',hint:phase.mistakes?.[response] ?? phase.hint};
  }
  function checkWork(work, selection, destination) {
    const validPlace = Number.isInteger(destination) && destination >= 0 && destination < places.length;
    if (!validPlace) return 'destination';
    if (work.kind === 'place') {
      if (!selection?.picked) return 'pick';
      return destination === 2 ? 'correct' : 'place';
    }
    const tiles = selection?.tiles || [];
    if (!tiles.length) return 'pick';
    const {from,to,model} = work;
    if (tiles.some(([column]) => column !== from)) return 'source';
    if (new Set(tiles.map(([,index]) => index)).size !== tiles.length ||
        tiles.some(([,index]) => !Number.isInteger(index) || index < 0 || index >= model.before[from])) return 'tiles';
    if (tiles.length !== model.before[from]-model.after[from]) return 'count';
    return destination === to ? 'correct' : 'destination';
  }
  return {stages,problem,check,analyze,checkWork};
});
