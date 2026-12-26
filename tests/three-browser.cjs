"use strict";

const assert = require("node:assert/strict");
const { stages, guidedPhases, soloPhases, middle, total } = require("../three-data.js");

module.exports = async ({ click, hash, send, wait, evalIn, dimensions, noOverflow, focus, enter, point, touch, text, shot }) => {
  const id = name => "#three-"+name;
  const press = name => click(id(name));
  const key = async name => { await focus(id(name)); await enter(); };
  const saved = i => evalIn('JSON.parse(localStorage.getItem("sansu-hitotsuzutsu-three-v1"))['+i+']');
  const present = name => evalIn('!!document.querySelector('+JSON.stringify(id(name))+')');
  const input = async n => {
    await focus(id("value"));
    await evalIn('document.querySelector("#three-value").select()');
    const digits = [...String(n)].map(c => String.fromCharCode(0xff10+Number(c))).join("");
    await send("Input.insertText", { text: digits });
  };
  const card = (tray, i = 0) => evalIn('document.querySelectorAll(".three-tray")['+tray+'].querySelectorAll("button")['+i+'].id.slice(6)');
  const reload = async () => {
    await send("Page.reload");
    await wait('document.readyState==="complete"&&!!document.querySelector("#three-prompt")');
  };
  await dimensions(320, 850, true);
  await hash("#three", ".three-lesson ul");
  assert.equal(await evalIn('document.querySelectorAll(".three-lesson ul a").length'), 4);
  let questions = 0;
  let checks = 0;
  for (const [i, stage] of stages.entries()) {
    await hash("#three/"+(i+1), id("prompt"));
    await wait('document.querySelector("#stage-title").textContent==='+JSON.stringify(stage.title));
    assert.equal(await evalIn('new URL(document.querySelector(".lesson-db a").href).searchParams.get("topic")'), stage.topics[0]);
    for (const [j, q] of stage.rows.entries()) {
      const first = i === 0 && j === 0;
      const phases = stage.guided ? guidedPhases : soloPhases;
      for (const kind of phases) {
        assert.ok(await noOverflow());
        assert.ok(await evalIn('[...document.querySelectorAll(".three-lesson button, #three-value")].filter(el => el.offsetParent).every(el => el.offsetHeight >= 44 && el.offsetWidth >= 44)'));
        assert.equal(await present("hint"), true);
        if (kind === "trace") {
          assert.equal(await evalIn('document.querySelectorAll(".three-trace").length'), 3);
          if (first) {
            const start = await point(id("trace-0"));
            const center = await point(id("trace-1"));
            const end = await point(id("trace-2"));
            await send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [start] });
            await send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [center] });
            await send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [end] });
            await send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
            assert.equal((await saved(i)).traces.length, 3);
            await reload();
            assert.equal(await evalIn('document.querySelectorAll(".three-trace[aria-pressed=true]").length'), 3);
          } else {
            for (const n of [0,1,2]) await key("trace-"+n);
          }
          await key("check");
        }
        if (kind === "first" || kind === "second") {
          const delta = q[kind];
          if (first && kind === "first") {
            await touch(id(await card(0)));
            await key("check");
            assert.match(await text(id("feedback")), /むきを/);
            await press("more");
            await press("more");
            assert.equal(await evalIn('document.querySelector("[data-guide]").closest(".three-tray").querySelector("strong").textContent'), "となりの はこ");
            await press("more");
            assert.match(await text(id("help")), /べつの れい/);
            await reload();
            assert.match(await text(id("help")), /べつの れい/);
            await press("undo");
            await shot("three-move-320");
          }
          for (let k=0; k<Math.abs(delta); k++) await touch(id(await card(delta > 0 ? 1 : 0)));
          await key("check");
        }
        if (kind === "middle") {
          assert.equal(await evalIn('document.querySelectorAll(".three-equation > span").length'), 3);
          if (!stage.guided) {
            assert.equal(await evalIn('document.querySelectorAll(".three-board").length'), 0);
            assert.equal(await evalIn('document.querySelector("#three-help").hidden'), true);
            await shot("three-transfer-320");
          }
          if (first) {
            await input(q.start);
            await enter();
            assert.match(await text(id("feedback")), /1かいめ/);
            await press("keypad");
            await press("erase");
            await touch(id("digit-"+middle(q)));
            await reload();
            assert.equal(await evalIn('document.querySelector("#three-value").value'), String(middle(q)));
            await key("check");
          } else {
            await input(middle(q));
            await enter();
          }
        }
        if (kind === "sign") {
          assert.equal(await evalIn('document.querySelector(".three-equation").children[3].textContent'), "□");
          assert.equal(await evalIn('document.querySelector(".three-middle strong").textContent'), String(middle(q)));
          if (i === 2 && j === 1) {
            await key("plus");
            await key("check");
            assert.match(await text(id("feedback")), /ふえる？ へる？/);
          }
          await touch(id(q.second > 0 ? "plus" : "minus"));
          await key("check");
        }
        if (kind === "total") {
          assert.ok(await present("value"));
          if (first) {
            await input(middle(q));
            await enter();
            assert.match(await text(id("feedback")), /とちゅうの かず/);
          }
          await input(total(q));
          await enter();
        }
        checks++;
      }
      assert.equal(await present("next"), true);
      await key("next");
      questions++;
      const result = (await saved(i)).outcomes[j];
      assert.equal(result.length, phases.length);
      if (first) assert.deepEqual(result, [0,4,1,0,0,1]);
      if (!stage.guided) assert.deepEqual(result, [0,0,0]);
    }
  }
  assert.equal(questions, 12);
  assert.equal(checks, 63);
  console.log("Three-number practice: "+questions+" questions, "+checks+" checks.");
};
