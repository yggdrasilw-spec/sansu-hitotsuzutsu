"use strict";

const assert = require("node:assert/strict");
const path = require("node:path");
const {pathToFileURL} = require("node:url");
const {chromium} = require(process.env.PLAYWRIGHT_MODULE || "playwright");
const {stages} = require("../half-data.js");
const root = process.argv[2] || pathToFileURL(path.resolve(__dirname,"../index.html")).href;
const key = "sansu-hitotsuzutsu-half-v1";

async function press(page,id,touch) {
  const button = page.locator("#hc-"+id);
  if (touch) await button.tap();
  else await button.press("Enter");
}

async function place(page,hour,minute,kind,touch) {
  if (kind !== "long") {
    if (kind === "both") await press(page,"hand-short",touch);
    if (minute) await press(page,"align-between",touch);
    await press(page,"position-"+hour,touch);
  }
  if (kind !== "short") {
    if (kind === "both") await press(page,"hand-long",touch);
    await press(page,"position-"+(minute ? 6 : 12),touch);
  }
}

async function enter(page,hour,minute,touch) {
  await page.locator("#hc-value-short").fill(String(hour));
  const input = page.locator("#hc-value-long");
  await input.fill(String(minute));
  if (!touch) await input.press("Enter");
  else await press(page,"check",touch);
}

