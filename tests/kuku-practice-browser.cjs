"use strict";
const assert = require("node:assert/strict");
const { stages,practiceRows } = require("../kuku-data.js");

module.exports = async ({hash,wait,send,focus,enter,touch,text,evalIn,noOverflow,dimensions}) => {
  const id = name => "#kuku-"+name;
  const at = name => text(id(name));
  const has = selector => evalIn("!!document.querySelector("+JSON.stringify(selector)+")");
  const press = async name => {await focus(id(name)); await enter();};
  const submit = async value => {
    await focus(id("value"));
    await evalIn('document.activeElement.select()');
    await send("Input.insertText",{text:String(value)});
    await enter();
  };
  const size = 4;
  const guided = async (items,offset=0) => {
    for (const q of items.slice(offset)) {
      assert.match(await text(".kuku-lesson"),new RegExp(q.size+" × "+q.count+" ＝ □"));
      assert.ok(await has(".kuku-board [data-empty]"));
      await touch(id("move"));
      await press("check");
      await submit(q.size*q.count);
      await press("next");
      assert.ok(await noOverflow());
    }
  };
  await dimensions(320,720,true);
  await hash("#grade/2", '[data-unit="kuku"] summary');
  await touch('[data-unit="kuku"] summary');
  await touch('[data-unit="kuku"] a[href="#kuku/5"]');
  await wait('!!document.querySelector("#kuku-move")');
  await guided(stages[size].rows);
  const baseKey = "sansu-hitotsuzutsu-kuku-v1";
  const extraKey = "sansu-hitotsuzutsu-kuku-extra-v1";
  const saved = key => evalIn('JSON.parse(localStorage.getItem("'+key+'"))[4]');
  const base = await saved(baseKey);
  assert.equal(base.results.length,3);
  await touch(id("practice"));
  const first = practiceRows(size,0);
  assert.match(await text(".kuku-lesson"),/べつの 3もん/);
  await touch(id("move"));
  await send("Page.reload");
  await wait('!!document.querySelector("#kuku-move")');
  assert.equal(await evalIn('document.querySelector("#kuku-move").ariaPressed'),"true");
  await press("check");
  await submit(first[0].size*first[0].count);
  await press("next");
  await guided(first,1);
  await touch(id("practice-close"));
  assert.deepEqual(await saved(baseKey),base);
  await touch(id("practice"));
  assert.ok(await has(id("practice-solo")));
  await touch(id("practice-solo"));
  assert.equal(await text("#stage-title"),stages[size].title);
  assert.ok(!(await has(".kuku-board,.carry-help")));
  assert.ok(!(await has(id("move"))));
  const original = await saved(baseKey);
  for (const [i,q] of first.entries()) {
    assert.match(await text(".kuku-lesson"),new RegExp(q.size+" × "+q.count+" ＝ □"));
    if (i===0) {
      await submit("９９");
      assert.match(await at("status"),/もういちど/);
      assert.ok(!(await has(".kuku-board")));
      await touch(id("hint"));
      assert.ok(await has(".carry-help .kuku-board"));
      await touch(id("hint"));
      assert.equal(await evalIn('document.querySelector("#kuku-value").value'),"９９");
    }
    await submit(q.size*q.count);
    await press("next");
  }
  assert.deepEqual((await saved(extraKey)).state.results,[[1],[0],[0]]);
  assert.deepEqual(await saved(baseKey),original);
  await touch(id("practice-next"));
  assert.match(await text(".kuku-lesson"),/4 × 6 ＝ □/);
  assert.ok(await has(".kuku-board [data-empty]"));
  await touch(id("practice-close"));
  assert.deepEqual(await saved(baseKey),base);
  console.log("Kuku optional: same row, 3 new guided items, 3 formula recalls, next batch, touch, resume and separate results");
};
