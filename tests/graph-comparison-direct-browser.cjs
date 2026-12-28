"use strict";

const assert=require("node:assert/strict");
const {resolve}=require("node:path");
const {pathToFileURL}=require("node:url");
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||"playwright");
const {stages,problem,comparisonReview}=require("../graph-data.js");

const entry=pathToFileURL(resolve(__dirname,"../index.html")).href;
async function inspect(browser,width,touch) {
  const context=await browser.newContext({viewport:{width,height:830},hasTouch:touch});
  await context.route(/^https?:/,r=>r.abort());
  const page=await context.newPage();
  const at=id=>page.locator("#graph-"+id);
  const act=id=>touch?at(id).tap():at(id).press("Enter");
  const state=()=>page.evaluate(()=>JSON.parse(LessonRuns.storage.getItem("sansu-hitotsuzutsu-graph-v1")).stages[5]);
  const fields=async q=>{
    for(const [k,n] of q.counts.entries()) await at("number-"+k).fill(String(n));
  };
  const selectedRows=()=>page.locator(".graph-table tr.graph-column-picked");
  const selectedCells=()=>page.locator(".graph-grid td.graph-column-picked");
  const choice=q=>"choice-"+["more","equal","less"].indexOf(q.relation);
  const errors=[];
  page.on("pageerror",e=>errors.push(e.message));
  try {
    await page.goto(entry+"#graph/6");
    const samples=page.locator(".graph-intro-board .graph-table td");
    assert.deepEqual(await samples.allTextContents(),["",""]);
    await act("intro-next");
    assert.deepEqual(await samples.allTextContents(),["2","2"]);
    await act("intro-next");
    assert.match(await at("prompt").textContent(),/同じ 数/);
    await act("intro-next");

    const q=problem(stages[5],0), k=q.order[0];
    await act("column-"+k);
    assert.equal(await at("column-"+k).getAttribute("aria-pressed"),"true");
    assert.match(await selectedRows().textContent(),new RegExp(q.names[k]));
    assert.equal(await selectedCells().count(),6);
    assert.deepEqual(await page.locator(".graph-table input").evaluateAll(nodes=>nodes.map(n=>n.value)),["","",""]);
    if(process.env.QA_SHOTS) await at("body").screenshot({path:resolve(process.env.QA_SHOTS,"graph-compare-"+width+".png")});
    await at("number-"+k).fill(String(q.counts[k]));
    await page.reload();
    assert.equal(await at("number-"+k).inputValue(),String(q.counts[k]));
    assert.equal(await selectedRows().count(),1);
    await act("column-"+k);
    assert.equal(await selectedRows().count(),0);

    for(const [index,column] of q.order.entries()) await at("number-"+index).fill(String(q.counts[column]));
    await act("check");
    assert.ok((await state()).checks.length===0);
    assert.equal(await at("support").isVisible(),true);
    await act("hint");
    await fields(q);
    await act("check");
    assert.equal((await state()).checks[0].result,"support");
    await act("column-"+q.pair[0]);
    await act("column-"+q.pair[1]);
    assert.equal(await selectedRows().count(),2);
    assert.equal(await selectedCells().count(),12);
    await act(choice(q));
    await act("check");
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);

    await act("comparison-review");
    const fresh=comparisonReview((await state()).comparisonReview.index);
    assert.notEqual(fresh.subject,q.subject);
    assert.equal(await at("hint").count(),0);
    await act("column-"+fresh.order[0]);
    assert.equal(await selectedRows().count(),0);
    assert.equal(await selectedCells().count(),6);
    await fields(fresh);
    await page.reload();
    assert.equal(await at("number-0").inputValue(),"0");
    await act("check");
    await act(choice(fresh));
    await act("check");
    await act("next");
    const record=(await state()).outcomes[0];
    assert.equal(record.comparisonConfirmation.independent,true);
    assert.equal(record.checks[0].result,"support");
    assert.deepEqual(errors,[]);
    console.log(width+"px: reordered name match, input restore, comparison, and independent new problem (zero and tie)");
  } finally {await context.close();}
}
(async()=>{
  const browser=await chromium.launch({channel:"chrome"});
  try{for(const [width,touch] of [[320,true],[1024,false]]) await inspect(browser,width,touch);}
  finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
