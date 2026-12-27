"use strict";

const assert = require("node:assert/strict");
const {test} = require("node:test");
const {courses,issue} = require("../grade-four-data.js");
const questions = stage => [...stage.questions,...stage.retries.flat(),stage.example];
const vector = ([x,y],[a,b]) => [a-x,b-y];
const isZero = n => Math.abs(n)<1e-9;
const perpendicular = ([a,b],[c,d]) => isZero(a*c+b*d);
const parallel = ([a,b],[c,d]) => isZero(a*d-b*c);

test("line diagrams have the indicated relationships and one valid construction endpoint", () => {
  for (const stage of courses["parallel-shapes"].stages) for (const q of questions(stage)) {
    const p = q.picture;
    if (p.kind==="lines") {
      const [u,v]=p.segments.map(([a,b])=>vector(a,b));
      const expected = perpendicular(u,v) ? "垂直" : parallel(u,v) ? "平行" : "どちらでもない";
      assert.equal(q.options[q.answer],q.options.includes(expected) ? expected : "ちがう");
    }
    if (p.kind==="draw") {
      const u=vector(...p.segments[0]);
      const good=p.endpoints.map(point=>vector(p.origin,point)).map(v=>p.parallel ? parallel(u,v) : perpendicular(u,v));
      assert.equal(good.filter(Boolean).length,1);
      assert.equal(good[q.answer],true);
      assert.ok(p.endpoints.every(([x,y])=>Math.abs(x)<=6 && Math.abs(y)<=4));
    }
  }
});

test("quadrilateral answers agree with the actual sides and diagonals", () => {
  const coverage = new Set();
  for (const stage of courses["parallel-shapes"].stages) for (const q of questions(stage)) {
    const p=q.picture;
    if (p.kind!=="quad") continue;
    const [a,b,c,d] = p.points;
    const count=Number(parallel(vector(a,b),vector(c,d)))+Number(parallel(vector(b,c),vector(d,a)));
    const equal=Math.abs(Math.hypot(...vector(a,b))-Math.hypot(...vector(b,c)))<1e-9;
    if (p.property==="parallel") {
      coverage.add(count);
      assert.equal(q.options[q.answer],q.options.includes("0組") ? count+"組" : ["どちらでもない","台形","平行四辺形"][count]);
    }
    if (p.property==="sides") assert.equal(q.answer,Number(!equal));
    if (p.property==="diagonal") assert.equal(q.answer,Number(!perpendicular(vector(a,c),vector(b,d))));
  }
  assert.deepEqual([...coverage].sort(),[0,1,2]);
});

test("square units, L cuts, inverse rectangle problems and conversions obey independent oracles", () => {
  const scales={"cm²":0.0001,"m²":1,"km²":1000000,a:100,ha:10000};
  for (const stage of courses["area-measure"].stages) for (const q of questions(stage)) {
    const p=q.picture;
    if (!p) {
      assert.ok(["cm²","m²","km²"].includes(q.options[q.answer]));
      continue;
    }
    if (p.kind==="convert") {
      const [,given,unit,target] = q.prompt.match(/^(\d+) (\S+) は 何 (\S+)？$/);
      assert.equal(q.answer,Math.round(Number(given)*scales[unit]/scales[target]));
      continue;
    }
    if (p.mode==="seam") {
      assert.equal(q.options[q.accept[0]],p.lines[q.accept[0]]===0?"たての 線":"横の 線");
      assert.equal(q.accept.length,2);
      q.options.forEach((_,i)=>assert.equal(issue(q,i),p.lines[i]===2?"wrong":""));
      continue;
    }
    if (p.kind==="half") assert.equal(q.answer,p.width*p.height/2);
    if (p.kind==="rectangle") assert.equal(q.answer,p.unknown ? p.width : p.height*p.width);
    if (p.kind==="composite") assert.equal(q.answer,(p.width-p.cut)*p.height+p.cut*(p.height-p.cutHeight));
    if (p.kind==="tiles") assert.equal(q.answer,p.width*p.height-p.cut);
  }
});

