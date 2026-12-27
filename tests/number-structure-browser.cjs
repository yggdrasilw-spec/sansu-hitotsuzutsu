"use strict";

const assert = require("node:assert/strict");
const path = require("node:path");
const {pathToFileURL} = require("node:url");
const {chromium} = require(process.env.PLAYWRIGHT_MODULE || "playwright");
const {courses} = require("../number-structure-data.js");
const registry = require("../db-links.js");
const url = pathToFileURL(path.resolve(process.argv[2] || path.join(__dirname,"../index.html"))).href;
const evidence = process.env.QA_SCREENSHOTS;

async function run() {
  const browser = await chromium.launch({channel:process.env.QA_BROWSER || "chrome"});
  try {
    const context = await browser.newContext({viewport:{width:320,height:844},hasTouch:true});
    await context.route("**/*",route=>{
      const req = route.request();
      return req.url().startsWith("file:")&&req.method()==="GET" ? route.continue() : route.abort();
    });
    await context.addInitScript(()=>{
      window.qa={voices:[],tones:[]};
      Object.defineProperty(window,"speechSynthesis",{value:{
        getVoices:()=>[{lang:"ja-JP",localService:true}],
        speak(u){qa.voices.push(u.text);u.onend?.();},cancel(){},
      }});
      window.SpeechSynthesisUtterance=class{constructor(text){this.text=text;}};
      window.AudioContext=class{
        constructor(){this.state="running";this.currentTime=0;}
        createGain(){return {gain:{setValueAtTime(){},exponentialRampToValueAtTime(){}},connect(){},disconnect(){}};}
        createOscillator(){return {frequency:{},connect(node){return node;},start(){qa.tones.push(this.frequency.value);},stop(){}};}
      };
    });
    const page = await context.newPage();
    page.setDefaultTimeout(12000);
    const cdp = await context.newCDPSession(page);
    const errors = [];
    page.on("pageerror",e=>errors.push(e.message));
    const at = id=>page.locator("#ns-"+id);
    const go = hash=>page.goto(url+"#"+hash,{waitUntil:"domcontentloaded"});
    const press = id=>at(id).press("Enter");
    const fill = async value=>{ await at("value").fill(String(value)); await press("value"); };
    const saved = id=>page.evaluate(id=>JSON.parse(localStorage.getItem("sansu-hitotsuzutsu-"+id+"-v1")),id);
    async function shot(name) {
      if(evidence) await page.screenshot({path:path.join(evidence,name+".png"),fullPage:true});
    }
    async function sweep(range) {
      const nodes = [];
      for(const i of range){
        const target = at("mark-"+i);
        await target.scrollIntoViewIfNeeded();
        nodes.push(await target.boundingBox());
      }
      const points = nodes.map(r=>({x:r.x+r.width/2,y:r.y+r.height/2}));
      await cdp.send("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:[points[0]]});
      for(const point of points.slice(1)) await cdp.send("Input.dispatchTouchEvent",{type:"touchMove",touchPoints:[point]});
      await cdp.send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});
    }

    await go("home");
    assert.equal(await page.locator(".contents-grades a").count(),6);
    await go("grade/3");
    for(const id of Object.keys(courses)){
      const unit = page.locator('details[data-unit="'+id+'"]');
      await unit.locator("summary").tap();
      await unit.locator('a[href="#'+id+'/1"]').waitFor();
    }
    await go("large-division/1");
    await page.locator("#read-aloud").tap();
    await page.waitForFunction(()=>qa.voices.some(text=>text.includes("わる")&&text.includes("たば")));
    await page.locator("#audio-settings summary").tap();
    await page.locator("#effects-setting").check();
    await page.locator("#audio-settings summary").tap();
    await at("mark-0").tap();
    await page.reload({waitUntil:"domcontentloaded"});
    assert.equal((await saved("large-division"))[0].marked,1);
    await press("mark-2");
    assert.match(await at("status").textContent(),/順番/);
    await press("hint");
    await press("more");
    assert.equal(await page.locator(".ns-board [data-guide]").count(),1);
    await press("hint");
    await press("undo");
    assert.equal((await saved("large-division"))[0].marked,0);
    await page.waitForFunction(()=>qa.tones.length>0);

    let questions=0, decisions=0;
    for(const [id,course] of Object.entries(courses)){
      await go(id);
      assert.equal(await page.locator('a[href^="#'+id+'/"]').count(),course.stages.length);
      for(const [i,stage] of course.stages.entries()){
        const route = id+"/"+(i+1);
        await go(route);
        assert.equal(await page.locator("#stage-title").textContent(),stage.title);
        assert.equal(await page.locator(".lesson-db a").getAttribute("href"),registry.dbUrl(route,stage.topics[0]));
        for(const [j,row] of stage.rows.entries()){
          await page.setViewportSize({width:[320,390,1024][j%3],height:844});
          if(stage.solo) assert.equal(await page.locator("#ns-hint,.ns-place,.ns-strip,[data-guide]").count(),0);
          for(const q of row.steps){
            assert.equal(await at("prompt").textContent(),q.prompt,route+"/"+(j+1)+" "+row.key);
            assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),route+"/"+j);
            if(q.type==="model"){
              const p=q.model;
              let start=0;
              if(p.kind==="exchange" && i===0 && j===0) {
                await sweep([0,1,2,3]);
                assert.equal((await saved(id))[i].marked,4);
                start=4;
                await shot("g313-exchange");
              }
              if(p.kind==="lineWalk"&&j===0){
                await sweep([0,1,2]);
                assert.equal((await saved(id))[i].marked,3);
                start=3;
                await shot("g313-number-line");
              }
              if(p.kind==="power-shift"&&j===0){
                await press("mark-1");
                assert.match(await at("status").textContent(),/向き/);
                assert.equal((await saved(id))[i].marked,0);
              }
              for(let n=start;n<p.target;n++){
                const mark=p.kind==="power-shift"?Number(p.step<0):p.kind==="bundles"?n%p.divisor:n;
                if(n%2===0) await at("mark-"+mark).tap();
                else await press("mark-"+mark);
              }
              if(p.kind==="power-shift"){
                const answer=row.steps.at(-1).answer;
                const displayed=(await page.locator(".ns-place caption").textContent()).replaceAll(",","");
                assert.ok(displayed.endsWith(String(answer)));
                if(j===2){
                  await page.reload({waitUntil:"domcontentloaded"});
                  assert.equal((await saved(id))[i].marked,p.target);
                }
              }
              if(p.kind==="strip"&&j===0) await shot("g312-fraction");
              await press("model-check");
            } else if(q.type==="choice"){
              const position=q.labels.indexOf(q.answer);
              await at("option-"+position).tap();
              await press("choice-check");
            } else {
              if(id==="large-division"&&i===1&&j===0&&q.prompt.includes("全部")){
                await fill("4");
                assert.match(await at("status").textContent(),/もう一度/);
                await press("hint");
                await press("more");
                assert.ok(await page.locator(".ns-bundle-hint i").count()>0);
                await press("hint");
                await at("value").fill("");
                await press("keys");
                for(const c of String(q.answer)) await press("key-"+c);
                await press("check");
              } else {
                const dom = q.answer>=10000 ? q.answer.toLocaleString("en-US") : String(q.answer);
                const adapted = j%3===1 ? dom.replace(/[0-9,]/g,c=>String.fromCharCode(c.charCodeAt(0)+0xfee0)) : dom;
                await fill(adapted+(q.unit||""));
              }
            }
            decisions++;
          }
          await at("next").waitFor();
          await press("next");
          questions++;
        }
        assert.match(await at("prompt").textContent(),/おしまい/);
        if(stage.solo) assert.ok((await page.locator(".ns-lesson").innerText()).includes(stage.rows.length+"問／"+stage.rows.length+"問"));
      }
    }
    assert.deepEqual(errors,[]);
    assert.equal(questions,50);
    assert.equal(decisions,Object.values(courses).flatMap(c=>c.stages.flatMap(s=>s.rows.flatMap(r=>r.steps))).length);
    console.log(questions+" questions, "+decisions+" judgments, distinct solo results, full-width and keypad input, touch tracing, speech and cues");
  } finally { await browser.close(); }
}

run().catch(error=>{console.error(error);process.exitCode=1;});
