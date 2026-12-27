"use strict";
const assert=require("node:assert/strict");
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||"playwright");
const base=pathToFileURL(path.join(__dirname,"../index.html")).href;

async function show(page,route,touch){
 await page.goto(base+'#'+route);
 const box=page.locator('.g3-first-example');
 await box.waitFor();
 assert.equal(await box.getAttribute('open'),null);
 const summary=box.locator('summary');
 await (touch?summary.tap():summary.press('Enter'));
 await box.locator('.g3-example-figure').waitFor();
 const next=box.locator('#g3-example-next');
 await (touch?next.tap():next.press('Enter'));
 assert.equal(await next.innerText(),'はじめから 見る');
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),route);
 return box;
}

(async()=>{
 const browser=await chromium.launch({channel:"chrome"});
 try{
  const touch=await browser.newPage({viewport:{width:390,height:820},hasTouch:true});
  const errors=[];touch.on('pageerror',e=>errors.push(e.message));
  const box=await show(touch,'division/1',true);
  assert.match(await box.innerText(),/２人.*一人/);
  assert.match(await box.locator('svg').getAttribute('aria-label'),/2人に 一人 7こ/);
  await box.locator('summary').tap();
  for(let i=0;i<6;i++)await touch.locator('#dv-person-'+(i%2)).tap();
  await touch.locator('#dv-board-check').tap();
  await touch.locator('#dv-value').fill('3');
  await touch.locator('#dv-form [type=submit]').tap();
  await touch.locator('#dv-next').tap();
  const record=await touch.evaluate(()=>JSON.parse(localStorage.getItem('sansu-hitotsuzutsu-division-v1'))[0]);
  assert.equal(record.results[0].support,1);
  assert.equal(await touch.locator('.g3-first-example').count(),0);
  await touch.goto(base+'#division/9');
  assert.equal(await touch.locator('.g3-first-example').count(),0);
  assert.deepEqual(errors,[]);
  console.log('division: alternate model, real sharing, support and independent boundary');

  const keys=await browser.newPage({viewport:{width:1024,height:820}});
  keys.on('pageerror',e=>errors.push(e.message));
  const model=await show(keys,'written-multiply/7',false);
  assert.match(await model.innerText(),/26×30/);
  assert.equal(await model.locator('[data-example-place]').count(),3);
  await keys.locator('#wm-place-1').press('Enter');
  assert.ok(await keys.locator('#wm-status').isVisible()||await keys.locator('#wm-prompt').isVisible());
  await keys.goto(base+'#written-multiply/10');
  assert.equal(await keys.locator('.g3-first-example').count(),0);
  assert.deepEqual(errors,[]);
  console.log('written multiplication: keyboard example, persisted exercise, independent stage');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
