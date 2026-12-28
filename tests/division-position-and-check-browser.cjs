"use strict";

const assert=require("node:assert/strict");
const path=require("node:path");
const {pathToFileURL}=require("node:url");
const {chromium}=require(process.env.PLAYWRIGHT_MODULE || "playwright");
const {stages}=require("../grade-four-division.js");
const url=pathToFileURL(path.resolve(__dirname,"../index.html")).href;
const key="sansu-hitotsuzutsu-division-column-v1";

async function main() {
  const browser=await chromium.launch({channel:"chrome"});
  try {
    const page=await browser.newPage({viewport:{width:320,height:790},hasTouch:true,isMobile:true});
    page.setDefaultTimeout(12000);
    await page.route(/^https?:/,route=>route.abort());
    const errors=[];
    page.on("pageerror",e=>errors.push(e.message));
    const button=id=>page.locator("#g4next-"+id);
    const visual=page.locator("#g4next-visual");
    const comparison=visual.locator(".g4next-check-comparison");
    const fit=()=>page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth);
    const saved=index=>page.evaluate(({key,index})=>JSON.parse(localStorage.getItem(key))[index],{key,index});
    async function shot(name) {
      if(process.env.QA_SHOTS) await page.screenshot({path:path.join(process.env.QA_SHOTS,name+".png"),fullPage:true});
    }
    async function choose(index) {
      await button("option-"+index).tap();
      await button("check").press("Enter");
    }
    async function enter(value) {
      await button("value").fill(String(value));
      await button("value").press("Enter");
    }
    async function solve(task,start=0) {
      for(const step of task.steps.slice(start)) {
        if(step.options) await choose(step.answer);
        else await enter(step.answer);
      }
      await button("next").press("Enter");
    }
    async function open(stage) {
      await page.goto(url+"#division-column");
      await page.locator('a[href="#division-column/'+stage+'"]').first().tap();
    }
    async function guide() {
      while(await button("trace").count()) await button("trace").press("Enter");
      await button("next").tap();
    }

    const position=stages[3];
    await open(4);
    assert.match(await visual.innerText(),/2には 3が 入らない/);
    await button("trace").tap();
    assert.equal(await visual.locator(".dividend [data-notebook-guide]").count(),2);
    assert.match(await visual.innerText(),/20には 3が 入る/);
    await guide();
    assert.equal(await visual.locator(".g4next-quotient #g4next-option-1").count(),1);
    assert.equal(await page.locator("form .g4next-choices").count(),0);
    const aligned=await visual.evaluate(node=>{
      const divisor=node.querySelector(".g4next-divisor");
      const dividend=node.querySelector(".dividend span").getBoundingClientRect();
      const label=document.createRange();
      label.selectNodeContents(divisor);
      const text=label.getBoundingClientRect();
      return Math.abs(text.top+text.height/2-dividend.top-dividend.height/2)<16;
    });
    assert(aligned,"divisor sits beside the dividend, with the instruction outside the notebook");
    await choose(2);
    await button("hint").tap();
    await button("more").tap();
    assert.match(await button("help").innerText(),/2には 4が 入らない/);
    assert.equal(await visual.locator(".dividend [data-notebook-guide]").count(),1);
    await page.reload();
    assert.equal(await button("option-2").getAttribute("aria-pressed"),"true");
    await choose(0);
    assert.match(await button("help").innerText(),/27に もう 4が 入る/);
    assert(await fit());
    await shot("division-first-place-320");
    await solve(position.build(1));
    await solve(position.build(4));
    assert.match(await visual.innerText(),/348 ÷ 3/);
    await solve(position.build(2));
    await solve(position.build(3));
    assert.deepEqual((await saved(3)).results.map(r=>r.first.kind),["supported","independent","independent"]);
    assert.equal((await saved(3)).results[0].retry.kind,"independent");

    const verify=stages[5];
    await open(6);
    await button("trace").tap();
    assert.equal(await comparison.count(),0);
    await button("trace").press("Enter");
    assert.match(await comparison.innerText(),/192.*192/);
    assert.equal(await comparison.locator("p").nth(1).locator("i").count(),4);
    assert.equal(await comparison.locator("p").nth(2).locator("i").count(),4);
    await button("trace").press("Enter");
    assert.match(await page.locator(".g4next-success").innerText(),/まだ 一組/);
    await button("next").tap();
    const first=verify.build(1);
    assert.equal(await visual.getByRole("textbox",{name:"わる数とかけた 積"}).count(),1);
    await enter(first.steps[0].answer+1);
    await button("value").fill(String(first.steps[0].answer));
    await page.reload();
    assert.equal(await button("value").inputValue(),String(first.steps[0].answer));
    await button("value").press("Enter");
    assert.equal(await visual.getByRole("textbox",{name:"あまりを 足した 数"}).count(),1);
    await enter(first.steps[1].answer);
    await button("hint").tap();
    await button("more").tap();
    await button("more").tap();
    assert.match(await button("help").innerText(),/べつの 問題で 一手/);
    assert.doesNotMatch(await button("help").innerText(),/205 ÷ 5/);
    await choose(0);
    await button("next").tap();
    await solve(verify.build(4));
    const badRemainder=verify.build(2);
    await enter(badRemainder.steps[0].answer);
    await enter(badRemainder.steps[1].answer);
    await page.setViewportSize({width:390,height:790});
    assert(await fit());
    await shot("division-verify-remainder-390");
    await choose(1);
    assert.match(await page.locator(".g4next-success").innerText(),/もとの 数に 戻っても/);
    await button("next").tap();
    const badTotal=verify.build(3);
    await enter(badTotal.steps[0].answer);
    await enter(badTotal.steps[1].answer);
    await page.setViewportSize({width:1024,height:790});
    assert(await fit());
    await choose(1);
    assert.match(await page.locator(".g4next-success").innerText(),/もとの 数と ちがいます/);
    await button("next").tap();
    assert.deepEqual((await saved(5)).results.map(r=>r.first.kind),["supported","independent","independent"]);

    await page.evaluate(key=>{
      const old=JSON.parse(localStorage.getItem(key));
      old[5]={mode:"work",results:[],move:1,answer:"205",keys:false,hint:0,used:0,wrong:false};
      localStorage.setItem(key,JSON.stringify(old));
    },key);
    await page.reload();
    assert.equal(await button("value").inputValue(),"205");
    assert.equal(await visual.locator(".g4next-check-notebook").count(),0);
    await button("value").press("Enter");
    await button("next").tap();
    assert.equal(await visual.locator(".g4next-check-notebook").count(),1);
    assert.deepEqual(errors,[]);
    console.log("Division /4 and /6: place choices, aligned prefixes, both inverse checks, incorrect total/remainder, old/new resume and independent practice at 320/390/1024px.");
  } finally {await browser.close();}
}
main().catch(error=>{console.error(error);process.exitCode=1;});
