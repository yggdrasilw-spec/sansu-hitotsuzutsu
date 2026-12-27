"use strict";

const assert=require("node:assert/strict");
const path=require("node:path");
const {pathToFileURL}=require("node:url");
const {chromium}=require(process.env.PLAYWRIGHT_MODULE || "playwright");
const {courses,showTenths}=require("../review-decimal-data.js");
const registry=require("../db-links.js");
const url=pathToFileURL(path.resolve(process.argv[2]||path.join(__dirname,"../index.html"))).href;

async function run(){
 const browser=await chromium.launch({channel:"chrome"});
 try {
  const ctx=await browser.newContext({viewport:{width:320,height:844},hasTouch:true});
  await ctx.route("**/*",r=>r.request().url().startsWith("file:")&&r.request().method()==="GET"?r.continue():r.abort());
  await ctx.addInitScript(()=>{
   window.readings=[];
   Object.defineProperty(window,"speechSynthesis",{value:{
    getVoices:()=>[{lang:"ja-JP",localService:true}],
    speak(u){readings.push(u.text);u.onend?.();},cancel(){},
   }});
   window.SpeechSynthesisUtterance=class{constructor(text){this.text=text;}};
  });
  const page=await ctx.newPage();page.setDefaultTimeout(15000);
  const cdp=await ctx.newCDPSession(page), errors=[];
  page.on("pageerror",e=>errors.push(e.message));
  const at=id=>page.locator("#ns-"+id);
  const go=hash=>page.goto(url+"#"+hash,{waitUntil:"domcontentloaded"});
  const press=id=>at(id).press("Enter");
  const fill=async value=>{await at("value").fill(value);await press("value");};
  const record=id=>page.evaluate(id=>JSON.parse(localStorage.getItem("sansu-hitotsuzutsu-"+id+"-v1")),id);
  const shot=async name=>{
   if(process.env.QA_SCREENSHOTS)await page.screenshot({path:path.join(process.env.QA_SCREENSHOTS,name+".png"),fullPage:true});
  };
  async function sweep(count){
   const points=[];
   for(let i=0;i<count;i++){
    const item=at("mark-"+i);await item.scrollIntoViewIfNeeded();const r=await item.boundingBox();
    points.push({x:r.x+r.width/2,y:r.y+r.height/2});
   }
   await cdp.send("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:[points[0]]});
   for(const p of points.slice(1))await cdp.send("Input.dispatchTouchEvent",{type:"touchMove",touchPoints:[p]});
   await cdp.send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});
  }
  await go("grade/3");
  assert.equal(await page.locator(".contents-grades a").count(),6);
  for(const id of Object.keys(courses)){
   const unit=page.locator('details[data-unit="'+id+'"]');
   await unit.locator("summary").tap();await unit.locator('a[href="#'+id+'/1"]').waitFor();
  }
  await go("decimal-meaning/2");
  await page.locator("#read-aloud").tap();
  await page.waitForFunction(()=>readings.some(v=>v.includes("何こ分")&&v.includes("あります")));
  let questions=0,decisions=0;
  for(const [id,course] of Object.entries(courses)){
   await go(id);
   assert.equal(await page.locator('a[href^="#'+id+'/"]').count(),course.stages.length);
   for(const [stageIndex,stage] of course.stages.entries()){
    const route=id+"/"+(stageIndex+1);
    await go(route);
    assert.equal(await page.locator("#stage-title").textContent(),stage.title);
    assert.equal(await page.locator(".lesson-db a").getAttribute("href"),registry.dbUrl(route,stage.topics[0]));
    for(const [j,row] of stage.rows.entries()){
     await page.setViewportSize({width:[320,390,1024][j%3],height:844});
     if(stage.solo){
      assert.equal(await page.locator("#ns-hint,[data-guide],.rd-tenths,.rd-clock-labels").count(),0);
      if(row.picture?.kind==="decimalLine") await page.locator(".ns-axis").waitFor();
     }
     for(const q of row.steps){
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),route);
      assert.equal(await at("prompt").textContent(),q.prompt,route+"/"+j);
      if(q.type==="model"){
       const p=q.model;
       if(p.kind==="decimalWalk"&&j===0){
        assert.deepEqual(await page.locator(".ns-endpoints span").allTextContents(),[showTenths(p.from),showTenths(p.to)]);
        await sweep(p.target);
        assert.equal((await record(id))[stageIndex].marked,p.target);
        await shot("g317-axis");
       }else{
        for(let i=0;i<p.target;i++){
         if(i%2===0)await at("mark-"+i).tap();else await press("mark-"+i);
         assert.equal((await record(id))[stageIndex].marked,i+1);
         if(p.kind==="decimalStrip"&&j===1&&i===1){
          await page.reload({waitUntil:"domcontentloaded"});
          assert.equal((await record(id))[stageIndex].marked,2);
          await shot("g317-strip");
         }
        }
        if(p.kind==="clockHops"&&j===0) await shot("g316-clock");
       }
       await press("model-check");
      }else if(q.type==="choice"){
       await at("option-"+q.labels.indexOf(q.answer)).tap();await press("choice-check");
      }else {
       if(id==="review-three"&&stage.solo&&j===1){
        await fill(String(q.answer+60));
        assert.match(await at("status").textContent(),/もう一度/);
        assert.equal(await at("hint").count(),0);
       }
       const text=q.format==="tenths"?showTenths(q.answer):String(q.answer);
       if(q.format==="tenths"&&stageIndex===0&&j===0){
        await fill("0.04");
        assert.match(await at("status").textContent(),/小数点/);
        await press("hint");await press("more");
        assert.ok(await page.locator(".written-help .rd-tenths").count()>0);
        await press("hint");await at("value").fill("");
        await press("keys");
        for(const c of text)await press(c==="."?"decimal":"key-"+c);
        assert.equal(await at("value").inputValue(),text);
        await press("check");
       }else {
        const value=j===1?text.replace(/[0-9.]/g,x=>String.fromCharCode(x.charCodeAt(0)+0xfee0)):text;
        await fill(value+(q.unit||""));
       }
      }
      decisions++;
     }
     await at("next").waitFor();await press("next");questions++;
    }
    assert.match(await at("prompt").textContent(),/おしまい/);
    if(stage.solo&&id==="review-three"){
     assert.match(await page.locator(".ns-lesson").innerText(),/7問／8問/);
     assert.deepEqual(await page.locator(".rd-review-links a").evaluateAll(nodes=>nodes.map(el=>el.getAttribute("href"))),["#time-calc/3"]);
     await page.locator(".rd-review-links a").tap();
     await page.waitForURL(/#time-calc\/3$/);
    }
    if(stage.solo&&id==="decimal-meaning")assert.ok((await page.locator(".ns-lesson").innerText()).includes(stage.rows.length+"問／"+stage.rows.length+"問"));
   }
  }
  assert.deepEqual(errors,[]);
  assert.equal(questions,45);
  assert.equal(decisions,Object.values(courses).flatMap(c=>c.stages.flatMap(s=>s.rows.flatMap(r=>r.steps))).length);
  console.log(questions+" questions, "+decisions+" judgments, focused review return, decimal keypad, touch and resume");
 }finally{await browser.close();}
}
run().catch(error=>{console.error(error);process.exitCode=1;});
