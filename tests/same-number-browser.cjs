const assert = require("node:assert/strict");
const {pathToFileURL} = require("node:url");
const {resolve} = require("node:path");
const {chromium} = require(process.env.PLAYWRIGHT_MODULE || "playwright");
const {items} = require("../foundation-operations-data.js")["make-same-number"];
const base = process.env.LESSON_URL || pathToFileURL(resolve(__dirname,"../index.html")).href;

async function exercise(browser,width) {
  const touch = width === 320;
  const context = await browser.newContext({viewport:{width,height:800},hasTouch:touch});
  try {
    await context.route(/^https?:/, route=>new URL(route.request().url()).origin===new URL(base).origin
      ? route.continue() : route.abort());
    const page = await context.newPage();
    const errors = [];
    page.on("pageerror", error=>errors.push(error.message));
    const locate = action => page.locator('[data-action="'+action+'"]');
    const act = action => touch ? locate(action).tap() : locate(action).press("Enter");
    const board = page.locator(".fo-number-board");
    const state = () => page.evaluate(() =>
      JSON.parse(LessonRuns.storage.getItem("sansu-hitotsuzutsu-foundation-operations-v1"))["make-same-number"]);
    await page.goto(base+"#make-same-number/1",{waitUntil:"domcontentloaded"});
    await locate("intro").waitFor();
    await act("intro");
    assert.equal(await board.locator(".fo-number-tray i").count(),4);
    await act("intro");
    assert.equal(await board.locator(".fo-number-tray i").count(),7);
    await act("intro");
    assert.equal(await board.locator(".fo-number-tray i").count(),4);
    assert.equal(await board.locator(".fo-number-out i").count(),3);
    await act("intro");
    await act("numbermodel");
    assert.equal(await board.locator(".fo-number-tray i").count(),5);
    await act("numbermodel");
    assert.equal(await board.locator(".fo-number-tray i").count(),3);

    for (const [i,q] of items.entries()) {
      const op=q.change>0?0:1;
      assert.equal(await page.locator("[data-answer]").count(),0);
      if (i > 0) assert.equal(await board.count(),0);
      if (i === 1) {
        await act("operation-"+(1-op));
        await act("check");
        assert.equal((await state()).results.length,1);
        assert.equal((await state()).draft.tried,true);
        await act("hint");
        await act("numbermodel");
        assert.equal(await board.locator(".fo-number-out i").count(),2);
        await act("hint");
        await page.reload({waitUntil:"domcontentloaded"});
        await locate("operation-"+op).waitFor();
        assert.equal(await board.count(),0);
      }
      await act("operation-"+op);
      await act("check");
      assert.equal((await state()).index,i);
      if (i === 2) {
        await page.reload({waitUntil:"domcontentloaded"});
        await locate("next").waitFor();
        assert.equal(await page.locator(".fo-expression").innerText(),"4 ＋ 3 ＝ 7");
      }
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
      await act("next");
    }
    assert.deepEqual((await state()).results.map(r=>r.observation),
      ["practice","supported",...Array(5).fill("first-independent")]);
    assert.deepEqual(errors,[]);
    console.log(width+"px: two demonstrations, seven items, undo, wrong answer, help, reload, and independent records");
  } finally {
    await context.close();
  }
}

(async()=>{
  const browser=await chromium.launch({channel:"chrome"});
  try {
    for (const width of [320,1024]) await exercise(browser,width);
  } finally {
    await browser.close();
  }
})().catch(error=>{console.error(error); process.exitCode=1;});
