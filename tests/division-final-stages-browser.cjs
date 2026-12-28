"use strict";

const assert=require("node:assert/strict");
const path=require("node:path");
const {pathToFileURL}=require("node:url");
const {chromium}=require(process.env.PLAYWRIGHT_MODULE || "playwright");
const {stages}=require("../grade-four-division.js");
const base=pathToFileURL(path.resolve(__dirname,"../index.html")).href;
const key="sansu-hitotsuzutsu-division-column-v1";

async function main() {
  const browser=await chromium.launch({channel:"chrome"});
  try {
    const page=await browser.newPage({viewport:{width:320,height:790},hasTouch:true,isMobile:true});
    page.setDefaultTimeout(12000);
    await page.route(/^https?:/,route=>route.abort());
    const errors=[];
    page.on("pageerror",e=>errors.push(e.message));
    const button=id=>page.locator("#g4next-"+id);
    const visual=page.locator("#g4next-visual");
    const fits=()=>page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth);
    async function save(name) {
      if(process.env.QA_SHOTS) await page.screenshot({path:path.join(process.env.QA_SHOTS,name+".png"),fullPage:true});
    }
    async function enter(value) {
      await button("value").fill(String(value));
      await button("value").press("Enter");
    }
    async function solve(task,start=0) {
      for(const step of task.steps.slice(start)) {
        if(step.options) {
          await button("option-"+step.answer).tap();
          await button("check").press("Enter");
        } else {
          if(step.kind==="drop") await enter(step.digit);
          await enter(step.answer);
        }
      }
      await button("next").press("Enter");
    }
    async function open(n) {
      await page.goto(base+"#division-column");
      await page.locator('a[href="#division-column/'+n+'"]').first().tap();
    }
    async function guide() {
      await button("trace").waitFor();
      while(await button("trace").count()) await button("trace").press("Enter");
      await button("next").tap();
    }

    const triples=stages[9];
    await open(10);
    assert.match(await visual.innerText(),/100を もとに/);
    await guide();
    assert.match(await visual.innerText(),/328 ÷ 109/);
    assert.doesNotMatch(await page.locator(".g4next-phases").innerText(),/おろす/);
    await enter(4);
    await button("hint").tap();
    await button("more").tap();
    await button("trial-factor").selectOption("4");
    assert.match(await button("help").innerText(),/100×4 ＋ 9×4 ＝ 436/);
    assert(await fits());
    await save("division-three-digit-320");
    await button("hint").tap();
    await enter(3);
    assert.equal(await visual.locator(".product #g4next-value").count(),1);
    await button("value").fill("３２７");
    await page.reload();
    assert.equal(await button("value").inputValue(),"３２７");
    await button("value").press("Enter");
    await enter(1);
    await button("next").tap();
    await solve(triples.build(4));
    assert.match(await visual.innerText(),/568 ÷ 115/);
    await enter(4);
    await enter(460);
    assert.equal(await visual.locator(".remainder #g4next-value").getAttribute("maxlength"),"3");
    await solve(triples.build(2),2);

    await open(11);
    await guide();
    await enter(stages[10].build(1).steps[0].answer);
    assert.match(await visual.innerText(),/小さく した ときの あまり　0/);
    await enter(0);
    await button("next").tap();
    const scaled=stages[10].build(2);
    await enter(scaled.steps[0].answer);
    assert.match(await visual.innerText(),/一つを 10に もどす/);
    assert.equal(await visual.locator(".g4next-story-boxes i").count(),4);
    await save("division-scale-320");
    await enter(4);
    await button("hint").tap();
    await page.reload();
    assert.equal(await button("value").inputValue(),"4");
    await enter(40);
    await button("next").tap();

    const stories=stages[11];
    await open(12);
    await guide();
    for(const seed of [1,2,3]) {
      const story=stories.build(seed);
      for(const step of story.steps.slice(0,3)) await enter(step.answer);
      assert.equal(await visual.locator(".g4next-story-boxes i").count(),story.model.math.quotient);
      assert.equal(await visual.locator(".g4next-story-loose i").count(),story.model.math.remainder);
      assert.equal(await visual.locator("#g4next-value").count(),0);
      if(seed===2) {
        await page.setViewportSize({width:390,height:790});
        assert(await fits());
        await save("division-story-390");
      }
      await solve(story,3);
    }

    const independent=stages[12];
    await open(13);
    assert.equal(await visual.locator(".g4next-notebook").count(),0);
    await solve(independent.build(1));
    assert.equal(await visual.locator(".g4next-quotient #g4next-value").count(),1);
    const arithmetic=independent.build(2);
    for(const step of arithmetic.steps.slice(0,3)) await enter(step.answer);
    const drop=arithmetic.steps[3];
    await enter(drop.digit);
    await page.reload();
    assert.equal(await visual.locator(".drop-entry span").last().innerText(),String(drop.digit));
    await enter(drop.answer);
    await page.setViewportSize({width:1024,height:790});
    assert(await fits());
    await solve(arithmetic,4);
    await solve(independent.build(3));
    const saved=await page.evaluate(k=>JSON.parse(localStorage.getItem(k))[12],key);
    assert.deepEqual(saved.results.map(result=>result.first.kind),["independent","independent","independent"]);

    await page.evaluate(k=>{
      const old=JSON.parse(localStorage.getItem(k));
      old[12]={mode:"work",keys:false,results:old[12].results.slice(0,1),move:3,answer:"68",hint:0,used:0,wrong:false};
      localStorage.setItem(k,JSON.stringify(old));
    },key);
    await page.reload();
    assert.equal(await button("value").inputValue(),"68");
    assert.equal(await visual.locator(".drop-entry").count(),0);
    await enter(drop.answer);
    await solve(arithmetic,4);
    assert.deepEqual(errors,[]);
    console.log("Division /10–13: three-digit divisor and remainder, scale restoration, three story outcomes, independent calculation and legacy/current resume at 320/390/1024px.");
  } finally {await browser.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1;});
