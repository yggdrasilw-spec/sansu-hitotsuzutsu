"use strict";
const assert = require("node:assert/strict");
const path = require("node:path");
const {pathToFileURL}=require("node:url");
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||"playwright");
const base=pathToFileURL(path.resolve(__dirname,"../index.html")).href;

async function preview(page,route,{touch=false,picture=""}={}) {
  await page.goto(base+"#"+route);
  const activate=node=>touch?node.tap():node.press("Enter");
  const box=page.locator(".g6-worked-example");
  await activate(box.locator(":scope > summary"));
  const figure=box.locator(".g3-example-figure");
  await figure.locator(":scope > *").first().waitFor();
  if(picture) assert.ok(await figure.locator(picture).count(),route);
  assert.equal(await figure.locator("button,input,[data-geometry],[data-cell]").count(),0,route);
  const first=await box.innerText();
  await activate(box.getByRole("button",{name:"つぎの 動き"}));
  assert.notEqual(await box.innerText(),first,route);
  if(route==="circle-area/2") {
    const drawing=figure.locator("svg");
    assert.match(await drawing.getAttribute("aria-label"),/並べた扇形 12 枚/);
    assert.match(await drawing.getAttribute("viewBox"),/^0 102 /);
  }
  assert.equal(await box.getByRole("button",{name:"はじめから 見る"}).count(),1,route);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),route);
  if(process.env.G6_EVIDENCE) await box.screenshot({path:path.join(process.env.G6_EVIDENCE,"worked-"+route.replace("/","-")+".png")});
  await activate(box.locator(":scope > summary"));
}

async function recordShare(page) {
  await preview(page,"fraction-divide/2",{touch:true,picture:".fo-tape"});
  await page.reload();
  const record=()=>page.evaluate(()=>{
    const key=Object.keys(localStorage).find(key=>key.includes("fraction-divide"));
    return JSON.parse(localStorage.getItem(key))[1];
  });
  assert.deepEqual((await record()).used,[{phase:"share",level:1}]);
  const sample=await page.evaluate(()=>{
    const d=FractionOperationsData, unit=d.units["fraction-divide"];
    const q=d.problem(unit,unit.stages[1].rows[0]);
    return {parts:q.c,answer:d.reduced(q.product)};
  });
  for(let i=1;i<sample.parts;i++) await page.locator("#fo-plus").tap();
  await page.locator("#fo-check").tap();
  await page.locator("#fo-value").fill(sample.answer);
  await page.locator("#fo-value").press("Enter");
  await page.locator("#fo-next").tap();
  assert.equal((await record()).results[0].outcome,"assisted");
  await page.goto(base+"#fraction-divide/8");
  assert.equal(await page.locator(".g6-worked-example,#fo-hint").count(),0);
}

(async()=>{
  const browser=await chromium.launch({channel:"chrome"});
  try {
    const mobile=await browser.newPage({viewport:{width:320,height:820},hasTouch:true});
    const keys=await browser.newPage({viewport:{width:1024,height:820}});
    const errors=[];
    for(const page of [mobile,keys]) page.on("pageerror",e=>errors.push(e.message));
    await recordShare(mobile);
    await preview(keys,"fraction-multiply/1",{picture:".fo-grid"});
    await preview(mobile,"circle-area/2",{touch:true,picture:"svg"});
    await preview(keys,"ratio/1",{picture:".vr-bundle"});
    await preview(mobile,"prism-volume/1",{touch:true,picture:"svg"});
    await preview(keys,"scale-drawings/1",{picture:"svg"});
    await preview(mobile,"proportional-change/1",{touch:true,picture:"table"});
    await preview(keys,"proportional-change/5",{picture:"table"});
    await preview(mobile,"data-investigation/1",{touch:true,picture:".rs-bins"});
    assert.deepEqual(errors,[]);
    console.log("Grade 6 worked examples: fractions, circle, ratio, solid, scale, proportional and inverse tables, histograms; persisted assisted outcome");
  }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
