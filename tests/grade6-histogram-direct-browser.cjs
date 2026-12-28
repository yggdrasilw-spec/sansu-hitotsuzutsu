"use strict";

const assert=require("node:assert/strict");
const {pathToFileURL}=require("node:url");
const {resolve}=require("node:path");
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||"playwright");
const rules=require("../grade6-relations-stats-data.js");

const entry=pathToFileURL(resolve(__dirname,"../index.html")).href;

async function verify(browser,width,touch) {
  const context=await browser.newContext({viewport:{width,height:850},hasTouch:touch});
  await context.route(/^https?:/,route=>route.abort());
  const page=await context.newPage(), errors=[];
  page.on("pageerror",error=>errors.push(error.message));
  const at=id=>page.locator("#g6-"+id);
  const operate=control=>touch?control.tap():control.press("Enter");
  const act=id=>operate(at(id));
  const read=stage=>page.evaluate(stage=>JSON.parse(LessonRuns.storage.getItem("sansu-hitotsuzutsu-data-investigation-v1"))[stage-1],stage);
  const input=async n=>{await at("value").fill(String(n));await act("check");};
  const checkBin=async i=>{await act("pick-"+i);await act("check");};
  const within=async()=>assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);
  async function preview(stage) {
    await page.goto(entry+"#data-investigation/"+stage);
    const card=page.locator(".g6-worked-example");
    const summary=card.locator(":scope > summary");
    await operate(summary);
    const figure=card.locator(".g3-example-figure");
    const before=await figure.innerHTML();
    await operate(card.locator("button").first());
    assert.notEqual(await figure.innerHTML(),before);
    assert.equal(await figure.locator("button").count(),0);
    await operate(summary);
  }
  async function newProblem(stage) {
    await act("histogram-review");
    const record=await read(stage);
    assert.equal(record.recovery.mode,"retry");
    assert.equal(await at("hint").count(),0);
    const original=rules.units["data-investigation"].stages[stage-1].rows[0];
    const q=rules.histogramReview(original,record.recovery.offset);
    assert.notEqual(rules.histogramIdentity(original),rules.histogramIdentity(q));
    await page.reload();
    assert.equal((await read(stage)).recovery.offset,record.recovery.offset);
    return q;
  }
  try {
    await preview(1);
    assert.equal(await page.locator(".rs-bins button").count(),3);
    await checkBin(0);
    await checkBin(0);
    assert.equal((await read(1)).misses[0].issue,"boundary");
    await act("hint");
    assert.ok(await at("hint-text").isVisible());
    await act("close");
    await act("pick-1");
    await page.reload();
    assert.equal(await at("pick-1").getAttribute("aria-pressed"),"true");
    await act("check");
    await checkBin(1);
    await checkBin(2);
    const classReview=await newProblem(1);
    for(let i=0;i<classReview.values.length;i++) await checkBin(Number(rules.targets.classBin(classReview,i)));
    await act("next");
    assert.equal((await read(1)).results[0].retryIndependent,true);
    assert.equal((await read(1)).results[0].type,"supported");

    await preview(2);
    const chart=page.locator("#g6-form > .rs-histogram .rs-chart");
    const background=chart.locator(".rs-edit-column");
    assert.ok(await background.isVisible());
    await act("histogram-height-2");
    await act("check");
    assert.equal((await read(2)).misses[0].issue,"barHeight");
    await act("plus");
    assert.equal((await read(2)).amount,3);
    await act("histogram-height-0");
    assert.equal(await chart.locator(".rs-current").getAttribute("height"),"0");
    await act("histogram-height-3");
    await page.reload();
    assert.equal(await at("histogram-height-3").getAttribute("aria-pressed"),"true");
    assert.equal(await chart.locator(".rs-current").getAttribute("width"),await background.getAttribute("width"));
    assert.equal(await chart.locator(".rs-current").getAttribute("x"),await background.getAttribute("x"));
    const alignment=await chart.evaluate(chart=>{
      const target=chart.querySelector("#g6-histogram-height-3").getBoundingClientRect();
      const bar=chart.querySelector(".rs-current");
      const box=bar.getBoundingClientRect();
      const top=new DOMPoint(Number(bar.getAttribute("x")),Number(bar.getAttribute("y"))).matrixTransform(bar.getScreenCTM());
      return {difference:Math.abs(target.y+target.height/2-top.y),target:target.y,bar:box.y,top:top.y};
    });
    assert.ok(alignment.difference<1,JSON.stringify(alignment));
    await within();
    if(process.env.QA_SHOTS) await page.locator("#g6-form > .rs-histogram").screenshot({path:resolve(process.env.QA_SHOTS,"histogram-"+width+".png")});
    await act("check");
    await input(7);
    const chartReview=await newProblem(2);
    const n=rules.targets.barHeight(chartReview);
    assert.notEqual(n,3);
    await act("histogram-height-"+n);
    await act("check");
    await input(chartReview.values.length);
    await act("next");
    assert.equal((await read(2)).results[0].retryIndependent,true);
    assert.deepEqual(errors,[]);
    console.log(width+"px: bins, bar heights, coordinates, examples, recovery and new unaided checks passed");
  } finally {await context.close();}
}

(async()=>{
  const browser=await chromium.launch({channel:"chrome"});
  try {
    for(const [width,touch] of [[320,true],[1024,false]]) await verify(browser,width,touch);
  } finally {await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
