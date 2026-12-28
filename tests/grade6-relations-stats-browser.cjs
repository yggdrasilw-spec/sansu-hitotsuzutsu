
"use strict";
const assert = require("node:assert/strict");
const {chromium} = require(process.env.QA_PLAYWRIGHT || "playwright");
const fs = require("node:fs");
const {resolve,join} = require("node:path");
const d = require("../grade6-relations-stats-data.js");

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
    if (segment==="sansu-hitotsuzutsu" && name==="relations-stats-preview.html" && preview) return route.fulfill({path:preview});
    const roots=segment==="sansu-hitotsuzutsu"?[lessonRoot]:segment==="shogakusansu-trial"?[trialRoot,process.env.QA_TRIAL_BASE]:[];
    const file=roots.filter(Boolean).map(dir=>join(dir,name)).find(file=>fs.existsSync(file));
    return file ? route.fulfill({path:file,contentType:name.endsWith(".mjs")?"text/javascript":undefined}) :
      route.fulfill({status:404,body:"unused QA fixture"});
  });
  const page=await context.newPage();
  page.on("pageerror",error=>errors.push(page.url()+": "+error.message));
  return {context,page};
}
async function checkRange(page,touch) {
  const route=origin+"/sansu-hitotsuzutsu/?topic=tb-d6-distribution#data-investigation/3";
  const source=d.units["data-investigation"].stages[2].rows[1];
  const baseQuestion=d.directRange(source);
  const read=()=>page.evaluate(()=>JSON.parse(LessonRuns.storage.getItem("sansu-hitotsuzutsu-data-investigation-v1"))[2]);
  const activate = id => page.locator("#g6-"+id)[touch?"tap":"press"](...(touch?[]:["Space"]));
  await page.goto(route);
  await activate("restart");
  await select(page,"dotCount",d.units["data-investigation"].stages[2].rows[0],0,touch);
  await activate("next");
  assert.equal(await page.locator(".rs-dots").count(),2);
  assert.equal(await page.locator("#g6-plus,#g6-value").count(),0);
  const example=page.locator(".g6-worked-example");
  await example.locator("summary").click();
  await example.locator(".rs-range-end").waitFor({state:"attached"});
  assert.equal(await example.locator(".rs-range-end").count(),1);
  const move=example.locator("#g3-example-next");
  await move.click();
  assert.equal(await example.locator(".rs-range-span").count(),1);
  await move.click();
  assert.equal(await example.locator(".rs-range-span").count(),2);
  await example.locator("summary").click();
  await example.locator(".rs-range-span").first().waitFor({state:"detached"});
  assert.equal(await page.locator("#g6-check").isDisabled(),true);
  assert.equal(await page.locator("#g6-range-point-3").count(),0);
  if (capture) await page.screenshot({path:join(capture,"range-"+(touch?"touch":"keyboard")+".png"),fullPage:true});
  await activate("range-point-7");
  assert.equal(await page.locator("#g6-range-point-7").getAttribute("aria-pressed"),"true");
  await page.reload();
  assert.equal(await page.locator("#g6-range-point-7").getAttribute("aria-pressed"),"true");
  await activate("range-point-8");
  await activate("check");
  assert.match(await page.locator("#g6-help").innerText(),/取り消し/);
  await activate("undo");
  assert.equal(await page.locator(".rs-range-target[aria-pressed=true]").count(),0);
  await activate("hint");
  await activate("more");
  await activate("close");
  for (const [index,key] of baseQuestion.phases.slice(0,2).entries()) {
    await select(page,key,baseQuestion,index,touch);
    assert.equal(await page.locator(".rs-range-span").count(),index+1);
  }
  await activate("pick-first");
  await activate("check");
  assert.equal((await read()).misses.length,2);
  await select(page,"rangeGroup",baseQuestion,2,touch);
  assert.match(await page.locator('[role="status"]').filter({hasText:"Aの範囲"}).innerText(),/Aの範囲は 8 − 6 ＝ 2分/);
  await activate("representative-review");
  const retry=await read();
  assert.equal(retry.recovery.repeated,false);
  const variant=d.practiceVariant(baseQuestion,retry.recovery.offset);
  assert.notEqual(d.practiceIdentity(variant),d.practiceIdentity(baseQuestion));
  assert.equal(await page.locator("#g6-hint,.g6-worked-example").count(),0);
  for (const [index,key] of variant.phases.entries()) await select(page,key,variant,index,touch);
  await activate("next");
  const saved=await read();
  assert.equal(saved.results[1].type,"supported");
  assert.equal(saved.results[1].retryIndependent,true);
  assert.equal(saved.results[1].misses.length,2);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  await page.evaluate(()=>{
    const name="sansu-hitotsuzutsu-data-investigation-v1";
    const data=JSON.parse(LessonRuns.storage.getItem(name));
    data[2]={...data[2],results:data[2].results.slice(0,1),done:[{key:"compareView",value:1,index:0}]};
    delete data[2].rangeVersion;
    LessonRuns.storage.setItem(name,JSON.stringify(data));
  });
  await page.reload();
  assert.equal(await page.locator("#g6-range-point-6").count(),0);
  await select(page,"rangeGroup",source,1,touch);
  await activate("next");
  assert.equal((await read()).results.length,2);
  console.log("Range operations, independent variant and legacy resume verified.");
}

