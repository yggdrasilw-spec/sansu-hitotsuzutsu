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
          await enter(step.digit);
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
    await button("notebook-start").tap();
    assert.equal((await paper.locator(".dividend").innerText()).trim(),"");
    for(let i=0;i<4;i++) await button("notebook-next").press("Enter");
    assert.match(await paper.locator(".dividend").innerText(),/7\s*2/);
    await button("notebook-back").tap();
    assert.equal(await paper.locator(".setup-no-top").count(),1);
    await button("notebook-next").tap();
    await button("notebook-close").tap();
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
    assert.equal(await button("drop-source-2").count(),0);
    assert.equal(await page.locator(".drop-entry #g4next-value").count(),1);
    assert.equal(await paper.locator(".remainder").count(),0);
    const source=await paper.locator(".dividend span").last().boundingBox();
    const target=await button("value").boundingBox();
    assert(Math.abs(source.x+source.width/2-target.x-target.width/2)<2,"same notebook column");
    assert.equal(await page.locator("[data-notebook-guide]").count(),0);
    await enter(21);
    assert.match(await page.locator(".carry-status").innerText(),/数字を 一つだけ/);
    await button("hint").tap();
    await button("more").tap();
    assert.equal(await page.locator(".dividend [data-notebook-guide]").count(),1);
    assert.equal(await page.locator(".drop-entry [data-notebook-guide]").count(),2);
    assert.equal(await page.locator(".g4next-drop-arrow").count(),1);
    await fits();
    if(process.env.QA_SHOTS) await page.screenshot({path:path.join(process.env.QA_SHOTS,"notebook-cell-320.png"),fullPage:true});
    await enter(1);
    await page.reload();
    assert.equal(await page.locator(".drop-entry #g4next-value").count(),0);
    assert.match(await paper.locator(".drop-entry").innerText(),/2\s+1/);
    assert.equal(await button("value").inputValue(),"");
    await enter(1);
    assert.match(await page.locator(".carry-status").innerText(),/前の あまり/);
    await enter(21);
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
    await enter(18);
    await enter("08");
    assert.equal(await page.locator(".drop-entry #g4next-value").count(),1);
    assert.equal(await button("value").getAttribute("aria-label"),"一の位に おろす 数字");
    await page.setViewportSize({width:390,height:780});
    await fits();
    await button("value").tap();
    await enter("８");
    assert.match(await paper.locator(".drop-entry").innerText(),/1\s+8/);
    assert.equal(await button("value").inputValue(),"");
    await page.setViewportSize({width:1024,height:780});
    await fits();
    if(process.env.QA_SHOTS) await page.screenshot({path:path.join(process.env.QA_SHOTS,"notebook-read-1024.png"),fullPage:true});
    await enter(18);
    await finish(twoDigitDrop.build(1),4);
    assert.equal(await page.locator('a[href*="tutor-lab"][href$="#watch/divpen"]').count(),1);
    assert.equal(await page.locator('a[href="?lecture=divpen&practice=standard#division-column/3"]').count(),1);
    await fits();
    assert.deepEqual(errors,[]);
    console.log("Division drop: two separate demonstrations, source and destination, wrong digit, reload, four graded problems and separate lecture practice at 320/1024px.");
  }finally{await browser.close();}
}
main().catch(error=>{console.error(error);process.exitCode=1;});
