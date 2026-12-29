"use strict";

const assert=require("node:assert/strict");
const { pathToFileURL }=require("node:url");
const path=require("node:path");
const { chromium }=require(process.env.PLAYWRIGHT_MODULE||"playwright");

const href=process.argv[2]||pathToFileURL(path.resolve(__dirname,"../index.html")).href;
const store="sansu-hitotsuzutsu-fraction-add-subtract-v1";
const result=".g5-df-arithmetic-result";

async function test(browser) {
  const p=await browser.newPage({viewport:{width:320,height:720},hasTouch:true});
  const errors=[];
  p.on("pageerror",e=>errors.push(e.message));
  const ctl=id=>p.locator("#g5-"+id);
  const tap=id=>ctl(id).tap();
  const count=selector=>p.locator(selector).count();
  const tapeCounts=()=>p.locator(result+" .g5-df-tape").evaluateAll(tapes=>tapes.map(e=>e.children.length));
  async function align(left=true,right=true) {
    if(left) await tap("arithmetic-left");
    if(right) await ctl("arithmetic-right").press("Enter");
    await tap("arithmetic-apply");
  }
  async function answer(value) {
    await ctl("value").fill(value);
    await ctl("value").press("Enter");
    await ctl("next").waitFor();
    await tap("next");
  }
  await p.goto(href+"#fraction-add-subtract/6");
  assert.match(await ctl("prompt").innerText(),/お手本.*1 と 1\/2.*2\/3/);
  assert.equal(await count(".g5-df-mixed .g5-df-tape"),3);
  assert.equal(await ctl("arithmetic-apply").count(),0);
  await ctl("arithmetic-convert").press("Enter");
  assert.match(await p.locator(".g5-df-arithmetic-operand").first().innerText(),/3\/2/);
  await p.reload();
  assert.equal(await ctl("arithmetic-convert").count(),0);
  assert.equal(await count(".g5-df-arithmetic-operand .g5-df-tape"),3);
  assert.equal(await count(result),0);
  await align();
  assert.deepEqual(await tapeCounts(),[6,6]);
  assert.equal(await count(result+" .filled"),5);
  assert.equal(await count(result+" .g5-df-removed"),4);
  assert.equal(await count(result+" .g5-df-stripe:nth-child(2) .g5-df-removed"),3);
  await tap("arithmetic-start");
  assert.match(await ctl("story").innerText(),/1 と 3\/7.*2\/5/);
  assert.equal(await ctl("arithmetic-apply").count(),0);
  await tap("arithmetic-convert");
  assert.match(await p.locator(".g5-df-arithmetic-operand").first().innerText(),/10\/7/);
  await align();
  assert.deepEqual(await tapeCounts(),[35,35]);
  assert.equal(await count(result+" .filled"),64);
  assert.equal(await count(result+" .g5-df-added"),14);
  await tap("arithmetic-reset");
  assert.equal(await count(result),0);
  await tap("arithmetic-convert");
  await align();
  await answer("64/35");
  await tap("practice");
  assert.match(await ctl("story").innerText(),/2 と 7\/8.*1\/5/);
  await tap("arithmetic-convert");
  assert.match(await p.locator(".g5-df-arithmetic-operand").first().innerText(),/23\/8/);
  await align();
  assert.deepEqual(await tapeCounts(),[40,40,40]);
  assert.equal(await count(result+" .filled"),107);
  assert.equal(await count(result+" .g5-df-removed"),8);
  assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await answer("107/40");
  assert.match(await ctl("story").innerText(),/3 と 3\/4.*1\/5/);
  assert.equal(await count(".g5-df-arithmetic, #g5-hint"),0);
  await p.setViewportSize({width:1024,height:768});
  await answer("71/20");
  assert.equal(await count(".g5-df-arithmetic"),0);
  await answer("3/2");
  const rows=await p.evaluate(store=>JSON.parse(localStorage.getItem(store))[5].results,store);
  assert.deepEqual(rows,[{outcome:"supported",practice:true,retry:"independent"},{outcome:"independent"}]);
  assert.deepEqual(errors,[]);
  console.log("Mixed fraction: a whole becomes equal pieces, a removed whole stays visible, three-band difference, reload, reset, saved independent transfer");
}

(async()=>{
  const browser=await chromium.launch({channel:"chrome"});
  try { await test(browser); } finally { await browser.close(); }
})().catch(error=>{console.error(error);process.exitCode=1;});


