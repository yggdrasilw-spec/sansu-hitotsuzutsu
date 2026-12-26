"use strict";

const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const {chromium}=require(process.env.PLAYWRIGHT_MODULE || "playwright");
const courses={"change-patterns":require("../grade-four-change.js"),"large-numbers":require("../grade-four-large.js")};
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
    await go("change-patterns/3");
    await button("restart").tap();
    await save("change-triangles-guide-320");
    await button("trace").focus();
    await page.keyboard.press("Enter");
    await page.reload();
    await button("trace").waitFor();
    await page.evaluate(()=>{for(let btn; (btn=document.querySelector("#g4next-trace"));) btn.click();});
    await button("next").tap();
    assert.equal(await button("help").count(),0);
    const change=courses["change-patterns"].stages[2];
    const task=change.build(1);
    const slider=button("range");
    assert.equal(await slider.getAttribute("min"),"1");
    assert.equal(await slider.inputValue(),String(task.model.start));
    await slider.press("ArrowRight");
    assert.equal(await slider.inputValue(),String(task.model.target));
    assert.equal(await page.locator(".g4track-art polygon").count(),task.model.target);
    await save("change-triangles-match-320");
    await button("check").tap();
    await button("value").fill(String(task.steps[1].answer+task.model.unit));
    await button("value").press("Enter");
    assert.match(await page.locator(".carry-status").textContent(),/外まわり/);
    await button("hint").tap();
    await button("more").tap();
    assert.ok(await page.locator(".g4track-art .shared").count());
    await button("more").tap();
    await button("more").tap();
    assert.match(await button("help").innerText(),/べつの 問題の 見本/);
    await button("hint").tap();
    assert.equal(await button("value").inputValue(),String(task.steps[1].answer+task.model.unit));
    await button("value").fill(String(task.steps[1].answer));
    await button("check").tap();
    await button("option-"+task.steps[2].answer).tap();
    await button("check").tap();
    await button("next").tap();
    await solve(change.build(4));
    await button("next").tap();
    await solve(change.build(2));
    await button("next").tap();
    await solve(change.build(3));
    await button("next").tap();
    const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem("sansu-hitotsuzutsu-change-patterns-v1"))[2]);
    assert.deepEqual(saved.results[0],{first:{kind:"supported",level:4,wrong:true},retry:{kind:"independent",level:0,wrong:false}});

    await go("large-numbers/1");
    await button("restart").tap();
    for(let i=0;i<3;i++)await button("trace").tap();
    await button("next").tap();
    await slider.press("ArrowRight");
    assert.equal(await page.locator(".g4track-bundles .packed").count(),1);
    await slider.press("ArrowRight");
    await slider.press("ArrowRight");
    await slider.press("ArrowRight");
    assert.equal(await page.locator(".g4track-bundles .packed").count(),4);
    await button("check").tap();

    await go("large-numbers/5");
    await button("restart").tap();
    await button("trace").tap();
    await button("next").tap();
    const write=courses["large-numbers"].stages[4].build(1).steps[0];
    assert.ok(BigInt(write.answer)>BigInt(Number.MAX_SAFE_INTEGER));
    await button("value").fill(String(BigInt(write.answer)+1n));
    await button("value").press("Enter");
    await button("next").waitFor({state:"hidden"});
    assert.match(await page.locator(".carry-status").textContent(),/まとまり/);
    const g=courses["large-numbers"].grouped(write.answer);
    const full=g.replace(/\d/g,c=>String.fromCharCode(0xff10+Number(c)));
    await button("value").fill(full);
    await page.reload();
    assert.equal(await button("value").inputValue(),full);
    await button("value").press("Enter");
    await button("next").waitFor();
    await save("large-exact-320");

    await go("large-numbers/13");
    await button("restart").tap();
    await page.evaluate(()=>{for(let btn; (btn=document.querySelector("#g4next-trace"));) btn.click();});
    await button("next").tap();
    const cards=courses["large-numbers"].stages[12].build(1);
    for(const [i,step] of cards.steps.entries()){
      await button("option-"+step.answer).tap();
      assert.equal(await page.locator(".g4track-cards span").nth(i).textContent(),String(step.digit));
      await button("check").tap();
    }
    await button("next").waitFor();
    await save("large-cards-320");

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
    if(feedbackRoot) for(const url of [appHome+"#change-patterns/1",trialHome]) {
      await page.goto(url);
      await page.getByRole("button",{name:/先生向け.*ご意見/}).tap();
      const dialog=page.getByRole("dialog");
      await dialog.waitFor();
      await page.keyboard.press("Escape");
      await dialog.waitFor({state:"hidden"});
    }
    for(const width of [390,1024]){
      await page.setViewportSize({width,height:880});
      await go("large-numbers/11");
      assert.ok(await fits());
    }
    await go("change-patterns/1");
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