async function main() {
  const browser = await chromium.launch({channel:"chrome"});
  try {
    const errors = [];
    const page = await browser.newPage({viewport:{width:320,height:800},hasTouch:true,isMobile:true});
    page.on("pageerror",error=>errors.push(error.message));
    await page.route("**/sonohoka/edu-feedback/**",route=>route.abort());
    await page.addInitScript(()=>{
      window.spoken = [];
      window.cues = [];
      window.SpeechSynthesisUtterance = class { constructor(text) {this.text=text;} };
      Object.defineProperty(speechSynthesis,"getVoices",{value:()=>[{lang:"ja-JP",localService:true}]});
      Object.defineProperty(speechSynthesis,"speak",{value:utterance=>{
        window.spoken.push(utterance.text);
        queueMicrotask(()=>utterance.onend());
      }});
      window.AudioContext = class {
        state = "running";
        currentTime = 0;
        destination = {};
        createGain() { return {gain:{setValueAtTime(){},exponentialRampToValueAtTime(){}},connect(){},disconnect(){}}; }
        createOscillator() {
          return {frequency:{},connect(node){return node;},start(){window.cues.push(this.frequency.value);},stop(){}};
        }
      };
    });
    const result = (stage,item) => page.evaluate(([key,stage,item])=>JSON.parse(localStorage.getItem(key))[stage].results[item],[key,stage,item]);
    const dial = () => page.locator(".hc-dial .clock-widget").getAttribute("aria-label");
    const assertFits = async () => assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),320);
    await page.goto(root+"#half/3");
    await press(page,"preview",true);
    await page.reload();
    assert.match(await page.locator(".hc-hand-model").innerText(),/7と 8の あいだ/);
    await press(page,"begin",true);
    await press(page,"position-10",true);
    await page.reload();
    assert.match(await dial(),/10の ところ/);
    assert.equal(await page.locator("#hc-position-10").getAttribute("aria-pressed"),"true");
    await press(page,"hand-long",true);
    await press(page,"position-6",true);
    await press(page,"check",true);
    assert.match(await page.locator("#hc-help").innerText(),/ながい はり/);
    assert.equal(await page.locator("#hc-position-12").getAttribute("aria-pressed"),"false");
    await press(page,"position-12",true);
    await press(page,"check",true);
    await press(page,"next",true);
    assert.equal((await result(2,0)).supported,true);

    await page.goto(root+"#half/5");
    await page.locator("#audio-settings summary").tap();
    await page.locator("#effects-setting").check();
    await page.locator("#audio-settings summary").tap();
    await page.locator("#read-aloud").press("Enter");
    assert.match(await page.evaluate(()=>window.spoken.at(-1)),/なんじ なんぷん.*みじかい はり/);
    const original = await dial();
    await enter(page,"１２","３０",true);
    assert.match(await page.locator("#hc-help").innerText(),/ながい はりに/);
    assert.equal(await page.locator("#hc-value-long").evaluate(el=>el===document.activeElement),true);
    for (let i=0;i<2;i++) await press(page,"check",true);
    assert.equal(await page.locator("#hc-value-long").inputValue(),"３０");
    assert.match(await page.locator("#hc-help").innerText(),/12 は 0ふん、6 は 30ぷん/);
    await page.waitForFunction(frequency=>window.cues.includes(frequency),392,{timeout:3000});
    await assertFits();
    if (process.env.HALF_QA_SCREENSHOT) await page.screenshot({path:process.env.HALF_QA_SCREENSHOT,fullPage:true});
    await press(page,"practice",true);
    assert.match(await page.locator("#hc-prompt").innerText(),/^1じ。/);
    await place(page,1,0,"both",true);
    await press(page,"check",true);
    await press(page,"next",true);
    assert.notEqual(await dial(),original);
    assert.match(await dial(),/^4と 5の あいだ.*ながい はりは 6/);
    assert.equal(await page.locator("#hc-help").innerText(),"");
    assert.equal(await page.locator("#hc-value-short").inputValue(),"");
    assert.equal(await page.locator("#hc-value-long").inputValue(),"");
    await enter(page,4,30,false);
    await press(page,"next",false);
    assert.deepEqual(await result(4,0),{firstIndependent:false,supported:true,retried:true,retryIndependent:true,firstIssue:"long",practiced:true});
    for (const [h,m] of stages[4].rows.slice(1)) {
      await enter(page,h,m,false);
      await press(page,"next",false);
    }
    assert.match(await page.locator(".complete").innerText(),/じぶんで できた 3もん[\s\S]*てがかりで できた 1もん[\s\S]*べつの とけいで じぶんで できた 1もん/);
    await page.waitForFunction(frequency=>window.cues.includes(frequency),659,{timeout:3000});
    await page.waitForFunction(frequency=>window.cues.includes(frequency),784,{timeout:3000});
    await page.reload();
    assert.match(await page.locator(".complete").innerText(),/4もん おわったね/);
    await assertFits();

    for (const [width,touch] of [[320,true],[1024,false]]) {
      const drill = await browser.newPage({viewport:{width,height:800},hasTouch:touch,isMobile:touch});
      await drill.route("**/sonohoka/edu-feedback/**",route=>route.abort());
      drill.on("pageerror",error=>errors.push(error.message));
      for (const [i,stage] of stages.entries()) {
        await drill.goto(root+"#half/"+(i+1));
        assert.equal(await drill.locator(".lesson-db a").getAttribute("href"),"https://yggdrasilw-spec.github.io/shogakusansu-trial/?topic=tb-me1-clock");
        if (i === 2 || i === 3) {
          await press(drill,"preview",touch);
          assert.match(await drill.locator(".hc-hand-model").innerText(),i === 2 ? /7と 8の あいだ/ : /7じ 30ぷん/);
          await press(drill,"begin",touch);
        }
        if (i === 4) assert.equal(await drill.locator(".hc-hand-model").count(),0);
        for (const [h,m] of stage.rows) {
          if (stage.kind === "read" || stage.kind === "guided") await enter(drill,h,m,touch);
          else {
            await place(drill,h,m,stage.kind,touch);
            const size = await drill.locator("#hc-position-1").boundingBox();
            assert.ok(size.width>=44 && size.height>=44);
            await press(drill,"check",touch);
          }
          assert.match(await drill.locator("#hc-help").innerText(),/できたね/);
          assert.equal(await drill.evaluate(()=>document.documentElement.scrollWidth),width);
          await press(drill,"next",touch);
        }
        assert.match(await drill.locator(".complete").innerText(),/おわったね/);
      }
      await drill.close();
    }
    assert.deepEqual(errors,[]);
    console.log("16 questions × 2 viewports; wrong hands, 3 consecutive mistakes, touch and Enter, fresh recovery clock, persistence, DB links, speech and sound cues passed.");
  } finally {
    await browser.close();
  }
}

main().catch(error=>{console.error(error);process.exitCode=1;});
