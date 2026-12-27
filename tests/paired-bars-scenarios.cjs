"use strict";
const assert=require("node:assert/strict");
const d=require("../paired-bars-data.js");
const key="sansu-hitotsuzutsu-paired-bars-v1";

module.exports=async function scenarios(touch,keyboard,{press,open,width}){
  const values=[[15,10],[10,30],[80,40],[150,150],[0,40],[150,150],[20,20],[50,100]];
  let next=0;
  for(const [stageIndex,stage] of d.stages.entries()){
    const useTouch=!stage.solo,page=useTouch?touch:keyboard;
    const tap=id=>press(page,"paired-"+id,useTouch);
    await open(page,"paired-bars/"+(stageIndex+1));
    await width(page,useTouch?320:1024);
    for(const [i,q] of stage.rows.entries()){
      const standaloneWrong=stage.solo&&i===0;
      const selector=([group,series])=>"bar-"+group+"-"+series;
      if(stage.solo)assert.equal(await page.locator("#paired-hint").count(),0);
      if(stageIndex===0&&i===0){
        await tap("hint");
        assert.match(await page.locator(".paired-help").textContent(),/名前/);
        await tap(selector(q.pair[1]));
        await tap("check");
        assert.match(await page.locator("#paired-note").textContent(),/えらぼう/);
        await tap("slot-0");
      }
      await tap(selector(q.pair[0]));
      await tap(selector(q.pair[1]));
      await tap("check");
      if(stageIndex===1&&i===0){
        await page.locator("#paired-tick").fill("1");
        await tap("check");
        assert.match(await page.locator("#paired-note").textContent(),/となり/);
      }
      await page.locator("#paired-tick").fill(String(q.tick));
      if(standaloneWrong){
        await page.reload({waitUntil:"domcontentloaded"});
        assert.equal(await page.locator("#paired-tick").inputValue(),String(q.tick));
      }
      await tap("check");
      const [a,b]=values[next++];
      const entries=[a,b,Math.abs(a-b)];
      for(const [j,n] of entries.entries())await page.locator("#paired-answer-"+j).fill(String(n));
      const choice=a===b?"same":a>b?"first":"second";
      await tap("relation-"+choice);
      if(standaloneWrong){
        await page.locator("#paired-answer-0").fill("20");
        await tap("check");
        assert.match(await page.locator("#paired-note").textContent(),/0から/);
        await page.locator("#paired-answer-0").fill(String(a));
      }
      await width(page,useTouch?320:1024);
      await tap("check");
      assert.match(await page.locator("#paired-note").textContent(),new RegExp("ちがいは "+entries[2]+q.unit));
      await tap("next");
    }
    const result=await page.evaluate(({key,stageIndex})=>JSON.parse(localStorage.getItem(key)).stages[stageIndex].results,{key,stageIndex});
    assert.deepEqual(result.map(r=>r.outcome),stage.solo?["retry","independent","independent","independent"]:["practice","practice"]);
    if(stageIndex===0)assert.equal(result[0].hint,true);
  }
  assert.equal(next,8);
  console.log("8 new questions, guided retry, solo retry vs independent, zero, tie and reload.");
};
