"use strict";
const assert=require("node:assert/strict");
const {pathToFileURL}=require("node:url");
const {resolve}=require("node:path");
const {chromium}=require(process.env.PLAYWRIGHT_MODULE || "playwright");
const live="https://yggdrasilw-spec.github.io/sansu-hitotsuzutsu/";
const url=process.env.LESSON_URL || pathToFileURL(resolve(__dirname,"../index.html")).href;
(async()=>{
 const browser=await chromium.launch({channel:"chrome"});
 try {
  for(const width of [320,1024]){
   const useTouch=width===320;
   const context=await browser.newContext({viewport:{width,height:820},hasTouch:useTouch,isMobile:useTouch});
   await context.route("**/*",r=>{
    const target=r.request().url();
    return target.startsWith("file:") || target.startsWith(live) ? r.continue() : r.abort();
   });
   const page=await context.newPage();
   const errors=[];
   page.on("pageerror",error=>errors.push(error.message));
   page.setDefaultTimeout(14000);
   await page.goto(url+"#column/9",{waitUntil:"commit"});
   const act=(selector)=>useTouch?page.locator(selector).tap():page.locator(selector).press("Enter");
   const examples=[[9,[[4,0,6],[3,10,6],[3,9,16]]],[10,[[6,0,3],[5,10,3],[5,9,13]]]];
   for(const [stage,counts] of examples){
    if(stage===10) await page.evaluate(()=>location.hash="column/10");
    for(const [i,expected] of counts.entries()){
     await page.locator("#column-example-next").waitFor();
     const vals=()=>page.locator(".column-exchange-lanes [data-count]").evaluateAll(nodes=>nodes.map(e=>Number(e.dataset.count)));
     assert.deepEqual(await vals(),expected);
     assert.equal(await page.locator(".column-exchange-lanes del").count(),stage===10&&i?2:0);
     if(i===1 && !url.startsWith("https:")){
      await page.reload({waitUntil:"domcontentloaded"});
      await page.locator("#column-example-next").waitFor();
      assert.deepEqual(await vals(),expected);
     }
     assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth===innerWidth));
     if(process.env.QA_SHOTS && width===320) await page.locator(".column-lesson").screenshot({path:resolve(process.env.QA_SHOTS,"after-column-"+stage+"-"+i+".png")});
     await act("#column-example-next");
    }
    await page.locator(stage===9?".column-choices":".column-work-tile").first().waitFor();
    assert.equal(await page.locator(".column-exchange-lanes").count(),0);
    assert.ok(await page.locator(".column-board").count());
   }
   assert.deepEqual(errors,[]);
   await context.close();
   console.log(width+"px: zero-place exchange, rewritten digits, exercise entry and touch or Enter");
  }
 } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
