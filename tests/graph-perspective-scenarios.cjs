"use strict";
const assert=require("node:assert/strict");
const data=require("../graph-perspective-data");

module.exports=async function scenarios(touch,keyboard,{press,open,width}){
  const action=(page,id,touch)=>press(page,"view-"+id,touch);
  const state=(page,index)=>page.evaluate(i=>JSON.parse(localStorage.getItem("sansu-hitotsuzutsu-graph-perspective-v1")).stages[i],index);
  async function series(page,index,touch){
    const stage=data.stages[index];
    await open(page,"graph-perspective/"+(index+1));
    await width(page,touch?320:1024);
    if(!stage.independent){
      assert.equal(await page.locator("#view-exercise form").count(),0);
      const cards=()=>page.locator(".view-bins .view-card").allTextContents();
      const before=(await cards()).sort();
      await action(page,"intro",touch);
      if(index===1) await page.reload({waitUntil:"domcontentloaded"});
      assert.deepEqual((await cards()).sort(),before);
      assert.equal((await state(page,index)).hint,false);
      await action(page,"intro",touch);
      await page.locator("#view-exercise form").waitFor();
    } else {
      assert.equal(await page.locator("#view-intro").count(),0);
    }
    let first=true;
    for(const q of stage.rows)for(const goal of q.goals){
      const {axis}=goal, p=data.problem(q,axis);
      assert.equal(await page.locator("#view-hint").count(),stage.independent?0:1);
      if(index===0&&first){
        await action(page,"axis-"+(1-axis),touch);
        await action(page,"check",touch);
        assert.match(await page.locator("#view-status").textContent(),/もう一度/);
        await action(page,"hint",touch);
        assert.equal(await page.locator("#view-help").isVisible(),true);
        if(process.env.PERSPECTIVE_STOCK_SHOT) await page.screenshot({path:process.env.PERSPECTIVE_STOCK_SHOT,fullPage:true});
      }
      await action(page,"axis-"+axis,touch);
      await action(page,"check",touch);
      for(const [i,pair] of q.cards.entries()){
        await action(page,"card-"+i,touch);
        await action(page,"bin-"+pair[axis],touch);
        if(index===0&&first&&i===0){
          await action(page,"undo-0",touch);
          await action(page,"card-0",touch);
          await action(page,"bin-"+pair[axis],touch);
          await page.reload({waitUntil:"commit"});
          assert.equal(await page.locator("#view-card-0").count(),0);
        }
      }
      await action(page,"check",touch);
      for(const [i,count] of p.counts.entries()){
        const digit=index===0&&first?String.fromCharCode(0xff10+count):String(count);
        await page.locator("#view-value-"+i).fill(digit);
      }
      await action(page,"check",touch);
      if(index===0&&first){
        await action(page,"dot-0-1",touch);
        await action(page,"check",touch);
        assert.match(await page.locator("#view-status").textContent(),/すき間/);
        await action(page,"dot-0-1",touch);
      }
      for(const [i,count] of p.counts.entries()){
        for(let j=0;j<count;j++)await action(page,"dot-"+i+"-"+j,touch);
      }
      await width(page,touch?320:1024);
      if(touch){
        const dots=await page.locator(".view-bar button").evaluateAll(buttons=>buttons.map(button=>button.getBoundingClientRect().toJSON()));
        assert.equal(dots.length,18);
        assert.ok(dots.every(dot=>dot.width>=44&&dot.height>=44));
      }
      if(index===1&&first&&process.env.PERSPECTIVE_GRAPH_SHOT){
        await page.screenshot({path:process.env.PERSPECTIVE_GRAPH_SHOT,fullPage:true});
      }
      await action(page,"check",touch);
      const max=Math.max(...p.counts);
      const best=p.counts.flatMap((n,i)=>n===max?[i]:[]);
      for(const [i,group] of best.entries()){
        await action(page,"claim-"+group,touch);
        if(index===2&&q.id==="new-plate"&&axis===0&&i===0){
          await page.locator("#view-amount").fill(String(max));
          await action(page,"check",touch);
          assert.match(await page.locator("#view-status").textContent(),/同じ/);
        }
      }
      await page.locator("#view-amount").fill(String(max));
      await action(page,"check",touch);
      await action(page,"next",touch);
      first=false;
    }
    const records=(await state(page,index)).results;
    assert.equal(records.length,stage.rows.reduce((sum,q)=>sum+q.goals.length,0));
    if(index===0){
      assert.deepEqual(records[0].issues.map(r=>r.code),["criterion","gap"]);
      assert.ok(records[0].hint&&records[0].moves.some(move=>move.undo===0));
    }
    if(index===2){
      assert.equal(records.filter(r=>r.outcome==="independent").length,5);
      assert.deepEqual(records.find(r=>r.outcome==="retry").issues,[{phase:"claim",code:"tie"}]);
      for(const q of stage.rows){
        const pair=records.filter(r=>r.id===q.id);
        assert.deepEqual(pair.map(r=>r.axis),q.goals.map(goal=>goal.axis));
        assert.deepEqual(pair.map(r=>r.sorted.length),[q.cards.length,q.cards.length]);
      }
    }
  }
  await Promise.all([(async()=>{await series(touch,0,true);await series(touch,1,true);})(),series(keyboard,2,false)]);
  console.log("All ten rounds on six datasets: choose a criterion, sort cards, write a table, build a graph and support the conclusion.");
  console.log("Wrong criterion, graph gap, tie, undo, reload, 320px touch and keyboard records verified.");
};
