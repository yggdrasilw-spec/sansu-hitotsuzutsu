"use strict";
const assert = require("node:assert/strict");
const {resolve} = require("node:path");
const {pathToFileURL} = require("node:url");
const {chromium} = require(process.env.PLAYWRIGHT_MODULE || "playwright");

(async () => {
  const browser = await chromium.launch({channel:"chrome"});
  const url = process.env.LESSON_URL || pathToFileURL(resolve(__dirname,"../index.html")).href;
  try {
    for (const width of [320,1024]) {
      const useTouch = width === 320;
      const context = await browser.newContext({viewport:{width,height:820},hasTouch:useTouch,isMobile:useTouch});
      if (!url.startsWith("https:")) await context.route(/^https?:/, route => route.abort());
      const page = await context.newPage();
      const errors = [];
      page.on("pageerror",error=>errors.push(error.message));
      const action = selector => useTouch ? page.locator(selector).tap() : page.locator(selector).press("Enter");
      const sizes = () => page.locator(".column-exchange-pieces .unit-glyph").evaluateAll(pieces=>pieces.map(piece=>{
        const {width,height}=piece.getBoundingClientRect();
        return width*height;
      }));
      for (const [stage,source,destination,startCount,endCount] of [[1,1,0,10,1],[6,0,1,1,10]]) {
        await page.goto(url+"#column/"+stage,{waitUntil:"domcontentloaded"});
        await page.locator("#column-example-next").waitFor();
        assert.equal(await page.locator(".column-work-tile").count(),0);
        const before = await sizes();
        assert.equal(before.length,startCount);
        await action("#column-example-next");
        const after = await sizes();
        assert.equal(after.length,endCount);
        assert.equal(before.reduce((a,b)=>a+b),after.reduce((a,b)=>a+b));
        await page.reload({waitUntil:"domcontentloaded"});
        await page.locator("#column-example-next").waitFor();
        assert.equal((await sizes()).length,endCount);
        await action("#column-example-next");
        const own = page.locator('[data-column-action=work-tile][data-place="'+source+'"]');
        await own.first().waitFor();
        assert.notEqual(await own.count(),0);
        assert.equal(await page.locator(".column-exchange-demo").count(),0);
        if (useTouch && stage===1) {
          const [{x:x1,y:y1},{x:x2,y:y2}] = await Promise.all([own.nth(0).boundingBox(),own.nth(1).boundingBox()]);
          assert.equal(y1,y2);
          assert.ok(x2-x1>=44);
        }
        for (let i=0;i<startCount;i++) await action('[data-column-action=work-tile][data-place="'+source+'"][data-tile="'+i+'"]');
        await page.reload({waitUntil:"domcontentloaded"});
        await page.locator("#column-work-to-"+destination).waitFor();
        assert.equal(await page.locator('.column-work-tile[aria-pressed="true"]').count(),startCount);
        await action("#column-work-to-"+destination);
        await page.locator("#column-value").waitFor();
        assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth===innerWidth));
      }
      assert.deepEqual(errors,[]);
      await context.close();
      console.log(width+"px: exchanges in each direction, matched areas, separate examples, reload, touch or Enter");
    }
  } finally { await browser.close(); }
})().catch(error=>{console.error(error);process.exitCode=1;});
