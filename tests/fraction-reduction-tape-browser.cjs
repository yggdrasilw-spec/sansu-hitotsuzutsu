"use strict";

const assert = require("node:assert/strict");
const { pathToFileURL } = require("node:url");
const path = require("node:path");
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || "playwright");

const href = process.argv[2] || pathToFileURL(path.join(__dirname, "../index.html")).href;
const route = "#fraction-add-subtract/2";
const key = "sansu-hitotsuzutsu-fraction-add-subtract-v1";

async function run() {
  const browser = await chromium.launch({ channel: "chrome" });
  try {
    const page = await browser.newPage({viewport:{width:320,height:720},hasTouch:true});
    const get = id => page.locator("#g5-"+id);
    const tap = id => get(id).tap();
    const equalEdges = () => page.locator(".g5-df-reduction .g5-df-tape").evaluateAll(tapes => {
      const edges=tapes.map(tape=>Array.from(tape.querySelectorAll(".filled")).at(-1).getBoundingClientRect().right);
      return edges.length===2 && Math.abs(edges[0]-edges[1])<0.5;
    });
    const answer = async value => {
      await get("value").fill(value);
      await get("value").press("Enter");
      await get("next").waitFor();
    };
    await page.goto(href+route);
    assert.match(await get("prompt").innerText(), /8\/12/);
    await tap("reduce-example");
    assert(await equalEdges());
    await page.reload();
    assert(await equalEdges());
    await tap("reduce-start");
    assert.match(await get("story").innerText(),/12\/15/);
    await tap("reduce-2");
    assert.match(await page.locator(".g5-df-reduction [role=status]").innerText(),/右はしに 1こ/);
    await tap("reduce-3");
    assert(await equalEdges());
    await get("value").fill("１２／１５");
    await page.reload();
    assert.equal(await get("value").inputValue(),"１２／１５");
    assert(await equalEdges());
    await get("value").press("Enter");
    assert.equal(await get("next").count(),0);
    await tap("reduce-reset");
    assert.equal(await page.locator(".g5-df-reduction .g5-df-tape").count(),1);
    await tap("reduce-3");
    await answer("４／５");
    await tap("next");
    await tap("practice");
    assert.match(await get("story").innerText(),/9\/21/);
    await tap("reduce-3");
    await answer("3/7");
    await tap("next");
    assert.match(await get("story").innerText(),/3\/33/);
    assert.equal(await page.locator(".g5-df-reduction, #g5-hint").count(),0);
    await answer("1/11");
    await tap("next");
    assert.match(await get("story").innerText(),/4\/20/);
    assert.equal(await page.locator(".g5-df-reduction").count(),0);
    await answer("1/5");
    await tap("next");
    const records=await page.evaluate(key=>JSON.parse(localStorage.getItem(key))[1].results,key);
    assert.deepEqual(records,[{outcome:"supported",practice:true,retry:"independent"},{outcome:"independent"}]);
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    await page.setViewportSize({width:1024,height:768});
    await tap("hint");
    await get("reduce-2").press("Enter");
    assert(await equalEdges());
    console.log("Reduction: worked example, exact tape alignment, invalid groups, keyboard and touch, saved draft, supported practice and independent transfer");
  } finally { await browser.close(); }
}
run().catch(error=>{console.error(error);process.exitCode=1;});
