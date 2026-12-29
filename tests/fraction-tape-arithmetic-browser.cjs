"use strict";

const assert = require("node:assert/strict");
const path = require("node:path");
const { pathToFileURL } = require("node:url");
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || "playwright");
const root = process.argv[2] || pathToFileURL(path.join(__dirname,"../index.html")).href;
const storageKey = "sansu-hitotsuzutsu-fraction-add-subtract-v1";

const scenarios = [
  {route:4, id:"add", sample:[14,9,2], base:[12,7,3], baseAnswer:"7/12", baseWrong:"2/7",
    practice:[40,43,8], practiceAnswer:"43/40", retryAnswer:"19/20", retryStory:/3\/4.*1\/5/},
  {route:5, id:"subtract", sample:[12,7,2], base:[6,1,2], baseAnswer:"1/6", baseWrong:"0",
    practice:[20,7,5], practiceAnswer:"7/20", retryAnswer:"11/36", retryStory:/5\/9.*1\/4/},
];

async function scenario(browser,spec) {
  const add=spec.id==="add";
  const page=await browser.newPage({viewport:{width:add?320:1024,height:768},hasTouch:add});
  const errors=[];
  page.on("pageerror",error=>errors.push(error.message));
  const get=id=>page.locator("#g5-"+id);
  const act=id=>add?get(id).tap():get(id).press("Enter");
  const next=()=>act("next");
  const count=(selector)=>page.locator(selector).count();
  const result=".g5-df-arithmetic-result";
  const index=spec.route-1;
  const edge=async side=>page.locator(".g5-df-arithmetic-operand").nth(side).locator(".filled").last().evaluate(
    node=>node.getBoundingClientRect().right);
  async function alignCheck() {
    const before=await Promise.all([edge(0),edge(1)]);
    assert.equal(await get("arithmetic-apply").count(),0);
    await act("arithmetic-left");
    assert.equal(await get("arithmetic-apply").count(),0);
    await page.reload();
    assert.equal(await get("arithmetic-left").count(),0);
    await act("arithmetic-right");
    const after=await Promise.all([edge(0),edge(1)]);
    for(let i=0;i<2;i++) assert(Math.abs(before[i]-after[i])<=0.6);
    assert.equal(await count(result),0);
    await act("arithmetic-apply");
  }
  async function checkResult([common,total,changed]) {
    const rows=Math.ceil(total/common)||1;
    assert.equal(await count(result+" .g5-df-tape"),rows);
    assert.equal(await count(result+" .g5-df-tape i"),rows*common);
    assert.equal(await count(result+" .filled"),total);
    assert.equal(await count(result+(add?" .g5-df-added":" .g5-df-removed")),changed);
  }
  async function submit(value,correct=true) {
    await get("value").fill(value);
    await get("value").press("Enter");
    if(correct) await get("next").waitFor();
    else assert.equal(await get("next").count(),0);
  }
  try {
    await page.goto(root+"#fraction-add-subtract/"+spec.route);
    assert.match(await get("prompt").innerText(),/お手本/);
    await alignCheck();
    await checkResult(spec.sample);
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    await act("arithmetic-start");
    assert.equal(await count(result),0);
    await alignCheck();
    await checkResult(spec.base);
    await submit(spec.baseWrong,false);
    await act("arithmetic-reset");
    assert.equal(await count(result),0);
    await alignCheck();
    await submit(spec.baseAnswer);
    await next();
    await act("practice");
    await alignCheck();
    await checkResult(spec.practice);
    await submit(spec.practiceAnswer);
    await next();
    assert.match(await get("story").innerText(),spec.retryStory);
    assert.equal(await count(".g5-df-arithmetic, #g5-hint"),0);
    await submit(spec.retryAnswer);
    await next();
    assert.equal(await count(".g5-df-arithmetic"),0);
    assert.deepEqual(await page.evaluate(({storageKey,index})=>JSON.parse(localStorage.getItem(storageKey))[index].results,{storageKey,index}),
      [{outcome:"supported",practice:true,retry:"independent"}]);
    assert.deepEqual(errors,[]);
    console.log(spec.id+": stable widths, aligned units, operation, reset, resume, support and unexposed transfer");
  } finally {
    await page.close();
  }
}

(async()=>{
  const browser=await chromium.launch({channel:"chrome"});
  try { for(const spec of scenarios) await scenario(browser,spec); }
  finally { await browser.close(); }
})().catch(error=>{console.error(error);process.exitCode=1;});
