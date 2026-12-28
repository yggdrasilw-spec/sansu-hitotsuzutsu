"use strict";
const assert=require("node:assert/strict");
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||"playwright");
const {pathToFileURL}=require("node:url");
const {resolve}=require("node:path");
const base=process.env.LESSON_URL||pathToFileURL(resolve(__dirname,"../index.html")).href;

(async()=>{
  const browser=await chromium.launch({channel:"chrome"});
  try {
    const p=await browser.newPage({viewport:{width:320,height:800},hasTouch:true,isMobile:true});
    await p.route(/^https?:/,r=>base.startsWith("https:")&&new URL(base).origin===new URL(r.request().url()).origin?r.continue():r.abort());
    await p.goto(base+"#grade/1/numbers");
    const errors=[];
    p.on("pageerror",e=>errors.push(e.message));
    let routes=0,first=0,retries=0;
    await p.evaluate(()=>{window.legacyAuditRoutes=units.numbers.stages.flatMap((_,i)=>NumbersPracticeData.lessons[i]?[]:["numbers/"+(i+1)]);});
    for(const route of await p.evaluate(()=>window.legacyAuditRoutes)){
      await p.evaluate(route=>{location.hash=route;},route);
      await p.waitForFunction(route=>location.hash==="#"+route&&state.stage===Number(route.split("/")[1])-1&&!!document.querySelector("#question #hint"),route);
      const choice=correct=>p.evaluate(correct=>{
        const q=question();
        return sortedOptions(q).findIndex(o=>(o.value===q.correct)===correct);
      },correct);
      for(let i=0;i<3;i++){
        const id=id=>p.locator("#"+id);
        const attempt=async correct=>{
          await p.locator('[data-choice="'+await choice(correct)+'"]').tap();
          await id("check").press("Enter");
        };
        assert.equal(await id("hint").getAttribute("aria-expanded"),"false",route);
        if(i===0) {
          await attempt(false);
          for(let level=0;level<2;level++)await id("hint").tap();
          assert.equal(await id("legacy-example-help").count(),1,route);
          await id("close-hint").tap();
          assert.equal(await id("legacy-example-help").count(),0,route);
          assert.equal(await id("feedback").textContent(),"",route);
          await p.reload();
          assert.equal(await id("hint").getAttribute("aria-expanded"),"false",route);
          await id("hint").tap();
          assert.equal(await id("legacy-example-help").count(),1,route);
        }
        await attempt(true);
        first++;
        assert.equal(await id("legacy-example-help").count(),0,route);
        await id("next").tap();
        if(i===0){
          assert.equal(await id("hint").getAttribute("aria-expanded"),"false",route);
          await attempt(true);
          await id("next").tap();
          retries++;
        }
      }
      assert.equal(await p.locator("#question .complete").count(),1,route);
      const rows=await p.evaluate(route=>JSON.parse(localStorage.getItem("sansu-hitotsuzutsu-v1")).practiceResults[route],route);
      assert.deepEqual(rows[0],{firstIndependent:false,supported:true,retryIndependent:true},route);
      assert.ok(rows.slice(1).every(r=>r.firstIndependent && !r.supported),route);
      routes++;
    }
    assert.deepEqual(errors,[]);
    console.log(JSON.stringify({routes,first,retries}));
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
