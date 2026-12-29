"use strict";

const assert = require("node:assert/strict");
const { stages } = require("../combine-data.js");

module.exports = async ({ click, hash, send, wait, evalIn, dimensions, noOverflow, focus, enter, point, touch, text, shot }) => {
  const id = name => "#combine-"+name;
  const selector = name => "document.querySelector("+JSON.stringify(id(name))+")";
  const press = name => click(id(name));
  const keyboard = async name => { await focus(id(name)); await enter(); };
  const saved = i => evalIn('JSON.parse(localStorage.getItem("sansu-hitotsuzutsu-combine-v1"))['+i+']');
  const reload = async () => {
    await evalIn("window.__combineQaPrevious = true");
    await send("Page.reload");
    await wait('!window.__combineQaPrevious && document.readyState==="complete"&&!!'+selector("prompt"));
  };
  const painted = () => send("Runtime.evaluate",{
    expression:"new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))",awaitPromise:true
  });
  const mouse = async name => {
    await evalIn(selector(name)+'.scrollIntoView({block:"center",behavior:"instant"})');
    await painted();
    const location = await point(id(name));
    await send("Input.dispatchMouseEvent",{type:"mousePressed",...location,button:"left",clickCount:1});
    await send("Input.dispatchMouseEvent",{type:"mouseReleased",...location,button:"left",clickCount:1});
  };
  const drag = async (name,cancel = false) => {
    await evalIn('document.querySelector("[data-drop-zone]").scrollIntoView({block:"center",behavior:"instant"})');
    await painted();
    const from = await point(id(name));
    const to = await point("[data-drop-zone]");
    await send("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:[from]});
    for (const t of [.33,.66,1]) {
      const position = {x:from.x+(to.x-from.x)*t,y:from.y+(to.y-from.y)*t};
      await send("Input.dispatchTouchEvent",{type:"touchMove",touchPoints:[position]});
    }
    await wait('!!document.querySelector(".combine-drop-ready")');
    await send("Input.dispatchTouchEvent",{type:cancel ? "touchCancel" : "touchEnd",touchPoints:[]});
    await painted();
  };
  const input = async (name, n) => {
    await focus(id(name));
    await evalIn(selector(name)+".select()");
    await send("Input.insertText",{text:String(n).replace(/\d/g, d => String.fromCharCode(0xff10+Number(d)))});
  };
  const enoughSpace = async () => {
    assert.ok(await noOverflow());
    assert.ok(await evalIn('[...document.querySelectorAll(".combine-lesson button:not([hidden]), .combine-lesson input")].every(el=>el.offsetHeight===0||el.getBoundingClientRect().height>=44)'));
  };

  await dimensions(320,850,true);
  await hash("#combine",".combine-lesson ul");
  assert.equal(await evalIn('document.querySelectorAll(".combine-lesson ul a").length'),stages.length);
  let questions = 0, checks = 0;
  for (const [i, stage] of stages.entries()) {
    await hash("#combine/"+(i+1),id("prompt"));
    assert.equal(await text("#stage-title"),stage.title);
    assert.equal(await evalIn('new URL(document.querySelector(".lesson-db a").href).searchParams.get("topic")'),stage.topics[0]);
    assert.equal(await evalIn('!!'+selector("check")),false);
    await touch(id("intro"));
    if (i === 0) {
      assert.equal(await evalIn('document.querySelectorAll(".combine-tray .combine-group").length'),1);
      await reload();
      assert.equal(await evalIn('document.querySelectorAll(".combine-tray .combine-group").length'),1);
    }
    await keyboard("intro");
    if (i !== 2 && i !== 5) await keyboard("intro");
    assert.match(await text(".combine-equation"),i === 5 ? /4.*0.*4/ : i === 4 ? /0.*2.*2/ : i === 0 ? /1.*2.*3/ : /[234].*[234].*[56]/);
    await enoughSpace();
    assert.equal(await evalIn('getComputedStyle(document.querySelector("p.combine-equation")).display'),"block");
    await shot("combine-model-"+i+"-320");
    await keyboard("begin");
    for (const [j, q] of stage.rows.entries()) {
      const [first, second] = q.targets;
      const a = q.groups[first][1], b = q.groups[second][1];
      const name = pos => "group-"+pos;
      await enoughSpace();
      if (q.story) assert.equal(await evalIn('document.querySelectorAll(".combine-piece").length'),0);
      if (i===0 && j===0) {
        await mouse(name(first));
        await mouse("check");
        assert.match(await text(id("feedback")),/ふたつ/);
        await keyboard("more");
        assert.match(await text(id("help")),/ふたつ/);
        await keyboard("more");
        assert.match(await text(id("help")),/かご/);
        await keyboard("more");
        assert.match(await text(id("help")),/べつの れい/);
        await keyboard("demo");
        await keyboard("demo");
        assert.match(await text(id("help")),/2 ＋ 2 ＝ 4/);
        await reload();
        assert.equal((await saved(i)).level,4);
        assert.equal((await saved(i)).demo,2);
        assert.equal(await evalIn(selector(name(first))+'.getAttribute("aria-pressed")'),"true");
        await keyboard("hint");
        await touch(id(name(second)));
      } else {
        const unrelated = q.groups.findIndex((_, index) => !q.targets.includes(index));
        if (i===0 && j===2 || i===5 && j===0) {
          await press(name(unrelated));
          await press(name(first));
          await press("check");
          assert.match(await text(id("feedback")),/いらない/);
          await press(name(unrelated));
          await press(name(second));
        } else {
          await press(name(first));
          await press(name(second));
        }
      }
      await keyboard("check");
      checks++;
      assert.equal(await evalIn(selector("hint")+'.getAttribute("aria-expanded")'),"false");
      assert.equal(await evalIn('document.querySelectorAll(".combine-tray .combine-piece").length'),q.growth ? a : 0);
      if (q.growth) assert.equal(await evalIn('!!'+selector("undo")),false);
      for (const pos of q.growth ? [second] : [first, second]) {
        if (i===0 && j===0 && pos===first) {
          await drag(name(pos),true);
          assert.deepEqual((await saved(i)).moved,[]);
          assert.equal(await evalIn('document.querySelectorAll(".combine-tray .combine-piece").length'),0);
          await touch(id(name(pos)));
          await reload();
          assert.equal((await saved(i)).picked,pos);
          await keyboard("tray");
        } else if (i===0 && j===0) {
          await drag(name(pos));
          await keyboard("undo");
          assert.equal(await evalIn('document.querySelectorAll(".combine-tray .combine-piece").length'),a);
          await drag(name(pos));
        } else await press(name(pos)).then(() => press("tray"));
        assert.equal(await evalIn(selector(name(pos))+" === null"),true);
      }
      assert.equal(await evalIn('document.querySelectorAll(".combine-tray .combine-piece").length'),a+b);
      await keyboard("check");
      checks++;
      if (stage.phases.includes("ring")) {
        await keyboard("tray");
        assert.ok(await evalIn('!!document.querySelector(".combine-ring")'));
        await keyboard("check");
        checks++;
      } else {
        if (i===1 && j===1) {
          assert.equal(await evalIn('document.querySelectorAll("[data-combine-part]").length'),0);
          await keyboard("hint");
          await keyboard("more");
          await focus(id("part1"));
          assert.equal(await evalIn('getComputedStyle(document.querySelector("[data-combine-part=\\\"1\\\"]")).outlineStyle'),"dashed");
          await keyboard("hint");
          assert.equal(await evalIn('document.querySelectorAll("[data-combine-part]").length'),0);
        }
        if (i===2 && j===1) {
          await input("part0",b);
          await input("part1",a);
          await keyboard("part1");
          assert.match(await text(id("feedback")),/じゅん/);
          assert.equal(await evalIn(selector("part0")+".value"),String(b));
        }
        await input("part0",a);
        await keyboard("part0");
        assert.equal(await evalIn("document.activeElement.id"),"combine-part1");
        await input("part1",b);
        await reload();
        assert.equal(await evalIn(selector("part0")+".value"),String(a));
        assert.equal(await evalIn(selector("part1")+".value"),String(b));
        await enoughSpace();
        await keyboard("part1");
        checks++;
        if (i===4 && j===0) {
          assert.match(await text(".combine-tray"),/から/);
          await touch(id("minus"));
          await keyboard("check");
          assert.match(await text(id("feedback")),/たす/);
        }
        await keyboard("plus");
        await keyboard("check");
        checks++;
      }
      if (i===4 && j===2) {
        await keyboard("total");
        assert.match(await text(id("feedback")),/あいて/);
        await shot("combine-zero-320");
      }
      await input("total",a+b);
      await keyboard("total");
      assert.match(await text(id("prompt")),/たしかめた/);
      if (i===0 && j===0) await shot("combine-ring-320");
      checks++;
      questions++;
      await keyboard("next");
    }
    assert.match(await text(id("prompt")),/おわった/);
    const outcomes = (await saved(i)).outcomes;
    assert.equal(outcomes.length,stage.rows.length);
    assert.ok(outcomes.every(levels => levels.length===stage.phases.length));
    if (i === 0) assert.deepEqual(outcomes,[[4,0,0,0],[0,0,0,0],[1,0,0,0]]);
    if (i === 2) assert.deepEqual(outcomes[1],[0,0,1,0,0]);
    if (i === 4) assert.deepEqual(outcomes[0],[0,0,0,1,0]);
  }
  assert.equal(questions,18);
  assert.equal(checks,87);
  const firstResults = (await saved(4)).outcomes;
  await dimensions(1024,768);
  await wait('!!document.querySelector(".attempt-repeat[data-new-run=\'combine/5\']")');
  await click(".attempt-repeat");
  await wait('new URL(location.href).searchParams.get("run")?.startsWith("combine/5~") && !!document.querySelector("#combine-check")');
  assert.deepEqual((await saved(4)).outcomes,firstResults);
  await shot("combine-replay-1024");
  console.log("Combine browser:",questions,checks,"touch drag, cancel, undo, keyboard and replay");
};
