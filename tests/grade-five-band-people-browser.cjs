"use strict";

const assert=require("node:assert/strict");
const {resolve}=require("node:path");
const {pathToFileURL}=require("node:url");
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||"playwright");
const data=require("../grade-five-graph-pattern-data.js");
const board=require("../grade-five-graph-pattern.js");
const stage=data.courses["part-graphs"].stages[5];
const entry=pathToFileURL(resolve(__dirname,"../index.html")).href+"#part-graphs/6";
const key="sansu-hitotsuzutsu-part-graphs-v1";

async function inspect(browser,width,touch) {
  const context=await browser.newContext({viewport:{width,height:860},hasTouch:touch});
  await context.route(/^https?:/,r=>r.abort());
  const page=await context.newPage(), errors=[];
  page.on("pageerror",e=>errors.push(e.message));
  const b=id=>page.locator("#g5-"+id);
  const part=(g,i)=>b("gp-part-"+g+"-"+i);
  const act=control=>touch?control.tap():control.press("Enter");
  const state=()=>page.evaluate(key=>JSON.parse(LessonRuns.storage.getItem(key))[5],key);
  const answer=async value=>{
    await b("value").fill(String(value));
    await act(b("form").locator("button[type=submit]"));
  };
  const choose=item=>act(b("check-choice-"+item.choices.indexOf(item.answer)));
  const solve=async item=>{
    await act(part(0,0));
    await act(part(1,0));
    await act(b("check"));
    await answer(board.peopleTask(item,1).answer);
    await answer(board.peopleTask(item,2).answer);
    await choose(item);
  };
  const shots=async suffix=>{
    if(process.env.QA_SHOTS) await page.locator(".g5-lesson").screenshot({path:resolve(process.env.QA_SHOTS,"g5-band-"+suffix+"-"+width+".png")});
  };
  try {
    await page.goto(entry);
    assert.match(await b("prompt").textContent(),/同じ 30%/);
    await act(b("gp-model-example"));
    assert.match(await b("prompt").textContent(),/6人/);
    await act(b("gp-model-example"));
    assert.match(await b("prompt").textContent(),/15人/);
    await act(b("gp-model-example"));
    const first=stage.rows[0], groups=first.model.groups;
    assert.notEqual(groups[0].total,groups[1].total);
    assert.equal(await b("check").isDisabled(),true);
    await act(part(0,1));
    await act(part(1,0));
    await act(b("check"));
    assert.equal((await state()).phase,0);
    assert.match(await b("status").textContent(),/凡例/);
    await act(part(0,1));
    assert.equal(await b("check").isDisabled(),true);
    await act(part(0,0));
    await page.reload();
    assert.equal(await part(0,0).getAttribute("aria-pressed"),"true");
    if(touch) {
      const bounds=await part(0,0).boundingBox();
      assert.ok(bounds.height>=44);
    }
    await shots("pick");
    await act(b("check"));
    assert.equal(await b("value").inputValue(),"");
    assert.match(await b("prompt").textContent(),/A組/);
    assert.deepEqual(await page.locator(".g5-band-note").allTextContents(),[groups[0].values[0]+"%",groups[1].values[0]+"%"].map((value)=>first.model.names[0]+" "+value));
    await answer(groups[0].values[0]);
    assert.match(await b("status").textContent(),/その 組の 100%/);
    await b("value").fill(String(board.peopleTask(first,1).answer));
    await page.reload();
    assert.equal(await b("value").inputValue(),String(board.peopleTask(first,1).answer));
    await act(b("form").locator("button[type=submit]"));
    assert.match(await b("prompt").textContent(),/B組/);
    await answer(board.peopleTask(first,2).answer);
    assert.match(await b("prompt").textContent(),/割合/);
    assert.ok(groups[0].values[0]>groups[1].values[0]);
    assert.ok(board.peopleTask(first,1).answer<board.peopleTask(first,2).answer);
    await shots("compare");
    await choose(first);
    await act(b("next"));
    await act(b("practice"));
    await solve(data.variant(stage,0,"practice"));
    await act(b("next"));
    assert.equal((await state()).recovery,"retry");
    assert.equal(await b("hint").count(),0);
    const retry=data.variant(stage,0,"retry");
    assert.notDeepEqual(retry.model.groups.map(g=>g.total),groups.map(g=>g.total));
    await solve(retry);
    await act(b("next"));
    assert.equal((await state()).results[0].retry,"independent");
    assert.match(stage.rows[1].prompt,/人数/);
    await solve(stage.rows[1]);
    await act(b("next"));
    assert.equal((await state()).results[1].outcome,"independent");
    assert.deepEqual(errors,[]);
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);

    await page.evaluate(key=>{
      const saved=JSON.parse(LessonRuns.storage.getItem(key));
      delete saved[5].chartPeople;
      LessonRuns.storage.setItem(key,JSON.stringify(saved));
    },key);
    await page.reload();
    assert.equal(await part(0,0).count(),0);
    assert.equal(await b("check-choice-0").count(),1);
    console.log(width+"px: matched bands, distinct totals, reverse ranking, recovery and independent retry");
  } finally {await context.close();}
}
(async()=>{
  const browser=await chromium.launch({channel:"chrome"});
  try {for(const viewport of [[320,true],[1024,false]]) await inspect(browser,...viewport);}
  finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
