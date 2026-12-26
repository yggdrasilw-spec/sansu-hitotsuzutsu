"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const {chromium} = require(process.env.PLAYWRIGHT_MODULE || "playwright");
const {units, problem, fraction, reduced, recoveryRow} = require("../fraction-operations-data.js");
const {steps} = require("../db-links.js");
const root = path.resolve(__dirname,"..");
const origin = "https://yggdrasilw-spec.github.io";
const lessons = origin+"/sansu-hitotsuzutsu/";
const trial = origin+"/shogakusansu-trial/";
const trialRoot = process.env.QA_TRIAL;
const trialBase = process.env.QA_TRIAL_BASE;
const feedbackRoot = process.env.QA_FEEDBACK;
const standalone = process.argv[2];
const storageKey = operation => "sansu-hitotsuzutsu-fraction-"+operation+"-v1";
const browserErrors = [];
const show = process.env.QA_SHOW === "1";

async function session(browser, width, touch) {
  const context = await browser.newContext({viewport:{width,height:940},hasTouch:touch,isMobile:touch});
  await context.addInitScript(()=>{
    window.qaSpeech = [];
    window.qaEffects = 0;
    const Audio = window.AudioContext;
    if (Audio) window.AudioContext = class extends Audio {
      createOscillator() {
        window.qaEffects++;
        return super.createOscillator();
      }
    };
    window.SpeechSynthesisUtterance = class { constructor(text) { this.text=text; } };
    Object.defineProperty(window,"speechSynthesis",{value:{
      getVoices:()=>[{lang:"ja-JP",name:"QA",localService:true}],
      addEventListener(){}, cancel(){},
      speak(utterance) { window.qaSpeech.push(utterance.text); queueMicrotask(()=>utterance.onend?.()); },
    }});
  });
  await context.route("**/*", async route=>{
    const url = new URL(route.request().url());
    if (url.origin!==origin) return route.abort();
    for (const [prefix,folder,fallback] of [
      ["/sansu-hitotsuzutsu/",root], ["/shogakusansu-trial/",trialRoot,trialBase],
      ["/sonohoka/edu-feedback/v1/",feedbackRoot],
    ]) {
      if (!url.pathname.startsWith(prefix)) continue;
      const name = url.pathname.slice(prefix.length) || "index.html";
      if (prefix==="/sansu-hitotsuzutsu/" && name==="preview.html" && standalone) return route.fulfill({path:standalone});
      const file = [folder,fallback].filter(Boolean).map(base=>path.join(base,name)).find(candidate=>fs.existsSync(candidate));
      if (file) return route.fulfill({path:file,contentType:name.endsWith(".mjs") ? "text/javascript" : undefined});
    }
    return route.fulfill({status:404,body:"missing QA fixture"});
  });
  const page = await context.newPage();
  page.on("pageerror",error=>browserErrors.push(error.message));
  return {context,page};
}
async function fits(page) {
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),
    "Horizontal overflow at "+page.url());
}

function plan(unit,stage,row) {
  const q = problem(unit,row);
  return stage.phases.map(key=>{
    const values = {
      columns:q.a, rows:q.c, unit:q.unitCount, groups:q.total, share:q.c,
      numerator:String(q.a*q.c), denominator:String(q.b*q.d),
      compare:q.c===q.d ? "same" : (q.c<q.d)===q.divides ? "larger" : "smaller",
      cancel:q.cancel[0]>1 ? "outer" : "inner", convert:fraction(q.convert), role:"right",
      reciprocal:fraction([q.d,q.c]), operation:q.divides ? "divide" : "times",
      inverse:fraction([q.a,q.b]), area:reduced(q.product), reduced:reduced(q.product), answer:reduced(q.product),
    };
    return {key,value:values[key],start:key==="unit" ? Math.max(q.b,q.d) : key==="share" ? 1 : 0};
  });
}

