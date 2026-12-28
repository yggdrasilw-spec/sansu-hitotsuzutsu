"use strict";

const assert=require("node:assert/strict");
const path=require("node:path");
const {pathToFileURL}=require("node:url");
const {chromium}=require(process.env.PLAYWRIGHT_MODULE || "playwright");
const {stages,twoDigitDrop}=require("../grade-four-division.js");

async function main(){
  const root=pathToFileURL(path.join(__dirname,"..","index.html")).href;
  const browser=await chromium.launch({channel:"chrome"});
  try{
    const page=await browser.newPage({viewport:{width:320,height:780},hasTouch:true,isMobile:true});
    const errors=[];
    page.on("pageerror",error=>errors.push(error.message));
    page.setDefaultTimeout(8000);
    await page.route(/^https?:/,route=>route.abort());
    const button=id=>page.locator("#g4next-"+id);
    const stage=stages[2];
    const paper=page.locator(".g4next-paper");
    const active=page.locator(".drop-active");
    async function enter(value){
      await button("value").fill(String(value));
      await button("value").press("Enter");
    }
    async function trace(count){
      for(let i=0;i<count;i++) await button("trace").press("Enter");
    }
    async function finish(task,start=0){
      for(const step of task.steps.slice(start)){
        if(step.kind==="drop") {
          assert.equal(await active.count(),0);
          assert.doesNotMatch(await paper.locator(".partial").last().innerText(),/↓/);
        }
        await enter(step.answer);
      }
      await button("next").press("Enter");
    }
    async function fits(){
      assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    }
    await page.goto(root+"#division-column");
    await page.locator('a[href="#division-column/3"]').first().tap();
    await button("trace").waitFor();
    await trace(3);
    assert.match(await paper.innerText(),/72 ÷ 3/);
    assert.equal(await active.innerText(),"1\n□");
    assert.equal(await button("value").count(),0);
    await button("drop-target").tap();
    assert.match(await page.locator(".carry-status").innerText(),/先に、上の/);
    await button("drop-source-1").tap();
    assert.equal(await button("drop-source-1").getAttribute("aria-pressed"),"true");
    await button("drop-target").press("Enter");
    assert.match(await paper.locator(".partial").last().innerText(),/12|1\s+2/);
    await trace(3);
    await button("next").press("Enter");

    const task=stage.build(1);
    for(const step of task.steps.slice(0,3)) await enter(step.answer);
    assert.equal(await button("drop-source-2").count(),1);
    assert.equal(await page.locator("[data-drop-guide]").count(),0);
    await enter(1);
    assert.match(await page.locator(".carry-status").innerText(),/前の あまりを、その 左に/);
    await button("hint").tap();
    await button("more").tap();
    assert.equal(await page.locator("[data-drop-guide]").count(),2);
    await button("drop-source-0").tap();
    assert.match(await page.locator(".carry-status").innerText(),/すぐ 右どなり/);
    await button("drop-source-2").tap();
    await page.reload();
    assert.equal(await button("drop-source-2").getAttribute("aria-pressed"),"true");
    assert.equal(await button("value").inputValue(),"1");
    await fits();
    if(process.env.QA_SHOTS) await page.screenshot({path:path.join(process.env.QA_SHOTS,"division-drop-320.png"),fullPage:true});
    await button("drop-target").tap();
    assert.equal(await button("help").count(),0);
    assert.match(await paper.locator(".partial").last().innerText(),/21|2\s+1/);
    await finish(task,4);
    assert.match(await page.locator(".carry-progress").innerText(),/べつの 問題/);
    for(const seed of [4,2,3]) await finish(stage.build(seed));
    assert.match(await page.locator(".g4next-lesson").innerText(),/自分で できた 2問/);
    assert.match(await page.locator(".g4next-lesson").innerText(),/支援を 使って できた 1問/);
    assert.match(await page.locator(".g4next-lesson").innerText(),/べつの 問題で 自分で できた 1問/);

    await page.setViewportSize({width:1024,height:780});
    await page.goto(root+"?lecture=divpen#division-column/3");
    await button("trace").waitFor();
    await trace(3);
    assert.match(await paper.innerText(),/56 ÷ 2/);
    await button("drop-source-1").press("Enter");
    await button("drop-target").press("Enter");
    assert.match(await paper.locator(".partial").last().innerText(),/16|1\s+6/);
    await trace(3);
    await button("next").press("Enter");
    for(const step of twoDigitDrop.build(1).steps.slice(0,3)) await enter(step.answer);
    await button("drop-source-1").tap();
    await button("drop-target").tap();
    assert.match(await paper.locator(".partial").last().innerText(),/18|1\s+8/);
    assert.equal(await page.locator('a[href*="tutor-lab"][href$="#watch/divpen"]').count(),1);
    assert.equal(await page.locator('a[href="?lecture=divpen&practice=standard#division-column/3"]').count(),1);
    await fits();
    assert.deepEqual(errors,[]);
    console.log("Division drop: two separate demonstrations, source and destination, wrong digit, reload, four graded problems and separate lecture practice at 320/1024px.");
  }finally{await browser.close();}
}
main().catch(error=>{console.error(error);process.exitCode=1;});
