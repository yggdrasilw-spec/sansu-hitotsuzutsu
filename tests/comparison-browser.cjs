"use strict";

const assert=require("node:assert/strict");
const path=require("node:path");
const {pathToFileURL}=require("node:url");
const {chromium}=require(process.env.PLAYWRIGHT_MODULE || "playwright");
const {courses}=require("../comparison-data.js");
const registry=require("../db-links.js");
const url=pathToFileURL(path.resolve(process.argv[2]||path.join(__dirname,"../index.html"))).href;

async function run(){
 const browser=await chromium.launch({channel:"chrome"});
 try{
  const ctx=await browser.newContext({viewport:{width:320,height:844},hasTouch:true});
  await ctx.route("**/*",route=>route.request().url().startsWith("file:")&&route.request().method()==="GET"?route.continue():route.abort());
  const page=await ctx.newPage();page.setDefaultTimeout(15000);
  const cdp=await ctx.newCDPSession(page), errors=[];
  page.on("pageerror",e=>errors.push(e.message));
  const at=id=>page.locator("#ns-"+id);
  const go=hash=>page.goto(url+"#"+hash,{waitUntil:"domcontentloaded"});
  const press=id=>at(id).press("Enter");
  const fill=async value=>{await at("value").fill(value);await press("value");};
  const record=id=>page.evaluate(id=>JSON.parse(localStorage.getItem("sansu-hitotsuzutsu-"+id+"-v1")),id);
  const fits=()=>page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth);
  const screenshot=async name=>{
   if(process.env.QA_SCREENSHOTS)await page.screenshot({path:path.join(process.env.QA_SCREENSHOTS,name+".png"),fullPage:true});
  };
  async function sweep(count){
   const points=[];
   for(let i=0;i<count;i++){
    const item=at("mark-"+i);await item.scrollIntoViewIfNeeded();const r=await item.boundingBox();
    points.push({x:r.x+r.width/2,y:r.y+r.height/2});
   }
   await cdp.send("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:[points[0]]});
   for(const p of points.slice(1)) await cdp.send("Input.dispatchTouchEvent",{type:"touchMove",touchPoints:[p]});
   await cdp.send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});
  }

  await go("grade/3");
  assert.equal(await page.locator(".contents-grades a").count(),6);
  for(const id of Object.keys(courses)){
   const unit=page.locator('details[data-unit="'+id+'"]');
   await unit.locator("summary").tap();
   await unit.locator('a.contents-strong[href="#'+id+'/1"]').waitFor();
  }
  let questions=0,decisions=0;
  for(const [id,course] of Object.entries(courses)){
   await go(id);
   assert.equal(await page.locator('a[href^="#'+id+'/"]').count(),6);
   for(const [stageIndex,stage] of course.stages.entries()){
    const route=id+"/"+(stageIndex+1);
    await go(route);
    assert.equal(await page.locator("#stage-title").textContent(),stage.title);
    assert.equal(await page.locator(".lesson-db a").getAttribute("href"),registry.dbUrl(route,stage.topics[0]));
    for(const [j,row] of stage.rows.entries()){
     await page.setViewportSize({width:[320,390,1024][j%3],height:844});
     if(stage.solo){
      assert.equal(await page.locator("#ns-hint,[data-guide],.cp-tapes").count(),0);
      if(row.picture?.kind==="bars") await page.locator(".cp-chart").waitFor();
      if(row.picture?.kind==="table") await page.locator(".cp-table").waitFor();
     }
     for(const [phase,q] of row.steps.entries()){
      assert.ok(await fits(),route);
      assert.equal(await at("prompt").textContent(),q.prompt,route+"/"+j);
      if(q.type==="model"){
       const p=q.model;
       if(p.kind==="timesWalk"&&j===0){
        await sweep(p.target);
        assert.equal((await record(id))[stageIndex].marked,p.target);
        await screenshot("g314-tape");
       }else{
        if(p.kind==="classify"&&j===0){
         await at("mark-"+((p.items[0]+1)%p.names.length)).tap();
         assert.match(await at("status").textContent(),/名まえ/);
         await press("hint");await press("more");
         assert.equal(await page.locator(".cp-classification [data-guide]").count(),1);
         await press("hint");
         await screenshot("g315-classify");
        }
        for(let i=0;i<p.target;i++){
         const mark=p.kind==="classify"?p.items[i]:i;
         if(i%2===0)await at("mark-"+mark).tap();else await press("mark-"+mark);
         assert.equal((await record(id))[stageIndex].marked,i+1);
         if(j===0&&i===1){
          await page.reload({waitUntil:"domcontentloaded"});
          assert.equal((await record(id))[stageIndex].marked,i+1);
         }
        }
       }
       await press("model-check");
      }else if(q.type==="choice"){
       const k=q.labels.indexOf(q.answer);
       if(row.picture?.kind==="drawBars"&&j===0){
        await at("option-"+(k-1)).tap();
        const height=Number.parseFloat((await page.locator(".cp-bar-slot[data-edit-bar] .cp-bar").getAttribute("style")).split(":")[1]);
        assert.ok(Math.abs(height-(k-1)*100/row.picture.maxTicks)<1e-8);
        await press("choice-check");
        assert.match(await at("status").textContent(),/たしかめ/);
        await press("hint");await press("more");
        assert.equal(await page.locator(".written-help .cp-bar-slot").count(),3);
        await press("hint");
        await screenshot("g315-draw");
       }
       const largeScale=row.picture?.kind==="drawBars"&&row.picture.scale>=20;
       if(largeScale&&j%2===0) await press("option-"+k);
       else await at("option-"+k).tap();
       if(largeScale){
        assert.ok(await fits(),route);
        const height=await page.locator(".cp-bar-slot[data-edit-bar] .cp-bar").evaluate(el=>parseFloat(el.style.getPropertyValue("--height")));
        assert.ok(Math.abs(height-k*100/row.picture.maxTicks)<1e-8);
        assert.equal(await at("option-"+k).getAttribute("aria-pressed"),"true");
        if(stage.solo){
         await page.reload({waitUntil:"domcontentloaded"});
         assert.equal(await at("option-"+k).getAttribute("aria-pressed"),"true");
         assert.equal(await at("hint").count(),0);
        }
       }
       await press("choice-check");
      }else{
       if(stageIndex===0&&id==="times-comparison"&&j===0&&phase===1){
        await fill("9");
        assert.match(await at("status").textContent(),/もう一度/);
        await press("hint");await press("more");
        assert.equal(await page.locator(".written-help .cp-tapes").count(),1);
        await press("hint");
        await at("value").fill("");
        await press("keys");
        for(const digit of String(q.answer))await press("key-"+digit);
        await press("check");
       }else{
        const answer=String(q.answer), full=j===1?answer.replace(/[0-9]/g,x=>String.fromCharCode(x.charCodeAt(0)+0xfee0)):answer;
        await fill(full+(q.unit||""));
       }
      }
      decisions++;
     }
     await at("next").waitFor();
     if(row.picture?.kind==="drawBars") assert.equal(await page.locator(".cp-chart").count(),1);
     await press("next");
     questions++;
    }
    assert.match(await at("prompt").textContent(),/おしまい/);
    if(stage.solo)assert.ok((await page.locator(".ns-lesson").innerText()).includes(stage.rows.length+"問／"+stage.rows.length+"問"));
   }
  }
  assert.deepEqual(errors,[]);
  assert.equal(questions,46);
  assert.equal(decisions,Object.values(courses).flatMap(c=>c.stages.flatMap(s=>s.rows.flatMap(r=>r.steps))).length);
  console.log(questions+" questions, "+decisions+" judgments, touch tracing, category tally, chart height zero, keyboard and resume");
 }finally{await browser.close();}
}
run().catch(error=>{console.error(error);process.exitCode=1;});
