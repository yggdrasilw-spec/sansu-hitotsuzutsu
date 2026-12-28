"use strict";

const assert = require("node:assert/strict");
const path = require("node:path");
const {pathToFileURL} = require("node:url");
const {chromium} = require(process.env.PLAYWRIGHT_MODULE || "playwright");
const {lessons,split} = require("../numbers-practice-data.js");
const url = process.argv[2] || pathToFileURL(path.resolve(__dirname,"../index.html")).href;
const key = "sansu-hitotsuzutsu-numbers-practice-v1";
const qa = process.env.NUMBERS_QA_DIR;

async function run(page,width,touch) {
  const get = id => page.locator("#np-"+id);
  const press = id => touch ? get(id).tap() : get(id).press("Enter");
  const fill = (i,value) => get("digit-"+i).fill(String(value));
  const waitText = async (id,pattern) => assert.match(await get(id).innerText(),pattern);
  const fits = async () => assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);
  const record = async i => page.evaluate(([key,i])=>JSON.parse(localStorage.getItem(key))[i],[key,i]);
  const saveShot = name => qa && touch && page.screenshot({path:path.join(qa,name+".png"),fullPage:true});
  const pick = async (n,fromEnd=false) => {
    for (let i=0;i<n;i++) {
      const free = page.locator('#np-content .early-tens-token[aria-pressed="false"]');
      const token = fromEnd ? free.last() : free.first();
      if (touch) await token.tap(); else await token.press("Enter");
    }
  };
  async function bundleAll(total,startingAt=0) {
    for (let rest=total-startingAt;rest>=10;rest-=10) {
      await pick(10,rest%2===0);
      await press("bundle");
    }
    await fill(0,total);
    await press("check");
    await waitText("status",new RegExp(total+"。"));
    await press("next");
  }
  await page.goto(url+"#numbers/1");
  assert.equal(await page.locator(".lesson-db a").getAttribute("href"),"https://yggdrasilw-spec.github.io/shogakusansu-trial/?topic=s1-tens");
  await get("model").waitFor();
  assert.equal(await get("content").locator(".ten").count(),0);
  await press("model");
  assert.equal(await get("content").locator(".ten").count(),1);
  assert.equal(await get("content").locator(".loose .dot").count(),2);
  await page.reload();
  await press("begin");
  const size = await get("dot-0").boundingBox();
  assert.ok(size.width>=44 && size.height>=44);
  if (touch) {
    await pick(9);
    await press("bundle");
    await waitText("help",/まだ 10こ/);
    assert.equal((await record(0)).bundled.length,0);
    await pick(2);
    await press("bundle");
    await waitText("help",/10こより おおい/);
    await get("dot-10").tap();
    await page.reload();
    assert.equal((await record(0)).selected.length,10);
    await fits();
    await saveShot("bundle-320");
    await press("bundle");
    assert.equal((await record(0)).bundled.length,10);
    assert.equal(await get("content").locator(".ten").count(),1);
    assert.equal(await get("content").locator(".loose .dot").count(),7);
    await bundleAll(17,10);
    assert.equal((await record(0)).retry,true);
    await bundleAll(23);
    assert.deepEqual((await record(0)).results[0],{firstIndependent:false,supported:true,retryIndependent:true});
  } else await bundleAll(17);
  for (const [total] of lessons[0].rows.slice(1)) await bundleAll(total);
  assert.equal(await get("content").locator(".complete").count(),1);
  assert.deepEqual((await record(0)).results.at(-1),{firstIndependent:true,supported:false,retryIndependent:false});
  await fits();

  await page.goto(url+"#numbers/3");
  await press("model");
  assert.equal(await get("content").locator(".np-places strong").allTextContents().then(parts=>parts.join("")),"12");
  await press("begin");
  for (const [total,,retryTotal] of lessons[2].rows) {
    const {tens,ones} = split(total);
    await fill(0,tens);
    if (!touch) {
      await get("digit-0").press("Enter");
      assert.equal(await get("digit-1").evaluate(el=>el===document.activeElement),true);
    }
    if (touch && total===70) {
      await fill(1,1);
      await press("check");
      await waitText("help",/ばらを みよう/);
      assert.equal(await get("digit-0").inputValue(),"7");
      await page.reload();
      await fits();
      await saveShot("zero-place-320");
    }
    await fill(1,ones===0 ? "０" : ones);
    await press("check");
    await waitText("status",new RegExp(tens+" と "+ones+" で "+total));
    await press("next");
    if (touch && total===70) {
      const retry = split(retryTotal);
      assert.equal(await get("content").locator(".np-places .ten").count(),retry.tens);
      assert.equal(await get("content").locator(".np-places .loose .dot").count(),retry.ones);
      assert.equal(await get("count-text").textContent(),"");
      await fill(0,retry.tens);
      await fill(1,retry.ones);
      await press("check");
      await press("next");
      assert.deepEqual((await record(2)).results[1],{firstIndependent:false,supported:true,retryIndependent:true});
    }
  }
  await fits();

  const write = async ([first,taken]) => {
    await get("value").fill(first+"-"+taken+"="+(first-taken));
    if (touch) await press("check"); else await get("value").press("Enter");
    await waitText("status",new RegExp(first+" − "+taken));
  };
  await page.goto(url+"#numbers/16");
  await waitText("prompt",/ばらは/);
  await fill(0,5);
  await press("check");
  assert.equal(await get("digit-0").count(),0);
  if (touch) {
    await press("keys");
    for (const id of ["key-3","key-7","symbol-1","key-2","symbol-2","key-3","key-5"]) await press(id);
    assert.equal(await get("value").inputValue(),"37−2＝35");
    await press("check");
  } else await write([37,2]);
  await press("next");
  assert.equal(await get("content").locator(".field").count(),0);
  assert.equal(await get("value").inputValue(),"");
  await waitText("content",/42こ あります。1こ とりました/);
  await fits();
  await saveShot("equation-retry-320");
  await write([42,1]);
  await press("next");

  if (touch) {
    await get("value").fill("69+4=73");
    await press("check");
    await waitText("help",/へる とき/);
    await press("hint");
    await press("hint");
    await press("hint");
    await waitText("content",/51 − 1 ＝ 50/);
    assert.equal(await get("value").inputValue(),"69+4=73");
    await press("close");
  }
  await write([69,4]);
  await press("next");
  if (touch) {
    await waitText("content",/58こ あります。3こ とりました/);
    assert.equal(await get("content").locator(".field,.np-example").count(),0);
    await write([58,3]);
    await press("next");
  }
  await write([95,3]);
  await press("next");
  assert.deepEqual((await record(15)).results[0],{firstIndependent:false,supported:true,retryIndependent:true});
  assert.deepEqual((await record(15)).results.at(-1),{firstIndependent:true,supported:false,retryIndependent:false});
  await page.reload();
  await waitText("content",/3もん おわったね/);
  await fits();
}

(async()=>{
  const browser=await chromium.launch({channel:"chrome"});
  try {
    const errors=[];
    for (const [width,touch] of [[320,true],[1024,false]]) {
      const page=await browser.newPage({viewport:{width,height:800},hasTouch:touch,isMobile:touch});
      page.on("pageerror",error=>errors.push(error.message));
      await page.route("**/sonohoka/edu-feedback/**",route=>route.abort());
      await run(page,width,touch);
      await page.close();
    }
    assert.deepEqual(errors,[]);
    console.log("9 base questions at both widths; repeated bundling, 9/11 marks and undo, written zero, equation keypad, independent new questions, hints, and reload passed.");
  } finally { await browser.close(); }
})().catch(error=>{console.error(error);process.exitCode=1;});
