const assert=require("node:assert/strict");
const {test}=require("node:test");
const fs=require("node:fs");
const path=require("node:path");
const vm=require("node:vm");
const {stages}=require("../grade-four-line-graph.js");
const {exerciseSteps}=require("../db-links.js");
const data=fs.readFileSync(path.join(__dirname,"../grade-four-review.js"),"utf8");
const graphic=fs.readFileSync(path.join(__dirname,"../grade-four-graph-model.js"),"utf8");
const review=vm.runInNewContext(graphic+"\n"+data+"\nGradeFourReviewData",{GradeFourLineGraph:require("../grade-four-line-graph.js")});
const view=vm.runInNewContext(graphic+"\nGradeFourGraphModel");

test("the 13 graph stages offer distinct guided, independent, and recovery records",()=>{
  assert.equal(stages.length,13);
  let full=0;
  for(const stage of stages){
    const seeds=Array.from({length:10},(_,i)=>stage.build(i));
    assert.equal(new Set(seeds.map(item=>JSON.stringify(item))).size,seeds.length,stage.title);
    for(const [seed,{steps}] of seeds.entries()){
      for(const step of steps){
        if(step.options) assert.ok(step.answer>=0&&step.answer<step.options.length);
        else if(step.range){
          const {min,max,step:tick}=step.range;
          assert.ok(step.answer>=min&&step.answer<=max);
          assert.equal((step.answer-min)%tick,0);
        } else assert.ok(Number.isSafeInteger(step.answer)&&step.answer>=0);
      }
      if(seed>=1&&seed<=3)full++;
    }
  }
  assert.equal(full,39);
});

test("coordinates, intervals, two series and classification totals match independent calculations",()=>{
  for(const [index,stage] of stages.entries())for(let seed=0;seed<10;seed++){
    const {model:m,steps}=stage.build(seed);
    if(index<=8) {
      for(const n of [...m.values,...(m.second||[])]) {
        assert.equal((n-m.low)%m.tick,0);
        assert.ok(n>=m.low&&n<=m.low+m.tick*m.max);
      }
      const d=m.values[m.section+1]-m.values[m.section];
      const sizes=[0,1,2].map(i=>Math.max(m.values[i],m.values[i+1])-Math.min(m.values[i],m.values[i+1]));
      for(const s of steps){
        const expected={
          "g4-plot":()=>m.values[s.column],
          "g4-connect":()=>s.endpoints.indexOf(s.column+1),
          "g4-read":()=>m.values[m.marked],
          "g4-tick":()=>m.tick,
          "g4-baseline":()=>m.low,
          "g4-direction":()=>d===0?2:d<0?1:0,
          "g4-difference":()=>Math.floor(Math.sqrt(d*d)),
          "g4-period":()=>{const max=Math.max(...sizes);return sizes.indexOf(max)===sizes.lastIndexOf(max)?sizes.indexOf(max):3;},
          "g4-scale":()=>1,
          "g4-series":()=>m.values[m.marked]===m.second[m.marked]?2:m.values[m.marked]>m.second[m.marked]?0:1,
          "g4-dual-difference":()=>Math.abs(m.second[m.marked]-m.values[m.marked]),
        }[s.kind]();
        assert.equal(s.answer,expected,stage.title);
      }
    }
    if(index===9||index===10){
      const row=m.target>=2?1:0, col=m.target%2;
      const totals={ "g4-row":row,"g4-column":col,"g4-cell":m.cells[m.target],
        "g4-row-total":m.cells[row*2]+m.cells[row*2+1],"g4-column-total":m.cells[col]+m.cells[col+2] };
      steps.forEach(s=>assert.equal(s.answer,totals[s.kind],stage.title));
    }
  }
});

test("only one rule fits all plotted points, even when two rules fit the same point",()=>{
  const stage=stages[12];
  assert.ok(exerciseSteps.some(([route,title,topic])=>route==="line-graph/13"&&title===stage.title&&topic==="tb-r4-linegraph-relation"));
  for(let seed=0;seed<10;seed++){
    const {model,steps}=stage.build(seed);
    const [follow,gain,rule,verify]=steps;
    const evaluate=(choice,x)=>{
      const [start,delta]=choice.match(/\d+/g).map(Number);
      return start+delta*x;
    };
    const fits=rule.options.filter(choice=>model.values.every((v,x)=>v===evaluate(choice,x)));
    assert.deepEqual(fits,[rule.options[rule.answer]]);
    assert.equal(rule.options.filter(choice=>evaluate(choice,1)===model.values[1]).length,2);
    assert.equal(gain.answer,model.values[1]-model.values[0]);
    assert.equal(verify.answer,evaluate(fits[0],3));
    assert.notEqual(follow.range.initial,follow.answer);
    assert.doesNotMatch(view.render(model,{current:rule}),/class="reading-pair"/);
    assert.match(view.render(model,{current:rule,support:true}),/class="reading-pair"/);
  }
});