async function solveAll(page,base) {
  let items=0, judgments=0;
  await page.goto(base+"#grade/6");
  for (const unit of Object.values(units)) assert.equal(await page.getByText(unit.title,{exact:true}).count(),1);
  for (const [id,unit] of Object.entries(units)) {
    for (const [index,stage] of unit.stages.entries()) {
      await page.goto(base+"#"+id+"/"+(index+1));
      await page.locator("#fo-form").waitFor();
      await fits(page);
      const scenarios = stage.rows.map(row=>plan(unit,stage,row));
      const actual = await page.evaluate((scenarios)=>{
        let count = 0, worst = 0;
        const click = id=>document.getElementById(id).click();
        for (const checks of scenarios) {
          for (const {key,value,start} of checks) {
            if (typeof value==="number") {
              for (let i = start; i < value; i++) click("fo-plus");
            } else if (document.getElementById("fo-value")) {
              const input = document.getElementById("fo-value");
              input.value = value;
              input.dispatchEvent(new Event("input",{bubbles:true}));
            } else click("fo-pick-"+value);
            click("fo-check");
            const help = document.getElementById("fo-help");
            if (help && help.textContent !== "ここまで合っています。") throw Error(key+": "+help.textContent);
            worst = Math.max(worst,document.documentElement.scrollWidth-innerWidth);
            count++;
          }
          click("fo-next");
        }
        return {count,worst};
      },scenarios);
      assert.equal(actual.worst,0,id);
      assert.equal(await page.locator("#fo-prompt").innerText(),"この練習はおわり");
      assert.match(await page.locator(".fo-lesson").innerText(),new RegExp("初回に自分でできた問題 "+stage.rows.length+"問"));
      judgments += actual.count;
      items += scenarios.length;
    }
  }
  return {items,judgments};
}

async function representative(page,touch) {
  const act = id=>touch ? page.locator("#"+id).tap() : page.locator("#"+id).press("Enter");
  await page.goto(lessons+"#fraction-multiply/1");
  await page.locator("#fo-plus").waitFor();
  await act("fo-plus");
  await act("fo-check");
  assert.match(await page.locator("#fo-help").innerText(),/分母は横/);
  await act("fo-more");
  await act("fo-more");
  await act("fo-more");
  assert.match(await page.locator("#fo-hint-text").innerText(),/別の問題の解き方/);
  await act("fo-close");
  assert.match(await page.locator(".fo-tools output").innerText(),/1$/);
  await page.reload();
  assert.match(await page.locator(".fo-tools output").innerText(),/1$/);
  await act("fo-plus");
  await act("fo-check");
  assert.match(await page.locator("#fo-prompt").innerText(),/縦を選び/);
  for (let i=0;i<3;i++) await act("fo-plus");
  await act("fo-check");
  assert.equal(await page.locator(".fo-across.fo-down").count(),6);
  await page.locator("#fo-value").fill("３／２２");
  await page.reload();
  assert.equal(await page.locator("#fo-value").inputValue(),"３／２２");
  await act("fo-check");
  await act("fo-next");
  const record = await page.evaluate(key=>JSON.parse(localStorage[key]),storageKey("multiply"));
  const [assisted] = record[0].results;
  assert.equal(assisted.outcome,"assisted");
  assert.deepEqual(assisted.used.map(value=>value.level),[1,2,3,4]);

  await page.goto(lessons+"#fraction-divide/1");
  await page.locator("#fo-check").waitFor();
  await act("fo-check");
  await act("fo-group");
  await act("fo-group");
  await act("fo-plus");
  await act("fo-check");
  assert.equal(await page.locator(".fo-end").count(),3);
  await page.locator(".fo-keyboard summary").click();
  await act("fo-key-7");
  await act("fo-key-slash");
  await act("fo-key-3");
  assert.equal(await page.locator("#fo-value").inputValue(),"7/3");
  await act("fo-check");
  await act("fo-next");

  await page.goto(lessons+"#fraction-divide/8");
  await page.locator("#fo-value").fill("3/7");
  await act("fo-check");
  assert.equal(await page.locator(".fo-figure, #fo-hint, #fo-hint-text").count(),0);
  assert.match(await page.locator("#fo-help").innerText(),/逆数/);
  assert.match(await page.locator(".fo-equation").innerText(),/10\/21 ÷ 5\/18/);
  await act("fo-practice");
  const row = units["fraction-divide"].stages[7].rows[0];
  const practice = problem(units["fraction-divide"],recoveryRow(row,1));
  await page.locator("#fo-value").fill(fraction([practice.d,practice.c]));
  await act("fo-check");
  await page.locator("#fo-value").fill(reduced(practice.product));
  await act("fo-check");
  await act("fo-next");
  const fresh = problem(units["fraction-divide"],recoveryRow(row,2));
  assert.equal(await page.locator(".fo-figure, #fo-hint, #fo-hint-text").count(),0);
  await page.locator("#fo-value").fill(reduced(fresh.product));
  await act("fo-check");
  await act("fo-next");
  const retry = await page.evaluate(key=>JSON.parse(localStorage[key]),storageKey("divide"));
  assert.equal(retry[7].results[0].outcome,"assisted");
  assert.equal(retry[7].results[0].transfer,true);
  assert.equal(retry[7].results[0].retryIndependent,true);
  await fits(page);

  await act("read-aloud");
  await page.waitForFunction(()=>window.qaSpeech.length>0);
  assert.match((await page.evaluate(()=>window.qaSpeech)).at(-1),/わる/);
  await page.locator("#audio-settings summary").click();
  await page.locator("#effects-setting").check();
  await page.locator("#audio-settings summary").click();
  await act("fo-check");
  await page.waitForFunction(()=>window.qaEffects>0);
}

