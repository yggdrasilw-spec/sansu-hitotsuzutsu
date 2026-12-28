"use strict";

const assert=require("node:assert/strict");
const {resolve}=require("node:path");
const {pathToFileURL}=require("node:url");
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||"playwright");
const {stages,problem,sortReview}=require("../graph-data.js");

const entry=pathToFileURL(resolve(__dirname,"../index.html")).href;

async function inspect(browser,width,touch) {
  const context=await browser.newContext({viewport:{width,height:850},hasTouch:touch,reducedMotion:"reduce"});
  await context.route(/^https?:/,r=>r.abort());
  const page=await context.newPage(), errors=[];
  const cdp=touch?await context.newCDPSession(page):null;
  page.on("pageerror",e=>errors.push(e.message));
  const at=id=>page.locator("#graph-"+id);
  const use=node=>touch?node.tap():node.press("Enter");
  const act=id=>use(at(id));
  const box=k=>page.locator('.graph-drop-box[data-i="'+k+'"]');
  const tray=k=>box(k).locator(".graph-drop-space");
  const read=()=>page.evaluate(()=>JSON.parse(LessonRuns.storage.getItem("sansu-hitotsuzutsu-graph-v1")).stages[0]);
  const selected=()=>page.locator("#graph-body .graph-pictures [aria-pressed=true]").count();
  const check=()=>act("check");
  const fit=async()=>assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);
  async function drag(i,k,cancel=false) {
    const card=at("picture-"+i);
    const a=await card.boundingBox(), b=await tray(k).boundingBox();
    const start={x:a.x+a.width/2,y:a.y+a.height/2}, finish={x:b.x+b.width/2,y:b.y+b.height/2};
    if(cdp){
      await cdp.send("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:[start]});
      await cdp.send("Input.dispatchTouchEvent",{type:"touchMove",touchPoints:[finish]});
      await cdp.send("Input.dispatchTouchEvent",{type:cancel?"touchCancel":"touchEnd",touchPoints:[]});
    } else {
      await page.mouse.move(start.x,start.y); await page.mouse.down();
      await page.mouse.move(finish.x,finish.y,{steps:5});
      if(cancel) await card.evaluate(e=>e.dispatchEvent(new PointerEvent("pointercancel",{pointerId:1,bubbles:true})));
      await page.mouse.up();
    }
  }
  async function place(i,k) {
    await act("picture-"+i);
    if(touch) await tray(k).tap();
    else await act("bin-"+k);
  }
  try {
    await page.goto(entry+"#graph/1");
    await act("intro-next");
    assert.equal(await page.locator(".graph-intro-sort .graph-sorted [data-sample-card]").count(),1);
    await act("intro-next");
    let q=problem(stages[0],0);
    const kind=q.pictures[0], wrong=(kind+1)%3;
    if(touch){
      await drag(0,kind,true);
      assert.equal((await read()).sorted[0],null);
      await drag(0,wrong);
    }else await place(0,wrong);
    assert.equal((await read()).sorted[0],wrong);
    await page.reload();
    assert.ok(await at("undo-0").isVisible());
    for(let i=1;i<q.pictures.length;i++) await place(i,q.pictures[i]);
    await check();
    assert.equal((await read()).error.code,"sort");
    assert.ok(await at("undo-0").evaluate(e=>e.classList.contains("graph-guide")));
    await act("more");
    assert.ok(await box(kind).evaluate(e=>e.classList.contains("graph-guide")));
    await act("hint");
    await act("undo-0");
    if(touch) await drag(0,kind); else await place(0,kind);
    assert.equal(await selected(),0);
    assert.equal(await at("undo-0").count(),1);
    assert.deepEqual((await read()).sorted,q.pictures);
    await fit();
    if(process.env.QA_SHOTS) await page.locator(".graph-sort-board").screenshot({path:resolve(process.env.QA_SHOTS,"picture-sort-"+width+".png")});
    await check();
    await at("next").waitFor({timeout:3000});
    assert.equal(await page.locator(".graph-sort-recap .graph-icon").count(),q.pictures.length+q.names.length,JSON.stringify(await read()));
    await act("sort-review");
    const review=(await read()).sortReview;
    const alternate=sortReview(review.index);
    assert.notEqual(alternate.subject,q.subject);
    assert.equal(await at("hint").count(),0);
    assert.equal(await page.locator("#graph-example").isVisible(),false);
    await place(0,alternate.pictures[0]);
    await page.reload();
    assert.equal((await read()).sortReview.index,review.index);
    for(let i=1;i<alternate.pictures.length;i++)await place(i,alternate.pictures[i]);
    await check();
    await at("next").waitFor({timeout:3000});
    await act("next");
    const outcome=(await read()).outcomes[0];
    assert.equal(outcome.sortConfirmation.independent,true);
    assert.ok(outcome.aids.some(h=>h.level===0));
    assert.equal(outcome.checks[0].result,"support");
    assert.deepEqual(errors,[]);
    console.log(width+"px: sorting example, full bins, correction, recovery, fresh independent check");
  } finally {await context.close();}
}
(async()=>{
  const browser=await chromium.launch({channel:"chrome"});
  try{for(const [width,touch] of [[320,true],[1024,false]]) await inspect(browser,width,touch);}
  finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
