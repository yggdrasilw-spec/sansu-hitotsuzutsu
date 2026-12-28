"use strict";

const assert = require("node:assert/strict");
const { stages, more, order, difference } = require("../capacity-data.js");

module.exports = async ({ click, hash, send, wait, evalIn, dimensions, noOverflow, focus, enter, point, touch, text, shot }) => {
  const id = name => "#capacity-"+name;
  const tap = name => click(id(name));
  const get = stage => evalIn('JSON.parse(localStorage.getItem("sansu-hitotsuzutsu-capacity-v1"))['+stage+']');
  const input = value => evalIn('(()=>{const el=document.querySelector("#capacity-value");el.value='+JSON.stringify(value)+
    ';el.dispatchEvent(new Event("input",{bubbles:true}));})()');
  const mouse = (type, p, buttons) => send("Input.dispatchMouseEvent", { type, ...p, button: type === "mouseMoved" ? "none" : "left", buttons, clickCount: 1 });
  await dimensions(320, 840, true);
  await hash("#capacity", ".capacity-lesson ul");
  assert.equal(await evalIn('document.querySelectorAll(".capacity-lesson ul a").length'), stages.length);
  let checks = 0;
  for (const [i, stage] of stages.entries()) {
    await hash("#capacity/"+(i+1), id("prompt"));
    for (const [j, q] of stage.rows.entries()) {
      for (const kind of stage.phases) {
        assert.ok(await noOverflow(), "Overflow: "+i+" "+j+" "+kind);
        assert.ok(await evalIn('[...document.querySelectorAll(".capacity-lesson button")].filter(el=>el.offsetParent).every(el=>el.offsetWidth>=44&&el.offsetHeight>=44)'));
        const before = checks;
        if (kind === "pour") {
          if (i === 0 && j === 0) {
            const bottoms = await evalIn('[...document.querySelectorAll(".capacity-sample .capacity-graphic")].map(el => el.getBoundingClientRect().bottom)');
            assert.equal(bottoms[0], bottoms[1]);
            await focus(id("source-0"));
            await enter();
            assert.equal(await evalIn('document.querySelector(".capacity-pour-arrow").textContent'), "↓");
            assert.equal(await evalIn('!!document.querySelector("#capacity-target-0[data-guide]")'), true);
            await touch(id("target-1"));
            assert.match(await text(id("feedback")), /おなじ なまえ/);
            await tap("more");
            assert.match(await text(id("help")), /おなじ はば/);
            await tap("more");
            assert.equal(await evalIn('document.querySelector("[data-guide]").id'), "capacity-target-0");
            await shot("capacity-pour-320");
            await tap("more");
            assert.match(await text(id("help")), /べつの れい/);
            await tap("hint");
            await send("Page.reload");
            await wait('document.readyState==="complete" && document.querySelector("#capacity-source-0[aria-pressed=true]")');
            await touch(id("target-0"));
            await tap("undo");
            assert.deepEqual((await get(i)).poured, []);
            await dimensions(320,840);
            await evalIn('document.querySelector(".capacity-board").scrollIntoView({block:"center",behavior:"instant"})');
            const start = await point(id("source-0"));
            const end = await point(id("target-0"));
            await mouse("mousePressed", start, 1);
            await mouse("mouseMoved", end, 1);
            await mouse("mouseReleased", end, 0);
            assert.deepEqual((await get(i)).poured, [0]);
            await dimensions(320,840,true);
          }
          for (const k of q.keys()) {
            if ((await get(i))?.poured.includes(k)) continue;
            await tap("source-"+k);
            await tap("target-"+k);
          }
        } else if (kind === "reason") {
          if (j === 0) {
            assert.equal(await evalIn('!!document.querySelector("[data-water-guide]")'), false);
            await tap("choice-rim");
            await tap("check");
            assert.equal(await evalIn('!!document.querySelector("[data-water-guide]")'), true);
            await tap("hint");
            assert.equal(await evalIn('!!document.querySelector("[data-water-guide]")'), false);
          }
          await tap("choice-water");
        } else if (kind === "pair") {
          assert.equal(await evalIn('!!document.querySelector(".capacity-mark-example")'), j === 0);
          if (j === 0) {
            await focus(id("cup-1-0"));
            await enter();
            assert.match(await text(id("prompt")), /「あ」の コップ/);
            await tap("cup-1-1");
            assert.deepEqual((await get(i)).pairs, []);
            await tap("undo");
            await dimensions(320,840);
            // The shared action cue is inserted on the next frame after undo re-renders the board.
            await wait('!!document.querySelector(".capacity-cups [data-lesson-target]")');
            await evalIn('document.querySelector(".capacity-cups:not(.capacity-example-pairs)").scrollIntoView({block:"center",behavior:"instant"})');
            const start = await point(id("cup-1-1"));
            const end = await point(id("cup-0-0"));
            await mouse("mousePressed", start, 1);
            await mouse("mouseMoved", end, 1);
            await mouse("mouseReleased", end, 0);
            assert.deepEqual((await get(i)).pairs, [["1-1", "0-0"]]);
            await tap("undo");
            assert.deepEqual((await get(i)).pairs, []);
            await dimensions(320,840,true);
          }
          for (let k = 0; k < Math.min(...q); k++) {
            await tap("cup-0-"+k);
            await tap("cup-1-"+k);
          }
        } else if (kind === "mark") {
          assert.equal(await evalIn('!!document.querySelector(".capacity-mark-example")'), j === 0);
          const firstFree = Math.min(...q);
          if (q[0] === q[1]) {
            assert.equal(await evalIn('document.querySelectorAll(".capacity-cup-control:not([data-paired])").length'), 0);
            await tap("none");
          }
          else {
            const side = more(q);
            if (j === 0) {
              await wait('!document.querySelector("#lesson-action-note") && document.querySelectorAll(".capacity-cup-control[data-lesson-target=tap]").length===4');
              assert.equal(await evalIn('document.querySelector("#capacity-cup-0-0").textContent'),
                await evalIn('document.querySelector("#capacity-cup-1-0").textContent'));
              await touch(id("cup-0-0"));
              await tap("check");
              assert.match(await text(id("feedback")), /まるを けせる/);
              await tap("hint");
              await tap("undo");
              const pick = id("cup-"+side+"-"+firstFree);
              const next = id("cup-"+side+"-"+(firstFree+1));
              await wait('!!document.querySelector(".capacity-cups [data-lesson-target]")');
              await evalIn('document.querySelector('+JSON.stringify(pick)+').scrollIntoView({block:"center",behavior:"instant"})');
              await send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [await point(pick)] });
              await send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [await point(next)] });
              await send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
              await wait('document.querySelectorAll(".capacity-cup-control[data-ring]").length===2');
              await shot("capacity-pairs-320");
              await touch(pick);
              await wait('document.querySelectorAll(".capacity-cup-control[data-ring]").length===1 && !!document.querySelector(".capacity-cups [data-lesson-target]")');
              await touch(pick);
            } else {
              for (let k = firstFree; k < q[side]; k++) await tap("cup-"+side+"-"+k);
            }
          }
        } else if (kind === "compare") {
          if (i === 3) {
            assert.equal(await evalIn('document.querySelectorAll(".capacity-board,.capacity-cups").length'), 0);
            assert.equal(await evalIn('document.querySelector("#capacity-help").hidden'), true);
            if (j === 0) await shot("capacity-transfer-320");
          }
          await tap("choice-"+more(q));
        } else if (kind === "rank") {
          assert.equal(await evalIn('!!document.querySelector(".capacity-compare-example")'), j === 0);
          assert.equal(await evalIn('document.querySelectorAll(".capacity-board button[data-act=rank] .capacity-water").length'), 3);
          await wait('document.querySelectorAll(".capacity-board [data-lesson-target=tap]").length===3 && !document.querySelector("#lesson-action-note")');
          if (j === 0) {
            await touch(id("rank-"+order(q).at(-1)));
            assert.match(await text(id("rank-"+order(q).at(-1))), /1ばん/);
            await tap("check");
            assert.match(await text(id("feedback")), /じゅんばんの ない コップ/);
            for (const k of order(q).reverse().slice(1)) await tap("rank-"+k);
            await tap("check");
            assert.match(await text(id("feedback")), /ひとつ もどす/);
            assert.match(await text(id("help")), /だんだん ひくく/);
            assert.equal(await evalIn('!!document.querySelector("[data-water-guide]")'), true);
            await tap("hint");
            assert.equal(await evalIn('!!document.querySelector("[data-water-guide]")'), false);
            await send("Page.reload");
            await wait('document.querySelectorAll(".capacity-board button[data-act=rank][aria-pressed=true]").length===3');
            assert.deepEqual((await get(i)).rank, order(q).reverse());
            await tap("undo");
            await tap("undo");
            await tap("undo");
          }
          const [first, ...others] = order(q);
          await focus(id("rank-"+first));
          await enter();
          for (const k of others) await touch(id("rank-"+k));
        } else if (kind === "sign") {
          assert.equal(await evalIn('document.querySelectorAll(".capacity-equation small").length'), i === 1 ? 3 : 0);
          await tap("choice-minus");
        } else {
          const n = difference(q);
          if (j === 0) {
            await tap("keypad");
            await wait('!!document.querySelector("#capacity-value[data-lesson-target=type]")');
            await touch(id("digit-"+n));
            assert.equal((await get(i)).value, String(n));
          } else {
            await input(String.fromCharCode(0xff10+n));
            await focus(id("value"));
            await enter();
            checks++;
          }
        }
        if (before === checks) {
          await tap("check");
          checks++;
        }
        assert.equal((await get(i)).at, stage.phases.indexOf(kind)+1,
          "Stage "+(i+1)+", question "+(j+1)+", phase "+kind);
      }
      await tap("next");
    }
    const results = (await get(i)).results;
    assert.ok(results.every(levels => levels.length === stage.phases.length));
    if (i === 0) assert.equal(results[0][0], 4);
    if (i === 1) assert.deepEqual(results, [[0, 1, 1, 0, 0, 0], [0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0]]);
    if (i === 2) assert.deepEqual(results, [[0, 1], [0, 0], [0, 0]]);
    if (i === 3) assert.ok(results.flat().every(level => level === 0));
  }
  console.log("Capacity practice: 12 questions, "+checks+" checks.");
};