async function roundTrips(page) {
  let checked=0;
  for (const [route,title,...topics] of steps.filter(([route])=>/^(proportional-change|data-investigation)\//.test(route))) {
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

async function select(page,key,q,index,touch) {
  const tap = id => page.locator("#g6-"+id)[touch?"tap":"click"]();
  const answer = d.targets[key]?.(q,index);
  if (d.rangeKeys.includes(key)) {
    const series=d.rangeSeries(q,key);
    for (const point of [Math.min(...series),Math.max(...series)]) {
      if (touch) await tap("range-point-"+point);
      else await page.locator("#g6-range-point-"+point).press("Space");
    }
  } else if (key === "plotRelation") {
    if (touch) await tap("cell-"+answer.replace(",","-"));
    else {
      const [x,y] = answer.split(",").map(Number);
      const square=page.locator(".geo-cell[tabindex='0']");
      await square.focus();
      const [startX,startY]=(await square.getAttribute("data-cell")).split(",").map(Number);
      for (let i=0;i<Math.abs(x-startX);i++) await page.keyboard.press(x>startX?"ArrowRight":"ArrowLeft");
      for (let i=0;i<Math.abs(y-startY);i++) await page.keyboard.press(y>startY?"ArrowUp":"ArrowDown");
      await page.keyboard.press("Space");
      assert.equal(await page.locator("#g6-cell-"+x+"-"+y).getAttribute("aria-pressed"),"true");
    }
  } else if (key === "balance") {
    const values = [...q.values];
    const goal = d.average(q);
    for (let from=0;from<values.length;from++) {
      while (values[from]>goal) {
        const to = values.findIndex(n=>n<goal);
        await tap("stats-pile-"+from);
        await tap("stats-pile-"+to);
        values[from]--;
        values[to]++;
      }
    }
  } else if (key === "sortValues") {
    const values=[...q.values];
    const sorted=d.sorted(values);
    for (let i=0; i<values.length; i++) {
      if(values[i]===sorted[i]) continue;
      const j=values.indexOf(sorted[i],i+1);
      await tap("stats-sort-"+i);
      await tap("stats-sort-"+j);
      [values[i],values[j]]=[values[j],values[i]];
    }
  } else if (d.board.includes(key)) {
    for (let n=0;n<answer;n++) await tap("plus");
  } else if (d.numeric.includes(key)) {
    await page.locator("#g6-value").fill(String(answer));
  } else {
    await tap("pick-"+answer);
  }
  await tap("check");
  const feedback=page.locator("#g6-help");
  if (await feedback.count()) assert.equal(await feedback.textContent(),"ここまで合っています。",key);
}

(async () => {
  const browser = await chromium.launch({executablePath:process.env.QA_CHROME});
  try {
    const base = preview ? lessons+"relations-stats-preview.html" : lessons;
    const width = +(process.env.QA_WIDTH || 390);
    const touch = width < 500;
    const {page} = await newPage(browser,width,touch);
    page.setDefaultTimeout(25000);
    page.setDefaultNavigationTimeout(60000);
    await page.goto(base+"#grade/6");
    for (const unit of Object.values(d.units)) assert.equal(await page.getByText(unit.title,{exact:true}).count(),1);
    let count=0, phases=0;
    for (const [id,unit] of Object.entries(d.units)) {
      for (const [stageIndex,stage] of unit.stages.entries()) {
        await page.goto(base+"#"+id+"/"+(stageIndex+1));
        await page.locator("#g6-form").waitFor();
        assert.equal(await page.locator("#stage-title").innerText(),stage.title);
        assert.equal(await page.locator("#g6-hint-text").count(),0);
        assert.equal(await page.locator("#g6-hint").count(),stage.solo?0:1);
        assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
        for (const [item,source] of stage.rows.entries()) {
          const q=d.directRange(source);
          for (const [index,key] of q.phases.entries()) {
            if (!stage.solo && item===0 && index===0 && stageIndex===0) {
              await page.locator("#g6-hint").click();
              await page.locator("#g6-more").click();
              assert.ok(await page.locator("#g6-hint-text figure").count());
              await page.locator("#g6-close").click();
            }
            const note = id+"/"+(stageIndex+1)+" row "+(item+1)+" "+key;
            try { await select(page,key,q,index,touch); }
            catch (error) { throw new Error(note+" "+error.message); }
            phases++;
          }
          await page.locator("#g6-next").click();
          count++;
        }
        const saved = await page.evaluate(({id,stageIndex}) =>
          JSON.parse(localStorage.getItem("sansu-hitotsuzutsu-"+id+"-v1"))[stageIndex].results,{id,stageIndex});
        assert.equal(saved.filter(result=>result.type==="supported").length,stageIndex===0?1:0);
        assert.equal(saved.filter(result=>result.type==="independent").length,stage.rows.length-(stageIndex===0?1:0));
      }
    }
    await page.goto(base+"#proportional-change/2");
    await page.locator("#g6-restart").click();
    await page.locator("#g6-pick-row-0").click();
    await page.locator("#g6-check").click();
    assert.match(await page.locator("#g6-help").innerText(),/割ることができません/);
    const match = page.locator("#g6-pick-row-4");
    await match.click();
    await page.reload();
    assert.equal(await match.getAttribute("aria-pressed"),"true");
    await page.locator("#g6-check").click();
    await page.locator("#g6-value").fill("３／２");
    await page.locator("#g6-check").click();
    await page.locator("#g6-next").click();
    assert.equal(await page.evaluate(()=>JSON.parse(LessonRuns.storage.getItem("sansu-hitotsuzutsu-proportional-change-v1"))[1].results[0].type),"retry");
    if (!preview) await checkRange(page,touch);
    if (!preview && trialRoot) console.log("Trial round trips:",await roundTrips(page));
    assert.deepEqual(errors,[]);
    console.log("Chrome "+width+" px "+count+" items, "+phases+" user-operated phases, 17 stages");
  } finally { await browser.close(); }
})().catch(error=>{console.error(error);process.exitCode=1;});
