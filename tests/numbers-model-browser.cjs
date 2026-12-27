"use strict";
const assert = require("node:assert/strict");
const path = require("node:path");
const {pathToFileURL} = require("node:url");
const {chromium} = require(process.env.PLAYWRIGHT_MODULE || "playwright");
const root = process.env.LESSON_URL || pathToFileURL(path.resolve(__dirname,"../index.html")).href;
const stages = [2,4,5,6,7,8,9,10,12,13,14,15,17];
(async () => {
 const browser = await chromium.launch({channel:"chrome"});
 try {
  for (const width of [320,1024]) {
   const touch = width === 320;
   const context = await browser.newContext({viewport:{width,height:820},hasTouch:touch,isMobile:touch});
   await context.route(/^https?:/,route=>route.request().url().startsWith("https://yggdrasilw-spec.github.io/") ? route.continue() : route.abort());
   const page = await context.newPage();
   const act = selector => touch ? page.locator(selector).tap() : page.locator(selector).press("Enter");
   const selectCorrect = async () => {
    const index = await page.evaluate(()=>sortedOptions(question()).findIndex(option=>option.value===question().correct));
    await act("#pick-"+index);
    await act("#check");
   };
   for (const step of stages) {
    await page.goto(root+"#numbers/"+step,{waitUntil:"domcontentloaded"});
    const sample = page.locator(".numbers-model");
    await sample.waitFor();
    assert.equal(await sample.getAttribute("open"),null);
    await act(".numbers-model summary");
    assert.notEqual(await sample.getAttribute("open"),null,step);
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false,step);
    if (step===9) {
     assert.equal(await sample.locator(".ten").count(),10);
     assert.equal(await sample.locator(".hundred").count(),1);
     await page.reload({waitUntil:"domcontentloaded"});
     assert.notEqual(await sample.getAttribute("open"),null);
     const original = await page.evaluate(()=>question().prompt);
     await selectCorrect();
     assert.match(await page.locator("#next").innerText(),/べつの もんだい/);
     await act("#next");
     assert.equal(await sample.count(),0);
     assert.notEqual(await page.evaluate(()=>question().prompt),original);
     await selectCorrect();
     await act("#next");
     const result = await page.evaluate(()=>state.results[0]);
     assert.deepEqual(result,{firstIndependent:false,supported:true,retryIndependent:true});
    }
   }
   for (const step of [11,16]) {
    await page.goto(root+"#numbers/"+step,{waitUntil:"domcontentloaded"});
    await page.locator("#stage-title").waitFor();
    assert.equal(await page.locator(".numbers-model").count(),0,step);
   }
   console.log(width+"px: 13 separate models, 2 maintained routes, support and fresh independent retry");
   await context.close();
  }
 } finally { await browser.close(); }
})().catch(error=>{console.error(error);process.exitCode=1});

