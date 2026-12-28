"use strict";
const assert = require("node:assert/strict");
const { stages } = require("../borrow-data.js");

module.exports = async ({ click, hash, send, wait, evalIn, dimensions, noOverflow, focus, enter, touch, text, shot, pressKey }) => {
  const id = name => "#borrow-"+name;
  const has = selector => evalIn("!!document.querySelector("+JSON.stringify(selector)+")");
  const count = selector => evalIn("document.querySelectorAll("+JSON.stringify(selector)+").length");
  const tap = name => touch(id(name));
  const press = name => pressKey(id(name),"Enter");
  const key = (type, key, code, windowsVirtualKeyCode) =>
    send("Input.dispatchKeyEvent", { type, key, code, windowsVirtualKeyCode });
  const typeNumber = async value => {
    await focus(id("value"));
    await evalIn('document.querySelector("#borrow-value").select()');
    await send("Input.insertText", { text: String(value) });
  };
  const sweep = (a,b,finish) => evalIn(`(() => {
    const first = document.querySelector("#borrow-piece-${a}"), last = document.querySelector("#borrow-piece-${b}");
    first.scrollIntoView({block:"center",behavior:"instant"});
    const center = el => { const r=el.getBoundingClientRect(); return {clientX:r.x+r.width/2,clientY:r.y+r.height/2}; };
    const fire = (event,where) => first.dispatchEvent(new PointerEvent(event,{bubbles:true,isPrimary:true,
      pointerId:99,pointerType:"touch",button:0,...center(where)}));
    fire("pointerdown",first); fire("pointermove",last);
    fire("${finish === "touchCancel" ? "pointercancel" : "pointerup"}",last);
  })()`);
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
      assert.match(await text(".borrow-lesson"),/10 − 3 ＝ 7/);
      assert.equal(await count(id("begin")),0);
      assert.equal(await count(".borrow-joined"),0);
      await tap("try-add-loose");
      assert.match(await text(".borrow-lesson"),/7 ＋ 2 ＝ 9/);
      assert.equal(await count(".borrow-joined [data-cut]"),3);
      assert.equal(await count(".borrow-joined .carry-cell:not([data-cut])"),9);
      await shot("00-joining-warmup");
      await tap("begin");
    }
    if (i === 1 || i === 2) {
      await tap("try-join");
      assert.match(await text(".borrow-lesson"),i === 1 ? /3 ＋ 2 ＝ 5/ : /5 ＋ 3 ＝ 8/);
      await press("begin");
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
            assert.equal(await count(".bridge-hint-branch"), 0);
            await press("example-step");
            assert.match(await text(".bridge-hint-branch"), /14.*10.*4/s);
            assert.doesNotMatch(await text(id("help")), /＝ 5/);
            await tap("example-method");
            assert.match(await text(id("help")), /2かいに わけて/);
            assert.equal(await count(".bridge-hint-branch"), 0);
            await press("example-step");
            assert.match(await text(".bridge-hint-branch"), /9.*4.*5/s);
            assert.ok(await noOverflow());
            await press("hint");
            await sweep(0,1,"touchEnd");
            assert.equal(await count('[data-piece][aria-pressed="true"]'), 2);
            await press("piece-2");
            await press("piece-3");
            await tap("piece-4");
            assert.equal(await count('[data-piece][aria-pressed="true"]'), 5);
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
          if (phase === "rest" && i < 2 && !first) {
            assert.equal(await count(id("count-toggle")),0);
            if (i === 1 && j === 0) {
              await tap("hint");
              await press("more");
              await tap("count-toggle");
              await press("count-"+b);
              assert.equal(await count('[data-count][aria-pressed="true"]'),1);
              await tap("hint");
              assert.equal(await count("[data-count]"),0);
              assert.equal(await count(id("count-toggle")),0);
            }
          }
          if (i === 0 && phase === "rest") {
            if (first) {
              await tap("choice-"+b);
              await press("check");
              assert.match(await text(id("status")), /とった/);
              await tap("count-toggle");
              assert.equal(await count("[data-cut]"),b);
              assert.equal(await count("[data-count]"),rest);
              await press("count-"+b);
              assert.equal(await count('[data-count][aria-pressed="true"]'),1);
              await evalIn("window.__borrowQaPrevious = true");
              await send("Page.reload");
              await wait('!window.__borrowQaPrevious && !!document.querySelector("[data-count][aria-pressed=true]")');
              await shot("02-count-remaining");
              await tap("count-toggle");
              assert.equal(await count("[data-count]"),0);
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
  await click(id("restart"));
  await wait('typeof LessonRuns !== "undefined" && LessonRuns.ordinal > 0 && !!document.querySelector("#borrow-value")');
  assert.deepEqual((await records())[3].results, [[3],[0],[0]]);
  assert.equal(await evalIn('JSON.parse(LessonRuns.storage.getItem("sansu-hitotsuzutsu-borrow-v1"))?.[3]?.results.length ?? 0'),0);
  await dimensions(1024, 768);
  await hash("#borrow/1", id("prompt"));
  await wait('typeof LessonRuns !== "undefined" && LessonRuns.ordinal === 0 && !!document.querySelector("#borrow-restart")');
  await click(id("restart"));
  await wait('typeof LessonRuns !== "undefined" && LessonRuns.ordinal > 0 && !!document.querySelector("#borrow-bundle")');
  await layout();
  await press("bundle");
  await press("piece-0");
  await press("piece-0");
  assert.equal(await count('[data-piece][aria-pressed="true"]'), 0);
  await shot("05-desktop");
  console.log("G1-14: 12 questions, 42 checks, touch tracing/cancel, keyboard, keypad, reload and independent set");
};
