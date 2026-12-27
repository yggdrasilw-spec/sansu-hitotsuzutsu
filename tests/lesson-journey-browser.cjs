"use strict";

const assert = require("node:assert/strict");
const path = require("node:path");
const fs = require("node:fs");
const replay = require("../replay-practice");
const {chromium} = require(process.env.PLAYWRIGHT_MODULE || "playwright");
const {steps, exerciseSteps, appUrl, dbUrl} = require("../db-links");
const pairs = require("../paired-bars-data");
const {stages:clock} = require("../half-data");
const release = process.env.LESSON_PUBLIC === "1";
const base = "https://yggdrasilw-spec.github.io/sansu-hitotsuzutsu/";
const moduleFiles = path.resolve(__dirname,"..");
const recordKey = "sansu-hitotsuzutsu-paired-bars-v1";
const route = "paired-bars/3";
const historyKey = "sansu-runs-v1:"+route;
const contentPrefix = "sansu-runs-v1:work:"+route+"~";
const seed = {resume:2,stages:{2:{item:3,complete:true,step:2,selected:[[0,0],[0,1]],active:1,tick:"50",answers:["50","100","50"],
  relation:"second",actions:[],issues:[],hint:false,open:false,note:"",done:true,results:pairs.stages[2].rows.map((q,i)=>({
  id:q.id,outcome:i===1?"retry":"independent",hint:false,issues:i===1?[{phase:"read",code:"zero"}]:[],
}))}}};
const mime = {".html":"text/html",".js":"text/javascript",".css":"text/css",".svg":"image/svg+xml"};

async function openContext(browser, viewport, touch, storage = {}) {
  const context = await browser.newContext({viewport,hasTouch:touch,isMobile:touch,reducedMotion:touch?"no-preference":"reduce"});
  const errors = [];
  const externallyWritten = [];
  await context.route("**/*", async request => {
    const method = request.request().method();
    if (method !== "GET" && method !== "HEAD" && method !== "OPTIONS") {
      externallyWritten.push(method());
      return request.abort();
    }
    const url = new URL(request.request().url());
    if (release) return request.continue();
    if (!url.href.startsWith(base)) return request.abort();
    const name = url.pathname.split("/").slice(2).join("/") || "index.html";
    const filename = path.resolve(moduleFiles,name);
    if (!filename.startsWith(moduleFiles+path.sep) || !fs.existsSync(filename)) return request.abort();
    return request.fulfill({path:filename,contentType:mime[path.extname(filename)]});
  });
  await context.addInitScript(values => {
    if (sessionStorage.getItem("qa-seeded")) return;
    for(const [key,value] of Object.entries(values)) localStorage.setItem(key,JSON.stringify(value));
    sessionStorage.setItem("qa-seeded","1");
  }, storage);
  const page = await context.newPage();
  page.on("pageerror",error=>errors.push(error.stack || error.message));
  return {page, context, errors, externallyWritten};
}

const fits = async page => assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),page.url());
const text = (page, selector) => page.locator(selector).innerText();
const ready = (page, selector) => page.locator(selector).first().waitFor();
const save = (page, key) => page.evaluate(key=>JSON.parse(localStorage.getItem(key)),key);
const go = (page, hash) => page.goto(base+"#"+hash,{waitUntil:"domcontentloaded"});
const shot = (page,name) => process.env.QA_SHOTS ? page.screenshot({path:path.join(process.env.QA_SHOTS,name+".png")}) : null;
const hit = (locator,touch) => touch ? locator.tap() : locator.press("Enter");

async function toc(page,touch) {
  await go(page,"grade/1");
  const listed = [];
  for (let grade=1;grade<=6;grade++) {
    const button = page.locator('.contents-grades a[href="#grade/'+grade+'"]');
    await hit(button,touch);
    await page.locator('.contents-grades a[href="#grade/'+grade+'"][aria-current="page"]').waitFor();
    assert.match(await text(page,"#contents-grade"),new RegExp("^"+grade+"年生"));
    assert.equal(await page.locator(".contents-grades svg").count(),6);
    listed.push(...await page.locator(".contents-steps a").evaluateAll(links => links.map(link=>link.hash.slice(1))));
    await fits(page);
    if (grade === 1 || grade === 6) await shot(page,"toc-"+grade+"-"+page.viewportSize().width);
  }
  assert.deepEqual(listed.sort(),exerciseSteps.map(([id])=>id).sort());
}

