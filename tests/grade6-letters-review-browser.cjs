
"use strict";
const assert = require("node:assert/strict");
const {chromium} = require(process.env.QA_PLAYWRIGHT || "playwright");
const fs = require("node:fs");
const {resolve,join} = require("node:path");
const d = require("../grade6-letters-data.js");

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
  const routes=steps.filter(([route])=>route.startsWith("letter-expressions/")||route==="review-six/1");
  for (const [route,title,...topics] of routes) {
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



async function choose(page,q,key,touch) {
  const answer=d.targets[key](q);
  if (d.numeric.includes(key)) {
    const input=page.locator("#g6-value");
    await input.fill(String(answer));
    if(!touch) await input.press("Enter");
    else await page.locator("#g6-check").tap();
  } else {
    const button=page.locator("#g6-pick-"+answer);
    if(touch) await button.tap();
    else await button.press("Space");
    await page.locator("#g6-check")[touch?"tap":"click"]();
  }
  const note=page.locator("#g6-help");
  if(await note.count()) assert.equal(await note.innerText(),"ここまで合っています。");
}
async function letterItems(page,base,touch) {
  const id="letter-expressions";
  const unit=d.units[id];
  let count=0, interactions=0;
  await page.goto(base+"#grade/6");
  assert.equal(await page.getByText(unit.title,{exact:true}).count(),1);
  assert.equal(await page.getByText("6年生の まとめ",{exact:true}).count(),1);
  for(const [i,stage] of unit.stages.entries()) {
    await page.goto(base+"#"+id+"/"+(i+1));
    assert.equal(await page.locator("#stage-title").innerText(),stage.title);
    assert.equal(await page.locator("#g6-hint").count(),stage.solo?0:1);
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
    for(const [index,q] of stage.rows.entries()) {
      for(const key of q.phases) {
        try {await choose(page,q,key,touch);}
        catch(e){throw Error(id+"/"+(i+1)+" item "+(index+1)+" "+key+" "+e.message);}
        interactions++;
      }
      await page.locator("#g6-next").click(); count++;
    }
    const progress=await page.evaluate(i=>JSON.parse(localStorage.getItem("sansu-hitotsuzutsu-letter-expressions-v1"))[i].results,i);
    assert.equal(progress.length,stage.rows.length);
    assert.ok(progress.every(entry=>entry.type==="independent"&&entry.solo===stage.solo));
  }
  return {count,interactions};
}
async function reviewAndRecovery(page,base) {
  await page.goto(base+"#review-six");
  const summary=page.locator("[data-six-skill]");
  assert.equal(await summary.count(),13);
  const all=await summary.evaluateAll(nodes=>nodes.map(a=>({id:a.dataset.sixSkill,href:a.hash})));
  const review=require("../review-six.js");
  for(const {id,href} of all) {
    const skill=review.skills.find(q=>q.id===id);
    await page.goto(base+href);
    assert.equal(await page.locator("[data-six-check]").evaluate(el=>el.hash),"#"+id+"/"+skill.check);
    assert.equal(await page.locator("[data-six-practice]").evaluate(el=>el.hash),"#"+id+"/"+skill.practice);
  }
  // An actual missed expression in the check changes the route to the matching practice.
  await page.goto(base+"#review-six/letter-expressions");
  await page.locator("[data-six-check]").click();
  await page.locator("#g6-restart").click();
  await page.locator("#g6-pick-input").press("Space");
  await page.locator("#g6-check").click();
  await page.locator("#g6-value").fill("43");
  await page.locator("#g6-value").press("Enter");
  await page.locator("#g6-value").fill("７＋１２ｘ");
  await page.locator("#g6-value").press("Enter");
  await page.locator("#g6-next").click();
  await page.locator("#review-six-return a").click();
  assert.match(await page.locator("[data-summary]").innerText(),/自力 0問、見直し後 1問、支援あり 0問/);
  assert.equal(await page.locator("[data-six-practice]").evaluate(el=>el.hash),"#letter-expressions/3");
  await page.locator("[data-six-practice]").click();
  assert.match(await page.locator("#stage-title").innerText(),/個数/);
  await page.locator("#review-six-return a").click();
  assert.equal(new URL(page.url()).hash,"#review-six/letter-expressions");

  await page.goto(base+"#letter-expressions/2");
  await page.locator("#g6-restart").click();
  await page.locator("#g6-hint").click();
  await page.locator("#g6-more").click();
  assert.ok(await page.locator(".letter-example").count());
  await page.locator("#g6-close").click();
  await page.locator("#g6-pick-2").click();
  await page.reload();
  assert.equal(await page.locator(".letter-slot").innerText(),"2");
  await page.locator("#g6-check").click();
  await page.locator("#g6-value").fill("13");
  await page.locator("#g6-check").click();
  await page.locator("#g6-pick-6").click();
  await page.locator("#g6-check").click();
  await page.locator("#g6-value").fill("33");
  await page.locator("#g6-check").click();
  await page.locator("#g6-next").click();
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem("sansu-hitotsuzutsu-letter-expressions-v1"))[1].results[0].type),"supported");
}
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.QA_CHROME,channel:process.env.QA_CHROME?undefined:"chrome"});
  try {
    const width=+(process.env.QA_WIDTH||320),touch=width<500;
    const {page}=await newPage(browser,width,touch);
    const base=preview?lessons+"letters-review-preview.html":lessons;
    page.setDefaultTimeout(30000);
    page.setDefaultNavigationTimeout(95000);
    console.log("Chrome "+width+" px",await letterItems(page,base,touch));
    await reviewAndRecovery(page,base);
    console.log("13 course checks, review recovery, reload and keyboard passed");
    if(trialRoot) console.log("Trial round trips:",await roundTrips(page));
    assert.deepEqual(errors,[]);
  } finally {await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
