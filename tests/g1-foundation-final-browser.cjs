"use strict";
const assert=require("node:assert/strict");
const {resolve}=require("node:path");
const {pathToFileURL}=require("node:url");
const {chromium}=require(process.env.PLAYWRIGHT_MODULE || "playwright");
const root=process.env.LESSON_URL || pathToFileURL(resolve(__dirname,"../index.html")).href;
const base=process.env.LESSON_URL ? new URL(root).origin : null;
const bank=require("../foundation-operations-data.js");
const key="sansu-hitotsuzutsu-foundation-operations-v1";
async function run(page,width) {
 const id = action => '[data-action="'+action+'"]';
 const act = selector => width===320 ? page.locator(selector).tap() : page.locator(selector).press("Enter");
 const press = action => act(id(action));
 const input=(answer,value)=>page.locator('[data-answer="'+answer+'"]').fill(String(value));
 const records=route=>page.evaluate(([key,route])=>JSON.parse(LessonRuns.storage.getItem(key))[route],[key,route]);
 for(const route of ["share-equally","relative-place","equation-scene","cover-colour"]){
  await page.goto(root+"#"+route+"/1",{waitUntil:"domcontentloaded"});
  for(const [i,q] of bank[route].items.entries()){
   await page.locator(id("check")).waitFor();
   if(q.kind==="share"){
    if(i===0){
     await act('summary:text-is("わけかたの みほん")');
     assert.match(await page.locator("details[open]").last().innerText(),/どちらも 1こ/);
    }
    for(let tray=0;tray<q.trays;tray++){
     await press("share-add-"+tray);
     await press("share-back-"+tray);
     for(let n=q.initial?.[tray]||0;n<q.total/q.trays;n++)await press("share-add-"+tray);
    }
    await input("each",q.total/q.trays);
   }else if(q.kind==="relative"){
    if(i===0)assert.match(await page.locator(".foundation-operations strong").innerText(),/ここから みる/);
    await press("place-"+q.put);
    if(i===0){
     await page.reload({waitUntil:"domcontentloaded"});
     assert.equal(await page.locator(id("place-"+q.put)).getAttribute("aria-pressed"),"true");
    }
    await press("read-"+q.other);
   }else if(q.kind==="scene"){
    if(i===0)assert.equal(await page.locator(id("act-scene")).innerText(), "はじめに 7こ おく");
    else await press("scene-"+q.options.findIndex(([start,change])=>start===q.start&&change===q.change));
    for(let n=0;n<3;n++)await press("act-scene");
    assert.match(await page.locator(".fo-scene-count").innerText(),new RegExp((q.start+q.change)+"こ"));
   }else{
    for(const [board,targets] of [q.left,q.right].entries()){
     for(let n=0;n<9;n++){
      const selector=id("tile-"+board+"-"+n);
      const marked=await page.locator(selector).getAttribute("aria-pressed")==="true";
      if(marked!==targets.includes(n))await act(selector);
     }
    }
    await press("compare-"+(Math.sign(q.left.length-q.right.length)+1));
    assert.equal(await page.locator(".fo-grid [aria-pressed=true]").count(),q.left.length+q.right.length);
   }
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width,route);
   await press("check");
   await page.locator(id("next")).waitFor();
   await press("next");
  }
  assert.equal((await records(route)).results.length,bank[route].items.length);
  assert.ok((await records(route)).results.slice(1).every(result=>result.observation==="first-independent"),route);
 }
 console.log(width+"px: four G1 foundation routes, 13 tasks, independent follow-up records");
}
(async()=>{
 const browser=await chromium.launch({channel:"chrome"});
 try{
  for(const width of [320,1024]){
   const context=await browser.newContext({viewport:{width,height:820},hasTouch:width===320,isMobile:width===320});
   await context.route(/^https?:/,route=>base && route.request().url().startsWith(base) ? route.continue() : route.abort());
   await run(await context.newPage(),width);
   await context.close();
  }
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1});

