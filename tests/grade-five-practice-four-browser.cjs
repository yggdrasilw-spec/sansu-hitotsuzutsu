"use strict";

const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||"playwright");
const registry=require("../db-links.js");
const guide=require("../grade-five-practice-four-data.js");
const app=path.resolve(__dirname,"..");
const trial=path.resolve(process.argv[2]||path.join(app,"../trial/docs"));
const overlay=process.env.G5_TRIAL_OVERLAY;
const routes=["decimal-multiplication/9","decimal-multiplication/10","number-representations/8","fraction-add-subtract/8","simple-proportion/8","simple-proportion/9","unit-speed/10"];
const sample=guide.stages[0].topics[0];
const trialBase=new URL("./",registry.dbUrl(routes[0],sample)).href;
const appBase=new URL("./",registry.appUrl(routes[0],sample)).href;
const mime={".html":"text/html; charset=utf-8",".js":"text/javascript; charset=utf-8",".mjs":"text/javascript; charset=utf-8",
  ".json":"application/json",".css":"text/css; charset=utf-8",".png":"image/png",".svg":"image/svg+xml"};

async function run(){
  const browser=await chromium.launch({channel:"chrome",headless:true});
  try {
    const context=await browser.newContext({viewport:{width:320,height:844},hasTouch:true});
    await context.route("**/*",route=>{
      const url=route.request().url();
      if(url.includes("/edu-feedback/v1/feedback.mjs"))return route.fulfill({contentType:"text/javascript",body:""});
      const pair=[[appBase,app],[trialBase,trial]].find(([base])=>url.startsWith(base));
      if(!pair)return route.abort();
      const [base,folder]=pair;
      const name=new URL(url).pathname.slice(new URL(base).pathname.length)||"index.html";
      const override=base===trialBase && overlay ? path.join(overlay,name) : "";
      if(name.split("/").includes(".."))return route.abort();
      const file=override && fs.existsSync(override) ? override : path.join(folder,name);
      if (!fs.existsSync(file)) return route.abort();
      return route.fulfill({path:file,contentType:mime[path.extname(name)]});
    });
    let page;
    const errors=[];
    async function fit(){
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    }
    async function choose(label,key){
      const option=page.locator('[data-choice]').filter({hasText:label});
      assert.equal(await option.count(),1,label);
      if(key)await option.press("Enter");
      else await option.tap();
    }
    async function operate(item,key){
      const m=item.model;
      const ops={
        "decimal-swap":[1],"decimal-group":[1],
        "fraction-meanings":[0,1,2],
        "diffden-order":[m.common],
        "quantity-expression":[m.each,m.count],
        "read-expression":[m.asked],
        "match-measures":[m.count*m.factor]
      }[item.kind];
      for(const op of ops){
        const control=page.locator('[data-geometry="'+op+'"]');
        if(key)await control.press("Enter");
        else await control.tap();
      }
    }
    for(const [i,stage] of guide.stages.entries()){
      const route=routes[i],topic=stage.topics[0],key=i%2===1;
      if(process.env.G5_BROWSER_STAGE && process.env.G5_BROWSER_STAGE!==route) continue;
      page=await context.newPage();
      page.setDefaultTimeout(30000);
      page.on("pageerror",error=>errors.push(error.message));
      await page.setViewportSize({width:key?390:320,height:844});
      const back=registry.dbUrl(route,topic);
      await page.goto(back);
      await page.locator("#trial-search").fill(topic);
      const card=page.locator(".trial-topic").filter({has:page.locator('[data-trial-topic="'+topic+'"]')});
      await card.locator(".trial-resources summary").click();
      const link=card.locator('[data-resource-step="'+route+'"]');
      assert.equal(await link.getAttribute("href"),registry.appUrl(route,topic));
      await Promise.all([
        page.waitForURL(registry.appUrl(route,topic),{waitUntil:"commit"}),
        link.click()
      ]);
      assert.equal(await page.locator("#stage-title").textContent(),stage.title);
      await fit();
      assert.equal(await page.locator("[data-choice]").count(),0);
      await operate(stage.rows[0],key);
      await choose(stage.rows[0].answer,key);
      await page.locator("#g5-next").tap();
      await page.locator("#g5-hint").press("Enter");
      await page.locator("#g5-help").waitFor();
      const original=await page.locator("#g5-story").textContent();
      await choose(stage.rows[1].choices.find(x=>x!==stage.rows[1].answer),key);
      await choose(stage.rows[1].answer,key);
      await page.locator("#g5-next").tap();
      await page.locator("#g5-practice").tap();
      const supported=await page.locator("#g5-story").textContent();
      assert.notEqual(supported,original);
      await operate(guide.variant(stage,1,"practice"),key);
      await choose(guide.variant(stage,1,"practice").answer,key);
      await page.locator("#g5-next").tap();
      const retry=await page.locator("#g5-story").textContent();
      assert.equal(retry,guide.variant(stage,1,"retry").story);
      assert.notEqual(retry,original);
      assert.notEqual(retry,supported);
      assert.equal(await page.locator("#g5-hint,.g5-practice-model").count(),0);
      await fit();
      await choose(guide.variant(stage,1,"retry").answer,key);
      await page.locator("#g5-next").tap();
      const stored=await page.evaluate(unit=>JSON.parse(localStorage.getItem("sansu-hitotsuzutsu-"+unit+"-v1")),stage.course);
      assert.equal(stored[Number(route.split("/")[1])-1].results[1].retry,"independent");
      await page.locator(".lesson-db a").tap();
      await page.waitForURL(back,{waitUntil:"domcontentloaded"});
      await page.waitForFunction(t=>document.querySelector("#topic")?.value===t,topic);
      console.log(route,topic,key?"390px keyboard":"320px touch","guided → supported → unseen independent → trial");
      await page.close();
    }
    assert.deepEqual(errors,[]);
  } finally {
    await browser.close();
  }
}
run().catch(error=>{console.error(error);process.exitCode=1;});
