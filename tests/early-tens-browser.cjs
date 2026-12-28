"use strict";
const assert = require("node:assert/strict");
const { stages, tens, ones, relation } = require("../early-tens-data.js");

module.exports = async ({ click, hash, send, wait, evalIn, dimensions, noOverflow, focus, enter, point, touch, text, shot }) => {
  const id = name => "#early-tens-"+name;
  const press = name => click(id(name));
  const keyboard = async name => { await focus(id(name)); await enter(); };
  const saved = i => evalIn('JSON.parse(localStorage.getItem("sansu-hitotsuzutsu-early-tens-v1"))['+i+']');
  const reload = async () => {
    await send("Page.reload");
    await wait('document.readyState==="complete"&&!!document.querySelector("#early-tens-prompt")');
  };
  const mouse = async name => {
    await evalIn('document.querySelector("'+id(name)+'").scrollIntoView({block:"center"})');
    const p = await point(id(name));
    await send("Input.dispatchMouseEvent", { type: "mousePressed", ...p, button: "left", clickCount: 1 });
    await send("Input.dispatchMouseEvent", { type: "mouseReleased", ...p, button: "left", clickCount: 1 });
  };
  const input = async (i, n) => {
    const field = id("value-"+i);
    await focus(field);
    await evalIn('document.querySelector("'+field+'").select()');
    const digits = [...String(n)].map(c => String.fromCharCode(0xff10+Number(c))).join("");
    await send("Input.insertText", { text: digits });
  };
  const fits = async () => {
    assert.ok(await noOverflow());
    assert.ok(await evalIn('[...document.querySelectorAll(".early-tens-lesson button, .early-tens-inputs input")].every(el => el.offsetHeight >= 44 && el.offsetWidth >= 44)'));
  };
  const at = async n => { await touch(id("point-"+n)); await keyboard("check"); };
  await dimensions(320, 720, true);
  await hash("#early-tens", ".early-tens-lesson ul");
  assert.equal(await evalIn('document.querySelectorAll(".early-tens-lesson ul a").length'), 7);
  let questions = 0;
  let checks = 0;
  for (const [i, stage] of stages.entries()) {
    await hash("#early-tens/"+(i+1), id("prompt"));
    if (i === 2) {
      assert.equal(await evalIn('document.querySelectorAll(".early-tens-line button").length'), 1);
      await touch(id("try"));
      assert.match(await text(id("prompt")), /となりの めもりは 1/);
      await reload();
      await keyboard("begin");
    }
    if (i === 1 || i === 3) {
      if (i === 1) {
        assert.equal(await evalIn('document.querySelectorAll(".early-tens-place-board .early-tens-bundle").length'), 0);
        assert.ok(await evalIn('document.querySelector(".early-tens-place-board > div:first-child").contains(document.querySelector("#early-tens-try"))'));
      }
      await touch(id("try"));
      assert.match(await text(".early-tens-equation"),i === 1 ? /十 1.*一 2/ : /2 ＜ 5/);
      if (i === 1) {
        assert.equal(await evalIn('document.querySelectorAll(".early-tens-place-board .early-tens-bundle").length'), 1);
        await reload();
      }
      await keyboard("begin");
    }
    if (i === 4 || i === 5) {
      assert.equal(await evalIn('document.querySelectorAll(".early-tens-bundle").length'),1);
      await touch(id("try"));
      assert.match(await text(".early-tens-equation"), i === 4 ? /13 ＋ 1 ＝ 14/ : /13 − 1 ＝ 12/);
      assert.equal(await evalIn('document.querySelectorAll(".early-tens-bundle").length'),1);
      assert.ok(await noOverflow());
      await reload();
      await keyboard("begin");
    }
    assert.equal(await text("#stage-title"), stage.title);
    assert.equal(await evalIn('new URL(document.querySelector(".lesson-db a").href).searchParams.get("topic")'), stage.topics[0]);
    for (const [j, q] of stage.rows.entries()) {
      await fits();
      if (i === 0) {
        if (j === 0) {
          await keyboard("check");
          assert.match(await text(id("feedback")),/ひとつの わで かこみなおそう/);
          const pad = id("enclosure");
          await evalIn('document.querySelector("'+pad+'").scrollIntoView({block:"center"})');
          const [x,y,right,bottom] = await evalIn('(() => { const r=document.querySelector("'+pad+'").getBoundingClientRect(); return [r.left+4,r.top+4,r.right-4,r.bottom-4]; })()');
          const points = [{x,y},{x:right,y},{x:right,y:bottom},{x,y:bottom},{x,y}];
          await send("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:[points[0]]});
          for (const pt of points.slice(1)) await send("Input.dispatchTouchEvent",{type:"touchMove",touchPoints:[pt]});
          await send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});
          assert.equal((await saved(i)).marked.length,q.total);
          await keyboard("check");
          assert.match(await text(id("feedback")),/10こだけが はいる わを かきなおそう/);
          await keyboard("undoLoop");
          assert.deepEqual((await saved(i)).marked,[]);
        }
        await keyboard("mode");
        if (j === 0) {
          await mouse("mark-11");
          await keyboard("check");
          assert.match(await text(id("feedback")), /まだ 10こ/);
          await keyboard("more");
          assert.match(await text(id("help")), /ひとつの たば/);
          await keyboard("more");
          assert.ok(await evalIn('!!document.querySelector("button[data-guide]")'));
          await reload();
          assert.deepEqual((await saved(i)).marked, [11]);
          await keyboard("more");
          assert.match(await text(id("help")), /べつの れい/);
          await keyboard("hint");
        }
        for (let n = 0; n < 10; n++) await touch(id("mark-"+n));
        if (j === 0) {
          await keyboard("check");
          assert.match(await text(id("feedback")), /10こより おおい/);
          await keyboard("mark-11");
        }
        await keyboard("check");
        assert.equal(await evalIn('document.querySelectorAll(".early-tens-ring .dot").length'), 10);
        await fits();
        if (j === 0) await shot("early-tens-circle-320");
        await keyboard("check");
        assert.equal(await evalIn('document.querySelectorAll(".early-tens-pieces .dot").length'), q.total);
        if (j === 0) {
          await input(0, ones(q.total));
          await keyboard("value-0");
          assert.match(await text(id("feedback")), /それは ばら/);
        }
        await input(0, q.total);
        if (j === 0) {
          await reload();
          assert.equal((await saved(i)).values[0], String(q.total));
        }
        await keyboard("value-0");
      } else if (i === 1) {
        assert.ok(await evalIn('document.querySelector(".early-tens-place-board > div:nth-child(2)").contains(document.querySelector("#early-tens-loose-add"))'));
        if (j === 0) {
          await keyboard("check");
          assert.match(await text(id("feedback")), /たばは いくつ/);
        }
        for (let n = 0; n < tens(q.total); n++) await touch(id("bundles-add"));
        for (let n = 0; n < ones(q.total); n++) await keyboard("loose-add");
        await press("loose-add");
        await keyboard("loose-remove");
        if (j === 0) {
          await reload();
          assert.equal((await saved(i)).loose, ones(q.total));
          await shot("early-place-build-320");
        }
        await keyboard("check");
        assert.ok(await evalIn('document.querySelector(".early-tens-place-board > div:first-child").contains(document.querySelector("#early-tens-value-0"))'));
        if (j === 0) await shot("early-place-digits-320");
        await input(0, tens(q.total));
        await keyboard("value-0");
        assert.equal(await evalIn('document.activeElement.id'), "early-tens-value-1");
        if (q.total === 20) {
          await input(1, 1);
          await keyboard("value-1");
          assert.match(await text(id("feedback")), /ばらが なければ 0/);
        }
        await input(1, ones(q.total));
        await keyboard("value-1");
      } else if (i === 2) {
        if (j === 0) {
          await at(q.from-1);
          assert.match(await text(id("feedback")), /ひだりの かず/);
        }
        await at(q.from);
        assert.ok((await text(id("prompt"))).includes("あと "+q.jumps+"かい"));
        if (j === 2) {
          await at(q.from);
          assert.match(await text(id("feedback")), /いまの しるしより みぎ/);
          await at(q.from+1);
          assert.match(await text(id("feedback")), /すすみかた/);
          await shot("early-tens-line-320");
        }
        for (let n = 1; n <= q.jumps; n++) {
          await at(q.from+n*q.stride);
          if (j === 2 && n === 1) {
            await reload();
            assert.deepEqual((await saved(i)).landings, [q.from, q.from+q.stride]);
            assert.match(await text(id("prompt")), /あと 1かい/);
          }
        }
      } else if (i === 3) {
        await at(q.left);
        await at(q.right);
        if (q.fade) assert.ok(!(await evalIn('!!document.querySelector(".early-tens-line")')));
        if (j === 0) {
          await mouse("choice-more");
          await keyboard("check");
          assert.match(await text(id("feedback")), /しるしの かずが おおきい/);
        }
        await touch(id("choice-"+relation(q)));
        await keyboard("check");
      }
      if (i >= 4) {
        const count = Math.abs(q.change);
        const result = q.start + q.change;
        const boardVisible = () => evalIn('!!document.querySelector(".early-tens-pieces")');
        if (i < 6) {
          assert.ok(await boardVisible());
          if (j === 0) {
            await keyboard("check");
            assert.match(await text(id("feedback")), /すくない/);
            await keyboard("more");
            await keyboard("more");
            assert.ok(await evalIn('!!document.querySelector(".early-tens-token[data-guide]")'));
            await shot("early-tens-change-"+i+"-320");
          }
          for (let k = 0; k < count; k++) {
            if (k % 2) await keyboard("transfer-"+k);
            else await touch(id("transfer-"+k));
          }
          if (j === 0) {
            await keyboard("transfer-"+count);
            await keyboard("check");
            assert.match(await text(id("feedback")), /おおい/);
            await reload();
            assert.equal((await saved(i)).marked.length, count+1);
            await touch(id("transfer-"+count));
          }
          await keyboard("check");
          assert.equal(await evalIn('document.querySelectorAll(".early-tens-pieces .dot").length'), result);
        } else {
          assert.equal(await boardVisible(), false);
          assert.match(await text(".early-tens-equation"), /＝ ？/);
          if (j < 2) {
            if (j === 0) {
              await input(0, result-10);
              await keyboard("value-0");
              assert.equal(await boardVisible(), false);
            }
            await touch(id("hint"));
            assert.ok(await boardVisible());
            assert.equal(await evalIn("document.activeElement.id"), "early-tens-aid");
            await touch(id("transfer-0"));
            assert.equal(await evalIn('document.querySelector("#early-tens-transfer-0 small").textContent'), q.change > 0 ? "✓" : "×");
            await keyboard("hint");
            assert.equal(await boardVisible(), false);
            if (j === 0) assert.equal(await evalIn('document.querySelector("#early-tens-value-0").value'), String(result-10));
            await shot("early-tens-independent-320");
          }
        }
        if (i === 4 && j === 0) {
          await input(0, result-10);
          await keyboard("value-0");
          assert.match(await text(id("feedback")), /ばらの かず/);
        }
        if (i === 5 && j === 0) {
          await input(0, q.start-q.change);
          await keyboard("value-0");
          assert.match(await text(id("feedback")), /＋は ふやす/);
        }
        await input(0, result);
        await keyboard("value-0");
        assert.match(await text(".early-tens-equation"), new RegExp("＝ "+result+"$"));
      }
      assert.match(await text(id("prompt")), /たしかめた/);
      await keyboard("next");
      questions++;
    }
    const outcomes = (await saved(i)).outcomes;
    assert.equal(outcomes.length, 3);
    if (i === 0) assert.deepEqual(outcomes[0], [4, 0, 1]);
    if (i === 1) assert.deepEqual(outcomes, [[1, 0], [0, 0], [0, 1]]);
    if (i === 2) assert.deepEqual(outcomes[2], [0, 1, 0]);
    if (i === 3) assert.deepEqual(outcomes[2], [0, 0, 0]);
    if (i === 4 || i === 5) assert.deepEqual(outcomes[0], [3, 1]);
    if (i === 6) assert.deepEqual(outcomes, [[1], [1], [0]]);
    checks += outcomes.flat().length;
  }
  assert.equal(questions, 21);
  assert.equal(checks, 50);
  console.log("Early tens browser questions and checks:", questions, checks);
};