async function pairedJourney(page) {
  const original = () => save(page,recordKey);
  const repeat = id => save(page,contentPrefix+id+":"+recordKey);
  const openCard = () => ready(page,'[data-unit="paired-bars"][open]');
  await go(page,"grade/3/paired-bars");
  await openCard();
  const step = page.locator('.contents-steps a[href="#'+route+'"]');
  assert.match(await step.innerText(),/もういちど/);
  await go(page,route);
  await ready(page,"#paired-again");
  assert.match(await text(page,".complete"),/自力 3問 ・ 見直して正解 1問/);
  assert.deepEqual(await original(),seed);
  await hit(page.locator("#exercise-contents"),false);
  await openCard();
  await hit(step,false);
  await page.waitForURL(url=>url.searchParams.get("run")===route+"~1");
  await ready(page,"#paired-check");
  assert.deepEqual(await original(),seed);
  assert.deepEqual((await repeat(1)).stages[2].results,[]);
  assert.equal(await page.locator("#paired-hint").count(),0);
  assert.equal(await page.locator("[data-paired^=bar][aria-pressed=true]").count(),0);
  await shot(page,"paired-first-problem");
  const click = id => hit(page.locator("#paired-"+id),false);
  const resultValues = [[0,40],[150,150],[20,20],[50,100]];
  const ids = pairs.stages[2].rows.map(q=>q.id);
  for (const i of [1,2,3,0]) {
    const q = pairs.stages[2].rows[i];
    for (const [group,series] of q.pair) await click("bar-"+group+"-"+series);
    await click("check");
    await page.locator("#paired-tick").fill(String(q.tick));
    if (i===1) {
      await page.reload();
      assert.equal(await page.locator("#paired-tick").inputValue(),String(q.tick));
      assert.deepEqual(await original(),seed);
    }
    await click("check");
    const [a,b] = resultValues[i];
    for (const [j,value] of [a,b,Math.abs(a-b)].entries()) await page.locator("#paired-answer-"+j).fill(String(value));
    await click("relation-"+(a===b?"same":a>b?"first":"second"));
    await click("check");
    await ready(page,".learning-success");
    assert.equal(await page.locator(".learning-success").evaluate(marker=>getComputedStyle(marker).animationName),"none");
    await click("next");
    await fits(page);
  }
  await ready(page,".attempt-finish .attempt-repeat");
  assert.match(await text(page,".complete"),/自力 4問 ・ 見直して正解 0問/);
  assert.deepEqual(await original(),seed);
  assert.deepEqual((await repeat(1)).stages[2].results.map(result=>result.outcome),Array(4).fill("independent"));
  assert.deepEqual((await repeat(1)).stages[2].results.map(result=>result.id),[...ids.slice(1),ids[0]]);
  assert.equal((await save(page,historyKey)).repeats[0].complete,true);
  await shot(page,"paired-complete");
  await hit(page.locator(".attempt-initial"),false);
  await page.waitForURL(base+"#"+route);
  await ready(page,"#paired-again");
  assert.match(await text(page,".complete"),/自力 3問 ・ 見直して正解 1問/);
  await hit(page.locator(".attempt-same"),false);
  await page.waitForURL(url=>url.searchParams.get("run")===route+"~2");
  await ready(page,"#paired-check");
  assert.deepEqual((await repeat(2)).stages[2].results,[]);
  assert.match(await text(page,"#paired-prompt"),new RegExp(pairs.stages[2].rows[0].title));
  assert.equal((await repeat(1)).stages[2].results.length,4);
  await hit(page.locator("#exercise-contents"),false);
  await openCard();
  assert.equal(new URL(page.url()).searchParams.has("run"),false);
  const resumed = page.locator('.contents-steps a').filter({hasText:/別の 図の 棒を 選び/});
  assert.match(await resumed.innerText(),/つづきから/);
  await hit(page.locator('.contents-steps a[href="#paired-bars/1"]'),false);
  await ready(page,"#paired-check");
  await click("hint");
  await ready(page,".paired-help");
  await hit(page.locator("#exercise-contents"),false);
  await openCard();
  await hit(resumed,false);
  await page.waitForURL(url=>url.searchParams.get("run")===route+"~2");
  await ready(page,"#paired-check");
  assert.equal((await repeat(2)).stages[2].item,0);
  assert.equal((await original()).stages[0].hint,true);
  assert.deepEqual((await original()).stages[2],seed.stages[2]);
}

