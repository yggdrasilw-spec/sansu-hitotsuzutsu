"use strict";

const assert=require("node:assert/strict");
const path=require("node:path");
const {pathToFileURL}=require("node:url");
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||"playwright");
const {units,targets,ratioRecovery,ratioIdentity,ratioPrerequisite}=require("../grade6-volume-ratio-data");

(async()=>{
  const browser=await chromium.launch({channel:"chrome"});
  const context=await browser.newContext({viewport:{width:320,height:820},hasTouch:true});
  await context.route("https://**/*",route=>route.abort());
  const page=await context.newPage();
  const errors=[];
  page.on("pageerror",error=>errors.push(error.message));
  const at=id=>page.locator("#g6-"+id);
  const read=()=>page.evaluate(()=>JSON.parse(localStorage.getItem("sansu-hitotsuzutsu-ratio-v1"))[7]);
  const situation=()=>at("form").locator("[data-read-question]").first().innerText();
  const originalQuestions=units.ratio.stages.at(-1).rows;
  const errorsByItem=["12:17","35/22","12:22","52","209"];
  const firstIssues=["ratioReverse","ratioReverse","simpleRatio","pairedAmount","rightShare"];
  const press=(id,touch)=>touch?at(id).tap():at(id).press("Enter");
  async function fits() {
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
  }
  async function input(value,touch) {
    await at("value").fill(String(value));
    if (touch) await at("check").tap();
    else await at("value").press("Enter");
  }
  async function answer(q,touch) {
    for (const key of q.phases) {
      const suffix=key==="partsTotal"?"こ分":["onePart","rightShare","pairedAmount"].includes(key)?"こ":"";
      await input(targets[key](q)+suffix,touch);
      await fits();
    }
  }

  try {
    await page.goto(pathToFileURL(path.resolve(__dirname,"../index.html")).href+"#ratio/8");
    await input("12/",false);
    assert.equal(await at("practice").count(),0);
    assert.equal(await at("value").inputValue(),"12/");
    for (const [i,original] of originalQuestions.entries()) {
      const touch=i%2===0;
      const firstContext=await situation();
      const firstPrompt=await at("prompt").innerText();
      await input(errorsByItem[i],touch);
      assert.equal(await situation(),firstContext);
      assert.equal(await at("prompt").innerText(),firstPrompt);
      assert.ok((await at("form").innerText()).includes(errorsByItem[i]));
      assert.equal(await at("check").count(),0);
      assert.equal(await page.evaluate(()=>document.activeElement.id),"g6-help");
      await page.keyboard.press("Enter");
      assert.ok((await at("form").innerText()).includes(errorsByItem[i]));
      assert.equal((await read()).results.length,i);
      if (i===0) {
        await page.reload({waitUntil:"domcontentloaded"});
        assert.ok((await at("form").innerText()).includes(errorsByItem[i]));
      }
      const repeats=i===0?17:i===2?6:1;
      const seen=new Set([ratioIdentity(original)]);
      let lastPractice,lastRetry;
      for (let round=1;round<=repeats;round++) {
        await press("practice",touch);
        const practiceState=(await read()).recovery;
        const practice=ratioRecovery(original,practiceState.offset,true);
        const practiceKey=ratioIdentity(practice);
        assert.equal(practiceState.repeated,seen.has(practiceKey));
        seen.add(practiceKey);
        const practiceContext=await situation();
        assert.notEqual(practiceContext,firstContext);
        if (lastPractice) assert.notEqual(practiceContext,lastPractice);
        lastPractice=practiceContext;
        assert.ok(await at("hint-text").isVisible());
        await page.getByText("最初の問題と答えを見る",{exact:true}).tap();
        const first=at("first-attempt").locator("p");
        assert.equal(await first.nth(0).innerText(),firstContext);
        assert.equal(await first.nth(2).innerText(),"あなたの答え "+errorsByItem[i]);
        if (i===0 && round===1) {
          await at("value").fill("3:");
          await page.reload({waitUntil:"domcontentloaded"});
          assert.equal(await at("value").inputValue(),"3:");
        }
        await answer(practice,touch);
        assert.equal(await page.evaluate(()=>document.activeElement.id),"g6-prompt");
        await page.keyboard.press("Enter");
        assert.ok(await at("next").isVisible());
        assert.equal((await read()).results.length,i);
        await press("next",touch);
        const retryState=(await read()).recovery;
        const retry=ratioRecovery(original,retryState.offset);
        const retryKey=ratioIdentity(retry);
        assert.equal(retryState.repeated,seen.has(retryKey));
        const repeated=i===0 && round>=16 || i===2 && round>=4;
        assert.equal(retryState.repeated,repeated);
        const label=repeated?"もう一度、自分で":"新しい 問題を 自分で";
        assert.ok(await page.getByText(label,{exact:true}).isVisible());
        if(repeated){
          const link=page.getByRole("link",{name:"この考え方をおさらいする"});
          assert.equal(await link.getAttribute("href"),"#ratio/"+ratioPrerequisite[original.phases[0]]);
          if(round===repeats){
            await link.tap();
            await page.locator("#g6-form").waitFor();
            assert.equal(new URL(page.url()).hash,"#ratio/"+ratioPrerequisite[original.phases[0]]);
            await page.goBack();
            assert.ok(await page.getByText(label,{exact:true}).isVisible());
          }
        }
        seen.add(retryKey);
        const retryContext=await situation();
        assert.notEqual(retryContext,practiceContext);
        assert.notEqual(retryContext,firstContext);
        if (lastRetry) assert.notEqual(retryContext,lastRetry);
        lastRetry=retryContext;
        assert.equal(await at("hint-text").count(),0);
        assert.equal(await at("hint").count(),0);
        assert.equal(await page.locator(".vr-ratio").count(),0);
        if (round<repeats) {
          const skill=retry.phases[0];
          const [a,b]=targets[skill](retry).split(":").map(Number);
          const failure=skill==="ratioWrite"?b+":"+a:2*a+":"+2*b;
          await input(failure,touch);
          assert.equal(await situation(),retryContext);
          assert.ok((await at("form").innerText()).includes(failure));
          const pending=await read();
          assert.equal(pending.recovery.firstAttempt.input,errorsByItem[i]);
          assert.equal(pending.recovery.firstAttempt.context,firstContext);
          assert.equal(pending.recovery.firstIssue,firstIssues[i]);
          assert.equal(pending.recovery.practice,round);
        } else {
          await at("value").fill("3");
          const draftContext=await situation();
          await page.reload({waitUntil:"domcontentloaded"});
          assert.equal(await at("value").inputValue(),"3");
          assert.equal(await situation(),draftContext);
          await answer(retry,touch);
          await press("next",touch);
        }
      }
      const result=(await read()).results[i];
      assert.equal(result.type,"supported");
      assert.equal(result.firstIssue,firstIssues[i]);
      assert.equal(result.firstAttempt.input,errorsByItem[i]);
      assert.equal(result.firstAttempt.context,firstContext);
      assert.equal(result.practice,repeats);
      assert.equal(result.retryIndependent,i!==0 && i!==2);
      assert.equal(result.reviewIndependent,i===0 || i===2);
      assert.equal((await read()).results.length,i+1);
      console.log(original.phases[0]+": "+repeats+" rounds, new/review classification, saved initial answer");
    }
    const summary=await page.locator(".geo-lesson").innerText();
    assert.match(summary,/初回に自分でできた問題 0 問/);
    assert.match(summary,/別の 問題で 自分で できたのは 3問/);
    assert.match(summary,/前に 解いた 問題を 自分で やり直せたのは 2問/);
    assert.deepEqual(errors,[]);
  } finally { await browser.close(); }
})().catch(error=>{console.error(error);process.exitCode=1;});
