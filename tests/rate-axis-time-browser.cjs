"use strict";
const assert=require("node:assert/strict");
const {pathToFileURL}=require("node:url");
const {resolve}=require("node:path");
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||"playwright");
const url=pathToFileURL(resolve(__dirname,"../index.html")).href;

const record=(page,unit,index)=>page.evaluate(({unit,index})=>
  JSON.parse(LessonRuns.storage.getItem("sansu-hitotsuzutsu-"+unit+"-v1"))[index],{unit,index});
const variants=(page,unit,index,row)=>page.evaluate(({unit,index,row})=>{
  const {courses,variant}=GradeFiveData, course=courses[unit], stage=course.stages[index];
  return [stage.rows[row],variant(course,stage,row,"practice"),variant(course,stage,row,"retry")];
},{unit,index,row});

async function operateAxis(page,touch,shots){
  const unit="percentage-ratio", index=1, svg=page.locator(".g5-ratio-svg:has([data-ratio-axis])");
  const button=id=>page.locator("#g5-"+id);
  await page.goto(url+"#percentage-ratio/2");
  const [first]=await variants(page,unit,index,0);
  const [original,practice,retry]=await variants(page,unit,index,1);
  assert.ok(first.answer<1 && original.answer>1);
  const example=page.locator(".g5-worked-example");
  await example.locator("summary").click();
  await example.locator("#g3-example-next").click();
  assert.match(await example.innerText(),/150%/);
  assert.equal(await example.locator("[data-ratio-axis]").count(),0);
  await example.locator("summary").click();
  async function mark(item,value,byAxis=false){
    await svg.locator("[data-ratio-axis]").waitFor();
    if(byAxis){
      await svg.scrollIntoViewIfNeeded();
      const point=await svg.evaluate((figure,value)=>{
        const p=figure.createSVGPoint();
        p.x=34+144*value;
        p.y=93;
        const {x,y}=p.matrixTransform(figure.getScreenCTM());
        return {x,y};
      },value);
      if(touch) await page.touchscreen.tap(point.x,point.y);
      else await page.mouse.click(point.x,point.y);
    }else{
      await button("ratio-mark-"+item.model.ticks.indexOf(value)).press("Enter");
    }
    assert.equal((await record(page,unit,index)).geometry.pick,value);
    assert.equal(await button("ratio-mark-"+item.model.ticks.indexOf(value)).getAttribute("aria-pressed"),"true");
  }
  // Opening the example is recorded as assistance on the first item.
  await mark(first,first.answer,true);
  await button("check").click();
  await button("next").click();
  await button("practice").click();
  for(const item of (await variants(page,unit,index,0)).slice(1)){
    await mark(item,item.answer);
    await button("check").click();
    await button("next").click();
  }
  await mark(original,1,true);
  await button("check").click();
  assert.equal((await record(page,unit,index)).passed,false);
  await button("hint").click();
  assert.equal(await page.locator("#g5-help").count(),1);
  await button("hint").click();
  await mark(original,original.answer,true);
  await page.reload();
  assert.equal((await record(page,unit,index)).geometry.pick,original.answer);
  assert.match(await page.locator(".g5-ratio-keys output").innerText(),/1\.2/);
  assert.equal(await page.locator(".lesson-action-note").count(),0);
  if(shots) await page.screenshot({path:resolve(shots,"rate-axis-next-"+page.viewportSize().width+".png"),fullPage:true});
  await button("check").click();
  assert.equal(await page.locator("[data-ratio-axis]").count(),0);
  await button("next").click();
  await button("practice").click();
  for(const item of [practice,retry]){
    assert.equal(await page.locator("#g5-story").innerText(),item.story);
    if(item===retry) assert.equal(await page.locator("#g5-hint,.g5-worked-example").count(),0);
    await mark(item,item.answer,item===practice);
    await button("check").click();
    await button("next").click();
  }
  const saved=await record(page,unit,index);
  assert.equal(saved.results[1].retry,"independent");
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),page.viewportSize().width);
}

async function operateTime(page,touch,shots){
  const unit="unit-speed", index=7;
  const button=id=>page.locator("#g5-"+id);
  const press=locator=>touch?locator.tap():locator.press("Enter");
  await page.goto(url+"#unit-speed/8");
  const [original,practice,retry]=await variants(page,unit,index,0);
  const add=button("measure-model-add-minute"), group=button("measure-model-add-five"), undo=button("measure-model-back-minute");
  const bar=page.locator("#app > section > figure .g5-minute-fill");
  await press(group);
  assert.equal((await record(page,unit,index)).geometry.minutes,5);
  await press(undo);
  assert.equal((await record(page,unit,index)).geometry.minutes,4);
  await press(add);
  assert.equal((await record(page,unit,index)).geometry.minutes,5);
  assert.equal((await record(page,unit,index)).usedHelp,true);
  await page.reload();
  assert.equal((await record(page,unit,index)).geometry.minutes,5);
  const model=original.model;
  assert.ok(Math.abs(parseFloat(await bar.evaluate(el=>el.style.width))-500/model.duration)<1e-3);
  const example=page.locator(".g5-worked-example");
  await example.locator("summary").click();
  await example.locator("#g3-example-next").click();
  assert.match(await example.innerText(),/240 ÷ 80 ＝ 3分/);
  await example.locator("summary").click();
  while(await group.isEnabled()) await press(group);
  while(await add.isEnabled()) await press(add);
  assert.match(await page.locator("#app > section > figure").innerText(),/ぴったり/);
  assert.equal((await record(page,unit,index)).geometry.minutes,model.duration);
  await press(undo);
  assert.ok(await add.isEnabled());
  await press(button("hint"));
  await press(button("more-hint"));
  assert.equal(await page.locator("#g5-help").count(),1);
  await press(button("hint"));
  if(shots) await page.screenshot({path:resolve(shots,"rate-time-next-"+page.viewportSize().width+".png"),fullPage:true});
  async function solve(item){
    assert.equal(await page.locator("#g5-story").innerText(),item.story);
    await press(page.getByRole("button",{name:item.equation.answer,exact:true}));
    const input=button("value");
    await input.fill(String(item.answer));
    await input.press("Enter");
    await press(button("next"));
  }
  await solve(original);
  await press(button("practice"));
  assert.equal(await bar.count(),1);
  assert.notEqual(practice.story,original.story);
  await solve(practice);
  assert.equal(await bar.count(),0);
  assert.equal(await page.locator("#g5-hint,.g5-worked-example").count(),0);
  assert.notEqual(retry.story,original.story);
  assert.notEqual(retry.story,practice.story);
  await solve(retry);
  const saved=await record(page,unit,index);
  assert.deepEqual(saved.results[0],{outcome:"supported",practice:true,retry:"independent"});
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),page.viewportSize().width);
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
        await operateAxis(page,touch,process.env.QA_SHOTS);
        await operateTime(page,touch,process.env.QA_SHOTS);
        assert.deepEqual(errors,[]);
        console.log(width+"px: percentage-ratio/2 and unit-speed/8 passed");
      }finally{await context.close();}
    }
  }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
