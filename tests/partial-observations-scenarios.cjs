"use strict";
const assert=require("node:assert/strict");
const day=require("../day-span-data");
const cases=require("../case-repair-data");

module.exports=async function scenarios(touch,keyboard,{press,open,width}){
  const action=(page,key,id,tap)=>press(page,key+"-"+id,tap);
  const stage=(page,key,i)=>page.evaluate(([key,i])=>JSON.parse(localStorage.getItem("sansu-hitotsuzutsu-"+key+"-v1")).stages[i],[key,i]);
  async function dayInput(page,q,values) {
    for(const [i,value] of values.entries()){
      const input=page.locator("#day-value-"+i);
      if(i===0&&["walk","arrival"].includes(q.kind))await input.selectOption(String(value));
      else await input.fill(String(value));
    }
  }
  await open(touch,"day-span/1");
  await width(touch,320);
  await action(touch,"day","example",true);
  await touch.reload({waitUntil:"commit"});
  await touch.locator("#day-example").waitFor();
  assert.match(await touch.locator("#day-prompt").textContent(),/もう12時間/);
  await action(touch,"day","example",true);
  assert.match(await touch.locator("#day-prompt").textContent(),/24時間/);
  await action(touch,"day","example",true);
  assert.equal((await stage(touch,"day-span",0)).moves.length,0);
  await action(touch,"day","check",true);
  assert.match(await touch.locator("#day-note").textContent(),/帯を/);
  await action(touch,"day","hint",true);
  await action(touch,"day","segment",true);
  await touch.reload({waitUntil:"commit"});
  assert.match(await touch.locator(".day-position").textContent(),/12時間/);
  await action(touch,"day","segment",true);
  await dayInput(touch,day.stages[0].rows[0],[1,12]);
  await action(touch,"day","check",true);
  assert.match(await touch.locator("#day-note").textContent(),/時間を/);
  await dayInput(touch,day.stages[0].rows[0],[1,24]);
  await action(touch,"day","check",true);
  assert.deepEqual((await stage(touch,"day-span",0)).results[0].issues,["incomplete-day","hour"]);
  assert.equal((await stage(touch,"day-span",0)).results[0].hint,true);
  await open(touch,"day-span/2");
  await action(touch,"day","example",true);
  assert.match(await touch.locator("#day-prompt").textContent(),/午前0時は 同じ/);
  await action(touch,"day","example",true);
  assert.match(await touch.locator("#day-prompt").textContent(),/あわせて 40分/);
  await action(touch,"day","example",true);
  assert.equal((await stage(touch,"day-span",1)).moves.length,0);
  await action(touch,"day","step-60",true);
  await action(touch,"day","step-60",true);
  await dayInput(touch,day.stages[1].rows[0],[1,0,0]);
  await action(touch,"day","check",true);
  assert.match(await touch.locator("#day-note").textContent(),/次の日の 午前0時/);
  await action(touch,"day","next",true);
  await action(touch,"day","step-60",true);
  await action(touch,"day","undo",true);
  for(const id of ["step-10","step-10","step-10","step-5"])await action(touch,"day",id,true);
  await width(touch,320);
  assert.match(await touch.locator(".day-position").textContent(),/次の日の 午前0時20分/);
  if(process.env.DAY_SHOT)await touch.screenshot({path:process.env.DAY_SHOT,fullPage:true});
  await dayInput(touch,day.stages[1].rows[1],[1,0,20]);
  await action(touch,"day","check",true);
  assert.equal((await stage(touch,"day-span",1)).results[1].moves.length,4);
  await open(keyboard,"day-span/3");
  for(const [i,q] of day.stages[2].rows.entries()){
    assert.equal(await keyboard.locator("#day-hint").count(),0);
    if(i===0){
      await dayInput(keyboard,q,[0,24,0]);
      await action(keyboard,"day","check",false);
      assert.match(await keyboard.locator("#day-note").textContent(),/1日分/);
    }
    await dayInput(keyboard,q,day.expected(q));
    await action(keyboard,"day","check",false);
    await action(keyboard,"day","next",false);
  }
  assert.deepEqual((await stage(keyboard,"day-span",2)).results.map(r=>r.outcome),
    ["retry","independent","independent","independent","independent","independent"]);
  console.log("Day and time: full-day bands, midnight, undo, reload, six independent questions and day error recovery.");

  async function add(page,pair,tap) {
    await page.locator("#case-repair-first").selectOption(String(pair[0]));
    await page.locator("#case-repair-second").selectOption(String(pair[1]));
    await action(page,"case-repair","add",tap);
  }
  await open(touch,"case-repair/1");
  await width(touch,320);
  await action(touch,"case-repair","ordered",true);
  assert.match(await touch.locator("#case-repair-note").textContent(),/役目/);
  await action(touch,"case-repair","hint",true);
  await action(touch,"case-repair","unordered",true);
  await action(touch,"case-repair","check",true);
  assert.match(await touch.locator("#case-repair-note").textContent(),/二つ以上/);
  await action(touch,"case-repair","drop-1",true);
  await action(touch,"case-repair","undo",true);
  await action(touch,"case-repair","drop-1",true);
  await action(touch,"case-repair","check",true);
  assert.match(await touch.locator("#case-repair-note").textContent(),/記録に ない/);
  await touch.locator("#case-repair-view").selectOption("2");
  await touch.reload({waitUntil:"commit"});
  assert.equal(await touch.locator("#case-repair-view").inputValue(),"2");
  assert.equal(await touch.locator(".repair-list li").count(),1);
  if(process.env.REPAIR_SHOT)await touch.screenshot({path:process.env.REPAIR_SHOT,fullPage:true});
  await add(touch,[2,1],true);
  await action(touch,"case-repair","check",true);
  const guided=(await stage(touch,"case-repair",0)).results[0];
  assert.deepEqual(guided.issues,["rule","duplicate","missing"]);
  assert.ok(guided.hint);
  assert.ok(guided.moves.some(m=>m.undo));
  await open(keyboard,"case-repair/2");
  for(const q of cases.stages[1].rows){
    assert.equal(await keyboard.locator("#case-repair-hint").count(),0);
    await action(keyboard,"case-repair",q.ordered?"ordered":"unordered",false);
    const records=(await stage(keyboard,"case-repair",1)).records;
    const issues=cases.analyze(q,records.map(r=>r.pair));
    for(const i of [...issues.invalid,...issues.duplicate])await action(keyboard,"case-repair","drop-"+records[i].id,false);
    for(const missing of issues.missing)await add(keyboard,missing.split(":").map(Number),false);
    await action(keyboard,"case-repair","check",false);
    await action(keyboard,"case-repair","next",false);
  }
  const written=(await stage(keyboard,"case-repair",1)).results;
  assert.equal(written.length,4);
  assert.ok(written.every(r=>r.outcome==="independent"&&r.moves.some(move=>move.remove)));
  assert.ok(written.slice(0,3).every(r=>r.moves.some(move=>move.add)));
  console.log("Case records: decide the rule, duplicate and missing errors, browser reload, undo and four independent row repairs.");
};
