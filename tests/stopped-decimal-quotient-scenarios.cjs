"use strict";
const assert=require("node:assert/strict");
const {courses}=require("../grade-five-division-fraction-data.js");
const key="sansu-hitotsuzutsu-decimal-division-v1";

module.exports=async function scenarios(touch,keyboard,{press,open,width}){
  for(const [page,stageIndex,existing,pixels] of [[touch,6,4,320],[keyboard,7,5,1024]]){
    const stage=courses["decimal-division"].stages[stageIndex];
    await page.addInitScript(({key,stageIndex,existing})=>{
      if(localStorage.getItem(key))return;
      localStorage.setItem(key,JSON.stringify({[stageIndex]:{
        results:Array.from({length:existing},()=>({outcome:"independent"})),done:true,value:"",keys:false,
      }}));
    },{key,stageIndex,existing});
    await open(page,"decimal-division/"+(stageIndex+1));
    await page.locator("#g5-value").waitFor();
    assert.match(await page.locator("#g5-prompt").textContent(),/商は/);
    if(stage.solo)assert.equal(await page.locator("#g5-help").count(),0);
    await width(page,pixels);
    const [quotient,remainder]=stage.rows.slice(existing);
    await page.locator("#g5-value").fill(String(quotient.answer));
    await press(page,"g5-value",false);
    await press(page,"g5-next",!stage.solo);
    if(remainder.control){
      const back=page.locator('[data-geometry="remainder-back"]');
      assert.equal(await back.count(),1);
      for(let n=0;n<remainder.model.shift;n++)await back.tap();
      await press(page,"g5-check",true);
    }else{
      assert.match(await page.locator("#g5-prompt").textContent(),/あまり/);
      await page.locator("#g5-value").fill(String(remainder.answer));
      await page.reload({waitUntil:"domcontentloaded"});
      assert.equal(await page.locator("#g5-value").inputValue(),String(remainder.answer));
      await press(page,"g5-value",false);
    }
    await press(page,"g5-next",!stage.solo);
    const state=await page.evaluate(({key,stageIndex})=>JSON.parse(localStorage.getItem(key))[stageIndex],{key,stageIndex});
    assert.equal(state.results.length,stage.rows.length);
    assert.ok(state.done);
    if(stage.solo)assert.deepEqual(state.results.slice(existing).map(r=>r.outcome),["independent","independent"]);
  }
  console.log("4 stopped-quotient questions; completed records resume at the new items; reload and independent results.");
};
