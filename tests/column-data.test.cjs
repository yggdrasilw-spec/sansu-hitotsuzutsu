'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const api = require('../column-data.js');
const asDigits = n => String(n).padStart(3,'0').split('').map(Number);
const weights = [100,10,1];
const weighted = a => a.reduce((s,n,i)=>s+n*weights[i],0);
const lookup = (id,i=0) => api.problem(id,i);
const plus = '+', minus = '−';
test('all nonnegative three-digit add/subtract computations preserve quantities and match direct arithmetic', () => {
  let cases=0, moves=0;
  for (let a=0;a<1000;a++) for (let b=0;b<1000;b++) for (const sign of [plus,minus]) {
    const expected = sign===plus ? a+b : a-b;
    if (expected<0 || expected>=1000) continue;
    const result = api.analyze(a,b,sign);
    assert.equal(result.result,expected);
    const target = sign===plus ? expected : a;
    let prior = sign===plus ? asDigits(a).map((d,i)=>d+asDigits(b)[i]) : asDigits(a);
    for (const {before,after} of result.transitions) {
      assert.equal(weighted(before),target);
      assert.equal(weighted(after),target);
      assert.deepEqual(before,prior);
      assert.ok(after.every(n=>Number.isInteger(n) && n>=0));
      const difference = after.map((d,j)=>d-before[j]);
      assert.ok((sign===plus?['1,-10,0','0,1,-10']:['-1,10,0','0,-1,10']).includes(difference.join(',')));
      prior=after;
      moves++;
    }
    cases++;
  }
  assert.equal(cases,1001000);
  assert.ok(moves>0);
});
test('90 problems, stable distinct IDs and equations, graded every phase, compatible hints', () => {
  assert.equal(api.stages.length,18);
  const equations = new Set(), ids = new Set();
  for (const stage of api.stages) {
    assert.equal(stage.count,5);
    for(let i=0;i<stage.count;i++){
      const q = lookup(stage.id,i);
      assert.equal(q,lookup(stage.id,i));
      assert.ok(!ids.has(q.id)); ids.add(q.id);
      const e=q.a+q.op+q.b; assert.ok(!equations.has(e)); equations.add(e);
      const expected=q.op===plus?q.a+q.b:q.a-q.b;
      assert.equal(q.result,expected);
      assert.equal(q.phases.at(-1).answer,expected);
      assert.ok(q.phases.length>=2);
      for (const phase of q.phases) {
        assert.equal(api.check(phase,phase.answer).ok,true);
        assert.equal(api.check(phase,'　').kind,'blank');
        assert.ok(phase.hint);
        if (phase.type==='choice') {
          assert.equal(new Set(phase.options).size,phase.options.length);
          assert.equal(phase.options.filter(x=>x===phase.answer).length,1);
          for(const wrong of phase.options.filter(x=>x!==phase.answer)) assert.equal(api.check(phase,wrong).ok,false);
        } else {
          const fullwidth=String(phase.answer).replace(/\d/g,d=>String.fromCodePoint(d.codePointAt(0)+65248));
          assert.equal(api.check(phase,'　'+fullwidth+' ').ok,true);
          assert.equal(api.check(phase,'８ 円').kind,'format');
          assert.equal(api.check(phase,'1.0').kind,'format');
          assert.equal(api.check(phase,phase.answer+1).ok,false);
          for (const [wrong,hint] of Object.entries(phase.mistakes??{})) {
            assert.notEqual(Number(wrong),phase.answer);
            assert.equal(api.check(phase,wrong).hint,hint);
          }
        }
      }
    }
    assert.throws(()=>lookup(stage.id,5),RangeError);
  }
  assert.equal(ids.size,90);
});
test('skill stages cover distinct exchange conditions and target answers', () => {
  for(let i=0;i<5;i++){
    for(const id of ['bundle-up','carry-hundreds','carry-chain','align-short','story-add','bundle-down',
      'borrow-hundreds','borrow-chain','zero-model','zero-calculate','story-subtract','repair','explain-add',
      'explain-subtract','add-three-flat','add-three-mixed','subtract-three-flat','subtract-three-mixed']){
      const q=lookup(id,i);
      const [h,t,u]=asDigits(q.a), [j,s,v]=asDigits(q.b);
      const [one,two]=q.phases;
      switch(id){
        case 'bundle-up':
        case 'carry-hundreds': assert.ok(t+s>=10 && u+v<10); assert.equal(one.answer,1); break;
        case 'carry-chain': assert.ok(u+v>=10 && t+s===9); assert.equal(one.answer,1); assert.equal(two.answer,1); break;
        case 'align-short': {
          const big=Math.max(q.a,q.b), small=Math.min(q.a,q.b);
          assert.ok(big>=10 && small<10);
          assert.equal(q.a<q.b,i%2===1);
          assert.equal(one.answer,small+' と '+(big%10));
          assert.equal(one.options.length,2);
          break;
        }
        case 'bundle-down': assert.ok(s>t && v<=u); assert.equal(one.answer,10); break;
        case 'borrow-hundreds': assert.ok(s>t && v<=u); assert.equal(one.answer,t+10); break;
        case 'borrow-chain': assert.ok(u<v && t===s && t>0); assert.equal(one.answer,t-1); assert.equal(two.answer,t+9); break;
        case 'zero-model': assert.ok(t===0 && u<v); assert.equal(one.answer,'一のくらい'); assert.equal(two.answer,'百のくらい'); assert.equal(q.phases[2].answer,9); break;
        case 'zero-calculate': assert.ok(t===0 && u<v); assert.equal(two.answer,9); assert.equal(one.answer,10); break;
        case 'repair': {
          const correct=asDigits(q.result), wrong=asDigits(q.wrong);
          assert.equal(correct[2],wrong[2]); assert.notEqual(correct[1],wrong[1]);
          assert.equal(one.answer,'十のくらい');
          assert.equal(one.showWrong,true); assert.equal(q.phases.at(-1).showWrong,false);
          break;
        }
        case 'add-three-flat':
        case 'subtract-three-flat':
          assert.ok(h>0);
          assert.ok(q.op===plus ? h+j<10 && t+s<10 && u+v<10 : h>=j && t>=s && u>=v);
          assert.equal(one.answer,q.op===plus?u+v:u-v); break;
        case 'add-three-mixed': assert.equal(one.answer,t+s>=10?'くり上がる':'くり上がらない'); break;
        case 'subtract-three-mixed': assert.equal(one.answer,t<s?'くり下げる':'くり下げない'); break;
        case 'story-add':
        case 'story-subtract':
          assert.ok(q.story.includes(String(q.a)) && q.story.includes(String(q.b)));
          assert.ok(!q.story.includes(String(q.result)));
          assert.equal(one.showEquation,false);
          assert.equal(two.showEquation,false);
          assert.equal(two.answer,q.a+' '+q.op+' '+q.b);
          assert.equal(one.answer,q.op===plus?'あわせた数':i%2?'多い分の数':'のこった数');
          break;
        case 'explain-add': assert.equal(one.answer,'十のくらい'); assert.equal(two.answer,'一から きた 1'); break;
        case 'explain-subtract': assert.equal(one.answer,'百のくらい'); assert.equal(two.answer,'1こ へる'); break;
      }
    }
  }
});
test('focused current-item aids distinguish support from required views; novel 0 resets only needed aids',()=>{
  const intro=lookup('zero-model').phases[1], transfer=lookup('zero-model',4).phases[1];
  assert.deepEqual(intro.aid,{diagram:true,frame:true,position:true,example:false});
  assert.deepEqual(transfer.aid,{diagram:false,frame:false,position:false,example:false});
  assert.ok(intro.model && transfer.model); // optional aid stays independently available.
  const zero=lookup('zero-calculate',0);
  assert.equal(zero.phases[0].model.before[1],0);
  assert.equal(zero.phases[0].model.after[1],10);
  assert.equal(zero.phases[1].model.after[1],9);
});

