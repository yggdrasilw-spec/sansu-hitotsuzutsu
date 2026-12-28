"use strict";

const assert = require("node:assert/strict");
const { makeTen } = require("../early-tens-data.js");

module.exports = async ({ hash, send, wait, evalIn, dimensions, noOverflow, focus, enter, touch, text, shot }) => {
  const id = name => "#early-tens-"+name;
  const press = async name => { await focus(id(name)); await enter(); };
  const cells = ".make-ten-frame .make-ten-cell";
  const count = selector => evalIn("document.querySelectorAll("+JSON.stringify(selector)+").length");
  const answer = async raw => {
    await focus(id("value-0"));
    await evalIn('document.activeElement.select()');
    await send("Input.insertText", { text: raw });
    await enter();
  };
  const size = async () => {
    assert.ok(await noOverflow());
    assert.ok(await evalIn('[...document.querySelectorAll(".early-tens-lesson button, .early-tens-inputs input")].every(el => el.offsetHeight >= 44 && el.offsetWidth >= 44)'));
  };
  await dimensions(320, 720, true);
  await hash("#make-ten", ".group-menu");
  assert.equal(await count(".group-menu a"), 2);
  for (const [index, stage] of makeTen.stages.entries()) {
    await hash("#make-ten/"+(index+1), id("prompt"));
    assert.equal(await text("#stage-title"), stage.title);
    assert.equal(await evalIn('new URL(document.querySelector(".lesson-db a").href).searchParams.get("topic")'), "a-complement");
    if (!index) {
      assert.equal(await count(id("try")), 1);
      assert.equal(await count(id("value-0")), 0);
      assert.equal(await count(id("check")), 0);
      await touch(id("try"));
      assert.equal(await count(id("begin")), 1);
      assert.equal(await count(id("next")), 0);
      assert.equal(await count(".make-ten-frame .make-ten-new"), 1);
      await send("Page.reload");
      await wait('document.readyState==="complete"&&!!document.querySelector("#early-tens-begin")');
      await press("begin");
      assert.equal(await count(id("check")), 1);
      assert.equal(await count(id("try")), 0);
    }
    for (const [position, q] of stage.rows.entries()) {
      await size();
      const part = 10-q.given;
      if (index === 0) {
        assert.equal(await count(cells+" .make-ten-block"), q.given);
        if (position === 0) {
          await shot("make-ten-start-320");
          await press("check");
          assert.match(await text(id("feedback")), /あき/);
          assert.equal(await count(".make-ten-frame button"), 1);
          await touch(id("addBlock-"+q.given));
          await touch(cells+":nth-child("+(q.given+1)+")");
          assert.equal(await count(cells+" .make-ten-new"), 1);
          await press("undoBlock");
          assert.equal(await count(cells+" .make-ten-new"), 0);
          await press("addBlock-"+q.given);
          assert.equal(await evalIn("document.activeElement.id"), "early-tens-addBlock-"+(q.given+1));
          for (let k = 1; k < part; k++) await enter();
          assert.equal(await evalIn("document.activeElement.id"), "early-tens-check");
          assert.equal(await count(".make-ten-frame button"), 0);
          await touch(id("addBlock"));
          assert.equal(await count(".make-ten-overflow .make-ten-block"), 1);
          await press("check");
          assert.match(await text(id("feedback")), /そと/);
          await press("more");
          await press("more");
          assert.equal(await count("#early-tens-undoBlock[data-guide]"), 1);
          await shot("make-ten-overflow-320");
          await send("Page.reload");
          await wait('document.readyState==="complete"&&!!document.querySelector(".make-ten-overflow .make-ten-block")');
          await press("more");
          assert.match(await text(id("help")), /3 ＋ 7 ＝ 10/);
          await press("hint");
          await press("undoBlock");
        } else {
          for (let k = 0; k < part; k++) await press("addBlock");
        }
        await press("check");
        assert.equal(await count(cells+" .make-ten-new"), part);
      } else {
        assert.equal(await count(cells), 0);
        assert.match(await text(".early-tens-equation"), q.blankFirst ? /^□ ＋/ : /＋ □/);
        if (position === 0) {
          await dimensions(390, 844, true);
          await shot("make-ten-independent-390");
          await answer("１ ０");
          assert.match(await text(id("feedback")), /0から 10/);
          await answer("１");
          assert.match(await text(id("feedback")), /もう かたほう/);
          assert.equal(await count(cells), 0);
          await press("hint");
          assert.equal(await count(cells), 10);
          assert.equal(await count(".make-ten-frame button"), 0);
          assert.equal(await evalIn("document.activeElement.id"), "early-tens-aid");
          await press("hint");
          assert.equal(await count(cells), 0);
          assert.equal(await evalIn('document.querySelector("#early-tens-value-0").value'), "1");
          await press("hint");
          await press("more");
          await press("more");
          assert.equal(await count(cells), 10);
          assert.equal(await count(cells+" .make-ten-new"), 0);
          await press("more");
          assert.match(await text(id("help")), /3 ＋ 7 ＝ 10/);
        }
      }
      await answer("　"+String(part).replace(/\d/g, digit => String.fromCharCode(0xff10+Number(digit)))+"　");
      assert.match(await text(".early-tens-equation"), /＝ 10/);
      assert.equal(await count(id("next")), 1);
      await press("next");
    }
  }
  assert.deepEqual(await evalIn('JSON.parse(localStorage.getItem("sansu-hitotsuzutsu-make-ten-v1"))[1].outcomes'), [[4],[0],[0],[0]]);
  await dimensions(1366, 768);
  await hash("#make-ten", ".group-menu");
  await size();
  console.log("make-ten: 8 questions, 12 checks; overflow, undo, reload, H0–H4, 0/10, full-width input, keyboard and touch");
};
