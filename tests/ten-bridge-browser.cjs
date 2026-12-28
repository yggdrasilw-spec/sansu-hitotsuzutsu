"use strict";
const assert = require("node:assert/strict");
const { bridge, parts } = require("../borrow-data.js");

module.exports = async ({ hash, send, wait, evalIn, dimensions, noOverflow, focus, enter, touch, text, shot }) => {
  const id = name => "#borrow-"+name;
  // The action guide can insert an instruction between the two equation lines.
  const nextEquation = ".borrow-lesson .borrow-equation-line ~ .borrow-equation-line";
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
  await hash("#grade/1", '[data-unit="ten-bridge"] summary');
  await touch('[data-unit="ten-bridge"] summary');
  await touch('[data-unit="ten-bridge"] a.contents-strong[href="#ten-bridge/1"]');
  await wait('!!document.querySelector("#borrow-try-take")');
  await layout();
  assert.ok(!(await has("#borrow-value, #borrow-check")));
  assert.equal(await evalIn('document.querySelectorAll("[data-cut]").length'), 7);
  await touch(id("try-take"));
  assert.equal(await evalIn('document.querySelectorAll("[data-cut]").length'), 8);
  assert.equal(await evalIn("document.activeElement.id"), "borrow-try-carry");
  await send("Page.reload", {});
  await wait('!!document.querySelector("#borrow-try-carry")');
  await press("try-carry");
  assert.match(await text(nextEquation), /^2 ＋ 2 ＝ □$/);
  assert.ok(!(await has("#borrow-value, #borrow-hint")));
  await touch(id("begin"));
  assert.ok(await has("#borrow-value"));
  assert.equal(await evalIn('document.querySelector(".carry-progress").textContent'), "1 / 3 もん");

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
        assert.ok(!(await has(".carry-board, .carry-help")));
        assert.ok(await has("#borrow-hint"));
        if (first) {
          await submit(q.b);
          assert.match(await text(id("status")), /もういちど/);
          assert.ok(!(await has(".carry-board")));
          await touch(id("hint"));
          assert.ok(await has(".carry-help .carry-board"));
          assert.ok(!(await has(".carry-help .carry-second")));
          await press("hint");
          assert.ok(!(await has(".carry-board")));
          assert.equal(await evalIn('document.querySelector("#borrow-value").value'), String(q.b));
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
      assert.match(await text(nextEquation), new RegExp("^□ ＋ "+q.ones));
      await layout();

      assert.ok(!(await has("#borrow-value, #borrow-carry-cut")));
      assert.equal(await evalIn("document.activeElement.id"), "borrow-carry-rest");
      assert.ok(await has(".borrow-equation-line #borrow-carry-rest"));
      if (!independent && first) {
        await press("hint");
        await press("more");
        await press("more");
        assert.ok(await has(id("carry-rest")+"[data-guide]"));
        assert.equal(await evalIn("document.activeElement.id"), "borrow-carry-rest");
        await shot("transfer-320");
        await send("Page.reload", {});
        await wait('!!document.querySelector("#borrow-carry-rest[data-guide]")');
        await touch(id("carry-rest"));
      } else await press("carry-rest");
      checks++;
      assert.match(await text(nextEquation), new RegExp("^"+q.rest+" ＋ "+q.ones));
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
  assert.deepEqual(saved[1].results, [[1, 0, 0], [0, 0, 0], [0, 0, 0]]);
  assert.match(await text(".borrow-lesson"), /ひとりで できた：5 \/ 6/);
  assert.equal(checks, 18);
  await dimensions(1024, 768);
  await hash("#ten-bridge/1", id("prompt"));
  await press("restart");
  await wait('typeof LessonRuns !== "undefined" && LessonRuns.ordinal > 0 && !!document.querySelector("#borrow-value")');
  await layout();
  await shot("chromebook-1024");
  console.log("G1-22: 6 questions, 18 checks, touch, Enter, full-width digits, keypad, reload, H0–H4 and independent practice");
};
