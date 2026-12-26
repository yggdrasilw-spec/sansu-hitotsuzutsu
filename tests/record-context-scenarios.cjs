"use strict";
const assert=require("node:assert/strict");
const data=require("../record-context-data");

module.exports=async function scenarios(touch,keyboard,{press,open,width}){
  const action=(page,id,tap)=>press(page,"records-"+id,tap);
  const state=(page,index)=>page.evaluate(i=>JSON.parse(localStorage.getItem("sansu-hitotsuzutsu-record-context-v1")).stages[i],index);
  async function enter(page,group,values,wide=false){
    for(const [i,n] of values.entries()){
      const value=wide?String(n).replace(/\d/g,d=>String.fromCharCode(0xff10+Number(d))):String(n);
      await page.locator("#records-"+group+"-"+i).fill(value);
    }
  }
  async function complete(page,index,tap){
    await open(page,"record-context/"+(index+1));
    const stage=data.stages[index];
    for(const [j,q] of stage.rows.entries()){
      await width(page,tap?320:1024);
      const trial=index===0&&j===0, guided=index===1&&j===0, solo=index===2&&j===1;
      assert.equal(await page.locator("#records-hint").count(),stage.solo?0:1);
      if(!stage.trial){
        if(guided){
          await action(page,"axis-"+(1-q.axis),tap);
          await action(page,"check",tap);
          assert.match(await page.locator("#records-note").textContent(),/札/);
          await action(page,"hint",tap);
          assert.equal(await page.locator("#records-help").isVisible(),true);
        }
        await action(page,"axis-"+q.axis,tap);
        await action(page,"check",tap);
      }
      if(trial){
        const controls=await page.locator(".records-bin button").evaluateAll(buttons=>buttons.map(button=>[button.offsetWidth,button.offsetHeight]));
        assert.equal(controls.length,3);
        assert.ok(controls.every(([w,h])=>w>=44&&h>=44));
      }
      for(const [i,card] of q.records.entries()){
        if(trial&&i===0){
          await action(page,"put-"+((card[q.axis]+1)%3),tap);
          await page.reload({waitUntil:"commit"});
          await page.locator(".records-bin").first().waitFor();
          assert.equal((await state(page,index)).placed[0],(card[q.axis]+1)%3);
          if(process.env.RECORDS_SHOT)await page.screenshot({path:process.env.RECORDS_SHOT,fullPage:true});
          await action(page,"undo",tap);
        }
        await action(page,"put-"+card[q.axis],tap);
      }
      await action(page,"check",tap);
      const {tally,a,b,relation,gap}=data.read(q);
      await enter(page,"counts",tally,trial);
      await action(page,"check",tap);
      if(stage.trial){
        await action(page,"next",tap);
        continue;
      }
      if(guided||solo){
        await action(page,"chart-"+(1-q.chartIndex),tap);
        await action(page,"check",tap);
        assert.match(await page.locator("#records-note").textContent(),/なまえ|数/);
      }
      await action(page,"chart-"+q.chartIndex,tap);
      if(guided&&process.env.RECORDS_CHART_SHOT)await page.screenshot({path:process.env.RECORDS_CHART_SHOT,fullPage:true});
      await width(page,tap?320:1024);
      await action(page,"check",tap);
      await enter(page,"answers",[a,b,gap]);
      await action(page,"relation-"+relation,tap);
      await action(page,"check",tap);
      await action(page,"next",tap);
    }
    const results=(await state(page,index)).results;
    assert.equal(results.length,stage.rows.length);
    if(index===0)assert.ok(results[0].moves.some(move=>move.undo===0));
    if(index===1)assert.deepEqual(results[0].issues.map(issue=>issue.code),["criterion","chart-axis"]);
    if(index===2){
      assert.deepEqual(results.map(result=>result.outcome),["independent","retry","independent","independent"]);
      assert.equal(results[1].relation,"same");
    }
  }
  await complete(touch,0,true);
  await complete(touch,1,true);
  await complete(keyboard,2,false);
  console.log("All eight record sets, fullwidth numerals, date/place criterion, card undo and reload, graph match and tied conclusion.");
  console.log("Four unseen tasks record first success or retry separately.");
};
