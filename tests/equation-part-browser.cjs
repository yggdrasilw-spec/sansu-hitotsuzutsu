const assert = require("node:assert/strict");
const {pathToFileURL} = require("node:url");
const {resolve} = require("node:path");
const {chromium} = require(process.env.PLAYWRIGHT_MODULE || "playwright");
const {items} = require("../foundation-operations-data.js")["which-equation-part"];
const base = process.env.LESSON_URL || pathToFileURL(resolve(__dirname,"../index.html")).href;
const route = "which-equation-part";

async function exercise(browser,width) {
  const touch = width===320;
  const page = await browser.newPage({hasTouch:touch,viewport:{width,height:800}});
  try {
    await page.route(/^https?:/,r=>new URL(r.request().url()).origin===new URL(base).origin?r.continue():r.abort());
    const errors=[];
    page.on("pageerror",e=>errors.push(e.message));
    const button=name=>page.locator('[data-action="'+name+'"]');
    const act=name=>touch?button(name).tap():button(name).press("Enter");
    const results=()=>page.evaluate(route=>JSON.parse(LessonRuns.storage.getItem("sansu-hitotsuzutsu-foundation-operations-v1"))[route],route);
    await page.goto(base+"#"+route+"/1",{waitUntil:"domcontentloaded"});
    for(const expected of ["□ − 3 ＝ 4","7 − □ ＝ 4","7 − 3 ＝ □"]){
      await button("intro").waitFor();
      assert.equal(await page.locator(".fo-expression").innerText(),expected);
      await act("intro");
    }
    for(const [i,q] of items.entries()){
      const terms=[q.start,Math.abs(q.change),q.start+q.change].map((n,j)=>j===q.unknown?"□":String(n));
      assert.equal(await page.locator(".fo-expression").innerText(),terms[0]+(q.change<0?" − ":" ＋ ")+terms[1]+" ＝ "+terms[2]);
      assert.equal(await page.locator("[data-answer]").count(),0);
      assert.equal(await page.locator(".fo-equation-objects").count(),i===0?3:0);
      if(i===1){
        await act("quantitypart-2");
        await act("check");
        assert.equal((await results()).results.length,1);
        await act("hint");
        assert.equal(await page.locator(".fo-equation-objects").count(),3);
        await act("hint");
        await page.reload({waitUntil:"domcontentloaded"});
        await button("quantitypart-2").waitFor();
        assert.equal(await button("quantitypart-2").getAttribute("aria-pressed"),"true");
      }
      await act("quantitypart-"+q.unknown);
      await act("check");
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
      await act("next");
    }
    assert.deepEqual((await results()).results.map(r=>r.observation),
      ["practice","supported",...Array(5).fill("first-independent")]);
    assert.deepEqual(errors,[]);
    console.log(width+"px: three blank positions in subtraction and addition, wrong choice, help, restore and independent records");
  } finally {await page.close();}
}

(async()=>{const b=await chromium.launch({channel:"chrome"});try{for(const width of [320,1024])await exercise(b,width);}
finally{await b.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
