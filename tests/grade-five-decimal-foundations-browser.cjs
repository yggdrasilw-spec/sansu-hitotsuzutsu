"use strict";

const assert=require("node:assert/strict");
const path=require("node:path");
const {pathToFileURL}=require("node:url");
const {chromium}=require(process.env.PLAYWRIGHT_MODULE || "playwright");
const {courses,variant}=require("../grade-five-division-fraction-data");
const stages=courses["decimal-division"].stages;
const key="sansu-hitotsuzutsu-decimal-division-v1";
const home=pathToFileURL(path.resolve(__dirname,"../index.html")).href;

async function verify(){
  const browser=await chromium.launch({channel:"chrome"});
  try{
    const page=await browser.newPage({viewport:{width:320,height:820},hasTouch:true,isMobile:true});
    page.setDefaultTimeout(14000);
    await page.route(/^https?:/,route=>route.abort());
    const errors=[];
    page.on("pageerror",error=>errors.push(error.message));
    const by=id=>page.locator("#g5-"+id);
    const board=page.locator(".g5-lesson > .g5-df-board");
    const record=i=>page.evaluate(({key,i})=>JSON.parse(localStorage.getItem(key))[i],{key,i});
    const fits=()=>page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth);
    async function open(i){
      await page.goto(home+"#decimal-division");
      await page.locator('a[href="#decimal-division/'+(i+1)+'"]').first().tap();
      await by("prompt").waitFor();
    }
    async function sample(start,end){
      const example=page.locator(".g5-worked-example");
      await example.locator("summary").tap();
      await example.getByText(start,{exact:false}).waitFor();
      await example.locator("#g3-example-next").tap();
      await example.locator("#g3-example-next").tap();
      await example.getByText(end,{exact:false}).waitFor();
      await example.locator("summary").tap();
    }
    async function shot(name){
      if(process.env.QA_SHOTS) await page.screenshot({path:path.join(process.env.QA_SHOTS,name+".png"),fullPage:true});
    }
    async function tap(id){await by(id).tap();}
    async function choose(item,value){await by("check-choice-"+item.choices.indexOf(value)).press("Enter");}
    async function finishChoice(item){await choose(item,item.answer);await tap("next");}
    async function finishScale(item){
      for(let step=0;step<item.model.shift;step++) await tap("df-scale-both");
      await tap("check");
      await tap("next");
    }
    async function replay(i,finish){
      await tap("practice");
      await finish(variant(stages[i],0,"practice"));
      assert.equal(await by("hint").count(),0);
      await finish(variant(stages[i],0,"retry"));
      assert.deepEqual((await record(i)).results[0],{outcome:"supported",practice:true,retry:"independent"});
    }

    await open(0);
    const scale=stages[0];
    await sample("0.24 ÷ 0.06","どちらの 式も 4つ分");
    assert.doesNotMatch(await board.innerText(),/つ分/);
    await finishScale(scale.rows[0]);
    assert.equal((await record(0)).results[0].intro,true);
    await tap("df-scale-left");
    await tap("check");
    assert.match(await by("status").innerText(),/そろえ/);
    await tap("hint");
    await tap("more-hint");
    assert.equal(await board.locator(".g5-dp-table").count(),1);
    await tap("hint");
    await page.reload();
    assert.equal((await record(0)).geometry.a,1);
    await tap("df-reset");
    await tap("df-scale-both");
    await tap("df-scale-both");
    await tap("check");
    assert.match(await by("status").innerText(),/通りすぎ/);
    assert(await fits());
    await shot("decimal-foundation-scale-320");
    await tap("df-reset");
    await finishScale(scale.rows[1]);
    await tap("practice");
    await finishScale(variant(scale,1,"practice"));
    assert.doesNotMatch(await board.innerText(),/つ分/);
    await finishScale(variant(scale,1,"retry"));
    assert.equal((await record(0)).results[1].retry,"independent");

    await page.setViewportSize({width:390,height:820});
    await open(1);
    await sample("0.24 ÷ 0.06","どちらの 式も 4つ分");
    const equivalent=stages[1], first=equivalent.rows[0];
    const left=first.choices.find(c=>c.startsWith(first.model.a+" ÷ "));
    const right=first.choices.find(c=>c.endsWith(" ÷ "+first.model.b));
    await choose(first,left);
    assert.match(await by("status").innerText(),/わられる数/);
    await choose(first,right);
    assert.match(await by("status").innerText(),/わる数/);
    await finishChoice(first);
    await replay(1,finishChoice);
    await finishChoice(equivalent.rows[1]);

    await open(5);
    await sample("4 ÷ 0.5","はじめの 4と 同じ 数");
    const compare=stages[5];
    assert.equal(await board.count(),0);
    await choose(compare.rows[0],"小さい");
    assert.match(await by("status").innerText(),/1ずつ/);
    await tap("hint");
    const rects=await board.locator("svg rect").evaluateAll(rs=>rs.map(r=>Number(r.getAttribute("width"))));
    assert.deepEqual(rects,[104,104*Number(compare.rows[0].model.b)]);
    assert(await fits());
    await shot("decimal-foundation-compare-390");
    await finishChoice(compare.rows[0]);
    await replay(5,finishChoice);
    await page.setViewportSize({width:1024,height:820});
    for(const item of compare.rows.slice(1,-1)) await finishChoice(item);
    const zero=compare.rows.at(-1);
    assert.equal(Number(zero.model.a),0);
    await choose(zero,"大きい");
    await tap("hint");
    assert.match(await board.innerText(),/量は 0/);
    assert.equal(await board.locator("svg").count(),0);
    assert(await fits());
    await page.reload();
    assert.equal((await record(5)).results.length,4);
    assert.equal((await record(5)).firstMiss,true);

    await open(7);
    assert.equal(await by("hint").count(),0);
    assert.equal(await page.locator(".g5-worked-example").count(),0);
    assert.deepEqual(errors,[]);
    console.log("Decimal /1, /2 and /6: worked examples, exact scaling, distinct wrong choices, zero dividend, independent retries and restored history. /8 stays independent. Chrome 320/390/1024.");
  }finally{await browser.close();}
}

verify().catch(error=>{console.error(error);process.exitCode=1;});