async function clockJourney(page) {
  await go(page,"grade/1");
  await hit(page.locator('[data-unit="half"] summary'),true);
  await hit(page.locator('.contents-steps a[href="#half/1"]'),true);
  await ready(page,"#hc-check");
  await fits(page);
  await shot(page,"clock-first-problem");
  for (const [h,m] of clock[0].rows) {
    if (m) await hit(page.locator("#hc-align-between"),true);
    await hit(page.locator("#hc-position-"+h),true);
    await hit(page.locator("#hc-check"),true);
    await ready(page,".learning-success");
    assert.equal(await page.locator(".learning-success").evaluate(marker=>getComputedStyle(marker).animationName),"show-learning-success");
    await hit(page.locator("#hc-next"),true);
  }
  await ready(page,".attempt-finish .attempt-repeat");
  const key = "sansu-hitotsuzutsu-half-v1";
  const first = await save(page,key);
  assert.equal(first[0].results.length,3);
  await hit(page.locator(".attempt-finish .attempt-repeat"),true);
  await page.waitForURL(url=>url.searchParams.get("run")==="half/1~1");
  await ready(page,"#hc-check");
  await hit(page.locator("#hc-position-2"),true);
  await page.reload();
  assert.equal(await page.locator("#hc-position-2").getAttribute("aria-pressed"),"true");
  await hit(page.locator("#exercise-contents"),true);
  await ready(page,'[data-unit="half"][open]');
  const resume = page.locator('.contents-steps a').filter({hasText:/^1みじかい/});
  assert.match(await resume.innerText(),/つづきから/);
  await hit(resume,true);
  await page.waitForURL(url=>url.searchParams.get("run")==="half/1~1");
  assert.equal(await page.locator("#hc-position-2").getAttribute("aria-pressed"),"true");
  assert.deepEqual(await save(page,key),first);
}

async function wholeUnit(browser) {
  const key = "sansu-hitotsuzutsu-half-v1";
  const record = Object.fromEntries(clock.map((stage,i)=>[i,{done:true,item:stage.rows.length,results:stage.rows.map(()=>({firstIndependent:true}))}]));
  const test = await openContext(browser,{width:390,height:844},true,{[key]:record});
  try {
    const page = test.page;
    await go(page,"grade/1/half");
    const button = page.locator('[data-unit="half"] .contents-unit-start a');
    assert.match(await button.innerText(),/もういちど/);
    assert.equal(await button.getAttribute("data-unit-run"),"true");
    await hit(button,true);
    await page.waitForURL(url=>url.searchParams.get("run")==="half/1~1");
    await ready(page,"#hc-check");
    for (const [h,m] of clock[0].rows) {
      if (m) await hit(page.locator("#hc-align-between"),true);
      await hit(page.locator("#hc-position-"+h),true);
      await hit(page.locator("#hc-check"),true);
      await hit(page.locator("#hc-next"),true);
    }
    const next = page.locator('.complete a[href="#half/2"]');
    await hit(next,true);
    await page.waitForURL(url=>url.searchParams.get("run")==="half/2~1");
    await ready(page,"#hc-check");
    const original = await save(page,key);
    assert.deepEqual(original,record);
    assert.deepEqual(test.errors,[]);
  } finally { await test.context.close(); }
}

async function allRoutes(page) {
  await go(page,"grade/1");
  for (const [route,title,topic] of steps) {
    await page.evaluate(async id=>{
      const hash="#"+id;
      if (location.hash===hash) return;
      await new Promise(resolve=>{window.addEventListener("hashchange",resolve,{once:true});location.hash=hash;});
    },route);
    assert.equal(await page.locator("#stage-title").textContent(),title,route);
    assert.equal(await page.locator(".lesson-db a").getAttribute("href"),dbUrl(route,topic),route);
    await fits(page);
  }
}

