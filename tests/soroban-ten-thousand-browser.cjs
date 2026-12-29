"use strict";

const assert = require("node:assert/strict");
const {resolve} = require("node:path");
const {pathToFileURL} = require("node:url");
const {chromium} = require(process.env.PLAYWRIGHT_MODULE || "playwright");
const data = require("../soroban-data.js");
const base = process.env.LESSON_URL || pathToFileURL(resolve(__dirname, "../index.html")).href;
const storeKey = "sansu-hitotsuzutsu-soroban-g3-v1";

function moves(from, target) {
  const queue = [[from, []]];
  const reached = new Set([from]);
  for (const [value, path] of queue) {
    if (value === target) return path;
    for (const bead of [1, 2, 3, 4, 5]) {
      const next = data.move(value, bead);
      if (reached.has(next)) continue;
      reached.add(next);
      queue.push([next, [...path, bead]]);
    }
  }
  throw new Error("Target digit unreachable");
}

(async () => {
  const browser = await chromium.launch({channel:"chrome"});
  try {
    for (const width of [320, 1024]) {
      const touch = width === 320;
      const page = await browser.newPage({viewport:{width, height:830}, hasTouch:touch});
      const errors = [];
      page.on("pageerror", error => errors.push(error.message));
      await page.route(/^https?:/, route => new URL(route.request().url()).origin === new URL(base).origin ?
        route.continue() : route.abort());
      const press = async name => {
        const button = page.locator("#sb-" + name);
        if (touch) await button.tap();
        else await button.press("Enter");
      };
      const state = () => page.evaluate(key => JSON.parse(localStorage.getItem(key)).stages[4], storeKey);
      const setDigit = async (position, goal) => {
        for (const bead of moves((await state()).rods[position], goal)) await press("bead-" + position + "-" + bead);
      };
      await page.goto(base + "#soroban-g3/5", {waitUntil:"domcontentloaded"});
      await page.locator("#sb-example").waitFor();
      const initial = (await state()).rods;
      for (const active of [1, 3, 5, 2]) {
        await press("example");
        assert.equal(await page.locator(".sb-example svg .near").count(), active);
        assert.match(await page.locator(".sb-example svg").textContent(), /5万/);
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
        assert.deepEqual((await state()).rods, initial);
      }
      await press("example");
      assert.equal(await page.locator(".sb-example").count(), 0);
      assert.deepEqual(await page.locator(".sb-zero-places dt").allTextContents(), ["千", "百", "十", "一"]);
      assert.deepEqual(await page.locator(".sb-zero-places dd").allTextContents(), ["0", "0", "0", "0"]);
      assert.equal(await page.locator("#sb-bead-0-1").innerText(), "1万");
      assert.equal(await page.locator("#sb-bead-0-5").innerText(), "5万");
      const practice = [6, 5, 7, 3];
      const fresh = [8, 4, 7, 4];
      for (const [i, answer] of practice.entries()) {
        const original = await page.locator("#sb-prompt").innerText();
        const first = (await state()).rods[0];
        const wrong = [1, 2, 3, 4, 5].find(bead => data.move(first, bead) !== answer);
        await press("bead-0-" + wrong);
        await press("check");
        assert.equal((await state()).done, false);
        await press("undo");
        await press("hint");
        assert.match(await page.locator("#sb-help").innerText(), /万の位の (5万|1万)の珠/);
        assert.ok(await page.locator(".sb-bead-hint").count() > 0);
        await setDigit(0, answer);
        await press("check");
        await press("transfer");
        assert.notEqual(await page.locator("#sb-prompt").innerText(), original);
        assert.equal(await page.locator("#sb-hint, .sb-current, .sb-example").count(), 0);
        const bead = moves((await state()).rods[0], fresh[i])[0];
        await press("bead-0-" + bead);
        const partial = (await state()).rods;
        await page.reload({waitUntil:"domcontentloaded"});
        await page.locator("#sb-check").waitFor();
        assert.deepEqual((await state()).rods, partial);
        await press("undo");
        assert.equal((await state()).trail.length, 0);
        await setDigit(0, fresh[i]);
        await press("check");
        const id = "soroban-g3/5/" + (i + 1);
        const {results} = await state();
        assert.equal(results[id]?.outcome, "practice");
        assert.equal(results[id + "/try"]?.outcome, "independent");
        await press("next");
      }
      await page.locator("#sb-restart").waitFor();
      assert.deepEqual(errors, []);
      console.log(width + "px: two ten-thousand models, 4 practice items and 4 independent items passed");
      await page.close();
    }
  } finally {
    await browser.close();
  }
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
