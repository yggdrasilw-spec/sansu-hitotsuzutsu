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
  const stage = n => hash("#sugoroku/"+n,pick("check"));
  async function jump(from,to,cancel = false) {
    await evalIn('document.querySelector(".sugoroku-board").scrollIntoView({block:"center"})');
    const start = await point(pick("cell-"+from)+" .sugoroku-token");
    const finish = await point(pick("cell-"+to)+" .sugoroku-token");
    await send("Input.dispatchTouchEvent",{ type:"touchStart",touchPoints:[start] });
    await send("Input.dispatchTouchEvent",{ type:"touchMove",touchPoints:[finish] });
    assert.equal(await position(),to);
    await send("Input.dispatchTouchEvent",{ type:cancel ? "touchCancel":"touchEnd",touchPoints:[] });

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
  await stage(1);
  assert.ok(await evalIn('[...document.querySelectorAll(".sugoroku-lesson button")].filter(b=>!b.hidden).every(b=>b.offsetHeight>=44)'));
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
  assert.match(await text(".sugoroku-lesson"),/1 \/ 3もん/);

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
    for (let n=0;n<moves;n++) await press("forward");
    await press("check");
    if (i === 0) {
      await type("０＋６＝６");
      await enter();
      assert.match(await text(pick("status")),/しきの はじめ/);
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
  await tap("restart");
  assert.ok(await noOverflow());
  await dimensions(1366,768);
  assert.ok(await noOverflow());
  await shot("04-desktop");
  console.log(steps.length+" entrances at 320 px, 12 sugoroku problems and 21 correct checks, touch trace/cancel and keyboard");
};