async function variantJourney(browser) {
  const representative = ["group/2","group/6","day-span/3","record-context/3","rounding/14","average/8","fraction-multiply/8","fraction-divide/8"];
  const applicable = exerciseSteps.filter(([route])=>replay.modeFor(route));
  const selected = process.env.QA_REPLAY_SWEEP === "1" ? applicable : applicable.filter(([route])=>representative.includes(route));
  const seed = Object.fromEntries(selected.map(([route])=>["sansu-runs-v1:"+route,
    {first:"complete",repeats:[{id:1,sameOrder:false,practice:replay.makePlan(route,1)}]}]));
  const session = await openContext(browser,{width:390,height:844},true,seed);
  const {page,context} = session;
  await context.addInitScript(()=>{
    window.readings = [];
    window.SpeechSynthesisUtterance = class { constructor(text) { this.text=text; } };
    Object.defineProperty(speechSynthesis,"getVoices",{value:()=>[{lang:"ja-JP",localService:true}]});
    Object.defineProperty(speechSynthesis,"speak",{value:value=>{window.readings.push(value.text); value.onend();}});
  });
  const next = async route => {
    const url=base+"?run="+encodeURIComponent(route+"~1")+"#"+route;
    await page.goto(url,{waitUntil:"domcontentloaded"});
    await ready(page,"#lesson-repeat-label");
    assert.equal(new URL(page.url()).searchParams.get("run"),route+"~1");
  };
  try {
    for (const [route,title] of selected) {
      await go(page,route);
      await ready(page,"#stage-title");
      const view = () => page.locator(".lesson-panel").first().innerHTML();
      const original = await view();
      await next(route);
      assert.equal(await text(page,"#stage-title"),title,route);
      assert.equal(await text(page,"#lesson-repeat-label"),replay.label(replay.modeFor(route)),route);
      if (route==="day-span/3") assert.equal(await view(),original,route); // A day is still exactly 24 hours.
      else if (representative.includes(route)) assert.notEqual(await view(),original,route);
      await fits(page);
    }

    console.log(selected.length+" replay route entries rendered at 390px.");
    await next("group/6");
    assert.equal(await page.locator(".group-order[data-read-question]").getAttribute("data-read-text"),"2、3、□、5、6");
    await hit(page.locator("#read-aloud"),true);
    assert.match(await page.evaluate(()=>window.readings.at(-1)),/2.*3.*しかく.*5.*6/);
    await page.locator("#group-number-input").fill("4");
    await page.reload({waitUntil:"domcontentloaded"});
    assert.equal(await page.locator("#group-number-input").inputValue(),"4");
    await hit(page.locator("#group-check"),true);
    await ready(page,"#group-next");
    await fits(page);
    await shot(page,"replay-grade1-same-skill");
    for (const value of ["5","4"]) {
      await hit(page.locator("#group-next"),true);
      await page.locator("#group-number-input").fill(value);
      await hit(page.locator("#group-check"),true);
      await ready(page,"#group-next");
    }
    await hit(page.locator("#group-next"),true);
    await hit(page.locator(".attempt-same"),true);
    await page.waitForURL(url=>url.searchParams.get("run")==="group/6~2");
    assert.equal(await page.locator(".group-order[data-read-question]").getAttribute("data-read-text"),"1、2、□、4、5");

    await next("day-span/3");
    await page.locator("#day-value-0").fill("1");
    await page.locator("#day-value-1").fill("0");
    await page.locator("#day-value-2").fill("0");
    await hit(page.locator("#day-check"),true);
    await hit(page.locator("#day-next"),true);
    assert.match(await text(page,"#day-prompt"),/11時40分.*50分/);
    await page.locator("#day-value-0").selectOption("1");
    await page.locator("#day-value-1").fill("0");
    await page.locator("#day-value-2").fill("30");
    await hit(page.locator("#day-check"),true);
    await ready(page,"#day-next");

    await next("rounding/14");
    await hit(page.locator("#g4next-option-0"),true);
    await hit(page.locator("#g4next-check"),true);
    assert.match(await text(page,"#g4next-prompt"),/できた/);

    await next("average/8");
    await hit(page.locator("#read-aloud"),true);
    assert.match(await page.evaluate(()=>window.readings.at(-1)),/9.*11.*10/);
    await hit(page.getByRole("button",{name:"30 ÷ 3",exact:true}),true);
    await page.locator("#g5-value").fill("10");
    await hit(page.locator("#g5-form button[type=submit]"),true);
    await ready(page,"#g5-next");

    await next("fraction-multiply/8");
    await hit(page.locator("#read-aloud"),true);
    assert.match(await page.evaluate(()=>window.readings.at(-1)),/11ぶんの7.*かける.*9ぶんの4/);
    await page.locator("#fo-value").fill("28/99");
    await hit(page.locator("#fo-check"),true);
    await ready(page,"#fo-next");
    await ready(page,".learning-success");
    await fits(page);
    await shot(page,"replay-grade6-check");
    assert.deepEqual(session.errors,[]);
    assert.deepEqual(session.externallyWritten,[]);
    console.log(selected.length+" replay routes rendered; six-grade fixtures and variant grading, speech, persistence and success affordance checked.");
  } finally { await context.close(); }
}
async function publicRoundTrip(page) {
  for (const [route,topic] of [["paired-bars/3",steps.find(([id])=>id==="paired-bars/3")[2]],["half/1","tb-me1-clock"],["fraction-multiply/1",steps.find(([id])=>id==="fraction-multiply/1")[2]]]) {
    const back = dbUrl(route,topic);
    const lesson = appUrl(route,topic);
    await page.goto(new URL("./",back).href);
    await page.locator("#trial-search").fill(topic);
    const link = page.locator('a[href="'+lesson+'"]').first();
    await link.evaluate(node=>{for(let parent=node.closest("details");parent;parent=parent.parentElement.closest("details")) parent.open=true;});
    await hit(link,false);
    await page.waitForURL(lesson);
    await ready(page,".lesson-db a");
    assert.equal(await page.locator(".lesson-db a").getAttribute("href"),back);
    await hit(page.locator(".lesson-db a"),false);
    await page.waitForURL(back);
    await page.waitForFunction(id=>document.querySelector("#topic")?.value===id,topic);
  }
  await page.goto(base);
  await page.getByRole("button",{name:/先生向け.*ご意見/}).press("Enter");
  const dialog = page.getByRole("dialog");
  await dialog.waitFor();
  await page.keyboard.press("Escape");
  await dialog.waitFor({state:"hidden"});
}

