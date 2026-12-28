"use strict";
const assert = require("node:assert/strict");
const { steps } = require("../db-links.js");
const { stages } = require("../sugoroku-data.js");

module.exports = async function run({ click, hash, send, wait, evalIn, dimensions, noOverflow, focus, enter, point, touch, text, shot }) {
  const pick = action => "#sugoroku-"+action;
  const press = action => click(pick(action));
  const tap = action => touch(pick(action));
  const active = () => evalIn("document.activeElement.id");
  const visible = selector => evalIn("!!document.querySelector("+JSON.stringify(selector)+")");
  const position = () => evalIn('Number(document.querySelector(".sugoroku-board:not([data-model]) [data-here]")?.dataset.cell)');
  const modelPosition = () => evalIn('Number(document.querySelector("[data-model] [data-here]")?.dataset.cell)');
  const stage = n => hash("#sugoroku/"+n,pick("check"));
  // Align DevTools touch coordinates with Chromium's painted hit regions.
  const painted = () => send("Runtime.evaluate",{
    expression:"new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))",
    awaitPromise:true
  });
  async function jump(from,to,cancel = false) {
    await evalIn('document.querySelector(".sugoroku-board").scrollIntoView({block:"center",behavior:"instant"})');
    await painted();
    const start = await point(pick("cell-"+from)+" .sugoroku-token");
    const finish = await point(pick("cell-"+to)+" .sugoroku-token");
    await wait('document.elementFromPoint('+start.x+','+start.y+')?.closest("[data-cell]")?.dataset.cell==="'+from+'"');
    await send("Input.dispatchTouchEvent",{ type:"touchStart",touchPoints:[start] });
    // Supply intermediate samples as a finger traces across the adjacent cells.
    for (const fraction of [.25,.5,.75,1]) {
      await send('Runtime.evaluate',{expression:'new Promise(requestAnimationFrame)',awaitPromise:true});
      const sample = { x:start.x+(finish.x-start.x)*fraction, y:start.y+(finish.y-start.y)*fraction };
      await send("Input.dispatchTouchEvent",{ type:"touchMove",touchPoints:[sample] });
    }
    await wait('Number(document.querySelector(".sugoroku-board:not([data-model]) [data-here]")?.dataset.cell)==='+to);
    await send("Input.dispatchTouchEvent",{ type:cancel ? "touchCancel":"touchEnd",touchPoints:[] });
    await painted();
  }
  async function type(value) {
    await focus(pick("value"));
    await evalIn('document.activeElement.select()');
    await send("Input.insertText",{ text:value });
  }
  async function advance() {
    await press("check");
    assert.ok(await visible(pick("next")));
    await press("next");
  }
  await dimensions(320,720,true);
  for (const [route] of steps) {
    await hash("#"+route,"#stage-title");
    assert.ok(await noOverflow(),route);
  }
  await hash("#sugoroku",".sugoroku-lesson .group-menu");
  await click('.sugoroku-lesson a[href="#sugoroku/1"]');
  await wait('location.hash==="#sugoroku/1" && !!document.querySelector("#sugoroku-check")');
  assert.ok(await evalIn('[...document.querySelectorAll(".sugoroku-lesson button")].filter(b=>!b.hidden).every(b=>b.offsetHeight>=44)'));
  assert.equal(await modelPosition(),1);
  await shot("00-model-at-start");
  await tap("model-step");
  assert.equal(await modelPosition(),2);
  assert.equal(await visible(".sugoroku-board:not([data-model]) [data-here]"),false);
  await send("Page.reload");
  await wait('document.querySelector("[data-model] [data-here]")?.dataset.cell==="2"');
  await focus(pick("model-step"));
  await enter();
  assert.equal(await modelPosition(),3);
  await shot("00-model-complete");
  await tap("model-close");
  assert.equal(await visible("[data-model]"),false);
  await tap("cell-3");
  await tap("check");
  assert.match(await text(pick("status")),/はじめ/);
  await tap("hint");
  assert.match(await text(pick("help")),/はじめ/);
  for (let i=0;i<3;i++) await tap("more");
  assert.match(await text(pick("help")),/1 ＋ 2 ＝ 3/);
  assert.equal(await visible(pick("more")),false);
  await shot("01-start-h4");
  await tap("hint");
  await tap("cell-4");
  await tap("check");
  assert.equal(await position(),4);
  await tap("forward");
  assert.equal(await position(),5);
  assert.match(await text(pick("movement")),/1マス すすんだ/);
  await tap("back");
  assert.equal(await position(),4);
  await focus(pick("forward"));
  await enter();
  assert.equal(await active(),"sugoroku-forward");
  assert.equal(await position(),5);
  await advance();
  await press("cell-2");
  await press("check");
  await jump(2,4,true);
  assert.equal(await position(),2);
  await jump(2,4);
  assert.equal(await position(),4);
  assert.equal(await visible("[data-step]"),false);
  await press("hint");
  await press("more");
  assert.equal(await visible("[data-step]"),true);
  await press("hint");
  assert.equal(await visible("[data-step]"),false);
  await advance();
  await press("cell-5");
  await press("check");
  for (let i=0;i<2;i++) {
    await tap("forward");
    await wait('document.querySelector("#sugoroku-cell-'+(6+i)+'").hasAttribute("data-here")');
  }
  await tap("check");
  assert.match(await text(pick("status")),/0かい/);
  await tap("forward");
  await tap("forward");
  await tap("check");
  assert.match(await text(pick("status")),/すすみすぎ/);
  await tap("back");
  await shot("02-move");
  await advance();
  await wait('!!document.querySelector("#sugoroku-restart")');
  assert.match(await text(".sugoroku-lesson"),/れんしゅう おしまい/);

  await stage(2);
  for (const [i,[start,moves]] of stages[1].rows.entries()) {
    for (let n=1;n<=moves;n++) await press("cell-"+(start+n));
    await press("check");
    assert.equal(await position(),start+moves);
    if (i === 0) {
      await tap("keypad");
      await tap("key-2");
      await tap("check");
      assert.match(await text(pick("status")),/すすんだ かず/);
      await tap("erase");
      await tap("key-5");
      await send("Page.reload");
      await wait('document.querySelector("#sugoroku-value")?.value==="6"');
      assert.equal(await position(),6);
    } else await type(String(start+moves));
    await advance();
  }
  await stage(3);
  for (const [i,[start,moves]] of stages[2].rows.entries()) {
    if (i === 0) {
      assert.equal(await modelPosition(),4);
      await tap("model-step");
      assert.equal(await modelPosition(),4);
      assert.equal(await position(),6);
      await tap("model-close");
      await evalIn('document.querySelector(".sugoroku-board").scrollIntoView({block:"center",behavior:"instant"})');
      await painted();
      const from = await point('[data-cell="6"] .sugoroku-token');
      const to = await point('[data-cell="7"] .sugoroku-token');
      await send("Input.dispatchTouchEvent",{ type:"touchStart",touchPoints:[from] });
      await send("Input.dispatchTouchEvent",{ type:"touchMove",touchPoints:[to] });
      await send("Input.dispatchTouchEvent",{ type:"touchEnd",touchPoints:[] });
      assert.equal(await position(),6);
    }
    for (let n=0;n<moves;n++) await press("forward");
    await press("check");
    if (i === 0) {
      await type("０＋６＝６");
      await enter();
      assert.match(await text(pick("status")),/しきの はじめ/);
      await press("hint");
      await press("more");
      assert.match(await text(".sugoroku-roles"),/はじめ.*すすんだ.*ついた/s);
      await press("hint");
      assert.equal(await visible(".sugoroku-roles"),false);
      await type("６＋０＝６");
    } else await type(start+"+"+moves+"="+(start+moves));
    await advance();
  }

  await stage(4);
  assert.equal(await visible(".sugoroku-board"),false);
  assert.equal(await visible(pick("hint")),false);
  await type("1+3=3");
  await enter();
  assert.match(await text(pick("status")),/^もういちど/);
  await shot("03-independent");
  for (const [start,moves] of stages[3].rows) {
    await type(start+"+"+moves+"="+(start+moves));
    await advance();
  }
  assert.match(await text(".sugoroku-lesson"),/2 \/ 3もん/);
  await dimensions(768,1024,true);
  await hash("#sugoroku/1",pick("restart"));
  await wait('document.querySelector("#sugoroku-restart")?.dataset.newRun==="sugoroku/1"');
  await focus(pick("restart"));
  await enter();
  await wait('new URL(location.href).searchParams.get("run")?.startsWith("sugoroku/1~") && !!document.querySelector("#sugoroku-check")');
  assert.ok(await noOverflow());
  await dimensions(1024,768);
  assert.ok(await noOverflow());
  await shot("04-desktop");
  console.log(steps.length+" entrances at 320 px, 12 sugoroku problems and 21 correct checks, touch trace/cancel and keyboard");
};
