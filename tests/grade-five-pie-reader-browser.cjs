"use strict";

const assert=require("node:assert/strict");
const {resolve}=require("node:path");
const {pathToFileURL}=require("node:url");
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||"playwright");
const data=require("../grade-five-graph-pattern-data.js");
const board=require("../grade-five-graph-pattern.js");
const stage=data.courses["part-graphs"].stages[4];
const entry=pathToFileURL(resolve(__dirname,"../index.html")).href+"#part-graphs/5";
const key="sansu-hitotsuzutsu-part-graphs-v1";

async function inspect(browser,width,touch) {
  const context=await browser.newContext({viewport:{width,height:850},hasTouch:touch});
  await context.route(/^https?:/,r=>r.abort());
  const page=await context.newPage(), errors=[];
  page.on("pageerror",e=>errors.push(e.message));
  const at=id=>page.locator("#g5-"+id);
  const act=control=>touch?control.tap():control.press("Enter");
  const state=()=>page.evaluate(key=>JSON.parse(LessonRuns.storage.getItem(key))[4],key);
  const choose=async(q,i)=>{
    const path=at("gp-sector-"+i);
    if(!touch) {
      await path.press("Space");
      return;
    }
    await path.scrollIntoViewIfNeeded();
    const start=q.model.values.slice(0,i).reduce((a,b)=>a+b,0);
    const degrees=(start+q.model.values[i]/2)*Math.PI/50;
    const spot=await path.evaluate((path,a)=>{
      const svg=path.ownerSVGElement;
      const point=new DOMPoint(100+35*Math.sin(a),90-35*Math.cos(a)).matrixTransform(svg.getScreenCTM());
      return {x:point.x,y:point.y};
    },degrees);
    await page.touchscreen.tap(spot.x,spot.y);
  };
  const submit=async n=>{
    await at("value").fill(String(n));
    await act(at("form").locator("button[type=submit]"));
  };
  const solve=async item=>{
    const q=board.readerItem(item);
    await choose(q,q.model.index);
    await act(at("check"));
    await submit(q.answer);
    await submit(board.readerTask(q,2).answer);
  };
  try {
    await page.goto(entry);
    assert.match(await at("prompt").textContent(),/100%.*80人/);
    await act(at("gp-model-pie"));
    assert.match(await at("prompt").textContent(),/55 − 20 で 35%/);
    await act(at("gp-model-pie"));
    assert.match(await at("prompt").textContent(),/28人/);
    await act(at("gp-model-pie"));
    const first=board.readerItem(stage.rows[0]);
    assert.match(await page.locator(".g5-pie-total").textContent(),new RegExp("100%は "+first.model.total+"人"));
    assert.equal(await at("check").isDisabled(),true);
    const wrong=(first.model.index+1)%3;
    await choose(first,wrong);
    assert.equal(await at("gp-sector-"+wrong).getAttribute("aria-pressed"),"true");
    await act(at("check"));
    assert.match(await at("status").textContent(),/凡例/);
    await choose(first,wrong);
    assert.equal(await at("check").isDisabled(),true);
    await choose(first,first.model.index);
    await page.reload();
    assert.equal(await at("gp-sector-"+first.model.index).getAttribute("aria-pressed"),"true");
    await act(at("check"));
    assert.equal(await page.locator(".g5-pie-boundary").count(),2);
    assert.match(await page.locator(".g5-gp-sr").textContent(),/終わりは 100%/);
    if(process.env.QA_SHOTS) await page.locator(".g5-lesson").screenshot({path:resolve(process.env.QA_SHOTS,"g5-pie-read-"+width+".png")});
    await submit(100);
    assert.match(await at("status").textContent(),/目盛り/);
    await submit(first.answer);
    assert.match(await at("prompt").textContent(),/何人/);
    await submit(first.answer);
    assert.match(await at("status").textContent(),/÷ 100/);
    await act(at("hint"));
    assert.match(await at("help").textContent(),/円 一周.*人数/);
    await act(at("hint"));
    await submit(board.readerTask(first,2).answer);
    await act(at("next"));
    await act(at("practice"));
    await solve(data.variant(stage,0,"practice"));
    await act(at("next"));
    const retry=data.variant(stage,0,"retry");
    assert.notEqual(board.readerItem(retry).model.total,first.model.total);
    assert.equal(await at("hint").count(),0);
    await solve(retry);
    await act(at("next"));
    assert.equal((await state()).results[0].retry,"independent");
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);

    await page.evaluate(key=>{
      const saved=JSON.parse(LessonRuns.storage.getItem(key));
      delete saved[4].pieReader;
      saved[4].value="17";
      LessonRuns.storage.setItem(key,JSON.stringify(saved));
    },key);
    await page.reload();
    assert.equal(await at("value").inputValue(),"17");
    assert.equal(await page.locator(".g5-pie-hit").count(),0);
    assert.deepEqual(errors,[]);
    console.log(width+"px: sector match, ending at 100%, incorrect percentage and count, independent retry, old save");
  } finally {await context.close();}
}
(async()=>{
  const browser=await chromium.launch({channel:"chrome"});
  try {for(const size of [[320,true],[1024,false]]) await inspect(browser,...size);}
  finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
