"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const {chromium} = require(process.env.PLAYWRIGHT_MODULE || "playwright");
const soroban = require("../soroban-data");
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
async function setRods(page,before,after,count,touch) {
  const start = soroban.board(before,count);
  const goal = soroban.board(after,count);
  for (let i = count-1; i>=0; i--) {
    if (Math.floor(start[i]/5)!==Math.floor(goal[i]/5)) {
      await press(page,"sb-bead-"+i+"-5",touch);
    }
    const from=start[i]%5, to=goal[i]%5;
    if (from!==to) await press(page,"sb-bead-"+i+"-"+(to<from?to+1:to),touch);
  }
}
async function setDivision(page,tens,ones,answer) {
  for (const [i,n] of [tens,ones,answer].entries()) {
    await page.locator("#sd-answer-"+i).fill(String(n));
  }
}
async function readStage(page,name,index) {
  return page.evaluate(([name,index])=>JSON.parse(localStorage.getItem("sansu-hitotsuzutsu-"+name+"-v1")).stages[index],[name,index]);
}

async function division(page) {
  await open(page,"split-division/1");
  await width(page,320);
  await press(page,"sd-check",true);
  assert.match(await page.locator("#sd-help").textContent(),/配っていない/);
  for(let i=0;i<4;i++) await press(page,"sd-group-"+i,true);
  await press(page,"sd-mode-ones",true);
  await press(page,"sd-group-0",true);
  await press(page,"sd-undo",true);
  await page.reload({waitUntil:"commit"});
  assert.match(await page.locator("#sd-mode-ones").textContent(),/残り 8/);
  for(let i=0;i<4;i++) {
    await press(page,"sd-group-"+i,true);
    await press(page,"sd-group-"+i,true);
  }
  await setDivision(page,1,2,12);
  await press(page,"sd-check",true);
  const result=(await readStage(page,"split-division",0)).results["48:4"];
  assert.equal(result.outcome,"practice");
  assert.equal(result.placements.length,12);
  assert.equal(result.issues[0],"unused");
  await open(page,"split-division/2");
  await setDivision(page,"２","０","２０");
  await press(page,"sd-check",true);
  assert.equal((await readStage(page,"split-division",1)).results["80:4"].outcome,"independent");
  await press(page,"sd-next",true);
  await setDivision(page,30,2,32);
  await press(page,"sd-check",true);
  assert.match(await page.locator("#sd-help").textContent(),/見|たしかめ/);
  await setDivision(page,3,2,32);
  await page.locator("#sd-answer-2").press("Enter");
  const retry=(await readStage(page,"split-division",1)).results["64:2"];
  assert.equal(retry.outcome,"retry");
  assert.deepEqual(retry.issues,["tens-value"]);
  await width(page,320);
}

async function abacus(page) {
  await open(page,"soroban-g3/2");
  assert.equal((await page.locator("#sb-bead-0-5").boundingBox()).height,44);
  await open(page,"soroban-g4/3");
  const heights=await page.locator(".sb-beam").evaluateAll(beams=>beams.map(el=>el.getBoundingClientRect().top));
  assert.equal(new Set(heights).size,1);
  await width(page,320);
  if (process.env.GAP_SCREENSHOT) await page.screenshot({path:process.env.GAP_SCREENSHOT,fullPage:true});
  await open(page,"soroban-g3/2");
  await press(page,"sb-hint",true);
  assert.match(await page.locator("#sb-help").textContent(),/5玉/);
  await press(page,"sb-bead-0-5",true);
  await press(page,"sb-undo",true);
  assert.equal(await page.locator("#sb-bead-0-5").getAttribute("aria-pressed"),"false");
  const q=soroban.units["soroban-g3"].steps[1].questions[0];
  await setRods(page,q.start,q.answer,q.width,true);
  await page.reload({waitUntil:"commit"});
  assert.equal(await page.locator("#sb-bead-0-5").getAttribute("aria-pressed"),"true");
  await press(page,"sb-check",true);
  const supported=(await readStage(page,"soroban-g3",1)).results[q.id];
  assert.equal(supported.hint,true);
  assert.equal(supported.outcome,"practice");
  assert.deepEqual(supported.actions.map(x=>x.bead).sort(),[3,5]);
  await open(page,"soroban-g3/3");
  const carry=soroban.units["soroban-g3"].steps[2].questions[0];
  await press(page,"sb-bead-0-5",true);
  await press(page,"sb-check",true);
  assert.match(await page.locator("#sb-help").textContent(),/左となり/);
  await press(page,"sb-undo",true);
  await setRods(page,carry.start,carry.answer,carry.width,true);
  await press(page,"sb-check",true);
  assert.deepEqual((await readStage(page,"soroban-g3",2)).results[carry.id].issues.map(x=>x.issue),["ten-exchange"]);
  await width(page,320);
}

async function fresh(page,id,stage,pixels) {
  await open(page,id+"/"+(stage+1));
  const key=soroban.units[id].steps[stage];
  for (const q of key.questions) {
    await width(page,pixels);
    assert.equal(await page.locator("#sb-hint").count(),0);
    await setRods(page,q.start,q.answer,q.width,false);
    await press(page,"sb-check",false);
    const result=(await readStage(page,id,stage)).results[q.id];
    assert.equal(result.outcome,"independent");
    assert.ok(result.actions.length>0);
    await press(page,"sb-next",false);
  }
  assert.match(await page.locator("#sb-exercise").textContent(),new RegExp("自力 "+key.questions.length+"問"));
}

async function links(page) {
  const newRows=steps.filter(([id])=>/^(split-division|soroban-g[34])\//.test(id));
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
  assert.equal(newRows.length,13);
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
    await division(touch);
    await abacus(touch);
    const keyboard=await create(1024,false);
    await fresh(keyboard,"soroban-g3",6,1024);
    await fresh(keyboard,"soroban-g4",3,1024);
    await links(keyboard);
    assert.deepEqual(errors,[]);
    console.log("13 trial round trips; 17 soroban independent items; division both types, mistakes, undo, restart/resume, 320px touch and 1024px keyboard.");
  } finally { await browser.close(); }
})().catch(error=>{console.error(error);process.exitCode=1;});
