"use strict";
const assert = require("node:assert/strict");
const { stages, problem } = require("../queue-data.js");
module.exports = async ({ click, hash, send, wait, evalIn, dimensions, noOverflow, focus, enter, point, touch, text, shot }) => {
  const id = name => "#queue-"+name;
  const reload = async () => {
    await send("Page.reload");
    await wait('document.readyState==="complete"&&!!document.querySelector("#queue-prompt")');
  };
  const pressed = name => evalIn('document.querySelector('+JSON.stringify(id(name))+').getAttribute("aria-pressed")');
  await dimensions(320,720,true);
  await hash("#queue",".queue-menu");
  assert.equal(await evalIn('document.querySelectorAll(".queue-menu a").length'),7);
  const mouse = async selector => {
    await evalIn('document.querySelector('+JSON.stringify(selector)+').scrollIntoView({block:"center"})');
    const pt = await point(selector);
    await send("Input.dispatchMouseEvent",{type:"mousePressed",...pt,button:"left",clickCount:1});
    await send("Input.dispatchMouseEvent",{type:"mouseReleased",...pt,button:"left",clickCount:1});
  };
  let phases = 0;
  for (const [stageIndex,stage] of stages.entries()) {
    await hash("#queue/"+(stageIndex+1),id("prompt"));
    assert.equal(await text("#stage-title"),stage.title);
    if (stageIndex === 0) {
      assert.equal(await evalIn('document.querySelectorAll(".queue-intro button").length'),1);
      assert.ok(await evalIn('document.querySelector("#queue-try").offsetWidth>=44'));
      await touch(id("try"));
      assert.match(await text(id("prompt")),/そこから 1ばんめ/);
      await reload();
      await focus(id("begin"));
      await enter();
      assert.equal(await evalIn('document.querySelectorAll(".queue-start-actions button").length'),2);
      assert.ok(await evalIn('[...document.querySelectorAll(".queue-start-actions button")].every(b=>b.offsetWidth>=44&&b.offsetHeight>=44)'));
      assert.ok(await evalIn('!document.querySelector(".queue-direction,.queue-guided")'));
    }
    if ([1,2,3,6].includes(stageIndex)) {
      assert.ok(await evalIn('!!document.querySelector(".queue-starter")'));
      await touch(id("try"));
      assert.match(await text(".queue-equation"),/[＋−]/);
      await focus(id("begin")); await enter();
      assert.ok(await evalIn('!document.querySelector(".queue-starter")'));
    }
    for (const index of stage.rows.keys()) {
      const q = problem(stage,index);
      for (const [phaseIndex,step] of q.phases.entries()) {
        if (await evalIn('!!document.querySelector(".queue-enclosure")')) await click(id("enclose-mode"));
        assert.equal(await text(id("prompt")),step.prompt);
        assert.ok(await noOverflow(),stage.kind+" "+step.kind);
        if (!stageIndex && !index && step.kind === "who") {
          assert.ok(await evalIn('[...document.querySelectorAll("button.queue-tile")].every(b=>b.offsetWidth>=44&&b.offsetHeight>=44)'));
          assert.ok(await evalIn('!document.querySelector("#queue-scroll-note").hidden && document.querySelector(".queue-board").tabIndex===0'));
        }
        if (stageIndex === 0 && index === 0 && phaseIndex === 0) {
          await touch(id("check"));
          assert.match(await text(id("feedback")),/まず/);
          await touch(id("tile-7"));
          await focus(id("check"));
          await enter();
          assert.match(await text(id("feedback")),/かくにん|たしかめ/);
          await reload();
          assert.equal(await pressed("tile-7"),"true");
          assert.match(await text(id("help")),/まえは/);
          await click(id("more"));
          assert.match(await text(".queue-direction"), /→/);
          await click(id("more"));
          assert.equal(await evalIn('document.activeElement.id'),"queue-tile-0");
          assert.ok(await evalIn('!!document.querySelector("#queue-tile-0.queue-guided")'));
          await click(id("more"));
          await click(id("demo"));
          assert.match(await text(id("help")),/3＋1＝4/);
          assert.ok(await noOverflow());
          await shot("queue-hint-320");
          await touch(id("hint"));
          await dimensions(1100,730);
          await mouse(id("tile-0"));
          await dimensions(320,720,true);
        } else if (stageIndex === 1 && index === 0 && step.kind === "rear") {
          await touch(id("tile-2"));
          await click(id("check"));
          assert.match(await text(id("feedback")),/ミオさんは/);
          await touch(id("tile-2"));
        }
        for (const value of step.targets) {
          const selector = step.options ? id("option-"+step.options.indexOf(value)) : id("tile-"+value);
          if ((stageIndex === 0 && index === 0 && phaseIndex === 0)) break;
          if (step.kind === "pair" && value === step.targets[0]) await touch(selector);
          else await click(selector);
        }
        await click(id("check"));
        assert.equal(await text(id("feedback")),"");
        phases++;
      }
      assert.equal(await text(id("prompt")),"できたよ。");
      if (stageIndex === 0 && index === 0) await reload();
      await click(id("next"));
    }
    assert.equal(await text(id("prompt")),"この れんしゅうは おわったよ");
    assert.match(await text(".queue"),/じぶんで 0もん ／ てだすけあり 3もん/);
    const stored = await evalIn('JSON.parse(localStorage.getItem("sansu-hitotsuzutsu-queue-v1"))['+stageIndex+'].outcomes');
    assert.equal(stored[0].length,problem(stage,0).phases.length);
    if (stageIndex === 0) assert.deepEqual(stored[0],[4,0,1,1,0,0]);
  }
  assert.equal(phases,105);
  console.log("Queue: 7 stages, 21 problems, "+phases+" phases, 320px, touch, mouse, keyboard and reload");
};
