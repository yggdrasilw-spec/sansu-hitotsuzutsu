"use strict";

const assert = require("node:assert/strict");
const { pathToFileURL } = require("node:url");
const path = require("node:path");
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || "playwright");

const url = process.argv[2] || pathToFileURL(path.resolve(__dirname,"../index.html")).href;
const key = "sansu-hitotsuzutsu-fraction-add-subtract-v1";

async function run() {
  const browser=await chromium.launch({channel:"chrome"});
  try {
    const page=await browser.newPage({viewport:{width:320,height:700},hasTouch:true});
    const get=id=>page.locator("#g5-"+id);
    const tap=id=>get(id).tap();
    const status=()=>page.locator(".g5-df-common [role=status]").innerText();
    const counts=()=>page.locator(".g5-df-common .g5-df-tape").evaluateAll(tapes=>tapes.map(tape=>tape.children.length));
    const answer=async text=>{
      await get("value").fill(text);
      await get("value").press("Enter");
      await get("next").waitFor();
    };
    await page.goto(url+"#fraction-add-subtract/3");
    assert.match(await get("prompt").innerText(),/1\/2 と 1\/3/);
    assert.deepEqual(await counts(),[2,3]);
    await tap("common-example");
    await tap("common-example");
    await page.reload();
    assert.deepEqual(await counts(),[4,6]);
    await get("common-example").press("Enter");
    assert.deepEqual(await counts(),[6,6]);
    assert.match(await status(),/最初に/);
    await tap("common-start");
    assert.match(await get("story").innerText(),/3\/10 と 1\/6/);
    assert.deepEqual(await counts(),[10,6]);
    await tap("common-a");
    await tap("common-b");
    await tap("common-b");
    await page.reload();
    assert.deepEqual(await counts(),[20,18]);
    assert.match(await status(),/少ない方/);
    for (let i=0;i<4;i++) await tap("common-a");
    for (let i=0;i<7;i++) await tap("common-b");
    assert.deepEqual(await counts(),[60,60]);
    assert.match(await status(),/もっと 少ない/);
    await get("value").fill("60");
    await get("value").press("Enter");
    assert.equal(await get("next").count(),0);
    await tap("common-reset");
    assert.deepEqual(await counts(),[10,6]);
    await tap("common-a");
    await tap("common-a");
    for (let i=0;i<4;i++) await tap("common-b");
    assert.deepEqual(await counts(),[30,30]);
    assert.match(await status(),/最初に/);
    assert.equal(await page.locator(".g5-df-common .filled").count(),14);
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    await answer("30");
    await tap("next");
    await tap("practice");
    assert.deepEqual(await counts(),[5,4]);
    for (let i=0;i<3;i++) await tap("common-a");
    for (let i=0;i<4;i++) await tap("common-b");
    await answer("20");
    await tap("next");
    assert.equal(await page.locator(".g5-df-common, #g5-hint").count(),0);
    assert.match(await get("story").innerText(),/5\/9 と 1\/4/);
    await answer("36");
    await tap("next");
    assert.deepEqual(await counts(),[]);
    await page.setViewportSize({width:1024,height:768});
    await answer("36");
    await tap("next");
    const saved=await page.evaluate(key=>JSON.parse(localStorage.getItem(key))[2].results,key);
    assert.deepEqual(saved,[{outcome:"supported",practice:true,retry:"independent"},{outcome:"independent"}]);
    console.log("Common denominator: first shared boundary, larger common denominator rejected, painted amount, saved exploration, keyboard/touch, supported and independent answers");
  } finally { await browser.close(); }
}
run().catch(error=>{console.error(error);process.exitCode=1;});
