"use strict";

const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const {execFileSync}=require("node:child_process");
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||"playwright");
const fractions=require("../fraction-operations-data");
const root=path.resolve(__dirname,"..");
const legacy=process.argv.includes("--before");
const origin="https://lesson-test.invalid";
const contents={
  ".html":"text/html; charset=utf-8",".js":"application/javascript; charset=utf-8",".css":"text/css; charset=utf-8",
};

(async()=>{
  const browser=await chromium.launch({channel:"chrome"});
  const context=await browser.newContext({viewport:{width:320,height:850},hasTouch:true});
  const baseline=new Set(["practice-retry.js","relation-app.js","fraction-operations-app.js"]);
  await context.route("**/*",route=>{
    const url=new URL(route.request().url());
    if(url.origin!==origin) return route.abort();
    const name=url.pathname.slice(1)||"index.html";
    const file=path.join(root,name);
    if(!fs.existsSync(file)) return route.fulfill({status:404});
    const contentType=contents[path.extname(name)];
    if(legacy && baseline.has(name)){
      const body=execFileSync("git",["show","91171b3:"+name],{cwd:root});
      return route.fulfill({body,contentType});
    }
    return route.fulfill({path:file,contentType});
  });
  const page=await context.newPage();
  const errors=[];
  page.on("pageerror",e=>errors.push(e.message));
  const at=id=>page.locator("#"+id);
  const tap=id=>at(id).tap();
  const enter=id=>at(id).press("Enter");
  const saved=(unit,index)=>page.evaluate(([unit,index])=>
    JSON.parse(localStorage.getItem("sansu-hitotsuzutsu-"+unit+"-v1"))[index],[unit,index]);
  const fits=async()=>assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
  async function number(id,value){
    await at(id).fill(String(value));
    await enter(id);
  }
  async function division(){
    const read=()=>saved("division-remainder",5);
    const operands=async()=> (await page.locator(".rl-story").innerText()).match(/\d+/g).map(Number);
    const now=async()=> (await operands()).join("/");
    await page.goto(origin+"/#division-remainder/6");
    assert.equal(await now(),"38/7");
    await number("rl-value",1);
    const seen=new Set(["38/7"]);
    const timeline=[];
    for(let round=1;round<=4;round++){
      await tap("rl-practice");
      const supported=await now();
      assert.ok(!seen.has(supported));
      seen.add(supported);
      const [n,d]=await operands(), q=Math.floor(n/d);
      for(let i=0;i<q;i++) await tap("rl-move");
      await tap("rl-board-check");
      if(round===2 && !legacy){
        await at("rl-value").fill(String(q));
        await page.reload();
        assert.equal(await at("rl-value").inputValue(),String(q));
        assert.equal(await now(),supported);
      }
      await number("rl-value",q);
      const label=await at("rl-next").innerText();
      assert.equal(label,!legacy && round===4?"もう一度、自分で":"あたらしい 問題へ");
      await enter("rl-next");
      const retry=await now();
      timeline.push(supported+" → "+retry);
      assert.equal(seen.has(retry),round===4);
      if(!legacy){
        assert.equal((await read()).recovery.repeated,round===4);
        assert.equal((await read()).recovery.firstAttempt,"1");
        assert.equal((await read()).recovery.firstIssue,"quotient");
        assert.equal(await page.locator("#rl-help").count(),0);
        await fits();
      }
      if(round===4) break;
      seen.add(retry);
      await number("rl-value",Number((await now()).split("/")[0])+1);
    }
    console.log("division "+(legacy?"before":"after")+": "+timeline.join(", "));
    if(legacy) return;
    assert.equal(await page.getByRole("link",{name:"わり算を おさらい"}).getAttribute("href"),"#division");
    await page.reload();
    assert.match(await page.locator(".written-progress").innerText(),/もう一度、自分で/);
    const [n,d]=await operands(), q=Math.floor(n/d);
    for(const answer of [q,n%d,q*d,n]) await number("rl-value",answer);
    await tap("rl-next");
    const result=(await read()).results[0];
    assert.equal(result.retryIndependent,false);
    assert.equal(result.reviewIndependent,true);
    assert.equal(result.firstIssue,"quotient");
    assert.equal(result.firstAttempt,"1");
    assert.equal(result.practice,4);
    assert.equal(await now(),"27/8");
  }

  async function fraction(){
    await page.goto(origin+"/#fraction-multiply/8");
    const unit=fractions.units["fraction-multiply"];
    const original=unit.stages.at(-1).rows[0];
    const read=()=>saved("fraction-multiply",7);
    const expression=()=>page.locator(".fo-equation").innerText();
    assert.equal(await expression(),fractions.problem(unit,original).expression);
    await number("fo-value",1);
    const seen=new Set([await expression()]);
    for(let round=1;round<=4;round++){
      await tap("fo-practice");
      const practice=(await read()).recovery;
      const problem=fractions.problem(unit,fractions.recoveryRow(original,practice.offset));
      assert.equal(await expression(),problem.expression);
      assert.ok(!seen.has(problem.expression));
      seen.add(problem.expression);
      for(const n of [...problem.product,fractions.reduced(problem.product)]) await number("fo-value",n);
      await tap("fo-next");
      const retry=(await read()).recovery;
      const independent=fractions.problem(unit,fractions.recoveryRow(original,retry.offset));
      assert.equal(await expression(),independent.expression);
      assert.equal(seen.has(independent.expression),round===4);
      assert.equal(await at("fo-hint-text").count(),0);
      if(round===4){
        await page.reload();
        assert.equal(await expression(),independent.expression);
        assert.ok(await page.getByText("もう一度、自分で",{exact:true}).isVisible());
        assert.equal(await page.getByRole("link",{name:"前の 段階を 練習する"}).getAttribute("href"),"#fraction-multiply/7");
        await number("fo-value",fractions.reduced(independent.product));
        await enter("fo-next");
        const record=(await read()).results[0];
        assert.equal(record.retryIndependent,false);
        assert.equal(record.reviewIndependent,true);
        assert.equal(record.firstAttempt,"1");
      }else{
        seen.add(independent.expression);
        await number("fo-value",2);
      }
      await fits();
    }
    console.log("fractions: seven distinct exposures, accurate review label and outcome, resume passed");
  }

  try{
    await division();
    if(!legacy) await fraction();
    assert.deepEqual(errors,[]);
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
