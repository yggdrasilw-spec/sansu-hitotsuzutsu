"use strict";

const assert = require("node:assert/strict");
const {join} = require("node:path");
const {pathToFileURL} = require("node:url");
const {chromium} = require(process.env.PLAYWRIGHT_MODULE || "playwright");
const base = pathToFileURL(join(__dirname,"../index.html")).href;
const key = "sansu-hitotsuzutsu-measure-length-v1";
const baseValues = ["1000","3240","2km 560m","4km 35m"];
const checkValues = ["9000","5370","7km 125m","8km 760m"];

async function fixture(browser, touch, run) {
  const context = await browser.newContext({viewport:{width:touch?390:1024,height:800},hasTouch:touch});
  await context.route(/^https?:/,route=>route.abort());
  const page = await context.newPage();
  page.setDefaultTimeout(12000);
  try {
    await run(page,touch ? id=>page.locator("#ml-"+id).tap() : id=>page.locator("#ml-"+id).press("Enter"));
  } finally { await context.close(); }
}

async function submit(page, value) {
  const answer = page.locator("#ml-value");
  await answer.fill(value);
  await answer.press("Enter");
}

const saved = (page, index = 5)=>page.evaluate(([key,index])=>JSON.parse(localStorage.getItem(key))[index],[key,index]);

(async()=>{
  const browser = await chromium.launch({channel:"chrome"});
  try {
    await fixture(browser,true,async (page,press)=>{
      await page.goto(base+"#measure-length/6",{waitUntil:"domcontentloaded"});
      for (const [i,number] of [1,3,2,4].entries()) {
        const prompt = page.locator("#ml-prompt");
        const before = await prompt.innerText();
        if (i===1) {
          await press("hint");
          await press("hint");
          assert.equal(await page.locator("#ml-help").count(),0);
          assert.equal((await saved(page)).level,1);
        }
        for (let j=0;j<number;j++) await press("trade");
        const label = i<2?"1000m":"1km";
        assert.equal(await page.locator(".ml-chunk").getByText(label,{exact:true}).count(),number);
        assert.equal((await saved(page)).level,1);
        if (i===0) {
          await press("untrade");
          await page.reload({waitUntil:"domcontentloaded"});
          assert.equal((await saved(page)).traded,0);
          assert.equal((await saved(page)).level,1);
          await press("trade");
        }
        await submit(page,baseValues[i]);
        await press("next");
        assert.notEqual(await prompt.innerText(),before);
        assert.equal(await page.locator("#ml-trade, #ml-hint, .ml-conversion, .g3-example").count(),0);
        if (i===3) {
          await page.reload({waitUntil:"domcontentloaded"});
          assert.equal(await page.locator("#ml-trade, #ml-hint").count(),0);
          assert.equal((await saved(page)).exchangeFirst.level,1);
        }
        if (i===2) {
          await submit(page,"1km");
          assert.equal(await page.locator("#ml-next").count(),0);
        }
        await submit(page,checkValues[i]);
        await press("next");
      }
      const records = (await saved(page)).results;
      assert.deepEqual(records.map(x=>x.level),[1,1,1,1]);
      assert.deepEqual(records.map(x=>x.independentFirst.issue),["","","exchange",""]);
      assert.match(await page.locator(".ml-lesson").innerText(),/0 \/ 4もん/);
      assert.match(await page.locator(".ml-lesson").innerText(),/3 \/ 4もん/);
    });

    await fixture(browser,false,async (page,press)=>{
      await page.goto(base+"#measure-length/6",{waitUntil:"domcontentloaded"});
      for (const value of baseValues) {
        await submit(page,value);
        await press("next");
      }
      assert.deepEqual((await saved(page)).results,baseValues.map(()=>({level:0,retried:false})));
      assert.match(await page.locator(".ml-lesson").innerText(),/4 \/ 4もん/);
      await page.goto(base+"#measure-length/7",{waitUntil:"domcontentloaded"});
      await press("trade");
      await submit(page,"1390");
      await press("next");
      assert.match(await page.locator("#ml-prompt").innerText(),/2km 120mと 350m/);
      await submit(page,"2470");
      await press("next");
      assert.equal((await saved(page,6)).results[0].level,1);
      assert.equal((await saved(page,6)).results[0].independentFirst.issue,"");
    });

    await fixture(browser,false,async (page,press)=>{
      const oldResult = {level:0,retried:false};
      await page.addInitScript(([key,result])=>{
        if (!localStorage.getItem(key)) localStorage.setItem(key,JSON.stringify({
          5:{results:[result],text:"",selected:null,traded:1,hint:0,level:0,done:false},
        }));
      },[key,oldResult]);
      await page.goto(base+"#measure-length/6",{waitUntil:"domcontentloaded"});
      await page.locator("#ml-trade").waitFor();
      assert.equal((await saved(page)).level,1);
      await press("untrade");
      await submit(page,"3240");
      await press("next");
      await submit(page,"5370");
      await press("next");
      assert.deepEqual((await saved(page)).results[0],oldResult);
    });
    console.log("km/m: four supported and four independent conversions, fresh confirmation, assisted route, resume, and legacy records");
  } finally { await browser.close(); }
})().catch(error=>{console.error(error);process.exitCode=1;});
