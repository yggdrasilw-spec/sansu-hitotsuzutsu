"use strict";

const assert = require("node:assert/strict");
const { stages, topic } = require("../shape-data.js");

module.exports = async ({ click, hash, send, wait, evalIn, dimensions, noOverflow, focus, enter, point, touch, text, shot }) => {
  const id = name => "#shape-"+name;
  const get = selector => "document.querySelector("+JSON.stringify(selector)+")";
  const reload = async () => {
    await send("Page.reload");
    await wait('document.readyState==="complete"&&!!document.querySelector("#shape-prompt")');
  };
  const mouse = async selector => {
    await evalIn(get(selector)+'.scrollIntoView({block:"center"})');
    const pt = await point(selector);
    await send("Input.dispatchMouseEvent",{type:"mousePressed",...pt,button:"left",clickCount:1});
    await send("Input.dispatchMouseEvent",{type:"mouseReleased",...pt,button:"left",clickCount:1});
  };
  await dimensions(320,720,true);
  await hash("#shape",".shape-menu");
  assert.equal(await evalIn('document.querySelectorAll(".shape-menu a").length'),5);
  let completed = 0;
  for (const [stageIndex,stage] of stages.entries()) {
    await hash("#shape/"+(stageIndex+1),id("prompt"));
    assert.equal(await text("#stage-title"),stage.title);
    assert.equal(await evalIn('new URL(document.querySelector(".lesson-db a").href).searchParams.get("topic")'),topic);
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
          await touch(id("dot-0"));
          await reload();
          assert.equal(await evalIn(get(id("dot-0"))+'.ariaPressed'),"true");
          await touch(id("dot-8"));
          await click(id("check"));
          assert.match(await text(id("feedback")),/みほんに ない/);
          await connect(8,0);
        }
        for (const [a,b] of [...row].reverse()) {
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
  assert.equal(completed,21);
  console.log("Shape operations:",completed);
};
