"use strict";

const assert=require("node:assert/strict");
const path=require("node:path");
const {pathToFileURL}=require("node:url");
const {chromium}=require(process.env.PLAYWRIGHT_MODULE || "playwright");
const {stages}=require("../grade-four-division.js");

const stage=stages[4];
const url=pathToFileURL(path.resolve(__dirname,"../index.html")).href;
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
    const quotients=page.locator("#g4next-visual .g4next-quotient > span");
    const inCell=()=>paper.locator("#g4next-value");
    const fit=()=>page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth);
    const shot=async name=>{if(process.env.QA_SHOTS) await page.screenshot({path:path.join(process.env.QA_SHOTS,name+".png"),fullPage:true});};
    const enter=async number=>{
      await button("value").fill(String(number));
      await button("value").press("Enter");
    };
    const solveStep=async step=>{
      if(step.options) {
        await button("option-"+step.answer).tap();
        await button("check").press("Enter");
      } else {
        if(step.kind==="drop") {
          assert.equal(await paper.locator(".drop-entry #g4next-value").count(),1);
          await enter(step.digit);
        }
        await enter(step.answer);
      }
    };
    const solve=async (task,start=0)=>{
      for(const step of task.steps.slice(start)) await solveStep(step);
      await button("next").press("Enter");
    };
    await page.goto(url+"#division-column");
    await page.locator('a[href="#division-column/5"]').first().tap();
    const guide=stage.build(0);
    const zeroAt=guide.steps.findIndex(step=>step.kind==="quotient" && step.answer===0);
    for(const step of guide.steps.slice(0,zeroAt)) {
      await button("trace").press("Enter");
      if(step.kind==="drop") await button("trace").press("Enter");
    }
    assert.match(await paper.innerText(),/609 ÷ 3/);
    assert.match(await page.locator("#g4next-visual summary").innerText(),/左はし/);
    await page.locator("#g4next-visual summary").tap();
    assert.match(await page.locator("#g4next-visual details").innerText(),/124 ÷ 6/);
    await shot("zero-guide-320");
    await button("trace").press("Enter");
    assert.equal(await quotients.nth(1).innerText(),"0");
    for(const step of guide.steps.slice(zeroAt+1)) {
      await button("trace").press("Enter");
      if(step.kind==="drop") await button("trace").press("Enter");
    }
    await button("next").tap();

    const first=stage.build(1);
    const last=first.steps.findIndex(step=>step.kind==="quotient" && step.answer===0);
    for(const step of first.steps.slice(0,last)) {
      if(step.kind==="drop" && step.left>0) {
        await enter(step.answer);
        assert.equal(await paper.locator(".drop-entry #g4next-value").count(),1);
      }
      await solveStep(step);
    }
    assert.match(await paper.innerText(),/521 ÷ 4/);
    const zeroInput=page.locator(".g4next-quotient > span").nth(2).locator("#g4next-value");
    assert.equal(await zeroInput.count(),1);
    assert.equal(await zeroInput.getAttribute("aria-label"),"商の 一の位");
    await enter("");
    assert.match(await page.locator(".carry-status").innerText(),/答えを 入れて/);
    await enter(1);
    assert.match(await page.locator(".carry-status").innerText(),/大きすぎる/);
    await button("hint").tap();
    await button("more").tap();
    await button("more").tap();
    assert.match(await button("help").innerText(),/0回/);
    assert.doesNotMatch(await button("help").innerText(),/521 ÷ 4/);
    await button("hint").tap();
    await button("value").fill("０");
    await page.reload();
    assert.equal(await zeroInput.inputValue(),"０");
    await zeroInput.press("Enter");
    assert.equal(await quotients.nth(2).innerText(),"0");
    await solve(first,last+1);
    assert.match(await page.locator(".carry-progress").innerText(),/べつの 問題/);
    await solve(stage.build(4));
    await solve(stage.build(2));

    assert.match(await paper.innerText(),/122 ÷ 4/);
    assert.equal(await inCell().count(),0);
    assert.equal(await quotients.nth(0).innerText(),"");
    await button("option-1").tap();
    await button("check").press("Enter");
    assert.match(await page.locator(".carry-status").innerText(),/空けて/);
    await button("hint").tap();
    await button("more").tap();
    assert.equal(await page.locator(".dividend [data-notebook-guide]").count(),1);
    await page.setViewportSize({width:390,height:790});
    assert(await fit());
    await shot("zero-leading-390");
    await solveStep(stage.build(3).steps[0]);
    assert.equal(await quotients.nth(0).innerText(),"");
    assert.equal(await quotients.nth(1).locator("#g4next-value").count(),1);
    await solve(stage.build(3),1);

    const retry=stage.build(6);
    assert.match(await paper.innerText(),/143 ÷ 7/);
    const stop=retry.steps.findIndex(step=>step.kind==="drop");
    for(const step of retry.steps.slice(0,stop)) await solveStep(step);
    const drop=retry.steps[stop];
    const source=await paper.locator(".dividend span").last().boundingBox();
    const target=await paper.locator(".drop-entry #g4next-value").boundingBox();
    assert(Math.abs(source.x+source.width/2-target.x-target.width/2)<2,"same notebook column");
    await enter(drop.digit);
    await page.reload();
    assert.equal(await paper.locator(".drop-entry #g4next-value").count(),0);
    await enter(drop.answer);
    await page.setViewportSize({width:1024,height:790});
    assert(await fit());
    await shot("zero-end-1024");
    await solve(retry,stop+1);
    assert.match(await page.locator(".g4next-lesson").innerText(),/べつの 問題で 自分で できた 2問/);

    const saved=await page.evaluate(k=>JSON.parse(localStorage.getItem(k))[4],key);
    assert.deepEqual(saved.results.map(result=>result.first.kind),["supported","independent","supported"]);
    await page.evaluate(k=>{
      const old=JSON.parse(localStorage.getItem(k));
      const {results,keys}=old[4];
      old[4]={mode:"work",keys,results:results.slice(0,2),move:1,answer:"5",hint:0,used:0,wrong:false,note:""};
      localStorage.setItem(k,JSON.stringify(old));
    },key);
    await page.reload();
    const legacy=stage.legacyBuild(3);
    assert.match(await paper.innerText(),new RegExp(legacy.model.n+" ÷ "+legacy.model.d));
    assert.equal(await inCell().inputValue(),"5");
    await solve(legacy,1);
    assert.match(await page.locator(".g4next-lesson").innerText(),/はじめに 自分で できた 2問/);
    assert.deepEqual(errors,[]);
    console.log("Quotient zero: guide, leading blank, middle/end zero, aligned drop, hints, historical draft, and retry at 320/390/1024px.");
  } finally {await browser.close();}
}

main().catch(error=>{console.error(error);process.exitCode=1;});
