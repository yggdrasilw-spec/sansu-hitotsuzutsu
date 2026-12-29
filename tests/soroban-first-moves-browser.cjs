"use strict";

const assert = require("node:assert/strict");
const {resolve} = require("node:path");
const {pathToFileURL} = require("node:url");
const {chromium} = require(process.env.PLAYWRIGHT_MODULE || "playwright");
const base = process.argv[2] || pathToFileURL(resolve(__dirname, "../index.html")).href;
const stateKey = "sansu-hitotsuzutsu-soroban-g3-v1";

(async () => {
  const browser = await chromium.launch({channel:"chrome"});
  try {
    for (const width of [320, 1024]) {
      const touch = width === 320;
      const page = await browser.newPage({viewport:{width,height:850}, hasTouch:touch, reducedMotion:"reduce"});
      const errors = [];
      page.on("pageerror", error => errors.push(error.message));
      if (base.startsWith("file:")) await page.route(/^https?:/, request => request.abort());
      const press = async id => {
        const button = page.locator("#sb-" + id);
        if (touch) await button.tap();
        else await button.press("Enter");
      };
      const state = () => page.evaluate(key => JSON.parse(localStorage.getItem(key)).stages[0], stateKey);
      await page.goto(base + "#soroban-g3/1");
      await page.locator("#sb-example").waitFor();
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
      const before = (await state()).rods;
      for (let step = 0; step < 3; step++) await press("example");
      assert.equal(await page.locator(".sb-example .near").count(), 2);
      assert.deepEqual((await state()).rods, before);
      await press("example");
      assert.equal(await page.locator(".sb-example").count(), 0);

      const practiceMoves = [4, 1, 5, 5];
      const transferMoves = [3, 3, 5, 5];
      for (let i = 0; i < practiceMoves.length; i++) {
        await press("check");
        assert.match(await page.locator("#sb-help").innerText(), /珠を動かそう/);
        await press("bead-0-" + (i < 2 ? 5 : 1));
        await press("check");
        assert.equal((await state()).done, false);
        await press("undo");
        await press("hint");
        assert.equal(await page.locator(".sb-bead-hint").count(), i < 2 ? 4 : 1);
        await press("hint");
        assert.equal(await page.locator(".sb-bead-hint").count(), 0);
        await press("bead-0-" + practiceMoves[i]);
        await press("check");
        const practice = await page.locator("#sb-prompt").innerText();
        await press("transfer");
        await page.reload();
        await page.locator("#sb-check").waitFor();
        assert.notEqual(await page.locator("#sb-prompt").innerText(), practice);
        assert.equal(await page.locator("#sb-hint, .sb-current, #sb-example").count(), 0);
        await press("bead-0-" + transferMoves[i]);
        await press("undo");
        assert.equal((await state()).trail.length, 0);
        await press("bead-0-" + transferMoves[i]);
        await press("check");
        const {results} = await state();
        const id = "soroban-g3/1/" + (i + 1);
        assert.equal(results[id].outcome, "practice");
        assert.equal(results[id + "/try"].outcome, "independent");
        await press("next");
      }
      assert.equal(await page.locator("#sb-restart").count(), 1);
      const original = await state();
      await press("restart");
      await page.locator("#sb-check").waitFor();
      await press("hint");
      await press("bead-0-4");
      await press("check");
      assert.equal(await page.locator("#sb-transfer").count(), 0);
      assert.deepEqual(await state(), original);
      assert.deepEqual(errors, []);
      console.log(width + "px: 4 practice/transfer pairs, hint, undo, reload and repeat passed");
      await page.close();
    }
  } finally {
    await browser.close();
  }
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});