test("drawing only renders confirmed marks and a broken axis stays labelled",()=>{
  const {model,steps}=stages[1].build(1);
  assert.match(view.render(model,{current:steps[0],guide:true}),/data-g4-plot/);
  const first=view.render(model,{current:steps[0],guess:steps[0].answer});
  assert.doesNotMatch(first,/class="series-a-point"/);
  assert.match(first,/class="preview-point"/);
  const marked=view.render(model,{current:steps[4],completed:steps.slice(0,4)});
  assert.equal((marked.match(/class="series-a-point"/g)||[]).length,4);
  assert.doesNotMatch(marked,/class="series-a"/);
  assert.equal((marked.match(/data-g4-connect=/g)||[]).length,3);
  assert.doesNotMatch(view.render(model,{current:steps[4],completed:steps.slice(0,4),staticExample:true}),/data-g4-connect=/);
  assert.doesNotMatch(view.render(model,{current:steps[0]}),/class="preview-point"/);
  const end=view.render(model,{completed:steps});
  assert.equal((end.match(/class="series-a"/g)||[]).length,3);
  const broken=stages[6].build(1).model;
  assert.match(view.render(broken,{}),/class="axis-cut"/);
  assert.match(view.render(broken,{}),new RegExp('axis-value"[^>]*>'+broken.low+'</text>'));
});

test("new recovery examples include an explicit zero and retain adjacent-day connections",()=>{
  for (let seed=4;seed<24;seed++) {
    const {model,steps}=stages[1].build(seed,true);
    const zero=seed%model.days.length;
    assert.equal(model.values.filter(n=>n===0).length,1);
    assert.equal(steps[zero].answer,0);
    assert.equal(steps[zero].range.step,model.tick);
    assert.notDeepEqual(model.values,stages[1].build(seed).model.values);
    steps.slice(4).forEach(step=>assert.equal(step.endpoints[step.answer],step.column+1));
  }
});

test("interval practice preserves the series and distinguishes rising, falling and flat changes",()=>{
  const directions=new Set();
  for(let seed=0;seed<30;seed++){
    const stage=stages[3];
    const legacy=stage.build(seed);
    assert.equal(legacy.steps.length,2);
    for(const flat of [false,true]){
      const {model,steps}=stage.build(seed,{flat});
      const [interval,direction,amount]=steps;
      const section=model.section;
      const delta=model.values[section+1]-model.values[section];
      if(!flat) assert.deepEqual(model.values,legacy.model.values);
      else assert.equal(delta,0);
      assert.equal(interval.answer,section);
      assert.equal(direction.answer,delta===0?2:delta>0?0:1);
      assert.equal(amount.answer,Math.abs(delta));
      assert.equal(amount.tick,model.tick);
      directions.add(direction.answer);
      const interactive=view.render(model,{current:interval});
      assert.equal((interactive.match(/data-g4-interval=/g)||[]).length,3);
      assert.doesNotMatch(interactive,/class="g4line-interval-band"/);
      const confirmed=view.render(model,{current:direction,completed:[interval]});
      assert.equal((confirmed.match(/class="g4line-height-guide"/g)||[]).length,delta===0?1:2);
      assert.doesNotMatch(confirmed,/data-g4-interval=/);
    }
  }
  assert.deepEqual([...directions].sort(),[0,1,2]);
});

test("review suggestions target existing practice without creating a graded stage",()=>{
  const routes=new Set(exerciseSteps.map(([route])=>route));
  assert.equal([...routes].some(route=>route.startsWith("grade-four-review")),false);
  for(let run=0;run<4;run++){
    const questions=review.questions(run);
    assert.equal(questions.length,6);
    assert.equal(new Set(questions.map(q=>q.area)).size,6);
    for(const q of questions){
      assert.ok(routes.has(q.practice),q.practice);
      assert.match(q.answer,/^\d+$/);
    }
    const [a,b,w,c,n,d]=questions;
    const [dividend,divisor]=a.prompt.match(/\d+/g).map(Number);
    assert.equal(+a.answer,Math.floor(dividend/divisor));
    assert.equal(+b.answer,180-Number(b.model.match(/角Aは (\d+)度/)[1]));
    const [,x,y]=w.model.match(/横 (\d+)センチ、たて (\d+)センチ/);
    assert.equal(+w.answer,x*y);
    const cells=[...c.model.matchAll(/<td>(\d+)<\/td>/g)].map(m=>Number(m[1]));
    assert.equal(+c.answer,cells[2]-cells[1]);
    assert.equal(BigInt(n.answer),2n*10n**12n+BigInt(n.prompt.match(/ (\d+)万/)[1])*10n**4n);
    const day=d.prompt[0];
    assert.equal(+d.answer,Number(d.model.match(new RegExp(day+" (\\d+)こ"))[1]));
  }
});
