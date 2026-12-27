"use strict";
const assert=require("node:assert/strict");

module.exports=async function scenarios(touch,keyboard,{press,open,width}){
  const tap=(page,id,useTouch)=>press(page,"g2a-"+id,useTouch);
  const status=page=>page.locator("#g2a-status").textContent();
  const stored=(page,key,index)=>page.evaluate(({key,index})=>
    JSON.parse(localStorage.getItem("sansu-hitotsuzutsu-"+key+"-v1")).stages[index],{key,index});
  await open(touch,"grade/2");
  assert.ok(await touch.locator('details[data-unit="g2-tiling"]').count());
  assert.ok(await touch.locator('details[data-unit="g2-factor-pairs"]').count());

  const tile=id=>tap(touch,id,true);
  async function place(x,y,turned){
    if((await touch.locator("#g2a-turn").count()) && (await touch.locator("#g2a-turn").textContent()).includes("たて")!==turned)await tile("turn");
    await tile("cell-"+x+"-"+y);
    await tile("put");
  }
  await open(touch,"g2-tiling/1");
  await width(touch,320);
  await tile("check");
  assert.match(await status(touch),/空いて/);
  await place(2,0,false);
  await tile("check");
  assert.match(await status(touch),/すき間も/);
  await tile("next");
  assert.equal((await stored(touch,"g2-tiling",0)).results[0].outcome,"practice");

  await open(touch,"g2-tiling/2");
  await tile("hint");
  assert.equal(await touch.locator(".g2a-mark").count(),1);
  await place(3,0,false);
  assert.match(await status(touch),/はみ出す/);
  await place(3,0,true);
  await place(3,1,true);
  assert.match(await status(touch),/かさなる/);
  await tile("undo");
  await place(3,0,true);
  await touch.reload({waitUntil:"domcontentloaded"});
  assert.equal((await stored(touch,"g2-tiling",1)).placed.length,1);
  for(const p of [[2,0,true],[0,0,false],[0,1,false],[0,2,false],[2,2,false]])await place(...p);
  await tile("check");
  await tile("next");
  const practice=(await stored(touch,"g2-tiling",1)).results[0];
  assert.ok(practice.hint&&practice.actions.some(action=>action.undo));

  await open(touch,"g2-tiling/3");
  assert.equal(await touch.locator(".g2a-anchors").evaluate(el=>getComputedStyle(el).display),"grid");
  const sizes=await touch.locator(".g2a-anchors button").evaluateAll(els=>els.map(el=>[el.offsetWidth,el.offsetHeight]));
  assert.ok(sizes.every(([w,h])=>w>=44&&h>=44));
  assert.equal(await touch.locator("#g2a-hint").count(),0);
  for(const p of [[4,0,true],[0,1,false],[0,0,false],[2,0,false],[2,1,false]])await place(...p);
  await width(touch,320);
  await tile("check");
  await tile("next");
  assert.equal((await stored(touch,"g2-tiling",2)).results[0].outcome,"independent");

  const key=id=>tap(keyboard,id,false);
  const pair=async(a,b)=>{
    await key("number-"+a);await key("number-"+b);await key("add");
  };
  await open(keyboard,"g2-factor-pairs/1");
  assert.equal(await keyboard.locator("#g2a-number-2").count(),0);
  await key("intro");
  assert.match(await keyboard.locator("#g2a-prompt").textContent(),/16こ/);
  await key("intro");
  assert.deepEqual((await stored(keyboard,"g2-factor-pairs",0)).results,[]);
  await pair(2,6);
  await pair(6,2);
  assert.match(await status(keyboard),/同じ 組/);
  await key("erase");
  await pair(3,4);
  await key("next");
  await open(keyboard,"g2-factor-pairs/2");
  await width(keyboard,1024);
  assert.equal(await keyboard.locator("#g2a-hint").count(),0);
  await pair(2,9);await pair(3,6);await key("next");
  await pair(4,6);await pair(3,8);await key("next");
  assert.deepEqual((await stored(keyboard,"g2-factor-pairs",1)).results.map(v=>v.outcome),["independent","independent"]);
  console.log("6 new questions, touch and keyboard, alternate order and orientation, overlap and gaps, undo, hints and persisted results.");
};
