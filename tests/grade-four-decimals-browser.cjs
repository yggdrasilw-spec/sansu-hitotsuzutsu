"use strict";

const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const {chromium}=require(process.env.PLAYWRIGHT_MODULE || "playwright");
const decimal=require("../grade-four-decimals.js");
const courses={"decimal-place":decimal.place,"grade-four-decimal-add-sub":decimal.arithmetic};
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
          else if(step.kind==="dec-fill") {
            for(const cell of [...document.querySelectorAll("[data-paint-cell]")].slice(0,step.answer)) cell.click();
          }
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
      await page.goto(appHome+"#home");
      await page.evaluate(unit=>localStorage.removeItem("sansu-hitotsuzutsu-"+unit+"-v1"),route.split("/")[0]);
      await go(route);
      await button("trace").waitFor();
      await page.evaluate(()=>{for(let btn; (btn=document.querySelector("#g4next-trace"));) btn.click();});
      await button("next").tap();
    }
    const full=value=>String(value).replace(/[0-9.]/g,c=>String.fromCharCode(c.charCodeAt(0)+0xfee0));
    await showWork("decimal-place/2");
    const split=decimal.place.stages[1].build(1);
    const fill=page.locator("[data-paint-cell]");
    for(let i=0;i<split.steps[0].answer;i++) await fill.nth(i).tap();
    assert.equal(await page.locator('[data-paint-cell][aria-pressed="true"]').count(),split.steps[0].answer);
    assert.equal(await button("range").count(),0);
    assert.equal(await button("help").count(),0);
    await save("decimal-partition-320");
    await button("check").tap();
    await solve({steps:split.steps.slice(1)});

    await showWork("decimal-place/4");
    const zero=decimal.place.stages[3].build(1);
    await button("value").fill("０");
    await button("value").press("Enter");
    const [whole,fraction]=zero.steps[1].answer.split(".");
    const wrong=whole+"."+fraction.replaceAll("0","");
    await button("value").fill(wrong);
    await button("value").press("Enter");
    assert.match(await page.locator(".carry-status").textContent(),/ない 位も 0/);
    await button("hint").tap();
    await button("more").tap();
    await button("more").tap();
    await button("more").tap();
    assert.match(await button("help").innerText(),/べつの 問題の 見本/);
    await button("hint").tap();
    await page.reload();
    assert.equal(await button("value").inputValue(),wrong);
    await save("decimal-interior-zero-320");
    await button("value").fill(full(zero.steps[1].answer)+"０");
    await button("value").press("Enter");
    await button("next").tap();
    await solve(decimal.place.stages[3].build(4));
    await button("next").tap();
    const record=await page.evaluate(()=>JSON.parse(localStorage.getItem("sansu-hitotsuzutsu-decimal-place-v1"))[3].results[0]);
    assert.deepEqual(record,{first:{kind:"supported",level:4,wrong:true},retry:{kind:"independent",level:0,wrong:false}});

    await showWork("decimal-place/6");
    const exchange=decimal.place.stages[5].build(1);
    const chunks=page.locator(".g4dec-blocks span");
    assert.equal(await chunks.count(),exchange.model.n);
    await button("option-1").tap();
    await button("check").tap();
    assert.equal(await chunks.count(),exchange.model.n-1);
    assert.equal(await page.locator(".g4dec-strip .filled").count(),10);
    await save("decimal-exchange-320");

    await showWork("grade-four-decimal-add-sub/1");
    const alignment=decimal.arithmetic.stages[0].build(1);
    await button("option-2").tap();
    const off=await page.locator(".g4dec-row.lower .decimal-boundary").evaluate(dot=>dot.offsetLeft);
    await button("option-1").tap();
    const on=await page.locator(".g4dec-row.lower .decimal-boundary").evaluate(dot=>dot.offsetLeft);
    assert.notEqual(off,on);
    await button("check").tap();
    assert.match(await page.locator(".g4dec-note").last().innerText(),/位置が そろいました/);
    await solve({steps:alignment.steps.slice(1)});

    await showWork("grade-four-decimal-add-sub/6");
    const borrow=decimal.arithmetic.stages[5].build(1);
    const transfers=borrow.steps.filter(step=>step.event?.type==="borrow");
    assert.equal(transfers.length,3);
    for(const step of transfers){
      await button("option-"+step.answer).tap();
      await button("check").tap();
      assert.match(await page.locator(".g4dec-board").textContent(),/10/);
    }
    assert.ok((await page.locator(".g4dec-board b").allTextContents()).includes("9"));
    await save("decimal-borrow-through-zero-320");
    await solve({steps:borrow.steps.slice(3)});

    await showWork("grade-four-decimal-add-sub/7");
    const tail=decimal.arithmetic.stages[6].build(1).steps;
    for(const step of tail.slice(0,-1)){
      if(step.options) await button("option-"+step.answer).tap();
      else await button("value").fill(String(step.answer));
      await button("check").tap();
    }
    const final=tail.at(-1).answer;
    await button("value").fill(final+"0");
    await button("value").press("Enter");
    assert.ok(await button("next").isVisible());
    assert.deepEqual(await page.locator(".g4dec-row.result span").allTextContents(),["1","0","4","0"]);
    await save("decimal-trailing-zero-320");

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
    if(feedbackRoot) for(const url of [appHome+"#decimal-place/1",trialHome]) {
      await page.goto(url);
      await page.getByRole("button",{name:/先生向け.*ご意見/}).tap();
      const dialog=page.getByRole("dialog");
      await dialog.waitFor();
      await page.keyboard.press("Escape");
      await dialog.waitFor({state:"hidden"});
    }
    for(const width of [390,1024]){
      await page.setViewportSize({width,height:880});
      await go("grade-four-decimal-add-sub/8");
      assert.ok(await fits());
    }
    await showWork("decimal-place/1");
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
