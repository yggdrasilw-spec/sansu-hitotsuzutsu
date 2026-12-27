"use strict";

const assert = require("node:assert/strict");
const path = require("node:path");
const {pathToFileURL} = require("node:url");
const {chromium} = require(process.env.PLAYWRIGHT_MODULE || "playwright");
const relation = require("../relation-data.js");
const fraction = require("../fraction-operations-data.js");
const base = pathToFileURL(path.resolve(process.argv[2] || path.join(__dirname,"../index.html"))).href;

(async()=>{
  const browser = await chromium.launch({channel:"chrome"});
  const context = await browser.newContext({viewport:{width:320,height:800},hasTouch:true});
  await context.route("https://**/*",route=>route.abort());
  const page = await context.newPage();
  page.setDefaultTimeout(15000);
  page.setDefaultNavigationTimeout(45000);
  const errors = [];
  page.on("pageerror",error=>errors.push(error.message));
  let touch = true;
  const act = locator => touch ? locator.tap() : locator.press("Enter");
  const at = id => page.locator("#"+id);
  const go = route => page.goto(base+"#"+route,{waitUntil:"domcontentloaded"});
  const data = (id,i) => page.evaluate(([id,i])=>JSON.parse(localStorage.getItem("sansu-hitotsuzutsu-"+id+"-v1"))[i],[id,i]);
  const fits = async () => assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
  const input = async (id,value) => {
    await at(id).fill(String(value));
    await at(id).press("Enter");
  };
  const focused = id => page.waitForFunction(id=>document.activeElement.id===id,id);
  const snapshot = async (id,stage) => {
    if (process.env.QA_SHOTS) await page.screenshot({path:path.join(process.env.QA_SHOTS,id+"-"+stage+".png"),fullPage:true});
  };
  const offer = async prefix => {
    await focused(prefix+"-practice");
    await page.locator("[data-read-question]").filter({hasText:"あなたの 答え"}).waitFor();
    await fits();
  };
  // Check the saved variant against the actual prompt before supplying any answers.
  // Calculate whether a new question was available independently of the app's claim.
  async function recoveryVariant(id,index,mode,makeQuestion,identify,seen,rendered) {
    const {recovery} = await data(id,index);
    assert.equal(recovery.mode,mode);
    assert.ok(Number.isInteger(recovery.offset) && recovery.offset>=1 && recovery.offset<=7);
    const question = makeQuestion(recovery.offset);
    const key = identify(question);
    const available = Array.from({length:7},(_,i)=>identify(makeQuestion(i+1))).some(candidate=>!seen.has(candidate));
    assert.equal(seen.has(key),!available, id+" "+mode+" must use a fresh candidate while one exists");
    assert.equal(recovery.repeated,!available);
    assert.equal(await rendered(question),true,id+" displayed question must match the saved variant");
    assert.ok(recovery.visits.includes(key));
    seen.add(key);
    return {question,repeated:!available};
  }

  const relationKey = q => relation.isRemainder(q) ? "÷:"+q.n+":"+q.d : [q.op,q.blank,...q.values].join(":");
  const relationMatches = async q => await page.locator(".rl-story").innerText()===q.story;
  const fractionKey = q => fraction.reduced([q.a,q.b])+(q.divides?"÷":"×")+fraction.reduced([q.c,q.d]);
  const fractionMatches = async q => await page.locator(".fo-equation,#fo-story").first().innerText()===(q.story || q.expression);

  async function relationAnswer(q,step,wrong=false) {
    if (step==="group" || step==="share") {
      for (let n=0;n<q.q;n++) await act(at("rl-move"));
      return act(at("rl-board-check"));
    }
    const options = relation.options(q,step);
    if (options) {
      const correct = relation.target(q,step);
      const option = options.find(([value])=>(value===correct)!==wrong);
      return act(page.locator('#app [data-choice="'+option[0]+'"]'));
    }
    if (step==="write") {
      const equation = relation.equation(q);
      return input("rl-value",wrong?equation.replace(/[+×]/,"−"):equation);
    }
    return input("rl-value",relation.target(q,step)+Number(wrong));
  }

  async function playRelation(id,course) {
    const index = course.stages.length-1;
    const stage = course.stages[index];
    await go(id+"/"+(index+1));
    const seen = new Set();
    let independent = 0;
    for (const [j,original] of stage.rows.entries()) {
      seen.add(relationKey(original));
      assert.ok(await relationMatches(original));
      touch=j%2===0;
      const phases = relation.steps(stage,original);
      const issue = id==="division-remainder" ? ["used","quotient","quotient","context","context","remainder"][j] :
        ["role","write","answer"][j%3];
      for (const phase of phases) {
        const wrong=issue===phase;
        const prompt=await at("rl-prompt").innerText();
        await relationAnswer(original,phase,wrong);
        if (wrong) {
          await offer("rl");
          assert.equal(await at("rl-prompt").innerText(),prompt);
          if (original.share) assert.match(await at("rl-status").innerText(),/一人が もらう 数/);
          break;
        }
      }
      const first=(await data(id,index)).recovery;
      assert.equal(first.firstIssue,issue);
      assert.equal(first.round,0);
      assert.ok(first.firstAttempt);
      const attempt = first.firstAttempt;
      assert.ok((await page.locator("[data-read-question]").filter({hasText:"あなたの 答え"}).innerText()).endsWith(attempt));
      const originalStory = await page.locator(".rl-story").innerText();
      if (!j) {
        await snapshot(id,"offer");
        await page.reload({waitUntil:"domcontentloaded"});
      }
      await act(at("rl-practice"));
      const rounds=id==="division-remainder" && j===0 ? 2 : 1;
      let repeated;
      for (let round=1;round<=rounds;round++) {
        const practicedStep=round===1?issue:"whole";
        const {question:practice} = await recoveryVariant(id,index,"practice",
          offset=>relation.recoveryQuestion(stage,original,offset,practicedStep),relationKey,seen,relationMatches);
        assert.notEqual(await page.locator(".rl-story").innerText(),originalStory);
        assert.match(await at("stage-title").innerText(),/ヒントつき/);
        assert.ok(await at("rl-help").isVisible());
        for (const step of relation.steps(stage,practice)) await relationAnswer(practice,step);
        await act(at("rl-next"));
        const next = await recoveryVariant(id,index,"retry",
          offset=>relation.recoveryQuestion(stage,original,offset),relationKey,seen,relationMatches);
        const retry = next.question;
        repeated = next.repeated;
        assert.equal(await page.locator("#rl-hint,#rl-help").count(),0);
        assert.match(await page.locator(".written-progress").innerText(),
          repeated ? /もう一度、自分で/ : /あたらしい 問題を 自分で/);
        if (!j && round===1) await snapshot(id,"retry");
        for (const step of relation.steps(stage,retry)) {
          const wrong=round<rounds && step==="whole";
          await relationAnswer(retry,step,wrong);
          if (wrong) {
            await offer("rl");
            assert.equal((await data(id,index)).recovery.firstIssue,issue);
            await act(at("rl-practice"));
            break;
          }
        }
      }
      await act(at("rl-next"));
      const result=(await data(id,index)).results[j];
      assert.equal(result.firstIssue,issue);
      assert.equal(result.practice,rounds);
      assert.equal(result.firstAttempt,attempt);
      assert.equal(result.retryIndependent,!repeated);
      assert.equal(result.reviewIndependent,repeated);
      assert.equal(result.checks.length,phases.length);
      assert.ok(result.checks.every(check=>check.firstTry && !check.support));
      independent += Number(!repeated);
      await fits();
    }
    assert.match(await page.locator(".rl-lesson").innerText(),/自分で できた 問題\s+0 \/ 6/);
    const summary = await page.locator(".rl-lesson").innerText();
    assert.ok(summary.includes("別の 問題で 自分で できたのは "+independent+"問"));
    assert.equal(independent,stage.rows.length);
    console.log(id+" "+independent+" fresh, 0 reviewed");
  }

  async function fractionAnswer(q,phase) {
    const value=fraction.targets[phase](q);
    if (typeof value==="string") {
      await act(at("fo-pick-"+value));
      return act(at("fo-check"));
    }
    const answer=["reciprocal","convert"].includes(phase) ? fraction.fraction(value) : fraction.reduced(value);
    return input("fo-value",answer);
  }

  async function playFraction(id,unit) {
    const index=unit.stages.length-1;
    const stage=unit.stages[index];
    await go(id+"/"+(index+1));
    const seen = new Set();
    let independent = 0;
    for (const [j,row] of stage.rows.entries()) {
      touch=j%2===1;
      const original=fraction.problem(unit,row);
      seen.add(fractionKey(original));
      assert.ok(await fractionMatches(original));
      const makeQuestion = offset=>fraction.problem(unit,fraction.recoveryRow(row,offset));
      if (!j) {
        await input("fo-value","2/0");
        assert.equal(await at("fo-practice").count(),0);
        assert.ok(await at("fo-value").isVisible());
      }
      const wrong=!j && original.divides ? fraction.reduced([original.a*original.c,original.b*original.d]) :
        fraction.reduced([original.product[0]+original.product[1],original.product[1]]);
      const prompt=await at("fo-prompt").innerText();
      const originalText=await page.locator(".fo-equation,#fo-story").first().innerText();
      await input("fo-value",wrong);
      await offer("fo");
      assert.equal(await at("fo-prompt").innerText(),prompt);
      assert.equal(await page.locator(".fo-equation,#fo-story").first().innerText(),originalText);
      const {firstIssue:issue,firstAttempt} = (await data(id,index)).recovery;
      assert.equal(firstAttempt,wrong);
      if (!j) {
        await snapshot(id,"offer");
        await page.reload({waitUntil:"domcontentloaded"});
      }
      await act(at("fo-practice"));
      const rounds=original.divides && !j ? 2 : 1;
      let repeated;
      for (let round=1;round<=rounds;round++) {
        const {question:practice} = await recoveryVariant(id,index,"practice",makeQuestion,fractionKey,seen,fractionMatches);
        assert.ok(await at("fo-hint-text").isVisible());
        assert.match(await at("stage-title").innerText(),/ヒントつき/);
        if (!j && round===1) await snapshot(id,"practice");
        const latestIssue=(await data(id,index)).recovery.issue;
        for (const phase of fraction.practicePhases(practice,latestIssue)) await fractionAnswer(practice,phase);
        await act(at("fo-next"));
        const next = await recoveryVariant(id,index,"retry",makeQuestion,fractionKey,seen,fractionMatches);
        repeated = next.repeated;
        assert.equal(await page.locator("#fo-hint,#fo-hint-text").count(),0);
        assert.match(await page.locator(".fo-lesson").innerText(),
          repeated ? /もう一度、自分で/ : /新しい 問題を 自分で/);
        if (round<rounds) {
          await input("fo-value","0");
          await offer("fo");
          assert.equal((await data(id,index)).recovery.firstIssue,issue);
          await act(at("fo-practice"));
        } else await fractionAnswer(next.question,"answer");
      }
      await act(at("fo-next"));
      const result=(await data(id,index)).results[j];
      assert.equal(result.outcome,"assisted");
      assert.equal(result.practice,rounds);
      assert.equal(result.firstIssue,issue);
      assert.equal(result.firstAttempt,wrong);
      assert.equal(result.retryIndependent,!repeated);
      assert.equal(result.reviewIndependent,repeated);
      independent += Number(!repeated);
      await fits();
    }
    assert.match(await page.locator(".fo-lesson").innerText(),/初回に自分でできた問題 0問/);
    const summary = await page.locator(".fo-lesson").innerText();
    assert.ok(summary.includes("別の 問題で 自分で できたのは "+independent+"問"));
    assert.equal(independent,stage.rows.length);
    console.log(id+" "+independent+" fresh, 0 reviewed");
  }

  try {
    for (const [id,course] of Object.entries(relation.courses)) {
      await playRelation(id,course);
      console.log(id+" 6 recovery paths");
    }
    for (const [id,unit] of Object.entries(fraction.units)) {
      await playFraction(id,unit);
      console.log(id+" 7 recovery paths");
    }
    assert.deepEqual(errors,[]);
  } finally {await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
