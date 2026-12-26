"use strict";

const assert=require("node:assert/strict");
const path=require("node:path");
const {pathToFileURL}=require("node:url");
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||"playwright");
const round=require("../grade-four-rounding.js").stages.at(-1);
const volume=require("../grade-five-data.js").courses["box-volume"].stages.at(-1);
const solid=require("../grade-five-solid-data.js");

(async()=>{
  const browser=await chromium.launch({channel:"chrome"});
  const context=await browser.newContext({viewport:{width:320,height:850},hasTouch:true});
  await context.route("https://**/*",route=>route.abort());
  const p=await context.newPage();
  const errors=[];
  p.on("pageerror",e=>errors.push(e.message));
  const file=pathToFileURL(path.resolve(__dirname,"../index.html")).href;
  const at=id=>p.locator("#"+id);
  const go=id=>p.goto(file+"#"+id,{waitUntil:"domcontentloaded"});
  const act=(id,touch)=>touch?at(id).tap():at(id).press("Enter");
  const fit=async()=>assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
  const view4=()=>p.evaluate(()=>JSON.parse(localStorage.getItem("sansu-hitotsuzutsu-rounding-v1"))[13]);
  const view5=()=>p.evaluate(()=>JSON.parse(localStorage.getItem("sansu-hitotsuzutsu-box-volume-v1"))[7]);

  async function answer4(steps,touch) {
    for(const q of steps) {
      if(q.options) await act("g4next-option-"+q.answer,touch);
      else await at("g4next-value").fill(String(q.answer));
      await act("g4next-check",touch);
      await fit();
    }
  }

  async function answer5(q,touch) {
    if(q.equation) await act("g5-check-choice-"+q.equation.choices.indexOf(q.equation.answer),touch);
    await at("g5-value").fill(String(q.answer)+(q.unit==="こ"?"":q.unit));
    if(touch) await p.locator('.g5-lesson button[type="submit"]').tap();
    else await at("g5-value").press("Enter");
    await fit();
  }

  try {
    await go("rounding/14");
    for(const seed of [1,2,3]){
      const touch=seed%2===1;
      const item=round.build(seed);
      const incorrect=(item.steps[0].answer+1)%item.steps[0].options.length;
      const originalInfo=await at("g4next-prompt").innerText();
      assert.equal(await at("g4next-hint").count(),0);
      await act("g4next-option-"+incorrect,touch);
      await act("g4next-check",touch);
      assert.equal(await at("g4next-prompt").innerText(),originalInfo);
      if(seed===1) {
        await p.reload({waitUntil:"domcontentloaded"});
        assert.equal(await at("g4next-option-"+incorrect).getAttribute("aria-pressed"),"true");
      }
      const firstMiss=(await view4()).firstMiss;
      assert.deepEqual(firstMiss,{kind:item.steps[0].kind,prompt:originalInfo,input:item.steps[0].options[incorrect]});
      await act("g4next-hint",touch);
      await act("g4next-more",touch);
      await act("g4next-more",touch);
      const h3=round.example(seed,3);
      const h4=round.example(seed,4);
      assert.equal(h3.model.kind,item.model.kind);
      assert.equal(h4.model.kind,item.model.kind);
      assert.notDeepEqual(h3.model,item.model);
      assert.notDeepEqual(h4.model,h3.model);
      assert.ok((await at("g4next-help").innerText()).includes(h3.steps[0].why));
      await act("g4next-more",touch);
      assert.deepEqual(await at("g4next-help").locator("li").allTextContents(),h4.steps.map(s=>s.why));
      await answer4(item.steps,touch);
      await act("g4next-next",touch);
      assert.equal(await at("g4next-hint").count(),0);
      const retry=round.build(seed+3);
      assert.equal(retry.model.kind,item.model.kind);
      assert.notDeepEqual(retry.model,item.model);
      await answer4(retry.steps,!touch);
      await act("g4next-next",touch);
      const row=(await view4()).results[seed-1];
      assert.equal(row.first.kind,"supported");
      assert.deepEqual(row.first.firstMiss,firstMiss);
      assert.equal(row.retry.kind,"independent");
      console.log("rounding:",item.model.kind,"same-method examples and a distinct independent check");
    }

    await go("box-volume/8");
    for(const q of volume.rows.slice(0,3)){
      await answer5(q,false);
      await act("g5-next",true);
    }
    const initial=(await view5());
    const original=volume.rows[3];
    const wrong=1-original.equation.choices.indexOf(original.equation.answer);
    await act("g5-check-choice-"+wrong,true);
    assert.equal(await at("g5-story").innerText(),original.story);
    assert.equal(await p.evaluate(()=>document.activeElement.id),"g5-status");
    await p.keyboard.press("Enter");
    assert.ok(await at("g5-practice").isVisible());
    await p.reload({waitUntil:"domcontentloaded"});
    assert.match(await at("g5-attempt").innerText(),/えらんだ 式/);
    await p.keyboard.press("Enter");
    assert.ok(await at("g5-practice").isVisible());
    await act("g5-practice",false);
    const practice=solid.variant(volume,3,"practice");
    const retry=solid.variant(volume,3,"retry");
    assert.equal(practice.unit,original.unit);
    assert.equal(retry.unit,original.unit);
    assert.notEqual(practice.answer,original.answer);
    assert.notEqual(retry.answer,practice.answer);
    assert.equal(await at("g5-story").innerText(),practice.story);
    assert.ok(await p.locator(".g5-solid-svg").isVisible());
    const diagram=await p.locator(".g5-solid-caption").innerText();
    for(const line of ["1辺 1 mは 100 cm","1列に 100こ","1段に 100列","全部で 100段","分ける"]) assert.ok(diagram.includes(line),line);
    await p.getByText("最初の 問題と 答えを 見る",{exact:true}).tap();
    assert.ok((await p.locator("details[open]").innerText()).includes(original.story));
    await answer5(practice,true);
    await act("g5-next",true);
    assert.equal(await at("g5-story").innerText(),retry.story);
    assert.equal(await p.locator(".g5-solid-svg").count(),0);
    assert.equal(await at("g5-hint").count(),0);
    await answer5(retry,false);
    await act("g5-next",false);
    const result=(await view5()).results[3];
    assert.equal(result.outcome,"supported");
    assert.equal(result.practice,true);
    assert.equal(result.retry,"independent");
    assert.equal(result.firstAttempt.story,original.story);
    assert.ok(result.firstAttempt.input.includes(original.equation.choices[wrong]));
    console.log("volume: conversion direction, cubic units, original choice and independent result preserved");

    const legacy=solid.variant(volume,3,"practice",true);
    await p.evaluate(initial=>{
      const key="sansu-hitotsuzutsu-box-volume-v1";
      const all=JSON.parse(localStorage.getItem(key));
      all[7]={...initial,recovery:"practice",phase:1,value:"123"};
      delete all[7].volumePractice;
      localStorage.setItem(key,JSON.stringify(all));
    },initial);
    await p.reload({waitUntil:"domcontentloaded"});
    assert.notEqual(legacy.unit,original.unit);
    assert.equal(await at("g5-story").innerText(),legacy.story);
    assert.equal(await at("g5-value").inputValue(),"123");
    console.log("volume: legacy in-progress practice retains its question and input");
    assert.deepEqual(errors,[]);
  } finally { await browser.close(); }
})().catch(error=>{console.error(error);process.exitCode=1;});
