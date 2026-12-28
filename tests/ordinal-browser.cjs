"use strict";

const assert = require("node:assert/strict");
const { stages } = require("../ordinal-data.js");

module.exports = async ({ click, hash, send, wait, evalIn, dimensions, noOverflow, focus, enter, touch, text, shot, pressKey, mouseClick }) => {
  const id = name => "#ordinal-"+name;
  const selector = name => "document.querySelector("+JSON.stringify(id(name))+")";
  const press = name => click(id(name));
  const keyboard = name => pressKey(id(name),"Enter");
  const saved = i => evalIn('JSON.parse(localStorage.getItem("sansu-hitotsuzutsu-ordinal-v1"))['+i+']');
  const reload = async () => {
    await send("Page.reload");
    await wait('document.readyState==="complete"&&!!'+selector("prompt"));
  };
  const mouse = name => mouseClick(id(name));
  const answer = (q, rank) => {
    const startAtEnd = q.side === "right" || q.side === "bottom" ||
      q.side === "front" && q.front === "right" || q.side === "back" && q.front === "left";
    return startAtEnd ? q.pieces.length-rank : rank-1;
  };

  await dimensions(320,850,true);
  await hash("#ordinal",".ordinal-menu");
  assert.equal(await evalIn('document.querySelectorAll(".ordinal-menu a").length'),5);
  let questions = 0, checks = 0;
  for (const [i,stage] of stages.entries()) {
    await hash("#ordinal/"+(i+1),id("prompt"));
    assert.equal(await text("#stage-title"),stage.title);
    assert.equal(await evalIn('new URL(document.querySelector(".lesson-db a").href).searchParams.get("topic")'),stage.topics[0]);
    assert.equal(await evalIn('!!'+selector("check")),false);
    if (i < 4) {
      await touch(id("intro"));
      await keyboard("intro");
      assert.equal(await evalIn('document.querySelectorAll(".ordinal-first").length'),i === 1 || i === 3 ? 3 : 2);
      assert.equal(await noOverflow(),true);
    } else {
      assert.equal(await evalIn('document.querySelectorAll(".ordinal-count-model").length'),1);
    }
    await keyboard("begin");
    for (const [j,q] of stage.rows.entries()) {
      const start = answer(q,1), end = answer(q,q.rank);
      assert.ok(await noOverflow());
      assert.equal(await evalIn('document.querySelectorAll(".ordinal-active .ordinal-piece").length'),q.pieces.length);
      if (i===0 && j===0) {
        await mouse("start-"+answer(q,q.pieces.length));
        await mouse("check");
        assert.match(await text(id("feedback")),/はしの ことば/);
        assert.equal(await evalIn(selector("hint")+'.getAttribute("aria-expanded")'),"false");
        await keyboard("hint");
        await keyboard("more");
        await keyboard("more");
        await keyboard("more");
        assert.match(await text(id("help")),/べつの れい/);
        await keyboard("demo");
        await keyboard("demo");
        assert.match(await text(id("help")),/2ばんめ/);
        await reload();
        assert.equal((await saved(i)).level,4);
        assert.equal((await saved(i)).demo,2);
        await keyboard("hint");
        await touch(id("start-"+start));
      } else await press("start-"+start);
      await keyboard("check");
      checks++;
      assert.equal(await evalIn(selector("hint")+'.getAttribute("aria-expanded")'),"false");
      assert.match(await text(".ordinal-origin"),/[→←↓↑]/);
      if (stage.phases.includes("mode")) {
        assert.equal(await evalIn('document.querySelectorAll(".ordinal-count-model").length'),0);
        await press("range");
        await press("check");
        assert.match(await text(id("feedback")),/ばんめ.*じゅんばん/);
        await press("point");
        await press("check");
        checks++;
      }
      if (stage.phases.includes("read")) {
        assert.equal(await evalIn('document.querySelectorAll(".ordinal-grid .ordinal-line").length'),2);
        assert.ok(await evalIn('!!document.querySelector(".ordinal-active .ordinal-target")'));
        await focus(id("number"));
        await send("Input.insertText",{text:String.fromCharCode(0xff10+q.rank)});
        await reload();
        assert.equal(await evalIn(selector("number")+".value"),String(q.rank));
        await keyboard("number");
      } else {
        if (i===0 && j===0) {
          await touch(id("piece-"+(q.pieces.length-1-end)));
          await touch(id("check"));
          assert.match(await text(id("feedback")),/はんたい/);
          await shot("ordinal-horizontal-320");
          await keyboard("piece-"+end);
          await reload();
          assert.equal(await evalIn(selector("piece-"+end)+'.getAttribute("aria-pressed")'),"true");
        } else if (i>0 && j===0) await mouse("piece-"+end);
        else await press("piece-"+end);
        await press("check");
      }
      checks++;
      if (stage.phases.includes("range")) {
        await press("point");
        await press("check");
        assert.match(await text(id("feedback")),/人の かず/);
        await press("range");
        await press("check");
        checks++;
        await keyboard("check");
        assert.match(await text(id("feedback")),/人を せんで かこもう/);
        await keyboard("method");
        await keyboard("check");
        assert.match(await text(id("feedback")),/さいごの 人を おそう/);
        assert.equal(await evalIn('document.querySelectorAll(".ordinal-lesson > .ordinal-board .ordinal-outline").length'),0);
        await touch(id("piece-"+end));
        assert.equal(await evalIn('document.querySelectorAll(".ordinal-piece[aria-pressed=true]").length'),q.rank);
        await keyboard("piece-"+end);
        assert.equal(await evalIn('document.querySelectorAll(".ordinal-piece[aria-pressed=true]").length'),q.rank);
        await keyboard("undo");
        assert.equal(await evalIn('document.querySelectorAll(".ordinal-lesson > .ordinal-board .ordinal-outline").length'),0);
        await touch(id("piece-"+start));
        await touch(id("piece-"+end));
        await keyboard("undo");
        assert.equal(await evalIn('document.querySelectorAll(".ordinal-piece[aria-pressed=true]").length'),1);
        await keyboard("piece-"+end);
        await reload();
        const expected = [start,end].sort((a,b)=>a-b);
        assert.equal(await evalIn('document.querySelector(".ordinal-lesson > .ordinal-board .ordinal-outline").style.gridColumn'),(expected[0]+1)+" / "+(expected[1]+2));
        assert.ok(await evalIn(`(() => {
          const frame = document.querySelector(".ordinal-lesson > .ordinal-board .ordinal-outline").getBoundingClientRect();
          const pieces = [...document.querySelectorAll(".ordinal-piece[aria-pressed=true]")];
          return pieces.every(piece => {
            const rect = piece.getBoundingClientRect();
            return rect.left >= frame.left && rect.right <= frame.right;
          });
        })()`));

        await keyboard("check");
        checks++;
        assert.equal(await evalIn('document.querySelectorAll(".ordinal-compare .ordinal-board").length'),2);
        assert.equal(await evalIn('document.querySelectorAll(".ordinal-compare .ordinal-mark").length'),1);
        assert.equal(await evalIn('document.querySelectorAll(".ordinal-compare .ordinal-outline").length'),1);
        assert.ok(await noOverflow());
        if (j===0) await shot("ordinal-contrast-320");
      }
      await keyboard("next");
      questions++;
    }
    const { outcomes } = await saved(i);
    assert.equal(outcomes.length,3);
    assert.ok(outcomes.every(levels=>levels.length===stage.phases.length));
    if (i===0) assert.deepEqual(outcomes,[[4,1],[0,0],[0,0]]);
    if (i===4) assert.deepEqual(outcomes,[[0,1,0,1,1],[0,1,0,1,1],[0,1,0,1,1]]);
  }
  assert.equal(questions,15);
  assert.equal(checks,39);
  console.log("Ordinal: "+questions+" questions, "+checks+" phases; mouse, touch, keyboard, reload and 320px.");
};
