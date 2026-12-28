"use strict";

const assert=require("node:assert/strict");
const {pathToFileURL}=require("node:url");
const {resolve}=require("node:path");
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||"playwright");
const {items}=require("../foundation-operations-data")["choose-operation"];

const entry=pathToFileURL(resolve(__dirname,"../index.html")).href+"#choose-operation/1";
const key="sansu-hitotsuzutsu-foundation-operations-v1";

async function complete(browser,width,touch) {
  const context=await browser.newContext({viewport:{width,height:850},hasTouch:touch});
  try {
    await context.route(/^https?:/,route=>route.abort());
    const page=await context.newPage(), errors=[];
    page.on("pageerror",error=>errors.push(error.message));
    const locate=action=>page.locator('[data-action="'+action+'"]');
    const act=action=>locate(action)[touch?"tap":"press"](...(touch?[]:["Enter"]));
    const state=()=>page.evaluate(key=>JSON.parse(LessonRuns.storage.getItem(key))["choose-operation"],key);
    const field=page.locator('[data-answer="total"]');
    const go=()=>page.goto(entry,{waitUntil:"domcontentloaded"});

    await go();
    assert.equal(await page.locator(".fo-story-dots i").count(),2);
    await act("intro");
    assert.equal(await page.locator(".fo-story-dots i").count(),6);
    await act("intro");
    assert.equal(await page.locator(".fo-story-dots i").count(),0);
    assert.equal(await locate("check").count(),0);
    assert.equal(await locate("operation-2").count(),0);

    await act("storytray-2");
    await page.reload();
    assert.equal(await locate("storytray-2").getAttribute("aria-pressed"),"true");
    assert.equal(await page.locator(".fo-story-dots i").count(),3);
    await act("storytray-2");
    assert.equal(await page.locator(".fo-story-dots i").count(),0);
    for(const n of [3,0,2,1]) await act("storytray-"+n);
    assert.equal(await page.locator(".fo-story-dots i").count(),12);
    assert.equal(await locate("operation-2").count(),1);
    await act("operation-0");
    await field.fill("12");
    await act("check");
    assert.match(await page.locator("#fo-status").innerText(),/計算を えらび直そう/);
    await act("hint");
    assert.equal(await locate("hint").getAttribute("aria-expanded"),"true");
    assert.deepEqual((await state()).draft.storyGroups,[3,0,2,1]);
    await act("hint");
    await act("operation-2");
    await field.fill("１２");
    await act("storytray-0");
    assert.equal(await field.count(),0);
    assert.deepEqual((await state()).draft.answers,{});
    await act("storytray-0");
    await act("operation-2");
    assert.match(await page.locator('[aria-label="えらんだ 式"]').innerText(),/3 × 4 ＝ □/);
    await field.fill("１２");
    await page.reload();
    assert.equal(await field.inputValue(),"12");
    await act("check");
    assert.equal((await state()).results[0].observation,"practice");
    assert.equal(await locate("hint").count(),0);
    assert.equal(await locate("check").count(),0);
    await act("next");

    for(const [index,item] of items.entries()){
      if(index===0)continue;
      assert.equal(await page.locator(".fo-story-trays").count(),0);
      assert.equal(await locate("hint").count(),0);
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);
      const answer=[item.a+item.b,item.a-item.b,item.a*item.b][item.op];
      if(index===3){
        await act("operation-0");
        await field.fill(String(answer));
        await act("check");
        assert.equal((await state()).results.length,index);
      }
      await act("operation-"+item.op);
      await field.fill(String(answer));
      await act("check");
      await act("next");
    }
    assert.deepEqual((await state()).results.map(r=>r.observation),["practice","first-independent","first-independent","retry"]);

    await page.evaluate(key=>{
      const all=JSON.parse(LessonRuns.storage.getItem(key));
      all["choose-operation"]={index:0,intro:2,results:[],draft:{answers:{op:"2",total:"12"},done:false,help:false,tried:false}};
      LessonRuns.storage.setItem(key,JSON.stringify(all));
    },key);
    await page.reload();
    assert.equal(await page.locator(".fo-story-trays").count(),0);
    assert.equal(await field.inputValue(),"12");
    await act("check");
    assert.equal((await state()).results[0].observation,"practice");
    assert.deepEqual(errors,[]);
    console.log(width+"px: four story problems, direct groups, undo, resume, wrong operation, independent evidence and legacy");
  }finally{await context.close();}
}

(async()=>{
  const browser=await chromium.launch({channel:"chrome"});
  try{
    await complete(browser,320,true);
    await complete(browser,1024,false);
  } finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});

