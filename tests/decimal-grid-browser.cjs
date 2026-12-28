"use strict";
const assert=require("node:assert/strict");
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||"playwright");
const {pathToFileURL}=require("node:url");
const path=require("node:path");
const {place}=require("../grade-four-decimals.js");

(async()=>{
  const browser=await chromium.launch({channel:"chrome"});
  try{
    const page=await browser.newPage({viewport:{width:320,height:780},hasTouch:true});
    const root=pathToFileURL(path.join(__dirname,"../index.html")).href;
    await page.route(/^https?:/,route=>route.abort());
    const errors=[];
    page.on("pageerror",error=>errors.push(error.message));
    page.setDefaultTimeout(7000);
    const by=id=>page.locator("#g4next-"+id);
    const cells=page.locator("#g4next-visual [data-paint-cell]");
    const painted=()=>cells.evaluateAll(items=>items.filter(x=>x.getAttribute("aria-pressed")==="true").map(x=>Number(x.dataset.paintCell)));
    const stroke=async (from,to)=>{
      const center=async i=>{
        const cell=cells.nth(i);
        await cell.scrollIntoViewIfNeeded();
        const r=await cell.boundingBox();
        return {x:r.x+r.width/2,y:r.y+r.height/2};
      };
      const a=await center(from), b=await center(to);
      await page.mouse.move(a.x,a.y);
      await page.mouse.down();
      await page.mouse.move(b.x,b.y);
      await page.mouse.up();
    };
    for(const index of [0,1,2]){
      await page.goto(root+"#decimal-place/"+(index+1));
      await by("trace").waitFor();
      assert.equal(await cells.count(),10);
      assert.equal(await by("range").count(),0);
      assert.equal(await by("value").count(),0);
      await by("trace").tap();
      assert.equal(await page.locator(".g4dec-paint-cells .filled").count(),place.stages[index].build(0).steps[0].answer);
      await by("trace").tap();
      await by("next").tap();
      const [fill,read]=place.stages[index].build(1).steps;
      assert.deepEqual(await painted(),[]);
      assert.equal(await by("range").count(),0);
      assert.equal(await by("value").count(),0);
      if(index===1) assert.equal(await page.locator(".g4dec-hundred").locator("button, .g4dec-hundred-rest > span").count(),100);
      if(index===2) assert.equal(await page.locator(".g4dec-zoom > span").count(),100);
      await cells.nth(0).tap();
      assert.deepEqual(await painted(),[0]);
      await cells.nth(0).tap();
      await stroke(0,3);
      assert.deepEqual(await painted(),[0,1,2,3]);
      await stroke(1,2);
      assert.deepEqual(await painted(),[0,3]);
      await cells.nth(1).press("ArrowRight");
      assert.equal(await page.evaluate(()=>document.activeElement.dataset.paintCell),"2");
      await page.keyboard.press("Space");
      assert.deepEqual(await painted(),[0,2,3]);
      await page.reload();
      assert.deepEqual(await painted(),[0,2,3]);
      assert.match(await by("paint-count").innerText(),/3こ/);
      if(index===1 && process.env.QA_SHOTS)
        await page.screenshot({path:path.join(process.env.QA_SHOTS,"decimal-hundred-direct.png"),fullPage:true});
      const chosen=Array.from({length:fill.answer},(_,i)=>9-i);
      for(const i of Array.from({length:10},(_,i)=>i)){
        if(chosen.includes(i)!==(await painted()).includes(i)) await cells.nth(i).tap();
      }
      await by("check").tap();
      assert.equal(await cells.count(),0);
      assert.deepEqual(await page.locator(".g4dec-paint-cells > span").evaluateAll(items=>
        items.flatMap((item,i)=>item.classList.contains("filled")?[i]:[])),chosen.toSorted((a,b)=>a-b));
      await by("value").fill(read.answer);
      await by("value").press("Enter");
      await by("next").tap();
      assert.deepEqual(await painted(),[]);
      assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    }
    assert.deepEqual(errors,[]);
    console.log("Three decimal-partition stages: two ways to paint and erase, keyboard, exact count, saved draft, separate read-back and reset.");
  }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