(async()=>{
  const browser=await chromium.launch({channel:"chrome"});
  try {
    const touch = await openContext(browser,{width:320,height:844},true);
    await toc(touch.page,true);
    await clockJourney(touch.page);
    await wholeUnit(browser);
    if (process.env.QA_ALL_ROUTES === "1" || release) {
      await touch.context.clearCookies();
      const all = await openContext(browser,{width:320,height:844},true);
      await allRoutes(all.page);
      assert.deepEqual(all.errors,[]);
      console.log(exerciseSteps.length+" stages plus both review links render at 320px with original trial destinations.");
      await all.context.close();
    }
    const desktop = await openContext(browser,{width:1024,height:768},false,{[recordKey]:seed});
    await pairedJourney(desktop.page);
    const wide = await openContext(browser,{width:1366,height:768},false);
    await toc(wide.page,false);
    await go(wide.page,"grade/6/fraction-multiply");
    await ready(wide.page,'[data-unit="fraction-multiply"][open]');
    await hit(wide.page.locator('.contents-steps a[href="#fraction-multiply/1"]'),false);
    await ready(wide.page,"#fo-form");
    await shot(wide.page,"grade-six-learning");
    const zoom = await wide.context.newCDPSession(wide.page);
    await zoom.send("Emulation.setDeviceMetricsOverride",{width:683,height:384,deviceScaleFactor:2,mobile:false});
    await fits(wide.page);
    const geometry = await wide.page.locator(".fo-grid").evaluate(grid=>({
      columns:getComputedStyle(grid).gridTemplateColumns.split(" ").length,
      rows:getComputedStyle(grid).gridTemplateRows.split(" ").length,
      cells:grid.children.length,
    }));
    assert.deepEqual(geometry,{columns:11,rows:4,cells:44});
    await shot(wide.page,"grade-six-200pct-reflow");
    await go(wide.page,"compare-conditions/3");
    await ready(wide.page,"#conditions-prompt");
    await fits(wide.page);
    await shot(wide.page,"long-question-200pct");
    await touch.page.setViewportSize({width:390,height:844});
    await go(touch.page,"grade/1/group");
    await ready(touch.page,'[data-unit="group"][open]');
    await hit(touch.page.locator('.contents-steps a[href="#group/1"]'),true);
    await ready(touch.page,"#group-prompt");
    await fits(touch.page);
    await shot(touch.page,"grade-one-390");
    await variantJourney(browser);
    if (release) await publicRoundTrip(wide.page);
    for (const session of [touch,desktop,wide]) {
      assert.deepEqual(session.errors,[]);
      assert.deepEqual(session.externallyWritten,[]);
    }
    console.log("Six grades, exact completed paired-bars regression, new completion, replay/resume, low/high grades, touch/keyboard and 200% reflow.");
  } finally { await browser.close(); }
})().catch(error=>{console.error(error);process.exitCode=1;});
