"use strict";
const assert=require("node:assert/strict");
const {resolve}=require("node:path");
const {pathToFileURL}=require("node:url");
const {chromium}=require(process.env.PLAYWRIGHT_MODULE || "playwright");
const BoxData=require("../box-data.js");
const {questions}=require("../rectangle-grid.js");
const root=process.env.LESSON_URL || pathToFileURL(resolve(__dirname,"../index.html")).href;
(async()=>{
 const browser=await chromium.launch({channel:"chrome"});
 try {
  for(const width of [320,1024]){
   const touch=width===320;
   const context=await browser.newContext({viewport:{width,height:840},hasTouch:touch,isMobile:touch});
   if(!root.startsWith("https:"))await context.route(/^https?:/,r=>r.abort());
   const page=await context.newPage();
   const go=route=>page.goto(root+"#"+route,{waitUntil:"domcontentloaded"});
   const act=selector=>touch ? page.locator(selector).tap() : page.locator(selector).press("Enter");
   const button=id=>act("#"+id);
   const fits=()=>page.evaluate(()=>document.documentElement.scrollWidth===innerWidth);
   const demos=[
    ["rectangle/1","rect",/ここは 直角/],["rectangle/2","rect",/しるし/],["rectangle/3","rect",/長さは おなじ/],
    ["rectangle/4","rect",/14cm/],["box/1","box",/べつ/],["box/2","box",/2かい 数えない/],["box/3","box",/ちょう点/],
    ["box/4","box",/ふちを ひとつも/],["box/5","box",/上、✓は 下/],
   ];
   for(const [route,prefix,expected] of demos){
    await go(route);
    await button(prefix+"-preview");
    assert.match(await page.locator("#"+prefix+"-prompt").innerText(),expected);
    assert.ok(await fits(),route);
    if(route==="box/5" || route==="rectangle/1")await page.reload({waitUntil:"domcontentloaded"});
    await button(prefix+"-begin");
    await page.locator("#"+prefix+"-check").waitFor();
    assert.equal(await page.locator("#"+prefix+"-begin").count(),0);
   }
   for(const stage of [7,8]){
    await go("box/"+stage);
    for (const q of BoxData.stages[stage-1].rows) {
     const used=new Set(q.seed===null ? [] : [q.seed]);
     for(const [slot,[x,y]] of q.dimensions.entries()){
      if(slot===2&&q.seed!==null)continue;
      const card=q.panels.findIndex(([a,b],index)=>!used.has(index)&&((a===x&&b===y)||(a===y&&b===x)));
      assert.ok(card>=0);
      await button("box-build-panel-"+card);
      await button("box-build-slot-"+slot);
      if(q.panels[card][0]!==x)await button("box-build-rotate");
      await button("box-build-put");
      assert.equal(await page.locator("#box-build-slot-"+slot).isDisabled(),true);
      used.add(card);
     }
     assert.equal(used.size,6);
     await button("box-build-open");
     for(const face of q.remove)await button("box-build-remove-"+face);
     assert.match(await page.locator(".box-lesson").innerText(),/のこった 面 4まい/);
     await button("box-check");
     await button("box-next");
    }
    assert.match(await page.locator("#box-prompt").innerText(),/おしまい/);
   }
   await go("rectangle/6");
   for(const [i,q] of questions.entries()){
    const start=q.start;
    const points=q.goal|| (i===2 ? [[4,2],[4,4],[0,4],[0,2]] : [[4,2],[4,4],[2,4],[2,2]]);
    if(i>1)assert.equal(await page.locator("#rect-grid-hint").count(),0);
    for(const [x,y] of [start,...points]){
     await button("rect-grid-point-"+x+"-"+y);
     await button("rect-grid-place");
    }
    await button("rect-grid-check"); await button("rect-grid-next");
   }
   assert.match(await page.locator(".rect-lesson").innerText(),/はじめの 形で できた 問題 2問/);
   console.log(width+"px: 9 geometry previews; 3 build/open boxes; 4 grid tasks, two independent");
   await context.close();
  }
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1});
