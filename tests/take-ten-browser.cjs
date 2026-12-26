"use strict";

const assert = require("node:assert/strict");
const { takeTen } = require("../early-tens-data.js");

module.exports = async ({ hash, send, wait, evalIn, dimensions, noOverflow, focus, enter, touch, text, shot }) => {
  const id = name => "#early-tens-"+name;
  const press = async name => { await focus(id(name)); await enter(); };
  const count = selector => evalIn("document.querySelectorAll("+JSON.stringify(selector)+").length");
  const answer = async value => {
    await focus(id("value-0"));
    await evalIn("document.activeElement.select()");
    await send("Input.insertText", { text: value });
    await enter();
  };
  const frame = ".take-ten-frame";
  const removed = frame+" .take-ten-cross";
  const blocks = frame+" .make-ten-block";
  await dimensions(320, 720, true);
  await hash("#take-ten", ".group-menu");
  assert.equal(await count(".group-menu a"), 2);
  for (const [index, stage] of takeTen.stages.entries()) {
    await hash("#take-ten/"+(index+1), id("prompt"));
    assert.equal(await text("#stage-title"), stage.title);
    assert.equal(await evalIn('new URL(document.querySelector(".lesson-db a").href).searchParams.get("topic")'), "as-sub-ten");
    if (!index) {
      assert.equal(await count(id("try")), 1);
      assert.equal(await count(id("value-0")), 0);
      assert.equal(await count(id("check")), 0);
      await press("try");
      assert.equal(await count(id("begin")), 1);
      assert.equal(await count(id("next")), 0);
      assert.equal(await count(".take-ten-frame .take-ten-cross"), 1);
      await send("Page.reload");
      await wait('document.readyState==="complete"&&!!document.querySelector("#early-tens-begin")');
      await touch(id("begin"));
      assert.equal(await count(id("check")), 1);
      assert.equal(await count(id("try")), 0);
    }
    for (const [position, q] of stage.rows.entries()) {
      assert.ok(await noOverflow());
      const undersized = await evalIn('[...document.querySelectorAll(".early-tens-lesson button, .early-tens-inputs input")].filter(el => el.offsetHeight < 44 || el.offsetWidth < 44).map(el => [el.id, el.offsetWidth, el.offsetHeight])');
      assert.deepEqual(undersized, []);
      assert.equal(await text(".early-tens-equation"), "10 − "+q.taken+" ＝ □");
      if (!index) {
        assert.equal(await count(blocks), 10);
        if (!position) {
          await shot("take-ten-start-320");
          await press("check");
          assert.match(await text(id("feedback")), /すくない/);
          await touch(id("take-4"));
          assert.equal(await count(removed), 1);
          await send("Page.reload");
          await wait('document.readyState==="complete"&&!!document.querySelector(".take-ten-cross")');
          await press("take-4");
          assert.equal(await count(removed), 0);
          await press("take-3");
        }
        for (let i = 0; i < q.taken; i++) await (position % 2 ? press("take-"+i) : touch(id("take-"+i)));
        if (!position) {
          await press("check");
          assert.match(await text(id("feedback")), /とりすぎ/);
          await touch(id("take-3"));
        }
        await press("check");
        assert.equal(await count(removed), q.taken);
        assert.equal(await count(blocks), 10-q.taken);
        assert.equal(await count(frame+" button"), 0);
      } else {
        assert.equal(await count(frame), 0);
        if (!position) {
          await dimensions(390, 844, true);
          await shot("take-ten-independent-390");
          await answer("１ ０");
          assert.match(await text(id("feedback")), /0から 10/);
          for (const [value, feedback] of [["6", /とった/], ["10", /はじめ/], ["16", /へらす/], ["3", /ひとつずつ/]]) {
            await answer(value);
            assert.match(await text(id("feedback")), feedback);
          }
          assert.equal(await count(frame), 0);
          await press("hint");
          assert.equal(await count(blocks), 10);
          assert.equal(await evalIn("document.activeElement.id"), "early-tens-aid");
          assert.equal(await count(frame+" [data-guide]"), 0);
          await press("more");
          assert.equal(await count(blocks), 10);
          await press("more");
          assert.equal(await count(blocks), 10);
          assert.equal(await count(frame+" [data-guide]"), 1);
          for (let i = 0; i < q.taken; i++) await press("take-"+i);
          assert.equal(await count(removed), q.taken);
          await shot("take-ten-guided-390");
          await press("more");
          assert.match(await text(id("help")), /10 − 2 ＝ 8/);
          await press("hint");
          assert.equal(await count(frame), 0);
        }
      }
      if (!index && !position) await shot("take-ten-count-320");
      await answer("　"+String(10-q.taken).replace(/\d/g, d => String.fromCharCode(0xff10+Number(d)))+"　");
      assert.equal(await text(".early-tens-equation"), "10 − "+q.taken+" ＝ "+(10-q.taken));
      assert.equal(await count(id("next")), 1);
      await press("next");
    }
  }
  assert.deepEqual(await evalIn('JSON.parse(localStorage.getItem("sansu-hitotsuzutsu-take-ten-v1"))[1].outcomes'),
    [[4],[0],[0],[0],[0],[0],[0]]);
  console.log("take-ten: 11 questions, 15 successful checks, boundaries, touch, keyboard, reload, H0–H4");
};
