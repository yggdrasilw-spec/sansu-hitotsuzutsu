"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
const path = require("node:path");
const {chromium} = require(process.env.PLAYWRIGHT_MODULE || "playwright");

const origin = "https://school-qa.invalid";
const root = path.resolve(__dirname,"..");
const hunterRoot = path.resolve(process.env.HUNTER_ROOT || path.join(root,"../keisan2"));
const route = origin+"/sansu-hitotsuzutsu/#borrow/4";
const key = "sansu-hunter-borrow-v1";
const nativeKey = "sansu-hitotsuzutsu-borrow-v1";

async function run() {
  const browser = await chromium.launch({channel:"chrome"});
  try {
    const page = await browser.newPage({viewport:{width:390,height:844},hasTouch:true,reducedMotion:"reduce"});
    const errors = [];
    page.on("pageerror",error=>errors.push(error.message));
    await page.route("**/*",async request=>{
      const url = new URL(request.request().url());
      const [,repo,...parts] = url.pathname.split("/");
      const base = repo==="sansu-hitotsuzutsu" ? root : repo==="keisan2" ? hunterRoot : null;
      if (url.origin!==origin || !base) { await request.abort(); return; }
      const sub = parts.join("/");
      const file = path.resolve(base,sub.endsWith("/") || !sub ? sub+"index.html" : sub);
      if (!file.startsWith(base+path.sep)) { await request.abort(); return; }
      try { await fs.access(file); } catch { await request.fulfill({status:404,body:""}); return; }
      await request.fulfill({path:file});
    });
    await page.goto(route);
    await page.locator("#borrow-value").fill("2");
    const old = await page.evaluate(k=>localStorage.getItem(k),nativeKey);
    assert.ok(old);
    async function launch(keyboard = false) {
      await page.locator('summary').filter({hasText:"ゲームで もうすこし"}).tap();
      await page.locator("#borrow-hunter-launch").tap();
      const start = page.locator("#hunter-borrow-start");
      await start.waitFor();
      // Desktop Chrome validates the controls with deterministic optional effects.
      await page.evaluate(()=>{
        sfxOn=false; voiceOn=false; learningPrefs.battle="off";
        learningPrefs.recite="off"; learningPrefs.missExplanation=false;
      });
      if (keyboard) {
        await start.focus();
        await page.keyboard.press("Enter");
      } else await start.tap();
      await page.locator("#practice.on #cbtn-1").waitFor();
    }
    await launch(true);
    await page.setViewportSize({width:320,height:800});
    assert.ok(await page.locator("#hunter-borrow-cue").isVisible());
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
    const session = await page.evaluate(()=>({
      facts:sess.queue.map(p=>[p.a,p.b,p.ans]), timer:sess.questionTimeLimitMs,
      before:localStorage.getItem("hikizan_gD"),
    }));
    assert.equal(session.timer,0);
    assert.equal(session.facts.length,6);
    assert.equal(new Set(session.facts.map(([a,b])=>a+"-"+b)).size,6);
    assert.ok(session.facts.every(([a,b])=>a>10 && a%10<b && !["11-9","13-7","16-8"].includes(a+"-"+b)));
    assert.equal(await page.locator("#ptimer").isVisible(),false);
    await page.evaluate(()=>{ window.bridgeSpeech=[]; hSpeak=text=>bridgeSpeech.push(text); });
    await page.locator("#hunter-borrow-read").press("Enter");
    assert.match(await page.evaluate(()=>bridgeSpeech.at(-1)),/じゅう.*ひく.*は/);
    for (const [i,[,,answer]] of session.facts.entries()) {
      await page.waitForFunction(index=>sess.idx===index&&!sess._calcDone,i);
      if (i===0) {
        await page.locator("#hint-btn1").tap();
        await page.locator("#hint-btn1").tap();
      }
      if (i===1) await page.locator("#cbtn-0").tap();
      else if (i%2) await page.locator("#cbtn-"+answer).press("Enter");
      else await page.locator("#cbtn-"+answer).tap();
    }
    await page.locator("#result.on").waitFor();
    await page.setViewportSize({width:1024,height:768});
    assert.equal(await page.locator("#rv-avg").isVisible(),false);
    assert.match(await page.locator("#rs2").innerText(),/ヒントなしで せいかい 4もん.*ヒントを 見て せいかい 1もん/);
    assert.equal(await page.evaluate(()=>localStorage.getItem("hikizan_gD")),session.before);
    await page.locator("#res-back").press("Enter");
    await page.waitForURL(/hunterReturn=1#borrow\/4$/);
    assert.equal(await page.locator("#borrow-value").inputValue(),"2");
    assert.equal(await page.evaluate(k=>localStorage.getItem(k),nativeKey),old);
    assert.match(await page.locator('[aria-label="ゲームれんしゅう"]').innerText(),/ゲームで 6もん/);
    assert.ok(await page.evaluate(k=>JSON.parse(sessionStorage.getItem(k)).complete,key));
    await launch();
    await page.locator("#hunter-borrow-return").tap();
    await page.waitForURL(/hunterReturn=1#borrow\/4$/);
    const partial = await page.evaluate(k=>JSON.parse(sessionStorage.getItem(k)),key);
    assert.equal(partial.complete,false);
    assert.equal(partial.answered,0);
    assert.equal(await page.locator("#borrow-value").inputValue(),"2");
    await page.locator("#borrow-value").press("Enter");
    await page.locator("#borrow-next").waitFor();
    assert.deepEqual(errors,[]);
    console.log("Hunter bridge: six distinct fact questions, hints, no timer, completed and interrupted return, untouched native draft.");
  } finally {
    await browser.close();
  }
}

run().catch(error=>{console.error(error);process.exitCode=1;});