test('placement and exchange require the right source, quantity and destination for all active phases',()=>{
  let place=0, exchange=0;
  for(const stage of api.stages) for(let i=0;i<stage.count;i++){
    const problem=lookup(stage.id,i);
    for(const phase of problem.phases) {
      const work=phase.work;
      if(!work) continue;
      for(const invalid of [-1,3,1.5,undefined]) assert.equal(api.checkWork(work,{},invalid),'destination');
      assert.equal(api.checkWork(work,{},2),'pick');
      if(work.kind==='place') {
        assert.equal(work.digit,Math.min(problem.a,problem.b));
        assert.equal(work.large,Math.max(problem.a,problem.b));
        assert.equal(work.upper,work.digit===problem.a);
        assert.equal(work.model,i===0);
        for(const destination of [0,1,2]) {
          assert.equal(api.checkWork(work,{picked:true},destination),destination===2?'correct':'place');
        }
        place++;
      } else {
        const {from,to,model}=work;
        const count=model.before[from]-model.after[from];
        const tiles=Array.from({length:count},(_,index)=>[from,index]);
        assert.equal(weighted(model.before),weighted(model.after));
        assert.equal(count,problem.op===plus?10:1);
        assert.equal(api.checkWork(work,{tiles},to),'correct');
        assert.equal(api.checkWork(work,{tiles:[...tiles].reverse()},to),'correct');
        assert.equal(api.checkWork(work,{tiles},from),'destination');
        assert.equal(api.checkWork(work,{tiles:[[to,0]]},to),'source');
        assert.equal(api.checkWork(work,{tiles:[[from,model.before[from]]]},to),'tiles');
        assert.equal(api.checkWork(work,{tiles:[...tiles,tiles[0]]},to),'tiles');
        if(model.before[from]>count) assert.equal(api.checkWork(work,{tiles:[...tiles,[from,count]]},to),'count');
        if(count>1) assert.equal(api.checkWork(work,{tiles:tiles.slice(1)},to),'count');
        exchange++;
      }
    }
  }
  assert.equal(place,5);
  assert.equal(exchange,55);
});
