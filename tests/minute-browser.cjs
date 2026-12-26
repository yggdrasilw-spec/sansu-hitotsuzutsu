"use strict";

const assert = require("node:assert/strict");
const path = require("node:path");
const {pathToFileURL} = require("node:url");
const {chromium} = require(process.env.PLAYWRIGHT_MODULE || "playwright");
const data = require("../minute-data.js");
const root = process.argv[2] || pathToFileURL(path.resolve(__dirname,"../index.html")).href;
const key = "sansu-hitotsuzutsu-minutes-v1";

function click(page,id,touch) {
  const control = page.locator("#mc-"+id);
  return touch ? control.tap() : control.press("Enter");
}

async function write(page,h,m,touch) {
  if (h != null) await page.locator("#mc-value-hour").fill(String(h));
  const field = page.locator("#mc-value-minute");
  await field.fill(String(m));
  if (touch) await click(page,"check",touch);
  else await field.press("Enter");
}

async function fits(page,width) {
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);
}

async function routine(page,width,touch) {
  for (const [i,stage] of data.stages.entries()) {
    await page.goto(root+"#minutes/"+(i+1));
    assert.equal(await page.locator("#stage-title").textContent(),stage.title);
    assert.equal(await page.locator(".lesson-db a").getAttribute("href"),"https://yggdrasilw-spec.github.io/shogakusansu-trial/?topic=tb-me1-clock");
    for (const [[h,m],,[retryHour,retryMinute]] of stage.rows) {
      if (stage.kind === "choose") {
        await click(page,"at-"+m,touch);
        await click(page,"check",touch);
      } else if (stage.kind === "place") {
        const face = data.faceNumber(m);
        await click(page,"at-"+face,touch);
        const size = await page.locator("#mc-at-"+face).boundingBox();
        assert.ok(size.width>=44 && size.height>=44);
        for (let tick=0;tick<m%5;tick++) await click(page,"forward",touch);
        assert.equal(await page.locator(".mc-question .clock-widget").getAttribute("aria-label"),
          m ? await page.evaluate(([h,m])=>clockDescription(h,m),[h,m]) : h+"を さす みじかい はり。ながい はりは 12の めもり。");
        await click(page,"check",touch);
      } else if (stage.kind === "trace") {
        assert.equal(await page.locator("#mc-value-minute").count(),0);
        for (let tick=0;tick<m%5;tick++) await click(page,"forward",touch);
        assert.equal(await page.locator(".mc-trail,.mc-cursor").count(),m%5);
        await click(page,"stop",touch);
        await write(page,null,m,touch);
        assert.equal(await page.locator("#mc-next").textContent(),"べつの とけいで たしかめる");
        await click(page,"next",touch);
        assert.equal(await page.locator(".mc-anchor,#mc-forward,.mc-choices").count(),0);
        assert.equal(await page.locator("#mc-value-minute").inputValue(),"");
        assert.notEqual(retryHour,h);
        await write(page,null,retryMinute,touch);
      } else await write(page,h,m,touch);
      assert.equal(await page.locator("#mc-help").textContent(),i === 3 ? "できたね。"+h+":"+String(m).padStart(2,"0") : "できたね。");
      await fits(page,width);
      await click(page,"next",touch);
    }
    assert.match(await page.locator(".complete").textContent(),new RegExp(stage.rows.length+"もん おわったね"));
    const record = await page.evaluate(([key,i])=>JSON.parse(localStorage.getItem(key))[i],[key,i]);
    assert.equal(record.results.length,stage.rows.length);
    assert.ok(record.results.every(entry=>entry.firstIndependent===(stage.kind!=="trace")));
    await page.reload();
    assert.match(await page.locator(".complete").textContent(),/おわったね/);
  }
}

