"use strict";

const assert=require("node:assert/strict");
const path=require("node:path");
const {pathToFileURL}=require("node:url");
const {chromium}=require(process.env.PLAYWRIGHT_MODULE || "playwright");
const {story,problem}=require("../position-data");
const root=process.argv[2] || pathToFileURL(path.resolve(__dirname,"../index.html")).href;
const storage="sansu-hitotsuzutsu-position-v1";

async function play(page,width,touch) {
  const get=id=>page.locator("#pos-"+id);
  const press=async id=>touch ? get(id).tap() : get(id).press("Enter");
  const send=async value=>{
    await get("value").fill(value);
    if (touch) await press("check");
    else await get("value").press("Enter");
  };
  const record=()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key))["column-story"],storage);
  const fits=async()=>assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);
  const shot=async name=>{
    if (touch && process.env.STORY_QA_DIR) await page.screenshot({path:path.join(process.env.STORY_QA_DIR,name+".png"),fullPage:true});
  };

  const source=touch ? 5 : 11;
  await page.goto(root+"#column/"+source);
  const link=page.locator('a[href="#column/layout/story/'+source+'"]');
  if (touch) await link.tap(); else await link.press("Enter");
  await get("prompt").waitFor();
  assert.match(await get("prompt").textContent(),/お話に 合う 式/);
  assert.equal(await page.locator(".column-story.pos-story").textContent(),story.rows[0].text);
  assert.equal(await page.locator(".pos-paper,.written-equation").count(),0);
  await fits();
  await shot("story-form-320");

  if (touch) {
    await send("216-48");
    assert.match(await get("status").textContent(),/さいご/);
    for (let i=0;i<4;i++) await press("formula-hint");
    assert.match(await get("help").textContent(),/38 ＋ 17/);
    assert.equal(await get("value").inputValue(),"216-48");
    await page.reload();
    assert.match(await get("help").textContent(),/38 ＋ 17/);
    await press("formula-hint");
    assert.equal(await get("help").isVisible(),false);
  }

  for (const [i,row] of story.rows.entries()) {
    let pair=row.pair;
    if (i===0 && touch) pair=[pair[1],pair[0],pair[2]];
    if (i===0 && touch) {
      await get("value").fill("");
      for (const key of ["key-4","key-8","symbol-0","key-2","key-1","key-6"]) await press(key);
      assert.equal(await get("value").inputValue(),"48＋216");
      await press("check");
    } else await send(pair[0]+pair[2]+pair[1]);
    assert.equal(await page.locator(".column-story.pos-story").textContent(),row.text);
    assert.deepEqual((await record()).pair,pair);
    assert.equal((await get("upper-0").textContent()).trim(),"");
    assert.equal((await get("lower-0").textContent()).trim(),"");
    assert.equal(await page.locator(".pos-places").count(),i<2 ? 1 : 0);
    await fits();

    if (i===0 && touch) {
      await press("upper-1");
      await send(String(pair[0]%10));
      assert.match(await get("status").textContent(),/だんと 位/);
      await press("undo");
      assert.equal((await record()).value,String(pair[0]%10));
      await page.reload();
      assert.equal(await page.locator(".column-story.pos-story").textContent(),row.text);
    }
    const work=problem(pair,{placeUpper:true});
    for (const {row,col,value,task} of work.steps) {
      await press(row+"-"+col);
      if (task==="cancel") await press("cross");
      else await send(String(value));
      if (i===1 && row==="memo" && task==="cancel") {
        assert.equal(await get("memo-1").locator("s").textContent(),"10");
      }
    }
    assert.equal(await get("prompt").textContent(),"できたね。");
    assert.match(await page.locator(".written-equation").textContent(),new RegExp("＝ "+work.answer+"$"));
    await fits();
    if (i===3) await shot("story-placement-320");
    await press("next");
  }
  const results=(await record()).results;
  assert.equal(results.length,4);
  assert.deepEqual(results.map(result=>result.support),[true,true,false,false]);
  assert.match(await page.locator("#app").textContent(),/自分で できた 新しい 問題は 2 \/ 2 問/);
  await page.reload();
  assert.match(await page.locator("#app").textContent(),/自分で できた 新しい 問題は 2 \/ 2 問/);
  await page.getByRole("link",{name:"前の ひっ算へ"}).press("Enter");
  await page.locator("#column-prompt").waitFor();
  assert.equal(new URL(page.url()).hash,"#column/"+source);
  await page.goto(root+"#column/layout/"+source);
  assert.match(await page.locator(".written-equation").textContent(),/47.*8/);
  assert.equal(await get("upper-0").textContent(),"7");
}

(async()=>{
  const browser=await chromium.launch({channel:"chrome"});
  try {
    const errors=[];
    for (const [width,touch] of [[320,true],[1024,false]]) {
      const p=await browser.newPage({viewport:{width,height:800},hasTouch:touch,isMobile:touch});
      p.on("pageerror",error=>errors.push(error.message));
      await p.route("**/sonohoka/edu-feedback/**",r=>r.abort());
      await play(p,width,touch);
      await p.close();
    }
    assert.deepEqual(errors,[]);
    console.log("Four stories at both widths: written equation, both rows, carries and borrowing through zero, wrong position recovery, independent work, and saved results passed.");
  } finally {await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
