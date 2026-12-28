"use strict";

const assert=require("node:assert/strict");
const {resolve}=require("node:path");
const {pathToFileURL}=require("node:url");
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||"playwright");
const data=require("../grade-five-graph-pattern-data.js");
const isBand=process.argv.includes("--band");
const index=isBand?1:3;
const stage=data.courses["part-graphs"].stages[index];
const url=pathToFileURL(resolve(__dirname,"../index.html")).href+"#part-graphs/"+(index+1);
const key="sansu-hitotsuzutsu-part-graphs-v1";

async function inspect(browser,width,touch) {
  const context=await browser.newContext({viewport:{width,height:850},hasTouch:touch});
  await context.route(/^https?:/,r=>r.abort());
  const page=await context.newPage(), errors=[];
  page.on("pageerror",e=>errors.push(e.message));
  const at=id=>page.locator("#g5-"+id);
  const act=control=>touch?control.tap():control.press("Enter");
  const state=()=>page.evaluate(({key,index})=>JSON.parse(LessonRuns.storage.getItem(key))[index],{key,index});
  const dial=page.locator(isBand?"[data-g5-band-dial]":"[data-g5-pie-dial]");
  const aim=async(value,coordinate=value)=>{
    if(touch) {
      const a=coordinate*Math.PI/50;
      await dial.scrollIntoViewIfNeeded();
      const spot=await dial.evaluate((target,{a,coordinate,isBand})=>{
        const [x,y]=isBand?[11+coordinate*2.78,25]:[100+76*Math.sin(a),90-76*Math.cos(a)];
        const p=new DOMPoint(x,y).matrixTransform(target.ownerSVGElement.getScreenCTM());
        return {x:p.x,y:p.y};
      },{a,coordinate,isBand});
      await page.touchscreen.tap(spot.x,spot.y);
    } else {
      let geometry=(await state()).geometry;
      let current=geometry?.cutDraft??geometry?.marks?.at(-1)??0;
      if(geometry?.cutDraft==null&&current===value) {
        await act(at("gp-pie-plus"));
        current+=5;
      }
      while(current!==value) {
        const diff=current<value?5:-5;
        await act(at(diff>0?"gp-pie-plus":"gp-pie-minus"));
        current+=diff;
      }
    }
    assert.equal((await state()).geometry.cutDraft,value);
  };
  const put=async value=>{await aim(value);await act(at("gp-pie-place"));};
  const solve=async item=>{
    for(const value of item.answer.split(",").map(Number))await put(value);
    await act(at("check"));
  };
  try {
    await page.goto(url);
    assert.match(await at("prompt").textContent(),/100%/);
    await act(at("gp-model-build"));
    assert.match(await at("prompt").textContent(),/25%の 目盛り/);
    await act(at("gp-model-build"));
    assert.match(await at("prompt").textContent(),/55%.*45%/);
    await act(at("gp-model-build"));

    const first=stage.rows[0];
    const [a,b]=first.answer.split(",").map(Number);
    assert.equal(await at("gp-pie-place").isDisabled(),true);
    await aim(0);
    assert.equal(await at("gp-pie-place").isDisabled(),true);
    if(!touch) assert.equal(await page.evaluate(()=>document.activeElement.id),"g5-gp-pie-plus");
    await put(a+5);
    assert.deepEqual((await state()).geometry.marks,[a+5]);
    await aim(a+5);
    assert.equal(await at("gp-pie-place").isDisabled(),true);
    await aim(100,isBand?99.5:98);
    assert.equal(await at("gp-pie-place").isDisabled(),true);
    if(!touch) assert.equal(await page.evaluate(()=>document.activeElement.id),"g5-gp-pie-minus");
    await put(b);
    assert.equal(await dial.count(),0);
    await act(at("check"));
    assert.match(await at("status").textContent(),/最初の割合/);
    await act(at("gp-pie-undo"));
    await act(at("gp-pie-undo"));
    assert.deepEqual((await state()).geometry.marks,[]);
    await put(a);
    await aim(b);
    await page.reload();
    assert.deepEqual((await state()).geometry.marks,[a]);
    assert.equal((await state()).geometry.cutDraft,b);
    assert.equal(await page.locator(isBand?".g5-band-preview":".g5-pie-preview").count(),1);
    if(process.env.QA_SHOTS) await page.locator(".g5-lesson").screenshot({path:resolve(process.env.QA_SHOTS,"g5-"+(isBand?"band":"pie")+"-build-"+width+".png")});
    await act(at("gp-pie-place"));
    await act(at("check"));
    await act(at("next"));
    await act(at("practice"));
    await solve(data.variant(stage,0,"practice"));
    await act(at("next"));
    const retry=data.variant(stage,0,"retry");
    assert.notEqual(retry.answer,first.answer);
    assert.equal(await at("hint").count(),0);
    await solve(retry);
    await act(at("next"));
    assert.equal((await state()).results[0].retry,"independent");

    await page.evaluate(({key,index,isBand})=>{
      const saved=JSON.parse(LessonRuns.storage.getItem(key));
      delete saved[index][isBand?"bandBuilder":"pieBuilder"];
      saved[index].geometry={marks:[20]};
      LessonRuns.storage.setItem(key,JSON.stringify(saved));
    },{key,index,isBand});
    await page.reload();
    assert.equal(await dial.count(),0);
    assert.equal(await page.locator('[data-geometry^="at-"]').count(),3);
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);
    assert.deepEqual(errors,[]);
    console.log((isBand?"band ":"pie ")+width+"px: two percentage boundaries, invalid spacing, undo, resume, independent, legacy");
  } finally {await context.close();}
}
(async()=>{
  const browser=await chromium.launch({channel:"chrome"});
  try {for(const size of [[320,true],[1024,false]]) await inspect(browser,...size);}
  finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
