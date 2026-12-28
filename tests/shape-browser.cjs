"use strict";

const assert = require("node:assert/strict");
const { stages, topic } = require("../shape-data.js");

module.exports = async ({ click, hash, send, wait, evalIn, dimensions, noOverflow, focus, enter, point, touch, text, shot }) => {
  const id = name => "#shape-"+name;
  const get = selector => "document.querySelector("+JSON.stringify(selector)+")";
  const reload = async () => {
    await evalIn("window.__shapeQaPrevious = true");
    await send("Page.reload");
    await wait('!window.__shapeQaPrevious && document.readyState==="complete"&&!!document.querySelector("#shape-prompt")');
  };
  const painted = () => send("Runtime.evaluate",{
    expression:"new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))",awaitPromise:true
  });
  const mouse = async selector => {
    await evalIn(get(selector)+'.scrollIntoView({block:"center",behavior:"instant"})');
    await painted();
    const pt = await point(selector);
    await send("Input.dispatchMouseEvent",{type:"mousePressed",...pt,button:"left",clickCount:1});
    await send("Input.dispatchMouseEvent",{type:"mouseReleased",...pt,button:"left",clickCount:1});
  };
  const draw = async (a,b,cancel = false) => {
    await evalIn('document.querySelector(".shape-trace-surface").scrollIntoView({block:"center",behavior:"instant"})');
    await painted();
    const start = await point(id("dot-"+a));
    const end = await point(id("dot-"+b));
    await send("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:[start]});
    for (const t of [.33,.66,1]) {
      await send("Input.dispatchTouchEvent",{type:"touchMove",touchPoints:[{x:start.x+(end.x-start.x)*t,y:start.y+(end.y-start.y)*t}]});
    }
    await wait('document.querySelector(".shape-drag-preview")?.getAttribute("visibility")==="visible"');
    await send("Input.dispatchTouchEvent",{type:cancel ? "touchCancel" : "touchEnd",touchPoints:[]});
    await painted();
  };
  await dimensions(320,720,true);
  await hash("#shape",".shape-menu");
  assert.equal(await evalIn('document.querySelectorAll(".shape-menu a").length'),5);
  let completed = 0;
  for (const [stageIndex,stage] of stages.entries()) {
    await hash("#shape/"+(stageIndex+1),id("prompt"));
    assert.equal(await text("#stage-title"),stage.title);
    assert.equal(await evalIn('new URL(document.querySelector(".lesson-db a").href).searchParams.get("topic")'),topic);
    assert.equal(await evalIn('!!document.querySelector(".shape-starter")&&!document.querySelector("#shape-check")'),true);
    if (stage.kind === "dots") {
      await touch(id("modeldot-0"));
      assert.match(await text(".shape-starter [role=status]"),/おなじ ばしょ/);
      await touch(id("modeldot-2"));
      await reload();
      assert.equal(await evalIn(get(id("modeldot-2"))+'.getAttribute("aria-pressed")'),"true");
      await focus(id("modeldot-7"));
      await enter();
      assert.equal(await evalIn('document.querySelectorAll(".shape-starter .shape-line-marked").length'),1);
      await shot("shape-dot-model-320");
    } else {
      await touch(id("model"));
      await touch(id("model"));
    }
    await touch(id("modelclose"));
    assert.equal(await evalIn('!!document.querySelector(".shape-starter")'),false);
    for (const [index,row] of stage.rows.entries()) {
      assert.ok(await noOverflow(),stage.kind);
      if (stage.kind === "take") {
        if (index === 0) {
          await touch(id("take-0"));
          await reload();
          assert.equal(await evalIn('document.querySelectorAll(".shape-tray svg").length'),1);
          await click(id("undo"));
          assert.equal(await evalIn('document.querySelectorAll(".shape-tray svg").length'),0);
          await click(id("check"));
          assert.match(await text(id("feedback")),/まだ トレー/);
          for (let i=0;i<3;i++) await click(id("more"));
          await click(id("demo"));
          assert.match(await text(id("help")),/べつの れい/);
          await click(id("hint"));
        }
        for (const i of row.keys()) await touch(id("take-"+i));
      } else if (stage.kind === "turn" || stage.kind === "build") {
        if (stage.kind === "turn" && index === 0) {
          await touch(id("put-"+row[0][0]));
          await focus(id("check"));
          await enter();
          assert.match(await text(id("feedback")),/かど/);
          await click(id("undo"));
          await dimensions(900,760);
          await mouse(id("rotate"));
          await reload();
          assert.match(await text(".shape-tools [role=status]"),/みぎうえ/);
          await mouse(id("put-"+row[0][0]));
          await dimensions(320,720,true);
        } else {
          let orientation = 0;
          if (stage.kind === "build" && index === 0) {
            await touch(id("put-1"));
            await click(id("put-1"));
            assert.match(await text(id("feedback")),/かさなる/);
            await click(id("undo"));
          }
          for (const [cell,turn] of row) {
            // Cover a square by the other diagonal to verify that the silhouette decides correctness.
            const next = stage.kind === "build" && index === 0 && cell === 1 ? (turn+1)%4 : turn;
            while (orientation !== next) {
              await click(id("rotate"));
              orientation = (orientation+1)%4;
            }
            await touch(id("put-"+cell));
          }
        }
      } else {
        const connect = async (a,b) => {
          await click(id("dot-"+a));
          await focus(id("dot-"+b));
          await enter();
        };
        if (stage.kind === "sticks" && index === 0) {
          await connect(0,8);
          assert.match(await text(id("feedback")),/りょうはし/);
          await connect(1,4);
          await connect(4,1);
          assert.equal(await evalIn('document.querySelectorAll(".shape-line-marked").length'),0);
        }
        if (stage.kind === "dots" && index === 0) {
          await draw(0,8,true);
          assert.equal(await evalIn('document.querySelectorAll(".shape-line-marked,.shape-point[aria-pressed=true]").length'),0);
          await draw(0,8);
          assert.equal(await evalIn('document.querySelectorAll(".shape-line-marked").length'),1);
          await reload();
          await click(id("check"));
          assert.match(await text(id("feedback")),/みほんに ない/);
          await connect(8,0);
          await draw(1,3);
          assert.equal(await evalIn('document.querySelectorAll(".shape-line-marked").length'),1);
        }
        for (const [a,b] of [...row].reverse()) {
          if (stage.kind === "dots" && index === 0 && a === 1 && b === 3) continue;
          if (stage.kind === "dots" && index === 0 && a === 3 && b === 5) {
            await connect(4,3);
            await connect(5,4);
          } else await connect(b,a);
        }
      }
      await click(id("check"));
      assert.equal(await text(id("feedback")),"");
      completed++;
      if (stage.kind === "take" || stage.kind === "sticks") {
        if (index === 0) assert.equal(await evalIn(get(id("hint"))+".ariaExpanded"),"false");
        await touch(id("count-"+row.length));
        await click(id("check"));
        completed++;
      }
      assert.equal(await text(id("prompt")),"できたよ。");
      assert.ok(await noOverflow());
      if (!index) await shot("shape-"+stage.kind+"-320");
      await click(id("next"));
    }
    assert.match(await text(id("prompt")),/おわった/);
    assert.match(await text(".shape"),/じぶんで 2もん ／ てだすけあり 1もん/);
  }
  const saved = await evalIn('JSON.parse(localStorage.getItem("sansu-hitotsuzutsu-shape-v1"))');
  assert.deepEqual(saved[0].outcomes,[[4,0],[0,0],[0,0]]);
  assert.deepEqual(saved[4].outcomes,[[1],[0],[0]]);
  assert.equal(completed,21);
  await dimensions(1024,768);
  await wait('!!document.querySelector(".attempt-repeat[data-new-run=\'shape/5\']")');
  await click(".attempt-repeat");
  await wait('new URL(location.href).searchParams.get("run")?.startsWith("shape/5~") && !!document.querySelector("#shape-check")');
  assert.deepEqual(await evalIn('JSON.parse(localStorage.getItem("sansu-hitotsuzutsu-shape-v1"))[4].outcomes'),saved[4].outcomes);
  assert.equal(await evalIn('!!document.querySelector(".shape-starter")'),false);
  await shot("shape-replay-1024");
  console.log("Shape: 15 questions, "+completed+" checks, drawn and tapped connections, cancellation and replay");
};
