"use strict";

const assert=require("node:assert/strict");
const {pathToFileURL}=require("node:url");
const {resolve}=require("node:path");
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||"playwright");

const entry=pathToFileURL(resolve(__dirname,"../index.html")).href;
const {units,targets,ratioRecovery,ratioIdentity}=require("../grade6-volume-ratio-data");

async function visit(browser,width,touch) {
  const context=await browser.newContext({viewport:{width,height:860},hasTouch:touch});
  await context.route(/^https?:/,route=>route.abort());
  const page=await context.newPage(), errors=[];
  page.on("pageerror",error=>errors.push(error.message));
  const at=id=>page.locator("#g6-"+id);
  const click=id=>touch?at(id).tap():at(id).press("Enter");
  const figure=page.locator(".vr-interactive").last();
  const read=stage=>page.evaluate(stage=>JSON.parse(LessonRuns.storage.getItem("sansu-hitotsuzutsu-ratio-v1"))[stage-1],stage);
  const input=async value=>{await at("value").fill(String(value));await click("check");};
  const fits=async()=>assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);
  const open=stage=>page.goto(entry+"#ratio/"+stage);

  async function distinct(stage) {
    const original=units.ratio.stages[stage-1].rows[0];
    await click("next");
    const {recovery,uses}=await read(stage);
    assert.equal(recovery.mode,"retry");
    assert.ok(uses.some(item=>item.kind==="diagram"));
    const variant=ratioRecovery(original,recovery.offset);
    assert.notEqual(ratioIdentity(variant),ratioIdentity(original));
    assert.equal(await page.locator(".vr-interactive, #g6-hint").count(),0);
    await page.reload();
    assert.equal((await read(stage)).recovery.offset,recovery.offset);
    await input(targets[variant.phases[0]](variant));
    await click("next");
    const {results}=await read(stage);
    assert.equal(results[0].retryIndependent,true);
    assert.equal(results[0].type,"supported");
  }

  try {
    await open(4);
    await click("pick-one");
    await click("check");
    assert.equal((await read(4)).misses[0].phase,"sameRule");
    await click("pick-both");
    await click("check");
    assert.equal(await figure.locator(".vr-bundle").count(),1);
    await click("ratio-model-add");
    await click("ratio-model-add");
    await at("value").fill("12:");
    await click("ratio-model-remove");
    assert.equal(await at("value").inputValue(),"12:");
    assert.equal(await figure.locator(".vr-bundle").count(),2);
    await page.reload();
    assert.equal(await at("value").inputValue(),"12:");
    assert.equal(await figure.locator(".vr-bundle").count(),2);
    await click("ratio-model-add");
    await click("ratio-model-add");
    assert.ok(await at("ratio-model-add").isDisabled());
    assert.equal(await figure.locator(".vr-bundle").count(),4);
    await fits();
    if(process.env.QA_SHOTS) await figure.screenshot({path:resolve(process.env.QA_SHOTS,"ratio-groups-"+width+".png")});
    await input("12:20");
    await distinct(4);

    await open(7);
    assert.equal(await figure.locator(".vr-tape-cell").count(),1);
    for(let i=1;i<9;i++) await click("ratio-model-split");
    assert.equal(await figure.locator(".vr-tape-cell").count(),9);
    await click("ratio-model-merge");
    await input(8);
    assert.equal((await read(7)).misses.at(-1).phase,"partsTotal");
    await click("ratio-model-split");
    await input(9);
    await click("ratio-model-cut-3");
    assert.equal(await figure.locator(".vr-left").count(),3);
    await click("ratio-model-cut-back");
    assert.equal(await figure.locator(".vr-left").count(),2);
    await click("ratio-model-cut-2");
    assert.equal(await figure.locator(".vr-left").count(),0);
    await click("ratio-model-cut-forward");
    await click("ratio-model-cut-forward");
    await page.reload();
    assert.equal(await figure.locator(".vr-left").count(),2);
    assert.equal(await figure.locator(".vr-right").count(),7);
    await fits();
    const widths=await figure.locator(".vr-tape-cell").evaluateAll(cells=>cells.map(cell=>cell.getBoundingClientRect().width));
    assert.ok(Math.max(...widths)-Math.min(...widths)<0.1);
    if(process.env.QA_SHOTS) await figure.screenshot({path:resolve(process.env.QA_SHOTS,"ratio-partition-"+width+".png")});
    await input(13);
    await input(26);
    await distinct(7);
    assert.deepEqual(errors,[]);
    console.log(width+"px: ratio/4 and ratio/7, wrong attempt, undo, restore, fresh independent problem passed");
  } finally {await context.close();}
}

(async()=>{
  const browser=await chromium.launch({channel:"chrome"});
  try {
    for(const [width,touch] of [[320,true],[1024,false]]) await visit(browser,width,touch);
  } finally {await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