async function recovery(page) {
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
    if (!localStorage.getItem("sansu-hitotsuzutsu-v1")) {
      localStorage.setItem("sansu-hitotsuzutsu-v1",JSON.stringify({minutes:3,practiceResults:{"minutes/2":[{firstIndependent:true}]}}));
    }
  });
  await page.goto(root+"#minutes");
  assert.equal(await page.locator("#stage-title").textContent(),data.stages[3].title);
  await page.locator("#audio-settings summary").tap();
  await page.locator("#effects-setting").check();
  await page.locator("#audio-settings summary").tap();
  await page.locator("#read-aloud").press("Enter");
  assert.match(await page.evaluate(()=>window.spoken.at(-1)),/11と 12の あいだ.*11の めもり/);
  await write(page,"１１","５９",true);
  await click(page,"next",true);
  await write(page,12,60,true);
  assert.match(await page.locator("#mc-help").textContent(),/0から 59/);
  await write(page,12,1,true);
  assert.match(await page.locator("#mc-help").textContent(),/ながい はりの さき/);
  await page.waitForFunction(()=>window.cues.includes(392));
  await click(page,"check",true);
  await click(page,"check",true);
  await click(page,"hint",true);
  assert.match(await page.locator("#mc-example-hint-text").textContent(),/5じ 59ふん/);
  await click(page,"example-step",true);
  assert.match(await page.locator("#mc-example-hint-text").textContent(),/5じ 59ふん.*6じ 0ふん/);
  await fits(page,320);
  if (process.env.MINUTE_QA_DIR) await page.screenshot({path:path.join(process.env.MINUTE_QA_DIR,"clock-boundary-320.png"),fullPage:true});
  await page.reload();
  assert.match(await page.locator("#mc-example-hint-text").textContent(),/6じ 0ふん/);
  await click(page,"example-close",true);
  assert.equal(await page.locator("#mc-hint").evaluate(el=>el===document.activeElement),true);
  assert.equal(await page.locator("#mc-value-minute").inputValue(),"1");
  await write(page,12,"０",true);
  await page.waitForFunction(()=>window.cues.includes(659));
  await click(page,"next",true);
  assert.match(await page.locator(".mc-question .clock-widget").getAttribute("aria-label"),/^1を/);
  assert.equal(await page.locator("#mc-help").textContent(),"");
  assert.equal(await page.locator("#mc-example,.mc-anchor").count(),0);
  await write(page,1,0,false);
  await click(page,"next",false);
  await write(page,12,1,false);
  await click(page,"next",false);
  await write(page,9,42,false);
  await click(page,"next",false);
  assert.match(await page.locator(".complete").textContent(),/じぶんで できた 3もん.*てがかりで できた 1もん.*べつの とけいで じぶんで できた 1もん/);
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem("sansu-hitotsuzutsu-v1")).practiceResults["minutes/2"][0].firstIndependent),true);
  await page.goto(root+"#minutes/3");
  await click(page,"stop",true);
  assert.match(await page.locator("#mc-help").textContent(),/あわせよう/);
  await click(page,"forward",true);
  await click(page,"back",false);
  await click(page,"forward",true);
  await page.reload();
  assert.match(await page.locator(".mc-question .mc-instruction").textContent(),/20ぷんから 1つ/);
  assert.equal(await page.locator(".mc-cursor").count(),1);
  if (process.env.MINUTE_QA_DIR) await page.screenshot({path:path.join(process.env.MINUTE_QA_DIR,"clock-trace-320.png"),fullPage:true});
}

async function main() {
  const browser = await chromium.launch({channel:"chrome"});
  try {
    const errors = [];
    async function open(width,touch) {
      const page = await browser.newPage({viewport:{width,height:800},hasTouch:touch,isMobile:touch});
      page.on("pageerror",error=>errors.push(error.message));
      await page.route("**/sonohoka/edu-feedback/**",route=>route.abort());
      return page;
    }
    await recovery(await open(320,true));
    for (const [width,touch] of [[320,true],[1024,false]]) {
      const page = await open(width,touch);
      await routine(page,width,touch);
      await page.close();
    }
    assert.deepEqual(errors,[]);
    console.log("16 base questions and 3 required new clocks at both widths; 59/0/1, H4 rollover, trace/reload, history, DB links, and Japanese speech/effect requests passed.");
  } finally {
    await browser.close();
  }
}

main().catch(error=>{console.error(error);process.exitCode=1;});
