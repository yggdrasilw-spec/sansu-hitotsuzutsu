"use strict";

const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const {chromium}=require(process.env.PLAYWRIGHT_MODULE || "playwright");
const bridge=require("../grade-four-concept-bridges.js");
const courses={"concept-bridges":bridge};
const reused={
  "change-patterns/2":[require("../grade-four-change.js").stages[1],"tb-m-covariation"],
  "calculation-rules/6":[require("../grade-four-calculation.js").stages[5],"tb-x-all-model"],
  "area-measure/3":[require("../grade-four-data.js").courses["area-measure"].stages[2],"tb-x4-formula"],
};
const registry=require("../db-links.js");
const [trialRoot,trialOverlay,feedbackRoot,screenshotRoot]=process.argv.slice(2);
const appRoot=path.resolve(__dirname,"..");
const routes=registry.exerciseSteps.filter(([route])=>Object.hasOwn(courses,route.split("/")[0]));
const reusedRoutes=registry.exerciseSteps.filter(([route])=>Object.hasOwn(reused,route))
  .map(([route,title,...topics])=>[route,title,topics.find(id=>id===reused[route][1])]);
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
      try { await page.locator("#stage-title").waitFor(); } catch(error) { throw new Error(route+" "+JSON.stringify({errors,hash:new URL(page.url()).hash}),{cause:error}); }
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
      assert.ok(await button("next").isVisible(),await page.locator("#g4next-prompt").textContent());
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
    async function showWork(route){
      await go(route);
      await button("restart").tap();
      await page.evaluate(()=>{for(let b; (b=document.querySelector("#g4next-trace"));)b.click();});
      await button("next").tap();
    }
    async function number(step){
      await button("value").fill(String(step.answer));
      await button("value").press("Enter");
    }
    const slider=button("range");
    async function slide(n){
      await slider.press("Home");
      for(let j=Number(await slider.getAttribute("min"));j<n;j++) await slider.press("ArrowRight");
    }
    await showWork("concept-bridges/1");
    const grid=bridge.stages[0].build(1);
    const cells=page.locator(".g4bridge-grid").last().locator("span");
    const [leftGrid,rightGrid]=await page.locator('.g4bridge-grid').all();
    const left=await leftGrid.boundingBox(),right=await rightGrid.boundingBox();
    assert.ok(left.x+left.width<right.x,'the two rectangles must stay side by side at 320px');
    await slider.tap();
    assert.equal(await cells.count(),grid.model.width*Number(await slider.inputValue()));
    await slide(grid.model.before);
    assert.equal(await cells.count(),grid.model.width*grid.model.before);
    assert.equal(await page.locator(".g4bridge-hint").count(),0);
    await button("check").tap();
    await button("hint").tap();
    await button("more").tap();
    assert.equal(await page.locator(".g4bridge-mark").count(),2*grid.model.width);
    await save("grade-four-bridge-rows-320");
    await button("more").tap();
    await button("more").tap();
    assert.match(await button("help").innerText(),/べつの 問題の 見本/);
    await button("hint").tap();
    await page.reload();
    await slider.waitFor();
    assert.equal(await slider.inputValue(),String(grid.model.before));
    await slide(grid.model.after);
    assert.equal(await cells.count(),grid.model.width*grid.model.after);
    await button("check").tap();
    for(const step of grid.steps.slice(1,-1)){
      await button("option-"+step.answer).tap();
      await button("check").tap();
    }
    await number(grid.steps.at(-1));
    await button("next").tap();
    await solve(bridge.stages[0].build(4));
    await button("next").tap();
    const record=await page.evaluate(()=>JSON.parse(localStorage.getItem("sansu-hitotsuzutsu-concept-bridges-v1"))[0].results[0]);
    assert.deepEqual(record,{first:{kind:"supported",level:4,wrong:true},retry:{kind:"independent",level:0,wrong:false}});

    await showWork("concept-bridges/2");
    assert.equal(await page.locator(".g4bridge-hint").count(),0);
    const symbols=bridge.stages[1].build(1);
    await slide(symbols.steps[0].answer);
    assert.equal(await page.locator(".g4bridge-mark").count(),symbols.steps[0].answer);
    await button("check").tap();
    await button("option-"+symbols.steps[1].answer).tap();
    await button("check").tap();
    await number(symbols.steps[2]);
    await save("grade-four-bridge-symbols-320");

    await showWork("concept-bridges/3");
    const check=bridge.stages[2].build(1);
    await button("option-"+check.steps[0].answer).tap();
    await button("check").tap();
    assert.equal(await page.locator(".g4bridge-bag").count(),0);
    await button("hint").tap();
    await button("more").tap();
    assert.equal(await page.locator(".g4bridge-bag").count(),check.model.group);
    await save("grade-four-bridge-inverse-320");
    await button("option-"+check.steps[1].answer).tap();
    await button("check").tap();
    await number(check.steps[2]);
    await button("option-"+check.steps[3].answer).tap();
    await button("check").tap();
    await number(check.steps[4]);
    assert.ok(await button("next").isVisible());

    for(const [route,title] of reusedRoutes){
      await go(route);
      await page.waitForFunction(wanted=>document.querySelector("#stage-title")?.textContent===wanted,title);
      const [stage]=reused[route];
      if(route==="area-measure/3"){
        const question=stage.questions[0];
        assert.equal(question.answer,question.picture.width*question.picture.height);
        await page.locator("#g4-value").fill(String(question.answer));
        await page.locator("#g4-value").press("Enter");
        assert.ok(await page.locator("#g4-next").isVisible());
      } else {
        await page.evaluate(()=>{for(let b;(b=document.querySelector("#g4next-trace"));)b.click();});
        await button("next").tap();
        await solve(stage.build(1));
      }
    }
    console.log(reusedRoutes.length+" existing stage operation checks");

    const trips=routes.concat(reusedRoutes).flatMap(([route,title,...topics])=>topics.map(topic=>[route,title,topic]));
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
    if(feedbackRoot) for(const url of [appHome+"#concept-bridges/1",trialHome]) {
      await page.goto(url);
      await page.getByRole("button",{name:/先生向け.*ご意見/}).tap();
      const dialog=page.getByRole("dialog");
      await dialog.waitFor();
      await page.keyboard.press("Escape");
      await dialog.waitFor({state:"hidden"});
    }
    for(const width of [390,1024]){
      await page.setViewportSize({width,height:880});
      await go("concept-bridges/3");
      assert.ok(await fits());
    }
    await go("concept-bridges/2");
    if(await button("restart").count()) await button("restart").tap();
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
