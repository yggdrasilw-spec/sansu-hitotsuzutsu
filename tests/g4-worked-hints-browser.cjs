"use strict";

const assert = require("node:assert/strict");
const path = require("node:path");
const {pathToFileURL} = require("node:url");
const {chromium} = require(process.env.PLAYWRIGHT_MODULE || "playwright");
const base = pathToFileURL(path.resolve(__dirname,"../index.html")).href;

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
    assert.deepEqual(errors,[]);
    console.log("Grade four worked hints: angle, written division and solid geometry; real guide, separate visual, touch/keyboard and restored support");
  } finally {
    await browser.close();
  }
})().catch(error=>{console.error(error);process.exitCode=1;});
