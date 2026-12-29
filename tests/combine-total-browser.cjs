const assert = require("node:assert/strict");
const {pathToFileURL} = require("node:url");
const {resolve} = require("node:path");
const {chromium} = require(process.env.PLAYWRIGHT_MODULE || "playwright");
const {stages,counts} = require("../combine-data.js");
const base = process.env.LESSON_URL || pathToFileURL(resolve(__dirname,"../index.html")).href;

async function run(browser,width) {
  const touch = width === 320;
  const page = await browser.newPage({hasTouch:touch,viewport:{width,height:830}});
  try {
    await page.route(/^https?:/, r => new URL(r.request().url()).origin === new URL(base).origin
      ? r.continue() : r.abort());
    const loc = name => page.locator("#combine-"+name);
    const act = name => touch ? loc(name).tap() : loc(name).press("Enter");
    const state = () => page.evaluate(() => JSON.parse(LessonRuns.storage.getItem("sansu-hitotsuzutsu-combine-v1"))[5]);
    const trayAmount = () => page.locator(".combine-tray .combine-piece").count();
    const errors=[];
    page.on("pageerror",e=>errors.push(e.message));
    await page.goto(base+"#combine/6",{waitUntil:"domcontentloaded"});
    await act("intro");
    assert.equal(await trayAmount(),4);
    await act("intro");
    assert.equal(await page.locator(".combine-equation").innerText(),"4 ＋ 0 ＝ 4");
    await act("begin");
    for (const [i,q] of stages[5].rows.entries()) {
      const [a,b] = counts(q);
      const group = n => act("group-"+n);
      const outside = q.groups.findIndex((_,j) => !q.targets.includes(j));
      if (i===0) {
        await group(outside);
        await group(q.targets[0]);
        await act("check");
        assert.match(await loc("feedback").innerText(),/いらない/);
        await group(outside);
      } else await group(q.targets[0]);
      await group(q.targets[1]);
      await act("check");
      assert.equal(await trayAmount(),q.growth?a:0);
      for (const n of q.growth?q.targets.slice(1):q.targets) {
        await group(n);
        if (i===2) {
          await page.reload({waitUntil:"domcontentloaded"});
          await loc("tray").waitFor();
          assert.equal((await state()).picked,n);
        }
        await act("tray");
      }
      assert.equal(await trayAmount(),a+b);
      if (i===2) assert.ok(await page.locator(".combine-tray .combine-empty").isVisible());
      await act("check");
      await loc("part0").fill(String(a));
      await loc("part1").fill(String(b));
      await act("check");
      await act("plus");
      await act("check");
      await loc("total").fill(String(a+b));
      await act("check");
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
      await act("next");
    }
    assert.deepEqual((await state()).outcomes,[[1,0,0,0,0],[0,0,0,0,0],[0,0,0,0,0]]);
    assert.deepEqual(errors,[]);
    console.log(width+"px: choose the included groups, reject unrelated, move a zero group, resume, two independent tasks");
  } finally {
    await page.close();
  }
}

(async()=>{
  const b=await chromium.launch({channel:"chrome"});
  try {for (const width of [320,1024]) await run(b,width);}
  finally {await b.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
