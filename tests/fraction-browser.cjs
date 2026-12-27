"use strict";
const assert = require("node:assert/strict");
const { stages, problem } = require("../fraction-data.js");

module.exports = async ({ click, hash, send, wait, evalIn, dimensions, noOverflow, focus, enter, touch, text, shot, mouseClick, pressKey }) => {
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
    const steps=[2,2,0,4,2,4,0][stageIndex];
    await hash("#fraction/"+(stageIndex+1),id(steps?"intro":"progress"));
    assert.equal(await text("#stage-title"),stage.title);
    await dimensions(320,700,true);
    if(steps){
      for(let i=0;i<steps-1;i++){
        await (i%2 ? click : touch)(id("intro"));
        if(stageIndex===3&&i===0)await reload();
        assert.ok(await noOverflow());
      }
      const expected=[/3つ/,/5分の1/,null,/一つ分/,/2cm/,/3つ/][stageIndex];
      assert.match(await text(id("prompt")),expected);
      await touch(id("intro"));
      await wait('!!document.querySelector("#fraction-progress")');
      assert.equal(await text(id("progress")),"1 / 3もん");
      assert.equal(await evalIn('JSON.parse(localStorage.getItem("sansu-hitotsuzutsu-fraction-v1"))['+stageIndex+'].level'),0);
    }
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
        if (stageIndex===2 && index===0 && phase.kind==="find") {
          const fits=()=>evalIn(`Array.from(document.querySelectorAll(".fraction-options button:has(.fraction-grid)"),button=>{
            const box=button.getBoundingClientRect();
            const cells=[...button.querySelectorAll(".fraction-grid i")];
            return cells.every(cell=>{
              const cellBox=cell.getBoundingClientRect();
              return cellBox.top>=box.top && cellBox.bottom<=box.bottom && cellBox.left>=box.left && cellBox.right<=box.right;
            });
          })`);
          assert.deepEqual(await fits(),[true,true,true]);
          await dimensions(1024,768);
          assert.deepEqual(await fits(),[true,true,true]);
          await dimensions(320,700,true);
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
          await mouseClick(selector);
          assert.equal(await evalIn('document.querySelector("'+selector+'").ariaPressed'),"true");
          await pressKey(selector,"Enter");
          assert.equal(await evalIn('document.querySelector("'+selector+'").ariaPressed'),"false");
          await pressKey(selector,"Enter");
        } else if(stageIndex===2 && index===0 && phase.kind==="find"){
          const button=id("pick-"+first);
          const hit=await evalIn(`(() => {
            const cell=document.querySelector("${button} .fraction-grid i:last-child");
            cell.scrollIntoView({block:"center"});
            const rect=cell.getBoundingClientRect();
            return {x:rect.x+rect.width/2,y:rect.y+rect.height/2};
          })()`);
          await send("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:[hit]});
          await send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});
          assert.equal(await evalIn('document.querySelector("'+button+'").ariaPressed'),"true");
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
    if (stageIndex===6){
      await evalIn(`(() => {
        const key="sansu-hitotsuzutsu-fraction-v1", all=JSON.parse(localStorage.getItem(key));
        delete all[6];
        localStorage.setItem(key,JSON.stringify(all));
      })()`);
      await reload();
      await touch(id("hint"));
      for(let i=0;i<3;i++)await click(id("more"));
      assert.match(await text(".fraction-compare-example"),/3分の1/);
      await touch(id("demo"));
      assert.match(await text(".fraction-compare-example"),/3倍/);
    }
    if (stageIndex === 0) {
      const saved = await evalIn('JSON.parse(localStorage.getItem("sansu-hitotsuzutsu-fraction-v1"))[0].outcomes');
      assert.deepEqual(saved,[[4,0,0],[0,0,0],[0,0,0]]);
    }
  }
  assert.equal(checked,51);
  await dimensions(1366,768);
  console.log("Fractions: 7 stages, 21 tasks, "+checked+" phases; 320px, reload, mouse, touch, Enter and reduced motion");
};
