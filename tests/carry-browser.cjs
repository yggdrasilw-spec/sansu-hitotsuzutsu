"use strict";
const assert = require("node:assert/strict");
const { stages } = require("../carry-data.js");
const { steps } = require("../db-links.js");

module.exports = async ({ click, hash, send, wait, evalIn, dimensions, noOverflow, focus, enter, point, touch, text, shot }) => {
  const $ = id => "#carry-"+id;
  const has = selector => evalIn("!!document.querySelector("+JSON.stringify(selector)+")");
  const press = async id => { await focus($(id)); await enter(); };
  const type = async value => {
    await focus($("value"));
    await evalIn('document.querySelector("#carry-value").select()');
    await send("Input.insertText", { text: value });
  };
  const position = async selector => {
    await evalIn("document.querySelector("+JSON.stringify(selector)+').scrollIntoView({block:"center"})');
    return point(selector);
  };
  const sweep = async (from, to, kind) => {
    const start = await position($(from));
    const end = await point($(to));
    await send("Input.dispatchTouchEvent", {type:"touchStart", touchPoints:[start]});
    await send("Input.dispatchTouchEvent", {type:"touchMove", touchPoints:[end]});
    await send("Input.dispatchTouchEvent", {type:kind || "touchEnd", touchPoints:[]});
  };
  const record = (i) => evalIn('JSON.parse(localStorage.getItem("sansu-hitotsuzutsu-carry-v1"))['+i+']');
  await dimensions(320, 700, true);
  await hash("#carry", ".carry-lesson .group-menu");
  assert.equal(await evalIn('document.querySelectorAll(".carry-lesson .group-menu a").length'), 4);
  assert.ok(await noOverflow());

  let checks = 0;
  for (const [i, stage] of stages.entries()) {
    await hash("#carry/"+(i+1), ".carry-lesson #carry-prompt");
    if (i === 0) {
      assert.ok(await has($("try")));
      assert.equal(await has($("check")), false);
      await touch($("try"));
      assert.equal(await has(".carry-frame[data-ring]"), true);
      await send("Page.reload");
      await wait('!!document.querySelector("#carry-begin")');
      await focus($("begin")); await enter();
      assert.equal(await has($("try")), false);
    }
    assert.equal(await text("#stage-title"), stage.title);
    for (const [j, [a,b]] of stage.rows.entries()) {
      const gap = 10-a;
      const left = b-gap;
      const first = i === 0 && j === 0;
      assert.ok(await noOverflow());
      assert.ok(await has(".lesson-db a"));
      for (const phase of stage.phases) {
        assert.ok(await evalIn('[...document.querySelectorAll(".carry-lesson button")].every(b => b.offsetWidth >= 44 && b.offsetHeight >= 44)'));
        if (phase === "gap") {
          if (first) {
            await press("choice-"+a);
            await press("check");
            assert.match(await text($("status")), /あいて/);
            await touch($("hint"));
            assert.match(await text($("help")), /あいて/);
            await click($("more"));
            assert.match(await text($("help")), /10/);
            await click($("more"));
            assert.equal(await evalIn('document.querySelectorAll(".carry-frame [data-guide]").length'), 1);
            await click($("more"));
            assert.match(await text($("help")), /9 ＋ 4/);
            await click($("hint"));
          }
          if (i === 0) {
            await touch($("choice-"+gap));
            await press("check");
          } else {
            assert.equal(await has(".carry-board"), false);
            await type(String(gap));
            await enter();
          }
        } else if (phase === "select") {
          if (first) {
            await press("check");
            assert.match(await text($("status")), /あきが のこる/);
            await sweep("piece-0", "piece-1", "touchCancel");
            await wait('document.querySelector("#carry-selection").textContent==="0こ えらんだ"');
            await sweep("piece-0", "piece-1");
            await wait('document.querySelector("#carry-selection").textContent==="2こ えらんだ"');
            await touch($("piece-2"));
            await press("check");
            assert.match(await text($("status")), /あきより おおい/);
            await press("piece-2");
            await send("Page.reload");
            await wait('document.readyState==="complete"&&document.querySelector("#carry-selection")?.textContent==="2こ えらんだ"');
            await shot("carry-selection-320");
          } else {
            for (let n=b-1; n>=b-gap; n--) await press("piece-"+n);
          }
          await press("check");
          assert.equal(await evalIn('document.querySelectorAll(".carry-board .carry-frame .unit-glyph").length'), 10);
          assert.equal(await evalIn('document.querySelectorAll(".carry-tray:last-child .unit-glyph").length'), left);
        } else if (phase === "ring") {
          await touch($("check"));
          assert.ok(await has(".carry-frame[data-ring]"));
          assert.equal(await evalIn('document.querySelectorAll(".carry-frame .unit-glyph").length'), 10);
        } else if (phase === "move") {
          const ids = await evalIn('Array.from(document.querySelectorAll("[data-piece]"), x=>x.id.slice(6))');
          if (first) {
            await press("check");
            assert.match(await text($("status")), /まだ/);
            await touch($(ids[0]));
            await press("undo");
            assert.ok(await has($(ids[0])));
          }
          for (const id of ids) await touch($(id));
          assert.equal(await evalIn('document.querySelectorAll(".carry-beside .unit-glyph").length'), left);
          assert.equal(await evalIn('document.querySelectorAll(".carry-tray:last-child .unit-glyph").length'), 0);
          await press("check");
        } else {
          if (i === 3) {
            assert.equal(await has(".carry-board"), false);
            assert.equal(await has(".carry-help"), false);
            if (j === 0) {
              await touch($("hint"));
              assert.equal(await has(".carry-help .carry-board"), true);
              await touch($("hint"));
              assert.equal(await has(".carry-board"), false);

              await type("１０");
              await enter();
              assert.match(await text($("status")), /もういちど/);
            }
          }
          const n = phase === "rest" ? left : a+b;
          if (first) {
            await touch($("keypad"));
            await touch($("digit-"+left));
            await press("check");
            assert.match(await text($("status")), /のこりの かず/);
            await touch($("erase"));
            for (const digit of String(n)) await touch($("digit-"+digit));
            await shot("carry-total-320");
            await press("check");
          } else {
            await type(String(n).replace(/\d/g, d => String.fromCharCode(d.charCodeAt(0)+65248)));
            assert.equal(await evalIn('document.querySelector("#carry-value").value'), String(n));
            await enter();
          }
        }
        checks++;
        assert.ok(await noOverflow());
      }
      assert.match(await text($("prompt")), /できたね/);
      await press("next");
    }
    assert.match(await text($("prompt")), /おしまい/);
    const done = (await record(i)).results;
    assert.equal(done.length, 3);
    assert.ok(done.every(levels => levels.length === stage.phases.length));
    if (i === 0) assert.deepEqual(done[0], [4,1,1,1,1]);
    if (i === 3) assert.deepEqual(done, [[1],[0],[0]]);
  }
  for (const [route, title] of steps) {
    // The two original calculation routes render the current step label inside the step strip.
    await hash("#"+route, ".lesson-panel");
    await wait('Array.from(document.querySelectorAll("#stage-title, .step-button[aria-current=step]")).some(e => e.textContent.trim()==='+JSON.stringify(title)+')');
    assert.ok(await noOverflow(), route);
    const returned = await evalIn('document.querySelector(".lesson-db a")?.href || document.querySelector("a[href*=shogakusansu-trial]")?.href');
    assert.ok(returned, route+" has a DB return link");
  }
  await dimensions(1366,768);
  await hash("#carry/1", ".carry-lesson #carry-prompt");
  assert.equal((await record(0)).results.length, 3);
  await press("restart");
  assert.equal((await record(0)).results.length, 0);
  assert.ok(await noOverflow());
  console.log("Carry: 12 problems, "+checks+" checks, 320px touch/keyboard, reload, recovery and independent results");
};
