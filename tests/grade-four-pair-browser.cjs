"use strict";

const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const {chromium}=require(process.env.PLAYWRIGHT_MODULE || "playwright");
const courses={multiples:require("../grade-four-multiples.js"),"calculation-rules":require("../grade-four-calculation.js")};
const registry=require("../db-links.js");
const [trialRoot,trialOverlay,feedbackRoot,screenshotRoot]=process.argv.slice(2);
const appRoot=path.resolve(__dirname,"..");
const routes=registry.exerciseSteps.filter(([route])=>Object.hasOwn(courses,route.split("/")[0]));
const appHome=new URL("./",registry.appUrl(routes[0][0],routes[0][2])).href;
const trialHome=new URL("./",registry.dbUrl(routes[0][0])).href;
const feedbackHome=new URL("../sonohoka/edu-feedback/v1/",appHome).href;
const mime={".html":"text/html; charset=utf-8",".js":"application/javascript; charset=utf-8",
  ".mjs":"application/javascript; charset=utf-8",".css":"text/css; charset=utf-8",".json":"application/json",".png":"image/png"};

async function main(){
  assert.ok(trialRoot && trialOverlay,"Pass trial base docs and candidate overlay paths");
  const browser=await chromium.launch({channel:"chrome"});
  try {
    const context=await browser.newContext({viewport:{width:320,height:880},hasTouch:true});
    const errors=[],mutations=[];
    const payloads=new Map();
    context.on("request",req=>{if(!["GET","HEAD","OPTIONS"].includes(req.method()))mutations.push(req.method());});
    await context.route("**/*",route=>{
      const url=new URL(route.request().url());
      const base=[appHome,trialHome,feedbackHome].find(b=>url.href.startsWith(b));
      if (!base || route.request().method()!=="GET") return route.abort();
      const name=url.pathname.slice(new URL(base).pathname.length)||"index.html";
      if (!/^[\w.-]+(?:\/[\w.-]+)*$/.test(name)||name.split("/").includes("..")) return route.abort();
      const local=path.join(trialOverlay,name);
      const file=base===appHome ? path.join(appRoot,name) : base===trialHome ?
        (fs.existsSync(local) ? local : path.join(trialRoot,name)) : feedbackRoot && path.join(feedbackRoot,name);
      if (!file) return route.abort();
      if (!payloads.has(file)) payloads.set(file,fs.existsSync(file) ? fs.readFileSync(file) : null);
      const body=payloads.get(file);
      return body ? route.fulfill({body,contentType:mime[path.extname(name)]}) : route.abort();
    });
    await context.addInitScript(()=>{
      window.qa={speech:[],tones:[]};
      Object.defineProperty(window,"speechSynthesis",{value:{
        getVoices:()=>[{lang:"ja-JP",localService:true}],
        speak(u){qa.speech.push(u.text);u.onend?.();},cancel(){},
      }});
      window.SpeechSynthesisUtterance=class{constructor(text){this.text=text;}};
      window.AudioContext=class{
        constructor(){this.state="running";this.currentTime=0;}
        createGain(){return {gain:{setValueAtTime(){},exponentialRampToValueAtTime(){}},connect(){},disconnect(){}};}
        createOscillator(){return {frequency:{},connect(node){return node;},start(){qa.tones.push(this.frequency.value);},stop(){}};}
      };
    });
    const page=await context.newPage();
    page.on("pageerror",e=>errors.push(e.message));
    page.setDefaultTimeout(60000);
    page.setDefaultNavigationTimeout(60000);
    const button=action=>page.locator("#g4next-"+action);
    async function go(route){
      await page.goto(appHome+"#"+route,{waitUntil:"commit"});
      await page.locator("#stage-title").waitFor();
    }
    const fits=()=>page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth);
    const save=async name=>{if(screenshotRoot) await page.screenshot({path:path.join(screenshotRoot,name+".png"),fullPage:true});};
    const solve=async task=>{
      await page.evaluate(steps=>{
        for(const step of steps) {
          if(step.options) document.querySelector("#g4next-option-"+step.answer).click();
          else {
            const input=document.querySelector(step.range?"#g4next-range":"#g4next-value");
            input.value=step.answer;
            input.dispatchEvent(new Event("input",{bubbles:true}));
          }
          document.querySelector("#g4next-check").click();
        }
      },task.steps);
      await button("next").waitFor();
    };
    let solved=0,models=0;
    for(const [route,title] of routes) {
      await go(route);
      await page.waitForFunction(wanted=>document.querySelector("#stage-title")?.textContent===wanted,title);
      assert.equal(await page.locator("#stage-title").textContent(),title);
      const [unit,index]=route.split("/");
      const stage=courses[unit].stages[Number(index)-1];
      if(!stage.solo) {
        await page.evaluate(()=>{for(let btn; (btn=document.querySelector("#g4next-trace"));) btn.click();});
        await button("next").click();
        models++;
      } else assert.equal(await button("trace").count(),0);
      for(let seed=1;seed<=3;seed++){
        await solve(stage.build(seed));
        await button("next").click();
        solved++;
      }
      assert.ok(await fits(),route);
      assert.match(await page.locator("#app").innerText(),/自分で できた 3問/);
    }
    console.log(models+" guided introductions and "+solved+" new first-attempt problems");
    await go("multiples/1");
    await button("restart").tap();
    await save("multiple-basis-guide-320");
    await button("trace").focus();
    await page.keyboard.press("Enter");
    await page.reload();
    await button("trace").waitFor();
    await page.evaluate(()=>{for(let btn; (btn=document.querySelector("#g4next-trace"));) btn.click();});
    await button("next").tap();
    assert.equal(await button("help").count(),0);
    const reference=courses.multiples.stages[0];
    const task=reference.build(1);
    const miss=1-task.steps[0].answer;
    await button("option-"+miss).tap();
    await button("check").tap();
    assert.match(await page.locator(".carry-status").textContent(),/もとに する 量/);
    await button("hint").tap();
    await button("more").tap();
    await button("more").tap();
    await button("more").tap();
    assert.match(await button("help").innerText(),/べつの 問題の 見本/);
    await button("hint").tap();
    assert.equal(await button("option-"+miss).getAttribute("aria-pressed"),"true");
    await solve(task);
    await button("next").tap();
    await solve(reference.build(4));
    await button("next").tap();
    await solve(reference.build(2));
    await button("next").tap();
    await solve(reference.build(3));
    await button("next").tap();
    const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem("sansu-hitotsuzutsu-multiples-v1"))[0]);
    assert.deepEqual(saved.results[0],{first:{kind:"supported",level:4,wrong:true},retry:{kind:"independent",level:0,wrong:false}});

    await go("multiples/3");
    await button("restart").tap();
    await button("trace").tap();
    await button("trace").tap();
    await button("next").tap();
    const slider=button("range");
    await slider.press("ArrowRight");
    assert.equal(await slider.getAttribute("aria-valuetext"),"1つ");
    await slider.press("ArrowRight");
    await page.reload();
    assert.equal(await slider.inputValue(),"2");
    assert.equal(await page.locator(".g4pair-track i").count(),1);
    await save("multiple-tapes-320");

    await go("calculation-rules/11");
    await button("restart").tap();
    await page.evaluate(()=>{for(let btn; (btn=document.querySelector("#g4next-trace"));) btn.click();});
    await button("next").tap();
    const box=await slider.boundingBox();
    await page.touchscreen.tap(box.x+box.width*.35,box.y+box.height/2);
    assert.ok(Number(await slider.inputValue())>0);
    await slider.press("ArrowRight");
    assert.ok(await page.locator(".g4pair-array .boundary").count());
    await save("calculation-distribute-320");

    await go("calculation-rules/8");
    await button("restart").tap();
    await button("trace").tap();
    await button("trace").tap();
    await button("next").tap();
    await button("option-0").tap();
    await button("check").click();
    assert.equal(await button("value").getAttribute("inputmode"),"decimal");
    await button("keys").tap();
    for(const id of ["key-1","key-3","key-dot","key-4"])await button(id).tap();
    assert.equal(await button("value").inputValue(),"13.4");
    await button("value").press("Enter");
    await button("next").waitFor();

    await go("calculation-rules/2");
    await button("restart").tap();
    await page.evaluate(()=>{for(let btn; (btn=document.querySelector("#g4next-trace"));) btn.click();});
    await button("next").tap();
    await button("option-1").tap();
    assert.equal(await page.locator(".g4pair-sub.focus").count(),1);
    await save("calculation-priority-320");

    const trips=routes.flatMap(([route,title,...topics])=>topics.map(topic=>[route,title,topic]));
    for(const [route,title,topic] of trips){
      await page.goto(trialHome,{waitUntil:"domcontentloaded"});
      await page.locator("#trial-search").fill(topic);
      const card=page.locator(".trial-topic").filter({has:page.locator('[data-trial-topic="'+topic+'"]')});
      await card.locator(".trial-resources summary").click();
      const link=card.locator('[data-resource-step="'+route+'"]');
      assert.equal(await link.getAttribute("href"),registry.appUrl(route,topic));
      await Promise.all([page.waitForURL(registry.appUrl(route,topic),{waitUntil:"commit"}),link.press("Enter")]);
      await page.waitForFunction(wanted=>document.querySelector("#stage-title")?.textContent===wanted,title);
      assert.equal(await page.locator("#stage-title").textContent(),title);
      await Promise.all([page.waitForURL(registry.dbUrl(route,topic),{waitUntil:"commit"}),page.locator(".lesson-db a").tap()]);
      await page.waitForFunction(id=>document.querySelector("#topic")?.value===id,topic);
    }
    console.log(trips.length+" actual trial-to-lesson round trips");
    if(feedbackRoot) for(const url of [appHome+"#multiples/1",trialHome]) {
      await page.goto(url);
      await page.getByRole("button",{name:/先生向け.*ご意見/}).tap();
      const dialog=page.getByRole("dialog");
      await dialog.waitFor();
      await page.keyboard.press("Escape");
      await dialog.waitFor({state:"hidden"});
    }
    for(const width of [390,1024]){
      await page.setViewportSize({width,height:880});
      await go("calculation-rules/11");
      assert.ok(await fits());
    }
    await go("multiples/1");
    await button("restart").tap();
    await page.locator("#read-aloud").click();
    await page.waitForFunction(()=>qa.speech.length>0);
    await page.locator("#audio-settings summary").click();
    await page.locator("#effects-setting").check();
    await page.waitForFunction(()=>qa.tones.length>0);
    assert.deepEqual(errors,[]);
    assert.deepEqual(mutations,[]);
    console.log("Touch, keyboard, retries, H1–H4, resume, mocked audio, both teacher entries and three viewport widths passed.");
  } finally { await browser.close(); }
}
main().catch(error=>{console.error(error);process.exitCode=1;});
