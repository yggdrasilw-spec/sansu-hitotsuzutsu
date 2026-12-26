"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const {chromium} = require(process.env.PLAYWRIGHT_MODULE || "playwright");
const scenarios = require("./arithmetic-notation-scenarios.cjs");
const {steps, appUrl, dbUrl} = require("../db-links");
const appHome = "https://yggdrasilw-spec.github.io/sansu-hitotsuzutsu/";
const trialHome = "https://yggdrasilw-spec.github.io/shogakusansu-trial/";
const roots = new Map([
  ["/sansu-hitotsuzutsu/",path.resolve(__dirname,"..")],
  ["/shogakusansu-trial/",path.resolve(process.env.GAP_TRIAL_DOCS || path.join(__dirname,"../../trial/docs"))],
]);
const types = {".html":"text/html",".js":"text/javascript",".mjs":"text/javascript",".css":"text/css",".json":"application/json"};
async function press(page,id,touch) {
  const element = page.locator("#"+id);
  if (touch) await element.tap();
  else await element.press("Enter");
}
async function open(page,route) {
  await page.goto(appHome+"#"+route,{waitUntil:"commit"});
  try { await page.locator("#stage-title").waitFor(); } catch (error) { console.error(await page.locator("body").innerText({timeout:4000})); throw error; }
}
async function width(page,pixels) {
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),pixels);
}
async function links(page) {
  const newRows=steps.filter(([id])=>["multiply/7","multiply/11","comma-place/1","comma-place/2","comma-place/3"].includes(id));
  for (const [id,title,topic] of newRows) {
    const inward=dbUrl(id,topic), outward=appUrl(id,topic);
    await page.goto(inward,{waitUntil:"commit"});
    await page.locator("#trial-search").fill(topic);
    const a=page.locator('a[href="'+outward+'"]').first();
    await a.evaluate(el=>{
      for (let section=el.closest("details");section;section=section.parentElement.closest("details")) section.open=true;
    });
    assert.match(await a.textContent(),new RegExp(title));
    await Promise.all([page.waitForURL(outward,{waitUntil:"commit"}),a.press("Enter")]);
    assert.equal(await page.locator("#stage-title").textContent(),title);
    const back=page.locator(".lesson-db a");
    assert.equal(await back.getAttribute("href"),inward);
    await Promise.all([page.waitForURL(inward,{waitUntil:"commit"}),back.press("Enter")]);
    await page.waitForFunction(id=>document.querySelector("#topic")?.value===id,topic);
  }
  assert.equal(newRows.length,5);
}

(async()=>{
  const browser=await chromium.launch({channel:"chrome"});
  const errors=[];
  const create=async(size,touch)=>{
    const ctx=await browser.newContext({viewport:{width:size,height:800},hasTouch:touch,isMobile:touch});
    await ctx.route("**/*", async route=>{
      const req=route.request(), url=new URL(req.url());
      if(url.hostname!=="yggdrasilw-spec.github.io" || req.method()!=="GET") return route.abort();
      const entry=[...roots].find(([base])=>url.pathname.startsWith(base));
      if(!entry) return route.abort();
      const [base,root]=entry;
      const name=decodeURIComponent(url.pathname.slice(base.length)) || "index.html";
      const target=path.resolve(root,name);
      if(!target.startsWith(root+path.sep)||!fs.existsSync(target)||!fs.statSync(target).isFile()) return route.abort();
      await route.fulfill({path:target,contentType:types[path.extname(target)]||undefined});
    });
    const page=await ctx.newPage();
    page.setDefaultTimeout(45000);
    page.on("pageerror",error=>{ errors.push(error.message); console.error("Browser error:", error.stack); });
    return page;
  };
  try {
    const touch=await create(320,true);
    const keyboard=await create(1024,false);
    await scenarios(touch,keyboard,{press,open,width});
    await links(keyboard);
    assert.deepEqual(errors,[]);
    console.log("5 trial and lesson round trips; Chrome touch 320px and keyboard 1024px.");
  } finally { await browser.close(); }
})().catch(error=>{console.error(error);process.exitCode=1;});
