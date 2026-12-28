"use strict";

const assert=require("node:assert/strict");
const {pathToFileURL}=require("node:url");
const {resolve}=require("node:path");
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||"playwright");
const {stages,preferredPair,work,confirmationRow}=require("../strategy-data");
const entry=pathToFileURL(resolve(__dirname,"../index.html")).href+"#strategy/2";
const key="sansu-hitotsuzutsu-strategy-v1";

async function verify(browser,width,touch) {
  const page=await browser.newPage({viewport:{width,height:850},hasTouch:touch});
  await page.route(/^https?:/,route=>route.abort());
  const at=id=>page.locator("#strategy-"+id);
  const act=id=>touch?at(id).tap():at(id).press("Enter");
  const read=()=>page.evaluate(key=>JSON.parse(LessonRuns.storage.getItem(key))[1],key);
  const cards=()=>page.locator("[data-tile]").evaluateAll(nodes=>nodes.map(n=>Number(n.dataset.tile)));
  const input=async values=>{
    for(const [i,n] of values.entries())await at("value-"+i).fill(String(n));
    await act("check");
  };
  const errors=[];
  page.on("pageerror",error=>errors.push(error.message));
  try{
    await page.goto(entry);
    await act("example");
    assert.match(await page.locator(".strategy-example").innerText(),/（18 ＋ 12）＋ 7/);
    assert.equal(await page.locator(".strategy-sample-tiles .strategy-counters").count(),3);
    await act("example");await act("example");
    assert.deepEqual(await cards(),[0,1,2]);
    await act("tile-0");await act("tile-2");
    await act("check");
    assert.match(await at("help").innerText(),/カードを 入れかえよう/);
    await act("hint");
    await act("swap-left");
    assert.deepEqual(await cards(),[1,0,2]);
    assert.match(await at("move").innerText(),/^9 ＋ （34 ＋ 16）$/);
    await act("undo");
    assert.deepEqual(await cards(),[0,1,2]);
    assert.deepEqual((await read()).choice,[0,2]);
    await act("swap-right");
    assert.deepEqual(await cards(),[0,2,1]);
    assert.match(await at("move").innerText(),/^（34 ＋ 16） ＋ 9$/);
    await page.reload();
    assert.deepEqual(await cards(),[0,2,1]);
    assert.equal(await page.locator("#strategy-tiles [aria-pressed=true]").count(),2);
    assert.equal(await page.locator("#strategy-tiles .strategy-rods i").count()*10+
      await page.locator("#strategy-tiles .strategy-ones i").count(),59);
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);

    for(const [i,q] of stages[1].rows.entries()){
      const chosen=preferredPair(q), result=work(q,chosen);
      if(i){
        await act("swap-right");
        await act("tile-"+chosen[1]);await act("tile-"+chosen[0]);
      }
      await act("check");
      assert.match(await page.locator(".strategy-path").last().innerText(),new RegExp("^"+q.numbers[0]+" ＋ "+q.numbers[2]));
      assert.equal(await page.locator(".strategy-path").first().innerText(),q.numbers.join(" ＋ ")+
        " ＝ （"+q.numbers[0]+" ＋ "+q.numbers[2]+"） ＋ "+q.numbers[1]);
      await input([result.middle,result.rest,result.end]);
      assert.equal(await at("check").count(),0);
      await act("independent");
      assert.equal(await at("move").count(),0);
      assert.equal(await at("hint").count(),0);
      const variant=confirmationRow(q), pick=preferredPair(variant), v=work(variant,pick);
      const answer=[pick.map(j=>variant.numbers[j]).join("＋"),v.middle,v.rest,v.end];
      if(i===1){
        await input([answer[0],v.middle,v.rest,v.end-1]);
        assert.match(await at("status").innerText(),/もういちど/);
        await page.reload();
        assert.equal(await at("value-3").inputValue(),String(v.end-1));
      }
      await input(answer);
      await act("next");
      const score=(await read()).results[i];
      assert.equal(score.wrong,i===0);
      assert.equal(score.confirmation.wrong,i===1);
      assert.equal(score.confirmation.level,0);
    }
    assert.match(await page.locator(".strategy-lesson").innerText(),/別の 問題を 一度で できたのは 2/);
    await page.evaluate(key=>{
      const all=JSON.parse(LessonRuns.storage.getItem(key));
      all[1]={results:[],keys:false,phase:"work",choice:[0,2],undo:null,values:["","",""],field:0,hint:0,level:0,
        issue:"",wrong:false,modelExample:3};
      LessonRuns.storage.setItem(key,JSON.stringify(all));
    },key);
    await page.reload();
    assert.equal(await at("swap-right").count(),0);
    await act("check");
    assert.equal(await at("value-0").count(),1);
    assert.deepEqual(errors,[]);
    console.log(width+"px: moving cards in either direction, undo, same quantity, parentheses, resumed save and three independent variants");
  }finally{await page.close();}
}

(async()=>{
  const browser=await chromium.launch({channel:"chrome"});
  try{await verify(browser,320,true);await verify(browser,1024,false);}
  finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});

