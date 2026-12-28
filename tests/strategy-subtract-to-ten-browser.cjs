"use strict";

const assert=require("node:assert/strict");
const {pathToFileURL}=require("node:url");
const {resolve}=require("node:path");
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||"playwright");
const {stages,target,work,confirmationRow}=require("../strategy-data");
const entry=pathToFileURL(resolve(__dirname,"../index.html")).href+"#strategy/6";
const key="sansu-hitotsuzutsu-strategy-v1";

async function verify(browser,width,touch) {
  const page=await browser.newPage({viewport:{width,height:850},hasTouch:touch});
  await page.route(/^https?:/,route=>route.abort());
  const at=id=>page.locator("#strategy-"+id);
  const act=id=>touch?at(id).tap():at(id).press("Enter");
  const read=()=>page.evaluate(key=>JSON.parse(LessonRuns.storage.getItem(key))[5],key);
  const input=async values=>{
    for(const [i,n] of values.entries())await at("value-"+i).fill(String(n));
    await act("check");
  };
  const errors=[];
  page.on("pageerror",error=>errors.push(error.message));
  try{
    await page.goto(entry);
    assert.equal(await page.locator(".strategy-example .strategy-ones i").count(),4);
    await act("example");
    assert.match(await page.locator(".strategy-example").innerText(),/先に とった 分/);
    await act("example");await act("example");
    for(const [i,q] of stages[5].rows.entries()){
      const [start,subtract]=q.numbers, first=target(q), w=work(q,first);
      assert.equal(await page.locator("[data-take-one]").count(),first);
      assert.equal(await page.locator(".strategy-model .strategy-rods i").count(),Math.floor(start/10));
      if(i===0){
        await act("take-2");
        await act("check");
        assert.match(await at("help").innerText(),/ばらを 取って/);
        await act("hint-more");await act("hint-more");
        assert.equal(await page.locator("[data-take-one][data-guide]").count(),first-1);
        await act("hint");
        await act("undo");
        assert.equal(await at("take-2").getAttribute("aria-pressed"),"false");
        await act("take-3");
        await page.reload();
        assert.equal(await at("take-3").getAttribute("aria-pressed"),"true");
        assert.deepEqual((await read()).removedOnes,[3]);
        await act("take-3");
        assert.equal((await read()).choice,0);
      }
      for(let id=first-1;id>=0;id--)await act("take-"+id);
      assert.match(await at("move").innerText(),/十の たばだけ/);
      assert.equal(await page.locator("[data-take-one][aria-pressed=true]").count(),first);
      await act("check");
      assert.match(await page.locator(".strategy-path").first().innerText(),new RegExp("^"+subtract+" ＝ "+first+" ＋ □"));
      await input([w.middle,w.rest,w.end]);
      assert.equal(await at("check").count(),0);
      await act("independent");
      assert.equal(await at("hint").count(),0);
      assert.equal(await page.locator("[data-take-one]").count(),0);
      const fresh=confirmationRow(q), take=target(fresh), v=work(fresh,take);
      assert.notDeepEqual(fresh.numbers,q.numbers);
      if(i===1){
        await input([take,v.middle,v.rest,v.end+1]);
        assert.match(await at("status").innerText(),/もういちど/);
        await page.reload();
        assert.equal(await at("value-3").inputValue(),String(v.end+1));
      }
      await input([take,v.middle,v.rest,v.end]);await act("next");
      const result=(await read()).results[i];
      assert.equal(result.wrong,i===0);
      assert.equal(result.confirmation.wrong,i===1);
      assert.equal(result.confirmation.level,0);
    }
    assert.match(await page.locator(".strategy-lesson").innerText(),/別の 問題を 一度で できたのは 2/);
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);
    await page.evaluate(key=>{
      const all=JSON.parse(LessonRuns.storage.getItem(key));
      all[5]={results:[],keys:false,phase:"work",choice:7,undo:null,values:["","",""],field:0,hint:0,level:0,
        issue:"",wrong:false,modelExample:3};
      LessonRuns.storage.setItem(key,JSON.stringify(all));
    },key);
    await page.reload();
    assert.equal(await at("more").count(),1);
    await act("check");
    assert.equal(await at("value-0").count(),1);
    assert.deepEqual(errors,[]);
    console.log(width+"px: all three subtractions; direct removal, wrong choice, undo, resume, old record and fresh checks");
  }finally{await page.close();}
}

(async()=>{
  const browser=await chromium.launch({channel:"chrome"});
  try{await verify(browser,320,true);await verify(browser,1024,false);}
  finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
