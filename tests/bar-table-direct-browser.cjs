"use strict";

const assert=require("node:assert/strict");
const {resolve}=require("node:path");
const {pathToFileURL}=require("node:url");
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||"playwright");
const {courses,barReview}=require("../comparison-data.js");

const entry=pathToFileURL(resolve(__dirname,"../index.html")).href;
async function inspect(browser,width,touch) {
  const context=await browser.newContext({viewport:{width,height:880},hasTouch:touch});
  await context.route(/^https?:/,route=>route.abort());
  const page=await context.newPage(), errors=[];
  page.on("pageerror",e=>errors.push(e.message));
  const at=id=>page.locator("#ns-"+id);
  const activate=node=>touch?node.tap():node.press("Enter");
  const tap=id=>activate(at(id));
  const read=stage=>page.evaluate(stage=>JSON.parse(LessonRuns.storage.getItem("sansu-hitotsuzutsu-bar-table-v1"))[stage-1],stage);
  const answer=async value=>{await at("value").fill(String(value));await at("value").press("Enter");};
  const stage=async n=>{
    await page.goto(entry+"#bar-table/"+n);
    const card=page.locator(".g3-first-example");
    await activate(card.locator("summary"));
    const drawing=card.locator(".g3-example-figure");
    const before=await drawing.innerHTML();
    await activate(card.locator("button").first());
    assert.notEqual(await drawing.innerHTML(),before);
    assert.equal(await drawing.locator("button").count(),0);
    await activate(card.locator("summary"));
  };
  const align=async id=>{
    const test=await page.locator(".ns-board .cp-plot").evaluate((plot,id)=>{
      const bar=plot.querySelector("[data-edit-bar] .cp-bar").getBoundingClientRect();
      const button=plot.querySelector("#ns-"+id).getBoundingClientRect();
      return [Math.abs(bar.x+bar.width/2-button.x-button.width/2),Math.abs(bar.y-button.y-button.height/2)];
    },id);
    assert.ok(test.every(delta=>delta<1.2),JSON.stringify(test));
  };
  const fit=async()=>assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);
  async function fresh(n) {
    await tap("bar-review");
    const record=await read(n);
    const original=courses["bar-table"].stages[n-1].rows[record.results.length];
    const variant=barReview(original,record.barReview.offset);
    assert.notEqual(variant.key,original.key);
    assert.equal(await at("hint").count(),0);
    await page.reload();
    assert.equal((await read(n)).barReview.key,variant.key);
    return variant;
  }
  try {
    await stage(3);
    await tap("bar-guide-2");
    assert.equal(await page.locator(".cp-spacing-band").count(),1);
    await page.reload();
    assert.equal(await at("bar-guide-2").getAttribute("aria-pressed"),"true");
    await answer(7);
    assert.equal((await read(3)).retried,true);
    await tap("hint");
    await tap("more");
    assert.ok(await page.locator("#ns-help .cp-spacing-band").isVisible());
    await tap("hint");
    await answer(2);
    await tap("bar-guide-2");
    assert.ok(await page.locator(".cp-sight").isVisible());
    await fit();
    if(process.env.QA_SHOTS) await page.locator(".ns-board .cp-chart").screenshot({path:resolve(process.env.QA_SHOTS,"bar-read-"+width+".png")});
    await answer(14);
    const reading=await fresh(3);
    assert.equal(await page.locator("[data-bar-guide]").count(),0);
    for(const q of reading.steps) await answer(q.answer);
    await tap("next");
    assert.equal((await read(3)).results[0].barConfirmation.independent,true);
    assert.ok((await read(3)).results[0].support>0);

    await stage(4);
    await tap("option-4");
    await align("option-4");
    await tap("choice-check");
    assert.equal((await read(4)).retried,true);
    await tap("option-6");
    await page.reload();
    assert.equal(await at("option-6").getAttribute("aria-pressed"),"true");
    await align("option-6");
    const layout=await page.locator(".ns-board .cp-chart").evaluate(chart=>{
      const bounds=x=>x.getBoundingClientRect();
      const ticks=[...chart.querySelectorAll(".cp-tick-button")].map(bounds).sort((a,b)=>a.top-b.top);
      return {above:ticks[0].top-bounds(chart.querySelector(".cp-chart-cue")).bottom,
        below:bounds(chart.querySelector(".cp-chart-names")).top-ticks.at(-1).bottom,
        gaps:ticks.slice(1).map((tick,i)=>tick.top-ticks[i].bottom)};
    });
    assert.ok([layout.above,layout.below,...layout.gaps].every(n=>n>=0),JSON.stringify(layout));
    await fit();
    if(process.env.QA_SHOTS) await page.locator(".ns-board .cp-chart").screenshot({path:resolve(process.env.QA_SHOTS,"bar-draw-"+width+".png")});
    await tap("choice-check");
    const drawing=await fresh(4);
    const i=Number(drawing.steps[0].answer)/drawing.picture.scale;
    await tap("option-"+i);
    await align("option-"+i);
    await tap("choice-check");
    await tap("next");
    const history=(await read(4)).results[0];
    assert.equal(history.barConfirmation.independent,true);
    assert.equal(history.retried,true);
    await tap("option-0");
    await align("option-0");
    await tap("choice-check");
    assert.equal((await read(4)).done,true);
    assert.deepEqual(errors,[]);
    console.log(width+"px: interval, horizontal reading guide, direct heights including zero, hints, replay and independent outcomes");
  } finally {await context.close();}
}
(async()=>{
  const browser=await chromium.launch({channel:"chrome"});
  try{for(const [width,touch] of [[320,true],[1024,false]])await inspect(browser,width,touch);}
  finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
