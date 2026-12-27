"use strict";
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||"playwright");
const {stages}=require("../grade-three-operations.js");
const registry=require("../db-links.js");
const [trialBase,overlay,shots]=process.argv.slice(2);
const app=path.resolve(__dirname,"..");
const routes=registry.exerciseSteps.filter(([id])=>id.startsWith("grade-three-operations/"));
const appHome=new URL("./",registry.appUrl(routes[0][0],routes[0][2])).href;
const trialHome=new URL("./",registry.dbUrl(routes[0][0])).href;
const types={".js":"application/javascript",".mjs":"text/javascript",".html":"text/html",".css":"text/css",".json":"application/json"};

async function run(){
  assert.ok(trialBase&&overlay,"Pass published trial docs and candidate docs");
  const browser=await chromium.launch({channel:"chrome",args:["--single-process","--disable-gpu"]});
  try{
    const context=await browser.newContext({viewport:{width:320,height:840},hasTouch:true});
    const content=new Map();
    await context.route("**/*",route=>{
      const url=new URL(route.request().url());
      const base=[appHome,trialHome].find(prefix=>url.href.startsWith(prefix));
      if(!base||route.request().method()!=="GET")return route.abort();
      const name=url.pathname.slice(new URL(base).pathname.length)||"index.html";
      if(!/^[a-z0-9./_-]+$/i.test(name)||name.split("/").includes(".."))return route.abort();
      const candidate=path.join(overlay,name);
      const file=base===appHome?path.join(app,name):fs.existsSync(candidate)?candidate:path.join(trialBase,name);
      if(!content.has(file))content.set(file,fs.existsSync(file)&&fs.statSync(file).isFile()?fs.readFileSync(file):null);
      const payload=content.get(file);
      return payload?route.fulfill({body:payload,contentType:(types[path.extname(name)]||"application/octet-stream")+";charset=utf-8"}):route.abort();
    });
    const page=await context.newPage();
    const errors=[];
    page.on("pageerror",error=>errors.push(error.message));
    page.setDefaultTimeout(22000);
    async function go(route,title){
      await page.goto(appHome+"#"+route,{waitUntil:"commit"});
      try { await page.waitForFunction(value=>document.querySelector("#stage-title")?.textContent===value,title); } catch(error) { throw new Error(JSON.stringify({route,title,errors,text:(await page.locator("body").innerText()).slice(0,750)}),{cause:error}); }
    }
    const button=name=>page.locator("#g4next-"+name);
    async function solve(item){
      await page.evaluate(steps=>{
        for(const step of steps){
          if(step.options)document.querySelector("#g4next-option-"+step.answer).click();
          else{
            const field=document.querySelector(step.range?"#g4next-range":"#g4next-value");
            field.value=step.answer;
            field.dispatchEvent(new Event("input",{bubbles:true}));
          }
          document.querySelector("#g4next-check").click();
        }
      },item.steps);
      assert.ok(await button("next").isVisible());
    }
    for(const [i,[route,title,topic]] of routes.entries()){
      await go(route,title);
      if(i===3){
        const guide=stages[i].build(0);
        const slider=button("range");
        const before=await page.locator(".g3-ops-line").innerHTML();
        await slider.tap();
        await slider.press("Home");
        for(let j=0;j<guide.steps[0].answer/10;j++)await slider.press("ArrowRight");
        assert.notEqual(await page.locator(".g3-ops-line").innerHTML(),before);
      }
      await page.evaluate(()=>{for(let button;(button=document.querySelector("#g4next-trace"));)button.click();});
      await button("next").tap();
      const first=stages[i].build(1);
      const step=first.steps[0];
      if(step.options)await button("option-"+((step.answer+1)%step.options.length)).tap();
      else{
        await button("range").press("Home");
        await button("range").press("ArrowRight");
      }
      await button("check").tap();
      assert.ok(await page.locator(".carry-status").isVisible());
      await button("hint").tap();
      await button("more").tap();
      assert.ok(await page.locator(".g3-ops-note").isVisible());
      if(shots)await page.screenshot({path:path.join(shots,"g3-operations-"+(i+1)+".png"),fullPage:true});
      await button("more").tap();
      await button("more").tap();
      assert.match(await button("help").innerText(),/べつの 問題の 見本/);
      await button("hint").tap();
      await solve(first);
      await button("next").tap();
      await page.reload();
      await button("prompt").waitFor();
      assert.equal(await button("help").count(),0);
      await solve(stages[i].build(4));
      await button("next").tap();
      for(const seed of [2,3]){
        await solve(stages[i].build(seed));
        await button("next").tap();
      }
      const record=await page.evaluate(index=>JSON.parse(localStorage.getItem("sansu-hitotsuzutsu-grade-three-operations-v1"))[index].results,i);
      assert.deepEqual(record[0],{first:{kind:"supported",level:4,wrong:true},retry:{kind:"independent",level:0,wrong:false}});
      for(const row of record.slice(1))assert.deepEqual(row,{first:{kind:"independent",level:0,wrong:false}});
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),route);

      await page.goto(registry.dbUrl(route,topic),{waitUntil:"domcontentloaded"});
      await page.locator("#trial-search").fill(topic);
      const card=page.locator(".trial-topic").filter({has:page.locator('[data-trial-topic="'+topic+'"]')});
      await card.locator(".trial-resources summary").click();
      const link=card.locator('[data-resource-step="'+route+'"]');
      assert.equal(await link.getAttribute("href"),registry.appUrl(route,topic));
      await Promise.all([page.waitForURL(registry.appUrl(route,topic),{waitUntil:"commit"}),link.press("Enter")]);
      try { await page.waitForFunction(value=>document.querySelector("#stage-title")?.textContent===value,title); } catch(error) { throw new Error(JSON.stringify({route,title,errors,text:(await page.locator("body").innerText()).slice(0,750)}),{cause:error}); }
      await Promise.all([page.waitForURL(registry.dbUrl(route,topic),{waitUntil:"commit"}),page.locator(".lesson-db a").tap()]);
      await page.waitForFunction(id=>document.querySelector("#topic")?.value===id,topic);
      console.log(route+" "+topic+" guide, wrong answer, H1–H4, new retry, 3 practice records, and round trip");
    }
    await page.setViewportSize({width:390,height:840});
    await page.goto(appHome+"#grade/3",{waitUntil:"commit"});
    await page.locator('details[data-unit="grade-three-operations"]').waitFor();
    assert.deepEqual(errors,[]);
  }finally{await browser.close();}
}
run().catch(error=>{console.error(error);process.exitCode=1;});
