"use strict";

const assert=require("node:assert/strict");
const {pathToFileURL}=require("node:url");
const {resolve}=require("node:path");
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||"playwright");
const url=pathToFileURL(resolve(__dirname,"../index.html")).href;

async function exercise(page,unit,step,type,touch,shots){
  const key="sansu-hitotsuzutsu-"+unit+"-v1", row=step-1;
  const state=async()=>page.evaluate(({key,row})=>JSON.parse(LessonRuns.storage.getItem(key))[row],{key,row});
  const activate=locator=>touch?locator.tap():locator.click();
  await page.goto(url+"#"+unit+"/"+step);
  const models=await page.evaluate(({unit,row})=>{
    const data=GradeFiveData, course=data.courses[unit], stage=course.stages[row];
    return [stage.rows[0],data.variant(course,stage,0,"practice"),data.variant(course,stage,0,"retry")];
  },{unit,row});
  const controls=page.locator('[data-geometry^="model-"]');
  const figure=page.locator("#app > section > .g5-unit-tape");
  const story=page.locator("#g5-story");
  const worked=page.locator(".g5-worked-example");
  const split=page.locator("#g5-measure-model-split");
  const single=page.locator("#g5-measure-model-unit");
  const remove=page.locator("#g5-ratio-model-remove");


  async function answer(item) {
    assert.equal(await story.innerText(),item.story);
    const right=page.getByRole("button",{name:item.equation.answer,exact:true});
    await activate(right);
    const field=page.locator("#g5-value");
    await field.fill(String(item.answer));
    await field.press("Enter");
    assert.ok((await state()).passed);
  }
  assert.equal(await controls.count(),type==="remaining"?1:2);
  if(type==="remaining"){
    const cut=figure.locator(".g5-model-cut");
    assert.equal(await cut.getAttribute("data-removed"),null);
    assert.equal(await cut.evaluate(el=>el.parentElement.style.getPropertyValue("--unit-width")),models[0].model.removed+"%");
    await activate(remove);
    assert.equal(await cut.getAttribute("data-removed"),"");
    await activate(remove);
    assert.equal(await cut.getAttribute("data-removed"),null);
    await activate(remove);
  } else {
    assert.ok(await single.isDisabled());
    await activate(split);
    assert.equal(await figure.locator("[data-split]").count(),1);
    assert.equal(await figure.locator(".g5-model-first").count(),0);
    await activate(single);
    assert.equal(await figure.locator(".g5-model-first").count(),1);
    assert.match(await figure.innerText(),/□/);
    await activate(split);
    assert.ok(await single.isDisabled());
    assert.equal(await figure.locator(".g5-model-first").count(),0);
    await activate(split);
    await activate(single);
  }
  await page.reload();
  assert.equal((await state()).usedHelp,true);
  if(type==="remaining") assert.equal(await figure.locator("[data-removed]").count(),1);
  else assert.equal(await figure.locator(".g5-model-first").count(),1);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),page.viewportSize().width);
  await activate(worked.locator("summary"));
  await activate(worked.locator("#g3-example-next"));
  assert.equal(await worked.locator(".g5-model-track").count(),1);
  await activate(worked.locator("summary"));
  if(shots) await page.screenshot({path:resolve(shots,unit+"-"+step+"-"+page.viewportSize().width+".png"),fullPage:true});

  await activate(page.locator("#g5-hint"));
  await activate(page.locator("#g5-more-hint"));
  assert.equal(await page.locator("#g5-help").count(),1);
  await activate(page.locator("#g5-hint"));
  assert.equal(await page.locator("#g5-help").count(),0);
  await answer(models[0]);
  await activate(page.locator("#g5-next"));
  await activate(page.locator("#g5-practice"));
  assert.equal((await state()).recovery,"practice");
  assert.notEqual(models[1].story,models[0].story);
  assert.equal(await controls.count(),type==="remaining"?1:2);
  await answer(models[1]);
  await activate(page.locator("#g5-next"));
  assert.equal((await state()).recovery,"retry");
  assert.notEqual(models[2].story,models[0].story);
  assert.notEqual(models[2].story,models[1].story);
  await page.reload();
  assert.equal(await controls.count(),0);
  assert.equal(await figure.count(),0);
  assert.equal(await page.locator("#g5-hint").count(),0);
  await answer(models[2]);
  await activate(page.locator("#g5-next"));
  const saved=await state();
  assert.equal(saved.results[0].outcome,"supported");
  assert.equal(saved.results[0].retry,"independent");
}

(async()=>{
  const browser=await chromium.launch({channel:"chrome"});
  try{
    for(const [width,touch] of [[320,true],[1024,false]]){
      const context=await browser.newContext({viewport:{width,height:900},hasTouch:touch});
      try{
        const page=await context.newPage();
        const errors=[];
        page.on("pageerror",error=>errors.push(error.message));
        await page.route(/^https?:/,r=>r.abort());
        for(const [unit,step,type] of [["unit-speed",2,"area"],["unit-speed",5,"speed"],["percentage-ratio",7,"remaining"]]){
          await exercise(page,unit,step,type,touch,process.env.QA_SHOTS);
        }
        assert.deepEqual(errors,[]);
        console.log(width+"px: unit-speed/2, unit-speed/5, percentage-ratio/7 passed");
      }finally{await context.close();}
    }
  }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
