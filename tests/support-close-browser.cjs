"use strict";
const assert=require("node:assert/strict");
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||"playwright");
const {pathToFileURL}=require("node:url");
const {resolve}=require("node:path");
const base=process.env.LESSON_URL||pathToFileURL(resolve(__dirname,"../index.html")).href;
const cases=[
  ...[1,2,3,4,5,6].map(i=>["soroban-g3/"+i,"#sb-hint","#sb-help"]),
  ...[1,2,3].map(i=>["soroban-g4/"+i,"#sb-hint","#sb-help"]),
  ...[1,2].map(i=>["comma-place/"+i,"#cp-hint","#cp-help"]),
  ...[1,2].map(i=>["paired-bars/"+i,"#paired-hint",".paired-help"]),
  ...[1,2].map(i=>["compare-conditions/"+i,"#conditions-hint",".conditions-help"]),
];
(async()=>{
  const b=await chromium.launch({channel:"chrome"});
  try{
    const p=await b.newPage({viewport:{width:320,height:800},hasTouch:true,isMobile:true});
    await p.route(/^https?:/,r=>base.startsWith("https:")&&new URL(base).origin===new URL(r.request().url()).origin?r.continue():r.abort());
    await p.goto(base);
    for(const [route,toggle,region] of cases) {
      await p.evaluate(route=>{location.hash=route;},route);
      await p.waitForFunction(route=>location.hash==="#"+route,route);
      const hint=p.locator(toggle);
      await hint.getByText(/^手がかり$/u).waitFor();
      await hint.tap();
      const visible=p.locator(region);
      assert.ok(await visible.textContent(),route);
      await p.reload();
      assert.match(await hint.textContent(),/とじる/u,route);
      await hint.press("Enter");
      assert.match(await hint.textContent(),/^手がかり$/u,route);
      assert.equal(await visible.count()?await visible.textContent():"","",route);
    }
    console.log(cases.length+" support controls: open, reload, keyboard close at 320px");
  } finally {await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
