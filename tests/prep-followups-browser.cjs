"use strict";
const assert = require("node:assert/strict");
const {stages, followups, problem} = require("../prep-data.js");
module.exports = async ({ hash, wait, send, evalIn, dimensions, noOverflow, focus, enter, touch, text }) => {
  const id = name => "#prep-"+name;
  const press = async name => { await focus(id(name)); await enter(); };
  const input = async (name,n) => {
    await focus(id(name));
    await evalIn('document.activeElement.select()');
    await send("Input.insertText",{text:String(n)});
  };
  const has = selector => evalIn("!!document.querySelector("+JSON.stringify(selector)+")");
  const state = ()=>evalIn('JSON.parse(localStorage.getItem("sansu-hitotsuzutsu-prep-v1"))');
  const run = async (row,mode,first=false) => {
    const q = problem(row);
    await touch(id("digit-0-"+(q.parts[0].length-1)));
    await press("digit-1-"+(q.parts[1].length-1));
    await press("check");
    if (mode !== "solo") {
      await input("number",q.loose);
      await press("check");
      if (q.carry) {
        for(let n=0;n<10;n++) await touch(id("tile-"+n));
        await press("exchange");
      } else await press("keep");
    } else {
      assert.ok(!(await has(".prep-board")));
      if (first) {
        for(let n=0;n<3;n++) await press("check");
        assert.ok(!(await has("#prep-support")));
        assert.equal(await evalIn('document.querySelector("#prep-tens").placeholder'),"");
        await input("tens",0);
        await touch(id("hint"));
        assert.ok(await has(".prep-board"));
        await press("more"); await press("more");
        assert.equal(await evalIn('document.querySelector("#prep-tens").placeholder'),"");
        assert.equal(await evalIn('document.querySelector("#prep-tens").value'),"0");
        await send("Page.reload");
        await wait('!!document.querySelector("#prep-support")');
        await press("hint");
        assert.ok(!(await has(".prep-board")));
      }
    }
    await input("tens",q.tens+q.carry);
    await input("ones",q.left);
    await press("check");
    assert.ok(await has(id("next")));
    await press("next");
    assert.ok(await noOverflow());
  };
  await dimensions(320,720,true);
  await hash("#prep/3",id("prompt"));
  if(await has(id("intro"))) {await touch(id("intro")); await press("intro");}
  for(const row of stages[2].rows) await run(row,"");
  const before = (await state()).stages[2];
  await touch(id("mode-practice"));
  for(const row of followups.practice.rows)await run(row,"practice");
  assert.match(await text(id("prompt")), /じぶんで 2もん/);
  await touch(id("mode-solo"));
  for(const [i,row] of followups.solo.rows.entries())await run(row,"solo",i===0);
  assert.match(await text(id("prompt")), /じぶんで 1もん／てだすけあり 1もん/);
  await press("mode-main");
  assert.deepEqual((await state()).stages[2],before);
  assert.deepEqual((await state()).followups.solo.outcomes,[[0,3],[0,0]]);
  console.log("Prep followups: all four fresh items, touch and keyboard at 320px, saved hint/restart and base record");
};
