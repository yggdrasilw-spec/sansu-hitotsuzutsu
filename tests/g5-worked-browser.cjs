"use strict";
const assert=require("node:assert/strict");
const path=require("node:path");
const {pathToFileURL}=require("node:url");
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||"playwright");
const base=pathToFileURL(path.resolve(__dirname,"../index.html")).href;

async function show(page,route,touch=false) {
  await page.goto(base+"#"+route);
  if(route==="fraction-add-subtract/4") {
    assert.match(await page.locator("#g5-prompt").innerText(),/お手本/);
    for (const control of ["left","right","apply"]) {
      const button=page.locator("#g5-arithmetic-"+control);
      if(touch) await button.tap(); else await button.press("Enter");
    }
    const result=page.locator(".g5-df-arithmetic-result");
    assert.equal(await result.locator(".g5-df-tape i").count(),14);
    assert.equal(await result.locator(".g5-df-tape i.filled").count(),9);
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    return;
  }
  const box=page.locator(".g5-worked-example");
  const summary=box.locator("summary");
  const activate=locator=>touch?locator.tap():locator.press("Enter");
  await activate(summary);
  const figure=box.locator(".g3-example-figure");
  await figure.locator(":scope > *").first().waitFor();
  const first=await figure.innerHTML();
  await activate(box.getByRole("button",{name:"つぎの 動き"}));
  assert.notEqual(await figure.innerHTML(),first,route);
  if(route==="polygon-area/6") {
    assert.equal(await figure.locator("polygon.geo-moving").count(),1);
    assert.match(await figure.locator("svg").getAttribute("aria-label"),/同じ 台形2枚/);
  }
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),route);
  if(process.env.G5_EVIDENCE) await box.screenshot({path:path.join(process.env.G5_EVIDENCE,"worked-"+route.replace("/","-")+".png")});
  await activate(summary);
}

async function unitRecovery(page) {
  const unit="unit-speed", index=1;
  const key="sansu-hitotsuzutsu-"+unit+"-v1";
  const locator=id=>page.locator("#g5-"+id);
  const item=mode=>page.evaluate(({unit,index,mode})=>{
    const course=GradeFiveData.courses[unit];
    const stage=course.stages[index];
    return mode?GradeFiveData.variant(course,stage,0,mode):stage.rows[0];
  },{unit,index,mode});
  async function solve(row) {
    await locator("check-choice-"+row.equation.choices.indexOf(row.equation.answer)).tap();
    await locator("value").fill(String(row.answer));
    await locator("value").press("Enter");
    await locator("next").tap();
  }
  await show(page,"unit-speed/2",true);
  await page.reload();
  const state=await page.evaluate(({key,index})=>JSON.parse(localStorage.getItem(key))[index],{key,index});
  assert.equal(state.usedHelp,true);
  const original=await item(null);
  await solve(original);
  await locator("practice").tap();
  const practice=await item("practice");
  assert.notEqual(practice.story,original.story);
  await solve(practice);
  const retry=await item("retry");
  assert.notEqual(retry.story,original.story);
  assert.notEqual(retry.story,practice.story);
  assert.equal(await page.locator(".g5-worked-example,#g5-hint").count(),0);
  await solve(retry);
  const recorded=await page.evaluate(({key,index})=>JSON.parse(localStorage.getItem(key))[index].results[0],{key,index});
  assert.deepEqual(recorded,{outcome:"supported",practice:true,retry:"independent"});
}

(async()=>{
  const browser=await chromium.launch({channel:"chrome"});
  try {
    const mobile=await browser.newPage({viewport:{width:320,height:785},hasTouch:true});
    const keys=await browser.newPage({viewport:{width:1024,height:785}});
    const errors=[];
    for(const page of [mobile,keys]) page.on("pageerror",error=>errors.push(error.message));
    await unitRecovery(mobile);
    await show(mobile,"percentage-ratio/3",true);
    await show(keys,"average/1");
    await show(keys,"polygon-area/3");
    await show(mobile,"polygon-area/6",true);
    await show(mobile,"fraction-add-subtract/4",true);
    await keys.goto(base+"#fraction-add-subtract/7");
    assert.equal(await keys.locator(".g5-worked-example").count(),0);
    assert.deepEqual(errors,[]);
    console.log("Grade 5 worked examples: ratios, unit rates, averages, area and fractions; persisted support and distinct independent retry");
  } finally {await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
