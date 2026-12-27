"use strict";
const assert = require("node:assert/strict");
const { stages } = require("../borrow-data.js");

module.exports = async ({ click, hash, send, wait, evalIn, dimensions, noOverflow, focus, enter, point, touch, text, shot }) => {
  const id = name => "#borrow-"+name;
  const has = selector => evalIn("!!document.querySelector("+JSON.stringify(selector)+")");
  const count = selector => evalIn("document.querySelectorAll("+JSON.stringify(selector)+").length");
  const tap = name => touch(id(name));
  const press = async name => { await focus(id(name)); await enter(); };
  const key = (type, key, code, windowsVirtualKeyCode) =>
    send("Input.dispatchKeyEvent", { type, key, code, windowsVirtualKeyCode });
  const typeNumber = async value => {
    await focus(id("value"));
    await evalIn('document.querySelector("#borrow-value").select()');
    await send("Input.insertText", { text: String(value) });
  };
  const sweep = async (a,b,finish) => {
    await evalIn('document.querySelector("#borrow-piece-'+a+'").scrollIntoView({block:"center"})');
    await send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [await point(id("piece-"+a))] });
    await send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [await point(id("piece-"+b))] });
    await send("Input.dispatchTouchEvent", { type: finish, touchPoints: [] });
  };
  const records = () => evalIn('JSON.parse(localStorage.getItem("sansu-hitotsuzutsu-borrow-v1"))');
  const layout = async () => {
    assert.ok(await noOverflow());
    assert.ok(await evalIn('[...document.querySelectorAll(".borrow-lesson button:enabled")].every(e => e.offsetWidth >= 44 && e.offsetHeight >= 44)'));
  };

  await dimensions(320, 690, true);
  await hash("#borrow", ".borrow-lesson .group-menu");
  assert.equal(await count(".borrow-lesson .group-menu a"), 4);
  await layout();

  let checks = 0;
  for (const [i, stage] of stages.entries()) {
    await hash("#borrow/"+(i+1), id("prompt"));
    if (i === 0) {
      assert.equal(await count(id("try-open")), 1);
      assert.equal(await count(id("value")), 0);
      await tap("try-open");
      assert.equal(await count(id("try-remove")), 1);
      await send("Page.reload");
      await wait('!!document.querySelector("#borrow-try-remove")');
      await press("try-remove");
      assert.equal(await count("[data-cut]"), 1);
      await tap("try-remove");
      await press("try-remove");
      assert.equal(await count("[data-cut]"), 3);
      assert.match(await text(".borrow-lesson"),/7 ＋ 2 ＝ 9/);
      await tap("begin");
    }
    assert.equal(await text("#stage-title"), stage.title);
    assert.ok(await has(".lesson-db a"));
    for (const [j,[a,b]] of stage.rows.entries()) {
      const first = !i && !j;
      const rest = 10-b;
      const ones = a-10;
      for (const phase of stage.phases) {
        await layout();
        if (phase === "open") {
          assert.equal(await count("[data-piece]"), 0);
          if (first) {
            await tap("loose");
            assert.match(await text(id("status")), /たりない/);
            await shot("01-bundle-choice");
            await focus(id("loose"));
            await key("keyDown","Shift","ShiftLeft",16);
            await send("Input.dispatchKeyEvent",{type:"keyDown",key:"Tab",code:"Tab",windowsVirtualKeyCode:9,modifiers:8});
            await key("keyUp","Shift","ShiftLeft",16);
            assert.equal(await evalIn('document.activeElement.id'), "borrow-bundle");
            await enter();
          } else await press("bundle");
        } else if (phase === "take") {
          assert.equal(await count("[data-piece]"), 10);
          if (first) {
            await sweep(0,1,"touchCancel");
            assert.equal(await count('[data-piece][aria-pressed="true"]'), 0);
            await press("check");
            assert.match(await text(id("status")), /すくない/);
            await tap("hint");
            assert.match(await text(id("help")), /すくない/);
            await press("more");
            assert.match(await text(id("help")), /おなじ/);
            await press("more");
            assert.equal(await count("[data-piece][data-guide]"), 1);
            await press("more");
            assert.match(await text(id("help")), /14 − 9/);
            await press("hint");
            await sweep(0,1,"touchEnd");
            assert.equal(await count('[data-piece][aria-pressed="true"]'), 2);
            await sweep(2,3,"touchEnd");
            await tap("piece-4");
            await tap("check");
            assert.match(await text(id("status")), /おおい/);
            await tap("piece-4");
            assert.equal(await count('[data-piece][aria-pressed="true"]'), b);
            await shot("02-marked-take");
            await send("Page.reload", {});
            await wait('document.readyState==="complete" && document.querySelectorAll("[data-piece][aria-pressed=true]").length===4');
          } else {
            for (let n = 9; n > 9-b; n--) await press("piece-"+n);
            if (i === 1 && j === 0) {
              await press("undo");
              assert.equal(await count('[data-piece][aria-pressed="true"]'), 0);
              for (let n = 0; n < b; n++) await press("piece-"+n);
            }
          }
          await press("check");
          assert.equal(await count(".borrow-lesson [data-cut]"), b);
          assert.equal(await count('.borrow-lesson [aria-label="わくの ブロック"]'), rest);
          assert.equal(await count('.borrow-lesson [aria-label="ばらの ブロック"]'), ones);
        } else if (phase === "join") {
          if (first) {
            await press("discard");
            assert.match(await text(id("status")), /もどさない/);
          }
          await tap("join");
          assert.equal(await count(".borrow-joined .carry-cell:not([data-cut])"), a-b);
          assert.equal(await count(".borrow-joined [data-cut]"), b);
          if (first) await shot("03-join");
        } else {
          if (i === 3) {
            assert.equal(await count(".carry-board, .borrow-equation-line, .carry-choices"), 0);
            if (j === 0) {
              await tap("hint");
              assert.equal(await count(".carry-help .carry-board"), 1);
              await press("more");
              await press("more");
              assert.equal(await count(".carry-help [data-cut]"), b);
              await press("hint");
              assert.equal(await count(".carry-board"), 0);
            }
            if (j === 0) {
              await typeNumber(ones);
              await enter();
              assert.match(await text(id("status")), /もういちど/);
              assert.ok(!(await has(".carry-help")));
              await shot("04-independent");
            }
          }
          if (i === 0 && phase === "rest") {
            if (first) {
              await tap("choice-"+b);
              await press("check");
              assert.match(await text(id("status")), /とった/);
            }
            await tap("choice-"+rest);
            await press("check");
          } else if (first && phase === "total") {
            await tap("keypad");
            await layout();
            await tap("digit-"+rest);
            await press("check");
            assert.match(await text(id("status")), /もとの ばら/);
            await tap("erase");
            await tap("digit-"+(a-b));
            await tap("check");
          } else {
            const value = { rest, ones, total: a-b }[phase];
            await typeNumber(j === 1 ? String.fromCharCode(0xff10+value) : value);
            await enter();
          }
        }
        checks++;
      }
      assert.match(await text(".carry-equation"), new RegExp("＝ "+(a-b)+"$"));
      await press("next");
    }
    assert.match(await text(id("prompt")), /おしまい/);
  }
  const saved = await records();
  assert.deepEqual(saved[0].results[0], [1,4,1,1,1]);
  assert.deepEqual(saved[3].results, [[3],[0],[0]]);
  assert.equal(checks, 42);
  await press("restart");
  assert.deepEqual((await records())[3].results, []);
  await dimensions(1024, 768);
  await hash("#borrow/1", id("prompt"));
  await press("restart");
  await layout();
  await press("bundle");
  await press("piece-0");
  await press("piece-0");
  assert.equal(await count('[data-piece][aria-pressed="true"]'), 0);
  await shot("05-desktop");
  console.log("G1-14: 12 questions, 42 checks, touch tracing/cancel, keyboard, keypad, reload and independent set");
};
