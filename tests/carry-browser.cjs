"use strict";
const assert = require("node:assert/strict");
const { stages } = require("../carry-data.js");
const { steps } = require("../db-links.js");

module.exports = async ({ click, hash, send, wait, evalIn, dimensions, noOverflow, focus, enter, touch, text, shot, pressKey }) => {
  const $ = id => "#carry-"+id;
  const has = selector => evalIn("!!document.querySelector("+JSON.stringify(selector)+")");
  const press = id => pressKey($(id),"Enter");
  const type = async value => {
    await focus($("value"));
    await evalIn('document.querySelector("#carry-value").select()');
    await send("Input.insertText", { text: value });
  };
  const sweep = (from, to, kind) => evalIn(`(() => {
    const first = document.querySelector("${$(from)}"), last = document.querySelector("${$(to)}");
    first.scrollIntoView({block:"center",behavior:"instant"});
    const center = el => { const r=el.getBoundingClientRect(); return {clientX:r.x+r.width/2,clientY:r.y+r.height/2}; };
    const fire = (event,where) => first.dispatchEvent(new PointerEvent(event,{bubbles:true,isPrimary:true,
      pointerId:99,pointerType:"touch",button:0,...center(where)}));
    fire("pointerdown",first); fire("pointermove",last);
    fire("${kind === "touchCancel" ? "pointercancel" : "pointerup"}",last);
  })()`);
  const record = (i) => evalIn('JSON.parse(localStorage.getItem("sansu-hitotsuzutsu-carry-v1"))['+i+']');
  await dimensions(320, 700, true);
  await hash("#carry", ".carry-lesson .group-menu");
  assert.equal(await evalIn('document.querySelectorAll(".carry-lesson .group-menu a").length'), 4);
  assert.ok(await noOverflow());

  let checks = 0;
  for (const [i, stage] of stages.entries()) {
    await hash("#carry/"+(i+1), ".carry-lesson #carry-prompt");
    if (i < 3) {
      const gap = [1,4,2][i], rest = [1,2,4][i];
      assert.ok(await has($("try")));
      assert.equal(await has($("check")), false);
      for (let n=0; n<gap; n++) {
        await touch($("try"));
        if (i === 1 && n === 0) {
          await evalIn("window.__carryQaPrevious = true");
          await send("Page.reload");
          await wait('!window.__carryQaPrevious && !!document.querySelector("#carry-try")');
          assert.equal((await record(i)).warmup,1);
        }
      }
      assert.equal(await has(".carry-frame[data-ring]"),false);
      assert.equal(await evalIn('document.querySelectorAll(".carry-frame .unit-glyph").length'),10);
      assert.equal(await evalIn('document.querySelectorAll(".carry-preview .carry-tray:last-child .unit-glyph").length'),rest);
      await press("model-ring");
      assert.ok(await has(".carry-frame[data-ring]"));
      assert.equal(await has($("begin")),false);
      await touch($("model-move"));
      assert.equal(await evalIn('document.querySelectorAll(".carry-preview .carry-beside .unit-glyph").length'),rest);
      assert.equal(await evalIn('getComputedStyle(document.querySelector(".carry-preview .carry-beside .unit-glyph")).filter'),"none");
      assert.match(await evalIn('[...document.querySelectorAll(".carry-model-equation")].at(-1)?.textContent'),new RegExp("10 ＋ "+rest+" ＝ "+(10+rest)));
      await shot("carry-model-"+i+"-320");
      await focus($("begin")); await enter();
      assert.equal(await has($("try")),false);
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
            assert.equal(await has(".bridge-hint-branch"), false);
            await press("example-step");
            assert.match(await text(".bridge-hint-branch"), /4.*1.*3/s);
            assert.doesNotMatch(await text($("help")), /＝ 13/);
            await touch($("example-method"));
            assert.match(await text($("help")), /おおきい かず/);
            assert.equal(await has(".bridge-hint-branch"), false);
            await press("example-step");
            assert.match(await text(".bridge-hint-branch"), /4.*2.*2/s);
            assert.ok(await noOverflow());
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
          if (i === 1 && j === 1) {
            assert.equal(await has("[data-preview]"),false);
            await press("hint");
            await press("more");
            assert.equal(await evalIn('document.querySelectorAll("[data-preview]").length'),gap);
            assert.equal(await evalIn('document.querySelectorAll(".carry-frame .unit-glyph").length'),a);
            await shot("carry-pending-320");
            await press("hint");
            assert.equal(await has("[data-preview]"),false);
            assert.equal((await record(i)).selected.length,gap);
          }
          await press("check");
          assert.equal(await evalIn('document.querySelectorAll(".carry-board .carry-frame .unit-glyph").length'), 10);
          assert.equal(await evalIn('document.querySelectorAll(".carry-tray:last-child .unit-glyph").length'), left);
        } else if (phase === "ring") {
          assert.equal(await has(".carry-ring-example"),false);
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
    if (i === 0) assert.deepEqual(done[0], [4,1,0,1,1]);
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
  await dimensions(1024,768);
  await hash("#carry/1", ".carry-lesson #carry-prompt");
  assert.equal((await record(0)).results.length, 3);
  await click($("restart"));
  await wait('typeof LessonRuns !== "undefined" && LessonRuns.ordinal > 0 && !!document.querySelector("#carry-check")');
  assert.equal((await record(0)).results.length, 3);
  assert.equal(await evalIn('JSON.parse(LessonRuns.storage.getItem("sansu-hitotsuzutsu-carry-v1"))?.[0]?.results.length ?? 0'),0);
  assert.equal(await has($("try")),false);
  assert.ok(await noOverflow());
  console.log("Carry: 12 problems, "+checks+" checks, 320px touch/keyboard, reload, recovery and independent results");
};
