"use strict";

const assert=require("node:assert/strict");
const path=require("node:path");
const {pathToFileURL}=require("node:url");
const {chromium}=require(process.env.PLAYWRIGHT_MODULE || "playwright");
const {courses,variant}=require("../grade-five-division-fraction-data.js");
const lessons=courses["decimal-division"].stages;
const key="sansu-hitotsuzutsu-decimal-division-v1";
const base=pathToFileURL(path.resolve(__dirname,"../index.html")).href;

async function main(){
  const browser=await chromium.launch({channel:"chrome"});
  try{
    const page=await browser.newPage({viewport:{width:320,height:800},hasTouch:true,isMobile:true});
    page.setDefaultTimeout(12000);
    await page.route(/^https?:/,route=>route.abort());
    const errors=[];
    page.on("pageerror",error=>errors.push(error.message));
    const by=id=>page.locator("#g5-"+id);
    const fit=()=>page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth);
    const result=index=>page.evaluate(({key,index})=>JSON.parse(localStorage.getItem(key))[index],{key,index});
    async function shot(name){
      if(process.env.QA_SHOTS) await page.screenshot({path:path.join(process.env.QA_SHOTS,name+".png"),fullPage:true});
    }
    async function open(index){
      await page.goto(base+"#decimal-division");
      await page.locator('a[href="#decimal-division/'+(index+1)+'"]').first().tap();
      await by("prompt").waitFor();
    }
    async function digit(value){
      await by("df-value").fill(String(value));
      await by("df-value").press("Enter");
    }
    async function finish(item,start=0){
      if(await page.locator('[data-geometry^="point-"]').count()) {
        await by("df-point-"+item.model.transformed.split(".")[0].length).tap();
      }
      for(const step of item.model.steps.slice(start)) await digit(step.digit);
      await by("check").press("Enter");
      await by("next").tap();
    }

    const column=lessons[2];
    const first=column.rows[0];
    await open(2);
    const worked=page.locator(".g5-worked-example");
    await worked.locator("summary").tap();
    await worked.getByText("1.92 ÷ 0.4", {exact:false}).waitFor();
    assert.equal(await worked.locator(".g5-df-column-grid").count(),1);
    await worked.locator("summary").tap();
    await by("df-value").tap();
    assert.equal(await page.locator('[data-geometry^="digit-"]').count(),0);
    await digit(9);
    assert.match(await page.locator(".g5-df-warning").innerText(),/大きすぎる/);
    await digit(1);
    assert.match(await page.locator(".g5-df-warning").innerText(),/一つ分以上/);
    await digit("27");
    assert.match(await page.locator(".g5-df-warning").innerText(),/一つだけ/);
    await digit("２");
    assert.equal(await page.locator(".g5-df-digit-row [data-current-digit] #g5-df-value").count(),1);
    await by("df-value").fill("７");
    await page.reload();
    assert.equal(await by("df-value").inputValue(),"７");
    assert.equal((await result(2)).geometry.step,1);
    await by("df-value").press("Enter");
    assert.match(await page.locator(".g5-df-paper-step").innerText(),/0を 一つ 補って/);
    await shot("decimal-quotient-320");
    assert(await fit());
    await finish(first,2);
    await by("practice").tap();
    await finish(variant(column,0,"practice"));
    await finish(variant(column,0,"retry"));
    await finish(column.rows[1]);
    const rowColumn=await result(2);
    assert.equal(rowColumn.results[0].retry,"independent");
    assert.equal(rowColumn.results[1].outcome,"independent");

    const zero=lessons[4];
    await page.setViewportSize({width:390,height:800});
    await open(4);
    await worked.locator("summary").tap();
    await worked.getByText("3.015 ÷ 0.3", {exact:false}).waitFor();
    assert.equal(await by("df-value").count(),0);
    await worked.locator("summary").tap();
    await by("df-point-2").tap();
    assert.match(await page.locator(".g5-df-warning").innerText(),/真上/);
    assert.equal(await by("df-value").count(),0);
    await by("hint").tap();
    await by("more-hint").tap();
    assert.equal(await page.locator("[data-point-guide]").count(),1);
    await shot("decimal-point-390");
    await by("df-point-1").tap();
    await digit(1);
    await digit(1);
    assert.match(await page.locator(".g5-df-warning").innerText(),/大きすぎる/);
    await page.reload();
    assert.equal(await by("df-value").inputValue(),"1");
    await digit("０");
    await finish(zero.rows[0],2);
    await by("practice").tap();
    await finish(variant(zero,0,"practice"));
    await finish(variant(zero,0,"retry"));
    assert.equal((await result(4)).results[0].retry,"independent");
    await finish(zero.rows[1]);

    await page.setViewportSize({width:1024,height:800});
    assert(await fit());
    await finish(zero.rows[2]);
    await by("df-point-1").tap();
    await digit(0);
    assert.match(await page.locator(".g5-df-column-quotient").innerText(),/0/);
    await finish(zero.rows[3],1);
    assert.equal((await result(4)).results.length,4);

    await page.evaluate(key=>{
      const all=JSON.parse(localStorage.getItem(key));
      all[4]={results:[],keys:false,value:"1.03",help:0,phase:0,visible:false,firstMiss:false,usedHelp:false,passed:false,done:false,recovery:""};
      localStorage.setItem(key,JSON.stringify(all));
    },key);
    await page.reload();
    assert.equal(await by("value").inputValue(),"1.03");
    assert.equal(await by("df-point-1").count(),0);
    await by("value").press("Enter");
    await by("next").tap();
    assert.equal(await by("df-point-1").count(),1);
    assert.deepEqual(errors,[]);
    console.log("Decimal /3 and /5: aligned quotient digits, extra zero, point/zero errors, old/new drafts, multiple practices and independent retries at 320/390/1024px.");
  }finally{await browser.close();}
}
main().catch(error=>{console.error(error);process.exitCode=1;});
