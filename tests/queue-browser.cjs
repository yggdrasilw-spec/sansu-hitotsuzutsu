"use strict";
const assert = require("node:assert/strict");
const { stages, problem } = require("../queue-data.js");
module.exports = async ({ click, hash, send, wait, evalIn, dimensions, noOverflow, focus, enter, point, touch, text, shot }) => {
  const id = name => "#queue-"+name;
  const reload = async () => {
    await evalIn("window.__queueQaOld = true");
    await send("Page.reload");
    await wait('!window.__queueQaOld && document.readyState==="complete"&&!!document.querySelector("#queue-prompt")');
  };
  const pressed = name => evalIn('document.querySelector('+JSON.stringify(id(name))+').getAttribute("aria-pressed")');
  await dimensions(320,720,true);
  await hash("#queue",".queue-menu");
  assert.equal(await evalIn('document.querySelectorAll(".queue-menu a").length'),7);
  const painted = () => send("Runtime.evaluate",{
    expression:"new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))",awaitPromise:true
  });
  async function loop(targets, mode = "close") {
    const points = await evalIn(`(() => {
      const svg=document.querySelector("#queue-enclosure-0");
      svg.scrollIntoView({block:"center",behavior:"instant"});
      const boxes=${JSON.stringify(targets)}.map(i=>document.querySelector('[data-enclose-object="'+i+'"]').getBoundingClientRect());
      const pad=svg.getBoundingClientRect();
      const x=Math.max(pad.left+1,Math.min(...boxes.map(b=>b.left))-2);
      const right=Math.min(pad.right-1,Math.max(...boxes.map(b=>b.right))+1);
      const y=pad.top+1,bottom=pad.bottom-1;
      return [{x,y},{x:right,y},{x:right,y:bottom},{x,y:bottom},{x,y}];
    })()`);
    await painted();
    await send("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:[points[0]]});
    for (const position of points.slice(1,mode === "open" ? 4 : 5)) {
      await send("Input.dispatchTouchEvent",{type:"touchMove",touchPoints:[position]});
    }
    await send("Input.dispatchTouchEvent",{type:mode === "cancel" ? "touchCancel" : "touchEnd",touchPoints:[]});
    await painted();
  }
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
      await touch(id("mark-model"));
      assert.match(await text(id("prompt")),/うしろは となりから/);
      await touch(id("mark-model"));
      assert.match(await text(".queue-equation"),/3 ＋ 2 ＝ 5/);
      await focus(id("begin"));
      await enter();
      assert.equal(await evalIn('document.querySelectorAll(".queue-start-actions button").length'),2);
      assert.ok(await evalIn('[...document.querySelectorAll(".queue-start-actions button")].every(b=>b.offsetWidth>=44&&b.offsetHeight>=44)'));
      assert.ok(await evalIn('!document.querySelector(".queue-direction,.queue-guided")'));
    }
    if ([1,2,3,6].includes(stageIndex)) {
      assert.ok(await evalIn('!!document.querySelector(".queue-starter")'));
      await touch(id("try"));
      if ([1,6].includes(stageIndex)) {
        await touch(id("mark-model"));
        if (stageIndex === 6) {
          await touch(id("mark-model"));
          assert.match(await text(id("prompt")),/★の 人の となり/);
        }
        await touch(id("mark-model"));
        await shot("queue-boundary-model-"+stageIndex);
      }
      assert.match(await text(".queue-equation"),/[＋−]/);
      await focus(id("begin")); await enter();
      assert.ok(await evalIn('!document.querySelector(".queue-starter")'));
    }
    for (const index of stage.rows.keys()) {
      const q = problem(stage,index);
      if (stageIndex === 6 && index === 2) await dimensions(1024,768,true);
      for (const [phaseIndex,step] of q.phases.entries()) {
        const useDraw = stageIndex === 6 && (index === 2 || index === 0 && step.kind === "fore") &&
          ["fore","rear"].includes(step.kind);
        if (!useDraw && await evalIn('!!document.querySelector(".queue-enclosure")')) await click(id("enclose-mode"));
        const write = index === 2 && [0,1,6].includes(stageIndex) && step.kind === "answer";
        assert.equal(await text(id("prompt")),write ? "しきの こたえを かこう。" : step.prompt);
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
          await touch(id("tile-0"));
          assert.equal(await pressed("tile-0"),"true");
        } else if (stageIndex === 1 && index === 0 && step.kind === "rear") {
          await touch(id("tile-2"));
          await click(id("check"));
          assert.match(await text(id("feedback")),/ミオさんは/);
          await touch(id("tile-2"));
        }
        if (write) {
          assert.equal(await evalIn('document.querySelectorAll(".queue-options button").length'),0);
          await focus(id("value"));
          const n = [...String(q.answer)].map(d=>String.fromCharCode(0xff10+Number(d))).join("");
          await send("Input.insertText",{text:n});
          if (stageIndex === 6) await reload();
          assert.equal(await evalIn('document.querySelector("#queue-value").value'),String(q.answer));
          await focus(id("value"));
          await enter();
        } else if (useDraw) {
          if (index === 0) {
            await loop(step.targets,"open");
            assert.match(await text(id("feedback")),/わを とじよう/);
            await loop(step.targets,"cancel");
            assert.equal(await evalIn('document.querySelectorAll(".queue-enclosed").length'),0);
          }
          await loop(step.targets);
          assert.equal(await evalIn('document.querySelectorAll(".queue-enclosed").length'),step.targets.length);
          assert.match(await text(id("draw-count")),new RegExp(step.targets.length+"人$"));
          await click(id("check"));
        } else {
        for (const value of step.targets) {
          const selector = step.options ? id("option-"+step.options.indexOf(value)) : id("tile-"+value);
          if ((stageIndex === 0 && index === 0 && phaseIndex === 0)) break;
          if (step.kind === "pair" && value === step.targets[0]) await touch(selector);
          else await click(selector);
        }
        await click(id("check"));
        }
        assert.equal(await text(id("feedback")),"",stage.kind+"/"+(index+1)+"/"+step.kind);
        phases++;
      }
      assert.equal(await text(id("prompt")),"できたよ。");
      if (stageIndex === 0 && index === 0) await reload();
      await click(id("next"));
    }
    assert.equal(await text(id("prompt")),"この れんしゅうは おわったよ");
    assert.match(await text(".queue"),stageIndex === 6 ?
      /じぶんで 1もん ／ てだすけあり 2もん/ : /じぶんで 0もん ／ てだすけあり 3もん/);
    const stored = await evalIn('JSON.parse(localStorage.getItem("sansu-hitotsuzutsu-queue-v1"))['+stageIndex+'].outcomes');
    assert.equal(stored[0].length,problem(stage,0).phases.length);
    if (stageIndex === 0) assert.deepEqual(stored[0],[4,0,1,1,0,0]);
  }
  assert.equal(phases,105);
  await wait('!!document.querySelector(".attempt-repeat[data-new-run=\'queue/7\']")');
  await click(".attempt-repeat");
  await wait('new URL(location.href).searchParams.get("run")?.startsWith("queue/7~") && !!document.querySelector("#queue-check")');
  assert.equal(await evalIn('JSON.parse(localStorage.getItem("sansu-hitotsuzutsu-queue-v1"))[6].outcomes.length'),3);
  await shot("queue-replay-1024");
  console.log("Queue: 7 stages, 21 problems, "+phases+" phases, 320/1024px, touch drawing and cancellation, keyboard and reload");
};
