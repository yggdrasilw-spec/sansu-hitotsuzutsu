"use strict";

const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||"playwright");
const {units,targets,board,numeric,cardsAt}=require("../grade6-scale-cases-data.js");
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
    if (segment==="sansu-hitotsuzutsu" && name==="scale-cases-preview.html" && preview) return route.fulfill({path:preview});
    const roots=segment==="sansu-hitotsuzutsu"?[lessonRoot]:segment==="shogakusansu-trial"?[trialRoot,process.env.QA_TRIAL_BASE]:[];
    const file=roots.filter(Boolean).map(dir=>path.join(dir,name)).find(file=>fs.existsSync(file));
    return file ? route.fulfill({path:file,contentType:name.endsWith(".mjs")?"text/javascript":undefined}) :
      route.fulfill({status:404,body:"unused QA fixture"});
  });
  const page=await context.newPage();
  page.on("pageerror",error=>errors.push(page.url()+": "+error.message));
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
    const rows=stage.rows.map(q=>{
      let i=0;
      return q.phases.map(key=>{
        let target=targets[key](q,key==="point"?i++:0);
        const entry=board.includes(key)?"board":numeric.includes(key)?"input":
          key==="point"?"point":key==="caseList"||key==="caseDemo"?"cards":"option";
        if (entry==="input"&&target===1/3) target="1/3";
        if (entry==="input"&&target===2/3) target="2/3";
        if (entry==="cards") target=(key==="caseDemo"?[target]:target).map(row=>row.map((card,j)=>cardsAt(q,j).indexOf(card)));
        return {key,target,entry};
      });
    });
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
          else if (entry==="point") click("cell-"+target.replace(",","-"));
          else if (entry==="cards") for (const cards of target) {
            for (const card of cards) click("case-card-"+card);
            if (key==="caseList") click("case-add");
          }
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
  await page.goto(lessons+"#scale-drawings/1");
  await use("plus");
  assert.equal(await page.locator(".sx-alignment").count(),1);
  await page.reload();
  assert.equal(await page.locator(".sx-alignment").count(),1);
  await use("check");
  await use("pick-Q");
  await use("check");
  assert.match(await page.locator("#g6-help").innerText(),/同じ位置/);
  assert.equal(await page.locator("#g6-hint-text").count(),0);
  await use("hint");
  await use("more");
  assert.equal(await page.locator("#g6-hint-text svg").count(),1);
  await use("close");
  await use("pick-P");
  await use("check");
  await use("next");
  const proof=await page.evaluate(()=>JSON.parse(localStorage["sansu-hitotsuzutsu-scale-drawings-v1"])[0].results[0]);
  assert.equal(proof.type,"supported");
  await page.goto(lessons+"#scale-drawings/4");
  await use("plus");
  assert.equal(await page.locator(".sx-angle").count(),1);
  if (capture&&width===320) await page.locator(".geo-lesson").screenshot({path:path.join(capture,"scale-cases-angle-320.png")});
  await use("check");
  await use("pick-same");
  await use("check");
  assert.equal(await page.locator("#g6-next").count(),1);
  await page.goto(lessons+"#scale-drawings/5");
  if (touch) await use("cell-2-2");
  else {
    await page.locator("#g6-cell-4-4").focus();
    for (const key of ["ArrowLeft","ArrowLeft","ArrowDown","ArrowDown","Enter"]) await page.keyboard.press(key);
  }
  await use("check");
  await use("cell-6-2");
  await use("check");
  await use("cell-4-6");
  await use("check");
  assert.equal(await page.locator(".geo-placed").count(),1);
  await fits(page);

  await page.goto(lessons+"#counting-cases/1");
  assert.equal(await page.locator("#g6-check").isDisabled(),true);
  assert.equal(await page.locator("#g6-case-card-0").getAttribute("data-sx-guide"),"true");
  await use("case-card-0");
  await use("case-card-2");
  await use("check");
  assert.match(await page.locator(".sx-tree figcaption").innerText(),/残る札/);
  await page.locator("#g6-value").fill("２通り");
  await use("check");
  await use("next");

  await page.goto(lessons+"#counting-cases/4");
  await use("pick-same");
  await use("check");
  await use("case-card-0");
  await use("case-card-1");
  await use("case-add");
  await page.reload();
  assert.match(await page.locator(".geo-lesson").innerText(),/記録 1 件/);
  await use("case-card-1");
  await use("case-card-0");
  await use("case-add");
  assert.match(await page.locator("#g6-help").innerText(),/すでに記録/);
  assert.equal(await page.locator("#g6-hint-text").count(),0);
  await use("undo");
  await use("case-card-0");
  await use("case-card-2");
  await use("case-add");
  if (capture&&width===320) await page.locator(".geo-lesson").screenshot({path:path.join(capture,"scale-cases-record-320.png")});
  await use("check");
  assert.match(await page.locator("#g6-help").innerText(),/まだない場合/);
  await use("case-card-1");
  await use("case-card-2");
  await use("case-add");
  await use("check");
  await page.locator("#g6-value").fill("3");
  await use("check");
  assert.equal(await page.locator("#g6-next").count(),1);

  if (!touch) {
    await page.goto(lessons+"#counting-cases/2");
    await page.locator("#g6-case-card-0").waitFor();
    // Move past the first two two-slot examples to the three-slot example.
    for (const rows of [[[0,1],[0,2],[1,0],[1,2],[2,0],[2,1]],[[1,0],[1,2],[1,3]]]) {
      for (const [a,b] of rows) {
        await use("case-card-"+a);
        await use("case-card-"+b);
        await use("case-add");
      }
      await use("check");
      await page.locator("#g6-value").fill(String(rows.length));
      await use("check");
      await use("next");
    }
    await use("case-card-0");
    assert.equal(await page.evaluate(()=>document.activeElement.id),"g6-case-card-1");
    await page.keyboard.press("Enter");
    assert.equal(await page.evaluate(()=>document.activeElement.id),"g6-case-card-2");
    await page.keyboard.press("Enter");
    assert.equal(await page.evaluate(()=>document.activeElement.id),"g6-case-add");
    await page.keyboard.press("Enter");
    assert.equal(await page.locator(".sx-records li").innerText(),"P → Q → S");
  }
  await page.goto(lessons+"#counting-cases/8");
  assert.equal(await page.locator("#g6-hint,.sx-branches").count(),0);
  await page.locator("#g6-value").fill("24");
  await use("check");
  await use("next");
  const transfer=await page.evaluate(()=>JSON.parse(localStorage["sansu-hitotsuzutsu-counting-cases-v1"])[7].results[0]);
  assert.equal(transfer.type,"independent");
  assert.equal(transfer.solo,true);
  await fits(page);
}

async function roundTrips(page) {
  let checked=0;
  for (const [route,title,...topics] of steps.filter(([route])=>/^(scale-drawings|counting-cases)\//.test(route))) {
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
    for (const base of mode==="representative"?[]:[lessons,...(preview?[lessons+"scale-cases-preview.html"]:[])]) {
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
