"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const {chromium} = require(process.env.PLAYWRIGHT_MODULE || "playwright");
const {units,targets,board,numeric} = require("../grade6-geometry-data.js");
const {steps} = require("../db-links.js");
const origin = "https://yggdrasilw-spec.github.io";
const lessonURL = origin+"/sansu-hitotsuzutsu/";
const trialURL = origin+"/shogakusansu-trial/";
const lessonRoot = path.resolve(__dirname,"..");
const trialRoot = process.env.QA_TRIAL;
const trialBaseline = process.env.QA_TRIAL_BASE;
const preview = process.argv[2];
const errors = [];

async function pageFor(browser,width,touch) {
  const context = await browser.newContext({viewport:{width,height:900},isMobile:touch,hasTouch:touch});
  await context.addInitScript(()=>{
    window.qaSpeech = [];
    window.SpeechSynthesisUtterance=class {constructor(text){this.text=text;}};
    Object.defineProperty(window,"speechSynthesis",{value:{
      getVoices:()=>[{lang:"ja-JP",name:"QA",localService:true}],
      addEventListener(){},cancel(){},
      speak(message){window.qaSpeech.push(message.text); queueMicrotask(()=>message.onend?.());},
    }});
  });
  await context.route("**/*",route=>{
    const url=new URL(route.request().url());
    if (url.origin!==origin) return route.abort();
    for (const [prefix,folder,fallback] of [
      ["/sansu-hitotsuzutsu/",lessonRoot],["/shogakusansu-trial/",trialRoot,trialBaseline],
    ]) {
      if (!url.pathname.startsWith(prefix)) continue;
      const name=url.pathname.slice(prefix.length)||"index.html";
      if (folder===lessonRoot && name==="geometry-preview.html" && preview) return route.fulfill({path:preview});
      const file=[folder,fallback].filter(Boolean).map(base=>path.join(base,name)).find(candidate=>fs.existsSync(candidate));
      if (file) return route.fulfill({path:file,contentType:name.endsWith(".mjs")?"text/javascript":undefined});
    }
    return route.fulfill({status:404,body:"unused QA asset"});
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
    await page.locator("#g6-form").waitFor();
    await fits(page);
    const rows=stage.rows.map(q=>{
      let pointIndex=0;
      return q.phases.map(key=>{
        const target=targets[key](q,key==="point"?pointIndex++:0);
        return {key,target,start:key==="slice"?4:0,step:key==="slice"?4:1,
          entry:board.has(key)?"board":numeric.has(key)?"numeric":key==="point"?"point":"option"};
      });
    });
    const actual=await page.evaluate(rows=>{
      const click=id=>{
        const button=document.getElementById("g6-"+id);
        if (!button || button.disabled) throw Error("Unavailable button "+id);
        button.click();
      };
      let checks=0;
      for (const row of rows) {
        for (const {key,target,start,step,entry} of row) {
          if (entry==="board") for (let i=start;i<target;i+=step) click("plus");
          else if (entry==="point") click("cell-"+target.replace(",","-"));
          else if (entry==="option") click("pick-"+target);
          else {
            const input=document.getElementById("g6-value");
            input.value=String(target);
            input.dispatchEvent(new Event("input",{bubbles:true}));
          }
          click("check");
          const message=document.getElementById("g6-help")?.textContent;
          if (message && message!=="ここまで合っています。") throw Error(key+": "+message);
          if (document.documentElement.scrollWidth>innerWidth) throw Error("Horizontal overflow at "+key);
          checks++;
        }
        click("next");
      }
      return checks;
    },rows);
    stats.items+=rows.length;
    stats.checks+=actual;
    assert.equal(await page.locator("#g6-prompt").innerText(),"この練習はおわり");
    assert.match(await page.locator(".geo-lesson").innerText(),new RegExp("初回に自分でできた問題 "+rows.length+" 問"));
  }
  return stats;
}

async function interactive(page,touch) {
  const use=id=>touch?page.locator("#"+id).tap():page.locator("#"+id).press("Enter");
  await page.goto(lessonURL+"#circle-area/1");
  await page.locator("#g6-plus").waitFor();
  assert.equal(await page.locator("#g6-check").isDisabled(),true);
  await use("g6-plus");
  await use("g6-plus");
  await page.reload();
  assert.equal(await page.locator("output").innerText(),"2 / 4");
  await use("g6-plus");
  await use("g6-plus");
  await use("g6-check");
  await use("g6-pick-edge");
  await use("g6-check");
  assert.match(await page.locator("#g6-help").innerText(),/内側/);
  assert.equal(await page.locator("#g6-hint-text").count(),0);
  await use("g6-hint");
  await use("g6-more");
  assert.equal(await page.locator("#g6-hint-text svg").count(),1);
  await use("g6-more");
  await use("g6-more");
  await use("g6-close");
  assert.equal(await page.locator("#g6-hint-text").count(),0);
  await use("g6-pick-face");
  await use("g6-check");
  await use("g6-next");
  const results=await page.evaluate(()=>JSON.parse(localStorage["sansu-hitotsuzutsu-circle-area-v1"])[0].results);
  assert.deepEqual(results[0].uses.map(record=>record.level),[1,2,3,4]);
  assert.equal(results[0].type,"supported");
  await page.goto(lessonURL+"#circle-area/2");
  await use("g6-plus");
  await use("g6-check");
  await use("g6-plus");
  await use("g6-plus");
  await use("g6-minus");
  assert.match(await page.locator(".geo-figure figcaption").innerText(),/残り 7 枚/);
  await page.reload();
  assert.match(await page.locator(".geo-figure figcaption").innerText(),/並べた扇形 1 枚/);
  await fits(page);
  await page.goto(lessonURL+"#circle-area/3");
  assert.match(await page.locator(".geo-figure figcaption").innerText(),/並べた扇形 8 枚/);
  assert.match(await page.locator(".geo-figure svg").getAttribute("viewBox"),/^0 102 /);
  await use("read-aloud");
  await page.waitForFunction(()=>window.qaSpeech.length>0);
  assert.match((await page.evaluate(()=>window.qaSpeech)).at(-1),/半径/);

  await page.goto(lessonURL+"#shape-symmetry/1");
  for(let i=0;i<4;i++) await use("g6-plus");
  await use("g6-check");
  await use("g6-plus");
  assert.equal(await page.locator(".geo-shadow").count(),1);
  await use("g6-check");
  await use("g6-pick-yes");
  await use("g6-check");
  assert.equal(await page.locator("#g6-next").count(),1);

  await page.goto(lessonURL+"#shape-symmetry/2");
  if (touch) await use("g6-cell-7-6");
  else {
    await page.locator("#g6-cell-4-4").focus();
    for(const arrow of ["ArrowRight","ArrowRight","ArrowRight","ArrowUp","ArrowUp","Enter"]) await page.keyboard.press(arrow);
  }
  assert.equal(await page.locator("#g6-cell-7-6").getAttribute("aria-pressed"),"true");
  await use("g6-undo");
  await page.locator(".geo-coordinate-picker summary").click();
  await page.locator('select[id="g6-coordinate-横"]').selectOption("7");
  await page.locator('select[id="g6-coordinate-縦"]').selectOption("6");
  await use("g6-coordinates");
  assert.equal(await page.locator("#g6-cell-7-6").getAttribute("aria-pressed"),"true");
  await use("g6-check");
  await page.locator("#g6-value").fill("３マス");
  await use("g6-check");
  assert.equal(await page.locator("#g6-next").count(),1);

  await page.goto(lessonURL+"#shape-symmetry/8");
  await use("g6-cell-5-3");
  await use("g6-check");
  assert.match(await page.locator("#g6-help").innerText(),/もう一度/);
  assert.equal(await page.locator("#g6-hint, .geo-shadow").count(),0);
  assert.equal(await page.locator(".geo-axis").count(),1);
  await use("g6-cell-3-3");
  await use("g6-check");
  await use("g6-next");
  const transfer=await page.evaluate(()=>JSON.parse(localStorage["sansu-hitotsuzutsu-shape-symmetry-v1"])[7].results[0]);
  assert.equal(transfer.type,"retry");
  assert.equal(transfer.solo,true);
  await fits(page);
}

async function roundTrips(page) {
  let checked=0;
  for (const [route,title,...topics] of steps.filter(([route])=>/^(circle-area|shape-symmetry)\//.test(route))) {
    for (const topic of topics) {
      const url=trialURL+"?topic="+topic;
      await page.goto(url);
      await page.locator("#trial-search").fill(topic);
      const card=page.locator(".trial-topic").filter({has:page.locator('[data-trial-topic="'+topic+'"]')});
      await card.locator("summary").click();
      await card.locator('[data-resource-step="'+route+'"]').click();
      assert.equal(page.url(),lessonURL+"?topic="+topic+"#"+route);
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
    for (const base of mode==="representative"?[]:[lessonURL,...(preview?[lessonURL+"geometry-preview.html"]:[])]) {
      const {context,page}=await pageFor(browser,320,true);
      console.log(new URL(base).pathname,await allItems(page,base));
      await context.close();
    }
    for (const [width,touch] of mode==="items"?[]:[[320,true],[390,true],[1024,false]]) {
      const {context,page}=await pageFor(browser,width,touch);
      await interactive(page,touch);
      console.log("Chrome representative:",width,"px");
      if (width===320 && trialRoot) console.log("Trial round trips:",await roundTrips(page));
      await context.close();
    }
    assert.deepEqual(errors,[]);
  } finally {
    await browser.close();
  }
})().catch(error=>{console.error(error);process.exitCode=1;});
