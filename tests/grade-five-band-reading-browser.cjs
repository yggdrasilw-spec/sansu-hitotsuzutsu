"use strict";

const assert = require("node:assert/strict");
const {resolve} = require("node:path");
const {pathToFileURL} = require("node:url");
const {chromium} = require(process.env.PLAYWRIGHT_MODULE || "playwright");
const graphs = require("../grade-five-graph-pattern-data.js");
const base = process.env.LESSON_URL || pathToFileURL(resolve(__dirname, "../index.html")).href;
const stage = graphs.courses["part-graphs"].stages[2];
const key = "sansu-hitotsuzutsu-part-graphs-v1";

(async () => {
  const browser = await chromium.launch({channel:"chrome"});
  try {
    for (const width of [320, 1024]) {
      const touch = width === 320;
      const page = await browser.newPage({viewport:{width,height:880},hasTouch:touch});
      const errors = [];
      page.on("pageerror", error => errors.push(error.message));
      await page.route(/^https?:/, r => new URL(r.request().url()).origin === new URL(base).origin ? r.continue() : r.abort());
      const press = async name => {
        const button = page.locator("#g5-" + name);
        if (touch) await button.tap();
        else await button.press("Enter");
      };
      const at = async target => {
        const dial = page.locator("[data-g5-band-dial]").first();
        await dial.scrollIntoViewIfNeeded();
        const point = await dial.evaluate((element, n) => {
          const p = new DOMPoint(10 + n * 2.8, 30).matrixTransform(element.ownerSVGElement.getScreenCTM());
          return [p.x,p.y];
        },target);
        await page.touchscreen.tap(...point);
      };
      const advance = async n => {
        for (let i=0;i<n;i++) await press("gp-band-plus");
      };
      const state = () => page.evaluate(k => JSON.parse(localStorage.getItem(k))[2],key);
      const answer = async value => {
        const input = page.locator("#g5-value");
        await input.fill(String(value));
        await input.press("Enter");
      };
      await page.goto(base + "#part-graphs/3",{waitUntil:"domcontentloaded",timeout:90000});
      const item = stage.rows[0];
      const start = item.model.values.slice(0,item.model.index).reduce((a,b)=>a+b,0);
      const end = start+item.answer;
      await press("gp-band-open");
      assert(await page.locator("#g5-gp-band-open").getAttribute("aria-expanded")==="true");
      if (touch) await at(start); else await advance(start/5);
      await press("gp-band-right");
      if (touch) await at(start); else await press("gp-band-minus");
      assert.match(await page.locator(".g5-band-read-tools [role=status]").innerText(),/右に/);
      await press("gp-band-clear");
      if (touch) await at(start); else await advance(start/5);
      await press("gp-band-right");
      if (touch) await at(end); else await advance((end-start)/5);
      assert.deepEqual((await state()).geometry.bandReadEnds,[start,end]);
      assert.equal(await page.locator(".g5-band-end").count(),2);
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);
      await page.reload({waitUntil:"domcontentloaded",timeout:90000});
      await page.locator(".g5-band-end-shape").first().waitFor();
      assert.deepEqual((await state()).geometry.bandReadEnds,[start,end]);
      await press("gp-band-example");
      assert.match(await page.locator(".g5-band-read-tools .g5-gp-example").innerText(),/45 − 15 ＝ 30%/);
      await press("gp-band-example");
      await answer(end);
      assert.match(await page.locator("#g5-status").innerText(),/目盛りは 場所/);
      await answer(item.answer);
      await press("next");
      await press("practice");
      const practice = graphs.variant(stage,0,"practice");
      await answer(practice.answer);
      await press("next");
      const retry = graphs.variant(stage,0,"retry");
      assert.equal((await state()).recovery,"retry");
      assert.notDeepEqual(retry.model.values,item.model.values);
      assert.equal(await page.locator("#g5-gp-band-open, .g5-band-end").count(),0);
      await answer(retry.answer);
      await press("next");
      assert.equal((await state()).results[0].retry,"independent");
      assert.deepEqual(errors,[]);
      console.log(width + "px: interval selection, invalid order, reload, endpoint correction and unseen retry passed");
      await page.close();
    }
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
