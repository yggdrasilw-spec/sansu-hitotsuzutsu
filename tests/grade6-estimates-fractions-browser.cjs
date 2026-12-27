
"use strict";
const assert = require("node:assert/strict");
const {chromium} = require(process.env.QA_PLAYWRIGHT || "playwright");
const fs = require("node:fs");
const {resolve,join} = require("node:path");
const d = require("../grade6-estimates-fractions-data.js");

const {steps}=require("../db-links.js");
const origin="https://yggdrasilw-spec.github.io";
const lessons=origin+"/sansu-hitotsuzutsu/";
const trial=origin+"/shogakusansu-trial/";
const lessonRoot=resolve(__dirname,"..");
const preview=process.argv[2];
const trialRoot=process.env.QA_TRIAL;
const capture=process.env.QA_CAPTURE;
const errors=[];

async function newPage(browser,width,touch) {
  const context=await browser.newContext({viewport:{width,height:900},isMobile:touch,hasTouch:touch});
  await context.route("**/*",route=>{
    const url=new URL(route.request().url());
    if (url.origin!==origin) return route.abort();
    const [segment,...rest]=url.pathname.slice(1).split("/");
    const name=rest.join("/")||"index.html";
    if (segment==="sansu-hitotsuzutsu" && preview && route.request().isNavigationRequest()) return route.fulfill({path:preview});
    const roots=segment==="sansu-hitotsuzutsu"?[lessonRoot]:segment==="shogakusansu-trial"?[trialRoot,process.env.QA_TRIAL_BASE]:[];
    const file=roots.filter(Boolean).map(dir=>join(dir,name)).find(file=>fs.existsSync(file));
    return file ? route.fulfill({path:file,contentType:name.endsWith(".mjs")?"text/javascript":undefined}) :
      route.fulfill({status:404,body:"unused QA fixture"});
  });
  const page=await context.newPage();
  page.on("pageerror",error=>errors.push(page.url()+": "+error.message));
  return {context,page};
}
async function roundTrips(page) {
  let checked=0;
  for (const [route,title,...topics] of steps.filter(([route])=>/^(approximate-measures|fraction-multiples)\//.test(route))) {
    for (const topic of topics) {
      const url=trial+"?topic="+topic;
      await page.goto(url);
      await page.locator("#trial-search").fill(topic);
      const card=page.locator(".trial-topic").filter({has:page.locator('[data-trial-topic="'+topic+'"]')});
      await card.locator("summary").click();
      await card.locator('[data-resource-step="'+route+'"]').click();
      assert.equal(page.url(),lessons+"?topic="+topic+"#"+route);
      assert.equal(await page.locator("#stage-title").innerText(),title);
      await page.locator(".lesson-db a").click();
      assert.equal(page.url(),url);
      checked++;
    }
  }
  return checked;
}


async function select(page,key,q,touch) {
  const submit=page.locator("#g6-check");
  const click=id=>page.locator("#g6-"+id)[touch?"tap":"click"]();
  const answer=d.targets[key](q);
  if (d.board.includes(key)) {
    const initial=key==="splitBase"?1:0;
    for(let n=initial;n<answer;n++) {
      if (touch) await click("plus");
      else await page.locator("#g6-plus").press("Space");
    }
    assert.match(await page.locator(".ef-count").innerText(),new RegExp("^"+answer+" "));
  } else if (d.numeric.includes(key)) {
    const input=key==="timesValue"?q.num+"/"+q.den:key==="reverseTimes"?q.den+"/"+q.num:String(answer);
    await page.locator("#g6-value").fill(input);
  } else await click("pick-"+answer);
  await submit[touch?"tap":"click"]();
  const feedback=page.locator("#g6-help");
  if(await feedback.count()) assert.equal(await feedback.textContent(),"ここまで合っています。",key);
}

async function representative(page,base) {
  await page.goto(base+"#approximate-measures/2");
  await page.locator("#g6-restart").click();
  await page.locator("#g6-pick-outer").click();
  await page.locator("#g6-check").click();
  await page.locator("#g6-hint").click();
  await page.locator("#g6-more").click();
  assert.equal(await page.locator(".ef-hint").count(),1);
  await page.locator("#g6-close").click();
  await page.locator("#g6-pick-inner").click();
  await page.reload();
  assert.equal(await page.locator('rect.ef-inner').count(),1);
  await page.locator("#g6-check").click();
  await page.locator("#g6-pick-outer").click();
  await page.locator("#g6-check").click();
  await page.locator("#g6-value").fill("８ cm");
  await page.locator("#g6-check").click();
  await page.locator("#g6-value").fill("8cm");
  await page.locator("#g6-check").click();
  await page.locator("#g6-next").click();
  assert.equal(await page.evaluate(()=>JSON.parse(LessonRuns.storage.getItem("sansu-hitotsuzutsu-approximate-measures-v1"))[1].results[0].type),"supported");

  await page.goto(base+"#approximate-measures/4");
  await page.locator("#g6-restart").click();
  await page.locator("#g6-value").fill("1");
  await page.locator("#g6-check").click();
  assert.match(await page.locator("#g6-help").innerText(),/下回/);
  await page.locator("#g6-value").fill("１００ ｃｍ²");
  await page.locator("#g6-check").click();
  await page.locator("#g6-pick-bounds").click();
  await page.locator("#g6-check").click();
  await page.locator("#g6-next").click();
  assert.equal(await page.evaluate(()=>JSON.parse(LessonRuns.storage.getItem("sansu-hitotsuzutsu-approximate-measures-v1"))[3].results[0].type),"retry");

  await page.goto(base+"#fraction-multiples/3");
  await page.locator("#g6-restart").click();
  const amount=page.locator(".ef-count");
  await page.locator("#g6-plus").press("Space");
  assert.match(await amount.innerText(),/^2 等分/);
  await page.reload();
  assert.match(await amount.innerText(),/^2 等分/);
  await page.locator("#g6-plus").press("Space");
  await page.locator("#g6-check").click();
  await page.locator("#g6-plus").press("Space");
  assert.equal(await page.locator(".ef-piece").count(),1);
  await page.locator("#g6-minus").press("Space");
  assert.equal(await page.locator(".ef-piece").count(),0);
}

(async()=>{
  const browser=await chromium.launch({executablePath:process.env.QA_CHROME,channel:process.env.QA_CHROME?undefined:"chrome"});
  try {
    const width=+(process.env.QA_WIDTH||390), touch=width<500;
    const {page}=await newPage(browser,width,touch);
    const base=preview?lessons+"estimates-fractions-preview.html":lessons;
    page.setDefaultTimeout(30000);
    page.setDefaultNavigationTimeout(90000);
    await page.goto(base+"#grade/6");
    for (const unit of Object.values(d.units)) assert.equal(await page.getByText(unit.title,{exact:true}).count(),1);
    let items=0, phases=0;
    for (const [id,unit] of Object.entries(d.units)) for(const [index,stage] of unit.stages.entries()) {
      await page.goto(base+"#"+id+"/"+(index+1));
      assert.equal(await page.locator("#stage-title").innerText(),stage.title);
      assert.equal(await page.locator("#g6-hint").count(),stage.solo?0:1);
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
      for (const [i,q] of stage.rows.entries()) {
        for (const key of q.phases) {
          try {await select(page,key,q,touch);}
          catch(error) {throw new Error(id+"/"+(index+1)+" item "+(i+1)+" "+key+" "+error.message);}
          phases++;
        }
        await page.locator("#g6-next").click();
        items++;
      }
      const records=await page.evaluate(({id,index})=>JSON.parse(localStorage.getItem("sansu-hitotsuzutsu-"+id+"-v1"))[index].results,{id,index});
      assert.equal(records.length,stage.rows.length);
      assert.ok(records.every(r=>r.type==="independent"&&r.solo===stage.solo));
    }
    await representative(page,base);
    console.log("Chrome "+width+" px: "+items+" items, "+phases+" interactions, 14 stages");
    if(trialRoot) console.log("Trial round trips:",await roundTrips(page));
    assert.deepEqual(errors,[]);
  } finally {await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
