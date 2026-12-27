"use strict";

const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const {chromium}=require(process.env.PLAYWRIGHT_MODULE || "playwright");
const {courses}=require("../grade-four-data.js");
const registry=require("../db-links.js");
const appRoot=path.resolve(__dirname,"..");
const [trialRoot,trialOverlay,feedbackRoot,pictures]=process.argv.slice(2);
assert.ok(trialRoot && trialOverlay,"Pass the base trial docs directory and a trial docs overlay");
const routes=registry.exerciseSteps.filter(([route])=>Object.keys(courses).includes(route.split("/")[0]));
const appHome=new URL("./",registry.appUrl(routes[0][0],routes[0][2])).href;
const trialHome=new URL("./",registry.dbUrl(routes[0][0])).href;
const feedbackHome=new URL("../sonohoka/edu-feedback/v1/",appHome).href;
const mime={".html":"text/html",".css":"text/css",".js":"application/javascript",".mjs":"application/javascript",".json":"application/json",".png":"image/png",".svg":"image/svg+xml"};

async function main() {
  const browser=await chromium.launch({channel:"chrome"});
  try {
    const context=await browser.newContext({viewport:{width:320,height:840},hasTouch:true});
    const errors=[],mutations=[];
    await context.route("**/*",route=>{
      const url=new URL(route.request().url());
      if (!["GET","HEAD","OPTIONS"].includes(route.request().method())) {
        mutations.push(url.href);
        return route.abort();
      }
      const base=[appHome,trialHome,feedbackHome].find(home=>url.href.startsWith(home));
      if (!base) return route.abort();
      const name=url.pathname.slice(new URL(base).pathname.length) || "index.html";
      if (!/^[\w.-]+(?:\/[\w.-]+)*$/.test(name) || name.split("/").includes("..")) return route.abort();
      const overlay=path.join(trialOverlay,name);
      const file=base===appHome ? path.join(appRoot,name) : base===trialHome ?
        (fs.existsSync(overlay) ? overlay : path.join(trialRoot,name)) : feedbackRoot && path.join(feedbackRoot,name);
      if (!file || !fs.existsSync(file)) return route.abort();
      return route.fulfill({path:file,contentType:mime[path.extname(name)]+(name.endsWith(".png")?"":"; charset=utf-8")});
    });
    await context.addInitScript(()=>{
      window.qa={spoken:[],tones:[]};
      Object.defineProperty(window,"speechSynthesis",{value:{
        getVoices:()=>[{lang:"ja-JP",localService:true}],
        speak(u){qa.spoken.push(u.text);u.onend?.();},cancel(){},
      }});
      window.SpeechSynthesisUtterance=class{constructor(text){this.text=text;}};
      window.AudioContext=class{
        constructor(){this.state="running";this.currentTime=0;}
        createGain(){return {gain:{setValueAtTime(){},exponentialRampToValueAtTime(){}},connect(){},disconnect(){}};}
        createOscillator(){return {frequency:{},connect(node){return node;},start(){qa.tones.push(this.frequency.value);},stop(){}};}
      };
    });
    const page=await context.newPage();
    page.on("pageerror",error=>errors.push(error.message));
    page.setDefaultTimeout(12000);
    const button=action=>page.locator("#g4-"+action);
    const noOverflow=()=>page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth);
    const answer=async q=>{
      if(q.options) await button("option-"+q.answer).tap();
      else await button("value").fill(String(q.answer));
      await button("check").click();
      await button("next").waitFor();
    };
    const screenshot=async name=>{if(pictures) await page.screenshot({path:path.join(pictures,name+".png"),fullPage:true});};
    await page.goto(appHome+"#grade/4");
    assert.equal(await page.locator('details[data-unit="parallel-shapes"], details[data-unit="area-measure"]').count(),2);
    async function finishIntro(unit){
      const proceed=button("guide-next");
      assert.equal(await proceed.getAttribute("aria-disabled"),"true");
      if(unit==="parallel-shapes"){
        await button("tool").press("Enter");
        assert.equal(await button("tool").getAttribute("aria-pressed"),"true");
      } else {
        await button("mark").tap();
        await page.reload();
        assert.match(await page.locator(".g4-tools").innerText(),/1こ/);
        for(let i=1;i<4;i++)await button("mark").tap();
      }
      assert.equal(await proceed.getAttribute("aria-disabled"),"false");
      await proceed.tap();
      const state=await page.evaluate(id=>JSON.parse(localStorage.getItem("sansu-hitotsuzutsu-"+id+"-v1"))[0],unit);
      assert.equal(state.level,0);
      assert.equal(state.wrong,false);
      assert.equal(state.marked.length,0);
      assert.deepEqual(state.results,[]);
    }
    let solved=0;
    for(const [route,title] of routes) {
      await page.goto(appHome+"#"+route);
      assert.equal(await page.locator("#stage-title").textContent(),title);
      assert.ok(await noOverflow(),route);
      await page.evaluate(()=>{qa.spoken.length=0;});
      await page.locator("#read-aloud").click();
      await page.waitForFunction(()=>qa.spoken.length>0);
      const [unit,step]=route.split("/");
      const stage=courses[unit].stages[Number(step)-1];
      if(stage.intro)await finishIntro(unit);
      for(const q of stage.questions) {
        await answer(q);
        await button("next").click();
        solved++;
      }
      assert.match(await page.locator("#app").innerText(),/はじめに 自分で できた 3問/);
    }
    console.log(solved+" new first-attempt exercises answered at 320px");
    await page.goto(appHome+"#parallel-shapes/3");
    await button("restart").click();
    await screenshot("geometry-draw-320");
    await button("option-1").focus();
    await page.keyboard.press("Enter");
    assert.equal(await page.locator(".g4-diagram .trace").count(),1);
    await button("check").tap();
    assert.match(await button("help").innerText(),/Pを たしかめ/);
    await button("hint-more").tap();
    await button("hint-more").tap();
    await button("hint-more").tap();
    assert.match(await button("help").innerText(),/べつの 問題の 見本/);
    await screenshot("geometry-example-320");
    await button("hint").tap();
    assert.equal(await button("option-1").getAttribute("aria-pressed"),"true");
    const draw=courses["parallel-shapes"].stages[2];
    await answer(draw.questions[0]);
    await button("next").tap();
    assert.match(await page.locator(".carry-progress").innerText(),/べつの 問題/);
    await page.reload();
    await answer(draw.retries[0][0]);
    await button("next").tap();
    for(const q of draw.questions.slice(1)) {await answer(q);await button("next").tap();}
    assert.match(await page.locator("#app").innerText(),/はじめに 自分で できた 2問/);
    assert.match(await page.locator("#app").innerText(),/べつの 問題で 自分で できた 1問/);
    const record=await page.evaluate(()=>JSON.parse(localStorage.getItem("sansu-hitotsuzutsu-parallel-shapes-v1"))[2]);
    assert.deepEqual(record.results[0].attempts,[{kind:"supported",level:4,wrong:true},{kind:"independent",level:0,wrong:false}]);
    await page.goto(appHome+"#area-measure/1");
    await button("restart").tap();
    await finishIntro("area-measure");
    await button("mark").tap();
    await button("mark").tap();
    await button("undo").tap();
    assert.match(await page.locator(".g4-tools").innerText(),/1こ/);
    await button("keys").tap();
    await button("key-6").tap();
    await page.reload();
    assert.equal(await button("value").inputValue(),"6");
    await button("value").press("Enter");
    await button("next").tap();
    assert.match(await page.locator(".carry-progress").innerText(),/べつの 問題/);
    await page.goto(appHome+"#area-measure/6");
    await button("restart").tap();
    await button("option-1").tap();
    await screenshot("area-seam-320");
    await button("check").tap();
    await button("next").waitFor();
    await page.goto(appHome+"#area-measure/10");
    await button("restart").tap();
    await button("value").fill("３");
    await button("value").press("Enter");
    await button("hint-more").tap();
    assert.match(await button("help").innerText(),/100列/);
    await screenshot("area-unit-320");
    assert.ok(await noOverflow());

    const trips=routes.flatMap(([route,title,...topics])=>topics.map(topic=>[route,title,topic]));
    for(const [route,title,topic] of trips){
      await page.goto(trialHome);
      await page.locator("#trial-search").fill(topic);
      const card=page.locator(".trial-topic").filter({has:page.locator('[data-trial-topic="'+topic+'"]')});
      await card.locator(".trial-resources summary").click();
      const outward=registry.appUrl(route,topic),inward=registry.dbUrl(route,topic);
      assert.equal(await card.locator('[data-resource-step="'+route+'"]').getAttribute("href"),outward);
      await Promise.all([page.waitForURL(outward),card.locator('[data-resource-step="'+route+'"]').press("Enter")]);
      assert.equal(await page.locator("#stage-title").textContent(),title);
      await Promise.all([page.waitForURL(inward),page.locator(".lesson-db a").tap()]);
      await page.waitForFunction(id=>document.querySelector("#topic")?.value===id,topic);
    }
    console.log(trips.length+" real trial/app round trips at 320px");
    if(feedbackRoot){
      for(const url of [appHome+"#area-measure/1",trialHome]) {
        await page.goto(url);
        await page.getByRole("button",{name:/先生向け.*ご意見/}).tap();
        const dialog=page.getByRole("dialog");
        await dialog.waitFor();
        await page.keyboard.press("Escape");
        await dialog.waitFor({state:"hidden"});
      }
    }
    await page.goto(appHome+"#parallel-shapes/1");
    await button("restart").tap();
    await page.locator("#audio-settings summary").click();
    await page.locator("#effects-setting").check();
    await page.waitForFunction(()=>qa.tones.length>0);
    const touchTone=await page.evaluate(()=>qa.tones[0]);
    await finishIntro("parallel-shapes");
    await answer(courses["parallel-shapes"].stages[0].questions[0]);
    await page.waitForFunction(touch=>qa.tones.some(tone=>tone!==touch),touchTone);
    for(const width of [390,1024]) {
      await page.setViewportSize({width,height:840});
      await page.goto(appHome+"#area-measure/7");
      assert.ok(await noOverflow());
    }
    assert.deepEqual(errors,[]);
    assert.deepEqual(mutations,[]);
    console.log("Passed touch, keyboard, H1–H4, retry log, resume, audio calls and narrow layout checks.");
  } finally {
    await browser.close();
  }
}
main().catch(error=>{console.error(error);process.exitCode=1;});
