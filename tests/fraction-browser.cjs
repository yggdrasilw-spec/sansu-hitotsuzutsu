"use strict";
const assert = require("node:assert/strict");
const { stages, problem } = require("../fraction-data.js");

module.exports = async ({ click, hash, send, wait, evalIn, dimensions, noOverflow, focus, enter, point, touch, text, shot }) => {
  const id = name => "#fraction-"+name;
  const pick = value => click(id("pick-"+value));
  const check = () => click(id("check"));
  const reload = async () => {
    await send("Page.reload");
    await wait('document.readyState==="complete"&&!!document.querySelector("#fraction-prompt")');
  };
  await hash("#fraction","#stage-title");
  assert.equal(await text("#stage-title"),"分数とは");
  assert.equal(await evalIn('document.querySelectorAll(".fraction-menu a").length'),7);
  let checked = 0;
  for (const [stageIndex, stage] of stages.entries()) {
    await hash("#fraction/"+(stageIndex+1),id("progress"));
    assert.equal(await text("#stage-title"),stage.title);
    await dimensions(320,700,true);
    for (const index of stage.values.keys()) {
      const q = problem(stage,index);
      for (const [phaseIndex, phase] of q.phases.entries()) {
        assert.ok(await noOverflow(), stage.key+" "+index+" "+phase.kind);
        const [first] = phase.answer || [0];
        if (stageIndex === 0 && index === 0 && phaseIndex === 0) {
          await touch(id("check"));
          assert.match(await text(id("feedback")),/まず/);
          assert.equal(await evalIn('document.querySelector("#fraction-hint").ariaExpanded'),"false");
          const unequal = phase.options.findIndex(option => new Set(option.band).size > 1);
          await touch(id("pick-"+unequal));
          await focus(id("check")); await enter();
          assert.match(await text(id("feedback")),/短い 部分と 長い 部分/);
          await reload();
          assert.equal(await evalIn('document.querySelector("#fraction-pick-'+unequal+'").ariaPressed'),"true");
          await click(id("more")); await click(id("more")); await click(id("more"));
          await send("Emulation.setEmulatedMedia",{ features:[{ name:"prefers-reduced-motion",value:"reduce" }] });
          await touch(id("demo"));
          assert.equal(await evalIn('getComputedStyle(document.querySelector(".fraction-demo-highlight .fraction-filled")).animationName'),"none");
          assert.match(await text(".fraction-demo"),/分の1/);
          await shot("fraction-hint-320");
          await send("Emulation.setEmulatedMedia",{features:[]});
          await click(id("demo"));
          assert.equal(await evalIn('!!document.querySelector(".fraction-demo-highlight")'),false);
        }
        if (stageIndex === 2 && index === 1 && phase.kind === "find") {
          const labels = await evalIn('Array.from(document.querySelectorAll(".fraction-options [role=img]"), el => el.ariaLabel)');
          assert.ok(labels.includes("4つの 部分。左から 2、2、2、2ます。左から3つめに しるし"));
          assert.ok(labels.includes("4つの 部分。左から 1、3、2、2ます。左から1つめに しるし"));
        }
        if (phase.kind === "copies") {
          const missed = stageIndex === 5 && index === 0;
          for (let i=0; i<first+(missed?1:0); i++) await click(id("lay"));
          if (missed) {
            await check();
            assert.match(await text(id("feedback")),/はみ出した/);
            await touch(id("remove"));
          }
        } else if (phase.kind === "cut") {
          await touch(id("pick-"+first));
          await reload();
          assert.equal(await evalIn('document.querySelector("#fraction-pick-'+first+'").ariaPressed'),"true");
          for (const cut of phase.answer.slice(1)) await pick(cut);
          await shot("fraction-cuts-"+index);
        } else if (phase.kind === "paint" && stageIndex === 3 && index === 0) {
          const selector = id("pick-"+first);
          await evalIn('document.querySelector("'+selector+'").scrollIntoView({block:"center"})');
          const xy = await point(selector);
          await send("Input.dispatchMouseEvent", { type:"mousePressed", ...xy, button:"left", clickCount:1 });
          await send("Input.dispatchMouseEvent", { type:"mouseReleased", ...xy, button:"left", clickCount:1 });
          assert.equal(await evalIn('document.querySelector("'+selector+'").ariaPressed'),"true");
          await focus(selector); await enter();
          assert.equal(await evalIn('document.querySelector("'+selector+'").ariaPressed'),"false");
          await enter();
        } else {
          await pick(first);
        }
        await check();
        assert.equal(await text(id("feedback")),"");
        assert.equal(await evalIn('document.querySelector("#fraction-hint")?.ariaExpanded || "false"'),"false");
        assert.equal(await text(id("prompt")),q.phases[phaseIndex+1]?.prompt || q.explain);
        checked++;
      }
      if (stageIndex === 0 && index === 0) {
        await reload();
        assert.equal(await text(id("prompt")),q.explain);
      }
      await click(id("next"));
    }
    assert.match(await text(".fraction"), stageIndex === 0 || stageIndex === 5 ? /じぶんで 2もん ／ てだすけあり 1もん/ : /じぶんで 3もん ／ てだすけあり 0もん/);
    if (stageIndex === 0) {
      const saved = await evalIn('JSON.parse(localStorage.getItem("sansu-hitotsuzutsu-fraction-v1"))[0].outcomes');
      assert.deepEqual(saved,[[4,0,0],[0,0,0],[0,0,0]]);
    }
  }
  assert.equal(checked,51);
  await dimensions(1366,768);
  console.log("Fractions: 7 stages, 21 tasks, "+checked+" phases; 320px, reload, mouse, touch, Enter and reduced motion");
};
