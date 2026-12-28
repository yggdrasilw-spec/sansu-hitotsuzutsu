"use strict";

const assert=require("node:assert/strict");
const {resolve}=require("node:path");
const {pathToFileURL}=require("node:url");
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||"playwright");
const {stages,problem,tallyReview}=require("../graph-data.js");

const entry=pathToFileURL(resolve(__dirname,"../index.html")).href;
async function inspect(browser,width,touch) {
  const context=await browser.newContext({viewport:{width,height:880},hasTouch:touch});
  await context.route(/^https?:/,r=>r.abort());
  const page=await context.newPage(), errors=[];
  const at=id=>page.locator("#graph-"+id);
  const act=id=>touch?at(id).tap():at(id).press("Enter");
  const read=()=>page.evaluate(()=>JSON.parse(LessonRuns.storage.getItem("sansu-hitotsuzutsu-graph-v1")).stages[1]);
  const check=()=>act("check");
  const record=async(i,k)=>{await act("picture-"+i);await act("plus-"+k);};
  const numbers=async q=>{
    for (let k=0;k<q.counts.length;k++) await at("number-"+k).fill(String(q.counts[k]));
    await check();
  };
  page.on("pageerror",e=>errors.push(e.message));

  try {
    await page.goto(entry+"#graph/2");
    await act("intro-next");
    assert.equal(await page.locator(".graph-intro-tally tbody tr:first-child td:nth-child(2)").textContent(),"│");
    assert.equal(await page.locator(".graph-intro-tally tbody tr:first-child td:last-child").textContent(),"");
    await act("intro-next");
    assert.equal(await page.locator(".graph-intro-tally tbody tr:first-child td:last-child").textContent(),"2");
    await act("intro-next");

    const q=problem(stages[1],0), k=q.pictures[0];
    await act("plus-"+k);
    assert.deepEqual((await read()).tallies,[0,0,0]);
    await act("picture-0");
    await page.reload();
    assert.equal((await read()).pendingTally,0);
    assert.equal(await at("picture-0").locator("small").count(),0);
    await act("plus-"+((k+1)%q.names.length));
    const wrong=await read();
    assert.equal(wrong.pendingTally,0);
    assert.equal(wrong.mistakes,1);
    assert.deepEqual(wrong.tallies,[0,0,0]);
    await act("hint");
    await act("more");
    assert.ok(await page.locator(".graph-table tr.graph-guide").count());
    await act("hint");
    await act("plus-"+k);
    assert.equal((await read()).tallies[k],1);
    assert.equal(await at("picture-0").locator("small").count(),1);
    await act("plus-"+k);
    assert.equal((await read()).tallies[k],1);
    await act("minus-"+k);
    assert.equal((await read()).marks[0],false);
    assert.equal((await read()).tallies[k],0);
    for(let i=0;i<q.pictures.length;i++) await record(i,q.pictures[i]);
    assert.deepEqual((await read()).tallies,q.counts);
    assert.match(await page.locator(".graph-tally-instruction").textContent(),/ぜんぶ 数えたよ/);
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);
    if(process.env.QA_SHOTS) await page.locator("#graph-body").screenshot({path:resolve(process.env.QA_SHOTS,"paired-tally-"+width+".png")});
    await check();
    assert.equal(await at("number-0").inputValue(),"");
    await numbers(q);

    await act("tally-review");
    const variant=tallyReview((await read()).tallyReview.index);
    assert.notEqual(variant.subject,q.subject);
    assert.equal(await at("hint").count(),0);
    await record(0,variant.pictures[0]);
    await page.reload();
    assert.equal((await read()).marks[0],true);
    for(let i=1;i<variant.pictures.length;i++)await record(i,variant.pictures[i]);
    await check();
    await numbers(variant);
    await act("next");
    const outcome=(await read()).outcomes[0];
    assert.equal(outcome.checks[0].result,"support");
    assert.equal(outcome.tallyConfirmation.independent,true);
    assert.deepEqual(errors,[]);
    console.log(width+"px: marks pair one-to-one, wrong row and double count, undo, reload, table and independent follow-up");
  } finally {await context.close();}
}
(async()=>{
  const browser=await chromium.launch({channel:"chrome"});
  try{for(const [width,touch] of [[320,true],[1024,false]]) await inspect(browser,width,touch);}
  finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
