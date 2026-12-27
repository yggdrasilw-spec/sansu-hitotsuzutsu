"use strict";
const assert=require("node:assert/strict");
const path=require("node:path");
const {pathToFileURL}=require("node:url");
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||"playwright");

(async()=>{
  const browser=await chromium.launch({channel:"chrome"});
  try{
    for(const touch of [true,false]){
      const width=touch?320:390;
      const context=await browser.newContext({viewport:{width,height:740},hasTouch:touch,isMobile:touch});
      try{
        const page=await context.newPage();
        const errors=[];
        page.on("pageerror",error=>errors.push(error.message));
        const root=pathToFileURL(path.resolve(__dirname,"../index.html"));
        root.searchParams.set("topic","tb-x1-read-expression");
        root.hash="equation-scene/1";
        await page.goto(root.href);
        const act=async id=>{
          const action=page.locator('[data-action="'+id+'"]');
          if(touch)await action.tap();else await action.press("Enter");
        };
        const saved=()=>page.evaluate(()=>JSON.parse(localStorage.getItem("sansu-hitotsuzutsu-foundation-operations-v1"))["equation-scene"]);
        const enact=async()=>{for(let i=0;i<3;i++)await act("act-scene");};
        assert.equal(new URL(await page.locator(".lesson-db a").getAttribute("href")).searchParams.get("topic"),"tb-x1-read-expression");
        await act("hint");
        await enact();
        await act("check");
        await act("next");
        assert.equal(await page.locator('[data-action="hint"]').count(),0);
        await act("scene-0");
        await enact();
        await act("check");
        assert.equal((await saved()).results.length,1);
        await act("scene-2");
        await act("act-scene");
        await page.reload();
        assert.equal((await saved()).draft.sceneStep,1);
        for(let i=0;i<2;i++)await act("act-scene");
        await act("check");
        await act("next");
        await act("scene-1");
        await enact();
        await act("check");
        await act("next");
        assert.deepEqual((await saved()).results.map(r=>r.observation),["practice","retry","first-independent"]);
        assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
        assert.deepEqual(errors,[]);
        console.log(width+"px "+(touch?"touch":"keyboard")+": guided story, same-result distractor, retry, fresh subtraction, saved action, return");
      } finally {await context.close();}
    }
  } finally {await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
