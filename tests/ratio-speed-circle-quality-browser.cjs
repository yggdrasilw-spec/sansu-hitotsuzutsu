"use strict";

const assert=require("node:assert/strict");
const path=require("node:path");
const {pathToFileURL}=require("node:url");
const {chromium}=require(process.env.PLAYWRIGHT_MODULE || "playwright");
const {courses,variant}=require("../grade-five-data");
const {units,targets,choiceLabels,board,numeric,circleVariant}=require("../grade6-geometry-data");
const file=pathToFileURL(path.resolve(__dirname,"../index.html")).href;

(async()=>{
  const browser=await chromium.launch({channel:"chrome"});
  const context=await browser.newContext({viewport:{width:320,height:800},hasTouch:true});
  await context.route("https://**/*",route=>route.abort());
  const page=await context.newPage();
  page.setDefaultTimeout(15000);
  page.setDefaultNavigationTimeout(45000);
  let touch=true;
  const errors=[];
  page.on("pageerror",e=>errors.push(e.message));
  const at=id=>page.locator("#"+id);
  const act=id=>touch?at(id).tap():at(id).press("Enter");
  const go=id=>page.goto(file+"#"+id,{waitUntil:"domcontentloaded"});
  const input=async (id,value)=>{
    await at(id).fill(String(value));
    await at(id).press("Enter");
  };
  const fits=async()=>assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
  const saved=(id,index)=>page.evaluate(([id,index])=>JSON.parse(localStorage.getItem("sansu-hitotsuzutsu-"+id+"-v1"))[index],[id,index]);

  async function answerFive(q) {
    if (q.kind==="match-measures" && q.guided) {
      const equivalent=q.model.count*q.model.factor;
      const control=page.locator('[data-geometry="'+equivalent+'"]');
      if (touch) await control.tap();
      else await control.press("Enter");
    }
    if (q.control==="base-trace") {
      await act("g5-ratio-set-base");
      return act("g5-check");
    }
    if (q.control==="ratio-line") {
      await act("g5-ratio-mark-"+q.model.ticks.indexOf(q.answer));
      return act("g5-check");
    }
    if (q.control==="densityTrace") {
      for(const suffix of ["trace-a","trace-b","trace-b","trace-pick-b"]) await act("g5-measure-"+suffix);
      return act("g5-check");
    }
    if (q.control==="motion") {
      assert.ok(await at("g5-measure-time-back").isDisabled());
      for(let t=0;t<q.model.seconds;t++) await act("g5-measure-time-next");
      assert.ok(await at("g5-measure-time-next").isDisabled());
      assert.equal(await page.evaluate(()=>document.activeElement.id),"g5-measure-motion-question");
      await act("g5-measure-race-"+q.answer);
      return act("g5-check");
    }
    if (q.equation) await act("g5-check-choice-"+q.equation.choices.indexOf(q.equation.answer));
    else if (q.choices) return act("g5-check-choice-"+q.choices.indexOf(q.answer));
    return input("g5-value",q.answer);
  }

  async function answerCircle(q) {
    for (const phase of q.phases) {
      const expected=targets[phase](q);
      if (board.has(phase)) {
        const start=phase==="slice"?4:0;
        const step=phase==="slice"?4:1;
        for(let value=start;value<expected;value+=step) await act("g6-plus");
        await act("g6-check");
      } else if (numeric.has(phase)) {
        await input("g6-value",phase==="area"?expected+" cm²":expected);
      } else {
        assert.ok(choiceLabels[phase].some(([id])=>id===expected));
        await act("g6-pick-"+expected);
        await act("g6-check");
      }
    }
  }

  try {
    for (const id of ["percentage-ratio","unit-speed","circle-area"]) {
      const circle=id==="circle-area";
      const course=(circle?units:courses)[id];
      let count=0;
      for(const [i,stage] of course.stages.entries()) {
        await go(id+"/"+(i+1));
        for(const q of stage.rows) {
          touch=count%2===0;
          if(circle) await answerCircle(q);
          else await answerFive(q);
          await act(circle?"g6-next":"g5-next");
          await fits();
          count++;
        }
        assert.equal((await saved(id,i)).results.length,stage.rows.length);
      }
      console.log(id+": "+count+" original items");
    }

    await page.evaluate(()=>localStorage.clear());
    const ratio=courses["percentage-ratio"];
    const final=ratio.stages.at(-1);
    await go("percentage-ratio/8");
    for (const q of final.rows.slice(0,2)) {
      await answerFive(q);
      await act("g5-next");
    }
    const converting=final.rows[2];
    await input("g5-value",converting.answer/100);
    await at("g5-practice").waitFor();
    await act("g5-practice");
    for (const mode of ["practice","retry"]) {
      const row=variant(ratio,final,2,mode);
      assert.equal(row.unit,converting.unit);
      assert.match(await at("g5-prompt").innerText(),/百分率/);
      await answerFive(row);
      await act("g5-next");
    }
    assert.equal((await saved("percentage-ratio",7)).results[2].retry,"independent");
    console.log("Percentage notation kept through both fresh items.");
    // A retry already open before this release retains its problem and input.
    const old = variant(ratio,final,2,"retry",true);
    await page.evaluate(()=>{
      const key="sansu-hitotsuzutsu-percentage-ratio-v1";
      const all=JSON.parse(localStorage.getItem(key));
      all[7]={...all[7],results:all[7].results.slice(0,2),recovery:"retry",value:"0.2"};
      delete all[7].ratioRetryNotation;
      localStorage.setItem(key,JSON.stringify(all));
    });
    await page.reload({waitUntil:"domcontentloaded"});
    assert.equal(await at("g5-prompt").innerText(),old.prompt);
    assert.equal(await at("g5-value").inputValue(),"0.2");

    const speed=courses["unit-speed"].stages[3].rows[0];
    await go("unit-speed/4");
    for(let t=0;t<speed.model.seconds;t++) await at("g5-measure-time-next").press("Enter");
    await at("g5-measure-time-back").press("Enter");
    assert.equal(await at("g5-check").count(),0);
    await tapToFinish();
    assert.ok(await at("g5-check").isDisabled());
    await checkSpeedTime();
    console.log("Speed end stops, same-time distances and cleared selection verified.");

    const speedCourse=courses["unit-speed"];
    const speedFinal=speedCourse.stages[8];
    await go("unit-speed/9");
    for(const row of speedFinal.rows.slice(0,2)) {
      await answerFive(row);
      await act("g5-next");
    }
    const rate=speedFinal.rows[2];
    await act("g5-check-choice-"+rate.equation.choices.findIndex(choice=>choice!==rate.equation.answer));
    await act("g5-practice");
    assert.ok(await page.locator(".g5-rate-table").isVisible());
    for(const mode of ["practice","retry"]) {
      const row=variant(speedCourse,speedFinal,2,mode);
      assert.equal(row.unit,rate.unit);
      if(mode==="retry") assert.equal(await page.locator(".g5-rate-table,#g5-hint").count(),0);
      await answerFive(row);
      await act("g5-next");
    }
    assert.equal((await saved("unit-speed",8)).results[2].retry,"independent");
    console.log("Speed recovery changes quantities while keeping the per-time unit.");

    const circle=units["circle-area"].stages.at(-1);
    await go("circle-area/8");
    for(const [i,q] of circle.rows.entries()) {
      const wrong=i===0 ? Math.round(q.r*628)/100 : targets[q.phases[0]](q)+1;
      const prompt=await at("g6-prompt").innerText();
      await input("g6-value",wrong);
      assert.equal(await at("g6-prompt").innerText(),prompt);
      assert.ok(await at("g6-practice").isVisible());
      const initial=(await saved("circle-area",7)).recovery.firstIssue;
      if(!i) await page.reload({waitUntil:"domcontentloaded"});
      await act("g6-practice");
      const rounds=i===0?2:1;
      for(let round=1;round<=rounds;round++) {
        const issue=(await saved("circle-area",7)).recovery.issue;
        const practice=circleVariant(q,round,true,issue,(await saved("circle-area",7)).recovery.offset);
        assert.match(await at("stage-title").innerText(),/ヒントつき/);
        assert.ok(await at("g6-hint-text").isVisible());
        await answerCircle(practice);
        await act("g6-next");
        assert.equal(await at("g6-hint").count(),0);
        if(round<rounds){
          await input("g6-value",0);
          assert.equal((await saved("circle-area",7)).recovery.firstIssue,initial);
          await act("g6-practice");
        } else {
          const offset=(await saved("circle-area",7)).recovery.offset;
          await answerCircle(circleVariant(q,round,false,issue,offset));
        }
      }
      await act("g6-next");
      const record=(await saved("circle-area",7)).results[i];
      assert.deepEqual([record.firstIssue,record.practice,record.retryIndependent],[initial,rounds,true]);
      await fits();
    }
    assert.match(await page.locator(".geo-lesson").innerText(),/初回に自分でできた問題 0 問/);
    assert.match(await page.locator(".geo-lesson").innerText(),/別の 問題で 自分で できたのは 5問/);
    assert.deepEqual(errors,[]);
    console.log("All five independent circle items recover to distinct questions, including a repeated miss.");

    async function tapToFinish() {
      await at("g5-measure-time-next").tap();
      assert.equal(await page.evaluate(()=>document.activeElement.id),"g5-measure-motion-question");
    }
    async function checkSpeedTime() {
      const label=await page.locator(".g5-measure-svg").getAttribute("aria-label");
      assert.match(label,new RegExp(speed.model.seconds+"秒"));
      assert.match(label,new RegExp("Aは "+speed.model.rate*speed.model.seconds+" m"));
      assert.match(label,new RegExp("Bは "+speed.model.other*speed.model.seconds+" m"));
    }
  } finally {await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
