"use strict";

const assert = require("node:assert/strict");
const comma = require("../comma-place-data");
const multiply = require("../multiply-data");

module.exports = async function scenarios(touch, keyboard, tools) {
  const {press, open, width} = tools;
  await open(touch,"multiply/7");
  await width(touch,320);
  for (let i=0;i<5;i++) await press(touch,"mul-count-more",true);
  await press(touch,"mul-check",true);
  await touch.locator("#mul-value-0").fill("０");
  await press(touch,"mul-check",true);
  await press(touch,"mul-next",true);
  for (let i=0;i<7;i++) await press(touch,"mul-size-more",true);
  await press(touch,"mul-check",true);
  await touch.locator("#mul-value-0").fill("0");
  await press(touch,"mul-check",true);
  await touch.locator("#mul-next").waitFor();
  console.log("Two empty-group models completed by touch.");

  await open(keyboard,"multiply/11");
  async function enter(values) {
    for (const [i,value] of values.entries()) await keyboard.locator("#mul-value-"+i).fill(String(value));
    await keyboard.locator("#mul-value-2").press("Enter");
  }
  await enter([0,6,0]);
  assert.equal(await keyboard.locator("#mul-value-0").getAttribute("aria-invalid"),"true");
  const multiplyStage = () => keyboard.evaluate(()=>JSON.parse(localStorage.getItem("sansu-hitotsuzutsu-multiply-v1"))[10]);
  assert.deepEqual((await multiplyStage()).zeroChecks[0].errors,["factor-role"]);
  for (const q of multiply.stages[10].rows) {
    assert.equal(await keyboard.locator("#mul-hint").count(),0);
    await enter([q.a,q.b,q.a*q.b]);
    await press(keyboard,"mul-next",false);
  }
  const written = await multiplyStage();
  assert.equal(written.results.length,6);
  assert.ok(written.results[0]>0);
  assert.deepEqual(written.results.slice(1),[0,0,0,0,0]);
  assert.equal(written.zeroChecks.filter(r=>r.accepted).length,6);
  console.log("Six zero-factor independent questions, factor reversal and retry recorded.");

  await open(touch,"comma-place/1");
  await width(touch,320);
  await press(touch,"cp-left",true);
  await press(touch,"cp-toggle",true);
  await press(touch,"cp-check",true);
  assert.match(await touch.locator("#cp-help").textContent(),/3けた/);
  await touch.reload({waitUntil:"commit"});
  assert.equal(await touch.locator("#cp-toggle").getAttribute("aria-pressed"),"true");
  await press(touch,"cp-toggle",true);
  await press(touch,"cp-left",true);
  await press(touch,"cp-left",true);
  await press(touch,"cp-toggle",true);
  await press(touch,"cp-check",true);
  const commaStage = (page,index) => page.evaluate(i=>JSON.parse(localStorage.getItem("sansu-hitotsuzutsu-comma-place-v1")).stages[i],index);
  const record=(await commaStage(touch,0)).results[0];
  assert.equal(record.outcome,"practice");
  assert.equal(record.response,"506,108");
  assert.deepEqual(record.moves.map(m=>m.marked),[true,false,true]);
  await press(touch,"cp-next",true);
  await width(touch,320);
  const controls = await touch.locator(".cp-move button").evaluateAll(buttons=>buttons.map(button=>button.getBoundingClientRect().toJSON()));
  assert.equal(new Set(controls.map(box=>box.top)).size,1);
  assert.ok(controls.every(box=>box.height>=44 && box.width>=44));
  if (process.env.NOTATION_SCREENSHOT) await touch.screenshot({path:process.env.NOTATION_SCREENSHOT,fullPage:true});
  await open(touch,"comma-place/2");
  await width(touch,320);
  await press(touch,"cp-hint",true);
  assert.match(await touch.locator("#cp-help").textContent(),/4けた/);
  await press(touch,"cp-pick-"+comma.stages[1].rows[0].answer,true);
  await press(touch,"cp-check",true);
  assert.equal((await commaStage(touch,1)).results[0].hint,true);
  console.log("Comma insertion, undo, reload and four-digit-unit support verified by touch.");

  await open(keyboard,"comma-place/3");
  await keyboard.locator("#cp-value").fill("700,2045");
  await keyboard.locator("#cp-value").press("Enter");
  assert.match(await keyboard.locator("#cp-help").textContent(),/もう一度/);
  for (const q of comma.stages[2].rows) {
    assert.equal(await keyboard.locator("#cp-hint").count(),0);
    if (q.kind==="read") await press(keyboard,"cp-pick-"+q.answer,false);
    else await keyboard.locator("#cp-value").fill(comma.commas(q.digits).replace(/[0-9,]/g,c=>String.fromCharCode(c.charCodeAt(0)+0xFEE0)));
    await press(keyboard,"cp-check",false);
    await press(keyboard,"cp-next",false);
  }
  assert.deepEqual((await commaStage(keyboard,2)).results.map(r=>r.outcome),["retry","independent","independent","independent","independent","independent"]);
  assert.deepEqual((await commaStage(keyboard,2)).results[0].codes,["four"]);
  assert.match(await keyboard.locator("#cp-exercise").textContent(),/自力 5問/);
  await width(keyboard,1024);
  console.log("Six unprompted comma and place-value questions, fullwidth input, and completion summary.");
};
