"use strict";

const assert = require("node:assert/strict");
const path = require("node:path");
const {pathToFileURL} = require("node:url");
const {chromium} = require(process.env.PLAYWRIGHT_MODULE || "playwright");
const base = pathToFileURL(path.resolve(__dirname,"../index.html")).href;

async function plotWithTouch(page) {
  await page.goto(base+"#line-graph/1");
  assert.equal(await page.locator("#g4next-range").count(),0);
  const points=page.locator("#g4next-visual [data-g4-plot]");
  await points.first().waitFor();
  const target=points.nth(2);
  await target.tap();
  assert.equal(await target.getAttribute("aria-pressed"),"true");
  assert.ok(await points.evaluateAll(items=>items.every((item,i)=>i===0 ||
    Math.abs(Number(item.getAttribute("y"))-Number(items[i-1].getAttribute("y"))) >= Number(item.getAttribute("height"))-0.00001)));
  await target.press("ArrowUp");
  await points.nth(3).press("Enter");
  assert.equal(await points.nth(3).getAttribute("aria-pressed"),"true");
}

async function tiling(page) {
  await page.goto(base+"#g4-tile/1");
  const board=page.locator(".g5t-board");
  const cues=page.locator("#g5t-exercise [data-action-cue]");
  assert.equal(await board.locator("text").count(),3);
  assert.match(await cues.innerText(),/図の 番号/);
  await page.locator(".g5t-pins button:enabled").first().tap();
  assert.equal(await board.locator(".g5t-proposed").count(),1);
  assert.match(await cues.innerText(),/ふちを 見くらべ/);
  const before=await board.locator(".g5t-proposed").getAttribute("points");
  await page.locator("#g5t-turn").tap();
  assert.notEqual(await board.locator(".g5t-proposed").getAttribute("points"),before);
}

async function areaAndReview(page) {
  await page.goto(base+"#area-measure/3");
  await page.locator("#g4-hint").press("Enter");
  await page.locator("#g4-hint-more").press("Enter");
  await page.locator("#g4-hint-more").press("Enter");
  assert.equal(await page.locator(".g4-worked-step svg").count(),1);
  await page.goto(base+"#grade-four-review");
  for(let i=0;i<6;i++) await page.locator("#g4review-skip").press("Enter");
  const links = await page.locator(".g4review-practice").evaluateAll(items=>items.map(link=>link.hash));
  assert.deepEqual(links,["#division-column/9","#angle-size/4","#area-measure/3","#change-patterns/4","#large-numbers/5","#line-graph/3"]);
  for (const link of links) {
    await page.goto(base+link);
    assert.ok(await page.locator("#stage-title").isVisible(),link);
  }
}

async function exercise(page, route, touch) {
  const activate = selector => touch ? page.locator(selector).tap() : page.locator(selector).press("Enter");
  await page.goto(base+"#"+route);
  const guide = page.locator("#g4next-trace");
  await guide.waitFor();
  assert.ok(await page.locator(".g4next-guide").count()>=2,route);
  for(let i=0; i<40 && await guide.count(); i++) await activate("#g4next-trace");
  await activate("#g4next-next");
  const realPrompt = await page.locator("#g4next-prompt").innerText();
  await activate("#g4next-hint");
  await activate("#g4next-more");
  await activate("#g4next-more");
  const sample = page.locator(".g4-worked-step");
  await sample.waitFor();
  const text = await sample.innerText();
  assert.match(text,/べつの 問題で 一手/);
  if (route!=="rounding/1")
    assert.ok(await sample.locator("svg,figure,.g4op-paper,[aria-label]").count()>0,route);
  assert.equal(await sample.locator("[id],[data-g4-plot]").count(),0);
  assert.equal(await page.locator("#g4next-prompt").innerText(),realPrompt);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),route);
  if(process.env.G4_EVIDENCE) await sample.screenshot({path:path.join(process.env.G4_EVIDENCE,"help-"+route.replace("/","-")+".png")});
  await page.reload();
  assert.match(await sample.innerText(),/べつの 問題で 一手/);
  await activate("#g4next-more");
  assert.equal(await page.locator(".g4-worked-full").count(),1);
  await activate("#g4next-hint");
  assert.equal(await sample.count(),0);
  const stored = await page.evaluate(unit=>JSON.parse(localStorage.getItem("sansu-hitotsuzutsu-"+unit+"-v1")),route.split("/")[0]);
  assert.equal(stored[stored.resume].used,4);
}

(async()=>{
  const browser = await chromium.launch({channel:"chrome"});
  try {
    const mobile = await browser.newPage({viewport:{width:320,height:820},hasTouch:true});
    const keyboard = await browser.newPage({viewport:{width:1024,height:820}});
    const errors = [];
    for(const page of [mobile,keyboard]) page.on("pageerror",e=>errors.push(e.message));
    const pairs = [["angle-size/2",mobile],["division-column/4",keyboard],["solid-space/4",mobile]];
    for(const [route,page] of pairs) await exercise(page,route,page===mobile);
    await exercise(keyboard,"fraction-add-sub/7",false);
    await exercise(mobile,"decimal-multiply/1",true);
    await plotWithTouch(mobile);
    await exercise(keyboard,"rounding/1",false);
    await areaAndReview(keyboard);
    await tiling(mobile);
    assert.deepEqual(errors,[]);
    console.log("Grade four worked hints: angles, written division, solids, fractions, decimals and direct graph plotting; real guide, separate visual, touch/keyboard and restored support");
  } finally {
    await browser.close();
  }
})().catch(error=>{console.error(error);process.exitCode=1;});
