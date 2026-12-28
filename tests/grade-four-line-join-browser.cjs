"use strict";

const assert=require("node:assert/strict");
const {resolve}=require("node:path");
const {pathToFileURL}=require("node:url");
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||"playwright");
const {stages}=require("../grade-four-line-graph.js");

const entry=pathToFileURL(resolve(__dirname,"../index.html")).href;
async function inspect(browser,width,touch) {
  const context=await browser.newContext({viewport:{width,height:820},hasTouch:touch});
  await context.route(/^https?:/,r=>r.abort());
  const page=await context.newPage(), errors=[];
  page.on("pageerror",error=>errors.push(error.message));
  const button=id=>page.locator("#g4next-"+id);
  const plot=value=>page.locator('[data-g4-plot="'+value+'"]');
  const end=index=>page.locator('[data-g4-connect="'+index+'"]');
  const act=control=>touch?control.tap():control.press("Enter");
  const check=()=>act(button("check"));
  const state=()=>page.evaluate(()=>JSON.parse(LessonRuns.storage.getItem("sansu-hitotsuzutsu-line-graph-v1"))[1]);
  const solve=async steps=>{
    for(const step of steps) {
      await act(step.kind==="g4-plot"?plot(step.answer):end(step.answer));
      await check();
    }
  };
  const highlights=selector=>page.locator("#g4next-visual "+selector);
  try {
    await page.goto(entry+"#line-graph/2");
    await button("trace").waitFor();
    for(let i=0;i<7;i++) await act(button("trace"));
    await act(button("next"));
    const q=stages[1].build(1);
    assert.equal(q.model.tick,2);
    assert.equal(await highlights(".preview-point").count(),0);
    await check();
    assert.equal((await state()).move,0);
    assert.equal((await state()).wrong,false);
    await act(plot(0));
    await check();
    assert.equal((await state()).move,0);
    assert.equal((await state()).wrong,true);
    assert.equal(await highlights(".series-a-point").count(),0);
    await act(button("hint"));
    for(let i=0;i<3;i++) await act(button("more"));
    assert.match(await button("help").innerText(),/べつの 問題の 見本/);
    assert.equal(await button("help").locator("[data-g4-plot],[data-g4-connect]").count(),0);
    await act(button("hint"));
    await solve(q.steps.slice(0,4));

    assert.equal(await highlights(".g4line-anchor").count(),1);
    assert.equal(await button("option-0").count(),0);
    assert.equal(await highlights(".series-a").count(),0);
    if(touch) await act(end(1));
    else {
      await end(0).press("ArrowRight");
      await page.keyboard.press("Enter");
    }
    assert.equal(await end(1).getAttribute("aria-pressed"),"true");
    assert.equal(await highlights(".preview-link").count(),1);
    await check();
    assert.equal((await state()).move,4);
    assert.equal(await highlights(".series-a").count(),0);
    await act(end(1));
    assert.equal(await highlights(".preview-link").count(),0);
    await act(end(0));
    await page.reload();
    assert.equal(await end(0).getAttribute("aria-pressed"),"true");
    assert.equal(await highlights(".preview-link").count(),1);
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);
    if(process.env.QA_SHOTS) await button("visual").screenshot({path:resolve(process.env.QA_SHOTS,"g4-line-join-"+width+".png")});
    await check();
    await solve(q.steps.slice(5));
    assert.equal(await highlights(".series-a").count(),3);
    await act(button("next"));

    const follow=stages[1].build(4,true);
    assert.equal((await state()).mode,"retry");
    assert.equal((await state()).zeroGraphExample,true);
    assert.equal((await state()).used,0);
    assert.equal(await highlights(".series-a-point").count(),0);
    assert.equal(follow.steps[0].answer,0);
    assert.notDeepEqual(follow.model.values,q.model.values);
    await act(plot(0));
    await page.reload();
    assert.equal(await plot(0).getAttribute("aria-pressed"),"true");
    await check();
    assert.equal(await highlights(".series-a-point").getAttribute("cy"),"179");
    await solve(follow.steps.slice(1));
    await act(button("next"));
    const record=(await state()).results[0];
    assert.deepEqual([record.first.kind,record.retry.kind],["supported","independent"]);
    assert.deepEqual(errors,[]);
    console.log(width+"px: graph-only connections, wrong zero, skipped day, undo, reload and fresh zero retry");
  } finally {await context.close();}
}
(async()=>{
  const browser=await chromium.launch({channel:"chrome"});
  try { for(const viewport of [[320,true],[1024,false]]) await inspect(browser,...viewport); }
  finally { await browser.close(); }
})().catch(error=>{console.error(error);process.exitCode=1;});
