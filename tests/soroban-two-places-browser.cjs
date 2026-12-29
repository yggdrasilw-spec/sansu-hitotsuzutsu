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
      const state = () => page.evaluate(key => JSON.parse(localStorage.getItem(key)).stages[3], storeKey);
      const setDigit = async (position, goal) => {
        for (const bead of moves((await state()).rods[position], goal)) await press("bead-" + position + "-" + bead);
      };
      await page.goto(base + "#soroban-g3/4", {waitUntil:"domcontentloaded"});
      await page.locator("#sb-example").waitFor();
      const initial = (await state()).rods;
      for (const active of [3, 5, 6, 8, 6, 3]) {
        await press("example");
        assert.equal(await page.locator(".sb-example svg .near").count(), active);
        assert.equal(await page.locator(".sb-example-place").count(), 2);
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
        assert.deepEqual((await state()).rods, initial);
      }
      await press("example");
      assert.equal(await page.locator(".sb-example").count(), 0);
      const practice = [[34,37], [38,36], [59,61], [62,56]];
      const fresh = [46, 64, 44, 56];
      for (const [i, [afterTens, answer]] of practice.entries()) {
        const original = await page.locator("#sb-prompt").innerText();
        await press("hint");
        assert.equal(await page.locator(".sb-rod-hint").getAttribute("aria-label"), "十の位");
        await press("bead-0-5");
        await press("check");
        assert.equal((await state()).checkpoint, 0);
        assert.match(await page.locator("#sb-help").innerText(), /一の位の 珠を もとの位置/);
        await press("undo");
        await setDigit(1, Math.floor(afterTens / 10));
        await press("check");
        assert.equal((await state()).checkpoint, 1);
        assert.deepEqual((await state()).rods, data.board(afterTens, 2));
        await press("hint");
        assert.equal(await page.locator(".sb-rod-hint").getAttribute("aria-label"), i < 2 ? "一の位" : "十の位");
        if (i < 2) {
          await press("bead-1-5");
          await press("check");
          assert.match(await page.locator("#sb-help").innerText(), /十の位の 珠を もとの位置/);
          await press("undo");
        }
        await setDigit(1, Math.floor(answer / 10));
        await setDigit(0, answer % 10);
        await press("check");
        await press("transfer");
        assert.notEqual(await page.locator("#sb-prompt").innerText(), original);
        assert.equal(await page.locator("#sb-hint, .sb-current, .sb-example").count(), 0);
        await setDigit(1, Math.floor(fresh[i] / 10));
        const partial = (await state()).rods;
        await page.reload({waitUntil:"domcontentloaded"});
        await page.locator("#sb-check").waitFor();
        assert.deepEqual((await state()).rods, partial);
        await press("undo");
        assert.equal((await state()).trail.length, 0);
        await setDigit(1, Math.floor(fresh[i] / 10));
        await setDigit(0, fresh[i] % 10);
        await press("check");
        const id = "soroban-g3/4/" + (i + 1);
        const {results} = await state();
        assert.equal(results[id]?.outcome, "practice");
        assert.equal(results[id + "/try"]?.outcome, "independent");
        await press("next");
      }
      await page.locator("#sb-restart").waitFor();
      assert.deepEqual(errors, []);
      console.log(width + "px: two models, 4 two-place items and 4 independent items passed");
      await page.close();
    }
  } finally {
    await browser.close();
  }
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
