"use strict";

const assert=require("node:assert/strict");
const {resolve}=require("node:path");
const {pathToFileURL}=require("node:url");
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||"playwright");
const {stages}=require("../grade-four-line-graph.js");

const url=pathToFileURL(resolve(__dirname,"../index.html")).href+"#line-graph/4";
const key="sansu-hitotsuzutsu-line-graph-v1";
async function inspect(browser,width,touch) {
  const context=await browser.newContext({viewport:{width,height:820},hasTouch:touch});
  await context.route(/^https?:/,r=>r.abort());
  const page=await context.newPage(), errors=[];
  page.on("pageerror",e=>errors.push(e.message));
  const button=id=>page.locator("#g4next-"+id);
  const segment=i=>button("visual").locator('[data-g4-interval="'+i+'"]');
  const act=control=>touch?control.tap():control.press("Enter");
  const check=()=>act(button("check"));
  const state=()=>page.evaluate(key=>JSON.parse(LessonRuns.storage.getItem(key))[3],key);
  const overlays=(shape)=>button("visual").locator(".g4line-"+shape);
  const enterAmount=async value=>{await button("value").fill(String(value));await check();};
  try {
    await page.goto(url);
    assert.equal(await overlays("interval-band").count(),1);
    await act(button("trace"));
    assert.equal(await overlays("height-guide").count(),2);
    assert.match(await page.locator(".g4next-guide").last().textContent(),/低い/);
    await act(button("trace"));
    assert.match(await page.locator(".g4next-guide").last().textContent(),/1目盛りは 2こ/);
    await act(button("trace"));
    await act(button("next"));
    const [interval,direction,amount]=stages[3].build(1,{}).steps;
    assert.equal(interval.answer,1);
    assert.equal(direction.answer,1);
    assert.equal(amount.answer,2);
    assert.equal(await overlays("interval-band").count(),0);
    await check();
    assert.equal((await state()).wrong,false);
    await act(segment(0));
    await check();
    assert.equal((await state()).move,0);
    assert.equal((await state()).wrong,true);
    await act(button("hint"));
    for(let i=0;i<3;i++)await act(button("more"));
    assert.match(await button("help").textContent(),/べつの 問題の 見本/);
    assert.equal(await button("help").locator("[data-g4-interval]").count(),0);
    await act(button("hint"));
    if (touch) await act(segment(1));
    else {
      await segment(0).press("ArrowRight");
      await page.keyboard.press("Enter");
    }
    await page.reload();
    assert.equal(await segment(1).getAttribute("aria-pressed"),"true");
    await check();
    assert.equal(await overlays("height-guide").count(),2);
    if(process.env.QA_SHOTS) await button("visual").screenshot({path:resolve(process.env.QA_SHOTS,"g4-line-change-"+width+".png")});
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);
    await act(button("option-0"));
    await check();
    assert.equal((await state()).move,1);
    await act(button("option-"+direction.answer));
    await check();
    await enterAmount(1);
    assert.match(await page.locator(".carry-status").textContent(),/目盛り/);
    assert.equal((await state()).move,2);
    await enterAmount(amount.answer);
    await act(button("next"));

    const distinct=stages[3].build(4,{flat:true});
    assert.equal((await state()).mode,"retry");
    assert.equal(await overlays("interval-band").count(),0);
    await act(segment(distinct.steps[0].answer));
    await act(segment(distinct.steps[0].answer));
    assert.equal(await overlays("interval-band").count(),0);
    await act(segment(distinct.steps[0].answer));
    await check();
    assert.equal(await overlays("height-guide").count(),1);
    await act(button("option-2"));
    await check();
    await check();
    assert.equal((await state()).move,2);
    assert.equal((await state()).wrong,false);
    await enterAmount(0);
    await act(button("next"));
    const record=(await state()).results[0];
    assert.deepEqual([record.first.kind,record.retry.kind],["supported","independent"]);

    await page.evaluate(key=>{
      const saved=JSON.parse(LessonRuns.storage.getItem(key));
      delete saved[3].locateGraphInterval;
      saved[3].answer=3;
      saved[3].move=1;
      LessonRuns.storage.setItem(key,JSON.stringify(saved));
    },key);
    await page.reload();
    assert.equal(await button("value").inputValue(),"3");
    assert.equal(await segment(0).count(),0);
    assert.match(await button("prompt").textContent(),/差/);
    assert.deepEqual(errors,[]);
    console.log(width+"px: interval selection, direction, tick-size error, flat independent retry, and legacy resume");
  } finally {await context.close();}
}
(async()=>{
  const browser=await chromium.launch({channel:"chrome"});
  try {for(const viewport of [[320,true],[1024,false]]) await inspect(browser,...viewport);}
  finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
