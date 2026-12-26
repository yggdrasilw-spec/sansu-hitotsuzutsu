"use strict";

const assert=require("node:assert/strict");
const data=require("../g5-treatment-data");

module.exports=async function scenarios(touch,keyboard,{press,open,width}){
  const action=(page,id,tapped)=>press(page,"g5t-"+id,tapped);
  const read=(page,key,index)=>page.evaluate(([key,index])=>
    JSON.parse(localStorage.getItem("sansu-hitotsuzutsu-"+key+"-v1")).stages[index],[key,index]);
  async function setDigits(page,digits) {
    for(const [i,digit] of digits.entries()) await page.locator("#g5t-"+i).fill(String(digit));
  }
  await open(touch,"g5-wari/1");
  await width(touch,320);
  assert.equal(await touch.locator("#g5t-hint-text").isVisible(),false);
  await action(touch,"hint",true);
  assert.match(await touch.locator("#g5t-hint-text").textContent(),/0\.001/);
  await setDigits(touch,[2,3,6]);
  assert.equal(await touch.locator("#g5t-total").textContent(),"0.236");
  await touch.reload({waitUntil:"commit"});
  assert.equal(await touch.locator("#g5t-2").inputValue(),"6");
  await action(touch,"check",true);
  assert.equal((await read(touch,"g5-wari",0)).results[0].hint,true);
  if(process.env.G5_WARI_SHOT) await touch.screenshot({path:process.env.G5_WARI_SHOT,fullPage:true});

  await open(keyboard,"g5-wari/2");
  await setDigits(keyboard,[3,7,4]);
  await keyboard.locator("#g5t-2").press("Enter");
  assert.match(await keyboard.locator("#g5t-status").textContent(),/分の/);
  const rates=data.units["g5-wari"].stages[1].rows;
  for(const q of rates){
    assert.equal(await keyboard.locator("#g5t-hint").count(),0);
    if(q.kind==="digits")await setDigits(keyboard,data.digits(q.milli));
    else await keyboard.locator("#g5t-percent").fill(data.asPercent(q.milli).replace(/[0-9.]/g,c=>String.fromCharCode(c.charCodeAt(0)+0xfee0))+"％");
    await action(keyboard,"check",false);
    await action(keyboard,"next",false);
  }
  const records=(await read(keyboard,"g5-wari",1)).results;
  assert.deepEqual(records.map(r=>r.outcome),["retry","independent","independent","independent","independent","independent"]);
  assert.deepEqual(records[0].issues,["bu"]);
  console.log("Walk notation: model, hidden hint, reload, six fresh questions, fullwidth percent and retry.");

  async function put(page,q,i,tapped) {
    let state=await read(page,"g5-tile",tapped?0:1);
    await action(page,"pin-"+i,tapped);
    if(state.angle!==q.pockets[i].angle) await action(page,"turn",tapped);
    await action(page,"put",tapped);
  }
  await open(touch,"g5-tile/1");
  await width(touch,320);
  const triangle=data.units["g5-tile"].stages[0].rows[0];
  const first=(await read(touch,"g5-tile",0)).selected;
  await action(touch,"hint",true);
  if(triangle.pockets[first].angle===0) await action(touch,"turn",true);
  await action(touch,"put",true);
  assert.match(await touch.locator("#g5t-status").textContent(),/辺/);
  await put(touch,triangle,first,true);
  await action(touch,"undo",true);
  assert.equal((await read(touch,"g5-tile",0)).placed.length,1);
  await put(touch,triangle,first,true);
  await touch.reload({waitUntil:"commit"});
  await touch.locator(".g5t-board").waitFor();
  assert.equal((await read(touch,"g5-tile",0)).placed.length,2);
  if(process.env.G5_TILE_SHOT) await touch.screenshot({path:process.env.G5_TILE_SHOT,fullPage:true});
  for(const [i] of triangle.pockets.entries()) {
    if(!(await read(touch,"g5-tile",0)).placed.includes(i))await put(touch,triangle,i,true);
  }
  await action(touch,"corner-yes",true);
  await action(touch,"check",true);
  assert.match(await touch.locator("#g5t-status").textContent(),/角/);
  await action(touch,"corner-no",true);
  await action(touch,"check",true);
  const guided=(await read(touch,"g5-tile",0)).results[0];
  assert.equal(guided.outcome,"practice");
  assert.ok(guided.hint&&guided.actions.some(move=>Number.isInteger(move.undo)));

  await open(keyboard,"g5-tile/2");
  for(const q of data.units["g5-tile"].stages[1].rows){
    await width(keyboard,1024);
    assert.equal(await keyboard.locator("#g5t-hint").count(),0);
    for(let i=q.pockets.length-1;i>=0;i--) await put(keyboard,q,i,false);
    await action(keyboard,q.kind==="rectangle"?"corner-yes":"corner-no",false);
    await action(keyboard,"check",false);
    await action(keyboard,"next",false);
  }
  const tiled=(await read(keyboard,"g5-tile",1)).results;
  assert.deepEqual(tiled.map(r=>r.outcome),["independent","independent"]);
  for(const r of tiled)assert.equal(r.actions.filter(action=>Number.isInteger(action.put)).length,4);
  console.log("Congruent tiling: wrong angle, rotation, undo, reload, corners, two fresh shapes and four placements each.");
};