test("work, two independent retry banks and worked samples differ within each step", () => {
  for (const course of Object.values(courses)) {
    assert.equal(course.stages.filter(stage=>stage.solo).length,1);
    for (const stage of course.stages) {
      const tasks=questions(stage);
      const signature=q=>JSON.stringify([q.prompt,q.picture]);
      assert.equal(new Set(tasks.map(signature)).size,tasks.length,stage.title);
      for (const q of tasks) {
        assert.equal(issue(q,q.answer),"",stage.title);
        assert.equal(issue(q,""),q.options ? "pick" : "blank");
        if (!q.options) {
          assert.equal(issue(q,String(q.answer).replace(/\d/g,n=>String.fromCharCode(+n+0xff10))),"");
          assert.equal(issue(q,q.answer.toLocaleString("en-US")),"");
          assert.equal(issue(q,"+ "+q.answer),"format");
          assert.equal(issue(q,String(q.answer+1)),"wrong");
        }
      }
    }
  }
});

test("area problems narrate square units, ares and hectares in Japanese", () => {
  const {mathReading}=require("../learning-audio.js");
  const output=mathReading("2 ha は 何 a？ 1 m² は 何 cm²？");
  for (const unit of ["ヘクタール","アール","平方メートル","平方センチメートル"]) assert.ok(output.includes(unit));
});

test("the independent-stage worked example follows the current construction or conversion", () => {
  const {workedExample} = require("../grade-four-data.js");
  for (const course of Object.values(courses)) {
    const stage = course.stages.at(-1);
    for (const question of [...stage.questions,...stage.retries.flat()]) {
      const example = workedExample(stage,question);
      assert.notDeepEqual(example,question);
      if (question.picture.kind === "convert") {
        const {from,to,reverse,factor} = question.picture;
        assert.ok(example.prompt.endsWith(reverse ? from+"？" : to+"？"));
        assert.ok(example.reason.includes("1 "+from+"は "+factor+" "+to));
      } else {
        assert.equal(example.picture.kind,question.picture.kind);
      }
    }
  }
});

test("construction diagrams keep the given line and selectable labels inside the viewBox", () => {
  const fs = require("node:fs");
  const vm = require("node:vm");
  const source = fs.readFileSync(require.resolve("../grade-four-model.js"),"utf8");
  const model = vm.runInNewContext(source+"\nGradeFourModel");
  for (const stage of courses["parallel-shapes"].stages) {
    for (const question of [...stage.questions,...stage.retries.flat(),stage.example]) {
      if (question.picture.kind!=="draw") continue;
      const svg = model.render(question,{choice:question.answer});
      for (const [,x1,y1,x2,y2] of svg.matchAll(/class="(?:edge|trace)" x1="([^"]+)" y1="([^"]+)" x2="([^"]+)" y2="([^"]+)"/g)) {
        assert.ok([x1,x2].every(value=>Number(value)>=4 && Number(value)<=316));
        assert.ok([y1,y2].every(value=>Number(value)>=4 && Number(value)<=221));
      }
      const labels = [...svg.matchAll(/<text x="([^"]+)" y="([^"]+)"/g)];
      assert.equal(labels.length,4);
      assert.ok(labels.every(([,x,y])=>Number(x)>=8 && Number(x)<=312 && Number(y)>=14 && Number(y)<=221));
    }
  }
});

test("first stages introduce the operation with non-assessed diagrams",()=>{
  for(const unit of ["parallel-shapes","area-measure"]){
    const [first,...rest]=courses[unit].stages;
    assert.ok(first.intro?.picture);
    assert.notDeepEqual(first.intro.picture,first.example.picture);
    for(const q of [...first.questions,...first.retries.flat()])assert.notDeepEqual(first.intro.picture,q.picture);
    assert.ok(rest.every(stage=>stage.intro===null));
  }
  const {width,height}=courses["area-measure"].stages[0].intro.picture;
  assert.equal(width*height,courses["area-measure"].stages[0].intro.answer);
});
