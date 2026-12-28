"use strict";

const assert=require("node:assert/strict");
const {pathToFileURL}=require("node:url");
const {resolve}=require("node:path");
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||"playwright");
const rules=require("../grade6-relations-stats-data.js");

const entry=pathToFileURL(resolve(__dirname,"../index.html")).href;
async function inspect(browser,width,touch) {
  const context=await browser.newContext({viewport:{width,height:900},hasTouch:touch});
  await context.route(/^https?:/,route=>route.abort());
  const page=await context.newPage();
  const errors=[];
  page.on("pageerror",error=>errors.push(error.message));
  const id=name=>page.locator("#g6-"+name);
  const activate=node=>touch?node.tap():node.press("Enter");
  const act=name=>activate(id(name));
  const open=i=>page.goto(entry+"#data-investigation/"+i);
  const read=i=>page.evaluate(i=>JSON.parse(LessonRuns.storage.getItem("sansu-hitotsuzutsu-data-investigation-v1"))[i-1],i);
  const input=async answer=>{await id("value").fill(String(answer)); await act("check");};
  const swap=async(a,b)=>{await act("stats-sort-"+a);await act("stats-sort-"+b);};
  const move=async(a,b)=>{await act("stats-pile-"+a);await act("stats-pile-"+b);};
  const fit=async()=>assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);

  async function sample(i) {
    await open(i);
    const box=page.locator(".g6-worked-example");
    const trigger=box.locator(":scope > summary");
    await activate(trigger);
    const figure=box.locator(".g3-example-figure");
    const before=await figure.innerHTML();
    await activate(box.locator("button").first());
    assert.notEqual(await figure.innerHTML(),before);
    assert.equal(await figure.locator("button").count(),0);
    await activate(trigger);
  }
  async function review(i,expected,miss=false) {
    await act("representative-review");
    const record=await read(i);
    const original=rules.units["data-investigation"].stages[i-1].rows[record.results.length];
    const fresh=rules.practiceVariant(original,record.recovery.offset);
    assert.deepEqual(fresh.phases,[expected]);
    assert.notEqual(rules.targets[expected](fresh),rules.targets[expected](original));
    await page.reload();
    assert.equal((await read(i)).recovery.offset,record.recovery.offset);
    assert.equal(await id("hint").count(),0);
    assert.equal(await page.locator("#g6-form > .rs-balance,#g6-form > .rs-order").count(),0);
    if(miss) await input(rules.targets[expected](fresh)+1);
    await input(rules.targets[expected](fresh));
    await act("next");
    const saved=(await read(i)).results.at(-1);
    assert.equal(saved.retryIndependent,!miss);
    assert.equal(saved.type,"supported");
  }

  try {
    await sample(4);
    const source=id("stats-pile-2");
    if(touch) await source.locator(".rs-stack").tap();
    else await activate(source);
    await page.reload();
    assert.equal(await source.getAttribute("aria-pressed"),"true");
    await act("stats-pile-0");
    assert.deepEqual((await read(4)).statsPiles,[3,5,7]);
    await act("stats-move-back");
    assert.deepEqual((await read(4)).statsPiles,[2,5,8]);
    await move(2,0);
    await move(2,0);
    await act("check");
    assert.equal((await read(4)).misses[0].issue,"balance");
    await move(2,0);
    assert.deepEqual((await read(4)).statsPiles,[5,5,5]);
    assert.match(await page.locator("#g6-form > .rs-balance [role=status]").innerText(),/15/);
    await fit();
    if(process.env.QA_SHOTS) await page.locator("#g6-form > .rs-balance").screenshot({path:resolve(process.env.QA_SHOTS,"average-direct-"+width+".png")});
    await act("check");
    assert.equal(await page.locator("#g6-form > .rs-balance .rs-pile").count(),3);
    await input(5);
    await review(4,"mean");

    await sample(5);
    await act("check");
    assert.equal((await read(5)).misses[0].issue,"sortValues");
    await act("stats-sort-0");
    await page.reload();
    assert.equal(await id("stats-sort-0").getAttribute("aria-pressed"),"true");
    await act("stats-sort-1");
    await swap(1,3);
    await swap(2,4);
    assert.deepEqual((await read(5)).statsOrder,[3,4,8,11,7]);
    await swap(2,4);
    await swap(3,4);
    assert.deepEqual((await read(5)).statsOrder,[3,4,7,8,11]);
    await fit();
    if(process.env.QA_SHOTS) await page.locator("#g6-form > .rs-order").screenshot({path:resolve(process.env.QA_SHOTS,"median-direct-"+width+".png")});
    await act("check");
    assert.equal(await page.locator("#g6-form > .rs-order button").count(),0);
    await input(7);
    await review(5,"median",true);
    assert.deepEqual(errors,[]);
    console.log(width+"px: pile moves and undo, card swaps, restore, independent variants and wrong retry evidence");
  } finally {await context.close();}
}

(async()=>{
  const browser=await chromium.launch({channel:"chrome"});
  try {for(const [width,touch] of [[320,true],[1024,false]]) await inspect(browser,width,touch);}
  finally {await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
