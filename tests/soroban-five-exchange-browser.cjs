"use strict";

const assert = require("node:assert/strict");
const {resolve} = require("node:path");
const {pathToFileURL} = require("node:url");
const {chromium} = require(process.env.PLAYWRIGHT_MODULE || "playwright");
const url = pathToFileURL(resolve(__dirname, "../index.html")).href + "#soroban-g3/2";

(async () => {
  const browser = await chromium.launch({channel:"chrome"});
  try {
    for (const width of [320, 1024]) {
      const touch = width === 320;
      const page = await browser.newPage({viewport:{width,height:830}, hasTouch:touch});
      const errors = [];
      page.on("pageerror", error => errors.push(error.message));
      await page.route(/^https?:/, request => request.abort());
      const press = async name => {
        const button = page.locator("#sb-" + name);
        if (touch) await button.tap();
        else await button.press("Enter");
      };
      const state = () => page.evaluate(() =>
        JSON.parse(localStorage.getItem("sansu-hitotsuzutsu-soroban-g3-v1")).stages[1]);
      await page.goto(url);
      await page.locator("#sb-example").waitFor();
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
      for (const active of [4,5,1]) {
        await press("example");
        assert.equal(await page.locator(".sb-example .near").count(), active);
        assert.deepEqual((await state()).rods, [3]);
      }
      await press("example");
      assert.equal(await page.locator(".sb-example").count(), 0);
      const practice = [3,3,2,4];
      const transfer = [3,2,1,4];
      for (let i = 0; i < practice.length; i++) {
        await press("hint");
        assert.match(await page.locator("#sb-help").innerText(), /上の 5の珠/);
        assert.equal(await page.locator(".sb-bead-hint").count(), 1);
        await press("bead-0-5");
        await press("check");
        assert.equal((await state()).done, false);
        assert.match(await page.locator("#sb-help").innerText(), /下の 1の珠/);
        await press("hint");
        assert.equal(await page.locator(".sb-bead-hint").count(), 4);
        await press("bead-0-" + practice[i]);
        await press("check");
        await press("transfer");
        assert.equal(await page.locator("#sb-hint, .sb-current, #sb-example").count(), 0);
        await press("bead-0-5");
        const partial = (await state()).rods;
        await page.reload();
        await page.locator("#sb-check").waitFor();
        assert.deepEqual((await state()).rods, partial);
        await press("undo");
        assert.equal((await state()).trail.length, 0);
        await press("bead-0-5");
        await press("bead-0-" + transfer[i]);
        await press("check");
        const id = "soroban-g3/2/" + (i + 1);
        const {results} = await state();
        assert.equal(results[id]?.outcome, "practice");
        assert.equal(results[id + "/try"]?.outcome, "independent");
        assert.equal(results[id + "/try"]?.actions.length, 2);
        await press("next");
      }
      await page.locator("#sb-restart").waitFor();
      assert.deepEqual(errors, []);
      console.log(width + "px: 4 exchanges and 4 unused independent items, recovery and reload passed");
      await page.close();
    }
  } finally {
    await browser.close();
  }
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
