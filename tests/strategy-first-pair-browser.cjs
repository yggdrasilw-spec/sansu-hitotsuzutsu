"use strict";

const assert=require("node:assert/strict");
const {pathToFileURL}=require("node:url");
const {resolve}=require("node:path");
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||"playwright");
const {stages,preferredPair,work,confirmationRow}=require("../strategy-data");
const entry=pathToFileURL(resolve(__dirname,"../index.html")).href+"#strategy/1";
const key="sansu-hitotsuzutsu-strategy-v1";

async function verify(browser,width,touch) {
  const page=await browser.newPage({viewport:{width,height:850},hasTouch:touch});
  await page.route(/^https?:/,route=>route.abort());
  const at=id=>page.locator("#strategy-"+id);
  const act=id=>touch?at(id).tap():at(id).press("Enter");
  const read=()=>page.evaluate(key=>JSON.parse(LessonRuns.storage.getItem(key))[0],key);
  const move=()=>at("move").innerText();
  const input=async values=>{
    for(const [i,n] of values.entries())await at("value-"+i).fill(String(n));
    await act("check");
  };
  const errors=[];
  page.on("pageerror",error=>errors.push(error.message));
  try {
    await page.goto(entry);
    assert.equal(await page.locator(".strategy-example .strategy-counters").count(),3);
    await act("example");
    assert.match(await page.locator(".strategy-example").innerText(),/（27 ＋ 13） ＋ 8/);
    await act("example");await act("example");
    assert.deepEqual(await page.locator("[data-tile]").evaluateAll(els=>els.map(e=>e.getAttribute("aria-label"))),
      ["1ばんめ 26","2ばんめ 14","3ばんめ 9"]);
    await act("tile-0");await act("tile-2");
    await act("check");
    assert.match(await at("help").innerText(),/となり合う/);
    assert.equal(await at("exchange").count(),0);
    await act("hint");
    await act("undo");
    for(const [i,q] of stages[0].rows.entries()){
      const pair=preferredPair(q);
      const initial=await read();
      for(const n of (i===1?[2,1,0]:[0,1,2]))if(initial.choice.includes(n)!==pair.includes(n))await act("tile-"+n);
      const result=work(q,pair);
      assert.equal(await at("move").locator(".strategy-ones i").count(),10);
      assert.equal(await page.locator("[data-tile] .strategy-counters:visible").count(),1);
      assert.equal(await at("move").locator(".strategy-rods i").count()*10+10,result.middle);
      if(i===0)assert.match(await move(),/（26 ＋ 14） ＋ 9/);
      if(i===1)assert.match(await move(),/7 ＋ （38 ＋ 12）/);
      await act("exchange");
      assert.equal(await at("move").locator(".strategy-ones i").count(),0);
      assert.equal(await at("move").locator(".strategy-rods i").count()*10,result.middle);
      if(i===0){
        await page.reload();
        await at("move").waitFor();
        assert.equal((await read()).exchange,true);
        await act("undo");
        assert.equal(await at("move").locator(".strategy-ones i").count(),10);
        assert.deepEqual((await read()).choice.slice().sort(),pair);
        await act("exchange");
      }
      await act("check");
      if(i===1)assert.match(await page.locator(".strategy-path").last().innerText(),/^38 ＋ 12 ＝ □/);
      await input([result.middle,result.rest,result.end]);
      assert.equal(await at("check").count(),0);
      await act("independent");
      assert.equal(await at("move").count(),0);
      assert.equal(await at("hint").count(),0);
      const variant=confirmationRow(q), take=preferredPair(variant), numbers=take.map(j=>variant.numbers[j]);
      assert.notDeepEqual(variant.numbers,q.numbers);
      const value=work(variant,take), answers=[numbers.join("＋"),value.middle,value.rest,value.end];
      if(i===0){
        await page.reload();
        await at("value-0").waitFor();
        assert.match(await at("prompt").innerText(),new RegExp(String(variant.numbers[0])));
      }
      if(i===1){
        await input([...answers.slice(0,3),value.end+1]);
        assert.match(await at("status").innerText(),/もういちど/);
      }
      await input(answers);
      await act("next");
      const row=(await read()).results[i];
      assert.equal(row.confirmation.wrong,i===1);
      assert.equal(row.confirmation.level,0);
      assert.equal(row.wrong,i===0);
    }
    assert.match(await page.locator(".strategy-lesson").innerText(),/別の 問題を 一度で できたのは 2/);
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);
    await act("restart");
    for(let n=0;n<3;n++)await act("example");
    await act("tile-0");await act("tile-1");await act("exchange");await act("check");
    await input([40,9,49]);
    assert.match(await at("independent").innerText(),/もう一度/);
    await act("independent");
    assert.equal((await read()).confirmationRepeated,true);
    await input(["8＋22",30,5,35]);await act("next");
    assert.equal((await read()).results[0].confirmation.repeated,true);
    await page.goto(entry);
    await page.evaluate(key=>{
      const saved=JSON.parse(LessonRuns.storage.getItem(key));
      saved[0]={results:[],keys:false,phase:"work",choice:[0,1],undo:null,values:["","",""],field:0,hint:0,level:0,
        issue:"",wrong:false,modelExample:3};
      LessonRuns.storage.setItem(key,JSON.stringify(saved));
    },key);
    await page.reload();
    await act("check");
    assert.equal(await at("value-0").count(),1);
    assert.deepEqual(errors,[]);
    console.log(width+"px: regrouping all three pairs; adjacent grouping, undo, resume, legacy and new independent results.");
  }finally{await page.close();}
}

(async()=>{
 const browser=await chromium.launch({channel:"chrome"});
 try{await verify(browser,320,true);await verify(browser,1024,false);}
 finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1});

