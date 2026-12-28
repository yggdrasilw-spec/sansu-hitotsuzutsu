"use strict";

const assert=require("node:assert/strict");
const {pathToFileURL}=require("node:url");
const {resolve}=require("node:path");
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||"playwright");
const base=pathToFileURL(resolve(__dirname,"../index.html")).href;
const unit="percentage-ratio";

async function review(page,step,touch,shots) {
  await page.goto(base+"#"+unit+"/"+step);
  const index=step-1, key="sansu-hitotsuzutsu-"+unit+"-v1", rate=step===3;
  const read=()=>page.evaluate(({index,key})=>JSON.parse(LessonRuns.storage.getItem(key))[index],{index,key});
  const activate=locator=>touch?locator.tap():locator.press("Enter");
  const byId=id=>page.locator("#g5-"+id);
  const active=page.locator(rate?".g5-reference-board":".g5-percent-model").first();
  const [original,practice,retry]=await page.evaluate(({unit,index})=>{
    const data=GradeFiveData, course=data.courses[unit], stage=course.stages[index];
    return [stage.rows[0],data.variant(course,stage,0,"practice"),data.variant(course,stage,0,"retry")];
  },{unit,index});
  if(rate) {
    const green=byId("ratio-model-base-green"), blue=byId("ratio-model-base-blue");
    await activate(green);
    assert.match(await active.innerText(),/文では 青を もとに/);
    assert.doesNotMatch(await active.innerText(),/100%/);
    assert.equal((await read()).firstMiss,true);
    await activate(blue);
    assert.match(await blue.innerText(),/1＝100%/);
    assert.doesNotMatch(await green.innerText(),/100%/);
  }else{
    const c=i=>page.locator('[data-geometry="model-percent-cell-'+i+'"]');
    assert.equal(await active.locator(".g5-percent-grid").count(),2);
    const tapCell=async i=>{
      const target=c(i);
      await target.scrollIntoViewIfNeeded();
      const box=await target.boundingBox();
      assert.ok(box.width>=24 && box.height>=24,JSON.stringify(box));
      if(touch) await target.tap();
      else await target.click();
    };
    await tapCell(145);
    assert.equal((await read()).geometry.cells,145);
    assert.equal(await active.locator("i[data-filled]").count(),145);
    await tapCell(145);
    assert.equal((await read()).geometry.cells,144);
    await activate(byId("ratio-model-percent-step-1"));
    assert.equal((await read()).geometry.cells,145);
    await activate(byId("ratio-model-percent-step--10"));
    assert.equal((await read()).geometry.cells,135);
    await activate(byId("ratio-model-percent-step-10"));
    assert.equal((await read()).geometry.cells,145);
  }
  await page.reload();
  assert.equal((await read()).usedHelp,true);
  if(rate) assert.match(await byId("ratio-model-base-blue").innerText(),/1＝100%/);
  else assert.equal(await active.locator("i[data-filled]").count(),145);
  const worked=page.locator(".g5-worked-example");
  await activate(worked.locator("summary"));
  await activate(worked.locator("#g3-example-next"));
  assert.match(await worked.innerText(),rate?/125%/:/132%/);
  await activate(worked.locator("summary"));
  await activate(byId("hint"));
  await activate(byId("more-hint"));
  assert.equal(await page.locator("#g5-help").count(),1);
  await activate(byId("hint"));
  assert.equal(await page.locator("#g5-help").count(),0);
  if(shots) await page.screenshot({path:resolve(shots,"ratio-grid-"+step+"-"+page.viewportSize().width+".png"),fullPage:true});
  async function solve(item) {
    assert.equal(await page.locator("#g5-story").innerText(),item.story);
    if(item.equation) await activate(page.getByRole("button",{name:item.equation.answer,exact:true}));
    await byId("value").fill(String(item.answer));
    await byId("value").press("Enter");
    await activate(byId("next"));
  }
  await solve(original);
  await activate(byId("practice"));
  assert.notEqual(practice.story,original.story);
  assert.equal(await active.count(),1);
  await solve(practice);
  assert.notEqual(retry.story,original.story);
  assert.notEqual(retry.story,practice.story);
  assert.equal(await active.count(),0);
  assert.equal(await page.locator("#g5-hint,.g5-worked-example").count(),0);
  await solve(retry);
  assert.deepEqual((await read()).results[0],{outcome:"supported",practice:true,retry:"independent"});
  if(!rate) assert.equal(await page.locator(".g5-percent-grid").count(),1);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),page.viewportSize().width);
}

(async()=>{
  const browser=await chromium.launch({channel:"chrome"});
  try{
    for(const [width,touch] of [[320,true],[1024,false]]){
      const context=await browser.newContext({viewport:{width,height:900},hasTouch:touch});
      try{
        const page=await context.newPage(), errors=[];
        page.on("pageerror",error=>errors.push(error.message));
        await page.route(/^https?:/,r=>r.abort());
        await review(page,3,touch,process.env.QA_SHOTS);
        await review(page,4,touch,process.env.QA_SHOTS);
        assert.deepEqual(errors,[]);
        console.log(width+"px: percentage-ratio/3 and percentage-ratio/4 passed");
      }finally{await context.close();}
    }
  }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
