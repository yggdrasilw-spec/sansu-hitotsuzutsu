"use strict";
const assert=require("node:assert/strict");
const path=require("node:path");
const {pathToFileURL}=require("node:url");
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||"playwright");
const {dbUrl}=require("../db-links");
const basedir=process.env.BASELINE_ROOT;
const root=basedir||path.resolve(__dirname,"..");
const lesson=pathToFileURL(path.join(root,"index.html")).href;
const solid=require(path.join(root,"grade-four-solids.js"));
const weight=require(path.join(root,"weight-data.js"));

async function run(){
  const browser=await chromium.launch({channel:"chrome"});
  const errors=[];
  const create=async(width,touch)=>{
    const ctx=await browser.newContext({viewport:{width,height:860},hasTouch:touch});
    await ctx.route("**/*",r=>r.request().url().startsWith("file:")?r.continue():r.abort());
    const page=await ctx.newPage();
    page.on("pageerror",e=>errors.push(e.message));
    return page;
  };
  async function go(page,route,topic){
    await page.goto(lesson+"#"+route,{waitUntil:"domcontentloaded"});
    await page.locator("#stage-title").waitFor();
    assert.equal(await page.locator(".lesson-db a").getAttribute("href"),dbUrl(route,topic));
  }
  async function fits(page){
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  }
  try{
    const touch=await create(320,true), keyboard=await create(1024,false);
    await go(touch,"solid-space/8","tb-g4-position-coordinate");
    const target=n=>solid.stages[7].build(n);
    const guide=target(0);
    assert.equal(guide.steps.length,basedir?1:4);
    for(const step of guide.steps)await touch.locator("#g4next-trace").tap();
    await touch.locator("#g4next-next").tap();
    const current=target(1);
    for(const [i,step] of current.steps.entries()){
      await fits(touch);
      if(step.options){
        await touch.locator("#g4next-option-"+step.answer).tap();
        await touch.locator("#g4next-check").tap();
      }else{
        const value=touch.locator("#g4next-value");
        await value.fill(String(step.answer));
        if(i===1){
          await touch.reload({waitUntil:"domcontentloaded"});
          assert.equal(await value.inputValue(),String(step.answer));
        }
        await value.press("Enter");
      }
    }
    await touch.locator("#g4next-next").tap();
    const progress=await touch.evaluate(()=>JSON.parse(localStorage.getItem("sansu-hitotsuzutsu-solid-space-v1"))[7]);
    assert.equal(progress.results[0].first.kind,"independent");
    const review=solid.stages[8].build(2);
    assert.equal(review.model.kind,"position");
    assert.equal(review.steps.length,basedir?1:4);

    const w=side=>"#weight-"+side;
    await go(keyboard,"weight/6","s3-weight");
    async function fillAnswer(value){
      await keyboard.locator(w("value")).fill(value);
      await keyboard.locator(w("value")).press("Enter");
      await keyboard.locator(w("next")).press("Enter");
    }
    await keyboard.locator(w("trade")).press("Enter");
    assert.match(await keyboard.locator(".weight-exchange").textContent(),/1000g/);
    await fillAnswer("1000");
    await fillAnswer("2460");
    await fillAnswer("3kg270g");
    if(basedir){
      assert.match(await keyboard.locator(w("prompt")).textContent(),/おしまい/);
      assert.equal(weight.stages.flatMap(s=>s.rows).filter(x=>x.kind==="relation").length,0);
    }else{
      await keyboard.locator(w("choose-0")).press("Enter");
      await keyboard.locator(w("check")).press("Enter");
      assert.match(await keyboard.locator(w("status")).textContent(),/単位/);
      await keyboard.locator(w("hint")).press("Enter");
      await keyboard.locator(w("help")).waitFor();
      for(const row of weight.stages[5].rows.slice(3)){
        assert.match(await keyboard.locator(w("prompt")).textContent(),new RegExp(row.prompt.replace(/[?()[\]]/g,".")));
        await keyboard.locator(w("choose-"+row.correct)).press("Enter");
        await keyboard.locator(w("check")).press("Enter");
        await keyboard.locator(w("next")).press("Enter");
      }
      await touch.evaluate(()=>{
        localStorage.setItem("sansu-hitotsuzutsu-weight-v1",JSON.stringify({7:{
          results:Array.from({length:8},()=>({level:0,retried:false})),
          keyboard:false,text:"",answer:null,issue:"",hint:0,level:0,done:false,
        }}));
      });
      await go(touch,"weight/8","tb-me3-weight-measure");
      for(const row of weight.stages[7].rows.slice(8)){
        assert.equal(await touch.locator(w("hint")).count(),0);
        await touch.locator(w("choose-"+row.correct)).tap();
        await fits(touch);
        await touch.locator(w("check")).tap();
        await touch.locator(w("next")).tap();
      }
      const saved=await touch.evaluate(()=>JSON.parse(localStorage.getItem("sansu-hitotsuzutsu-weight-v1"))[7].results);
      assert.equal(saved.length,11);
      assert.ok(saved.slice(-3).every(x=>x.level===0&&!x.retried));
    }
    assert.deepEqual(errors,[]);
    console.log(basedir?"Baseline: one spatial direction and kg/g exchange confirmed in Chrome."
      :"Patched: complete 3-axis reading and height discrimination, three prompted and three unassisted unit questions, retry, reload, links, touch and keyboard.");
  }finally{await browser.close();}
}
run().catch(e=>{console.error(e);process.exitCode=1;});
