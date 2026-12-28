"use strict";
const assert = require("node:assert/strict");
const {chromium} = require(process.env.PLAYWRIGHT_MODULE || "playwright");
const {pathToFileURL}=require("node:url");
const {resolve}=require("node:path");
const base=process.env.LESSON_URL || pathToFileURL(resolve(__dirname,"../index.html")).href;

(async()=>{
  const browser=await chromium.launch({channel:"chrome"});
  try {
    const p=await browser.newPage({viewport:{width:390,height:820},hasTouch:true,isMobile:true});
    await p.route(/^https?:/,r=>base.startsWith("https:")&&new URL(base).origin===new URL(r.request().url()).origin?r.continue():r.abort());
    await p.addInitScript(()=>{
      window.SpeechSynthesisUtterance=class { constructor(text){this.text=text;} };
      window.qaSpeech={spoken:[],current:null,maxConcurrent:0};
      Object.defineProperties(speechSynthesis,{
        getVoices:{value:()=>[{lang:"ja-JP",localService:true}]},
        speak:{value:utterance=>{
          const state=window.qaSpeech;
          if(state.current)state.maxConcurrent++;
          state.spoken.push(utterance.text);
          state.current=utterance;
        }},
        cancel:{value:()=>{window.qaSpeech.current=null;}},
      });
      window.qaEnd=()=>{
        const utterance=window.qaSpeech.current;
        window.qaSpeech.current=null;
        utterance?.onend();
      };
    });
    await p.goto(base+"#group/1");
    const id=name=>p.locator("#group-"+name);
    const spoken=()=>p.evaluate(()=>window.qaSpeech.spoken);
    const flush=()=>p.evaluate(()=>{ for(let i=0;i<20;i++) window.qaEnd(); });
    const reset=()=>p.evaluate(()=>{window.qaSpeech.spoken=[];});
    await p.locator("#audio-settings summary").tap();
    await p.locator("#speech-setting").check();
    await flush();
    await reset();
    for(let i=0;i<4;i++) {
      await id("left-"+i).tap();
      await id("right-"+i).tap();
    }
    assert.deepEqual(await spoken(),["いち"]);
    await p.evaluate(()=>window.qaEnd());
    await id("check").tap();
    assert.equal(await id("next").isVisible(),true);
    assert.deepEqual(await spoken(),["いち","に"]);
    await flush();
    assert.deepEqual((await spoken()).slice(0,4),["いち","に","さん","よん"]);
    assert.match((await spoken())[4],/できた/u);
    await id("next").tap();
    await id("show-mark").tap();
    await id("show-mark").tap();
    await id("begin-mark").tap();
    await flush();
    await reset();
    await id("left-1").tap();
    await id("left-1").tap();
    await id("left-3").press("Enter");
    await flush();
    assert.deepEqual(await spoken(),["いち","に"]);
    await id("undo").tap();
    await id("left-3").tap();
    await flush();
    assert.deepEqual(await spoken(),["いち","に","に"]);
    await id("left-0").tap();
    assert.equal((await spoken()).at(-1),"さん");
    if(!(await p.locator("#audio-settings").evaluate(el=>el.open)))await p.locator("#audio-settings summary").tap();
    await p.locator("#speech-setting").uncheck();
    assert.equal(await p.evaluate(()=>window.qaSpeech.current),null);
    await id("left-2").tap();
    await flush();
    assert.equal((await spoken()).at(-1),"さん");
    await p.locator("#speech-setting").check();
    await flush();
    await id("left-4").tap();
    await id("left-6").tap();
    await p.locator('a[href="#group"]').first().tap();
    await p.locator(".group-menu").waitFor();
    assert.equal((await spoken()).includes("ろく"),false);
    assert.equal(await p.evaluate(()=>window.qaSpeech.maxConcurrent),0);
    console.log("One-to-one narration: pair, fast taps, keyboard, duplicate, undo, setting, cancellation on leaving");
  } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
