"use strict";

const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||"playwright");
const {units,targets,board,numeric}=require("../grade6-volume-ratio-data.js");
const {steps}=require("../db-links.js");
const origin="https://yggdrasilw-spec.github.io";
const lessons=origin+"/sansu-hitotsuzutsu/";
const trial=origin+"/shogakusansu-trial/";
const lessonRoot=path.resolve(__dirname,"..");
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
    if (segment==="sansu-hitotsuzutsu" && name==="volume-preview.html" && preview) return route.fulfill({path:preview});
    const roots=segment==="sansu-hitotsuzutsu"?[lessonRoot]:segment==="shogakusansu-trial"?[trialRoot,process.env.QA_TRIAL_BASE]:[];
    const file=roots.filter(Boolean).map(dir=>path.join(dir,name)).find(file=>fs.existsSync(file));
    return file ? route.fulfill({path:file,contentType:name.endsWith(".mjs")?"text/javascript":undefined}) :
      route.fulfill({status:404,body:"unused QA fixture"});
  });
  const page=await context.newPage();
  page.on("pageerror",error=>errors.push(error.message));
  return {context,page};
}

async function fits(page) {
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),page.url());
}

async function allItems(page,base) {
  const stats={items:0,checks:0};
  await page.goto(base+"#grade/6");
  for (const unit of Object.values(units)) assert.equal(await page.getByText(unit.title,{exact:true}).count(),1);
  for (const [id,unit] of Object.entries(units)) for (const [index,stage] of unit.stages.entries()) {
    await page.goto(base+"#"+id+"/"+(index+1));
    await page.locator("#g6-form").waitFor().catch(error=>{
      throw new Error(page.url()+": "+(errors.at(-1)||error.message),{cause:error});
    });
    await fits(page);
    const rows=stage.rows.map(q=>q.phases.map(key=>({key,target:targets[key](q),
      entry:board.includes(key)?"board":numeric.includes(key)?"input":"option"})));
    const count=await page.evaluate(rows=>{
      function click(id) {
        const button=document.getElementById("g6-"+id);
        if (!button || button.disabled) throw Error("Unavailable button "+id);
        button.click();
      }
      let checks=0;
      for (const row of rows) {
        for (const {key,target,entry} of row) {
          if (entry==="board") for (let i=0;i<target;i++) click("plus");
          else if (entry==="option") click("pick-"+target);
          else {
            const input=document.getElementById("g6-value");
            input.value=String(target);
            input.dispatchEvent(new Event("input",{bubbles:true}));
          }
          click("check");
          const feedback=document.getElementById("g6-help")?.textContent;
          if (feedback && feedback!=="ここまで合っています。") throw Error(key+": "+feedback);
          if (document.documentElement.scrollWidth>innerWidth) throw Error("Overflow: "+key);
          checks++;
        }
        click("next");
      }
      return checks;
    },rows);
    assert.equal(await page.locator("#g6-prompt").innerText(),"この練習はおわり");
    assert.match(await page.locator(".geo-lesson").innerText(),new RegExp("初回に自分でできた問題 "+rows.length+" 問"));
    stats.items+=rows.length;
    stats.checks+=count;
  }
  return stats;
}

