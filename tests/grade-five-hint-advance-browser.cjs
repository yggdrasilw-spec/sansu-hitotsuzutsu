"use strict";
const assert=require("node:assert/strict");
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||"playwright");
const {pathToFileURL}=require("node:url");
const {resolve}=require("node:path");
const base=process.env.LESSON_URL||pathToFileURL(resolve(__dirname,"../index.html")).href;
(async()=>{
  const browser=await chromium.launch({channel:"chrome"});
  try{
    const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
    await page.route(/^https?:/,r=>base.startsWith("https:")&&new URL(base).origin===new URL(r.request().url()).origin?r.continue():r.abort());
    await page.goto(base+"#decimal-multiplication/3");
    const click=id=>page.locator("#g5-"+id).tap();
    const preserved=()=>page.evaluate(()=>JSON.parse(localStorage.getItem("sansu-hitotsuzutsu-decimal-multiplication-v1"))[2]);
    const testAnswer=(i,mode)=>page.evaluate(({i,mode})=>{
      const course=GradeFiveData.courses["decimal-multiplication"];
      return (mode?GradeFiveData.variant(course,course.stages[2],i,mode,mode==="retry"):course.stages[2].rows[i]).answer;
    },{i,mode});
    const send=async answer=>{
      const field=page.locator("#g5-value");
      await field.fill(String(answer));
      await field.press("Enter");
    };
    for(let i=0;i<3;i++){
      assert.equal(await page.locator("#g5-help,.g5-dp-work").count(),0);
      const correct=await testAnswer(i,"");
      if(i!==1){
        await send(0);
        assert.equal((await preserved()).firstMiss,true);
        await click("hint");
        await click("more-hint");
        assert.equal(await page.locator(".g5-dp-work").count(),1);
        await click("hint");
        assert.equal(await page.locator("#g5-help,.g5-dp-work").count(),0);
        assert.equal((await preserved()).usedHelp,true);
        await click("hint");
      }
      await send(correct);
      assert.equal(await page.locator("#g5-help,.g5-dp-work").count(),0,"support in success display");
      await page.reload();
      await page.locator("#g5-next").waitFor();
      assert.equal(await page.locator(".g5-dp-work").count(),0,"support in restored success display");
      await click("next");
      if(i!==1){
        await click("practice");
        await send(await testAnswer(i,"practice"));
        await click("next");
        assert.equal(await page.locator("#g5-help,.g5-dp-work").count(),0);
        await send(await testAnswer(i,"retry"));
        await click("next");
        assert.equal((await preserved()).results[i].retry,"independent");
      }else assert.equal((await preserved()).results[i].outcome,"independent");
    }
    console.log("Grade 5 decimal multiplication: 3 first attempts, 2 practice and independent retries, model hint hidden after success and reload.");
  }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