async function roundTrips(page) {
  const rows = steps.filter(([id])=>/^fraction-(multiply|divide)\//.test(id));
  let links = 0;
  for (const [route,title,...topics] of rows) {
    for (const topic of topics) {
      const url = trial+"?topic="+topic;
      await page.goto(url);
      await page.locator("#trial-search").fill(topic);
      const card = page.locator(".trial-topic").filter({has:page.locator('[data-trial-topic="'+topic+'"]')});
      await card.locator("summary").click();
      await card.locator('[data-resource-step="'+route+'"]').click();
      assert.equal(page.url(),lessons+"?topic="+topic+"#"+route);
      assert.equal(await page.locator("#stage-title").innerText(),title);
      await page.locator(".lesson-db a").click();
      assert.equal(page.url(),url);
      links++;
    }
  }
  return links;
}

(async()=>{
  const browser = await chromium.launch({headless:!show,executablePath:process.env.QA_CHROME,channel:process.env.QA_CHROME ? undefined : "chrome"});
  try {
    const scope = process.env.QA_SCOPE;
    const representativeWidths = scope==="items" ? [] : [[320,true],[390,true],[1024,false]];
    for (const [width,touch] of representativeWidths) {
      console.log("Chrome representative width:",width);
      const {page,context} = await session(browser,width,touch);
      await representative(page,touch);
      if (width===320 && trialRoot) {
        console.log("Trial round trips:",await roundTrips(page));
        if (feedbackRoot) {
          for (const url of [lessons+"#fraction-divide/1",trial]) {
            await page.goto(url);
            await page.getByRole("button",{name:"先生向け ご意見"}).click();
            await page.locator("dialog[open]").waitFor();
            await page.keyboard.press("Escape");
            await page.locator("dialog[open]").waitFor({state:"hidden"});
          }
          console.log("Both teacher-feedback dialogs opened and closed.");
        }
      }
      await context.close();
    }
    const variants = scope==="representative" ? [] : [lessons,...(standalone ? [lessons+"preview.html"] : [])];
    for (const base of variants) {
      const {page,context} = await session(browser,320,true);
      console.log(new URL(base).pathname,await solveAll(page,base));
      await context.close();
    }
    assert.deepEqual(browserErrors,[]);
    if (representativeWidths.length) console.log("Representative touch, keyboard, hints, resume, pronunciation and effects API; 320/390/1024 CSS px.");
  } finally {
    await browser.close();
  }
})().catch(error=>{console.error(error);process.exitCode=1;});