async function representative(page,width,touch) {
  const use=id=>touch?page.locator("#g6-"+id).tap():page.locator("#g6-"+id).press("Enter");
  await page.goto(lessons+"#prism-volume/1");
  assert.equal(await page.locator("#g6-check").isDisabled(),true);
  await use("plus");
  await use("plus");
  await use("minus");
  await page.reload();
  assert.match(await page.locator("figcaption").innerText(),/重ねた層 1 /);
  await use("plus");
  await use("plus");
  assert.equal(await page.locator(".vr-stack-grid").count(),3);
  if (width===320 && capture) await page.locator(".geo-lesson").screenshot({path:path.join(capture,"volume-320.png")});
  await use("check");
  await page.locator("#g6-value").fill("６個");
  await use("check");
  await page.locator("#g6-value").fill("６ｃｍ²");
  await use("check");
  assert.match(await page.locator("#g6-help").innerText(),/単位/);
  assert.equal(await page.locator("#g6-hint-text").count(),0);
  await page.locator("#g6-value").fill("6");
  await use("check");
  assert.match(await page.locator("#g6-help").innerText(),/底面の面積/);
  await use("hint");
  await use("more");
  assert.equal(await page.locator("#g6-hint-text svg").count(),1);
  await use("close");
  await page.locator("#g6-value").fill("１８ｃｍ³");
  await use("check");
  await use("next");
  const volume=await page.evaluate(()=>JSON.parse(localStorage["sansu-hitotsuzutsu-prism-volume-v1"])[0].results[0]);
  assert.equal(volume.type,"supported");
  assert.deepEqual(volume.uses.map(log=>log.level),[1,2]);
  await page.goto(lessons+"#prism-volume/2");
  await use("pick-ab");
  await use("check");
  await use("pick-b");
  await use("check");
  assert.match(await page.locator("#g6-help").innerText(),/垂直/);
  await use("pick-a");
  await use("check");
  await use("next");
  await use("pick-bc");
  await use("check");
  await use("pick-b");
  await use("check");
  assert.equal(await page.locator("#g6-next").count(),1);

  await page.goto(lessons+"#prism-volume/3");
  await page.locator("#g6-value").fill("42");
  await use("check");
  assert.match(await page.locator("#g6-help").innerText(),/半分/);
  await use("hint");
  await use("more");
  assert.match(await page.locator("#g6-hint-text").innerText(),/別の三角形/);
  assert.equal(await page.locator("#g6-hint-text svg").count(),1);

  await page.goto(lessons+"#ratio/1");
  await use("plus");
  await use("plus");
  await page.reload();
  assert.match(await page.locator("figcaption").innerText(),/置いた組 2 /);
  await use("plus");
  if (width===320 && capture) await page.locator(".geo-lesson").screenshot({path:path.join(capture,"ratio-320.png")});
  await use("check");
  await page.locator("#g6-value").fill("３：６");
  await use("check");
  assert.match(await page.locator("#g6-help").innerText(),/向き/);
  assert.equal(await page.locator("#g6-hint-text").count(),0);
  await page.locator("#g6-value").fill("６対３");
  await use("check");
  await use("next");
  const ratio=await page.evaluate(()=>JSON.parse(localStorage["sansu-hitotsuzutsu-ratio-v1"])[0].results[0]);
  assert.equal(ratio.type,"retry");

  await page.goto(lessons+"#ratio/8");
  assert.equal(await page.locator("figure,#g6-hint").count(),0);
  await page.locator("#g6-value").fill("１７：１２");
  await use("check");
  await use("next");
  const transfer=await page.evaluate(()=>JSON.parse(localStorage["sansu-hitotsuzutsu-ratio-v1"])[7].results[0]);
  assert.equal(transfer.type,"independent");
  assert.equal(transfer.solo,true);
  await fits(page);
}

async function roundTrips(page) {
  let checked=0;
  for (const [route,title,...topics] of steps.filter(([route])=>/^(prism-volume|ratio)\//.test(route))) {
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

(async()=>{
  const browser=await chromium.launch({executablePath:process.env.QA_CHROME,channel:process.env.QA_CHROME?undefined:"chrome"});
  try {
    const mode=process.env.QA_SCOPE;
    for (const base of mode==="representative"?[]:[lessons,...(preview?[lessons+"volume-preview.html"]:[])]) {
      const {context,page}=await newPage(browser,320,true);
      console.log(new URL(base).pathname,await allItems(page,base));
      await context.close();
    }
    for (const [width,touch] of mode==="items"?[]:[[320,true],[390,true],[1024,false]]) {
      const {context,page}=await newPage(browser,width,touch);
      await representative(page,width,touch);
      console.log("Chrome representative:",width,"px");
      if (width===320 && trialRoot) console.log("Trial round trips:",await roundTrips(page));
      await context.close();
    }
    assert.deepEqual(errors,[]);
  } finally {
    await browser.close();
  }
})().catch(error=>{console.error(error);process.exitCode=1;});
