"use strict";
const assert=require("node:assert/strict");
const data=require("../cross-classification-data");

module.exports=async function scenarios(touch,keyboard,{press,open,width}){
  const action=(page,id,tap)=>press(page,"cross-"+id,tap);
  const state=(page,index)=>page.evaluate(i=>JSON.parse(localStorage.getItem("sansu-hitotsuzutsu-cross-classification-v1")).stages[i],index);
  async function answer(page,id,values,wide=false){
    for(const [i,n] of values.entries()){
      const text=wide?String(n).replace(/[0-9]/g,d=>String.fromCharCode(0xff10+Number(d))):String(n);
      await page.locator("#cross-"+id+"-"+i).fill(text);
    }
  }
  async function series(page,index,tap){
    const stage=data.stages[index];
    await open(page,"cross-classification/"+(index+1));
    for(const [item,q] of stage.rows.entries()){
      const wrongTry=index===0&&item===0, wrongPlan=index===1&&item===0;
      const zero=index===2&&item===0, chosen=item%2===1&&!stage.trial?[...q.axes].reverse():q.axes;
      assert.equal(await page.locator("#cross-hint").count(),stage.independent?0:1);
      await width(page,tap?320:1024);
      if(!stage.trial){
        if(wrongPlan){
          const extra=3-q.axes[0]-q.axes[1];
          await action(page,"axis-"+extra,tap);
          await action(page,"axis-"+q.axes[0],tap);
          await action(page,"check",tap);
          assert.match(await page.locator("#cross-note").textContent(),/手がかり/);
          await action(page,"axis-"+extra,tap);
          await action(page,"axis-"+q.axes[0],tap);
        }
        for(const axis of chosen)await action(page,"axis-"+axis,tap);
        await action(page,"check",tap);
        if(wrongPlan){
          await action(page,"kind-1",tap);
          await action(page,"check",tap);
          assert.match(await page.locator("#cross-note").textContent(),/重なる/);
        }
        await action(page,"kind-0",tap);
        await action(page,"check",tap);
      }
      if(wrongTry){
        const controls=await page.locator(".cross-matrix button").evaluateAll(buttons=>buttons.map(button=>({label:button.textContent,width:button.offsetWidth,height:button.offsetHeight})));
        assert.equal(controls.length,4);
        assert.ok(controls.every(control=>control.label==="おく"&&control.width>=44&&control.height>=44));
        assert.equal(await page.locator("#cross-help").isVisible(),false);
        await action(page,"hint",tap);
        assert.equal(await page.locator("#cross-help").isVisible(),true);
        await action(page,"check",tap);
        assert.match(await page.locator("#cross-note").textContent(),/おいていない/);
      }
      for(const [i,record] of q.records.entries()){
        const expected=data.cell(record,chosen);
        if(wrongTry&&i===0){
          await action(page,"put-"+(expected+1)%4,tap);
          await page.reload({waitUntil:"commit"});
          await page.locator(".cross-record").waitFor();
          assert.equal((await state(page,index)).placed[0],(expected+1)%4);
          if(process.env.CROSS_SORT_SHOT)await page.screenshot({path:process.env.CROSS_SORT_SHOT,fullPage:true});
        }else await action(page,"put-"+expected,tap);
      }
      if(wrongTry){
        await action(page,"check",tap);
        assert.match(await page.locator("#cross-note").textContent(),/行と列/);
        await action(page,"card-0",tap);
        const correct=data.cell(q.records[0],chosen);
        await action(page,"put-"+correct,tap);
        await action(page,"undo",tap);
        assert.equal((await state(page,index)).placed[0],(correct+1)%4);
        await action(page,"put-"+correct,tap);
      }
      await action(page,"check",tap);
      const matrix=data.matrix(q,chosen);
      if(zero){
        const bad=matrix.map((n,i)=>i===matrix.indexOf(0)?1:n);
        await answer(page,"count",bad);
        await action(page,"check",tap);
        assert.match(await page.locator("#cross-note").textContent(),/1枚もない/);
      }
      await answer(page,"count",matrix,wrongTry);
      await action(page,"check",tap);
      if(stage.trial){
        await action(page,"next",tap);
        continue;
      }
      const correct=data.measures(q);
      if(wrongPlan){
        await answer(page,"answer",[correct[1],correct[1]]);
        await action(page,"check",tap);
        assert.match(await page.locator("#cross-note").textContent(),/合計/);
      }
      await answer(page,"answer",correct);
      await action(page,"check",tap);
      if(wrongPlan&&process.env.CROSS_READ_SHOT)await page.screenshot({path:process.env.CROSS_READ_SHOT,fullPage:true});
      await action(page,"next",tap);
    }
    const records=(await state(page,index)).results;
    assert.equal(records.length,stage.rows.length);
    if(index===0){
      assert.equal(records[0].hint,true);
      assert.deepEqual(records[0].issues.map(issue=>issue.code),["unplaced","intersection"]);
      assert.ok(records[0].actions.some(action=>action.undo===0));
    }
    if(index===1)assert.deepEqual(records[0].issues.map(issue=>issue.code),["criteria","kind","marginal"]);
    if(index===2)assert.deepEqual(records.map(record=>record.outcome),["retry","independent","independent","independent"]);
  }
  await Promise.all([(async()=>{await series(touch,0,true);await series(touch,1,true);})(),series(keyboard,2,false)]);
  console.log("All eight datasets through card placement, table, combined condition and marginal total.");
  console.log("Four unseen tasks, reversed axes, zero, full-width entry, invalid table choice, reload and undo verified.");
};
