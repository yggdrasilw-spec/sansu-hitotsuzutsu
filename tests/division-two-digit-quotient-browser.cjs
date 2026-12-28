"use strict";

const assert=require("node:assert/strict");
const path=require("node:path");
const {pathToFileURL}=require("node:url");
const {chromium}=require(process.env.PLAYWRIGHT_MODULE || "playwright");
const {stages}=require("../grade-four-division.js");

const stage=stages[8];
const url=pathToFileURL(path.resolve(__dirname,"../index.html")).href;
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
    const paper=page.locator("#g4next-visual .g4next-paper");
    const entry=()=>paper.locator("#g4next-value");
    const fits=()=>page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth);
    const shot=async tag=>{
      if(process.env.QA_SHOTS) await page.screenshot({path:path.join(process.env.QA_SHOTS,tag+".png"),fullPage:true});
    };
    const enter=async number=>{
      await button("value").fill(String(number));
      await button("value").press("Enter");
    };
    async function solve(task,start=0) {
      for(const step of task.steps.slice(start)) {
        if(step.kind==="drop") await enter(step.digit);
        if(step.kind==="multiply" && step.answer>=100) {
          assert.equal(await entry().getAttribute("maxlength"),"3");
          assert.equal(await paper.locator(".product #g4next-value").count(),1);
        }
        await enter(step.answer);
      }
      await button("next").press("Enter");
    }
    await page.goto(url+"#division-column");
    await page.locator('a[href="#division-column/9"]').first().tap();
    await button("notebook-start").tap();
    for(let i=0;i<4;i++) await button("notebook-next").press("Enter");
    await button("notebook-back").tap();
    assert.equal(await paper.locator(".setup-no-top").count(),1);
    await button("notebook-next").tap();
    await button("notebook-close").tap();
    assert.match(await page.locator("#g4next-visual").innerText(),/24×2＝48。いまの 40を こえる/);
    for(const step of stage.build(0).steps) {
      if(step.kind==="multiply") assert.match(await page.locator("#g4next-visual").innerText(),/20×\d ＋ 4×\d/);
      await button("trace").press("Enter");
      if(step.kind==="drop") await button("trace").press("Enter");
    }
    await button("next").tap();

    const first=stage.build(1);
    assert.match(await paper.innerText(),/326 ÷ 25/);
    assert.equal(await entry().getAttribute("aria-label"),"商の 十の位");
    assert.equal(await button("trial-factor").count(),0);
    await enter(13);
    assert.match(await page.locator(".carry-status").innerText(),/1けた/);
    await enter(2);
    assert.match(await page.locator(".carry-status").innerText(),/小さく/);
    await button("hint").tap();
    await button("more").tap();
    await button("trial-factor").selectOption("2");
    assert.match(await button("help").innerText(),/20×2 ＋ 5×2 ＝ 50。いまの 32を こえる/);
    assert.equal(await entry().inputValue(),"2");
    assert(await fits());
    await shot("division-two-digit-320");
    await page.reload();
    assert.equal(await button("trial-factor").inputValue(),"2");
    await button("trial-factor").selectOption("1");
    assert.match(await button("help").innerText(),/25。いまの 32を こえない/);
    await button("more").tap();
    assert.match(await button("help").innerText(),/べつの 問題/);
    assert.doesNotMatch(await button("help").innerText(),/326 ÷ 25/);
    await button("hint").tap();
    await enter(1);
    assert.equal(await button("trial-factor").count(),0);
    await button("hint").tap();
    await button("more").tap();
    assert.match(await button("help").innerText(),/20×1 ＋ 5×1/);
    await button("hint").tap();
    await enter(25);
    await enter(7);
    await enter(76);
    assert.equal(await paper.locator(".drop-entry #g4next-value").count(),1);
    const source=await paper.locator(".dividend span").last().boundingBox();
    const target=await entry().boundingBox();
    assert(Math.abs(source.x+source.width/2-target.x-target.width/2)<2,"same notebook column");
    await enter(6);
    await page.reload();
    assert.match(await paper.locator(".drop-entry").innerText(),/7\s+6/);
    await enter(76);
    await solve(first,4);
    assert.match(await page.locator(".carry-progress").innerText(),/べつの 問題/);
    await page.setViewportSize({width:390,height:790});
    assert(await fits());
    await solve(stage.build(4));
    await solve(stage.build(2));
    await page.setViewportSize({width:1024,height:790});
    assert(await fits());
    await solve(stage.build(3));
    const saved=await page.evaluate(k=>JSON.parse(localStorage.getItem(k))[8],key);
    assert.deepEqual(saved.results.map(r=>r.first.kind),["supported","independent","independent"]);
    assert.equal(saved.results[0].retry.kind,"independent");

    await page.evaluate(k=>{
      const old=JSON.parse(localStorage.getItem(k));
      old[8]={mode:"work",keys:false,results:old[8].results.slice(0,2),move:1,answer:"27",hint:0,used:0,wrong:false,note:""};
      localStorage.setItem(k,JSON.stringify(old));
    },key);
    await page.reload();
    const legacy=stage.legacyBuild(3);
    assert.match(await paper.innerText(),new RegExp(legacy.model.n+" ÷ "+legacy.model.d));
    assert.equal(await entry().inputValue(),"27");
    await solve(legacy,1);
    assert.match(await page.locator(".g4next-lesson").innerText(),/はじめに 自分で できた 2問/);
    assert.deepEqual(errors,[]);
    console.log("Two-digit divisor and quotient: write order, trial-product hints, four phases, three-digit product, old/new resume and independent retry at 320/390/1024px.");
  } finally {await browser.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1;});
