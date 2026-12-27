"use strict";

const assert=require("node:assert/strict");
const path=require("node:path");
const {pathToFileURL}=require("node:url");
const {chromium}=require(process.env.PLAYWRIGHT_MODULE || "playwright");
const {courses}=require("../decimal-fraction-data.js");
const {showTenths}=require("../review-decimal-data.js");
const registry=require("../db-links.js");
const url=pathToFileURL(path.resolve(process.argv[2]||path.join(__dirname,"../index.html"))).href;

async function run(){
 const browser=await chromium.launch({channel:"chrome"});
 try{
  const ctx=await browser.newContext({viewport:{width:320,height:844},hasTouch:true});
  await ctx.route("**/*",r=>r.request().url().startsWith("file:")&&r.request().method()==="GET"?r.continue():r.abort());
  const page=await ctx.newPage();page.setDefaultTimeout(15000);
  const cdp=await ctx.newCDPSession(page),errors=[];
  page.on("pageerror",e=>errors.push(e.message));
  const at=id=>page.locator("#ns-"+id);
  const go=hash=>page.goto(url+"#"+hash,{waitUntil:"domcontentloaded"});
  const press=id=>at(id).press("Enter");
  const fill=async value=>{await at("value").fill(value);await press("value");};
  const record=id=>page.evaluate(id=>JSON.parse(localStorage.getItem("sansu-hitotsuzutsu-"+id+"-v1")),id);
  const fits=()=>page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth);
  async function shot(name){
   if(process.env.QA_SCREENSHOTS)await page.screenshot({path:path.join(process.env.QA_SCREENSHOTS,name+".png"),fullPage:true});
  }
  async function sweep(count){
   const points=[];
   for(let i=0;i<count;i++){
    const cell=at("mark-"+i);await cell.scrollIntoViewIfNeeded();const r=await cell.boundingBox();
    points.push({x:r.x+r.width/2,y:r.y+r.height/2});
   }
   await cdp.send("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:[points[0]]});
   for(const t of points.slice(1))await cdp.send("Input.dispatchTouchEvent",{type:"touchMove",touchPoints:[t]});
   await cdp.send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});
  }

  await go("grade/3");
  assert.equal(await page.locator(".contents-grades a").count(),6);
  for(const id of Object.keys(courses)){
   const unit=page.locator('details[data-unit="'+id+'"]');
   await unit.locator("summary").tap();await unit.locator('a.contents-nav-row[href="#'+id+'/1"]').waitFor();
  }
  let questions=0,judgments=0;
  for(const [id,course] of Object.entries(courses)){
   await go(id);
   assert.equal(await page.locator('a[href^="#'+id+'/"]').count(),course.stages.length);
   for(const [i,stage] of course.stages.entries()){
    const route=id+"/"+(i+1);
    await go(route);
    assert.equal(await page.locator("#stage-title").textContent(),stage.title);
    assert.equal(await page.locator(".lesson-db a").getAttribute("href"),registry.dbUrl(route,stage.topics[0]));
    for(const [j,row] of stage.rows.entries()){
     await page.setViewportSize({width:[320,390,1024][j%3],height:844});
     if(stage.solo){
      assert.equal(await page.locator("#ns-hint,[data-guide],.df-tokens").count(),0);
      if(row.picture?.kind==="fractionAxis") await page.locator(".ns-axis").waitFor();
     }
     for(const q of row.steps){
      assert.ok(await fits(),route);
      assert.equal(await at("prompt").textContent(),q.prompt,route+"/"+j);
      if(q.type==="model"){
       const p=q.model;
       if(p.kind==="fractionWalk"&&j===0){
        await sweep(p.target);
        assert.equal((await record(id))[i].marked,p.target);
        await shot("g319-axis");
       }else{
        if(p.kind==="fractionCut"&&j===0){
         await at("mark-0").tap();
         assert.match(await at("status").textContent(),/同じ はば/);
         await press("hint");await press("more");
         assert.equal(await page.locator(".df-cut-scale [data-guide]").count(),1);
         await press("hint");
        }
        for(let n=0;n<p.target;n++){
         const marker=p.kind==="fractionCut"?2*(n+1)-1:
           p.kind==="fractionPlus"?p.a+n:p.kind==="fractionMinus"?p.a-1-n:n;
         if(n%2===0)await at("mark-"+marker).tap();else await press("mark-"+marker);
         assert.equal((await record(id))[i].marked,n+1);
         if(j===0&&n===1&&p.kind==="decimalTrade"){
          await page.reload({waitUntil:"domcontentloaded"});
          assert.equal((await record(id))[i].marked,2);
         }
        }
        if(p.kind==="fractionCut"&&j===0){
         assert.equal(await page.locator("[data-cut]").count(),p.target);
         await shot("g319-partition");
        }
       }
       await press("model-check");
       if(p.kind==="decimalTrade"&&j===0){
        await page.locator(".df-trade").waitFor();
        assert.equal(await page.locator(".df-tokens .ns-marker").count(),p.count-10);
        await shot("g318-exchange");
       }
      }else if(q.type==="choice"){
       await at("option-"+q.labels.indexOf(q.answer)).tap();
       await press("choice-check");
      }else{
       const text=q.format==="tenths"?showTenths(q.answer):String(q.answer);
       if(i===1&&j===0&&q.format==="fraction"){
        await fill("1/0");
        assert.match(await at("status").textContent(),/分母を/);
        await at("value").fill("");await press("keys");
        for(const c of text)await press(c==="/"?"fraction":"key-"+c);
        assert.equal(await at("value").inputValue(),text);
        await press("check");
       }else{
        if(stage.solo&&j===0&&q.format==="tenths"){
         await fill("99.9");
         assert.match(await at("status").textContent(),/もう一度/);
        }
        const value=j===1?text.replace(/[0-9./]/g,x=>String.fromCharCode(x.charCodeAt(0)+0xfee0)):text;
        await fill(value+(q.unit||""));
       }
      }
      judgments++;
     }
     await at("next").waitFor();await press("next");questions++;
    }
    assert.match(await at("prompt").textContent(),/おしまい/);
    if(stage.solo){
     await page.locator(".df-solo-log summary").tap();
     const items=page.locator(".df-solo-log li");
     assert.equal(await items.count(),stage.rows.length);
     const retried=id==="decimal-add-sub";
     assert.match(await items.first().textContent(),retried?/やり直して できた/:/自分で できた/);
     await page.reload({waitUntil:"domcontentloaded"});await page.locator(".df-solo-log summary").tap();
     assert.equal(await items.count(),stage.rows.length);
    }
   }
  }
  assert.deepEqual(errors,[]);assert.equal(questions,50);
  assert.equal(judgments,Object.values(courses).flatMap(c=>c.stages.flatMap(s=>s.rows.flatMap(r=>r.steps))).length);
  console.log(questions+" questions, "+judgments+" judgments, exchange, cut, touch, notation, individual independent records and resume");
 }finally{await browser.close();}
}
run().catch(error=>{console.error(error);process.exitCode=1;});
