"use strict";

const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const {chromium}=require(process.env.PLAYWRIGHT_MODULE || "playwright");
const courses={"line-graph":require("../grade-four-line-graph.js")};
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
          if(["g4-connect","g4-interval"].includes(step.kind)) document.querySelector('[data-'+step.kind+'="'+step.answer+'"]').dispatchEvent(new MouseEvent("click",{bubbles:true}));
          else if(step.options) document.querySelector("#g4next-option-"+step.answer).click();
          else if(step.kind==="g4-plot") document.querySelector('[data-g4-plot="'+step.answer+'"]').dispatchEvent(new MouseEvent("click",{bubbles:true}));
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
        await solve(stage.build(seed,stage.selectInterval?{}:undefined));
        await button("next").click();
        solved++;
      }
      assert.ok(await fits(),route);
      assert.match(await page.locator("#app").innerText(),/自分で できた 3問/);
    }
    console.log(models+" guided introductions and "+solved+" new first-attempt problems");
    async function showWork(route){
      // These assertions use the original sequence and its exact numeric fixtures.
      // The replay button now intentionally navigates to a varied ?run set.
      await page.goto(appHome+"#home");
      await page.evaluate(unit=>localStorage.removeItem("sansu-hitotsuzutsu-"+unit+"-v1"),route.split("/")[0]);
      await go(route);
      await button("trace").waitFor();
      await page.evaluate(()=>{for(let btn; (btn=document.querySelector("#g4next-trace"));) btn.click();});
      await button("next").tap();
    }
    const graph=courses["line-graph"];
    await showWork("line-graph/2");
    const drawing=graph.stages[1].build(1);
    const first=drawing.steps[0];
    assert.equal(await button("range").count(),0);
    const points=page.locator("[data-g4-plot]");
    await points.first().press("ArrowUp");
    await points.nth(1).press("Enter");
    assert.equal(await points.nth(1).getAttribute("aria-pressed"),"true");
    const selected=page.locator('[data-g4-plot="'+first.answer+'"]');
    await selected.tap();
    assert.equal(await selected.getAttribute("aria-pressed"),"true");
    await save("line-graph-plot-320");
    await page.reload();
    assert.equal(await selected.getAttribute("aria-pressed"),"true");
    await button("check").tap();
    assert.equal(await page.locator(".series-a-point").count(),1);
    assert.equal(await page.locator(".series-a").count(),0);
    for(const plot of drawing.steps.slice(1,4)){
      await page.locator('[data-g4-plot="'+plot.answer+'"]').tap();
      await button("check").tap();
    }
    assert.equal(await page.locator(".series-a-point").count(),4);
    assert.equal(await page.locator(".series-a").count(),0);
    await page.locator('[data-g4-connect="0"]').focus();
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("Enter");
    await page.locator('[data-g4-connect="0"]').tap();
    assert.equal(await page.locator(".preview-link").count(),1);
    await button("check").tap();
    assert.equal(await page.locator(".series-a").count(),1);
    await solve({steps:drawing.steps.slice(5)});
    assert.equal(await page.locator(".series-a").count(),3);
    await save("line-graph-drawn-320");

    await showWork("line-graph/7");
    const broken=graph.stages[6].build(1);
    assert.equal(await page.locator(".axis-cut").count(),2);
    assert.equal(await page.locator(".carry-help").count(),0);
    await button("value").fill("0");
    await button("value").press("Enter");
    await button("hint").tap();
    await button("more").tap();
    await button("more").tap();
    await button("more").tap();
    assert.match(await button("help").innerText(),/べつの 問題の 見本/);
    await button("hint").tap();
    assert.equal(await button("value").inputValue(),"0");
    await solve(broken);
    await save("line-graph-axis-break-320");
    await button("next").tap();
    await solve(graph.stages[6].build(4));
    await button("next").tap();
    const firstTry=await page.evaluate(()=>JSON.parse(localStorage.getItem("sansu-hitotsuzutsu-line-graph-v1"))[6].results[0]);
    assert.deepEqual(firstTry,{first:{kind:"supported",level:4,wrong:true},retry:{kind:"independent",level:0,wrong:false}});

    await showWork("line-graph/8");
    const view=page.locator(".g4line-chart");
    const sameData=await view.getAttribute("aria-label");
    const before=await view.locator(".series-a-point").first().getAttribute("cy");
    await button("option-1").tap();
    assert.notEqual(await view.locator(".series-a-point").first().getAttribute("cy"),before);
    assert.equal(await view.getAttribute("aria-label"),sameData);
    await button("check").tap();
    await button("hint").tap();
    await button("more").tap();
    assert.equal(await view.locator(".reading-pair").count(),1);
    await save("line-graph-scale-320");

    await showWork("line-graph/9");
    assert.equal(await page.locator(".series-b").count(),3);
    assert.equal(await page.locator(".series-b-point").count(),4);
    await showWork("line-graph/10");
    const table=graph.stages[9].build(1);
    await button("option-"+table.steps[0].answer).tap();
    await button("check").tap();
    await button("option-"+table.steps[1].answer).tap();
    await button("check").tap();
    assert.equal(await page.locator(".g4line-tokens .active-slot").count(),table.steps[2].answer);
    await save("line-graph-classification-320");

    await page.goto(appHome+"#grade/4");
    await page.locator('[data-unit="grade-four-review"] a').tap();
    const entry=page.locator(".g4review-form input");
    await entry.waitFor();
    assert.equal(await page.locator(".carry-help").count(),0);
    await entry.fill("21");
    await entry.press("Enter");
    await entry.fill("1");
    await entry.press("Enter");
    await page.locator("#g4review-skip").tap();
    await page.reload();
    assert.match(await page.locator(".carry-progress").textContent(),/4 \/ 6問/);
    await entry.fill("8");
    await entry.press("Enter");
    await entry.fill("２ ００００ ００１５ ００００");
    await entry.press("Enter");
    await page.locator("#g4review-skip").tap();
    assert.equal(await page.getByText("自分で できた",{exact:false}).count(),3);
    assert.equal(await page.locator(".g4review-list a").count(),3);
    await save("grade-four-review-result-320");
    await page.locator('.g4review-list a[href="#angle-size/4"]').tap();
    await page.locator("#stage-title").waitFor();
    assert.match(page.url(),/#angle-size\/4$/);
    await go("grade-four-review");
    await page.locator("#g4review-restart").tap();
    await entry.waitFor();
    assert.notEqual(await page.locator("#g4review-prompt").textContent(),"279 ÷ 13 の 商は いくつですか。");

    await showWork("line-graph/13");
    const relation=graph.stages[12].build(1);
    const [follow,gain,rule,verify]=relation.steps;
    const activePoint=page.locator(".g4line-chart .preview-point");
    const firstPoint=await activePoint.getAttribute("cx");
    await button("range").tap();
    await button("range").press("Home");
    for(let i=0;i<follow.answer;i++) await button("range").press("ArrowRight");
    assert.notEqual(await activePoint.getAttribute("cx"),firstPoint);
    await button("check").tap();
    await button("value").fill(String(gain.answer));
    await button("value").press("Enter");
    assert.equal(await page.locator(".g4line-chart .reading-pair").count(),0);
    await button("option-"+((rule.answer+1)%rule.options.length)).tap();
    await button("check").tap();
    await button("hint").tap();
    await button("more").tap();
    assert.equal(await page.locator(".g4line-chart .reading-pair").count(),1);
    await save("line-graph-relation-hint-320");
    await button("more").tap();
    await button("more").tap();
    assert.match(await button("help").innerText(),/べつの 問題の 見本/);
    await button("hint").tap();
    await button("option-"+rule.answer).tap();
    await button("check").tap();
    await button("value").fill(String(verify.answer));
    await button("value").press("Enter");
    await button("next").tap();
    await solve(graph.stages[12].build(4));
    await button("next").tap();
    const relationRecord=await page.evaluate(()=>JSON.parse(localStorage.getItem("sansu-hitotsuzutsu-line-graph-v1"))[12].results[0]);
    assert.deepEqual(relationRecord,{first:{kind:"supported",level:4,wrong:true},retry:{kind:"independent",level:0,wrong:false}});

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
    if(feedbackRoot) for(const url of [appHome+"#line-graph/1",trialHome]) {
      await page.goto(url);
      await page.getByRole("button",{name:/先生向け.*ご意見/}).tap();
      const dialog=page.getByRole("dialog");
      await dialog.waitFor();
      await page.keyboard.press("Escape");
      await dialog.waitFor({state:"hidden"});
    }
    for(const width of [390,1024]){
      await page.setViewportSize({width,height:880});
      await go("line-graph/9");
      assert.ok(await fits());
    }
    await showWork("line-graph/1");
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
