"use strict";
const assert=require("node:assert/strict");
const d=require("../compare-conditions-data");

module.exports=async function scenarios(touch,keyboard,{press,open,width}){
  const action=(page,id,tap)=>press(page,"conditions-"+id,tap);
  const state=(page,index)=>page.evaluate(i=>JSON.parse(localStorage.getItem("sansu-hitotsuzutsu-compare-conditions-v1")).stages[i],index);
  async function run(page,index,tap){
    const stage=d.stages[index];
    await open(page,"compare-conditions/"+(index+1));
    for(const [j,q] of stage.rows.entries()){
      const trial=index===0&&j===0, guided=index===1&&j===0, retry=index===2&&j===0;
      assert.equal(await page.locator("#conditions-hint").count(),stage.solo?0:1);
      if(!stage.trial){
        await action(page,"metric-"+q.metric,tap);
        await action(page,"check",tap);
      }
      await width(page,tap?320:1024);
      if(trial){
        await action(page,"hint",tap);
        await action(page,"mark-0-0",tap);
        await action(page,"mark-1-0",tap);
        await action(page,"check",tap);
        assert.match(await page.locator("#conditions-note").textContent(),/合わない/);
        await page.reload({waitUntil:"domcontentloaded"});
        assert.equal(await page.locator("#conditions-mark-0-0").getAttribute("aria-pressed"),"true");
        await action(page,"mark-0-0",tap);
        await action(page,"mark-1-0",tap);
        if(process.env.CONDITIONS_SELECT_SHOT)await page.screenshot({path:process.env.CONDITIONS_SELECT_SHOT,fullPage:true});
      }
      for(const [i,records] of q.groups.entries())for(const [k,r] of records.entries()){
        if(r.condition===0)await action(page,"mark-"+i+"-"+k,tap);
      }
      await action(page,"check",tap);
      const values=d.observed(q);
      for(const [i,v] of values.entries()){
        const normal=d.format(v);
        const entry=trial?normal.replace(/[0-9]/g,x=>String.fromCharCode(0xff10+Number(x)))+" "+q.unit:normal;
        await page.locator("#conditions-value-"+i).fill(entry);
      }
      await action(page,"check",tap);
      if(!stage.trial){
        const result=d.compare(values);
        await action(page,"result-"+result,tap);
        await action(page,"revision-"+(result===d.compare(d.initial(q))?"keep":"revise"),tap);
        if(retry){
          await action(page,"scope-all",tap);
          await action(page,"check",tap);
          assert.match(await page.locator("#conditions-note").textContent(),/条件を こえて/);
        }
        await action(page,"scope-observed",tap);
        await action(page,"check",tap);
        if(guided&&process.env.CONDITIONS_READ_SHOT)await page.screenshot({path:process.env.CONDITIONS_READ_SHOT,fullPage:true});
      }
      await action(page,"next",tap);
    }
    const results=(await state(page,index)).results;
    assert.equal(results.length,stage.rows.length);
    if(index===0){assert.equal(results[0].hint,true);assert.deepEqual(results[0].issues,[{phase:"select",code:"condition"}]);}
    if(index===2){
      assert.deepEqual(results.map(r=>r.outcome),["retry","independent","independent","independent"]);
      assert.ok(results.some(r=>r.result==="same"));
      assert.ok(results.some(r=>r.revision==="keep"));
    }
  }
  await run(touch,0,true);
  await run(touch,1,true);
  await run(keyboard,2,false);
  console.log("Eight record sets, exact values and units, same-condition selection, reload, revision and four new checks.");
};
