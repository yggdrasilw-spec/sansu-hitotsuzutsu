"use strict";
const assert = require("node:assert/strict");
const {chromium}=require(process.env.PLAYWRIGHT_MODULE || "playwright");
const {pathToFileURL}=require("node:url");
const {resolve}=require("node:path");
const root = process.env.LESSON_URL || pathToFileURL(resolve(__dirname,"../index.html")).href;

(async()=>{
 const browser=await chromium.launch({channel:"chrome"});
 try{
  for(const unit of ["carry","borrow"]){
   const context=await browser.newContext({viewport:{width:390,height:840},hasTouch:true,isMobile:true});
   await context.route(/^https?:/,r=>root.startsWith("https:")&&r.request().url().startsWith(new URL(".",root).href)?r.continue():r.abort());
   const page=await context.newPage();
   await page.goto(root+"#"+unit+"/1",{waitUntil:"domcontentloaded"});
   const tap=name=>page.locator("#"+unit+"-"+name).tap();
   if(unit==="carry"){
    await tap("try"); await tap("begin"); await tap("choice-2"); await tap("check");
   }else{
    await tap("try-open");
    for(let i=0;i<3;i++) await tap("try-remove");
    await tap("begin"); await tap("bundle");
   }
   const session=await context.newCDPSession(page);
   const gesture=async (from,to,finish)=>{
    const a=page.locator("#"+unit+"-piece-"+from),b=page.locator("#"+unit+"-piece-"+to);
    await a.scrollIntoViewIfNeeded();
    const center=({x,y,width,height})=>({x:x+width/2,y:y+height/2});
    await session.send("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:[center(await a.boundingBox())]});
    await session.send("Input.dispatchTouchEvent",{type:"touchMove",touchPoints:[center(await b.boundingBox())]});
    await session.send("Input.dispatchTouchEvent",{type:finish,touchPoints:[]});
   };
   const selected = () => page.locator('[data-piece][aria-pressed="true"]').count();
   await gesture(0,1,"touchEnd");
   assert.equal(await selected(),2,unit);
   await gesture(1,2,"touchCancel");
   assert.equal(await selected(),2,unit);
   console.log(unit+": two tiles selected by a touch stroke; cancel preserved selection");
   await context.close();
  }
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1});

