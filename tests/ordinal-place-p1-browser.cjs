"use strict";

const assert=require("node:assert/strict");
const {resolve}=require("node:path");
const {pathToFileURL}=require("node:url");
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||"playwright");
const {stages}=require("../ordinal-data.js");
const entry=pathToFileURL(resolve(__dirname,"../index.html")).href;
const placeKey="sansu-hitotsuzutsu-numbers-practice-v1";

async function audit(browser,width){
  const touch=width<500;
  const ctx=await browser.newContext({viewport:{width,height:800},hasTouch:touch,reducedMotion:"reduce"});
  try{
    await ctx.route(/^https?:/,route=>route.abort());
    const p=await ctx.newPage();
    const press=selector=>p.locator(selector).first()[touch?"tap":"press"](...(touch?[]:["Enter"]));
    const ord=id=>press("#ordinal-"+id);
    const size=()=>p.evaluate(()=>document.documentElement.scrollWidth);
    const cue=p.locator("#ordinal-count-cue");
    let rows=0;
    for(const [index,stage] of stages.entries()){
      await p.goto(entry+"#ordinal/"+(index+1));
      if(index<4){await ord("intro");await ord("intro");}
      await ord("begin");
      for(const q of stage.rows){
        const n=q.pieces.length;
        const reversed=q.side==="right"||q.side==="bottom"||
          q.side==="front"&&q.front==="right"||q.side==="back"&&q.front==="left";
        const start=reversed?n-1:0;
        const badStart=n-1-start;
        const goal=reversed?n-q.rank:q.rank-1;
        assert.match(await cue.innerText(),/おなじ ことばの はし/);
        await ord("start-"+badStart);
        await ord("check");
        assert.match(await p.locator("#ordinal-feedback").innerText(),/はしの ことば/);
        await ord("start-"+start);
        await ord("check");
        const expectedArrow=q.side==="top"?"↓":q.side==="bottom"?"↑":reversed?"←":"→";
        assert.equal((await p.locator(".ordinal-origin [aria-label=ここから]").first().textContent()).trim(),expectedArrow);
        if(stage.phases.includes("mode")){
          await ord("point");await ord("check");
        }
        assert.match(await cue.innerText(),/はしを「1」/);
        if(stage.phases.includes("read")){
          assert.equal(await p.locator(".ordinal-grid .ordinal-line").count(),2);
          assert.equal(await p.locator(".ordinal-active .ordinal-target").count(),1);
          assert.equal(await cue.getAttribute("data-action-cue"),"type");
          await p.locator("#ordinal-number").fill(String(q.rank));
          await ord("check");
        }else{
          assert.equal(await p.locator(".ordinal-active .ordinal-first").count(),0);
          const wrong=goal===start?badStart:start;
          await ord("piece-"+wrong);await ord("check");
          assert.match(await cue.innerText(),/はしを「1」/);
          assert.equal(await p.locator("#lesson-action-note").count(),0);
          if(q.rank>1){
            assert.equal(await p.locator(".ordinal-active .ordinal-first").count(),1);
            assert.equal(await p.locator("#ordinal-piece-"+start+" .ordinal-first").textContent(),"1");
            assert.equal(await p.locator("#ordinal-piece-"+goal+" .ordinal-first").count(),0);
          }
          if(rows===0){
            await p.reload();
            assert.match(await cue.innerText(),/はしを「1」/);
            assert.equal(await p.locator("#ordinal-piece-"+start+" .ordinal-first").textContent(),"1");
          }
          await ord("piece-"+goal);await ord("check");
        }
        if(stage.phases.includes("range")){
          await ord("range");await ord("check");
          assert.equal(await cue.getAttribute("data-action-cue"),"trace");
          await ord("method");
          assert.match(await cue.innerText(),/さいごの 人を おそう/);
          await ord("piece-"+goal);await ord("check");
        }
        assert.equal(await size(),width);
        await ord("next");
        rows++;
      }
    }

    await p.goto(entry+"#numbers/3");
    const np=id=>press("#np-"+id);
    const field=i=>p.locator("#np-digit-"+i);
    async function submit(a,b){
      await field(0).fill(String(a));await field(1).fill(String(b));await np("check");
    }
    const state=()=>p.evaluate(key=>JSON.parse(localStorage.getItem(key))[2],placeKey);
    const countText=p.locator("#np-count-text");
    const tiles=p.locator(".np-places");
    const assertBoard=async(tens,ones)=>{
      assert.equal(await tiles.locator(".ten").count(),tens);
      assert.equal(await tiles.locator(".loose .dot").count(),ones);
      assert.equal(await tiles.locator('[role="listitem"]').count(),tens+ones);
      assert.equal(await tiles.locator('[role="img"][aria-label]').count(),0);
      assert.equal(await size(),width);
    };
    await np("model");await np("begin");
    await submit(6,4);assert.match(await p.locator("#np-help").innerText(),/たば/);
    await submit(4,6);await np("next");
    await assertBoard(5,2);
    assert.equal(await countText.isVisible(),false);
    assert.equal(await countText.textContent(),"");
    await field(0).fill("5");
    await p.reload();
    assert.equal(await field(0).inputValue(),"5");
    assert.equal(await countText.textContent(),"");
    await assertBoard(5,2);
    await submit(5,2);await np("next");
    assert.deepEqual((await state()).results[0],{firstIndependent:false,supported:true,retryIndependent:true});
    await assertBoard(7,0);
    await submit(7,1);assert.match(await p.locator("#np-help").innerText(),/ばら/);
    await submit(7,0);await np("next");
    await assertBoard(8,0);
    assert.equal(await countText.textContent(),"");
    await np("counts");
    assert.match(await countText.innerText(),/8つ。ばらが 0こ/);
    await p.reload();
    assert.match(await countText.innerText(),/8つ。ばらが 0こ/);
    await np("counts");
    assert.equal(await countText.textContent(),"");
    await submit(8,0);await np("next");
    assert.deepEqual((await state()).results[1],{firstIndependent:false,supported:true,retryIndependent:false});

    await submit(8,3);await submit(3,8);await np("next");
    await p.evaluate(key=>{
      const stored=JSON.parse(localStorage.getItem(key));
      delete stored[2].placeDiagram;
      localStorage.setItem(key,JSON.stringify(stored));
    },placeKey);
    await p.reload();
    await assertBoard(7,5);
    assert.equal(await countText.textContent(),"");
    await submit(7,5);await np("next");
    assert.deepEqual((await state()).results[2],{firstIndependent:false,supported:true,retryIndependent:false});
    console.log(width+"px: "+rows+" ordinal rows, origin recovery, countable retry, optional support, history and reload");
  }finally{await ctx.close();}
}

(async()=>{
  const browser=await chromium.launch({channel:"chrome"});
  try{
    for(const width of [320,390,1024])await audit(browser,width);
  }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
