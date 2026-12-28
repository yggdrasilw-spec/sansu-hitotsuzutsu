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
    await page.route(/^https?:/,route=>route.abort());
    const errors=[];
    page.on("pageerror",e=>errors.push(e.message));
    const button=id=>page.locator("#g4next-"+id);
    const paper=page.locator("#g4next-visual .g4next-paper");
    const fit=()=>page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth);
    const state=i=>page.evaluate(({key,i})=>JSON.parse(localStorage.getItem(key))[i],{key,i});
    const shot=async name=>{
      if(process.env.QA_SHOTS) await page.screenshot({path:path.join(process.env.QA_SHOTS,name+".png"),fullPage:true});
    };
    async function enter(value) {
      await button("value").fill(String(value));
      await button("value").press("Enter");
    }
    async function choose(index) {
      await button("option-"+index).tap();
      await button("check").press("Enter");
    }
    async function solve(task,start=0) {
      for(const step of task.steps.slice(start)){
        if(step.options) await choose(step.answer);
        else await enter(step.answer);
      }
      await button("next").press("Enter");
    }
    async function start(route) {
      await page.goto(base+"#division-column");
      await page.locator('a[href="#division-column/'+route+'"]').first().tap();
    }
    async function workFromGuide() {
      while(await button("trace").count()) await button("trace").press("Enter");
      await button("next").tap();
    }

    const intro=stages[6];
    await start(7);
    await button("notebook-start").tap();
    await button("notebook-next").tap();
    assert.equal(await paper.locator(".setup-no-side").count(),1);
    for(let i=0;i<3;i++) await button("notebook-next").press("Enter");
    await button("notebook-close").tap();
    assert.match(await page.locator("#g4next-visual").innerText(),/一の位/);
    await workFromGuide();
    assert.match(await paper.innerText(),/67 ÷ 22/);
    assert.equal(await paper.locator(".g4next-quotient").getByRole("textbox",{name:"商の 一の位"}).count(),1);
    await enter(4);
    assert.match(await page.locator(".carry-status").innerText(),/小さく/);
    await button("hint").tap();
    await button("more").tap();
    await button("trial-factor").selectOption("4");
    assert.match(await button("help").innerText(),/20×4 ＋ 2×4 ＝ 88/);
    await button("hint").tap();
    await enter(3);
    assert.equal(await paper.locator(".product #g4next-value").count(),1);
    await button("value").fill("６６");
    await page.reload();
    assert.equal(await button("value").inputValue(),"６６");
    await button("value").press("Enter");
    assert.equal(await paper.locator(".remainder #g4next-value").count(),1);
    await shot("division-intro-320");
    assert(await fit());
    await enter(1);
    await button("next").tap();
    await solve(intro.build(4));
    await solve(intro.build(2));
    await solve(intro.build(3));
    assert.deepEqual((await state(6)).results.map(r=>r.first.kind),["supported","independent","independent"]);

    const trial=stages[7];
    await start(8);
    const guide=trial.build(0);
    assert.equal(await paper.locator(".g4next-provisional").innerText(),String(guide.steps[0].trial));
    await workFromGuide();
    // This first practice has a smaller-than-needed estimate.
    const low=trial.build(1);
    assert.match(await paper.innerText(),/86 ÷ 28/);
    assert.equal(await paper.locator(".g4next-provisional").innerText(),"2");
    assert.equal((await paper.locator(".g4next-trial-row").innerText()).replace(/\D/g,""),"56");
    assert.equal(await button("value").count(),0);
    await choose(0);
    assert.equal(await paper.locator(".g4next-provisional").count(),1);
    await button("hint").tap();
    await button("more").tap();
    assert.match(await button("help").innerText(),/86−56＝30/);
    await page.setViewportSize({width:390,height:790});
    await shot("division-trial-390");
    assert(await fit());
    await page.reload();
    assert.equal(await button("option-0").getAttribute("aria-pressed"),"true");
    assert.match(await button("help").innerText(),/残りの 30/);
    await choose(1);
    assert.equal(await paper.locator(".g4next-provisional").count(),0);
    assert.equal(await button("help").count(),0);
    assert.equal(await paper.locator(".g4next-quotient #g4next-value").count(),1);
    await solve(low,1);
    await solve(trial.build(4));
    assert.equal(trial.build(2).steps[0].answer,2);
    await choose(2);
    assert.equal(await paper.locator(".g4next-provisional").count(),0);
    await solve(trial.build(2),1);
    const high=trial.build(3);
    assert.equal(high.steps[0].answer,0);
    await page.setViewportSize({width:1024,height:790});
    assert(await fit());
    await solve(high);
    const saved=await state(7);
    assert.deepEqual(saved.results.map(r=>r.first.kind),["supported","independent","independent"]);
    assert.equal(saved.results[0].retry.kind,"independent");

    await page.evaluate(key=>{
      const before=JSON.parse(localStorage.getItem(key));
      before[7]={mode:"work",move:1,results:[],keys:false,hint:0,used:0,wrong:false,answer:"3"};
      localStorage.setItem(key,JSON.stringify(before));
    },key);
    await page.reload();
    assert.equal(await page.locator(".g4next-provisional").count(),0);
    assert.equal(await button("value").inputValue(),"3");
    await enter(3);
    await button("next").tap();
    assert.equal(await paper.locator(".g4next-provisional").count(),1);
    assert.equal((await state(7)).trialNotebook,true);
    assert.deepEqual(errors,[]);
    console.log("Division /7–8: in-cell writing, two-place multiplication, provisional product, all three decisions, old/new resume and independent retries at 320/390/1024px.");
  } finally {await browser.close();}
}
main().catch(error=>{console.error(error);process.exitCode=1;});
