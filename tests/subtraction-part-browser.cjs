const assert = require("node:assert/strict");
const {pathToFileURL} = require("node:url");
const {resolve} = require("node:path");
const {chromium} = require(process.env.PLAYWRIGHT_MODULE || "playwright");
const {items} = require("../foundation-operations-data.js")["which-subtraction-part"];
const base = process.env.LESSON_URL || pathToFileURL(resolve(__dirname,"../index.html")).href;
const route = "which-subtraction-part";

async function exercise(browser,width) {
  const touch = width===320;
  const page = await browser.newPage({hasTouch:touch,viewport:{width,height:800}});
  try {
    await page.route(/^https?:/,r=>new URL(r.request().url()).origin===new URL(base).origin?r.continue():r.abort());
    const errors=[];
    page.on("pageerror",e=>errors.push(e.message));
    const button=name=>page.locator('[data-action="'+name+'"]');
    const act=name=>touch?button(name).tap():button(name).press("Enter");
    const show = () => page.evaluate(route=>JSON.parse(LessonRuns.storage.getItem("sansu-hitotsuzutsu-foundation-operations-v1"))[route],route);
    await page.goto(base+"#"+route+"/1",{waitUntil:"domcontentloaded"});
    for(let i=0;i<6;i++){
      await act("intro");
      if (i===0 || i===2 || i===4)
        assert.equal(await page.locator(".fo-sub-group[data-picked=true] .fo-sub-cells").first().locator("i").count(),2);
    }
    for(const [i,q] of items.entries()){
      const buttons=page.locator("[data-action^=quantitypart-]");
      assert.equal(await buttons.first().getAttribute("data-action"),"quantitypart-"+(q.flip?1:0));
      assert.equal(await button("quantitypart-1").locator(".fo-sub-cells").first().locator("i").count(),q.whole-q.part);
      assert.equal(await button("quantitypart-1").locator(".fo-sub-cells").last().locator(".fo-sub-fill").count(),q.mode==="remain"?q.whole-q.part:0);
      if(i===1){
        await act("quantitypart-0");
        await act("check");
        assert.equal((await show()).results.length,1);
        await act("hint");
        await act("hint");
        await page.reload({waitUntil:"domcontentloaded"});
        await button("quantitypart-0").waitFor();
        assert.equal(await button("quantitypart-0").getAttribute("aria-pressed"),"true");
      }
      await act("quantitypart-1");
      await act("check");
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
      await act("next");
    }
    assert.deepEqual((await show()).results.map(r=>r.observation),
      ["practice","supported","first-independent","first-independent","first-independent"]);
    assert.deepEqual(errors,[]);
    console.log(width+"px: remainder, difference and missing part, matched rows, wrong choice, restore and independent records");
  } finally {await page.close();}
}

(async()=>{const b=await chromium.launch({channel:"chrome"});try{for(const width of [320,1024])await exercise(b,width);}
finally{await b.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
