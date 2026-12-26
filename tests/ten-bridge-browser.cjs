"use strict";
const assert = require("node:assert/strict");
const { bridge, parts } = require("../borrow-data.js");

module.exports = async ({ click, hash, send, wait, evalIn, dimensions, noOverflow, focus, enter, touch, text, shot }) => {
  const id = name => "#borrow-"+name;
  const has = selector => evalIn("!!document.querySelector("+JSON.stringify(selector)+")");
  const press = async name => { await focus(id(name)); await enter(); };
  const submit = async value => {
    await focus(id("value"));
    await evalIn('document.querySelector("#borrow-value").select()');
    await send("Input.insertText", { text: String(value) });
    await enter();
  };
  const layout = async () => {
    assert.ok(await noOverflow());
    assert.ok(await evalIn('[...document.querySelectorAll(".borrow-lesson button:enabled, .borrow-lesson input")].every(e => e.offsetWidth >= 44 && e.offsetHeight >= 44)'));
  };

  await dimensions(320, 720, true);
  await evalIn('location.hash = "#ten-bridge"');
  await wait('location.hash==="#ten-bridge" && !!document.querySelector(".group-menu")');
  await click('.group-menu a[href="#ten-bridge/1"]');
  await wait('!!document.querySelector("#borrow-value")');

  let checks = 0;
  for (const [i, stage] of bridge.stages.entries()) {
    const independent = i === 1;
    if (independent) {
      await dimensions(390, 844, true);
      await hash("#ten-bridge/2", id("prompt"));
    }
    assert.equal(await text("#stage-title"), stage.title);
    assert.ok(await has(".lesson-db a"));
    for (const [j, row] of stage.rows.entries()) {
      const q = parts(row);
      const first = j === 0;
      await layout();
      if (independent) {
        assert.ok(!(await has(".carry-board, #borrow-hint, .carry-help")));
        if (first) {
          await submit(q.b);
          assert.match(await text(id("status")), /もういちど/);
          await shot("independent-390");
        }
      } else if (first) {
        await submit(q.b);
        assert.match(await text(id("status")), /とった かず/);
        await touch(id("hint"));
        assert.match(await text(id("help")), /とった かず/);
        await press("more");
        assert.match(await text(id("help")), /ブロックの ある/);
        await press("more");
        assert.ok(await has(".carry-board [data-guide]"));
        await press("more");
        assert.match(await text(id("help")), /14 − 9/);
        await press("hint");
        await shot("concrete-320");
      }
      await submit(j === 1 ? String.fromCharCode(0xff10+q.rest) : q.rest);
      checks++;
      assert.match(await text(".borrow-equation-line"), new RegExp("＝ "+q.rest+"$"));
      assert.match(await text(".borrow-equation-line + .borrow-equation-line"), new RegExp("^□ ＋ "+q.ones));
      await layout();

      if (independent) {
        if (first) {
          await submit(q.total);
          assert.match(await text(id("status")), /もういちど/);
        }
        await submit(q.rest);
      } else {
        if (first) {
          await touch(id("carry-cut"));
          assert.match(await text(id("status")), /のこった かず/);
          await press("hint");
          await press("more");
          await press("more");
          assert.ok(await has(id("carry-rest")+"[data-guide]"));
          await shot("transfer-320");
          await send("Page.reload", {});
          await wait('document.readyState==="complete" && !!document.querySelector("#borrow-carry-rest[data-guide]")');
          await touch(id("carry-rest"));
        } else {
          await press("carry-rest");
        }
      }
      checks++;
      assert.match(await text(".borrow-equation-line + .borrow-equation-line"), new RegExp("^"+q.rest+" ＋ "+q.ones));
      await layout();

      if (!independent && first) {
        await submit(q.rest);
        assert.match(await text(id("status")), /もとの ばら/);
        await touch(id("keypad"));
        await touch(id("erase"));
        await touch(id("digit-"+q.total));
        await press("check");
      } else await submit(q.total);
      checks++;
      assert.match(await text(".carry-equation"), new RegExp("＝ "+q.total+"$"));
      await press("next");
    }
    assert.match(await text(id("prompt")), /おしまい/);
  }
  const saved = await evalIn('JSON.parse(localStorage.getItem("sansu-hitotsuzutsu-ten-bridge-v1"))');
  assert.deepEqual(saved[0].results, [[4, 3, 1], [0, 0, 0], [0, 0, 0]]);
  assert.deepEqual(saved[1].results, [[1, 1, 0], [0, 0, 0], [0, 0, 0]]);
  assert.equal(checks, 18);
  await dimensions(1024, 768);
  await hash("#ten-bridge/1", id("prompt"));
  await press("restart");
  await layout();
  await shot("chromebook-1024");
  console.log("G1-22: 6 questions, 18 checks, touch, Enter, full-width digits, keypad, reload, H0–H4 and independent practice");
};
