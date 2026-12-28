"use strict";

const assert = require("node:assert/strict");
const { stages } = require("../length-data.js");
const { steps } = require("../db-links.js");

module.exports = async function run({ click, hash, send, wait, evalIn, dimensions, noOverflow, focus, enter, touch, text, shot }) {
  const press = action => click("#length-"+action);
  const exists = selector => evalIn("!!document.querySelector("+JSON.stringify(selector)+")");
  const saved = () => evalIn('JSON.parse(localStorage.getItem("sansu-hitotsuzutsu-length-v1"))');
  const geometry = () => evalIn(`[...document.querySelectorAll(".length-strip")].map(e => {
    const r=e.getBoundingClientRect();
    return [r.left,r.right,r.width,r.height];
  })`);
  const bound = (x,y) => assert.ok(Math.abs(x-y)<.15,[x,y].join(" / "));
  const gap = async (q, selfCheck) => {
    assert.equal(await exists("#length-check"),false);
    const before = await geometry();
    assert.notEqual(before[0][0],before[1][0]);
    await touch("#length-lineUp");
    const aligned = await geometry();
    bound(aligned[0][0],aligned[1][0]);
    aligned.forEach((bar,i)=>bound(bar[2],before[i][2]));
    await focus("#length-cover");
    await enter();
    const common = Math.min(...q.sizes);
    const expected = Math.abs(q.sizes[0]-q.sizes[1]);
    const count = selector => evalIn("document.querySelectorAll("+JSON.stringify(selector)+").length");
    assert.equal(await count(".length-tile-covered"),common*2);
    assert.equal(await count(".length-tile:not(.length-tile-covered)"),expected);
    assert.equal(await noOverflow(),true);
    if (q.sizes[0] === 5 && q.sizes[1] === 3) {
      await focus("#length-value");
      await send("Input.insertText",{text:"５"});
      await enter();
      assert.match(await text("#length-status"),/こまだけ/);
      await press("hint");
      for(let i=0;i<3;i++) await press("more");
      assert.match(await text("#length-help"),/4こ/);
      await press("hint");
      await send("Page.reload");
      await wait('document.readyState==="complete"&&!!document.querySelector("#length-value")');
      assert.equal((await saved())[2].gapAnswer,"5");
      assert.equal(await count(".length-tile-covered"),common*2);
      await shot("03-gap-320");
    }
    if (selfCheck) assert.equal(await exists("#length-hint"),false);
    await focus("#length-value");
    await evalIn('document.querySelector("#length-value").select()');
    await send("Input.insertText",{text:String(expected)});
    await enter();
    assert.equal(await exists("#length-next"),true);
    await press("next");
  };
  const dragStrip = async (cells, cancel = false, mouse = false) => {
    const {x,y,unit} = await evalIn(`(() => {
      const handle=document.querySelector("#length-grab");
      handle.scrollIntoView({block:"center",behavior:"instant"});
      const r=handle.getBoundingClientRect();
      return {x:r.x+r.width/2,y:r.y+r.height/2,unit:handle.parentElement.clientWidth/15};
    })()`);
    if (mouse) {
      await send("Input.dispatchMouseEvent",{type:"mousePressed",x,y,button:"left",buttons:1,clickCount:1});
      await send("Input.dispatchMouseEvent",{type:"mouseMoved",x:x+unit*cells,y,buttons:1});
      await send("Input.dispatchMouseEvent",{type:"mouseReleased",x:x+unit*cells,y,button:"left",buttons:0,clickCount:1});
      return;
    }
    await send("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:[{x,y}]});
    await send("Input.dispatchTouchEvent",{type:"touchMove",touchPoints:[{x:x+unit*cells,y}]});
    await send("Input.dispatchTouchEvent",{type:cancel?"touchCancel":"touchEnd",touchPoints:[]});
  };
  await dimensions(320,840,true);
  assert.equal(await noOverflow(),true);
  for (const [route] of steps) {
    await hash("#"+route,"#stage-title");
    assert.equal(await noOverflow(),true,route);
  }
  await hash("#length","#stage-title");
  assert.equal(await evalIn('document.querySelectorAll(".group-menu a").length'),4);
  for (const [index,stage] of stages.entries()) {
    await hash("#length/"+(index+1),"#length-prompt");
    if (index < 3) {
      assert.equal(await exists("#length-model"),true);
      assert.equal(await exists("#length-check"),false);
      await touch("#length-model");
      if (index === 1) {
        assert.match(await text("#length-prompt"), /うつした あ を うごかして/);
        assert.equal(await exists("#length-check"),false);
        await touch("#length-model");
      }
      if (index === 2) {
        assert.equal(await evalIn('document.querySelectorAll(".length-tile").length'),1);
        await send("Page.reload");
        await wait('!!document.querySelector("#length-model")');
        assert.equal(await evalIn('document.querySelectorAll(".length-tile").length'),1);
        await press("model");
        await press("model");
      }
      assert.equal(await exists("#length-begin"),true);
      assert.equal(await noOverflow(),true);
      await focus("#length-begin");
      await enter();
    } else assert.equal(await exists("#length-model"),false);
    for (const [number,q] of stage.rows.entries()) {
      assert.equal(await noOverflow(),true);
      const isSolo = index === 3 || q.kind === "difference";
      assert.equal(await exists("#length-hint"),!isSolo);
      if (isSolo || (index === 0 && number > 0)) assert.equal(await exists(".length-guide"),false);
      if (q.kind === "difference") {
        await gap(q,true);
        continue;
      }
      if (index === 0 && number === 0) {
        await wait('document.querySelectorAll(".length-lesson .carry-choices [data-lesson-target=choose]").length===2 && !document.querySelector("#lesson-action-note")');
        await shot("01-align-320");
        await press("check");
        assert.match(await text("#length-status"),/ずれて/);
        await press("hint");
        assert.match(await text("#length-help"),/ずれて/);
        await press("more");
        await press("more");
        await press("more");
        assert.match(await text("#length-help"),/べつの れい/);
        assert.equal((await saved())[index].hint,4);
        await press("hint");
        const before = (await geometry())[1];
        assert.equal(await exists("#length-grab[role=slider]"),true);
        await dragStrip(-2,true);
        assert.equal((await saved())[index].position,q.start);
        bound((await geometry())[1][0],before[0]);
        await dragStrip(-1);
        await wait('document.querySelector("#length-grab").getAttribute("aria-valuenow")==='+JSON.stringify(String(q.start)));
        assert.equal((await saved())[index].position,q.start-1);
        bound((await geometry())[1][2],before[2]);
        await send("Page.reload");
        await wait('document.readyState==="complete"&&!!document.querySelector("#length-left")');
        assert.equal((await saved())[index].position,q.start-1);
        await focus("#length-grab");
        await send("Input.dispatchKeyEvent",{type:"keyDown",key:"ArrowLeft",code:"ArrowLeft",windowsVirtualKeyCode:37});
        await send("Input.dispatchKeyEvent",{type:"keyUp",key:"ArrowLeft",code:"ArrowLeft",windowsVirtualKeyCode:37});
        assert.equal((await saved())[index].position,q.start-2);
      }
      if (q.kind === "copy") {
        const before = (await geometry())[0];
        await touch("#length-copy");
        assert.equal((await saved())[index].copy,true);
        const [original,copy] = await geometry();
        bound(before[2],copy[2]);
        bound(original[2],copy[2]);
        if (number === 0) await shot("02-copy-320");
      }
      if (q.kind !== "measure") {
        const current = (await saved())?.[index]?.position ?? q.start;
        const [a,b] = q.sizes;
        const right = index === 1 && number === 0;
        const target = right ? q.fixed+b-a : q.fixed;
        if (right) {
          await dragStrip(target-current);
          assert.equal((await saved())[index].position,target);
        } else if (isSolo && number === 0) {
          await dimensions(320,840,false);
          await dragStrip(target-current,false,true);
          assert.equal((await saved())[index].position,target);
          await dimensions(320,840,true);
        } else {
          for(let step=0; step<Math.abs(target-current); step++) await press(target<current ? "left" : "right");
        }
        const bars = await geometry();
        bound(bars.at(-2)[right?1:0],bars.at(-1)[right?1:0]);
        await press("check");
      } else {
        for (const [i,count] of q.sizes.entries()) {
          assert.equal(await evalIn('Array.from(document.querySelectorAll(".length-track")).findIndex(el=>el.hasAttribute("data-length-active"))'),i);
          if (index === 2 && i === 0 && number === 0) {
            await press("check");
            assert.match(await text("#length-status"),/とどいて/);
            for(let step=0; step<=count; step++) await press("add");
            await press("check");
            assert.match(await text("#length-status"),/はみでて/);
            await press("remove");
            await shot("03-measure-320");
          } else {
            for(let step=0; step<count; step++) await press("add");
          }
          const edge = await evalIn(`(() => {
            const track=document.querySelectorAll(".length-track")[${i}];
            return track.querySelector(".length-tile:last-child").getBoundingClientRect().right;
          })()`);
          bound(edge,(await geometry())[i][1]);
          assert.equal(await noOverflow(),true);
          await press("check");
        }
      }
      assert.match(await text("#length-prompt"),/どちら/);
      const [a,b] = q.sizes;
      const answer = a === b ? "same" : a > b ? "a" : "b";
      if (index === 0 && number === 2) {
        await press("choice-a");
        await press("check");
        assert.match(await text("#length-status"),/はし/);
      }
      if (isSolo && number === 0) {
        await shot("04-independent-320");
        await press("choice-a");
        await press("check");
        assert.equal(await text("#length-status"),"もういちど たしかめよう。");
        assert.equal(await exists("#length-hint"),false);
      }
      await touch("#length-choice-"+answer);
      await focus("#length-check");
      await enter();
      if (q.difference) {
        await gap(q,false);
        continue;
      }
      assert.equal(await exists("#length-next"),true);
      await press("next");
    }
    const result = (await saved())[index].results;
    assert.equal(result.length,stage.rows.length);
    assert.equal(result.flat().length,index === 2 ? 13 : index === 3 ? 7 : 6);
    if (index === 0) assert.equal(result[0][0],4);
    if (index === 3) assert.deepEqual(result,[[0,1],[0,0],[0,0,0]]);
    if (index === 2) assert.deepEqual(result.map(levels=>levels.at(-1)),[4,0,0,0]);
  }
  await dimensions(1024,640,false);
  await hash("#length/3","#length-restart");
  await press("restart");
  await shot("05-desktop");
  assert.equal(await noOverflow(),true);
  console.log("Length: 13 questions, 32 checks, touch, keyboard, scale, difference, retry and reload.");
};
