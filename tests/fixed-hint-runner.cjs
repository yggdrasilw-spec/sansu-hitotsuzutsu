"use strict";
const assert=require("node:assert/strict");
const {writeFileSync}=require("node:fs");
const {pathToFileURL}=require("node:url");
const {resolve}=require("node:path");
const {catalogue}=require("../tools/replay-audit.cjs");
const url=pathToFileURL(resolve(__dirname,"../index.html")).href;
async function run(routes,stage){
  const {chromium}=require(process.env.PLAYWRIGHT_MODULE||"playwright");
  const browser=await chromium.launch({channel:"chrome"});
  const registered=new Set(catalogue().steps.map(([route])=>route)), results=[];
  try{
    const seed=await browser.newPage();
    await seed.route(/^https?:/,r=>r.abort());
    await seed.goto(url);
    const selected=(await seed.evaluate(routes)).filter(route=>registered.has(route)&&
      (!process.env.QA_STAGE||new RegExp(process.env.QA_STAGE).test(route)));
    await seed.close();
    const shards=Number(process.env.QA_SHARDS||1), shard=Number(process.env.QA_SHARD||0);
    assert.ok(Number.isInteger(shards)&&Number.isInteger(shard)&&shards>0&&shard>=0&&shard<shards);
    const pending=selected.filter((_,i)=>i%shards===shard);
    await Promise.all(Array.from({length:Math.min(4,pending.length)},async()=>{
      const page=await browser.newPage({viewport:{width:390,height:844}});
      const errors=[];
      page.on("pageerror",error=>errors.push(error.message));
      try{
        await page.route(/^https?:/,r=>r.abort());
        await page.goto(url);
        for(let route;(route=pending.shift());)results.push(...await page.evaluate(stage,route));
      }finally{await page.close();}
      assert.deepEqual(errors,[]);
    }));
    results.sort((a,b)=>a.route.localeCompare(b.route,"en",{numeric:true})||a.position-b.position);
    if(process.argv[2])writeFileSync(process.argv[2],JSON.stringify(results,null,2)+"\n");
    const failures=results.filter(r=>!r.independent||!r.recovery);
    console.log(JSON.stringify({questions:results.length,complete:results.length-failures.length,
      failures:failures.map(({route,position,independentIssue,recoveryIssue})=>({route,position,independentIssue,recoveryIssue}))},null,2));
    assert.equal(failures.length,0);
  }finally{await browser.close();}
}
module.exports={run};
